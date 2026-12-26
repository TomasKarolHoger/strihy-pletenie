import { Component, input, output } from '@angular/core';
import type { Choice } from '../store/choices';

/** A row of buttons of which one is pressed. */
@Component({
  selector: 'div[appSegment]',
  host: { class: 'seg', role: 'group' },
  template: `@for (item of items(); track item[0]) {
    <button type="button" [attr.aria-pressed]="item[0] === value()" (click)="pick.emit(item[0])">
      {{ item[1] }}
    </button>
  }`,
})
export class Segment {
  readonly items = input.required<readonly Choice[]>();
  readonly value = input.required<string>();
  readonly pick = output<string>();
}
