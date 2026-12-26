import type { Neck, Section, Project, ShapeEvent, Zones, Edge, Piece, Context } from '../types';
import { clamp, even } from '../math';
import { edge, edgeLen, hemSec, jump, straight, toRight } from '../edge';
import { neckLen, neckline, sides, torso, trunk } from './torso';
import { hoodPiece, sleeve } from './sleeve';
import { fmt, pl } from '../format';

/* ===== Sveter, rozopínací sveter, vesta, šaty ===== */
export function makeTop(c: Context) {
  const { st, v, warn, hold, se } = c,
    o = st.opt,
    G = st.g,
    none = G === 'vesta' || o.con === 'none',
    card = G === 'kardigan',
    con = none ? 'set' : o.con,
    kind = o.neck === 'v' ? 'v' : 'r',
    hood = o.neck === 'h',
    out: Piece[] = [];
  const w = v.B + v.ease,
    gs = c.gp('st').s,
    base = {
      w,
      hemw: v.hemw,
      len: v.len,
      con,
      sh: con === 'raglan' ? 0 : v.sh,
      ad: v.ad,
      nw: v.nw,
      bx: v.bx ?? w / 2,
      lower: (e: Edge, P: Zones, A: number) => sides(c, e, P, A, v, w),
    };
  const hz = c.hem('zad'),
    hp = c.hem('pred');
  /* zadný diel */
  const Z = trunk(c, 'zad', {
    ...base,
    hem: hz,
    hh: hz === 'roll' ? 0 : v.hh,
    deep: (P: Zones, T: number, A: number) => {
      const q = con === 'raglan' ? 0 : Math.min(even(P.dn(T, v.nb)), even((T - A) / 2));
      return q >= 2 ? T - q : T;
    },
  });
  let zn: Neck | null = null;
  if (Z.X < Z.T) {
    zn = neckline(c, Z, 'r', 0, 0.7, 1 - 1 / (Z.T - Z.X));
    out.push(torso(c, Z, 'Zadný diel', zn, Z.end));
  } else
    out.push(
      torso(
        c,
        Z,
        'Zadný diel',
        null,
        con === 'raglan'
          ? { how: 'bo' as const, n: Z.Nn, z: 'výstrih' }
          : {
              how: hold && Z.Rsh < Z.T ? 'retall' : 'bo',
              n: Z.Nn + 2 * Z.last,
              z: 'plecia a výstrih',
              sh: Z.last,
              nn: Z.Nn,
            },
      ),
    );
  /* predný diel */
  const F = trunk(c, 'pred', {
      ...base,
      hem: hp,
      hh: hp === 'roll' ? 0 : v.hh,
      deep: (P: Zones, T: number) => T - clamp(even(P.dn(T, v.nd)), 4, T - 2),
    }),
    keep = con === 'raglan' ? Math.min(2, F.Nn / 2 - 2) : 0,
    endF = con === 'raglan' ? { how: 'bo' as const, n: keep, z: 'raglán' } : F.end;
  let fn: Neck, full: Neck;
  if (!card) {
    full = fn = neckline(c, F, kind, keep, 0.4, 0.7);
    out.push(torso(c, F, 'Predný diel', fn, endF));
  } else {
    const { P, T, X, e } = F,
      half = Math.min(v.bw / 2, ((e.n0 - se) / P.s(0)) * 0.5, F.w * 0.25),
      bh = (r: number) => Math.round(half * P.s(r)),
      i = edge(P, bh(0), { inner: true, at: bh }),
      n1 = e.n0 - bh(0),
      x0 = -Math.floor(n1 / 2),
      secs: Section[] = [],
      hs = hemSec(c, n1, F.hh, hp, { x0, next: P.z[0].p });
    if (half < v.bw / 2)
      c.once('bw', {
        t: 'e',
        m: 'Léga je na túto šírku predného dielu priveľmi široká. Zmenšite šírku légy alebo pridajte voľnosť.',
      });
    straight(i, X);
    fn = neckline(c, F, kind, keep, 0.4, 0.7, bh(X));
    full = neckline(c, F, kind, keep, 0.4, 0.7);
    /* pri zmene vzoru sa polovica napichne nanovo, zostane na strede lôžka */
    const pats = P.z.flatMap((q, k): ShapeEvent[] => {
      if (!k) return [];
      const r = q.r0,
        d = jump(e, r) - jump(r < X ? i : fn.e, r),
        l = Math.floor(d / 2);
      return [
        {
          r,
          how: 'pat' as const,
          side: 'B',
          z: 'vzor',
          n: 0,
          p: q.p,
          q: P.z[k - 1].p,
          dl: -l || 0,
          dr: d - l,
        },
      ];
    });
    if (hs) secs.push(hs);
    secs.push({
      title: 'Pravá predná polovica',
      rc0: 0,
      rc1: T,
      x0,
      x1: x0 + n1,
      car: 'R',
      p0: P.z[0].p,
      ev: [
        ...pats,
        ...e.ev.filter((q) => q.z === 'bok').map((q) => ({ ...q, side: 'R' as const })),
        ...fn.e.ev.map((q) => ({ ...q, side: 'L' as const })),
        ...e.ev.filter((q) => q.z !== 'bok').map(toRight),
      ],
      end: endF,
      half: true,
    });
    out.push({
      id: 'pred',
      name: 'Predné diely',
      qty: 2,
      pair: 'polovicu',
      secs,
      w: (n1 - se) / P.s(0),
      h: v.len,
    });
  }
  const frontLen =
      neckLen(F, full) -
      (card ? (2 * Math.round(Math.min(v.bw / 2, F.w * 0.25) * F.P.s(F.X))) / F.P.s(F.X) : 0),
    backLen = neckLen(Z, zn);
  /* rukáv */
  let NtCm = 0;
  if (!none) {
    const s = sleeve(c, con, F, Z);
    out.push(s.piece);
    NtCm = s.NtCm;
  }
  if (hood) out.push(hoodPiece(c));
  /* lemy, ktoré sa dopletajú */
  const strip = (id: string, name: string, len: number, h: number, qty: number, note: string) =>
    band(c, out, id, PID[id], name, len, h, qty, note);
  const ring = frontLen + backLen + 2 * NtCm,
    vband = card && kind === 'v' && !hood,
    neckType = c.band('krk');
  if (hood)
    strip(
      'lem-k',
      'Lem kapucne',
      2 * v.kh,
      v.nbh,
      1,
      'Očká napichnite po prednom okraji kapucne od jedného kraja výstrihu cez vrch hlavy po druhý.',
    );
  else if (!vband)
    strip(
      'lem-v',
      o.neck === 't' ? 'Rolák' : 'Lem výstrihu',
      ring,
      v.nbh,
      1,
      card
        ? 'Očká napichnite po okraji výstrihu medzi oboma prednými krajmi.'
        : (con === 'raglan'
            ? 'Zošite tri zo štyroch raglánových švov, očká napichnite po celom okraji výstrihu a posledný šev zošite nakoniec.'
            : 'Zošite jedno plece, očká napichnite po celom okraji výstrihu a druhé plece zošite nakoniec.') +
            (kind === 'v'
              ? ' V strede V okraje lemu prekrížte a prišite, alebo uberajte po 1 očku z oboch strán stredu každý 2. riadok.'
              : ''),
    );
  if (card) {
    const up = F.hh + F.P.cm(0, F.X),
      L = vband
        ? up + edgeLen(F.P, fn.e.ev, F.X, F.T) + backLen / 2
        : up + (hood || neckType === 'roll' ? 0 : v.nbh);
    const step = kid(st) ? 6 : 8,
      nb = Math.max(3, Math.round((up - 3) / step) + 1),
      gap = (up - 3) / (nb - 1);
    strip(
      'lega',
      'Léga',
      L,
      v.bw,
      2,
      (vband
        ? 'Každá léga ide od dolného okraja po stred zadného výstrihu, tam obe časti zošite. '
        : '') +
        'Gombíky: ' +
        nb +
        ', prvý 1,5 cm od dolného okraja, potom každých ' +
        fmt(gap) +
        ' cm (' +
        pl(Math.round(gap * gs * 0.9), 'očko', 'očká', 'očiek') +
        ' od seba). Dierky robte v polovici šírky légy.',
    );
  }
  if (none)
    strip(
      'lem-p',
      'Lem prieramku',
      Z.aCm + F.aCm + Z.arm + F.arm,
      v.ah,
      2,
      'Očká napichnite po okraji prieramku pred zošitím bočných švov.',
    );
  c.info.ring = ring;
  const need = c.body.head;
  if (!card && need && ring * 1.35 < need)
    warn.push({
      t: 'w',
      m:
        'Výstrih má po okraji ' +
        fmt(ring) +
        ' cm a cez hlavu (asi ' +
        fmt(need) +
        ' cm) môže prechádzať ťažko. Nechajte jedno plece na gombíky alebo výstrih zväčšite.',
    });
  const same =
    new Set(['pred', 'zad', 'rukav'].flatMap((id) => c.zo(id).map((q) => c.gp(q.p).r))).size === 1;
  c.fin = [
    'Diely navlhčite, vypnite na rozmery z nákresu a nechajte uschnúť.',
    con === 'raglan'
      ? 'Zošite ' +
        (card || hood ? 'všetky štyri raglánové švy' : 'tri raglánové švy') +
        '. ' +
        (same
          ? 'Rukávy aj trup majú v ragláne rovnaký počet riadkov.'
          : 'Švy sú rovnako dlhé v centimetroch, počet riadkov sa podľa vzoru líši, preto ich pri zošívaní rovnomerne rozložte.')
      : card || hood || neckType === 'roll'
        ? 'Zošite obe plecia.'
        : 'Zošite jedno plece.',
    hood
      ? 'Kapucňu hore a na zátylku zošite. Spodný okraj (' +
        fmt(2 * v.kw) +
        ' cm) prišite k výstrihu (' +
        fmt(ring) +
        ' cm) od stredu predného dielu okolo krku späť do stredu, rozdiel rovnomerne rozložte.'
      : '',
    hood
      ? 'Dopleťte lem kapucne' + (card ? ' a légy.' : '.')
      : vband
        ? 'Dopleťte légy, ktoré prechádzajú aj okolo krku.'
        : neckType === 'roll'
          ? card
            ? 'Dopleťte légy. Okraj výstrihu necháte bez lemu.'
            : 'Okraj výstrihu necháte bez lemu, prípadne ho obháčkujte.'
          : 'Dopleťte ' +
            (o.neck === 't' ? 'rolák' : 'lem výstrihu') +
            (card
              ? ' a légy.'
              : con === 'raglan'
                ? ' a zošite posledný raglánový šev.'
                : ' a zošite druhé plece.'),
    none
      ? 'Dopleťte lemy prieramkov.'
      : con === 'set'
        ? 'Všite rukávy: stred hlavice patrí na plecný šev, uzavreté očká podpazušia k sebe.'
        : con === 'drop'
          ? 'Prišite rukávy k rovnému okraju medzi značkami, stred rukáva patrí na plecný šev.'
          : '',
    none ? 'Zošite bočné švy.' : 'Zošite bočné a rukávové švy naraz.',
  ].filter(Boolean);
  return out;
}
export const PID: Record<string, string> = {
  'lem-v': 'krk',
  'lem-k': 'krk',
  'lem-p': 'pri',
  lega: 'lega',
  'lem-n': 'nohy',
};
export const kid = (st: Project) => (st.grp === 'v' ? st.vb : st.grp) === 'k';
/* pásik lemu, ktorý sa napichuje po okraji */
export function band(
  c: Context,
  out: Piece[],
  id: string,
  part: string,
  name: string,
  len: number,
  h: number,
  qty: number,
  note: string,
  k = 0.9,
) {
  const type = c.band(part);
  if (type === 'roll') return;
  let n = Math.max(4, even(len * c.gp('st').s * k) + 2 * c.se),
    q = 1;
  while (n / q > c.M.needles) q++;
  if (q > 1) n = even(n / q) + 2 * c.se;
  out.push({
    id,
    name,
    qty: qty * q,
    band: true,
    len,
    secs: [hemSec(c, n, h, type, { title: name, top: true })!],
    w: len,
    h,
    note:
      (q > 1 ? 'Na jeden raz sa nezmestí na lôžko, preto ho upleťte v ' + q + ' častiach. ' : '') +
      note,
  });
}
