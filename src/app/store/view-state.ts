import { DestroyRef, Injectable, inject } from '@angular/core';
import type { WritableSignal } from '@angular/core';
import { STORAGE_KEY } from './storage-keys';

/** Values for the next start of the app, written only by `e2e/state.ts`. */
const VIEW_KEY = STORAGE_KEY + '-view';

function given(): Record<string, unknown> {
  try {
    const text = sessionStorage.getItem(VIEW_KEY);
    sessionStorage.removeItem(VIEW_KEY);
    return JSON.parse(text ?? '{}') as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * What is on the screen but is not saved anywhere: an open menu, a searched word, the steps back.
 * Feedback takes it along, so that the author can open the app exactly as it was.
 */
@Injectable({ providedIn: 'root' })
export class ViewState {
  private readonly given = given();
  private readonly kept = new Map<string, WritableSignal<unknown>>();

  /** To be called while the owner of the value is being created. */
  keep<T>(name: string, value: WritableSignal<T>) {
    if (name in this.given) {
      value.set(this.given[name] as T);
      delete this.given[name];
    }
    const kept = value as WritableSignal<unknown>;
    this.kept.set(name, kept);
    inject(DestroyRef).onDestroy(() => {
      if (this.kept.get(name) === kept) this.kept.delete(name);
    });
  }

  read(): Record<string, unknown> {
    return Object.fromEntries([...this.kept].map(([name, value]) => [name, value()]));
  }
}
