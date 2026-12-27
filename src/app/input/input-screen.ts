import { Component, ElementRef, afterRenderEffect, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { isPhone } from '../ui/layout';
import { CutSection } from './cut-section';
import { FinishedSection } from './finished-section';
import { GarmentSection } from './garment-section';
import { GaugeSection } from './gauge-section';
import { PatternSection } from './pattern-section';
import { SizeSection } from './size-section';
import { YarnSection } from './yarn-section';

export const PARTS: Record<string, string> = {
  vyrobok: 'Výrobok',
  vzorka: 'Stroj a vzorka',
  priadza: 'Priadza',
  velkost: 'Veľkosť',
  strih: 'Strih',
  vzory: 'Vzory a patenty',
  miery: 'Miery výrobku',
};

/**
 * Everything the user enters for one project: a list of sections that open on a press. With
 * `only` set, just those sections are shown, open, as one screen of a phone or of the guide.
 */
@Component({
  selector: 'section[appInputScreen]',
  imports: [
    CutSection,
    FinishedSection,
    GarmentSection,
    GaugeSection,
    PatternSection,
    SizeSection,
    YarnSection,
  ],
  host: { '[class.only]': '!!only()', '(click)': 'press($event)' },
  template: `<details appGarmentSection data-part="vyrobok" [hidden]="hides()['vyrobok']"></details>
    <details appGaugeSection data-part="vzorka" [hidden]="hides()['vzorka']"></details>
    <details appYarnSection data-part="priadza" [hidden]="hides()['priadza']"></details>
    <details appSizeSection data-part="velkost" [hidden]="hides()['velkost']"></details>
    <details appCutSection data-part="strih" [hidden]="hides()['strih']"></details>
    <details appPatternSection data-part="vzory" [hidden]="hides()['vzory']"></details>
    <details appFinishedSection data-part="miery" [hidden]="hides()['miery']"></details>`,
})
export class InputScreen {
  readonly only = input<readonly string[] | null>(null);
  private readonly router = inject(Router);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly hides = computed(() => {
    const only = this.only();
    return Object.fromEntries(Object.keys(PARTS).map((p) => [p, !!only && !only.includes(p)]));
  });

  constructor() {
    afterRenderEffect(() => {
      const only = this.only();
      for (const details of this.element.querySelectorAll<HTMLDetailsElement>('details.s')) {
        details.open = !!only?.includes(details.dataset['part']!);
      }
    });
  }

  press(event: Event) {
    const summary = (event.target as HTMLElement).closest('details.s > summary');
    if (!summary) return;
    if (this.only()) event.preventDefault();
    else if (isPhone()) {
      event.preventDefault();
      const part = (summary.parentElement as HTMLElement).dataset['part'];
      void this.router.navigate(['/projekt/zadanie', part]);
    }
  }
}
