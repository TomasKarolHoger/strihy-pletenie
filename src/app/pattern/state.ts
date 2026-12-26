import type { MachineId, Project } from './types';
import { MACH } from './data';
import { HEMX, isPat, isRib } from './stitches';
import { KIND } from './catalog';

/* ===== Zadanie projektu a jeho východiskové hodnoty ===== */
export const OPT0 = {
  con: 'set',
  neck: 'r',
  hem: 'rib11',
  fit: 'n',
  sh: 'bo',
  dec: 'ff',
  way: 'tube',
  seam: true,
  crown: 'z',
  fold: false,
  layer: '1',
  skirt: 'a',
  panels: 2,
  pat: 'st',
  keep: 'n',
  sls: 't',
  sll: 'd',
  slm: 'ua',
  body: 's',
  dl: 'k',
  leg: 'd',
  lsh: 'r',
  lp: '1',
  swim: '1',
  stop: 't',
  shw: 't',
  cap: 'h',
  dbl: false,
  gus: 'y',
  flap: 'n',
  hnd: '2',
};
export const GA0: Record<MachineId, number[]> = { sk280: [28, 40], sk155: [15, 21] };
export const fresh = (): Project => ({
  g: 'sveter',
  mach: 'sk280',
  two155: false,
  gaUser: false,
  gaEst: false,
  ga: { mode: '10', s10: 28, r10: 40, s1: 2.8, r1: 4, ms: 28, mw: 10, mr: 40, mh: 10, rib: null },
  yarn: {
    name: 'Merino 4-nitka',
    kind: 'Merino',
    m100: 420,
    ply: 1,
    tens: '6',
    wt: 6.3,
    ww: 15,
    wh: 15,
  },
  grp: 'd',
  vb: 'd',
  size: '40',
  sizes: {},
  own: { d: {}, p: {}, k: {} },
  over: {},
  opt: { ...OPT0 },
  hm: {},
  zo: {},
  pg: {},
  col: '#b3194a',
});
export const fix = (q: Partial<Project> | null) => {
  const f = fresh(),
    o = JSON.parse(JSON.stringify(q || {})),
    s: Project = { ...f, ...o }; /* údaje z úložiska sú zamknuté, preto kópia */
  const dst = s as unknown as Record<string, object>,
    def = f as unknown as Record<string, object>;
  for (const k of ['ga', 'yarn', 'opt', 'own', 'sizes', 'over', 'hm', 'zo', 'pg'])
    dst[k] = { ...def[k], ...o[k] };
  if (!(s.g in KIND)) s.g = f.g;
  if (!MACH[s.mach]) s.mach = f.mach;
  if (!/^#[0-9a-f]{6}$/i.test(s.col)) s.col = f.col;
  if (!isPat(s.opt.pat)) s.opt.pat = 'st';
  if (!(s.opt.hem in HEMX) && !isPat(s.opt.hem)) s.opt.hem = OPT0.hem;
  for (const k in s.zo) if (!Array.isArray(s.zo[k]) || !s.zo[k].length) delete s.zo[k];
  /* riadky patentu boli kedysi jedno pole pri hlavnej vzorke, teraz má každý patent vlastnú vzorku */
  if (s.ga.rib! > 0 && isRib(s.opt.hem) && s.opt.hem !== s.opt.pat && !(s.pg[s.opt.hem] || {}).r10)
    s.pg[s.opt.hem] = { ...s.pg[s.opt.hem], r10: s.ga.rib! };
  s.ga.rib = null;
  return s;
};
