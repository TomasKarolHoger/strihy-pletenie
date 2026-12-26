import { Injectable, computed, effect, signal } from '@angular/core';
import {
  DEFSIZE,
  GA0,
  HATS,
  KIND,
  NOSIZE,
  compute,
  fix,
  fresh,
  gauge,
  gauges,
  isPat,
  mainPat,
  onBeds,
  pat,
  sizesFor,
  twoBeds,
} from '../pattern';
import type { Group, MachineId, Project, SwatchGauge, ZoneSetting } from '../pattern';
import { EXAMPLE, EXAMPLE_NAME } from './example';
import { low1, round2 } from './text';
import { GARMENTS } from './choices';

/* The preview keeps its own data, so it cannot damage what the original tool saved. */
export const STORAGE_KEY = 'strihy-pletenie-next';

export interface Swatch {
  id: string;
  name: string;
  data: Pick<Project, 'mach' | 'two155' | 'ga' | 'yarn' | 'col' | 'pg'> & { pat: string };
}

/** Where the knitting of one piece is: section, row counter, repeat and copy. */
export interface Progress {
  i?: number;
  rc?: number;
  op?: number;
  kus?: number;
  done?: boolean;
}

interface Saved {
  name: string;
  sample: boolean;
  project: Project;
  swatches: Swatch[];
  piece?: string;
  progress?: Record<string, Progress>;
}

function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Saved | null;
    if (saved) return { ...saved, project: fix(saved.project) };
  } catch {
    /* unreadable or blocked storage: start with the example */
  }
  return { name: EXAMPLE_NAME, sample: true, project: fix(EXAMPLE), swatches: [] };
}

const kindOf = (st: Project) => KIND[st.g];

/* one size is shared by garments that are bought in the same size */
export function sizeKey(st: Project) {
  const k = kindOf(st);
  if (st.grp === 'k' && k !== 'foot' && !NOSIZE.includes(k)) return 'k-vyska';
  const shared = ['skirt', 'pants', 'swim'].includes(k) ? 'top' : HATS.includes(k) ? 'hat' : k;
  return shared + '-' + st.grp;
}

/* the size must belong to the garment and the group */
function normalize(st: Project) {
  const k = kindOf(st);
  const womenOnly = k === 'skirt' || st.g === 'saty';
  if (womenOnly && st.grp === 'p') st.grp = 'd';
  if (womenOnly && st.vb === 'p') st.vb = 'd';
  if (NOSIZE.includes(k) && st.grp === 'v') st.grp = st.vb;
  if (st.grp === 'v') {
    st.size = '';
    return;
  }
  const want = st.sizes[sizeKey(st)];
  st.size = sizesFor(st.g, st.grp).some((x) => x.v === want)
    ? want
    : (DEFSIZE as Record<string, Partial<Record<Group, string>>>)[k][st.grp]!;
}

/** What the calculation gets: impossible options replaced and own measurements merged in. */
export function effective(st: Project): Project {
  const opt = { ...st.opt };
  if (st.g === 'kardigan' && opt.neck === 't') opt.neck = 'r';
  if (st.g !== 'saty' && opt.con === 'none') opt.con = 'set';
  return { ...st, opt, over: { ...st.over, ...(st.grp === 'v' ? st.own[st.vb] : {}) } };
}

function setSwatchGauge(st: Project, s: number, r: number) {
  Object.assign(st.ga, {
    s10: round2(s * 10),
    r10: round2(r * 10),
    s1: round2(s),
    r1: round2(r),
    ms: round2(s * 10),
    mw: 10,
    mr: round2(r * 10),
    mh: 10,
  });
}

/** The open project: its values, the calculated result and every way of changing it. */
@Injectable({ providedIn: 'root' })
export class Workspace {
  private readonly initial = load();
  private readonly history = signal<string[]>([]);
  private lastTag = '';
  private lastTime = 0;

  readonly project = signal<Project>(this.normalized(this.initial.project));
  readonly name = signal(this.initial.name);
  /** True while the example is shown untouched. */
  readonly sample = signal(this.initial.sample);
  readonly swatches = signal<Swatch[]>(this.initial.swatches);
  readonly toast = signal('');
  private readonly chosenPiece = signal(this.initial.piece ?? '');
  readonly result = computed(() => compute(effective(this.project())));
  /* kept per garment: pieces of different garments share their ids */
  private readonly saved = signal<Record<string, Progress>>(this.initial.progress ?? {});
  /** Knitting progress of the pieces of the chosen garment. */
  readonly progress = computed(() => {
    const prefix = this.project().g + ':';
    const own = Object.entries(this.saved()).filter(([key]) => key.startsWith(prefix));
    return Object.fromEntries(own.map(([key, value]) => [key.slice(prefix.length), value]));
  });
  /** The piece whose instructions are shown. */
  readonly piece = computed(() => {
    const pieces = this.result().pieces;
    return pieces.find((p) => p.id === this.chosenPiece()) ?? pieces[0];
  });
  readonly canUndo = computed(() => this.history().length > 0);
  readonly autoName = computed(() => {
    const st = this.project();
    const title = GARMENTS.find((g) => g.id === st.g)!.name;
    if (st.g === 'satka') return 'Šatka ' + low1(st.size || '');
    if (NOSIZE.includes(kindOf(st))) return st.size || title;
    if (st.grp === 'v') return title + ', vlastné miery';
    const group = { d: 'dámska veľkosť ', p: 'pánska veľkosť ', k: 'detská veľkosť ' }[st.grp];
    return title + ', ' + group + st.size;
  });
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const saved: Saved = {
        name: this.name(),
        sample: this.sample(),
        project: this.project(),
        swatches: this.swatches(),
        piece: this.chosenPiece(),
        progress: this.saved(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      } catch {
        /* storage is full or blocked, the project stays open */
      }
    });
  }

  private normalized(st: Project) {
    normalize(st);
    return st;
  }

  showPiece(id: string) {
    this.chosenPiece.set(id);
  }

  setProgress(piece: string, progress: Progress) {
    const key = this.project().g + ':' + piece;
    this.saved.update((all) => ({ ...all, [key]: progress }));
  }

  notify(message: string) {
    this.toast.set(message);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 4200);
  }

  /** Changes a copy of the project. Quick changes with the same tag are one undo step. */
  change(mutate: (st: Project) => void, tag = '') {
    const now = Date.now();
    if (!(tag && tag === this.lastTag && now - this.lastTime < 1500)) {
      this.history.update((h) => [...h.slice(-79), JSON.stringify(this.project())]);
    }
    this.lastTag = tag;
    this.lastTime = now;
    const next = structuredClone(this.project());
    mutate(next);
    this.project.set(this.normalized(next));
    this.sample.set(false);
  }

  undo() {
    const last = this.history().at(-1);
    if (!last) return;
    this.history.update((h) => h.slice(0, -1));
    this.lastTag = '';
    this.project.set(this.normalized(fix(JSON.parse(last) as Project)));
  }

  rename(name: string) {
    this.name.set(name);
    this.sample.set(false);
  }

  /* measurements typed by the user are dropped when an option makes them meaningless */
  private drop(st: Project, ...keys: string[]) {
    for (const key of keys) delete st.over[key];
  }

  setGarment(id: string) {
    if (id === this.project().g) return;
    /* another garment starts with its first piece */
    this.chosenPiece.set('');
    this.change((st) => {
      if (KIND[id] !== KIND[st.g]) {
        st.over = {};
        delete st.hm['telo'];
        delete st.zo['telo'];
        delete st.hm['bok'];
      }
      st.g = id;
      if (id === 'taska') {
        st.hm['telo'] = 'dbl';
        st.hm['bok'] = 'dbl';
      }
    });
  }

  setMachine(mach: MachineId) {
    this.change((st) => {
      st.mach = mach;
      if (!st.gaUser) {
        const P = pat(mainPat(st));
        setSwatchGauge(st, (GA0[mach][0] / 10) * P.ks, (GA0[mach][1] / 10) * P.kr);
      }
    });
  }

  setGaugeMode(mode: string) {
    this.change((st) => {
      const q = gauge(st);
      const a = st.ga;
      if (q.ok) {
        if (mode === '10') Object.assign(a, { s10: round2(q.s * 10), r10: round2(q.r * 10) });
        if (mode === '1') Object.assign(a, { s1: round2(q.s), r1: round2(q.r) });
        if (mode === 'm') {
          Object.assign(a, { ms: round2(q.s * 10), mw: 10, mr: round2(q.r * 10), mh: 10 });
        }
      }
      a.mode = mode;
    });
  }

  setGaugeValue(key: keyof SwatchGauge, value: number | null) {
    this.change((st) => {
      (st.ga as unknown as Record<string, number | null>)[key] = value;
      st.gaUser = true;
      st.gaEst = false;
    }, 'ga-' + key);
  }

  /** Changes the main pattern together with the swatch gauge that belongs to it. */
  private usePattern(st: Project, id: string) {
    const before = mainPat(st);
    const after = onBeds(id, twoBeds(st));
    const g = gauge(st);
    if (before === after) {
      st.opt.pat = id;
      return;
    }
    const q = gauges(st, g, before)(after);
    /* the swatch of the previous pattern is kept for later */
    if (g.ok && !st.gaEst) st.pg[before] = { s10: round2(g.s * 10), r10: round2(g.r * 10) };
    st.opt.pat = id;
    setSwatchGauge(st, q.s, q.r);
    st.gaEst = !(q.os && q.or);
    delete st.pg[after];
  }

  setMainPattern(id: string) {
    this.change((st) => this.usePattern(st, id));
  }

  setGroup(grp: Group | 'v') {
    this.change((st) => {
      st.grp = grp;
      if (grp !== 'v') st.vb = grp;
      st.over = {};
    });
  }

  setOwnBody(vb: Group) {
    this.change((st) => {
      st.vb = vb;
      st.over = {};
    });
  }

  setSize(size: string) {
    this.change((st) => {
      st.size = size;
      st.sizes[sizeKey(st)] = size;
    });
  }

  setOption(name: string, value: string) {
    this.change((st) => {
      const opt = st.opt as unknown as Record<string, unknown>;
      opt[name] = name === 'panels' ? +value : value;
      switch (name) {
        case 'con':
          return this.drop(st, 'ad', 'sl', 'sw', 'bx', 'sh', 'nw');
        case 'neck':
          return this.drop(st, 'nd', 'nbh');
        case 'sls':
          this.drop(st, 'sc', 'hc');
          /* a bell sleeve in rib would pull in, so it gets a double hem */
          if (value === 'b') st.hm['rukav'] ||= 'dbl';
          else if (st.hm['rukav'] === 'dbl') delete st.hm['rukav'];
          return;
        case 'sll':
          return this.drop(st, 'sl', 'sc', 'hc', 'ely', 'elw');
        case 'slm': {
          /* the typed number stays, only the point it is measured from changes */
          const own = st.own[st.vb];
          const from = st.opt.con === 'drop' ? 'cb' : 'ual';
          if (value === 'sh' && own[from] != null && own['arm'] == null && from === 'ual') {
            own['arm'] = own['ual'];
          }
          if (value === 'ua' && own['arm'] != null && own['ual'] == null) own['ual'] = own['arm'];
          return;
        }
        case 'dl':
          return this.drop(st, 'len', 'hemw');
        case 'leg':
          return this.drop(st, 'il', 'bw', 'tw', 'kny', 'knw', 'hh');
        case 'lsh':
          return this.drop(st, 'bw', 'knw', 'hh');
        case 'swim':
          st.over = {};
          return;
        case 'stop':
          return this.drop(st, 'len', 'hemw', 'tb', 'tk', 'hh');
        case 'shw':
          st.over = {};
          return;
        case 'cap':
          return this.drop(st, 'cw');
        case 'hnd':
          return this.drop(st, 'sl', 'sb');
      }
    });
  }

  setFlag(name: 'fold' | 'dbl' | 'seam', on: boolean) {
    this.change((st) => {
      st.opt[name] = on;
      if (name === 'fold') delete st.over['hh'];
    });
  }

  /** A measurement of the product (`over`) or of the body (`own`). Empty returns the default. */
  setMeasure(target: 'over' | 'own', key: string, value: number | null) {
    this.change((st) => {
      const values = target === 'over' ? st.over : st.own[st.vb];
      if (value === null) delete values[key];
      else values[key] = value;
    }, target + key);
  }

  resetMeasures() {
    this.change((st) => (st.over = {}));
  }

  setZones(part: string, zones: ZoneSetting[] | null, tag = '') {
    this.change((st) => {
      if (zones) st.zo[part] = zones;
      else delete st.zo[part];
    }, tag);
  }

  saveSwatch() {
    const st = this.project();
    const res = this.result();
    const main = res.main === 'st' ? '' : pat(res.main).n + ', ';
    const swatch: Swatch = {
      id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name:
        (st.yarn.name.trim() || 'Vzorka') +
        `, ${format(res.g.s * 10)} × ${format(res.g.r * 10)}, ${main}${st.mach.toUpperCase()}`,
      data: structuredClone({
        mach: st.mach,
        two155: st.two155,
        ga: st.ga,
        yarn: st.yarn,
        col: st.col,
        pat: res.main,
        pg: st.pg,
      }),
    };
    this.swatches.update((all) =>
      [...all, swatch].sort((a, b) => a.name.localeCompare(b.name, 'sk')),
    );
    this.notify('Vzorka je uložená.');
    return swatch.id;
  }

  useSwatch(id: string) {
    const swatch = this.swatches().find((s) => s.id === id);
    if (!swatch) return;
    this.change((st) => {
      const q = structuredClone(swatch.data);
      const pattern = isPat(q.pat) ? q.pat : 'st';
      const main = mainPat(st);
      const same = pattern === main;
      Object.assign(
        st,
        fix({
          ...st,
          mach: q.mach,
          two155: q.two155,
          yarn: q.yarn,
          col: q.col,
          pg: { ...st.pg, ...q.pg },
          ...(same ? { ga: q.ga } : {}),
        }),
      );
      if (same) {
        st.gaUser = true;
        st.gaEst = false;
        return;
      }
      const g = gauge({ ...st, ga: q.ga });
      if (g.ok) st.pg[pattern] = { s10: round2(g.s * 10), r10: round2(g.r * 10) };
      delete st.pg[main];
      this.notify(
        `Táto vzorka je pre vzor ${pat(pattern).n}. Hustota hlavného vzoru zostala bez zmeny.`,
      );
    });
  }

  deleteSwatch(id: string) {
    this.swatches.update((all) => all.filter((s) => s.id !== id));
    this.notify('Vzorka je vymazaná.');
  }

  /** Starts over with the default project. */
  reset() {
    this.change((st) => Object.assign(st, fresh()));
  }
}

const format = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
