import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { readDocs } from '../store/docs';
import type { Doc } from '../store/docs';
import { STORAGE_KEY } from '../store/storage-keys';
import { Workspace } from '../store/workspace';
import { CLOUD } from './config';
import type { Cloud, Person } from './firebase';
import { notKept, outgoing, printOf, receive } from './sync';
import type { CloudRecord, Known } from './sync';

/** What this device remembers about the account it was last connected with. */
interface Memory {
  person: string;
  known: Known;
}

/** `off` nobody is signed in, `wait` something is on its way, `ok` both sides are the same. */
export type SyncState = 'off' | 'wait' | 'ok' | 'offline' | 'failed';

const MEMORY_KEY = STORAGE_KEY + '-account';
/* rows are counted quickly, they are sent together */
const PAUSE = 2500;
const RETRY = 60_000;
const PATIENCE = 15_000;

function readMemory(): Memory | null {
  try {
    return JSON.parse(localStorage.getItem(MEMORY_KEY) ?? 'null') as Memory | null;
  } catch {
    return null;
  }
}

function writeMemory(memory: Memory) {
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
    return true;
  } catch {
    return false;
  }
}

/** The signed-in person and the exchange of the projects with their account. */
@Injectable({ providedIn: 'root' })
export class Account {
  private readonly store = inject(Workspace);
  private readonly document = inject(DOCUMENT);
  readonly person = signal<Person | null>(null);
  private readonly connected = signal(true);
  private readonly refused = signal(false);
  private readonly pending = signal(true);
  readonly state = computed<SyncState>(() => {
    if (!this.person()) return 'off';
    if (this.refused()) return 'failed';
    if (!this.connected()) return 'offline';
    return this.pending() ? 'wait' : 'ok';
  });
  readonly signingIn = signal(false);
  /** Stands for the person in the round picture. */
  readonly initial = computed(() => this.person()?.name.trim().charAt(0).toUpperCase() ?? '');

  private cloud?: Promise<Cloud>;
  private stopWatching?: () => void;
  /** The first answer has come, before that nothing may be sent. */
  private ready = false;
  private sending = false;
  /** Stops waiting for the answer to a write. */
  private giveUp?: () => void;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    /* only a device with an account downloads the code for it at the start */
    if (readMemory()) void this.open().catch(() => undefined);
    effect(() => {
      this.store.records();
      untracked(() => this.sendSoon());
    });
    const view = this.document.defaultView;
    view?.addEventListener('online', () => {
      this.connected.set(true);
      /* an attempt from the time without the internet would wait long before the next try */
      this.giveUp?.();
      if (readMemory()) void this.open().catch(() => undefined);
      this.sendSoon(0);
    });
    view?.addEventListener('offline', () => this.connected.set(false));
    this.document.addEventListener('visibilitychange', () => this.sendSoon(0));
  }

  /** Gets the service ready, so the window of Google can open right after a press. */
  open() {
    this.cloud ??= import('./firebase').then(({ openCloud }) => {
      const cloud = openCloud(CLOUD);
      cloud.onPerson((person) => this.connect(cloud, person));
      return cloud;
    });
    /* without the internet it can be tried again later */
    this.cloud.catch(() => (this.cloud = undefined));
    return this.cloud;
  }

  async signIn() {
    if (this.signingIn()) return;
    this.signingIn.set(true);
    try {
      await (await this.open()).signIn();
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      /* closing the window is not a mistake */
      if (!/popup-closed|cancelled-popup|user-cancelled/.test(code)) {
        this.store.notify(
          code === 'auth/popup-blocked'
            ? 'Prehliadač zablokoval okno na prihlásenie. Povoľte ho a skúste to znova.'
            : 'Prihlásenie sa nepodarilo. Skontrolujte internet a skúste to znova.',
        );
      }
    } finally {
      this.signingIn.set(false);
    }
  }

  /** The projects stay on the device, they are only not sent anywhere any more. */
  async signOut() {
    this.store.flush();
    await this.send();
    await (await this.open()).signOut();
  }

  private connect(cloud: Cloud, person: Person | null) {
    this.stopWatching?.();
    this.stopWatching = undefined;
    this.ready = false;
    this.person.set(person);
    this.refused.set(false);
    this.pending.set(true);
    if (!person) return;
    const memory = readMemory();
    if (memory?.person !== person.id) {
      if (memory) {
        this.store.flush();
        this.store.replaceRecords(notKept(readDocs() ?? [], memory.known));
      }
      writeMemory({ person: person.id, known: {} });
    }
    this.stopWatching = cloud.watch(
      person.id,
      (records) => {
        this.connected.set(records !== null);
        if (records) this.take(person, records);
      },
      () => this.refused.set(true),
    );
  }

  private take(person: Person, records: Map<string, CloudRecord>) {
    /* what is being changed right now takes part as well */
    this.store.flush();
    const docs = readDocs();
    const memory = readMemory();
    /* storage that cannot be read must not look like deleted projects */
    if (!docs || memory?.person !== person.id) {
      this.refused.set(true);
      return;
    }
    const next = receive(docs, memory.known, records);
    if (!this.store.replaceRecords(next.docs)) {
      this.refused.set(true);
      return;
    }
    writeMemory({ ...memory, known: next.known });
    this.ready = true;
    this.sendSoon(0);
  }

  private sendSoon(ms = PAUSE) {
    if (!this.ready) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.send(), ms);
  }

  private async send() {
    const person = this.person();
    if (!person || !this.ready || this.sending) return;
    clearTimeout(this.timer);
    const list = this.waiting(person);
    this.pending.set(list.size > 0);
    if (!list.size) return;
    this.sending = true;
    let next = RETRY;
    try {
      const cloud = await this.open();
      for (const [id, doc] of list) {
        if (await this.write(cloud, person, id, doc)) next = PAUSE;
      }
      this.refused.set(false);
      this.connected.set(true);
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      if (/permission-denied|resource-exhausted/.test(code)) this.refused.set(true);
      else if (this.connected() && navigator.onLine) next = PAUSE * 4;
    } finally {
      this.sending = false;
    }
    const left = this.waiting(person).size;
    this.pending.set(left > 0);
    if (left) this.sendSoon(next);
  }

  /* false when another device was faster, its record arrives through the watching */
  private async write(cloud: Cloud, person: Person, id: string, doc: Doc | undefined) {
    const now = { rev: crypto.randomUUID(), print: printOf(doc) };
    const { sent = [], ...seen } = readMemory()?.known[id] ?? { rev: '', print: '' };
    /* remembered first: the page can be closed before the answer comes */
    this.remember(person, id, { ...seen, sent: [...sent.slice(-4), now] });
    const answer = cloud.write(person.id, id, seen.rev || undefined, {
      rev: now.rev,
      deleted: !doc,
      upd: doc?.t === 'projekt' ? doc.upd : Date.now(),
      doc: doc ? JSON.stringify(doc) : '',
    });
    let timer;
    const tooLong = new Promise<never>((_, reject) => {
      this.giveUp = () => reject(new Error('no answer'));
      timer = setTimeout(this.giveUp, PATIENCE);
    });
    try {
      const done = await Promise.race([answer, tooLong]);
      if (done) this.remember(person, id, now);
      return done;
    } finally {
      clearTimeout(timer);
      this.giveUp = undefined;
      /* a late answer is not needed, the watching tells about the record */
      answer.catch(() => false);
    }
  }

  private waiting(person: Person) {
    const docs = readDocs();
    const memory = readMemory();
    if (!docs || memory?.person !== person.id) return new Map<string, undefined>();
    return outgoing(docs, memory.known);
  }

  private remember(person: Person, id: string, seen: Known[string]) {
    const memory = readMemory();
    if (memory?.person !== person.id) return;
    writeMemory({ ...memory, known: { ...memory.known, [id]: seen } });
  }
}
