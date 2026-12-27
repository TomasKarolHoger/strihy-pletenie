import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { STORAGE_KEY } from './storage-keys';

export type Theme = 'auto' | 'light' | 'dark';

interface Saved {
  theme: Theme;
  sound: boolean;
  vibration: boolean;
  awake: boolean;
}

const PREFS_KEY = STORAGE_KEY + '-prefs';
const DEFAULTS: Saved = { theme: 'auto', sound: false, vibration: true, awake: true };

function read(): Saved {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as object) };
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
  private audio?: AudioContext;

  constructor() {
    effect(() => {
      const root = this.document.documentElement;
      if (this.theme() === 'auto') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', this.theme());
    });
    effect(() => {
      const saved: Saved = {
        theme: this.theme(),
        sound: this.sound(),
        vibration: this.vibration(),
        awake: this.awake(),
      };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(saved));
      } catch {
        /* blocked storage: the settings last until the page is closed */
      }
    });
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
