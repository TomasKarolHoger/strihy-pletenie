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
import { RouterLink } from '@angular/router';
import { FeedbackButton } from '../feedback/feedback-button';
import { rc3 } from '../pattern';
import { pic } from '../instructions/drawing';
import { dress } from '../instructions/dress';
import { pieceShare } from '../store/progress';
import { Prefs } from '../store/prefs';
import { parseNumber } from '../store/text';
import { ViewState } from '../store/view-state';
import { Workspace } from '../store/workspace';
import type { Progress } from '../store/docs';
import { Icon } from '../ui/icon';
import { Menu } from '../ui/menu';
import { RowNumber, RowText } from '../ui/row-number';
import { advice, back, forward, hasWork, leap, position, unit } from './counter';
import type { Leap } from './counter';

const ZOOM = 1.15;
/* room above the needle numbers */
const TOP = 12;

/** The row counter used while knitting. */
@Component({
  selector: 'app-knitting',
  imports: [FeedbackButton, Icon, Menu, RouterLink, RowNumber, RowText],
  host: {
    id: 'pletiem',
    '(document:keydown)': 'key($event)',
    '(document:visibilitychange)': 'keepAwake()',
  },
  templateUrl: './knitting-screen.html',
})
export class KnittingScreen {
  readonly store = inject(Workspace);
  readonly prefs = inject(Prefs);
  /** The field for a new counter value is open. */
  readonly setting = signal(false);
  private readonly counter = viewChild<ElementRef<HTMLInputElement>>('counter');
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('picture');
  private readonly todo = viewChild.required<ElementRef<HTMLElement>>('todo');
  private readonly size = signal({ w: 0, h: 0 });
  private readonly jumped = signal<Leap | null>(null);
  private drawnSize = '';
  private lock: WakeLockSentinel | null = null;

  readonly rc3 = rc3;

  private readonly at = computed(() => {
    const piece = this.store.piece();
    return position(piece, this.store.progress()[piece.id]);
  });

  readonly view = computed(() => {
    const q = this.at();
    const { p, s, i, rc, op } = q;
    const res = this.store.result();
    const progress = this.store.progress();
    const u = unit(s);
    const lastSection = i === p.secs.length - 1;
    const otherPiece = res.pieces.find((x) => x.id !== p.id && !progress[x.id]?.done);
    let up = 'Diel je hotový';
    if (q.done) up = otherPiece ? 'Ďalší diel: ' + otherPiece.name : 'Všetko je hotové';
    else if (rc < s.rc1) up = '+1 ' + u[0];
    else if (op < (s.rep || 1)) up = 'Ďalší klin';
    else if (!lastSection) up = 'Ďalej: ' + p.secs[i + 1].title;
    else if (q.kus < p.qty) up = `Začať ${q.kus + 1}. kus`;
    return {
      ...q,
      pieces: res.pieces.map((x) => {
        /* "Zadný diel" is only "Zadný" on a phone, so all the pieces fit */
        const short = x.name.replace(/ diel$/, '');
        const share = pieceShare(x, progress[x.id]);
        const done = !!progress[x.id]?.done;
        const label = `${x.name}, ${done ? 'hotový' : Math.round(share * 100) + ' %'}`;
        return { ...x, short, rest: x.name.slice(short.length), share, done, label };
      }),
      sections: p.secs.map((x, j) => {
        const rows = x.rc1 - x.rc0;
        const now = j === i && !q.done;
        const part = rows ? (op - 1 + (rc - x.rc0) / rows) / (x.rep || 1) : 0;
        const share = q.done || j < i ? 1 : now ? part : 0;
        return { title: x.title, rows: rows * (x.rep || 1), now, share };
      }),
      carriageRight: this.carriageRight(),
      up,
      upIsRow: !q.done && rc < s.rc1,
      upDisabled: q.done && !otherPiece,
      downDisabled: !q.done && rc === s.rc0 && i === 0 && op === 1 && q.kus === 1,
      jumpDisabled: q.done || rc >= s.rc1,
      ...advice(this.store.project(), res, q, progress, this.jumped()),
    };
  });

  private readonly carriageRight = computed(() => {
    const { s, rc } = this.at();
    return (rc - s.rc0) % 2 === 0 ? s.car === 'R' : s.car !== 'R';
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const view = inject(ViewState);
    view.keep('knitting.setting', this.setting);
    view.keep('knitting.jumped', this.jumped);
    afterNextRender(() => {
      this.keepAwake();
      if (typeof ResizeObserver === 'undefined') return;
      const element = this.box().nativeElement;
      const observer = new ResizeObserver(() =>
        this.size.set({ w: element.clientWidth, h: element.clientHeight }),
      );
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect(() => this.draw());
    /* what to do at a new row is read from its beginning */
    afterRenderEffect(() => {
      this.at();
      this.todo().nativeElement.scrollTop = 0;
    });
    destroyRef.onDestroy(() => {
      void this.lock?.release();
      this.lock = null;
    });
  }

  /* the screen stays on while knitting, if the browser allows it */
  async keepAwake() {
    if (document.hidden || this.lock || !this.prefs.awake()) return;
    try {
      this.lock = (await navigator.wakeLock?.request('screen')) ?? null;
      this.lock?.addEventListener('release', () => (this.lock = null));
    } catch {
      this.lock = null;
    }
  }

  /* the piece on the needle bed, with the carriage on the side where it is now */
  private draw() {
    const { w, h } = this.size();
    const q = this.at();
    const right = this.carriageRight();
    const source = { st: this.store.project(), res: this.store.result() };
    if (!w) return;
    const box = this.box().nativeElement;
    const width = w / ZOOM;
    const height = h / ZOOM;
    const drawing = pic(source, q.p, {
      id: 'k',
      w: width,
      z: ZOOM,
      h: height - TOP,
      knit: { i: q.i, rc: q.rc },
    });
    /* the frame is kept between rows, so the carriage can slide */
    if (this.drawnSize !== w + 'x' + h || !box.querySelector('#kg')) {
      this.drawnSize = w + 'x' + h;
      box.innerHTML =
        `<svg class="pic" width="${w}" height="${h}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Rozpletený diel na ihlovom lôžku">` +
        /* the carriage stays under the numbers of the needles */
        `<g transform="translate(0 ${TOP})"><g id="kg"></g><g id="vozik">` +
        '<rect x="-34" y="24" width="68" height="32" rx="7" class="vz"/>' +
        '<rect x="-22" y="20" width="44" height="8" rx="4" class="vh"/>' +
        '<circle cx="0" cy="42" r="8.5" class="vd"/><path d="M0 42V35.5" class="vp"/></g></g></svg>';
    }
    box.querySelector('#kg')!.innerHTML = drawing.body;
    dress(box, drawing);
    /* a smaller carriage on a phone, so it does not cover the needles */
    const m = width < 450 ? 0.62 : 1;
    const beside = right ? drawing.X(drawing.nw.r) + 42 * m : drawing.X(drawing.nw.l) - 42 * m;
    const x = Math.round(Math.min(width - 36 * m, Math.max(36 * m, beside)));
    box.querySelector<SVGGElement>('#vozik')!.style.transform =
      `translate(${x}px,${m < 1 ? 10 : 0}px) scale(${m})`;
  }

  show(id: string) {
    this.store.showPiece(id);
  }

  moveTab(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const pieces = this.store.result().pieces;
    const now = pieces.findIndex((p) => p.id === this.store.piece().id);
    const next = (now + step + pieces.length) % pieces.length;
    this.show(pieces[next].id);
    (event.currentTarget as HTMLElement).querySelectorAll('button')[next]?.focus();
  }

  private go(change: Progress, jumped: Leap | null = null) {
    const q = this.at();
    this.jumped.set(jumped);
    this.store.setProgress(q.p.id, {
      i: q.i,
      rc: q.rc,
      op: q.op,
      kus: q.kus,
      done: q.done,
      ...change,
    });
  }

  up() {
    const q = this.at();
    if (q.done) {
      const progress = this.store.progress();
      const open = this.store.result().pieces.find((p) => !progress[p.id]?.done);
      if (open) {
        this.jumped.set(null);
        this.show(open.id);
      }
      return;
    }
    const change = forward(q);
    this.go(change);
    /* a short buzz when the next row needs work */
    if (q.rc < q.s.rc1 && hasWork(q.s, q.rc + 1)) this.prefs.signalWork();
  }

  down() {
    const change = back(this.at());
    if (change) this.go(change);
  }

  jump(rows: number) {
    const move = leap(this.at(), rows);
    if (move) this.go({ rc: move.to }, move);
  }

  undoJump(rc: number) {
    this.go({ rc });
  }

  /* a big move is easily made by mistake, so it can be taken back */
  private move(change: Progress, message: string) {
    const { p, i, rc, op, kus, done } = this.at();
    const tick = this.store.progress()[p.id]?.tick ?? [];
    this.go(change);
    this.store.notify(message, () => {
      this.jumped.set(null);
      this.store.setProgress(p.id, { i, rc, op, kus, done, tick });
    });
  }

  openSection(i: number) {
    const q = this.at();
    const { rc0, title } = q.p.secs[i];
    if (q.i === i && q.rc === rc0 && q.op === 1 && !q.done) return;
    this.move({ i, rc: rc0, op: 1, done: false }, `Ste na začiatku časti ${title}.`);
  }

  setCounter(text: string) {
    const x = parseNumber(text);
    const { s } = this.at();
    if (x === null || x < s.rc0 || x > s.rc1) {
      this.store.notify(`V tejto časti ide počítadlo od ${rc3(s.rc0)} po ${rc3(s.rc1)}.`);
      return;
    }
    this.setting.set(false);
    this.move({ rc: Math.round(x), done: false }, `Počítadlo je na ${rc3(Math.round(x))}.`);
  }

  openSetting() {
    this.setting.set(true);
    /* after the menu has closed */
    setTimeout(() => this.counter()?.nativeElement.focus());
  }

  restart() {
    const rc = this.store.piece().secs[0].rc0;
    this.move({ i: 0, rc, op: 1, kus: 1, done: false, tick: [] }, 'Diel začína od začiatku.');
  }

  /* space and arrows count rows on a computer */
  key(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (target.closest?.('input,select,textarea,summary,.menu')) return;
    const onButton = target.closest?.('button,a');
    const space = !onButton && (event.key === ' ' || event.key === 'Enter');
    if (['ArrowRight', 'ArrowUp', 'PageDown'].includes(event.key) || space) {
      event.preventDefault();
      this.up();
    } else if (['ArrowLeft', 'ArrowDown', 'PageUp'].includes(event.key)) {
      event.preventDefault();
      this.down();
    }
  }
}
