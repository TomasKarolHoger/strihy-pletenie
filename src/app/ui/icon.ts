import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ICONS } from './icons';
import type { IconName } from './icons';

/** One icon; its size and colour follow the styles of the element around it. */
@Component({
  selector: 'app-icon',
  host: { 'aria-hidden': 'true', '[innerHTML]': 'svg()' },
  template: '',
})
export class Icon {
  readonly name = input.required<IconName>();
  private readonly sanitizer = inject(DomSanitizer);
  /* the markup comes from the fixed list above */
  readonly svg = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(`<svg viewBox="0 0 48 48">${ICONS[this.name()]}</svg>`),
  );
}
