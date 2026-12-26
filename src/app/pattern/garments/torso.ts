import type {
  How,
  Piece,
  Section,
  TorsoOptions,
  TrunkInput,
  ShapeEvent,
  SectionEnd,
  Zones,
  Edge,
  Measures,
  Context,
  Neck,
  TrunkSpec,
} from '../types';
import { clamp, even, neckSteps, parts, spread, zones } from '../math';
import { mirror, sim } from '../section';
import { lay } from '../zones';
import {
  edge,
  edgeLen,
  evenSec,
  halfOf,
  hemSec,
  jump,
  shape,
  straight,
  swaps,
  sync,
  take,
  toRight,
} from '../edge';

/* ===== Predný a zadný diel: bok, prieramok, plece =====
   t: {w, hemw} obvody, len, hh, con, sh, ad, nw, bx v cm, hem, deep (hĺbka výstrihu → riadok začiatku), lower (tvarovanie boku po prieramok) */
export function trunk(c: Context, id: string, t: TrunkInput): TrunkSpec {
  const { hold, se } = c,
    { con } = t,
    P = lay(c, id, t.len - t.hh, t.hh, { min: 12, top: t.sh + 2 }),
    T = P.T,
    sT = P.s(T),
    wd = t.w / 2;
  const N = 2 * halfOf(P, wd, T) + 2 * se;
  let Nn = clamp(even(t.nw * sT), 4, even(N - 8)),
    Ssh = 0,
    m = 1,
    Rsh = T,
    A: number,
    a = 0,
    last = 0;
  if (con === 'raglan') A = even(T - P.dn(T, t.ad));
  else {
    const Rs = even(P.dn(T, t.sh)),
      Nx = con === 'set' ? Math.min(N - 2, even(t.bx * sT) + 2 * se) : N;
    if (Nx - Nn < 6) {
      Nn = Math.max(2, even(Nx - 6));
      c.once('nn', {
        t: 'e',
        m: 'Výstrih je na túto šírku priveľký, na plecia by nezostali očká. Zmenšite šírku výstrihu.',
      });
    }
    Ssh = (Nx - Nn) / 2;
    m = clamp(Rs / 2 + 1, 1, Math.max(1, Math.floor(Ssh / 2)));
    Rsh = T - 2 * (m - 1);
    A = even(T - Rs - P.dn(T - Rs, t.ad));
  }
  if (A < 6)
    c.once('A', {
      t: 'e',
      m: 'Celková dĺžka je kratšia, ako vyžaduje hĺbka prieramku a lem. Predĺžte diel alebo zmenšite prieramok.',
    });
  A = Math.max(2, A);
  const X = clamp(t.deep(P, T, A), 2, T);
  P.dodge(X < T ? X : null, A);
  const e = edge(P, halfOf(P, t.hemw / 2, 0) + se, { se });
  const nn = (r: number) => (P.s(r) === sT ? Nn / 2 : Math.round(((Nn / 2) * P.s(r)) / sT)),
    nx = (r: number) => Math.min(halfOf(P, wd, r) + se - 1, halfOf(P, t.bx, r) + se);
  t.lower(e, P, A);
  straight(e, A);
  sync(e);
  if (con === 'raglan') {
    const D = e.n - nn(A);
    a = clamp(Math.round(2.5 * P.s(A)), 1, Math.max(1, Math.floor(D / 3)));
    take(e, { r: A, n: a, how: (a > 1 ? 'bo' : 'dec') as How, z: 'raglán' });
    shape(e, T - 1, nn, (n, r) => spread(n, r, true), { z: 'raglán' }, 1);
  } else if (con === 'set') {
    const D = e.n - nx(A);
    a = D <= 3 ? D : clamp(Math.round(D * 0.42), 2, Math.max(2, Math.round(3.5 * P.s(A))));
    take(e, { r: A, n: a, how: (a > 1 ? 'bo' : 'dec') as How, z: 'prieramok' });
    shape(
      e,
      A + 1 + Math.max(2, Math.round((Rsh - A - 2) * 0.5)),
      nx,
      (n, r) =>
        zones(n, r, [
          [0.5, 0.3],
          [0.5, 0.7],
        ]),
      { z: 'prieramok' },
      1,
    );
  } else take(e, { r: A, n: 0, how: 'mark' as const, z: 'prieramok' });
  straight(e, T);
  if (con !== 'raglan') {
    Ssh = e.n - Nn / 2;
    const p = parts(Ssh, m);
    for (let k = 0; k < m - 1; k++)
      take(e, {
        r: Rsh + 2 * k,
        n: p[k],
        how: hold ? 'hold' : p[k] > 1 ? 'bo' : 'dec',
        z: 'plece',
      });
    last = hold && m > 1 ? Ssh : p[m - 1];
  }
  const arm = e.ev.filter((q) => q.z === 'prieramok' && q.how !== 'mark').slice(1);
  return {
    ...t,
    Ssh,
    id,
    P,
    T,
    A,
    X,
    Rsh,
    Nn,
    nn,
    a,
    e,
    last,
    hem: t.hem,
    hh: t.hh,
    len: t.len,
    w: wd,
    aCm: a / P.s(A),
    arm: edgeLen(P, arm, A, Rsh),
    high: P.cm(A, T),
    ahigh: P.cm(A, Rsh),
    end:
      hold && Rsh < T
        ? { how: 'ret' as const, n: last, z: 'plece' }
        : { how: 'bo' as const, n: last, z: 'plece' },
  };
}
/* okraj výstrihu na pravej polovici; from: koľko očiek od stredu už chýba (pri rozopínacom svetri polovica légy) */
export function neckline(
  c: Context,
  t: TrunkSpec,
  kind: string,
  keep: number,
  cf: number,
  kf: number,
  from?: number,
): Neck {
  const { P, T, X, nn } = t,
    { hold } = c,
    Rd = T - X,
    e = edge(P, 0, { r: X, inner: true }),
    goal = (r: number) => nn(r) - keep,
    Nx = 2 * nn(X),
    z = 'výstrih',
    card = from != null;
  if (kind === 'v') {
    if (card) e.n = e.n0 = from!;
    shape(e, X + Math.max(1, Rd - Math.round(1.5 * P.r(T))), goal, spread, { z });
    straight(e, T);
    return { c: 0, e };
  }
  const k = Math.min(Math.max(1, Math.floor((Rd * kf) / 2)), Rd / 2 - (hold ? 1 : 0)),
    mid = k < 1 ? Nx - 2 * keep : clamp(even(Nx * cf), 2, Nx - 2 * keep),
    how = (n: number) => (n > 1 ? (hold ? 'hold' : 'bo') : 'dec');
  const first = k < 1 ? [] : neckSteps((Nx - mid) / 2 - keep, k),
    later = (n: number, r: number) =>
      neckSteps(n, Math.max(1, Math.floor(r / 2))).map((q, i) => ({
        o: 2 * i + (hold ? 2 : 1),
        n: q,
      }));
  if (card) {
    /* stred výstrihu aj krok po kroku ide z jedného kraja, časť odpadá na légu */
    const l = [mid / 2, ...first];
    let cut = from!;
    while (cut > 0 && l.length) {
      const q = Math.min(cut, l[0]);
      l[0] -= q;
      cut -= q;
      if (!l[0]) l.shift();
    }
    e.n = e.n0 = from!;
    shape(
      e,
      X + 2 * (k + 1),
      goal,
      (n, r, leg) => (leg ? later(n, r) : l.map((q, i) => ({ o: 2 * i + (hold ? 0 : 1), n: q }))),
      { z, how },
    );
  } else {
    e.n = e.n0 = mid / 2;
    shape(
      e,
      X + 2 * k,
      goal,
      (n, r, leg) =>
        leg ? later(n, r) : first.map((q, i) => ({ o: 2 * i + (hold ? 2 : 1), n: q })),
      { z, how },
    );
  }
  straight(e, T);
  return { c: mid, e };
}
/* diel s rozdelením pri výstrihu */
export function torso(
  c: Context,
  t: TrunkSpec,
  name: string,
  nk: Neck | null,
  end: SectionEnd,
  x: TorsoOptions = {},
): Piece {
  const { P, T, X, e } = t,
    secs: Section[] = [],
    hs = hemSec(c, 2 * e.n0, t.hh, t.hem, { next: P.z[0].p }),
    main = evenSec(P, { ...e, ev: e.ev.filter((q: ShapeEvent) => q.r < X) }, x.title || 'Trup', X);
  if (hs) secs.push(hs);
  secs.push(main);
  if (X < T) {
    const half: Section = {
      title: 'Pravá polovica',
      rc0: X,
      rc1: T,
      x0: nk!.c / 2,
      x1: sim(main).r,
      car: 'R',
      p0: P.p(X),
      ev: [
        ...swaps(
          P,
          X,
          T,
          (r: number) => jump(nk!.e, r),
          (r: number) => jump(e, r),
        ),
        ...nk!.e.ev.map((q: ShapeEvent) => ({ ...q, side: 'L' as const })),
        ...e.ev.filter((q: ShapeEvent) => q.r >= X).map(toRight),
      ],
      end,
    };
    main.split = { c: nk!.c, hold: c.hold, v: nk!.c === 0 };
    secs.push(half, mirror(half, 'Ľavá polovica'));
  } else main.end = end;
  return { id: t.id, name, qty: 1, secs, w: (2 * e.n0 - 2 * c.se) / P.s(0), h: t.len, ...x.p };
}
export const neckLen = (t: TrunkSpec, nk: Neck | null) =>
  nk ? nk.c / t.P.s(t.X) + 2 * edgeLen(t.P, nk.e.ev, t.X, t.T) : t.Nn / t.P.s(t.T);

/* bok od dolného okraja po podpazušie, ak treba aj cez boky a pás */
export function sides(c: Context, e: Edge, P: Zones, A: number, v: Measures, w: number) {
  const end = Math.max(1, A - P.dn(A, 3)),
    tag = { z: 'bok' };
  if (v.wst != null) {
    const top = P.cm(0, A),
      yw = Math.min(P.H - v.wy, top - 7);
    if (yw > 4) {
      const yh = yw - (v.hd || 0);
      if (v.hpw != null && yh > 3) {
        shape(e, P.R(yh - 1), v.hpw / 2, spread, tag);
        straight(e, P.R(yh + 1));
      }
      shape(e, P.R(yw - 1.5), v.wst / 2, spread, tag);
      straight(e, P.R(yw + 1.5));
    } else
      c.once('pas', {
        t: 'i',
        m: 'Diel sa začína až pri páse alebo nad ním, preto sa pás netvaruje. Predĺžte celkovú dĺžku alebo zmenšite mieru od pleca po pás.',
      });
  }
  shape(e, end, w / 2, spread, tag);
}
