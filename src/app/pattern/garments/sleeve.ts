import type { ShapeEvent, How, Section, Zones, Edge, Context, Trunk } from '../types';
import { bell, clamp, even, pairs, spread } from '../math';
import { mirror, sim } from '../section';
import { lay } from '../zones';
import { edge, edgeLen, evenSec, halfOf, hemSec, shape, straight, sync, take } from '../edge';
import { fmt } from '../format';

/* ===== Rukáv ===== */
export function sleeve(c: Context, con: string, F: Trunk, B: Trunk) {
  const { v, st } = c,
    o = st.opt,
    { se } = c,
    type = c.hem('rukav'),
    hc = type === 'roll' ? 0 : v.hc,
    top = con === 'drop' ? 2 * v.ad : v.sw,
    arms = (F.arm + B.arm) / 2;
  let slu = v.slu,
    s: Section,
    P!: Zones,
    cap = 0,
    H = 0,
    e!: Edge;
  const make = () => {
    P = lay(
      c,
      'rukav',
      slu - hc + (con === 'drop' ? 0 : con === 'raglan' ? v.ad : F.ahigh * 0.85),
      hc,
      { top: con === 'drop' ? 1.5 : 4 },
    );
    const As = Math.max(6, even(P.R(slu - hc)));
    e = edge(P, halfOf(P, v.sc, 0) + se, { se });
    P.dodge(null, As);
    if (v.elw != null) {
      const ye = slu - hc - v.elu;
      if (ye > 2) {
        shape(e, P.R(ye - 1), v.elw);
        straight(e, P.R(ye + 1));
      }
    }
    shape(e, Math.max(1, As - P.dn(As, clamp(0.07 * v.sl, 1, 3))), top);
    straight(e, As);
    sync(e);
    return As;
  };
  let As = make();
  const Ns = 2 * e.n!;
  let end,
    hgt = v.sl,
    Nt = 0,
    NtCm = 0;
  if (con === 'drop') {
    s = evenSec(P!, e!, 'Rukáv', As);
    s.end = { how: 'bo' as const, n: Ns, all: true };
    hgt = slu;
  } else if (con === 'raglan') {
    const RR = even(P.span(P.cm(0, As), (F.high + B.high) / 2)),
      sT = P.s(As + RR - 1);
    Nt = clamp(even(clamp(0.28 * v.nw, 3, 5.5) * sT), 2, Ns - 4);
    const goal = (r: number) => (P.s(r) === sT ? Nt / 2 : Math.round(((Nt / 2) * P.s(r)) / sT)),
      D = e.n! - goal(As),
      as = Math.max(1, Math.min(Math.round(((F.aCm + B.aCm) / 2) * P.s(As)), D - 1));
    take(e!, { r: As, n: as, how: (as > 1 ? 'bo' : 'dec') as How, z: 'raglán' });
    shape(e!, As + RR - 1, goal, (n, r) => spread(n, r, true), { z: 'raglán' }, 1);
    straight(e!, As + RR);
    s = evenSec(P!, e!, 'Rukáv', As + RR);
    s.end = { how: 'bo' as const, n: 2 * e.n!, z: 'vrch rukáva' };
    Nt = 2 * e.n!;
    NtCm = Nt / sT;
    hgt = slu + P.cm(As, As + RR);
  } else {
    const want = arms + 0.5,
      fit = () => {
        let best: { d: number; q: number; x: Edge; sT: number } | null = null;
        const base = { ...e },
          hi = even(P.span(P.cm(0, As), F.ahigh)),
          lo = Math.max(8, even(hi * 0.4));
        for (let q = lo; q <= hi; q += 2) {
          const x = { ...base, ev: [], J: new Map(base.J) },
            sT = P.s(As + q - 1),
            nt = clamp(even(clamp(0.2 * v.sw, 4, 8) * sT), 2, Ns - 4),
            goal = (r: number) => (P.s(r) === sT ? nt / 2 : Math.round(((nt / 2) * P.s(r)) / sT)),
            D = x.n - goal(As),
            as = Math.max(1, Math.min(Math.round(((F.aCm + B.aCm) / 2) * P.s(As)), D - 1));
          take(x, { r: As, n: as, how: (as > 1 ? 'bo' : 'dec') as How, z: 'hlavica' });
          const all = (D - as) / P.s(As);
          shape(
            x,
            As + q,
            goal,
            (n, r, leg) =>
              bell(n, r, as, leg ? clamp(1 - n / (all * P.s(As + q - r)), 0.02, 0.95) : 0),
            { z: 'hlavica', how: (k: number) => (k > 1 ? 'bo' : 'dec'), up: false },
          );
          const d = Math.abs(edgeLen(P, x.ev.slice(1), As, As + q) + nt / 2 / sT - want);
          if (!best || d < best.d - 0.15)
            best = { d, q, x, sT }; /* rozdiel do 1,5 mm nerozhoduje, vtedy radšej nižšia hlavica */
        }
        return best;
      };
    let best = fit();
    if (o.slm === 'sh' && best) {
      /* od pleca: podpazušie posúvam, kým nesedí so skutočnou výškou hlavice */
      const off = () => slu + P.cm(As, As + best!.q) - v.sl,
        move = (x: number) => {
          slu = x;
          As = make();
          best = fit() || best;
        };
      for (let n = 0; n < 4 && Math.abs(off()) > 0.2 && slu - off() > 4; n++) move(slu - off());
      if (Math.abs(off()) > 0.6 && slu - off() > 4) {
        /* výška hlavice sa prepína medzi dvoma hodnotami, vyberiem najbližšiu dĺžku v okolí */
        const mid = slu - off() / 2;
        let ok = [Math.abs(off()), slu];
        for (let y = -1.5; y <= 1.5; y += 0.25) {
          move(mid + y);
          const g = Math.abs(off());
          if (g < ok[0] - 0.01) ok = [g, slu];
        }
        move(ok[1]);
      }
    }
    if (best) {
      straight(best.x, As + best.q);
      cap = P.cm(As, As + best.q);
      s = evenSec(P!, { ...best.x, n0: e.n0!, ev: [...e.ev!, ...best.x.ev] }, 'Rukáv', As + best.q);
      s.end = { how: 'bo' as const, n: 2 * best.x.n, z: 'vrch hlavice' };
      hgt = slu + cap;
      s.cap = cap;
      c.info.cap = cap;
      if (best.d > 1.5)
        c.warn.push({
          t: 'w',
          m:
            'Hlavica rukáva nevychádza presne do prieramku (rozdiel ' +
            fmt(best.d) +
            ' cm na každej strane). Upravte obvod rukáva hore alebo hĺbku prieramku.',
        });
    } else s = evenSec(P!, e!, 'Rukáv', As);
  }
  const hs = hemSec(c, 2 * e.n0!, hc, type, { next: P.z![0].p });
  return {
    piece: {
      id: 'rukav',
      name: 'Rukáv',
      qty: 2,
      secs: [...(hs ? [hs] : []), s],
      w: Math.max((Ns - 2 * se) / P.s(As - 1), v.elw != null ? v.sc : 0),
      h: hgt,
    },
    NtCm,
  };
}

/* ===== Kapucňa: pletie sa zvlášť, hore sa rozdelí a vzadu zaoblí ===== */
export function hoodPiece(c: Context) {
  const { v, se } = c,
    P = lay(c, 'kap', v.kh, 0, { min: 16, top: Math.min(8, v.kh * 0.3) }),
    T = P.T,
    X = even(T - Math.max(4, P.dn(T, Math.min(7, v.kh * 0.22)))),
    e = edge(P, halfOf(P, 2 * v.kw, 0) + se, {
      se,
      at: (r: number) => halfOf(P, 2 * v.kw, r) + se,
    });
  P.dodge(X);
  straight(e, T);
  const cut = Math.round(0.3 * v.kw * P.s(T)),
    k = Math.floor((T - X) / 2),
    main = evenSec(P, { ...e, ev: [] }, 'Kapucňa', X),
    q = sim(main);
  /* zátylok: najprv po jednom očku, hore viac naraz */
  const ev = pairs(cut, k, (t: number) => 1 - Math.sqrt(1 - t * t), true).map((a): ShapeEvent => ({
    r: X + a.o + 1,
    n: a.n,
    how: (a.n > 1 ? 'bo' : 'dec') as How,
    side: 'L',
    z: 'zátylok',
  }));
  const half: Section = {
    title: 'Pravá polovica',
    rc0: X,
    rc1: T,
    x0: 0,
    x1: q.r,
    car: 'R',
    p0: P.p(X),
    ev: ev.filter((a) => a.r < T),
  };
  half.end = { how: 'bo' as const, n: sim(half).n, z: 'vrch kapucne' };
  main.split = { half: true, c: 0 };
  return {
    id: 'kap',
    name: 'Kapucňa',
    qty: 1,
    secs: [main, half, mirror(half, 'Ľavá polovica')],
    w: 2 * v.kw,
    h: v.kh,
  };
}
