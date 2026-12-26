import type { ShapeEvent, Piece, Section, Context } from '../types';
import { even, mult, spread } from '../math';
import { mirror } from '../section';
import { hemSec } from '../edge';
import { pl } from '../format';

/* ===== Rukavice ===== */
export function makeHand(c: Context) {
  const { st, g, v, tube } = c,
    kind = st.g,
    type = c.hem('telo'),
    se = tube ? 0 : 1,
    k = tube ? 2 : 1,
    R = (x: number) => x * g.r,
    out: Piece[] = [],
    p0 = c.main;
  const N = mult((v.hand + v.ease) * g.s, 4),
    W = tube ? N / 2 : N + 2 * se,
    up2 = (n: number) => (tube ? n + (n % 2) : n),
    b = up2(Math.max(1, Math.round(0.7 * g.s))),
    G = Math.max(1, Math.round((v.tc * g.s - b) / 2));
  const Rg = Math.max(4, even(R(v.gh))),
    hh = type === 'roll' ? 0 : v.hh,
    secs: Section[] = [],
    hs = hemSec(c, W, hh, type, { tube, next: p0 });
  if (hs) secs.push(hs);
  const main: Section = {
    title: 'Dlaň',
    rc0: 0,
    rc1: 0,
    k,
    tube,
    x0: -W / 2,
    x1: W / 2,
    car: 'R',
    p0,
    ev: spread(G, Rg - 2).map((e): ShapeEvent => ({
      r: e.o * k,
      n: e.n,
      how: 'inc' as const,
      z: 'palec',
      side: tube ? 'R' : 'B',
    })),
  };
  main.ev.push({ r: Rg * k, n: G, how: 'wy' as const, z: 'palec', side: tube ? 'R' : 'B' });
  secs.push(main);
  const L = v.handL + (kind === 'palciaky' ? 0.5 : 0);
  let hgt;
  if (kind === 'palciaky') {
    const Rh = even(R(L)),
      Rt = Math.max(4, even(R(0.22 * v.handL))),
      X = Math.max(Rg + 2, Rh - Rt),
      nh = tube ? N / 2 : N / 2 + se,
      d = Math.max(1, Math.round(nh * 0.33));
    const top = spread(d, Rt - 1);
    main.rc1 = X * k;
    hgt = X / g.r + Rt / g.r;
    if (tube) {
      main.ev.push(
        ...top.map((e): ShapeEvent => ({
          r: (X + e.o) * k,
          n: e.n,
          how: 'dec' as const,
          z: 'špička',
          side: 'B',
        })),
      );
      main.rc1 = (X + Rt) * k;
      main.end = { how: 'graft' as const, n: nh - 2 * d };
    } else {
      const half: Section = {
        title: 'Prvá polovica špičky',
        rc0: X,
        rc1: X + Rt,
        x0: 0,
        x1: nh,
        car: 'R',
        p0,
        ev: top.map((e) => ({ r: X + e.o, n: e.n, how: 'dec' as const, z: 'špička', side: 'B' })),
        end: { how: 'bo' as const, n: nh - 2 * d, z: 'špička' },
      };
      main.split = { half: true, c: 0 };
      secs.push(half, mirror(half, 'Druhá polovica špičky'));
    }
  } else if (kind === 'rukavice') {
    const Rb = Math.max(Rg + 2, even(R(0.56 * v.handL)));
    main.rc1 = Rb * k;
    main.end = { how: 'wyall' as const, n: tube ? N : W };
    hgt = Rb / g.r;
  } else {
    const Ru = Math.max(2, even(R(Math.max(0.5, v.up - (type === 'roll' ? 0 : 1.5)))));
    main.rc1 = (Rg + Ru) * k;
    hgt = (Rg + Ru) / g.r;
    const h2 = hemSec(c, W, 1.5, type === 'roll' ? 'dbl' : type, {
      title: 'Horný lem',
      tube,
      cast: false,
      top: true,
      prev: p0,
    });
    secs.push(h2!);
    hgt += 1.5;
  }
  out.push({
    id: 'dlan',
    name: kind === 'palciaky' ? 'Palčiak' : 'Dlaň',
    qty: 2,
    secs,
    w: N / g.s / (tube ? 2 : 1),
    h: hgt + hh,
  });
  const tip = (id: string, name: string, n: number, len: number, note: string) => {
    const w = tube ? n / 2 : n + 2 * se,
      x0 = -Math.floor(w / 2),
      rows = Math.max(3, Math.round(R(len)));
    out.push({
      id,
      name,
      qty: 2,
      secs: [
        {
          title: name,
          rc0: 0,
          rc1: rows * k,
          k,
          tube,
          x0,
          x1: x0 + w,
          car: 'R',
          p0,
          ev: [],
          pick: true,
          end:
            kind === 'bezprste'
              ? { how: 'bo' as const, n: tube ? 2 * w : w, all: true }
              : { how: 'gather' as const, n: tube ? 2 * w : w, half: true },
        },
      ],
      w: (tube ? w : w - 2 * se) / g.s,
      h: len,
      note,
    });
  };
  tip(
    'palec',
    'Palec',
    2 * G + b,
    v.tl,
    'Na ihly zaveste ' +
      pl(2 * G, 'odložené očko', 'odložené očká', 'odložených očiek') +
      ' palca a pridajte ' +
      pl(b, 'nové očko', 'nové očká', 'nových očiek') +
      ' v kúte pri dlani' +
      (tube ? '.' : ', na kraje ešte po 1 očku na šev.'),
  );
  if (kind === 'rukavice') {
    const nh = N / 2,
      fr = [0.26, 0.26, 0.25, 0.23],
      n: number[] = [];
    let acc = 0,
      used = 0;
    fr.forEach((f, i) => {
      acc += f;
      const q = (i === 3 ? nh : Math.round(nh * acc)) - used;
      n.push(q);
      used += q;
    });
    const br = Math.max(1, Math.round(0.6 * g.s)),
      bb = [1, 2, 2, 1].map((x) => up2(x * br)),
      len = [0.4, 0.44, 0.41, 0.32];
    ['Ukazovák', 'Prostredník', 'Prstenník', 'Malíček'].forEach((q, i) =>
      tip(
        'prst' + i,
        q,
        2 * n[i] + bb[i],
        len[i] * v.handL,
        'Na ihly zaveste ' +
          pl(n[i], 'očko', 'očká', 'očiek') +
          ' z chrbta ruky a ' +
          n[i] +
          ' z dlane, medzi prstami pridajte ' +
          pl(bb[i], 'nové očko', 'nové očká', 'nových očiek') +
          (tube ? '.' : ', na kraje ešte po 1 očku na šev.'),
      ),
    );
  }
  c.fin = [
    tube
      ? 'Zošite krátke švy na leme a pri palci.'
      : 'Zošite palec' +
        (kind === 'rukavice' ? ', prsty' : '') +
        ' a potom bočný šev od ' +
        (kind === 'palciaky' ? 'špičky' : 'prstov') +
        ' po lem.',
    'Pravá aj ľavá rukavica sú rovnaké, šev je na strane palca.',
    'Konce priadze zatiahnite dovnútra.',
  ];
  return out;
}
