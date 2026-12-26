import { Component, computed, inject } from '@angular/core';
import { yarnHint } from '../pattern';
import type { Yarn } from '../pattern';
import { COLORS } from '../store/choices';
import { inputValue, parseNumber } from '../store/text';
import { Workspace } from '../store/workspace';
import { AppValue } from '../ui/app-value';
import { openOnStart } from './section-open';

type NumberKey = 'ww' | 'wh' | 'wt';

@Component({
  selector: 'details[appYarnSection]',
  imports: [AppValue],
  host: { class: 's', '[attr.open]': 'open' },
  templateUrl: './yarn-section.html',
})
export class YarnSection {
  readonly store = inject(Workspace);
  readonly open = openOnStart(false);
  readonly colors = COLORS;
  readonly value = inputValue;
  readonly kinds = [
    'Vlna',
    'Merino',
    'Alpaka',
    'Mohér',
    'Bavlna',
    'Bambus',
    'Ľan',
    'Akryl',
    'Zmes s vlnou',
    'Zmes s bavlnou',
  ];
  readonly swatchFields: readonly [NumberKey, string, string][] = [
    ['ww', 'Šírka', 'cm'],
    ['wh', 'Výška', 'cm'],
    ['wt', 'Hmotnosť', 'g'],
  ];
  readonly yarn = computed(() => this.store.project().yarn);
  readonly hint = computed(() => {
    const hint = yarnHint(this.yarn().m100, this.yarn().ply);
    if (!hint) return '';
    const mach = this.store.project().mach;
    return hint.t + (hint.m && hint.m !== mach ? ` Zvolený máte ${mach.toUpperCase()}.` : '');
  });

  set<K extends keyof Yarn>(key: K, value: Yarn[K]) {
    this.store.change((st) => (st.yarn[key] = value), 'y-' + key);
  }

  /* an empty field is kept as no value, the calculation then skips the yarn amount */
  setNumber(key: NumberKey | 'm100', text: string) {
    this.set(key, parseNumber(text) as number);
  }

  setColor(color: string, tag = '') {
    this.store.change((st) => (st.col = color), tag);
  }
}
