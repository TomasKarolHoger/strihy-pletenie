import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Prefs } from '../store/prefs';
import { Workspace } from '../store/workspace';
import { AppState } from './app-state';
import { Dictation } from './dictation';
import { IDEA, describe, drawnAgain, pathOf, placeOf, selectorOf } from './marking';
import { Postbox } from './postbox';
import type { FeedbackDetails } from './postbox';
import { takeSnapshot } from './snapshot';
import type { Snapshot } from './snapshot';

/**
 * Nothing, choosing a thing or writing an idea about none, writing about the chosen thing, or
 * answering a reply of the author.
 */
export type FeedbackMode = 'off' | 'pick' | 'write' | 'reply';

/* the text has to go even when the picture does not succeed */
const PICTURE_TIMEOUT = 10_000;
/* the draft of a new item; a draft of a reply is under the id of its item */
const NEW = '';

const device = () =>
  [
    matchMedia('(pointer: coarse)').matches ? 'dotyk' : 'myš',
    `${innerWidth} × ${innerHeight}`,
    navigator.userAgent,
  ].join(', ');

/** Giving feedback about any thing on the screen. */
@Injectable({ providedIn: 'root' })
export class Feedback {
  private readonly postbox = inject(Postbox);
  private readonly dictation = inject(Dictation);
  private readonly store = inject(Workspace);
  private readonly prefs = inject(Prefs);
  private readonly router = inject(Router);
  private readonly app = inject(AppState);

  readonly mode = signal<FeedbackMode>('off');
  readonly thing = signal<Element | null>(null);
  private selector = '';
  private readonly answered = signal(NEW);
  private readonly drafts = signal<Record<string, string>>({});
  /** What is written now. It is not lost when the screen is left before sending. */
  readonly text = computed(() => this.drafts()[this.answered()] ?? '');
  readonly canSend = computed(() => !!this.text().trim());
  /** The texts of sent items that are being changed in the list, by the id of the item. */
  readonly edits = signal<Record<string, string>>({});
  private about: ({ where: string } & FeedbackDetails) | null = null;
  /** The state of the app the feedback is about. */
  private appState = '';
  private snapshot: Promise<Snapshot | null> = Promise.resolve(null);

  start() {
    this.dictation.stop();
    /* it would cover a part of the app */
    this.store.dismiss();
    this.appState = this.app.read();
    this.answered.set(NEW);
    this.thing.set(null);
    this.snapshot = Promise.resolve(null);
    this.about = {
      where: IDEA,
      what: '',
      path: '',
      address: this.router.url,
      device: device(),
    };
    this.mode.set('pick');
  }

  mark(thing: Element) {
    const url = this.router.url;
    this.thing.set(thing);
    this.selector = selectorOf(thing);
    this.appState = this.app.read(thing);
    this.about = {
      where: placeOf(url, this.store, thing),
      what: describe(thing),
      path: pathOf(thing),
      address: url,
      device: device(),
    };
    this.mode.set('write');
  }

  /** To be called when the marked thing is no longer in the page. */
  findAgain() {
    const before = this.thing();
    const thing = before && this.mode() === 'write' && drawnAgain(before, this.selector);
    if (thing) this.thing.set(thing);
  }

  /** Takes the picture for the message, once the marked thing is in sight. */
  capture() {
    const thing = this.thing();
    if (!thing || this.mode() !== 'write') return;
    this.snapshot = takeSnapshot(thing, this.prefs.isDark()).catch(() => null);
  }

  answer(id: string, card: Element) {
    this.dictation.stop();
    this.store.dismiss();
    this.answered.set(id);
    this.thing.set(card);
    this.mode.set('reply');
  }

  list() {
    this.close();
    void this.router.navigateByUrl('/pripomienky');
  }

  write(text: string) {
    this.drafts.update((all) => ({ ...all, [this.answered()]: text }));
  }

  dictate() {
    if (this.dictation.listening()) {
      this.dictation.stop();
      return;
    }
    this.dictation.start(
      this.text(),
      (text) => this.write(text),
      (message) => this.store.notify(message),
    );
  }

  /** Leaves the mode. The text stays as a draft, for the case that it was not meant so. */
  close() {
    this.dictation.stop();
    this.mode.set('off');
    this.thing.set(null);
  }

  cancel() {
    const [mode, thing, text, key] = [this.mode(), this.thing(), this.text(), this.answered()];
    this.close();
    if (!text.trim()) return;
    this.drafts.update((all) => ({ ...all, [key]: '' }));
    this.store.notify('Pripomienka je zrušená.', () => {
      this.answered.set(key);
      this.write(text);
      this.thing.set(thing);
      this.mode.set(mode);
    });
  }

  async send() {
    const text = this.text().trim();
    if (!text) return;
    const id = this.answered();
    const reply = this.mode() === 'reply';
    const { about, snapshot, appState } = this;
    this.write('');
    this.close();
    if (reply) {
      this.postbox.reply(id, text);
      await this.deliver(id);
      return;
    }
    if (!about) return;
    const { where, ...details } = about;
    const added = this.postbox.add({ where, text, thumb: '', details }, appState);
    this.store.notify('Odosiela sa…');
    const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), PICTURE_TIMEOUT));
    const picture = await Promise.race([snapshot, late]);
    if (picture) await this.postbox.illustrate(added, picture.picture, picture.thumb);
    await this.deliver(added);
  }

  edit(id: string, text: string) {
    this.edits.update((all) => ({ ...all, [id]: text }));
  }

  private endEdit(id: string) {
    this.edits.update(({ [id]: _, ...others }) => others);
  }

  cancelEdit(id: string, before: string) {
    const text = this.edits()[id];
    this.endEdit(id);
    if (text.trim() === before) return;
    this.store.notify('Úprava je zrušená.', () => this.edit(id, text));
  }

  async saveEdit(id: string, before: string) {
    const text = this.edits()[id].trim();
    if (!text) return;
    this.endEdit(id);
    if (text === before) return;
    this.postbox.rewrite(id, text);
    await this.deliver(id, 'Úprava je odoslaná.');
  }

  private async deliver(id: string, done = 'Ďakujeme, odoslané.') {
    const show = () => void this.router.navigateByUrl('/pripomienky');
    this.store.notify('Odosiela sa…');
    await this.postbox.sync();
    const listed = this.router.url === '/pripomienky';
    const tell = (message: string) =>
      this.store.notify(message, listed ? undefined : show, 'Zobraziť');
    if (this.postbox.closed(id)) tell('Tomáš ju medzitým posúdil, už sa nedá upraviť.');
    else if (this.postbox.delivered(id)) tell(done);
    else if (this.postbox.trouble() !== 'offline') tell('Uložené, zatiaľ iba v tomto zariadení.');
    else if (navigator.onLine === false) tell('Uložené. Odošle sa, keď bude internet.');
    else tell('Uložené. Odošle sa neskôr samo.');
  }
}
