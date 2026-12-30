import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { STORAGE_KEY } from './storage-keys';

export type Theme = 'auto' | 'light' | 'dark';
export type TextSize = 'normal' | 'big' | 'bigger';

interface Saved {
  /** 2 since the light look became the default. */
  v: number;
  theme: Theme;
  sound: boolean;
  vibration: boolean;
  awake: boolean;
  text: TextSize;
}

const PREFS_KEY = STORAGE_KEY + '-prefs';
const DEFAULTS: Saved = {
  v: 2,
  theme: 'light',
  sound: false,
  vibration: true,
  awake: true,
  text: 'normal',
};

function read(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Saved> | null;
    if (!saved) return DEFAULTS;
    /* 'auto' saved before was only the old default, nobody had to choose it */
    if (!saved.v && saved.theme === 'auto') delete saved.theme;
    return { ...DEFAULTS, ...saved, v: DEFAULTS.v };
  } catch {
    return DEFAULTS;
  }
}

/** Settings of this device: the look and what happens while knitting. */
@Injectable({ providedIn: 'root' })
export class Prefs {
  private readonly document = inject(DOCUMENT);
  private readonly initial = read();
  readonly theme = signal(this.initial.theme);
  readonly sound = signal(this.initial.sound);
  readonly vibration = signal(this.initial.vibration);
  /** Keep the screen on while knitting. */
  readonly awake = signal(this.initial.awake);
  /** Size of the written instructions. */
  readonly text = signal(this.initial.text);
  private audio?: AudioContext;

  constructor() {
    effect(() => {
      const root = this.document.documentElement;
      if (this.theme() === 'auto') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', this.theme());
    });
    /* the bar of the phone and of the installed window has the colour of the side menu */
    effect(() => {
      const bar = this.document.querySelector('meta[name="theme-color"]');
      bar?.setAttribute('content', this.isDark() ? '#17161f' : '#f9f8fc');
    });
    effect(() => this.document.documentElement.setAttribute('data-text', this.text()));
    effect(() => {
      const saved = this.saved();
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(saved));
      } catch {
        /* blocked storage: the settings last until the page is closed */
      }
    });
  }

  saved(): Saved {
    return {
      v: DEFAULTS.v,
      theme: this.theme(),
      sound: this.sound(),
      vibration: this.vibration(),
      awake: this.awake(),
      text: this.text(),
    };
  }

  isDark() {
    const theme = this.theme();
    if (theme !== 'auto') return theme === 'dark';
    return !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }

  toggleTheme() {
    this.theme.set(this.isDark() ? 'light' : 'dark');
  }

  /** Tells the knitter that the next row needs work. */
  signalWork() {
    if (this.vibration()) navigator.vibrate?.(70);
    if (this.sound()) this.beep();
  }

  private beep() {
    if (typeof AudioContext === 'undefined') return;
    this.audio ??= new AudioContext();
    void this.audio.resume();
    const tone = this.audio.createOscillator();
    const volume = this.audio.createGain();
    const now = this.audio.currentTime;
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.2, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    tone.connect(volume).connect(this.audio.destination);
    tone.start(now);
    tone.stop(now + 0.25);
  }
}
