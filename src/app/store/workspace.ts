import { Injectable, computed, effect, inject, signal } from '@angular/core';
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
import {
  exampleDocs,
  exportText,
  importDocs,
  newId,
  readDocs,
  takeOverOldTool,
  writeDocs,
} from './docs';
import type { Doc, Docs, Progress, ProjectDoc, SwatchData, SwatchDoc } from './docs';
import { effective } from './effective';
import { STORAGE_KEY } from './storage-keys';
import { low1, round2 } from './text';
import { ViewState } from './view-state';
import { GARMENTS } from './choices';

export interface Swatch {
  id: string;
  name: string;
  data: SwatchData;
}

export interface ToastAction {
  label: string;
  run: () => void;
}

/** The open project, kept so that a reload continues where the user was. */
interface Saved {
  id: string | null;
  name: string;
  sample: boolean;
  dirty: boolean;
  /** A new project whose guide was not finished yet. */
  draft?: boolean;
  project: Project;
  piece: string;
  progress: Record<string, Progress>;
}

const fromDoc = (id: string, doc: ProjectDoc): Saved => ({
  id,
  name: doc.own,
  sample: false,
  dirty: false,
  project: fix(doc.st),
  piece: doc.piece,
  progress: structuredClone(doc.prog),
});

const blank = (): Saved => ({
  id: null,
  name: '',
  sample: true,
  dirty: false,
  project: fresh(),
  piece: '',
  progress: {},
});

/* the newest first */
const projectsOf = (docs: Docs) =>
  docs
    .filter((d): d is [string, ProjectDoc] => d[1].t === 'projekt')
    .sort((a, b) => b[1].upd - a[1].upd);

/* the first preview kept swatches together with the open project */
function earlierSwatches(): Docs {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as {
      swatches?: Swatch[];
    } | null;
    return (saved?.swatches ?? []).map((w) => [w.id, { t: 'vzorka', name: w.name, st: w.data }]);
  } catch {
    return [];
  }
}

function load(): { state: Saved; docs: Docs } {
  let docs = readDocs();
  if (!docs) {
    docs = [...exampleDocs(), ...earlierSwatches()];
    writeDocs(docs);
  }
  const before = new Map(docs);
  docs = takeOverOldTool(docs);
  const after = new Map(docs);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Saved | null;
    /* the old tool may have had a newer version of the project that was open */
    const replaced = saved?.id && before.get(saved.id) !== after.get(saved.id);
    if (saved?.project && !replaced) {
      return { state: { ...blank(), ...saved, project: fix(saved.project) }, docs };
    }
  } catch {
    /* unreadable or blocked storage: open a saved project */
  }
  const latest = projectsOf(docs)[0];
  return { state: latest ? fromDoc(...latest) : blank(), docs };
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

  readonly project = signal<Project>(this.normalized(this.initial.state.project));
  /** Id of the saved project, null until it is saved for the first time. */
  readonly id = signal(this.initial.state.id);
  readonly name = signal(this.initial.state.name);
  /** True while the example is shown untouched. */
  readonly sample = signal(this.initial.state.sample);
  private readonly docs = signal<Docs>(this.initial.docs);
  private readonly dirty = signal(this.initial.state.dirty);
  private draft = !!this.initial.state.draft;
  /* another garment was chosen for a saved project and that one is not saved yet */
  private unsavedSplit = false;
  private persisted = false;
  private asked = false;
  private saveTimer?: ReturnType<typeof setTimeout>;
  readonly failed = signal(false);
  /** Everything that is saved, for the exchange with the account. */
  readonly records = this.docs.asReadonly();
  readonly projects = computed(() => projectsOf(this.docs()));
  readonly swatches = computed<Swatch[]>(() =>
    this.docs()
      .filter((d): d is [string, SwatchDoc] => d[1].t === 'vzorka')
      .map(([id, doc]) => ({ id, name: doc.name, data: doc.st }))
      .sort((a, b) => a.name.localeCompare(b.name, 'sk')),
  );
  readonly toast = signal('');
  /** What can be done about the message of the toast, most often taking a change back. */
  readonly toastAction = signal<ToastAction | null>(null);
  private readonly chosenPiece = signal(this.initial.state.piece);
  readonly result = computed(() => compute(effective(this.project())));
  /** Knitting progress of the pieces of the open project. */
  readonly progress = signal<Record<string, Progress>>(this.initial.state.progress);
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

  readonly title = computed(() => this.name().trim() || this.autoName());
  /** One line about whether the project is saved. */
  readonly status = computed(() => {
    if (this.failed()) return 'Tento prehliadač neumožňuje ukladanie';
    if (this.dirty()) return this.id() ? 'Ukladá sa…' : 'Neuložené';
    return this.id() ? 'Uložené' : 'Neuložené';
  });

  constructor() {
    inject(ViewState).keep('undo', this.history);
    effect(() => {
      const state = this.openState();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* storage is full or blocked, the project stays open */
      }
    });
    /* changes that were not written before the page was closed */
    if (this.dirty() && !this.draft) {
      if (this.id()) this.saveSoon();
      else this.save(true);
    }
  }

  /** The open project as it is kept for the next start of the app. */
  openState(): Saved {
    return {
      id: this.id(),
      name: this.name(),
      sample: this.sample(),
      project: this.project(),
      piece: this.chosenPiece(),
      progress: this.progress(),
      dirty: this.dirty(),
      draft: this.draft,
    };
  }

  private normalized(st: Project) {
    normalize(st);
    return st;
  }

  showPiece(id: string) {
    this.chosenPiece.set(id);
  }

  setProgress(piece: string, progress: Progress) {
    this.progress.update((all) => ({ ...all, [piece]: { ...all[piece], ...progress } }));
    /* the first counted row saves the project, so the place in it is not lost */
    if (!this.id() && !this.asked) {
      this.asked = true;
      this.save(true);
    } else this.saveSoon(1500);
  }

  /** Ticks or unticks one step of the instructions. */
  toggleTick(piece: string, step: string) {
    this.progress.update((all) => {
      const tick = all[piece]?.tick ?? [];
      const next = tick.includes(step) ? tick.filter((x) => x !== step) : [...tick, step];
      return { ...all, [piece]: { ...all[piece], tick: next } };
    });
    this.saveSoon();
  }

  /* reads the storage again first, so another open tab does not lose its projects */
  private updateDocs(change: (docs: Map<string, Doc>) => void) {
    const docs = new Map(readDocs() ?? this.docs());
    change(docs);
    const next: Docs = [...docs];
    this.failed.set(!writeDocs(next));
    this.docs.set(next);
  }

  /** Saves the project; further changes are then saved by themselves. */
  save(quiet = false) {
    clearTimeout(this.saveTimer);
    const id = this.id() ?? newId('p');
    const doc: ProjectDoc = {
      t: 'projekt',
      name: this.title(),
      own: this.name().trim(),
      st: structuredClone(this.project()),
      prog: structuredClone(this.progress()),
      piece: this.chosenPiece(),
      upd: Date.now(),
    };
    this.updateDocs((docs) => docs.set(id, doc));
    this.id.set(id);
    this.dirty.set(false);
    this.draft = false;
    this.unsavedSplit = false;
    this.sample.set(false);
    this.persist();
    if (!quiet) this.notify(`Projekt „${doc.name}“ je uložený. Ďalšie zmeny sa ukladajú samy.`);
  }

  private saveSoon(ms = 1200) {
    this.dirty.set(true);
    if (!this.id()) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save(true), ms);
  }

  /* asks the browser not to delete the projects when the device runs out of space */
  private persist() {
    if (this.persisted) return;
    this.persisted = true;
    void navigator.storage?.persist?.().catch(() => false);
  }

  /**
   * Writes pending changes now, for example before the page is closed. A new project
   * that is still being set up is left alone.
   */
  flush() {
    if ((this.dirty() && !this.draft) || this.unsavedSplit) this.save(true);
  }

  private show(state: Saved) {
    clearTimeout(this.saveTimer);
    /* what could be taken back belonged to the project shown before */
    if (this.toastAction()) this.dismiss();
    this.history.set([]);
    this.lastTag = '';
    this.dirty.set(false);
    this.draft = !!state.draft;
    this.unsavedSplit = false;
    this.asked = false;
    this.id.set(state.id);
    this.name.set(state.name);
    this.sample.set(state.sample);
    this.chosenPiece.set(state.piece);
    this.progress.set(state.progress);
    this.project.set(this.normalized(state.project));
  }

  open(id: string) {
    const found = this.projects().find((d) => d[0] === id);
    if (!found) return;
    this.flush();
    this.show(fromDoc(...found));
  }

  /** A new project with the same machine, gauge and yarn. */
  newProject() {
    this.flush();
    const old = this.project();
    const next = fresh();
    const { mach, two155, gaUser, gaEst, ga, yarn, col, pg } = structuredClone(old);
    Object.assign(next, { mach, two155, gaUser, gaEst, ga, yarn, col, pg });
    next.opt.pat = old.opt.pat;
    this.show({ ...blank(), sample: false, draft: true, project: next });
  }

  saveCopy() {
    const name = this.title() + ', kópia';
    this.flush();
    this.id.set(null);
    this.name.set(name);
    this.progress.set({});
    this.save(true);
    this.notify('Kópia je uložená ako samostatný projekt.');
  }

  /** Deletes a project and returns what brings it back. */
  remove(id: string) {
    const found = this.docs().find((d) => d[0] === id);
    const current = id === this.id();
    if (current) clearTimeout(this.saveTimer);
    this.updateDocs((docs) => docs.delete(id));
    if (current) {
      const latest = this.projects()[0];
      this.show(latest ? fromDoc(...latest) : blank());
    }
    return () => this.putBack(found);
  }

  private putBack(found?: readonly [string, Doc]) {
    if (found) this.updateDocs((docs) => docs.set(...found));
  }

  /** Puts records from the account in place of the saved ones. */
  replaceRecords(docs: Docs) {
    const id = this.id();
    const before = JSON.stringify(this.docs().find((d) => d[0] === id));
    const ok = writeDocs(docs);
    this.failed.set(!ok);
    if (!ok) return false;
    this.docs.set(docs);
    const open = this.projects().find((d) => d[0] === id);
    if (id && before !== JSON.stringify(open)) {
      const next = open ?? this.projects()[0];
      this.show(next ? fromDoc(...next) : blank());
    }
    return true;
  }

  /** The export file with every saved project and swatch. */
  exportAll() {
    this.flush();
    return exportText(this.docs());
  }

  importFile(text: string) {
    this.flush();
    try {
      const found = importDocs(readDocs() ?? this.docs(), text);
      this.failed.set(!writeDocs(found.docs));
      this.docs.set(found.docs);
      /* the open project may have got a newer version */
      const open = this.projects().find((d) => d[0] === this.id());
      if (open) this.show(fromDoc(...open));
      const skipped = found.skipped ? ` Preskočené: ${found.skipped}.` : '';
      return `Importované projekty: ${found.projects}, vzorky: ${found.swatches}.${skipped}`;
    } catch {
      return 'Tento súbor nie je export z tohto nástroja.';
    }
  }

  /* another garment is always a new project, the saved one stays as it was */
  private split() {
    const old = this.title();
    this.flush();
    clearTimeout(this.saveTimer);
    this.history.set([]);
    this.id.set(null);
    this.name.set('');
    this.progress.set({});
    this.asked = false;
    this.unsavedSplit = true;
    this.notify(`Začali ste nový projekt. Ten predošlý („${old}“) nájdete v Projektoch.`);
  }

  notify(message: string, run?: () => void, label = 'Vrátiť späť') {
    this.toast.set(message);
    this.toastAction.set(run ? { label, run } : null);
    clearTimeout(this.toastTimer);
    /* time enough to notice a mistake and reach the button */
    this.toastTimer = setTimeout(() => this.dismiss(), run ? 8000 : 4200);
  }

  dismiss() {
    clearTimeout(this.toastTimer);
    this.toast.set('');
    this.toastAction.set(null);
  }

  runToast() {
    const action = this.toastAction();
    this.dismiss();
    action?.run();
  }

  /** Changes a copy of the project. Quick changes with the same tag are one undo step. */
  change(mutate: (st: Project) => void, tag = '') {
    const now = Date.now();
    if (!(tag && tag === this.lastTag && now - this.lastTime < 1500)) {
      this.history.update((h) => [...h.slice(-79), JSON.stringify(this.project())]);
    }
    this.lastTag = tag;
    this.lastTime = now;
    const garment = this.project().g;
    const next = structuredClone(this.project());
    mutate(next);
    this.project.set(this.normalized(next));
    this.sample.set(false);
    this.saveSoon();
    /* work on a new project made from a saved one has started, so it is kept */
    if (this.unsavedSplit && next.g === garment) this.save(true);
  }

  undo() {
    const last = this.history().at(-1);
    if (!last) return;
    this.history.update((h) => h.slice(0, -1));
    this.lastTag = '';
    const project = this.normalized(fix(JSON.parse(last) as Project));
    if (this.id() && project.g !== this.project().g) this.split();
    this.project.set(project);
    this.saveSoon();
  }

  rename(name: string) {
    this.name.set(name);
    this.sample.set(false);
    this.saveSoon();
  }

  /* measurements typed by the user are dropped when an option makes them meaningless */
  private drop(st: Project, ...keys: string[]) {
    for (const key of keys) delete st.over[key];
  }

  setGarment(id: string) {
    if (id === this.project().g) return;
    if (this.id()) this.split();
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
    const id = newId('v');
    const swatch: SwatchDoc = {
      t: 'vzorka',
      name:
        (st.yarn.name.trim() || 'Vzorka') +
        `, ${format(res.g.s * 10)} × ${format(res.g.r * 10)}, ${main}${st.mach.toUpperCase()}`,
      st: structuredClone({
        mach: st.mach,
        two155: st.two155,
        ga: st.ga,
        yarn: st.yarn,
        col: st.col,
        pat: res.main,
        pg: st.pg,
      }),
    };
    this.updateDocs((docs) => docs.set(id, swatch));
    this.notify('Vzorka je uložená.');
    return id;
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
    const found = this.docs().find((d) => d[0] === id);
    this.updateDocs((docs) => docs.delete(id));
    this.notify('Vzorka je vymazaná.', () => this.putBack(found));
  }
}

const format = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
