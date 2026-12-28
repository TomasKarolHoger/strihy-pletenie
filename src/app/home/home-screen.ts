import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { FeedbackButton } from '../feedback/feedback-button';
import { compute, rc3 } from '../pattern';
import { outline, svgOf } from '../instructions/drawing';
import { facts } from '../instructions/facts';
import { position } from '../knitting/counter';
import { GARMENTS } from '../store/choices';
import type { ProjectDoc } from '../store/docs';
import { effective } from '../store/effective';
import { knitted } from '../store/progress';
import { Workspace } from '../store/workspace';
import { Icon } from '../ui/icon';

const DAY = 86_400_000;
/* text and needles of the preview drawing are this much bigger than drawn */
const ZOOM = 1.2;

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
  imports: [FeedbackButton, Icon, RouterLink],
  host: { class: 'home' },
  templateUrl: './home-screen.html',
})
export class HomeScreen {
  readonly store = inject(Workspace);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  readonly search = signal('');
  private readonly chosen = signal<string | null>(null);
  private readonly picture = viewChild<ElementRef<HTMLElement>>('picture');
  /** Room for the preview drawing. */
  private readonly room = signal({ w: 0, h: 0 });

  constructor() {
    effect((onCleanup) => {
      const box = this.picture()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() =>
        this.room.set({ w: box.clientWidth - 24, h: box.clientHeight - 24 }),
      );
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
  }

  private readonly all = computed(() =>
    this.store.projects().map(([id, doc]) => {
      const garment = GARMENTS.find((g) => g.id === doc.st.g)!;
      const list = [garment.name, doc.st.mach.toUpperCase(), when(doc.upd)];
      const part = knitted(doc);
      return {
        id,
        name: doc.name,
        facts: list.filter(Boolean).join(', '),
        part,
        percent: Math.round(part * 100),
        thumb: this.thumb(doc),
      };
    }),
  );
  readonly cards = computed(() => {
    const wanted = this.search().trim().toLocaleLowerCase('sk');
    return this.all().filter((c) => c.name.toLocaleLowerCase('sk').includes(wanted));
  });
  /** With a single project there is nothing to tell apart, so none is marked. */
  readonly several = computed(() => this.store.projects().length > 1);
  /** The project shown beside the list: the chosen one, else the last one used. */
  readonly preview = computed(() => {
    const all = this.store.projects();
    const entry = all.find(([id]) => id === this.chosen()) ?? all[0];
    return entry ? this.describe(...entry) : null;
  });

  private piece(doc: ProjectDoc) {
    const res = compute(effective(doc.st));
    return { res, piece: res.pieces.find((p) => p.id === doc.piece) ?? res.pieces[0] };
  }

  /** The bare shape of the piece, for the list. */
  private thumb(doc: ProjectDoc) {
    const { res, piece } = this.piece(doc);
    const shapes = outline({ st: doc.st, res }, piece).parts.flatMap((part) =>
      part.patches.map((patch) => [...patch.L, ...[...patch.R].reverse()]),
    );
    const points = shapes.flat();
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const [x0, x1, y1] = [Math.min(...xs), Math.max(...xs), Math.max(...ys)];
    const svg = shapes
      .map(
        (shape) =>
          `<polygon points="${shape.map(([x, y]) => `${(x - x0).toFixed(1)},${(y1 - y).toFixed(1)}`).join(' ')}"/>`,
      )
      .join('');
    return this.sanitizer.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 ${(x1 - x0).toFixed(1)} ${(y1 - Math.min(...ys)).toFixed(1)}" aria-hidden="true">${svg}</svg>`,
    );
  }

  private describe(id: string, doc: ProjectDoc) {
    const { res, piece } = this.piece(doc);
    const saved = doc.prog[piece.id];
    const started = Object.values(doc.prog).some((p) => p.i !== undefined);
    const at = position(piece, saved);
    let where = `${piece.name}, zatiaľ nepletené`;
    if (started) {
      where = at.done
        ? `${piece.name}, hotový`
        : `${piece.name}, riadok ${rc3(at.rc)} z ${rc3(at.s.rc1)}`;
    }
    /* drawn to the shape of the room, so it can fill it */
    const { w, h } = this.room();
    const size = w ? { w: w / ZOOM, hmax: Math.max(200, h / ZOOM - 96) } : { w: 560, hmax: 420 };
    const drawing = svgOf({ st: doc.st, res }, piece, { id: 'h', ...size });
    return {
      id,
      name: doc.name,
      started,
      where,
      facts: facts(res, piece).slice(0, 4),
      drawing: this.sanitizer.bypassSecurityTrustHtml(drawing),
    };
  }

  /** Puts a project in the preview, when the pointer or the focus is on it in the list. */
  show(id: string) {
    this.chosen.set(id);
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
