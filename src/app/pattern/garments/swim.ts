import type { Piece, How, Measures, Zones, Edge, Context } from '../types';
import { clamp, even, pairs, spread, total } from '../math';
import { lay } from '../zones';
import { edge, edgeLen, evenSec, halfOf, hemSec, shape, straight } from '../edge';
import { neckLen, neckline, sides, torso, trunk } from './torso';
import { band, kid } from './top';
import { fmt } from '../format';

/* ===== Plavky ===== */
export const half2 = (r: number) => Math.max(1, Math.floor(r / 2)),
  curveIn = (p: number) => (n: number, r: number) =>
    pairs(n, half2(r), (t: number) => t ** p, true),
  curveOut = (p: number) => (n: number, r: number) =>
    pairs(n, half2(r), (t: number) => 1 - (1 - t) ** p, false);
export function makeSwim(c: Context) {
  const { st, v, se } = c,
    o = st.opt,
    men = (st.grp === 'v' ? st.vb : st.grp) === 'p',
    one = !men && o.swim !== '2',
    bra = !men && !one && o.stop !== 'b',
    out: Piece[] = [],
    gs = c.gp('st').s,
    ribs: number[] = [];
  const how = (n: number): How => (n > 1 ? 'co' : 'inc'),
    down = (n: number): How => (n > 1 ? 'bo' : 'dec');
  if (!bra && !men) {
    const w = v.B + v.ease,
      strap = v.st,
      common = { w, con: 'set', sh: 0, ad: v.ad, nw: v.nw, bx: v.nw + 2 * strap };
    const mk = (id: string, name: string, seat: number, deep: number) => {
      const hem = one ? 'roll' : c.hem(id),
        hh = hem === 'roll' ? 0 : v.hh,
        len = v.len + seat;
      const t = trunk(c, id, {
        ...common,
        len,
        hem,
        hh,
        hemw: one ? 2 * v.cr : v.hemw,
        deep: (P: Zones, T: number) =>
          T - clamp(even(P.dn(T, deep)), 4, T - (one ? even(P.R(v.ly + seat)) + 8 : 6)),
        lower: (e: Edge, P: Zones, A: number) => {
          if (!one) {
            sides(c, e, P, A, {} as Measures, w);
            return;
          }
          const y0 = seat ? 3 : 2,
            yl = v.ly + seat;
          straight(e, even(P.R(y0)));
          shape(
            e,
            e.r + 2 * Math.max(2, Math.floor((P.R(yl) - e.r) / 2)),
            v.hpw / 2,
            seat ? curveIn(1.15) : curveIn(1.7),
            { z: 'noha', how },
          );
          const top = P.cm(0, A),
            yw = clamp(P.H - v.wy, yl + 4, Math.max(yl + 4.5, top - 6));
          straight(e, P.R(yl + 1));
          shape(e, P.R(yw - 1), v.wst / 2, spread, { z: 'bok' });
          straight(e, P.R(yw + 1));
          shape(e, Math.max(e.r + 2, A - P.dn(A, 2)), w / 2, spread, { z: 'bok' });
        },
      });
      const nk = neckline(c, t, 'r', 0, 0.5, 0.8),
        p = torso(c, t, name, nk, t.end, { title: one ? 'Trup' : 'Vrchný diel' });
      if (one) p.w = v.hpw / 2;
      out.push(p);
      if (one)
        ribs.push(
          edgeLen(
            t.P,
            t.e.ev.filter((q) => q.z === 'noha'),
            0,
            even(t.P.R(v.ly + seat)),
          ),
        );
      return { t, nk };
    };
    const seat = one ? 0.02 * v.H : 0,
      F = mk('pred', one ? 'Predný diel' : 'Vrchný diel vpredu', 0, v.nd),
      B = mk('zad', one ? 'Zadný diel' : 'Vrchný diel vzadu', seat, v.nb);
    band(
      c,
      out,
      'lem-v',
      'krk',
      'Lem výstrihu',
      neckLen(F.t, F.nk) + neckLen(B.t, B.nk),
      v.nbh,
      1,
      'Zošite jedno ramienko, očká napichnite po celom okraji výstrihu a druhé ramienko zošite nakoniec.',
    );
    band(
      c,
      out,
      'lem-p',
      'pri',
      'Lem prieramku',
      F.t.aCm + B.t.aCm + F.t.arm + B.t.arm,
      v.nbh,
      2,
      'Očká napichnite po okraji prieramku pred zošitím bočných švov.',
    );
  }
  if (bra) {
    const P = lay(c, 'kos', v.tk - 1.5, 1.5, { min: 8 }),
      T = P.T,
      e = edge(P, halfOf(P, v.tb, 0) + se, { se }),
      tip = (r: number) => Math.max(1, Math.round(0.55 * P.s(r))) + se;
    shape(e, T - 1, tip, spread, { z: 'bok' });
    straight(e, T);
    const hs = hemSec(c, 2 * e.n0, 1.5, 'dbl', { title: 'Tunel na šnúrku', next: P.z[0].p }),
      s = evenSec(P, e, 'Košíček', T);
    s.end = { how: 'cord' as const, n: 2 * e.n, cm: kid(st) ? 35 : 45 };
    out.push({ id: 'kosik', name: 'Košíček', qty: 2, secs: [hs!, s], w: v.tb, h: v.tk });
  }
  if (!one) {
    /* nohavičky v jednom kuse: predný pás, rozkrok, zadný pás */
    const wb = v.wb,
      H = v.fr + v.bk - 2 * wb,
      P = lay(c, 'spod', H, wb, { min: 24, top: 3 }),
      hw = v.hpw / 2,
      ye = [v.bh - wb, v.fr - wb - 2.5, v.fr - wb + 3.5, H - (v.bh - wb)].map((y, i) =>
        Math.max(2 * (i + 1), even(P.R(Math.max(0, y)))),
      );
    for (let i = 1; i < 4; i++) ye[i] = Math.max(ye[i], ye[i - 1] + (i === 2 ? 2 : 6));
    const T = Math.max(P.T, ye[3] + 2),
      e = edge(P, halfOf(P, hw, 0) + se, { se, at: (r: number) => halfOf(P, hw, r) + se });
    straight(e, ye[0]);
    const i0 = e.ev.length;
    shape(e, ye[1], v.cr, curveOut(1.6), { z: 'noha', how: down, up: false });
    const i1 = e.ev.length;
    straight(e, ye[2]);
    const Rb = ye[3];
    shape(e, Rb, hw, curveIn(1.2), { z: 'noha vzadu', how });
    straight(e, T);
    ribs.push(
      edgeLen(P, e.ev.slice(i0, i1), ye[0], ye[2] - Math.round((ye[2] - ye[1]) / 2)),
      edgeLen(P, e.ev.slice(i1), ye[2] - Math.round((ye[2] - ye[1]) / 2), Rb),
    );
    const s = evenSec(P, e, men ? 'Plavky' : 'Nohavičky', T);
    s.ev.push({
      r: even(P.R(v.fr - wb)),
      n: 0,
      how: 'mark' as const,
      side: 'B',
      z: 'rozkrok',
      t: 'označte stred rozkroku',
    });
    out.push({
      id: 'nohavicky',
      name: men ? 'Plavky' : 'Nohavičky',
      qty: 1,
      secs: [
        hemSec(c, 2 * e.n0, wb, 'dbl', { title: 'Predný tunel na gumu', next: P.z[0].p })!,
        s,
        hemSec(c, 2 * e.n, wb, 'dbl', {
          title: 'Zadný tunel na gumu',
          cast: false,
          top: true,
          prev: P.p(T),
        })!,
      ],
      w: hw,
      h: v.fr + v.bk,
      note: 'Pletú sa v jednom kuse od predného pása cez rozkrok po zadný pás.',
    });
  }
  band(
    c,
    out,
    'lem-n',
    'nohy',
    'Lem okolo nôh',
    total(ribs),
    v.nbh,
    2,
    'Očká napichnite po okraji výkroja na nohu' + (one ? ', keď je zošitý rozkrok.' : '.'),
    0.8,
  );
  c.fin = [
    'Diely navlhčite, vypnite a nechajte uschnúť.',
    ...(bra
      ? [
          'Na vrchole košíčka nechajte zvyšné očká na ihlách a pleťte dutinkovú šnúrku na krk, asi ' +
            (kid(st) ? 35 : 45) +
            ' cm: vozík nastavte tak, aby v jednom smere nepletol.',
          'Rovnakou technikou upleťte na 4 očkách šnúrku pod prsia dlhú asi ' +
            fmt(v.B + 45, 0) +
            ' cm a prevlečte ju tunelmi košíčkov.',
        ]
      : []),
    ...(!bra && !men
      ? [
          'Zošite jedno ramienko, dopleťte lem výstrihu a zošite druhé ramienko.',
          'Dopleťte lemy prieramkov a zošite bočné švy.',
        ]
      : []),
    one
      ? 'Zošite rozkrok a dopleťte lemy okolo nôh.'
      : 'Dopleťte lemy okolo nôh, zošite bočné švy a do tunelov prevlečte gumu.',
    'Rozkrok podšite bavlneným úpletom. Celé plavky podšite podšívkovinou na plavky, pletenina je vo vode priehľadnejšia a ťažšia.',
    'Použite priadzu s elastanom alebo na plavky, čistá vlna a bavlna sa vo vode vyťahajú.',
  ];
  return out;
}
