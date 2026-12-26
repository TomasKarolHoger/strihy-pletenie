import type {
  Plan,
  Section,
  HemOptions,
  ShapeTag,
  ShapeEvent,
  Zones,
  Edge,
  Context,
} from './types';
import { isRib } from './stitches';
import { even, spread } from './math';
import { SIGN } from './section';

/* ===== Jeden kraj dielu =====
   n sú očká od stredu po kraj. Pri zmene vzoru sa počet prepočíta na novú hustotu a zvyšok tvarovania sa rozvrhne znova. */
export const edge = (P: Zones, n: number, o: Partial<Edge> = {}): Edge => ({
  P,
  r: 0,
  n,
  n0: n,
  se: 0,
  inner: false,
  ev: [],
  J: new Map(),
  at: null,
  ...o,
});
export const jump = (e: Edge, r: number) =>
  e.J.get(r) || 0; /* o koľko očiek sa kraj posunul pri zmene vzoru */
export function conv(e: Edge, b: number) {
  const a = e.P.s(b - 1),
    s = e.P.s(b),
    n = e.at ? e.at(b) : a === s ? e.n : Math.round(((e.n - e.se) * s) / a) + e.se;
  e.J.set(b, n - e.n);
  e.n = n;
}
export const sync = (e: Edge) => {
  if (e.P.starts(e.r) && !e.J.has(e.r)) conv(e, e.r);
};
export const halfOf = (P: Zones, w: number, row: number) => even(w * P.s(row)) / 2;
export function take(e: Edge, q: ShapeEvent) {
  e.ev.push(q);
  e.n += (e.inner ? -1 : 1) * SIGN[q.how] * q.n;
}
/* rovno až po riadok r1 */
export function straight(e: Edge, r1: number) {
  if (e.r < Math.floor(r1)) sync(e);
  let b: number | null; /* vzor, ktorý by začal až za koncom dielu, sa neráta */
  while ((b = e.P.next(e.r)) != null && b < r1) {
    e.r = b;
    conv(e, b);
  }
  e.r = Math.max(e.r, Math.floor(r1));
}
/* tvarovanie po riadok r1; goal je cieľová šírka celého dielu v cm alebo funkcia riadok → očká od stredu */
export function shape(
  e: Edge,
  r1: number,
  goal: number | ((row: number) => number),
  plan: Plan = spread,
  tag: ShapeTag = { z: 'bok' },
  off = 0,
) {
  const P = e.P,
    f = typeof goal === 'function' ? goal : (r: number) => halfOf(P, goal, r) + e.se;
  sync(e);
  r1 = Math.floor(r1);
  e.at = null;
  let first = 0;
  for (let leg = 0; ; leg++) {
    const b = P.next(e.r),
      stop = b != null && b < r1 ? b : null;
    let d = f(e.r) - e.n;
    if (leg && Math.abs(d) === 1 && d !== first) {
      e.J.set(e.r, jump(e, e.r) + d);
      e.n += d;
      d = 0;
    } /* očko z prepočtu nevraciam späť */
    first = first || Math.sign(d);
    const up = d > 0;
    for (const q of plan(Math.abs(d), r1 - e.r - off, leg)) {
      const r = e.r + off + q.o;
      if (stop != null && r >= stop) break;
      e.n += up ? q.n : -q.n;
      e.ev.push({
        r,
        n: q.n,
        how: tag.how && up === (tag.up ?? true) ? tag.how(q.n) : up !== e.inner ? 'inc' : 'dec',
        z: tag.z,
      });
    }
    if (stop == null) break;
    e.r = stop;
    off = 0;
    conv(e, stop);
  }
  e.r = Math.max(e.r, r1);
  e.at = f;
}
/* dĺžka tvarovaného okraja v cm */
export function edgeLen(P: Zones, ev: ShapeEvent[], from: number, to: number) {
  let y = from,
    len = 0;
  for (const e of ev) {
    len += Math.hypot(e.n / P.s(e.r), P.cm(y, e.r));
    y = e.r;
  }
  return len + Math.max(0, P.cm(y, to));
}
/* zmeny vzoru medzi riadkami from a to; l, r: o koľko očiek sa posunie ľavý a pravý kraj */
export const swaps = (
  P: Zones,
  from: number,
  to: number,
  l: (row: number) => number,
  r: (row: number) => number,
) =>
  P.z.flatMap((q, i): ShapeEvent[] =>
    i && q.r0 >= from && q.r0 < to
      ? [
          {
            r: q.r0,
            how: 'pat',
            side: 'B',
            z: 'vzor',
            n: 0,
            p: q.p,
            q: P.z[i - 1].p,
            dl: l(q.r0),
            dr: r(q.r0),
          },
        ]
      : [],
  );
export const both = (P: Zones, e: Edge, from: number, to: number) =>
  swaps(
    P,
    from,
    to,
    (r: number) => -jump(e, r) || 0,
    (r: number) => jump(e, r),
  );
export const toBoth = (e: ShapeEvent): ShapeEvent => ({
  ...e,
  side: e.how === 'bo' || e.how === 'co' ? 'RL' : e.how === 'hold' ? 'LR' : 'B',
});
export const toRight = (e: ShapeEvent): ShapeEvent => ({
  ...e,
  side: 'R',
  r: e.how === 'hold' ? e.r + 1 : e.r,
});
/* súmerná časť dielu z jedného kraja */
export const evenSec = (
  P: Zones,
  e: Edge,
  title: string,
  rc1: number,
  x: Partial<Section> = {},
): Section => ({
  title,
  rc0: 0,
  rc1,
  x0: -e.n0,
  x1: e.n0,
  car: 'R',
  p0: P.z[0].p,
  ev: [...both(P, e, 0, rc1), ...e.ev.map(toBoth)],
  ...x,
});

/* lem: patent má jednu vrstvu, dvojitý lem a falošný patent sa prehýbajú */
export function hemSec(
  c: Context,
  N: number,
  h: number,
  type: string,
  o: HemOptions = {},
): Section | null {
  if (type === 'roll' || !type || h <= 0) return null;
  const rib = isRib(type),
    vis = Math.max(2, even(h * c.gp(rib ? type : 'st').r)),
    rows = rib ? vis : 2 * vis + 1,
    x0 = o.x0 ?? -N / 2;
  return {
    kind: 'hem',
    type,
    title: o.title || 'Lem',
    rc0: 0,
    rc1: rows,
    cm: h,
    half: vis,
    x0,
    x1: x0 + N,
    ev: [],
    car: 'R',
    tube: !!o.tube,
    N: o.tube ? 2 * N : N,
    cast: o.cast !== false,
    top: !!o.top,
    next: o.next || 'st',
    prev: o.prev || 'st',
  };
}
