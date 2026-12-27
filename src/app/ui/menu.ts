import { Component, ElementRef, inject, input, signal } from '@angular/core';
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

  outside(event: Event) {
    if (!event.composedPath().includes(this.element)) this.open.set(false);
  }

  /* an item marked data-keep asks for a second press, so the list stays open */
  picked(event: Event) {
    const button = (event.target as HTMLElement).closest('button');
    if (button && !button.hasAttribute('data-keep')) this.open.set(false);
  }
}
