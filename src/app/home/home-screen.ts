import { Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { compute, rc3 } from '../pattern';
import { svgOf } from '../instructions/drawing';
import { position } from '../knitting/counter';
import { GARMENTS } from '../store/choices';
import type { ProjectDoc } from '../store/docs';
import { effective } from '../store/effective';
import { knitted } from '../store/progress';
import { Workspace } from '../store/workspace';
import { Icon } from '../ui/icon';

const DAY = 86_400_000;

function when(time: number) {
  if (time <= 1) return '';
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((day(Date.now()) - day(time)) / DAY);
  if (days === 0) return 'dnes';
  if (days === 1) return 'včera';
  return new Date(time).toLocaleDateString('sk-SK');
}

/** The saved projects, with the last one ready to continue. */
@Component({
  selector: 'app-home',
  imports: [Icon, RouterLink],
  templateUrl: './home-screen.html',
})
export class HomeScreen {
  readonly store = inject(Workspace);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  readonly search = signal('');

  private readonly all = computed(() =>
    this.store.projects().map(([id, doc]) => {
      const garment = GARMENTS.find((g) => g.id === doc.st.g)!;
      const facts = [garment.name, doc.st.mach.toUpperCase(), when(doc.upd)];
      return {
        id,
        name: doc.name,
        icon: garment.icon,
        facts: facts.filter(Boolean).join(', '),
        part: knitted(doc),
      };
    }),
  );
  readonly cards = computed(() => {
    const wanted = this.search().trim().toLocaleLowerCase('sk');
    return this.all().filter((c) => c.name.toLocaleLowerCase('sk').includes(wanted));
  });
  readonly hero = computed(() => {
    const latest = this.store.projects()[0];
    return latest ? this.describe(...latest) : null;
  });

  private describe(id: string, doc: ProjectDoc) {
    const st = effective(doc.st);
    const res = compute(st);
    const piece = res.pieces.find((p) => p.id === doc.piece) ?? res.pieces[0];
    const saved = doc.prog[piece.id];
    const started = Object.values(doc.prog).some((p) => p.i !== undefined);
    const at = position(piece, saved);
    let where = 'Zatiaľ nepletené';
    if (started) {
      where = at.done
        ? `${piece.name}, hotový`
        : `${piece.name}, riadok ${rc3(at.rc)} z ${rc3(at.s.rc1)}`;
    }
    const drawing = svgOf({ st: doc.st, res }, piece, { id: 'h', w: 250, hmax: 140 });
    return {
      id,
      name: doc.name,
      started,
      where,
      drawing: this.sanitizer.bypassSecurityTrustHtml(drawing),
    };
  }

  open(id: string, screen: 'navod' | 'pletiem' = 'navod') {
    this.store.open(id);
    void this.router.navigate(['/projekt', screen]);
  }

  create() {
    this.store.newProject();
    void this.router.navigate(['/novy', 1]);
  }
}
