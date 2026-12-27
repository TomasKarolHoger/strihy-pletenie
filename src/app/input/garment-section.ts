import { Component, computed, inject } from '@angular/core';
import { GARMENTS } from '../store/choices';
import { Workspace } from '../store/workspace';
import { Icon } from '../ui/icon';

@Component({
  selector: 'details[appGarmentSection]',
  imports: [Icon],
  host: { class: 's' },
  template: `<summary>
      Výrobok <small>{{ current() }}</small>
    </summary>
    <div class="gar">
      @for (g of garments; track g.id) {
        <button
          type="button"
          [attr.aria-pressed]="g.id === store.project().g"
          (click)="store.setGarment(g.id)"
        >
          <app-icon [name]="g.icon" />{{ g.name }}
        </button>
      }
    </div>`,
})
export class GarmentSection {
  readonly store = inject(Workspace);
  readonly garments = GARMENTS;
  readonly current = computed(() => GARMENTS.find((g) => g.id === this.store.project().g)!.name);
}
