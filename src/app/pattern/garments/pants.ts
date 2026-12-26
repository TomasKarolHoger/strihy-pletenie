import type { Section, Edge, ShapeEvent, How, Piece, Context, LegWidths } from '../types';
import { clamp, even, parts, spread, zones } from '../math';
import { sim } from '../section';
import { lay } from '../zones';
import { edge, halfOf, hemSec, jump, shape, straight, swaps, sync, take } from '../edge';
import { kid } from './top';
import { fmt } from '../format';

/* ===== Nohavice =====
   Po rozkrok je diel súmerný, potom sa na zadnom kraji uberá viac ako na prednom. */
export function makePants(c: Context) {
  const { st, v, se } = c,
    o = st.opt,
    type = c.hem('noha'),
    hh = type === 'roll' ? 0 : v.hh,
    hg = v.H + v.ease,
    ext = Math.max(3, v.tw - hg / 2),
    k = kid(st) ? 0.6 : 1,
    out: Piece[] = [];
  const leg = (id: string, name: string, w: LegWidths, cut: number[], tail: number[]) => {
    /* w: šírky v cm, cut: koľko cm ubrať v rozkroku vľavo a vpravo, tail: po pás */
    const P = lay(c, 'noha', v.il - hh + v.rs, hh, { top: 3 }),
      C = Math.max(6, even(P.R(v.il - hh))),
      T = C + Math.max(8, even(P.span(v.il - hh, v.rs))),
      tag = { z: 'bok' },
      e = edge(P, halfOf(P, w.bw, 0) + se, { se });
    P.dodge(null, C);
    if (v.knw != null) {
      const yk = v.il - hh - v.kny;
      if (yk > 3) {
        shape(e, P.R(yk - 2), w.kn!, spread, tag);
        straight(e, P.R(yk + 2));
      }
    }
    shape(e, Math.max(1, C - P.dn(C, 2 * k)), w.th, spread, tag);
    straight(e, C);
    sync(e);
    const body = e.ev.map((q): ShapeEvent => ({ ...q, side: 'B' })),
      side = (s: 'L' | 'R', x: number, y: number, z: string, f: number) => {
        /* x: cm v rozkroku, y: cm až po pás, f: aká časť sedu patrí oblúku */
        const a: Edge = { ...e, ev: [], J: new Map(e.J) },
          d = (r: number) =>
            Math.max(2, Math.round(((e.n - se) * P.s(r)) / P.s(C) - x * P.s(r))) + se,
          b = x > 0 ? Math.max(1, Math.min(Math.round(x * P.s(C) * 0.42), a.n - d(C) - 1)) : 0,
          R = T - C;
        if (b) {
          take(a, { r: C, n: b, how: (b > 1 ? 'bo' : 'dec') as How, z });
          shape(
            a,
            C + 1 + Math.max(2, Math.round(R * f)),
            d,
            (n, r) =>
              zones(n, r, [
                [0.55, 0.3],
                [0.45, 0.7],
              ]),
            { z },
            1,
          );
        }
        straight(a, Math.min(T - 4, C + Math.round(R * Math.max(f, 0.3)) + 2));
        shape(
          a,
          T - 2,
          (r: number) =>
            Math.max(1 + se, Math.round(((e.n - se) / P.s(C)) * P.s(r) - (x + y) * P.s(r)) + se),
          spread,
          { z: s === 'L' ? 'predný pás' : 'zadný pás' },
        );
        straight(a, T);
        return {
          a,
          ev: a.ev.map((q): ShapeEvent => ({
            ...q,
            side: s,
            r: s === 'L' && q.how === 'bo' ? q.r + 1 : q.r,
          })),
        };
      };
    const L = side('L', cut[0], tail[0], w.lz, w.lf),
      Rr = side('R', cut[1], tail[1], w.rz, w.rf);
    const s: Section = {
      title: 'Nohavica',
      rc0: 0,
      rc1: T,
      x0: -e.n0,
      x1: e.n0,
      car: 'R',
      p0: P.z[0].p,
      ev: [
        ...swaps(
          P,
          0,
          T,
          (r: number) => -(r <= C ? jump(e, r) : jump(L.a, r)) || 0,
          (r: number) => (r <= C ? jump(e, r) : jump(Rr.a, r)),
        ),
        ...body,
        {
          r: C,
          n: 0,
          how: 'mark' as const,
          side: 'B' as const,
          z: 'rozkrok',
          t: 'označte oba kraje, tu je rozkrok',
        },
        ...L.ev,
        ...Rr.ev,
      ],
    };
    const q = sim(s),
      top = P.p(T),
      hs = hemSec(c, 2 * e.n0, hh, type, { next: P.z[0].p }),
      secs: Section[] = [...(hs ? [hs] : []), s];
    if (w.back && v.br > 0) {
      /* skrátené riadky: predný (bočný) kraj čaká, zadný stred narastie */
      const m = clamp(Math.round((v.br * P.r(T)) / 2), 1, Math.max(1, Math.floor(q.n / 4))),
        grp = parts(Math.round(q.n * 0.75), m);
      secs.push({
        title: 'Zvýšenie vzadu',
        rc0: 0,
        rc1: 2 * m,
        x0: q.l,
        x1: q.r,
        car: 'R',
        p0: top,
        short: w.back,
        ev: grp.map((n, i) => ({ r: 2 * i, n, how: 'hold' as const, side: 'L', z: 'zvýšenie' })),
        end: { how: 'all' as const, n: q.n },
      });
    }
    secs.push(
      hemSec(c, q.n, v.wb, 'dbl', {
        title: 'Tunel na gumu',
        cast: false,
        top: true,
        x0: q.l,
        prev: top,
      })!,
    );
    out.push({
      id,
      name,
      qty: 2,
      pair: 'nohavicu',
      secs,
      w: w.th,
      h: v.il + v.rs + v.wb,
      note: w.note,
    });
  };
  const ef = ext * 0.36,
    eb = ext * 0.64,
    dw = Math.max(0, (hg - v.wt) / 2);
  if (o.lp !== '2')
    leg(
      'noha',
      'Nohavica',
      {
        bw: v.bw,
        kn: v.knw,
        th: v.tw,
        lz: 'predný stred',
        rz: 'zadný stred',
        lf: 0.3,
        rf: 0.5,
        back: 'prednom',
        note: 'Vpravo je zadný kraj (cez sedenie), vľavo predný.',
      },
      [ef, eb],
      [dw * 0.3, dw * 0.7],
    );
  else {
    const a = 0.5 * k,
      b = 0.8 * k;
    leg(
      'noha-p',
      'Predná nohavica',
      {
        bw: v.bw / 2 - b,
        kn: v.knw / 2 - b,
        th: hg / 4 - a + ef,
        lz: 'predný stred',
        rz: 'bočný šev',
        lf: 0.3,
        rf: 0,
        note: 'Vľavo je stred predného dielu, vpravo bočný šev.',
      },
      [ef, 0],
      [dw * 0.15, dw * 0.35],
    );
    leg(
      'noha-z',
      'Zadná nohavica',
      {
        bw: v.bw / 2 + b,
        kn: v.knw / 2 + b,
        th: hg / 4 + a + eb,
        lz: 'bočný šev',
        rz: 'zadný stred',
        lf: 0,
        rf: 0.5,
        back: 'bočnom',
        note: 'Vpravo je stred zadného dielu, vľavo bočný šev.',
      },
      [0, eb],
      [dw * 0.2, dw * 0.3],
    );
  }
  c.fin = [
    'Diely navlhčite, vypnite a nechajte uschnúť.',
    (o.lp === '2' ? 'Zošite bočné švy. ' : '') +
      'Zošite vnútorné švy oboch nohavíc od dolného okraja po rozkrok.',
    'Nohavice vložte do seba lícom k sebe a zošite sedový šev od predného pása cez rozkrok po zadný pás.',
    'Do tunela prevlečte gumu dlhú asi ' + fmt(v.W * 0.9, 0) + ' cm a otvor zašite.',
  ];
  return out;
}
