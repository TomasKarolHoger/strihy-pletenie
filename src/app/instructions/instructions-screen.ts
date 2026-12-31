import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { cap1, intro, rc3, ria, table } from '../pattern';
import { Workspace } from '../store/workspace';
import { edges, pic, svgOf } from './drawing';
import { dress } from './dress';
import { facts, howTo, shownSteps, states, twin, usage } from './facts';
import { Highlight } from './highlight';
import { plainText } from './plain-text';
import { RowNumber } from '../ui/row-number';

/* the whole view is 15 % bigger, the drawing grows together with the text */
const ZOOM = 1.15;

/** The drawing, the warnings and the written instructions of the chosen piece. */
@Component({
  selector: 'section[appInstructions]',
  imports: [RowNumber],
  host: { '(window:resize)': 'measure()' },
  templateUrl: './instructions-screen.html',
})
export class InstructionsScreen {
  readonly store = inject(Workspace);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('picture');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly highlight = new Highlight();
  private readonly width = signal(0);
  private readonly height = signal(0);

  readonly rc3 = rc3;
  readonly ria = ria;
  readonly cap1 = cap1;
  readonly states = states;

  private readonly drawing = computed(() => {
    const w = this.width();
    if (!w) return null;
    const source = { st: this.store.project(), res: this.store.result() };
    const piece = this.store.piece();
    /* beside the written steps the drawing may use the height of the screen */
    const beside = w < this.host.clientWidth - 100;
    /* 96 is what the drawing needs around the piece: the needle bed and the width below */
    const hmax = beside ? Math.max(300, this.height() / ZOOM - 96) : 520;
    const options = { id: 'n', w: w / ZOOM, z: ZOOM, hmax };
    const shown = pic(source, piece, options);
    return { shown, svg: svgOf(source, piece, options, shown) };
  });
  /* the drawing is built from numbers and fixed texts, names are escaped */
  readonly svg = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.drawing()?.svg ?? ''));

  readonly view = computed(() => {
    const st = this.store.project();
    const res = this.store.result();
    const piece = this.store.piece();
    /* a single section with the name of the piece needs no heading of its own */
    const solo = piece.secs.length === 1 && piece.secs[0].title === piece.name;
    const sections = piece.secs.map((s, i) => {
      const rows = s.mirror ? [] : table(s);
      return {
        s,
        solo,
        intro: intro(piece, s, i),
        steps: shownSteps(s),
        rows: rows.map((r) => ({
          ...r,
          edges: Number.isInteger(r.l) ? edges(r.l, r.r) : '',
        })),
      };
    });
    return {
      pieces: res.pieces,
      piece,
      facts: facts(res, piece),
      warnings: res.warn.filter((w) => !w.p || w.p === piece.id || w.t === 'e'),
      twin: twin(piece),
      sections,
      how: howTo(st, piece),
      finishing: res.fin,
      usage: usage(res),
    };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(this.box().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    /* a new drawing has no highlight */
    afterRenderEffect(() => {
      this.svg();
      const box = this.box().nativeElement;
      const shown = this.drawing()?.shown;
      this.highlight.on(box, shown);
      if (shown) dress(box, shown, () => this.highlight.again());
    });
  }

  measure() {
    this.width.set(this.box().nativeElement.clientWidth);
    /* what is left under the pieces once the numbers have their place */
    const area = this.box().nativeElement.closest('.stc');
    const nums = area?.querySelector<HTMLElement>('.nums');
    this.height.set((area?.clientHeight ?? 0) - (nums?.offsetHeight ?? 0));
  }

  show(id: string) {
    this.store.showPiece(id);
  }

  /** Scrolls to a part of the written instructions. */
  jump(part: number | 'fin') {
    const name = part === 'fin' ? '[data-part="fin"]' : `[data-i="${part}"]`;
    const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.host
      .querySelector(`#steps .sec${name}`)
      ?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  ticked(step: string) {
    return !!this.store.progress()[this.store.piece().id]?.tick?.includes(step);
  }

  tick(step: string) {
    this.store.toggleTick(this.store.piece().id, step);
  }

  /* arrow keys move between the pieces */
  moveTab(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const pieces = this.store.result().pieces;
    const now = pieces.findIndex((p) => p.id === this.store.piece().id);
    const next = (now + step + pieces.length) % pieces.length;
    this.show(pieces[next].id);
    const list = event.currentTarget as HTMLElement;
    list.querySelectorAll('button')[next]?.focus();
  }

  /* pointing at a step lights up its rows on the drawing, at a heading the whole section */
  point(event: Event) {
    const target = event.target as HTMLElement;
    const section = target.closest<HTMLElement>('.sec[data-i]');
    if (!section) {
      this.highlight.show(null);
      return;
    }
    const i = +section.dataset['i']!;
    const s = this.store.piece().secs[i];
    const step = target.closest<HTMLElement>('li[data-k]');
    const row = target.closest<HTMLElement>('tr[data-r]');
    if (step) {
      const q = shownSteps(s)[+step.dataset['k']!];
      if (q) this.highlight.show([i, q.a, q.b]);
    } else if (row) {
      const rc = +row.dataset['r']!;
      this.highlight.show([i, rc, rc]);
    } else {
      this.highlight.show([i, s.rc0, s.rc1]);
    }
  }

  leave(event: PointerEvent) {
    if (event.pointerType !== 'touch') this.highlight.show(null);
  }

  async copy() {
    const title = this.store.title();
    const text = plainText(title, this.store.project(), this.store.result());
    try {
      await navigator.clipboard.writeText(text);
      this.store.notify('Celý návod je skopírovaný, vložte ho kam potrebujete.');
    } catch {
      this.store.notify('Prehliadač kopírovanie nepovolil.');
    }
  }
}
