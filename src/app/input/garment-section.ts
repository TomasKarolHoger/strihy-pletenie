import { Component, computed, inject } from '@angular/core';
import { GARMENTS } from '../store/choices';
import { Workspace } from '../store/workspace';
import { openOnStart } from './section-open';

@Component({
  selector: 'details[appGarmentSection]',
  host: { class: 's', '[attr.open]': 'open' },
  template: `<summary>
      Čo pletiem <small>{{ current() }}</small>
    </summary>
    <div class="gar">
      @for (g of garments; track g.id) {
        <button
          type="button"
          [attr.aria-pressed]="g.id === store.project().g"
          (click)="store.setGarment(g.id)"
        >
          <svg viewBox="0 0 40 40" aria-hidden="true"><path [attr.d]="g.icon" /></svg>{{ g.name }}
        </button>
      }
    </div>`,
})
export class GarmentSection {
  readonly store = inject(Workspace);
  readonly open = openOnStart(true);
  readonly garments = GARMENTS;
  readonly current = computed(() => GARMENTS.find((g) => g.id === this.store.project().g)!.name);
}
