import type { Context } from '../types';
import { clamp, even } from '../math';
import { lay } from '../zones';
import { edge, evenSec, halfOf, hemSec, straight } from '../edge';

/* ===== Taška ===== */
export function makeBag(c: Context) {
  const { st, v, se } = c,
    o = st.opt,
    type = c.hem('telo'),
    hh = type === 'roll' ? 0 : v.hh,
    d = v.d || 0,
    fl = v.fl || 0,
    H = 2 * v.h + d + fl - hh * (fl ? 1 : 2),
    P = lay(c, 'telo', H, hh, { min: 20 }),
    T = P.T,
    e = edge(P, halfOf(P, v.w, 0) + se, { se, at: (r: number) => halfOf(P, v.w, r) + se }),
    out = [];
  straight(e, T);
  const s = evenSec(P, e, 'Taška', T),
    mk = (y: number, t: string) => {
      const r = clamp(even(P.R(y - hh)), 2, T - 2);
      s.ev.push({ r, n: 0, how: 'mark' as const, side: 'B', z: 'značka' + r, t });
    };
  if (d) {
    mk(v.h, 'označte oba kraje, tu sa začína dno');
    mk(v.h + d, 'označte oba kraje, tu sa dno končí');
  } else mk(v.h, 'označte oba kraje, tu je spodný prehyb');
  if (fl) mk(2 * v.h + d, 'označte oba kraje, tu sa prehýba klopa');
  const hs = hemSec(c, 2 * e.n0, hh, type, { title: 'Horný okraj vpredu', next: P.z[0].p });
  if (fl || !hh) s.end = { how: 'bo' as const, n: 2 * e.n, all: true };
  const secs = [...(hs ? [hs] : []), s];
  if (!fl && hh)
    secs.push(
      hemSec(c, 2 * e.n, hh, type, {
        title: 'Horný okraj vzadu',
        cast: false,
        top: true,
        prev: P.p(T),
      })!,
    );
  out.push({
    id: 'taska',
    name: 'Taška',
    qty: 1,
    secs,
    w: (2 * e.n0 - 2 * se) / P.s(0),
    h: H + hh * (fl ? 1 : 2),
  });
  if (d) {
    const tb = c.hem('bok'),
      h2 = tb === 'roll' ? 0 : (v.hh ?? 2.5),
      Q = lay(c, 'bok', v.h - h2, 0, { min: 4 }),
      b = edge(Q, halfOf(Q, d, 0) + se, { se, at: (r: number) => halfOf(Q, d, r) + se });
    straight(b, Q.T);
    const b1 = evenSec(Q, b, 'Bočnica', Q.T),
      top = h2
        ? hemSec(c, 2 * b.n, h2, tb, {
            title: 'Horný okraj',
            cast: false,
            top: true,
            prev: Q.p(Q.T),
          })
        : null;
    if (!top) b1.end = { how: 'bo' as const, n: 2 * b.n, all: true };
    out.push({
      id: 'bok',
      name: 'Bočnica',
      qty: 2,
      secs: [b1, ...(top ? [top] : [])],
      w: d,
      h: v.h,
    });
  }
  const g = c.gp(c.main),
    n = even(2 * v.sb * g.s) + 2,
    r = Math.max(4, even(v.sl * g.r)),
    one = o.hnd === '1';
  out.push({
    id: 'ucho',
    name: one ? 'Popruh' : 'Ucho',
    qty: one ? 1 : 2,
    secs: [
      {
        title: one ? 'Popruh' : 'Ucho',
        rc0: 0,
        rc1: r,
        x0: -n / 2,
        x1: n / 2,
        car: 'R',
        p0: c.main,
        ev: [],
        end: { how: 'bo' as const, n, all: true },
      },
    ],
    w: 2 * v.sb,
    h: v.sl,
    note: 'Pletie sa v dvojnásobnej šírke, pozdĺžne sa preloží a zošije, aby sa nevyťahovalo.',
  });
  c.fin = [
    'Diely navlhčite, vypnite a nechajte uschnúť.',
    d
      ? 'Bočnice prišite k prednej strane, dnu a zadnej strane, dno patrí medzi značky.'
      : 'Tašku preložte v spodnom prehybe a zošite bočné švy.',
    (one ? 'Popruh' : 'Uši') +
      ' preložte pozdĺžne, zošite a pevne prišite ' +
      (one ? 'k bokom.' : 'k hornému okraju, asi štvrtinu šírky od krajov.'),
    'Tašku podšite látkou, pletenina sa pod váhou vyťahuje. Do dna môžete vložiť pevnú výstuhu.',
  ];
  return out;
}
