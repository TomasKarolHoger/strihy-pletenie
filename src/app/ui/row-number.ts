import { Component, computed, input } from '@angular/core';
import { rc3 } from '../pattern';

/** The state of the row counter, in three windows like on the machine. */
@Component({
  selector: 'app-row-number',
  host: { class: 'rc', role: 'img', '[attr.aria-label]': 'rc()' },
  template: `@for (d of digits(); track $index) {
    <i
      ><b>{{ d }}</b></i
    >
  }`,
})
export class RowNumber {
  readonly rc = input.required<number>();
  readonly digits = computed(() => [...rc3(this.rc())]);
}

/** Marks a counter state inside a sentence, for RowText. */
export const mark = (rc: number) => `{${rc}}`;

/** A sentence where the marked counter states look like the counter. */
@Component({
  selector: 'app-row-text',
  imports: [RowNumber],
  template: `@for (part of parts(); track $index) {
    @if (part.rc !== null) {
      <app-row-number [rc]="part.rc" />
    } @else {
      <ng-container>{{ part.text }}</ng-container>
    }
  }`,
})
export class RowText {
  readonly text = input.required<string>();
  /* splitting by a group leaves the marked numbers at the odd places */
  readonly parts = computed(() =>
    this.text()
      .split(/\{(\d+)\}/)
      .map((text, i) => ({ text, rc: i % 2 ? Number(text) : null }))
      .filter((part) => part.rc !== null || part.text),
  );
}
