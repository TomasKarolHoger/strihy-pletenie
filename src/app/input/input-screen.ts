import { Component } from '@angular/core';
import { CutSection } from './cut-section';
import { FinishedSection } from './finished-section';
import { GarmentSection } from './garment-section';
import { GaugeSection } from './gauge-section';
import { PatternSection } from './pattern-section';
import { SizeSection } from './size-section';
import { YarnSection } from './yarn-section';

/** Everything the user enters for one project. */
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
  template: `<details appGarmentSection></details>
    <details appGaugeSection></details>
    <details appYarnSection></details>
    <details appSizeSection></details>
    <details appCutSection></details>
    <details appPatternSection></details>
    <details appFinishedSection></details>`,
})
export class InputScreen {}
