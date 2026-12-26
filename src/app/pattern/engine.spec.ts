/*
 * The engine must give exactly the same numbers and texts as the original tool.
 * Both run here on the same generated projects and their output is compared.
 */
import legacyPage from '../../../legacy/index.html' with { loader: 'text' };
import { KIND, partsOf, twoBeds } from './catalog';
import { compute, hemList, patList } from './compute';
import { fields, sizesFor, DEFSIZE } from './measurements';
import { intro, patHow, steps, table } from './texts';
import { fresh } from './state';
import type { Group, Piece, Project, Section } from './types';

const SCENARIOS = 1500;

/* the calculation part of the old single-file page, without its user interface */
function loadLegacy() {
  const from = legacyPage.indexOf('/* ===== Údaje');
  const to = legacyPage.indexOf('/* ===== Stav');
  const source = legacyPage.slice(from, to);
  return new Function(`"use strict";${source}
    return { compute, steps, table, patHow, intro };`)() as {
    compute: (st: Project) => Result;
    steps: (s: Section) => unknown;
    table: (s: Section) => unknown;
    patHow: (ids: string[]) => unknown;
    intro: (p: Piece, s: Section, i: number, M: unknown) => unknown;
  };
}

type Result = ReturnType<typeof compute>;

/* small seeded generator, so a failing project can be reproduced by its number */
function random(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CHOICES: Record<string, (string | number | boolean)[]> = {
  con: ['set', 'drop', 'raglan', 'none'],
  neck: ['r', 'v', 't', 'h'],
  fit: ['s', 'n', 'l', 'o'],
  sh: ['bo', 'hold'],
  dec: ['ff', 'edge'],
  way: ['tube', 'flat'],
  seam: [true, false],
  crown: ['z', 'g'],
  fold: [true, false],
  layer: ['1', '2'],
  skirt: ['a', 'r'],
  panels: [2, '3', '4', '6'],
  keep: ['n', 'y'],
  sls: ['t', 'b'],
  sll: ['d', 'q', 'e', 'k'],
  slm: ['ua', 'sh'],
  body: ['s', 'w'],
  dl: ['t', 'n', 'k', 'm', 'x'],
  leg: ['d', 'q', 'k'],
  lsh: ['u', 'r', 'z'],
  lp: ['1', '2'],
  swim: ['1', '2'],
  stop: ['t', 'b'],
  shw: ['t', 's'],
  cap: ['h', 'b'],
  dbl: [false, true],
  gus: ['y', 'n'],
  flap: ['n', 'y'],
  hnd: ['1', '2'],
};

function scenario(seed: number): Project {
  const rnd = random(seed);
  const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const between = (a: number, b: number) => Math.round((a + rnd() * (b - a)) * 10) / 10;
  const st = fresh();
  st.g = pick(Object.keys(KIND));
  st.mach = pick(['sk155', 'sk280'] as const);
  st.two155 = rnd() < 0.5;
  const kind = KIND[st.g];
  let grp: Group = pick(['d', 'p', 'k'] as const);
  if ((kind === 'skirt' || st.g === 'saty') && grp === 'p') grp = 'd';
  st.vb = grp;
  const own = rnd() < 0.2 && !['scarf', 'shawl', 'bag'].includes(kind);
  st.grp = own ? 'v' : grp;
  const sizes = sizesFor(st.g, grp);
  st.size = own
    ? ''
    : rnd() < 0.3
      ? (DEFSIZE as Record<string, Partial<Record<Group, string>>>)[kind][grp]!
      : pick(sizes).v;
  for (const key of Object.keys(CHOICES)) {
    if (rnd() < 0.7) Object.assign(st.opt, { [key]: pick(CHOICES[key]) });
  }
  if (st.g === 'kardigan' && st.opt.neck === 't') st.opt.neck = 'r';
  if (st.g !== 'saty' && st.opt.con === 'none') st.opt.con = 'set';
  const two = twoBeds(st);
  if (rnd() < 0.3) st.opt.pat = pick(patList(two));
  st.opt.hem = pick(hemList(two));
  st.gaUser = true;
  st.gaEst = rnd() < 0.1;
  st.ga = {
    ...st.ga,
    mode: pick(['10', '1', 'm']),
    s10: between(12, 45),
    r10: between(18, 62),
    s1: between(1.2, 4.5),
    r1: between(1.8, 6.2),
    ms: between(15, 45),
    mr: between(20, 60),
  };
  if (rnd() < 0.02) st.ga.s10 = 0;
  for (const part of partsOf(st, false)) {
    if (part.zones && rnd() < 0.15) {
      st.zo[part.id] = [
        { y: 0, p: pick(patList(two)) },
        { y: between(3, 40), p: pick(patList(two)) },
      ];
    }
    if (part.hem && rnd() < 0.15) st.hm[part.id] = pick(hemList(two));
  }
  if (rnd() < 0.15)
    st.pg = { [pick(patList(two))]: { s10: between(15, 40), r10: between(20, 60) } };
  if (rnd() < 0.35) {
    const target = own ? st.own[grp] : st.over;
    for (const field of fields(st).list) {
      if (rnd() < 0.15) target[field.k] = Math.round(field.v * between(0.6, 1.5) * 2) / 2;
    }
  }
  return st;
}

/* what the calculation hands over as input, the way the old page merged own measurements */
const effective = (st: Project): Project => ({
  ...st,
  over: { ...st.over, ...(st.grp === 'v' ? st.own[st.vb] : {}) },
});

/* everything the user can see, with a stable key order */
function snapshot(
  st: Project,
  engine: Pick<ReturnType<typeof loadLegacy>, 'compute' | 'steps' | 'table' | 'patHow' | 'intro'>,
): string {
  try {
    const res = engine.compute(effective(st));
    const out = {
      pieces: res.pieces,
      warn: res.warn,
      fin: res.fin,
      fields: res.fields.list,
      parts: res.parts,
      used: [...res.used],
      totals: [res.sts, res.grams, res.metres, res.area, res.tube, res.flatOnly, res.info],
      texts: res.pieces.map((p) => ({
        how: engine.patHow(p.secs.map((s) => s.p0 ?? 'st')),
        secs: p.secs.map((s, i) => [
          engine.intro(p, s, i, res.M),
          engine.steps(s),
          engine.table(s),
        ]),
      })),
    };
    return JSON.stringify(out, (_key, value: unknown) =>
      value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
        : value,
    );
  } catch (error) {
    return 'threw ' + (error as Error).constructor.name;
  }
}

describe('pattern engine', () => {
  it(`matches the original tool on ${SCENARIOS} generated projects`, () => {
    const legacy = loadLegacy();
    const ported = { compute, steps, table, patHow, intro };
    const different: number[] = [];
    let failed = 0;
    for (let seed = 1; seed <= SCENARIOS; seed++) {
      const st = scenario(seed);
      const before = snapshot(st, legacy);
      if (before.startsWith('threw')) failed++;
      if (snapshot(st, ported) !== before) different.push(seed);
    }
    expect(different.slice(0, 20)).toEqual([]);
    expect(failed).toBe(0);
  }, 120_000);
});
