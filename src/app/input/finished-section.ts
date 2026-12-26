import { Component, computed, inject } from '@angular/core';
import { Workspace } from '../store/workspace';
import { MeasureList } from './measure-list';
import { openOnStart } from './section-open';

@Component({
  selector: 'details[appFinishedSection]',
  imports: [MeasureList],
  host: { class: 's', '[attr.open]': 'open' },
  template: `<summary>Miery výrobku</summary>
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
  readonly open = openOnStart(false);
  readonly fields = computed(() => this.store.result().fields.list.filter((f) => !f.body));
  readonly edited = computed(() => this.fields().some((f) => f.edited));
}
