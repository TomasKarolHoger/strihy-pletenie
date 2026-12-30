import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Account } from '../account/account';
import { Prefs } from '../store/prefs';
import { ViewState } from '../store/view-state';
import { Workspace } from '../store/workspace';

/* the parts of the page that show the app, without the strip and the line of the feedback */
const elements = <T extends Element>(selector: string) =>
  [...document.querySelectorAll<T>(`app-root ${selector}`)].filter(
    (e) => !e.closest('[data-feedback]'),
  );

/** The way to exactly this element, as a selector. */
export function selectorOf(element: Element) {
  const steps: string[] = [];
  for (let e = element; e.localName !== 'app-root' && e.parentElement; e = e.parentElement) {
    steps.unshift(`:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`);
  }
  return ['app-root', ...steps].join(' > ');
}

const fieldOf = (field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => ({
  at: selectorOf(field),
  value: field.value,
  checked: 'checked' in field ? field.checked : undefined,
});

/**
 * Everything needed to open the app exactly as it is now. `e2e/state.ts` does that, so a
 * change here has to be made there too. The link to the author, the feedback sent before and the
 * name of the person in the account are left out.
 */
@Injectable({ providedIn: 'root' })
export class AppState {
  private readonly store = inject(Workspace);
  private readonly prefs = inject(Prefs);
  private readonly view = inject(ViewState);
  private readonly account = inject(Account);
  private readonly router = inject(Router);

  /** As text, or empty when it cannot be made: the words are more important. */
  read(thing?: Element) {
    try {
      return JSON.stringify(this.collect(thing));
    } catch (error) {
      console.error(error);
      return '';
    }
  }

  private collect(thing?: Element) {
    const root = document.documentElement;
    return {
      version: 1,
      build: BUILD,
      at: Date.now(),
      url: this.router.url,
      /* the open project with the place in the knitting, all that is saved, and the settings */
      open: this.store.openState(),
      docs: this.store.records(),
      prefs: this.prefs.saved(),
      view: this.view.read(),
      signedIn: !!this.account.person(),
      window: {
        width: innerWidth,
        height: innerHeight,
        scale: devicePixelRatio,
        touch: matchMedia('(pointer: coarse)').matches,
        dark: matchMedia('(prefers-color-scheme: dark)').matches,
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language,
        browser: navigator.userAgent,
      },
      page: {
        x: root.scrollLeft,
        y: root.scrollTop,
        unfolded: elements('details[open]').map(selectorOf),
        fields: elements<HTMLInputElement>('input:not([type="file"])')
          .concat(elements('select'), elements('textarea'))
          .map(fieldOf),
        scrolled: elements('*')
          .filter((e) => e.scrollTop || e.scrollLeft)
          .map((e) => ({ at: selectorOf(e), x: e.scrollLeft, y: e.scrollTop })),
      },
      thing: thing && selectorOf(thing),
    };
  }
}
