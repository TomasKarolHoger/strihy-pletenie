import type { How, Section, ShapeEvent, Context } from '../types';
import { isRib } from '../stitches';
import { clamp, even, mult, pairs, parts } from '../math';
import { sim } from '../section';
import { lay } from '../zones';
import { hemSec } from '../edge';
import { half2 } from './swim';
import { fmt } from '../format';

/* ===== Čiapka ===== */
export function makeHat(c: Context) {
  const { st, g, v, tube } = c,
    o = st.opt,
    se = tube ? 0 : c.se,
    type = c.hem('telo'),
    hh = type === 'roll' ? 0 : v.hh,
    vis = o.fold && hh ? hh * 2 : hh,
    crown = o.crown === 'g' ? 2 : 0.32 * v.hgt + 1;
  const P = lay(c, 'telo', v.hgt - hh, hh, { min: 8, top: crown }),
    k = tube ? 2 : 1,
    rows = P.T,
    ev: ShapeEvent[] = [],
    w = (q: number) => (tube ? q / 2 : q + 2 * se),
    N = mult((v.head + v.ease) * P.s(0), tube ? 8 : 4),
    W = w(N);
  let cur = N;
  P.z.forEach((q, i) => {
    if (!i) return;
    const n = mult((cur / P.s(q.r0 - 1)) * q.s, 4),
      d = (n - cur) / 2;
    ev.push({
      r: q.r0,
      how: 'pat' as const,
      side: 'B',
      z: 'vzor',
      n: 0,
      p: q.p,
      q: P.z[i - 1].p,
      dl: -d || 0,
      dr: d,
    });
    cur = n;
  });
  const R = P.r(rows),
    red = (r: number, to: number, t: number) => {
      ev.push({ r: r * k, n: w(cur) - w(to), how: 'red' as const, side: 'B', to: w(to), t });
      cur = to;
    },
    A = cur;
  if (o.crown === 'g') red(rows - 4, A / 2, 2);
  else {
    const C = clamp(even(0.32 * v.hgt * R), 6, rows - 2);
    red(rows - C, (A * 3) / 4, 4);
    red(rows - Math.round(C * 0.55), A / 2, 3);
    red(rows - Math.max(2, Math.round(C * 0.25)), A / 4, 2);
  }
  const hs = hemSec(c, W, vis, type, {
    title: o.fold ? 'Ohrnutý okraj' : 'Okraj',
    tube,
    next: P.z[0].p,
  });
  c.fin = [
    ...(o.fold && hh ? ['Okraj ohrňte na polovicu smerom von.'] : []),
    tube
      ? isRib(type)
        ? 'Zošite krátky šev na patente.'
        : 'Konce priadze zapošite.'
      : 'Zošite zadný šev, pri ohrnutom okraji šev obráťte na líc.',
    'Vrch pevne stiahnite a priadzu zapošite.',
  ];
  return [
    {
      id: 'ciapka',
      name: 'Čiapka',
      qty: 1,
      secs: [
        ...(hs ? [hs] : []),
        {
          title: 'Čiapka',
          rc0: 0,
          rc1: rows * k,
          k,
          tube,
          x0: -W / 2,
          x1: W / 2,
          car: 'R',
          p0: P.z[0].p,
          ev,
          end: { how: 'gather' as const, n: tube ? cur : w(cur) },
        },
      ],
      w: N / P.s(0) / (tube ? 2 : 1),
      h: v.hgt + (o.fold ? hh : 0),
    },
  ];
}
/* rovné dno: počet očiek klesá po šestinách, tak ako obvod kruhu */
export function discTop(
  ev: ShapeEvent[],
  cur: number,
  R0: number,
  C: number,
  k: number,
  w: (q: number) => number,
) {
  const N = cur;
  for (let j = 0; j < 5; j++) {
    const to = (N / 6) * (5 - j);
    ev.push({
      r: (R0 + Math.max(j ? 2 * j : 1, Math.round((C * (j + 0.5)) / 6))) * k,
      n: w(cur) - w(to),
      how: 'red' as const,
      side: 'B',
      z: 'dno',
      to: w(to),
      t: 6 - j,
    });
    cur = to;
  }
  return cur;
}

/* ===== Klobúk ===== */
export function makeBrim(c: Context) {
  const { st, v, tube } = c,
    se = tube ? 0 : c.se,
    cir = v.head + v.ease,
    k = tube ? 2 : 1,
    w = (q: number) => (tube ? q / 2 : q + 2 * se),
    Cc = cir / (2 * Math.PI),
    P = lay(c, 'telo', v.cs + Cc, 0, { top: Cc + 1 }),
    ev: ShapeEvent[] = [];
  let cur = mult(cir * P.s(0), tube ? 12 : 6);
  const W = w(cur),
    N = cur;
  P.z.forEach((q, i) => {
    if (!i) return;
    const n = mult((cur / P.s(q.r0 - 1)) * q.s, 6),
      d = (n - cur) / 2;
    ev.push({
      r: q.r0,
      how: 'pat' as const,
      side: 'B',
      z: 'vzor',
      n: 0,
      p: q.p,
      q: P.z[i - 1].p,
      dl: Number.isInteger(d) ? -d || 0 : -Math.floor(d),
      dr: Math.ceil(d),
    });
    cur = n;
  });
  const R1 = Math.max(4, even(P.R(v.cs))),
    C = Math.max(14, even(Cc * P.r(R1)));
  cur = discTop(ev, cur, R1, C, k, w);
  const head: Section = {
    title: 'Hlava klobúka',
    rc0: 0,
    rc1: (R1 + C) * k,
    k,
    tube,
    x0: -W / 2,
    x1: W / 2,
    car: 'R',
    p0: P.z[0].p,
    ev,
    end: { how: 'gather' as const, n: tube ? cur : w(cur) },
  };
  /* krempa naprieč: vonkajší kraj má viac riadkov ako vnútorný */
  const g = c.gp(c.main),
    wb = Math.max(6, even(v.br * g.s)),
    Ri = cir * g.r,
    Ro = (cir + 2 * Math.PI * v.br) * g.r,
    m = clamp(Math.round(wb / 4), 2, 6),
    kl = Math.max(4, Math.round((Ro - Ri) / (2 * m))),
    rb = Math.max(2, even(Ri / kl)),
    rest = Math.max(2, Math.round(wb / (m + 1)));
  const kr: Section = {
    title: 'Klin krempy',
    rc0: 0,
    rc1: rb + 2 * m,
    x0: -wb / 2,
    x1: wb / 2,
    car: 'R',
    p0: c.main,
    rep: kl,
    wedge: true,
    ev: parts(wb - rest, m).map((n, i) => ({
      r: rb + 2 * i,
      n,
      how: 'hold' as const,
      side: 'L',
      z: 'krempa',
    })),
    end: { how: 'wedge' as const, n: wb },
  };
  c.fin = [
    'Hlavu klobúka hore pevne stiahnite' + (tube ? '.' : ' a zošite zadný šev.'),
    st.opt.dbl
      ? 'Obe krempy zošite po vonkajšom okraji, medzi ne vložte výstuhu alebo klobučnícky drôt a zošite začiatok s koncom.'
      : 'Zošite začiatok krempy s koncom, vznikne medzikružie.',
    'Vnútorný (kratší) okraj krempy prišite k dolnému okraju klobúka. Klobúk vypnite na hrnci alebo miske s obvodom ' +
      fmt(cir) +
      ' cm.',
    'Ak má krempa stáť, naškrobte ju alebo ju mierne splstite.',
  ];
  return [
    {
      id: 'hlava',
      name: 'Hlava klobúka',
      qty: 1,
      secs: [head],
      w: N / P.s(0) / (tube ? 2 : 1),
      h: v.cs + Cc,
    },
    {
      id: 'krempa',
      name: 'Krempa',
      qty: st.opt.dbl ? 2 : 1,
      secs: [kr],
      w: v.br,
      h: Math.round(cir + 2 * Math.PI * v.br),
      note:
        'Krempa sa pletie naprieč z ' +
        kl +
        ' rovnakých klinov. Vľavo je vnútorný okraj pri hlave (' +
        fmt(cir) +
        ' cm), vpravo vonkajší (' +
        fmt(cir + 2 * Math.PI * v.br) +
        ' cm).',
    },
  ];
}

/* ===== Šiltovka ===== */
export function makeCap(c: Context) {
  const { st, v, tube } = c,
    se = tube ? 0 : c.se,
    type = c.hem('telo'),
    hh = type === 'roll' ? 0 : v.hh,
    k = tube ? 2 : 1,
    cir = v.head + v.ease,
    w = (q: number) => (tube ? q / 2 : q + 2 * se),
    Cc = Math.min((v.cw / (2 * Math.PI)) * 0.95, v.hgt - hh - 2),
    P = lay(c, 'telo', v.hgt - hh, hh, { top: Cc + 1, min: 20 }),
    ev: ShapeEvent[] = [];
  const N = mult(cir * P.s(0), tube ? 12 : 6),
    W = w(N),
    wide = Math.max(N, mult(v.cw * P.s(0), tube ? 12 : 6));
  let cur = N;
  if (wide > cur) {
    ev.push({
      r: 2 * k,
      n: w(wide) - w(cur),
      how: 'add' as const,
      side: 'B',
      z: 'rozšírenie',
      to: w(wide),
    });
    cur = wide;
  }
  P.z.forEach((q, i) => {
    if (!i) return;
    q.r0 = Math.max(q.r0, 4);
    const n = mult((cur / P.s(q.r0 - 1)) * q.s, 6),
      d = (n - cur) / 2;
    ev.push({
      r: q.r0,
      how: 'pat' as const,
      side: 'B',
      z: 'vzor',
      n: 0,
      p: q.p,
      q: P.z[i - 1].p,
      dl: -Math.floor(d) || 0,
      dr: Math.ceil(d),
    });
    cur = n;
  });
  const C = clamp(even(Cc * P.r(P.T)), 12, P.T - 6),
    R1 = P.T - C;
  cur = discTop(ev, cur, R1, C, k, w);
  const hs = hemSec(c, W, hh, type, { title: 'Lem okolo hlavy', tube, next: P.z[0].p }),
    g = c.gp(c.main),
    np = Math.max(8, even(v.pw * g.s) + 2 * c.se),
    rows = Math.max(6, even(v.pd * g.r)),
    r0 = 2 * Math.round(rows * 0.08),
    half = np / 2,
    pe = pairs(
      Math.round(half * 0.56),
      half2(rows - r0),
      (t: number) => (1 - Math.sqrt(1 - (0.9 * t) ** 2)) / (1 - Math.sqrt(0.19)),
      true,
    ).map((q): ShapeEvent => ({
      r: r0 + q.o,
      n: q.n,
      how: (q.n > 1 ? 'bo' : 'dec') as How,
      side: q.n > 1 ? 'RL' : 'B',
      z: 'šilt',
    }));
  const peak: Section = {
    title: 'Šilt',
    rc0: 0,
    rc1: rows,
    x0: -half,
    x1: half,
    car: 'R',
    p0: c.main,
    ev: pe,
  };
  peak.end = { how: 'bo' as const, n: sim(peak).n, all: true };
  c.fin = [
    'Vrch šiltovky pevne stiahnite' +
      (tube ? '' : ' a zošite zadný šev') +
      ', na stred prišite gombík.',
    'Oba diely šiltu zošite lícom k sebe po oblúku, obráťte a vložte výstuhu, napríklad vystrihnutú z tenkého plastu.',
    'Šilt prišite rovným okrajom k prednej časti lemu.',
  ];
  return [
    {
      id: 'siltovka',
      name: 'Šiltovka',
      qty: 1,
      secs: [
        ...(hs ? [hs] : []),
        {
          title: 'Šiltovka',
          rc0: 0,
          rc1: P.T * k,
          k,
          tube,
          x0: -W / 2,
          x1: W / 2,
          car: 'R',
          p0: P.z[0].p,
          ev,
          end: { how: 'gather' as const, n: tube ? cur : w(cur) },
        },
      ],
      w: N / P.s(0) / (tube ? 2 : 1),
      h: v.hgt,
    },
    { id: 'silt', name: 'Šilt', qty: 2, secs: [peak], w: v.pw, h: v.pd },
  ];
}
