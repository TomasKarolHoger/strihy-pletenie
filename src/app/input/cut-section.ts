import { Component, computed, inject } from '@angular/core';
import { HATS, TUBES } from '../pattern';
import { effective } from '../store/effective';
import { Workspace } from '../store/workspace';
import { Segment } from '../ui/segment';
import { CUT_CONTROLS, cutContext } from './cut-controls';
import { openOnStart } from './section-open';

@Component({
  selector: 'details[appCutSection]',
  imports: [Segment],
  host: { class: 's', '[attr.open]': 'open' },
  templateUrl: './cut-section.html',
})
export class CutSection {
  readonly store = inject(Workspace);
  readonly open = openOnStart(false);

  readonly view = computed(() => {
    const st = this.store.project();
    const res = this.store.result();
    const context = cutContext(st, res);
    const { kind } = context;
    const values = effective(st).opt as unknown as Record<string, unknown>;
    const controls = CUT_CONTROLS.filter((c) => c[3](context)).map(([name, label, all]) => {
      /* leave out the choices that make no sense for this garment */
      let items = all;
      if (name === 'neck' && st.g === 'kardigan') items = all.filter(([v]) => v !== 't');
      if (name === 'con' && st.g !== 'saty') items = all.slice(0, 3);
      return { name, label, items, value: String(values[name]) };
    });
    return {
      st,
      kind,
      controls,
      summary: controls
        .slice(0, 2)
        .map((c) => c.items.find(([v]) => v === c.value)?.[1] ?? '')
        .join(', '),
      seam:
        ['top', 'skirt', 'pants', 'swim', 'bag'].includes(kind) ||
        (HATS.includes(kind) && !res.tube),
      flatOnly:
        res.two &&
        res.flatOnly &&
        TUBES.includes(kind) &&
        (kind !== 'scarf' || st.opt.layer === '2'),
    };
  });
}
