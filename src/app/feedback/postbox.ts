import { Injectable, computed, signal } from '@angular/core';
import { STORAGE_KEY } from '../store/storage-keys';
import { readConnection } from './connection';
import type { Connection } from './connection';
import { dropFiles, keepPicture, keepState, readPicture, readState } from './pictures';

export type FeedbackState = 'sent' | 'approved' | 'working' | 'done' | 'rejected';

export interface FeedbackMessage {
  id: string;
  /** The author of the app, or the user who sent the feedback. */
  from: 'author' | 'user';
  text: string;
  at: number;
  /** Not delivered yet. */
  waiting?: boolean;
}

/** What helps to find the marked thing again. Only sent, not needed on this device later. */
export interface FeedbackDetails {
  what: string;
  path: string;
  address: string;
  device: string;
}

export interface FeedbackItem {
  id: string;
  at: number;
  where: string;
  text: string;
  state: FeedbackState;
  /** A small picture of the marked thing. */
  thumb: string;
  messages: FeedbackMessage[];
  waiting?: boolean;
  /** When the text was changed after sending. */
  edited?: number;
  /** The change of the text is not delivered yet. */
  rewritten?: boolean;
  details?: FeedbackDetails;
}

type Answer = { ok: true; items?: FeedbackItem[] } | { ok: false; error: string };

/**
 * Why the feedback is not on its way: no connection was set up, the link is old, the script in the
 * sheet does not know changes yet, no internet.
 */
export type Trouble = '' | 'unconnected' | 'refused' | 'outdated' | 'offline';

const ITEMS_KEY = STORAGE_KEY + '-feedback';
const TIMEOUT = 45_000;

const newId = () => crypto.randomUUID();

function read(): FeedbackItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(ITEMS_KEY) ?? '[]') as FeedbackItem[];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

/** Keeps the feedback on this device and exchanges it with the author's Google Sheet. */
@Injectable({ providedIn: 'root' })
export class Postbox {
  private readonly all = signal(read());
  private readonly connection = signal<Connection | null>(readConnection());
  private queue: Promise<void> = Promise.resolve();

  /** The newest first. */
  readonly items = computed(() => [...this.all()].sort((a, b) => b.at - a.at));
  readonly connected = computed(() => !!this.connection());
  readonly trouble = signal<Trouble>('');
  private readonly undelivered = computed(() =>
    this.all().some((i) => i.waiting || i.rewritten || i.messages.some((m) => m.waiting)),
  );
  /* items approved sooner than the change of their text came */
  private readonly late = new Set<string>();

  constructor() {
    if (this.undelivered()) void this.sync();
  }

  reconnect() {
    this.connection.set(readConnection());
    void this.sync(true);
  }

  /** Keeps a new item at once with the state of the app, its picture may come later. */
  add(item: Omit<FeedbackItem, 'id' | 'at' | 'state' | 'messages' | 'waiting'>, appState: string) {
    const id = newId();
    void keepState(id, appState);
    const added: FeedbackItem = {
      ...item,
      id,
      at: Date.now(),
      state: 'sent',
      messages: [],
      waiting: true,
    };
    this.keep([...this.all(), added]);
    return id;
  }

  async illustrate(id: string, picture: string, thumb: string) {
    await keepPicture(id, picture);
    this.update(id, (item) => ({ ...item, thumb }));
  }

  reply(id: string, text: string) {
    this.late.delete(id);
    const message: FeedbackMessage = {
      id: newId(),
      from: 'user',
      text,
      at: Date.now(),
      waiting: true,
    };
    this.update(id, (item) => ({ ...item, messages: [...item.messages, message] }));
  }

  /** Changes the text of an item. Only possible until the author approves it. */
  rewrite(id: string, text: string) {
    this.late.delete(id);
    this.update(id, (item) => ({
      ...item,
      text,
      rewritten: true,
      edited: item.waiting ? item.edited : Date.now(),
    }));
  }

  /** True when the last change of the text came too late. */
  closed(id: string) {
    return this.late.has(id);
  }

  /** True when nothing of this item waits for sending any more. */
  delivered(id: string) {
    const item = this.all().find((i) => i.id === id);
    return !!item && !item.waiting && !item.rewritten && !item.messages.some((m) => m.waiting);
  }

  /** Sends what waits, one after another, and with `refresh` also reads the states and replies. */
  sync(refresh = false) {
    this.queue = this.queue.then(() => this.exchange(refresh));
    return this.queue;
  }

  /** The device is online again or the app was opened again. */
  retry() {
    if (this.undelivered()) void this.sync();
  }

  private async exchange(refresh: boolean) {
    const connection = this.connection();
    if (!connection) {
      this.trouble.set('unconnected');
      return;
    }
    if (!refresh && !this.undelivered()) return;
    try {
      for (const item of this.all()) {
        if (item.waiting) await this.sendItem(connection, item);
        for (const message of item.messages) {
          if (message.waiting) await this.sendReply(connection, item.id, message);
        }
      }
      let outdated = false;
      for (const { id, rewritten } of this.all()) {
        if (!rewritten) continue;
        const result = await this.sendText(connection, id);
        if (result === 'outdated') outdated = true;
        /* the approved text has to be read back */
        if (result === 'late') refresh = true;
      }
      if (refresh) {
        const answer = await this.call(connection, { action: 'list' });
        this.merge(answer.items ?? []);
      }
      this.trouble.set(outdated ? 'outdated' : '');
    } catch (error) {
      this.trouble.set(error instanceof Refused ? 'refused' : 'offline');
    }
  }

  private async sendItem(connection: Connection, item: FeedbackItem) {
    const picture = await readPicture(item.id);
    const appState = await readState(item.id);
    /* the small picture may have been added after the list was read */
    const { thumb } = this.all().find((i) => i.id === item.id) ?? item;
    const { id, at, where, text, details } = item;
    await this.call(connection, {
      action: 'send',
      item: { id, at, where, text, thumb, picture, appState, ...details },
    });
    this.update(id, ({ waiting: _, details: __, ...sent }) => sent);
    await dropFiles(id);
  }

  private async sendReply(connection: Connection, id: string, message: FeedbackMessage) {
    const { waiting: _, ...sent } = message;
    await this.call(connection, { action: 'reply', id, message: sent });
    this.update(id, (item) => ({
      ...item,
      messages: item.messages.map((m) => (m.id === message.id ? sent : m)),
    }));
  }

  private async sendText(connection: Connection, id: string) {
    const item = this.all().find((i) => i.id === id);
    if (!item) return 'sent';
    const { text, edited } = item;
    try {
      await this.call(connection, { action: 'edit', id, text, at: edited });
    } catch (error) {
      const reason = error instanceof Error ? error.message : '';
      /* the script in the sheet is older than the app */
      if (reason === 'action') return 'outdated';
      if (reason !== 'closed') throw error;
      this.late.add(id);
    }
    /* it may have been changed again in the meantime */
    this.update(id, (now) => (now.text === text ? { ...now, rewritten: undefined } : now));
    return this.late.has(id) ? 'late' : 'sent';
  }

  /* a plain text body, because a web app of Apps Script cannot answer a preflight request */
  private async call(connection: Connection, body: object) {
    const response = await fetch(`https://script.google.com/macros/s/${connection.script}/exec`, {
      method: 'POST',
      body: JSON.stringify({ code: connection.code, ...body }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const answer = (await response.json()) as Answer;
    if (!answer.ok) throw answer.error === 'code' ? new Refused() : new Error(answer.error);
    return answer;
  }

  /* the sheet decides, only what it does not have yet is kept from here */
  private merge(remote: FeedbackItem[]) {
    const here = new Map(this.all().map((i) => [i.id, i]));
    const merged = remote.map((item) => {
      const known = new Set(item.messages.map((m) => m.id));
      const waiting = (here.get(item.id)?.messages ?? []).filter(
        (m) => m.waiting && !known.has(m.id),
      );
      const messages = [...item.messages, ...waiting];
      const mine = here.get(item.id);
      if (!mine?.rewritten) return { ...item, messages };
      return { ...item, messages, text: mine.text, edited: mine.edited, rewritten: true };
    });
    const known = new Set(remote.map((i) => i.id));
    this.keep([...merged, ...this.all().filter((i) => i.waiting && !known.has(i.id))]);
  }

  private update(id: string, change: (item: FeedbackItem) => FeedbackItem) {
    this.keep(this.all().map((item) => (item.id === id ? change(item) : item)));
  }

  private keep(items: FeedbackItem[]) {
    this.all.set(items);
    try {
      localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
    } catch {
      /* storage is full or blocked, the feedback lasts until the page is closed */
    }
  }
}

/** The script does not know the code of this device. */
class Refused extends Error {}
