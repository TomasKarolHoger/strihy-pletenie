import { Component, computed, inject, signal } from '@angular/core';
import { fmt, gauge } from '../pattern';
import type { Project } from '../pattern';
import { Workspace } from '../store/workspace';
import { PageBar } from '../ui/page-bar';

/** The saved swatches. */
@Component({
  selector: 'app-samples',
  imports: [PageBar],
  templateUrl: './samples-screen.html',
})
export class SamplesScreen {
  readonly store = inject(Workspace);
  /** The swatch whose delete button was pressed once. */
  readonly doomed = signal('');

  readonly items = computed(() =>
    this.store.swatches().map((s) => {
      const g = gauge({ ...s.data } as unknown as Project);
      const counts = g.ok ? `, na 10 cm ${fmt(g.s * 10)} očiek a ${fmt(g.r * 10)} riadkov` : '';
      return {
        id: s.id,
        name: s.name,
        color: s.data.col,
        facts: s.data.mach.toUpperCase() + counts,
      };
    }),
  );

  remove(id: string) {
    if (this.doomed() !== id) {
      this.doomed.set(id);
      return;
    }
    this.store.deleteSwatch(id);
  }
}
