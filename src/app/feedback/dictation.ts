import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/* the types of the browser do not have the Web Speech API yet */
interface Recognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  abort(): void;
}
interface RecognitionEvent extends Event {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
type RecognitionType = new () => Recognition;

const PROBLEMS: Record<string, string> = {
  'not-allowed':
    'Mikrofón nie je povolený. Povoľte ho v prehliadači, alebo použite mikrofón na klávesnici.',
  'audio-capture': 'Mikrofón sa nenašiel.',
  network: 'Diktovanie potrebuje internet. Text môžete napísať.',
  other: 'Diktovanie teraz nefunguje. Text môžete napísať.',
};
/* breaks of silence after which the microphone is turned off */
const SILENT_ROUNDS = 3;

const recognitionType = () => {
  const scope = globalThis as unknown as Record<string, RecognitionType | undefined>;
  return scope['SpeechRecognition'] ?? scope['webkitSpeechRecognition'];
};

/** Joins what was written before with what was just said. */
export function join(before: string, said: string) {
  const words = said.trim();
  const start = before.trimEnd();
  if (!words) return before;
  const sentence = !start || /[.!?]$/.test(start);
  return (start ? start + ' ' : '') + (sentence ? words[0].toUpperCase() + words.slice(1) : words);
}

/** Turns speech into text with the recognition built into the browser. No sound is kept. */
@Injectable({ providedIn: 'root' })
export class Dictation {
  readonly supported = !!recognitionType();
  readonly listening = signal(false);
  private current?: Recognition;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Listens until it is stopped or it is quiet for long. `write` gets the whole text so far. */
  start(before: string, write: (text: string) => void, fail: (message: string) => void) {
    const Type = recognitionType();
    if (!Type) return;
    this.stop();
    const recognition = new Type();
    recognition.lang = 'sk-SK';
    recognition.interimResults = true;
    /* Android repeats the words when it is continuous, it is started again after each sentence */
    recognition.continuous = !/android/i.test(navigator.userAgent);
    let base = before;
    let text = before;
    let heard = false;
    let silent = 0;
    const mine = () => this.current === recognition;

    recognition.addEventListener('result', (event) => {
      if (!mine()) return;
      const results = Array.from((event as RecognitionEvent).results);
      text = results.reduce((all, r) => join(all, r[0].transcript), base);
      heard = true;
      write(text);
    });
    recognition.addEventListener('error', (event) => {
      if (!mine()) return;
      const code = (event as Event & { error: string }).error;
      if (code === 'no-speech' || code === 'aborted') return;
      this.stop();
      fail(PROBLEMS[code === 'service-not-allowed' ? 'not-allowed' : code] ?? PROBLEMS['other']);
    });
    /* the browser ends by itself after a pause */
    recognition.addEventListener('end', () => {
      if (!mine()) return;
      silent = heard ? 0 : silent + 1;
      if (silent >= SILENT_ROUNDS) {
        this.stop();
        return;
      }
      base = text;
      heard = false;
      this.run(recognition);
    });

    this.current = recognition;
    this.listening.set(true);
    this.run(recognition);
  }

  stop() {
    const recognition = this.current;
    this.current = undefined;
    this.listening.set(false);
    recognition?.abort();
  }

  private run(recognition: Recognition) {
    try {
      recognition.start();
    } catch {
      this.stop();
    }
  }
}
