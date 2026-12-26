import { Component, computed, inject } from '@angular/core';
import { KIND, NOSIZE, fmt, sizesFor } from '../pattern';
import type { Group } from '../pattern';
import { GROUPS } from '../store/choices';
import type { Choice } from '../store/choices';
import { low1 } from '../store/text';
import { Workspace } from '../store/workspace';
import { AppValue } from '../ui/app-value';
import { Segment } from '../ui/segment';
import { MeasureList } from './measure-list';
import { openOnStart } from './section-open';

@Component({
  selector: 'details[appSizeSection]',
  imports: [AppValue, MeasureList, Segment],
  host: { class: 's', '[attr.open]': 'open' },
  templateUrl: './size-section.html',
})
export class SizeSection {
  readonly store = inject(Workspace);
  readonly open = openOnStart(false);

  readonly view = computed(() => {
    const st = this.store.project();
    const kind = KIND[st.g];
    const womenOnly = kind === 'skirt' || st.g === 'saty';
    const mine = st.grp === 'v';
    const body = this.store.result().fields.list.filter((f) => f.body);
    const bodyWomen: Choice[] = [
      ['d', 'Žena'],
      ['p', 'Muž'],
      ['k', 'Dieťa'],
    ];
    let label = 'Veľkosť';
    if (kind === 'foot') label = 'Veľkosť topánok';
    else if (!NOSIZE.includes(kind)) {
      if (st.grp === 'k') label = 'Výška dieťaťa v cm';
      else if (['top', 'skirt', 'pants', 'swim'].includes(kind)) label = 'Konfekčná veľkosť EU';
    }
    let hint = '';
    if (body.length) {
      hint = mine
        ? 'Prepíšte miery postavy. Čo nezmeníte, zostane odhadom.' +
          (kind === 'top' && st.opt.body !== 'w'
            ? ' Obvod pása a bokov sa prejaví, keď v časti Strih zvolíte trup tvarovaný v páse.'
            : '')
        : 'Počítam s postavou: ' + body.map((f) => low1(f.l) + ' ' + fmt(f.v)).join(', ') + ' cm.';
    }
    return {
      st,
      mine,
      body,
      hint,
      label,
      showGroups: kind !== 'bag',
      groups: GROUPS.filter(
        ([v]) => !(womenOnly && v === 'p') && !(NOSIZE.includes(kind) && v === 'v'),
      ),
      bodies: bodyWomen.filter(([v]) => !(womenOnly && v === 'p')),
      sizes: mine ? [] : sizesFor(st.g, st.grp as Group),
    };
  });

  setGroup(value: string) {
    this.store.setGroup(value as Group | 'v');
  }

  setOwnBody(value: string) {
    this.store.setOwnBody(value as Group);
  }
}
