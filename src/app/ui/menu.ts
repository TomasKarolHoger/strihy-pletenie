import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { ViewState } from '../store/view-state';
import { Icon } from './icon';

/** The button with three dots and the list of actions under it. */
@Component({
  selector: 'app-menu',
  imports: [Icon],
  host: {
    class: 'menu',
    '(document:click)': 'outside($event)',
    '(keydown.escape)': 'open.set(false)',
  },
  template: `<button
      type="button"
      class="icb"
      [attr.aria-label]="label()"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      <app-icon name="more" />
    </button>
    <div class="menu-list" [hidden]="!open()" (click)="picked($event)">
      <ng-content />
    </div>`,
})
export class Menu {
  readonly label = input('Ďalšie možnosti');
  readonly open = signal(false);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    /* there is one on a screen */
    inject(ViewState).keep('menu.open', this.open);
  }

  outside(event: Event) {
    /* an open menu stays, so that feedback can be given about it too */
    if ((event.target as Element).closest?.('[appFeedbackButton]')) return;
    if (!event.composedPath().includes(this.element)) this.open.set(false);
  }

  picked(event: Event) {
    if ((event.target as HTMLElement).closest('button')) this.open.set(false);
  }
}
