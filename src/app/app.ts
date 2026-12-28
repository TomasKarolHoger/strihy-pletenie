import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Account } from './account/account';
import { FeedbackLayer } from './feedback/feedback-layer';
import { Installable } from './store/installable';
import { Prefs } from './store/prefs';
import { Workspace } from './store/workspace';
import { Icon } from './ui/icon';

export const APP_NAME = 'KnitDraft';

@Component({
  imports: [FeedbackLayer, Icon, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
  host: {
    '(window:pagehide)': 'store.flush()',
    '(document:visibilitychange)': 'saveWhenHidden()',
  },
})
export class App {
  readonly store = inject(Workspace);
  readonly prefs = inject(Prefs);
  readonly installable = inject(Installable);
  readonly account = inject(Account);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly url = signal('/');

  /** A project narrows the side bar on smaller screens, knitting and the guide have none. */
  readonly layout = computed(() => {
    const url = this.url();
    if (url.startsWith('/projekt/pletiem') || url.startsWith('/novy')) return 'focus';
    return url.startsWith('/projekt') ? 'project' : 'full';
  });

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        const before = this.url();
        /* an offer to take something back belongs to the screen where it was made */
        if (this.store.toastAction()) this.store.dismiss();
        this.url.set(e.urlAfterRedirects);
        /* a new project made from a saved one is kept once its screen is left */
        const choosing = e.urlAfterRedirects === '/projekt/zadanie/vyrobok';
        if (before.startsWith('/projekt') && !choosing) this.store.flush();
      });
    effect(() => {
      const url = this.url();
      const screen = url.startsWith('/projekt')
        ? this.store.title()
        : ((this.router.routerState.snapshot.root.firstChild?.data['name'] as string) ?? '');
      this.document.title = screen ? `${screen}, ${APP_NAME}` : APP_NAME;
    });
  }

  saveWhenHidden() {
    if (this.document.hidden) this.store.flush();
    else this.installable.check();
  }

  update() {
    this.store.flush();
    this.installable.reload();
  }
}
