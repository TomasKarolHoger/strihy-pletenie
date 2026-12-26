import { Component, computed, inject, input } from '@angular/core';
import { fmt } from '../pattern';
import type { Field } from '../pattern';
import { inputValue, parseNumber } from '../store/text';
import { Workspace } from '../store/workspace';
import { AppValue } from '../ui/app-value';

/** Measurement fields: of the body (`own`) or of the finished product (`over`). */
@Component({
  selector: 'div[appMeasureList]',
  imports: [AppValue],
  templateUrl: './measure-list.html',
})
export class MeasureList {
  readonly store = inject(Workspace);
  readonly fields = input.required<Field[]>();
  readonly target = input.required<'own' | 'over'>();

  readonly groups = computed(() => {
    const st = this.store.project();
    const typed = this.target() === 'own' ? st.own[st.vb] : st.over;
    const groups = new Map<string, ReturnType<typeof view>[]>();
    const view = (f: Field) => {
      const raw = typed[f.k];
      /* a number below the smallest usable one stays visible, marked as wrong */
      const low = typeof raw === 'number' && !f.neg && raw < (f.min || 0);
      let back = (this.target() === 'own' ? 'odhad ' : 'podľa veľkosti ') + fmt(f.d);
      if (low) back = `najmenej ${fmt(f.min!)}, vrátiť ${fmt(f.d)}`;
      return { ...f, low, text: inputValue(low ? raw : f.v), back: low || f.edited ? back : '' };
    };
    for (const f of this.fields()) {
      const title = this.target() === 'own' ? '' : (f.g ?? '');
      if (!groups.has(title)) groups.set(title, []);
      groups.get(title)!.push(view(f));
    }
    return [...groups].map(([title, items]) => ({ title, items }));
  });

  set(key: string, text: string) {
    this.store.setMeasure(this.target(), key, parseNumber(text));
  }

  restore(key: string) {
    this.store.setMeasure(this.target(), key, null);
  }
}
