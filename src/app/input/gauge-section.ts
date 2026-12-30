import { Component, computed, inject, signal } from '@angular/core';
import { fmt, pat } from '../pattern';
import type { MachineId, SwatchGauge } from '../pattern';
import type { Choice } from '../store/choices';
import { inputValue, parseNumber } from '../store/text';
import { ViewState } from '../store/view-state';
import { Workspace } from '../store/workspace';
import { AppValue } from '../ui/app-value';
import { Segment } from '../ui/segment';

type GaugeKey = Exclude<keyof SwatchGauge, 'mode' | 'rib'>;
type GaugeField = readonly [key: GaugeKey, label: string, unit?: string];

const GAUGE_FIELDS: Record<string, GaugeField[]> = {
  '10': [
    ['s10', 'Očká na 10 cm'],
    ['r10', 'Riadky na 10 cm'],
  ],
  '1': [
    ['s1', 'Očká na 1 cm'],
    ['r1', 'Riadky na 1 cm'],
  ],
  m: [
    ['ms', 'Napočítané očká'],
    ['mw', 'na šírke', 'cm'],
    ['mr', 'Napočítané riadky'],
    ['mh', 'na výške', 'cm'],
  ],
};

/* what to count in a swatch so the numbers agree with the instructions */
export const HOW_TO_COUNT: Record<string, string> = {
  st: '',
  rib: 'Rátajte hladké aj obrátené očká.',
  lat: 'Rátajte hladké aj obrátené očká.',
  half: 'Rátajte hladké aj obrátené očká, riadky podľa počítadla.',
  full: 'Rátajte hladké aj obrátené očká, riadky podľa počítadla.',
  all: 'Rátajte očká len na jednom lôžku.',
  mock: 'Rátajte aj vynechané ihly.',
};

@Component({
  selector: 'details[appGaugeSection]',
  imports: [AppValue, Segment],
  host: { class: 's' },
  templateUrl: './gauge-section.html',
})
export class GaugeSection {
  readonly store = inject(Workspace);
  readonly machines: Choice[] = [
    ['sk280', 'SK280'],
    ['sk155', 'SK155'],
  ];
  readonly modes: Choice[] = [
    ['10', 'Na 10 cm'],
    ['1', 'Na 1 cm'],
    ['m', 'Iný rozmer'],
  ];
  readonly fmt = fmt;
  readonly value = inputValue;
  readonly selected = signal('');

  readonly view = computed(() => {
    const st = this.store.project();
    const res = this.store.result();
    const pattern = pat(res.main);
    const count = HOW_TO_COUNT[pattern.kind];
    return {
      st,
      res,
      pattern,
      count,
      fields: GAUGE_FIELDS[st.ga.mode],
      machine: st.mach.toUpperCase(),
    };
  });
  /* the chosen swatch is forgotten once it is deleted */
  readonly swatch = computed(() =>
    this.store.swatches().some((s) => s.id === this.selected()) ? this.selected() : '',
  );

  constructor() {
    inject(ViewState).keep('gauge.swatch', this.selected);
  }

  /** Without a number above zero nothing can be calculated. */
  wrong(value: unknown) {
    return !(typeof value === 'number' && value > 0);
  }

  setMachine(value: string) {
    this.store.setMachine(value as MachineId);
  }

  setTwoBeds(on: boolean) {
    this.store.change((st) => (st.two155 = on));
  }

  setValue(key: GaugeKey, text: string) {
    this.store.setGaugeValue(key, parseNumber(text));
  }

  useSwatch(id: string) {
    this.selected.set(id);
    this.store.useSwatch(id);
  }

  save() {
    this.selected.set(this.store.saveSwatch());
  }

  remove() {
    this.store.deleteSwatch(this.swatch());
  }
}
