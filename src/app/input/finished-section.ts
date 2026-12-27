import { Component, computed, inject } from '@angular/core';
import { fmt } from '../pattern';
import { Workspace } from '../store/workspace';
import { MeasureList } from './measure-list';

@Component({
  selector: 'details[appFinishedSection]',
  imports: [MeasureList],
  host: { class: 's' },
  template: `<summary>
      Miery výrobku <small>{{ size() }}</small>
    </summary>
    <p class="hint" style="margin-top: 0">
      Vyplnené sú podľa veľkosti a voľnosti. Každú môžete prepísať, návod sa hneď prepočíta.
    </p>
    <div appMeasureList id="m-fin" target="over" [fields]="fields()"></div>
    @if (edited()) {
      <button type="button" class="btn" style="margin-top: 14px" (click)="store.resetMeasures()">
        Vrátiť všetky podľa veľkosti
      </button>
    }`,
})
export class FinishedSection {
  readonly store = inject(Workspace);
  readonly fields = computed(() => this.store.result().fields.list.filter((f) => !f.body));
  readonly size = computed(() => {
    const { w, h } = this.store.result().pieces[0];
    return `${fmt(w)} × ${fmt(h)} cm`;
  });
  readonly edited = computed(() => this.fields().some((f) => f.edited));
}
