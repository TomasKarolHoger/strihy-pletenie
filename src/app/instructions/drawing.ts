/*
 * The schematic drawing of one piece: it hangs from the needle bed, the cast-on is at the bottom.
 * Ported from the original tool; it returns SVG markup.
 */
import { KIND, NOSIZE, SIGN, flat, fmt, och, onAll, pat, patAt, pl, rc3, sim } from '../pattern';
import { pictures } from './loom';
import type { Woven } from './loom';
import type { Piece, Project, Section, ShapeEvent, SimRow, compute } from '../pattern';

export interface Source {
  st: Project;
  res: ReturnType<typeof compute>;
}
export interface PicOptions {
  /** Prefix of the ids inside the drawing. */
  id: string;
  w: number;
  /** Zoom of the whole drawing. */
  z?: number;
  hmax?: number;
  h?: number;
  print?: boolean;
  /** Another colour than the one of the yarn. */
  tint?: string;
  /** Row counter position; the drawing then shows only what is knitted so far. */
  knit?: { i: number; rc: number };
}
type Point = number[];
export interface Patch {
  id: string;
  hem?: boolean;
  y0: number;
  y1: number;
  L: Point[];
  R: Point[];
}
interface Wide {
  cm: number;
  n: number;
  l: number;
  r: number;
  g: number;
  y: number;
  id: string;
}
export interface OutlinePart {
  s: Section;
  i: number;
  y0: number;
  y1: number;
  Y: (rc: number) => number;
  wide: Wide;
  patches: Patch[];
}
export type Outline = ReturnType<typeof outline>;
interface Held {
  a: number;
  b: number;
  y: number;
}
/* a counter state beside the drawing, in three windows like on the machine */
const counterLabel = (rc: string, y: number) =>
  `<rect x="2" y="${f1(y - 11)}" width="48" height="22" rx="5" class="bd"/><path d="M18 ${f1(y - 11)}v22M34 ${f1(y - 11)}v22" class="bl"/>` +
  [...rc]
    .map(
      (d, i) =>
        `<text x="${10 + 16 * i}" y="${f1(y + 5.6)}" class="bt" text-anchor="middle">${d}</text>`,
    )
    .join('');

interface Label {
  y: number;
  t?: string;
  rc?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

const mix = (a: string, b: string, t: number) => {
  const h = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)),
    p = h(a),
    q = h(b);
  return (
    '#' +
    p
      .map((x, i) =>
        Math.round(x + (q[i] - x) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
/* this file is also read where there is no screen */
const screenDots = () => (globalThis as { devicePixelRatio?: number }).devicePixelRatio || 1;
const f1 = (x: number) => x.toFixed(1);
/* obrysy častí v cm: x od stredu lôžka, y od začiatku pletenia. Každé pásmo vzoru má vlastnú mierku podľa svojej hustoty. */
export function outline({ res }: Source, p: Piece) {
  const out: OutlinePart[] = [];
  let up = 0,
    base = 0;
  p.secs.forEach((s, i) => {
    const k = s.k || 1,
      y0 = s.mirror ? base : up,
      patches: Patch[] = [];
    let wide = null as Wide | null,
      Y: (rc: number) => number,
      y1: number;
    const see = (l: number, r: number, g: number, y: number, id: string) => {
      const cm = (r - l) / g;
      if (!wide || cm > wide.cm + 1e-9) wide = { cm, n: r - l, l, r, g, y, id };
    };
    if (s.kind === 'hem') {
      const id = p.band ? 'st' : s.top ? s.prev : s.next,
        g = res.gp(id!).s;
      y1 = y0 + s.cm!;
      Y = (rc) => y0 + (s.cm! * rc) / s.rc1;
      see(s.x0, s.x1, g, y1, id!);
      patches.push({
        id: s.type === 'dbl' ? 'st' : s.type!,
        hem: true,
        y0,
        y1,
        L: [
          [s.x0 / g, y0],
          [s.x0 / g, y1],
        ],
        R: [
          [s.x1 / g, y0],
          [s.x1 / g, y1],
        ],
      });
    } else {
      let id = s.p0 || 'st',
        g = res.gp(id),
        l = s.x0,
        r = s.x1,
        yb = y0,
        zl = '',
        zr = '';
      const at = [{ r: s.rc0, y: y0, g: g.r }];
      Y = (rc) => {
        let q = at[0];
        for (const e of at) if (e.r <= rc) q = e;
        return q.y + (rc - q.r) / k / q.g;
      };
      let L: Point[] = [[l / g.s, y0]],
        R: Point[] = [[r / g.s, y0]],
        yl = y0,
        yr = y0;
      see(l, r, g.s, y0, id);
      const close = (y: number) => {
        L.push([l / g.s, y]);
        R.push([r / g.s, y]);
        patches.push({ id, y0: yb, y1: y, L, R });
      };
      /* hlavica rukáva: okraj je v skutočnosti schodíkový, obrys ide dole po päte schodíkov a hore po ich vrchu, preto je oblúk súmerný */
      const rs = sim(s).rows,
        on = (q: SimRow, no: string) => q.it.find((x) => x.side !== no && x.how !== 'pat'),
        low = (q: SimRow, t?: Partial<ShapeEvent>) => q.rc - (t && t.late ? 1 : 0),
        cap = rs.filter((q) => q.it.some((x) => x.z === 'hlavica' && !x.late)).map((q) => q.rc);
      const edgeY = (q: SimRow, t: Partial<ShapeEvent>, no: string) => {
        const r = low(q, t);
        if (t.z !== 'hlavica' || cap.length < 2) return Y(r);
        const n = rs.find((o) => o.rc > q.rc && (on(o, no) || o.it.some((x) => x.how === 'pat'))),
          to = n ? (n.it.some((x) => x.how === 'pat') ? n.rc : low(n, on(n, no))) : s.rc1;
        return Math.min(Y(r + ((r - cap[0]) / (cap.at(-1)! - cap[0])) * (to - r)), Y(s.rc1));
      };
      for (const q of rs) {
        const y = Y(q.rc),
          e = q.it.find((x) => x.how === 'pat'),
          jumpy = (z: string, was: string) =>
            q.it.some((x) => x.how === 'red' || x.how === 'add') ||
            (z !== was &&
              z !== 'výstrih' &&
              z !== 'bok'); /* nová úprava začína schodíkom, ďalej ide šikmo */
        if (e) {
          close(y);
          id = e.p!;
          g = res.gp(id);
          at.push({ r: q.rc, y, g: g.r });
          l += e.dl!;
          r += e.dr!;
          L = [[l / g.s, y]];
          R = [[r / g.s, y]];
          yb = yl = yr = y;
          zl = zr = '';
          see(l, r, g.s, y, id);
        }
        if (q.l !== l) {
          const t: Partial<ShapeEvent> = on(q, 'R') || {},
            z = t.z || '',
            v = edgeY(q, t, 'R');
          if (jumpy(z, zl) || v - yl > 8) L.push([l / g.s, v]);
          L.push([q.l / g.s, v]);
          l = q.l;
          yl = v;
          zl = z;
        }
        if (q.r !== r) {
          const t: Partial<ShapeEvent> = on(q, 'L') || {},
            z = t.z || '',
            v = edgeY(q, t, 'L');
          if (jumpy(z, zr) || v - yr > 8) R.push([r / g.s, v]);
          R.push([q.r / g.s, v]);
          r = q.r;
          yr = v;
          zr = z;
        }
        see(l, r, g.s, y, id);
      }
      y1 = Y(s.rc1);
      close(y1);
    }
    out.push({ s, i, y0, y1, Y, wide: wide!, patches });
    base = y0;
    up = Math.max(up, y1);
  });
  return { parts: out, h: up };
}
/* výplň: hladká pletenina, rebrá patentu, vynechané ihly */
function yarnFill({ st, res }: Source, id: string, ids: string[], sc: number, print?: boolean) {
  const c = st.col,
    lo = print ? mix(c, '#ffffff', 0.62) : mix(c, '#000000', 0.32),
    hi = print ? mix(c, '#ffffff', 0.84) : mix(c, '#ffffff', 0.07),
    mid = mix(lo, hi, 0.35);
  let defs = '';
  for (const q of ids) {
    const P = pat(q),
      g = res.gp(q),
      sx = (sc / g.s) * (P.kind === 'all' ? 0.55 : 1),
      w = Math.max(1, Math.ceil(6 / sx)) * sx,
      h = Math.max(
        3.5,
        ((w * g.s) / g.r) *
          (P.kind === 'full' ? 1.9 : P.kind === 'half' ? 1.4 : P.kind === 'all' ? 1.8 : 1),
      ),
      cols = P.kind === 'st' ? 1 : P.kind === 'all' ? 2 : P.a + P.b,
      on = P.kind === 'st' ? 1 : P.kind === 'all' ? 1 : P.a;
    const v = (x: number) =>
      [-1, 0, 1]
        .map(
          (k) =>
            `M${f1(x + 0.2 * w)} ${f1((k - 0.25) * h)}l${f1(0.27 * w)} ${f1(0.85 * h)}M${f1(x + 0.8 * w)} ${f1((k - 0.25) * h)}l${f1(-0.27 * w)} ${f1(0.85 * h)}`,
        )
        .join('');
    const off =
      P.kind === 'mock'
        ? `M${f1(on * w)} ${f1(h / 2)}H${f1(cols * w)}`
        : Array.from(
            { length: cols - on },
            (_, i) =>
              `M${f1((on + i + 0.2) * w)} ${f1(h * 0.62)}q${f1(0.3 * w)} ${f1(-0.5 * h)} ${f1(0.6 * w)} 0`,
          ).join('');
    defs += `<pattern id="${id}-${q}" width="${(cols * w).toFixed(3)}" height="${h.toFixed(3)}" patternUnits="userSpaceOnUse"><rect width="${cols * w}" height="${h}" fill="${lo}"/>${cols > on ? `<path d="${off}" stroke="${mid}" stroke-width="${f1(0.13 * w)}" fill="none"/>` : ''}<path d="${Array.from({ length: on }, (_, i) => v(i * w)).join('')}" stroke="${hi}" stroke-width="${f1(0.31 * w)}" stroke-linecap="round" fill="none"/></pattern>`;
  }
  return { defs, line: mix(c, '#000000', print ? 0.2 : 0.55), thread: hi };
}
/* ihly v prídržnej polohe pri danom stave počítadla, x v očkách */
function held({ res }: Source, p: Piece, i: number, rc: number, ol: Outline) {
  const s = p.secs[i],
    a: Held[] = [];
  if (s.kind === 'hem') return a;
  const mi =
      p.secs[i - 1] && p.secs[i - 1].split
        ? i - 1
        : p.secs[i - 2] && p.secs[i - 2].split
          ? i - 2
          : -1,
    y0 = ol.parts[i].y0;
  if (mi >= 0) {
    const m = p.secs[mi],
      q = sim(m),
      c = m.split!.c / 2;
    if (!s.mirror) a.push({ a: q.l, b: m.split!.hold ? c : -c, y: y0 });
    else if (m.split!.hold && c) a.push({ a: -c, b: c, y: y0 });
  }
  if (s.cup && !res.tube) {
    const w = p.secs[i - 1].x0;
    a.push({ a: w, b: s.x0, y: y0 });
  }
  let l = s.x0,
    r = s.x1;
  const LL: Held[] = [],
    RR: Held[] = [],
    Y = ol.parts[i].Y;
  for (const e of flat(s.ev)) {
    if (e.r >= rc) break;
    if (e.how === 'pat') {
      l += e.dl!;
      r += e.dr!;
      continue;
    }
    const n = e.n || 0,
      d = SIGN[e.how];
    if (e.side !== 'R') {
      if (e.how === 'hold') LL.push({ a: l, b: l + n, y: Y(e.late ? e.r - 1 : e.r) });
      else if (e.how === 'ret') LL.pop();
      l -= d * n;
    }
    if (e.side !== 'L') {
      if (e.how === 'hold') RR.push({ a: r - n, b: r, y: Y(e.late ? e.r - 1 : e.r) });
      else if (e.how === 'ret') RR.pop();
      r += d * n;
    }
  }
  return [...a, ...LL, ...RR];
}
/* stav pred úpravou, ktorá patrí k tomuto riadku */
export const before = (s: Section, rc: number) => {
  let l = s.x0,
    r = s.x1;
  if (s.kind !== 'hem')
    for (const q of sim(s).rows) {
      if (q.rc >= rc) break;
      l = q.l;
      r = q.r;
    }
  return { l, r, n: r - l };
};
const needle = (x: number) => (x < 0 ? 'Ľ\u00a0' + -x : 'P\u00a0' + x);
export const edges = (l: number, r: number) =>
  needle(l < 0 ? Math.floor(l) : l + 1) + ' až ' + needle(r > 0 ? Math.ceil(r) : r - 1);

export function pic(source: Source, p: Piece, o: PicOptions) {
  const { res, st } = source,
    M = res.M,
    id = o.id,
    W = Math.max(250, o.w),
    k = o.knit,
    ol = outline(source, p),
    all = ol.parts.flatMap((q) => q.patches.flatMap((t) => [...t.L, ...t.R])),
    svg: string[] = [],
    T = 58;
  const a = Math.min(...all.map((q) => q[0])),
    b = Math.max(...all.map((q) => q[0])),
    wc = b - a,
    long = !k && ol.h > wc * 2.6 && p.secs.every((s) => !s.ev.some((e) => e.how !== 'mark')),
    hs = long ? wc * 2.4 : ol.h;
  const PL = k ? (W < 450 ? 40 : 80) : 66,
    PR = k ? PL : 100,
    sc = k ? Math.min((W - PL - PR) / wc, 24) : Math.min((W - PL - PR) / wc, o.hmax! / hs, 24),
    sy = (sc * hs) / ol.h,
    cx = PL + (W - PL - PR) / 2;
  const X = (x: number) => cx + (x - (a + b) / 2) * sc,
    now = k ? ol.parts[k.i].Y(k.rc) : ol.h,
    Y = (y: number) => T + (now - y) * sy,
    H = k ? o.h! : Math.ceil(T + hs * sc + 38);
  const F = yarnFill(
    source,
    id,
    [...new Set(ol.parts.flatMap((q) => q.patches.map((t) => t.id)))],
    sc,
    o.print,
  );
  const poly = (t: Patch) =>
    `<polygon points="${[...t.L, ...[...t.R].reverse()].map(([x, y]) => f1(X(x)) + ',' + f1(Y(y))).join(' ')}" fill="url(#${id}-${t.id})" stroke="${F.line}" stroke-width="1.2" stroke-linejoin="round"/>`;
  svg.push(
    `<defs>${F.defs}<clipPath id="${id}c"><rect x="0" y="${T}" width="${W}" height="${H}"/></clipPath></defs>`,
  );
  const names: string[] = [];
  if (!k) {
    /* popisy: vľavo stav počítadla, vpravo očká */
    const L: Label[] = [],
      R: Label[] = [],
      hem0 = p.secs[0].kind === 'hem';
    for (const q of ol.parts) {
      const s = q.s,
        n = (x: number, rc: number) => och(s.kind === 'hem' ? x : onAll(s, rc, x)),
        e = s.end!,
        cont = q.i > 0 && !!p.secs[q.i - 1].split;
      if (s.mirror) continue;
      if (s.kind === 'hem') {
        if (q.i === 0) R.push({ y: q.y0, t: och(s.N!) });
        if ((q.y1 - q.y0) * sy > 13)
          L.push({ y: (q.y0 + q.y1) / 2, t: pl(s.rc1, 'riadok', 'riadky', 'riad.') });
        continue;
      }
      L.push({ y: q.y0, rc: rc3(s.rc0) });
      if (!cont && !(hem0 && q.i === 1 && s.x1 - s.x0 === p.secs[0].N))
        R.push({ y: q.y0, t: n(s.x1 - s.x0, s.rc0) });
      const was = new Set<string | undefined>([
        'bok',
        'palec',
        'predný pás',
        'zadný pás',
        ...(cont ? ['výstrih', ...p.secs[q.i - 1].ev.map((v) => v.z)] : []),
      ]);
      let w = s.x1 - s.x0; /* každá úprava sa popíše len pri svojom začiatku */
      if (!s.cup)
        for (const t of sim(s).rows) {
          const sw = t.it.find((v) => v.how === 'pat');
          if (sw) {
            L.push({ y: q.Y(t.rc), rc: rc3(t.rc) });
            if (sw.n1 !== sw.n0 && !s.half && !cont)
              R.push({ y: q.Y(t.rc), t: sw.n0 + ' → ' + sw.n1 });
          }
          const zn = t.it
              .filter((v) => v.how !== 'pat')
              .map((v) => (v.how === 'wy' ? 'odložené' : v.z || 'v' + t.rc)),
            zz = zn.find((v) => !was.has(v));
          if (zz) {
            for (const v of zn) was.add(v);
            L.push({ y: q.Y(t.rc), rc: rc3(t.rc) });
            if (!cont && !s.half && !sw) R.push({ y: q.Y(t.rc), t: n(w, t.rc) });
          }
          w = t.n;
        }
      L.push({ y: q.y1, rc: rc3(s.rc1) });
      if (!e || e.how === 'all') {
        if (p.secs[q.i + 1] && p.secs[q.i + 1].rc0 === s.rc1 && s.split)
          R.push({ y: q.y1, t: n(w, s.rc1) });
        continue;
      }
      const m = (v: number) => onAll(s, s.rc1, v),
        pz = [...s.ev, ...(cont ? p.secs[q.i - 1].ev : [])]
          .filter((v) => v.z === 'plece' && v.side !== 'L')
          .reduce((u, v) => u + v.n, 0),
        sh =
          e.how === 'ret' || e.how === 'retall'
            ? (e.sh ?? e.n)
            : e.z === 'plece'
              ? e.n + pz
              : e.sh != null
                ? e.sh + pz
                : 0;
      R.push({
        y: q.y1,
        t:
          e.how === 'wedge'
            ? 'klin ' + s.rep + '×'
            : sh
              ? 'plece ' + m(sh)
              : ({ gather: 'stiahnuť ', graft: 'zošiť ', wyall: 'odložiť ', cord: 'šnúrka ' }[
                  e.how
                ] || 'uzavrieť ') + (e.how === 'gather' || s.tube ? e.n : m(e.n)),
      });
    }
    const seen = new Set<string>(),
      uniq = (A: Label[]) =>
        A.filter((q) => {
          const key = (A === L ? 'l' : 'r') + (q.rc || q.t) + Math.round(q.y * 3);
          return !seen.has(key) && seen.add(key);
        });
    const place = (labels: Label[]) => {
      const A = uniq(labels)
        .map((q) => ({ ...q, p: Y(q.y), q: Y(q.y) }))
        .sort((u, v) => u.p - v.p);
      let y = T - 14;
      for (const e of A) {
        e.p = Math.max(e.p, y + 24);
        y = e.p;
      }
      y = H - 14;
      for (let i = A.length; i--;) {
        A[i].p = Math.min(A[i].p, y);
        y = A[i].p - 24;
      }
      return A;
    };
    const xa = X(a) - 4,
      xb = X(b) + 4;
    for (const e of place(L))
      svg.push(
        `<path d="M50 ${f1(e.p)}L${f1(Math.min(62, xa))} ${f1(e.q)}H${f1(cx)}" class="ld"/>` +
          (e.rc
            ? counterLabel(e.rc, e.p)
            : `<text x="48" y="${f1(e.p + 5)}" text-anchor="end" class="mt">${e.t}</text>`),
      );
    for (const e of place(R))
      svg.push(
        `<path d="M${f1(cx)} ${f1(e.q)}H${f1(Math.max(W - PR + 6, xb))}L${W - PR + 16} ${f1(e.p)}" class="ld"/><text x="${W - PR + 19}" y="${f1(e.p + 5)}">${e.t}</text>`,
      );
    /* mená vzorov priamo na dieli */
    const pt = ol.parts.flatMap((q) =>
      q.patches.filter((t) => !t.hem).map((t) => ({ ...t, s: q.s })),
    );
    if (pt.some((t) => t.id !== 'st'))
      for (const t of pt) {
        if (t.s.mirror || t.s.title === 'Pravá polovica') continue;
        const n = pat(t.id).n,
          m = (t.y0 + t.y1) / 2,
          at = (A: Point[]) => {
            for (let i = 1; i < A.length; i++)
              if (A[i][1] >= m && A[i][1] > A[i - 1][1])
                return (
                  A[i - 1][0] +
                  ((A[i][0] - A[i - 1][0]) * (m - A[i - 1][1])) / (A[i][1] - A[i - 1][1])
                );
            return A[0][0];
          },
          x1 = at(t.L),
          x2 = at(t.R);
        if ((t.y1 - t.y0) * sy > 24 && (x2 - x1) * sc > n.length * 7 + 4)
          names.push(
            `<text x="${f1(X((x1 + x2) / 2))}" y="${f1(Y(m) + 5)}" text-anchor="middle" class="wt">${n}</text>`,
          );
      }
  }
  const G: string[] = [],
    shown = k ? ol.parts.filter((q) => q.i <= k.i) : ol.parts,
    { woven, order } = o.print
      ? { woven: null, order: null }
      : pictures(ol.parts, {
          yarn: st.yarn,
          color: o.tint ?? st.col,
          gauge: res.gp,
          sc,
          sy,
          /* as fine as the screen, then the browser does not have to change its size */
          res: (o.z ?? 1) * Math.min(3, screenDots()),
        });
  /* the sections of the piece as pictures of the real fabric */
  const fabric = (list: Woven[]) =>
    shown
      .map(({ i }) => {
        const m = list[i];
        return `<image data-part="${i}" href="${m.url}" x="${X(m.x).toFixed(2)}" y="${Y(m.top).toFixed(2)}" width="${(m.w * sc).toFixed(2)}" height="${(m.h * sy).toFixed(2)}" preserveAspectRatio="none"/>`;
      })
      .join('');
  if (woven) G.push(fabric(woven));
  else for (const q of shown) G.push(`<g data-part="${q.i}">${q.patches.map(poly).join('')}</g>`);
  /* lôžko sa kreslí v mierke toho vzoru, ktorý sa práve pletie; na celom nákrese podľa najširšieho miesta */
  const sN = k ? p.secs[k.i] : null,
    wd = ol.parts.reduce((m, q) => (q.wide.cm > m.cm + 0.01 ? q.wide : m), ol.parts[0].wide);
  const gs = k
      ? res.gp(
          (sN!.kind === 'hem'
            ? p.band
              ? 'st'
              : sN!.top
                ? sN!.prev
                : sN!.next
            : patAt(sN!, k.rc - 0.5))!,
        ).s
      : wd.g,
    sx = sc / gs,
    XN = (i: number) => X(i / gs);
  const hold = k ? held(source, p, k.i, k.rc, ol) : [],
    nw = k ? before(sN!, k.rc) : { l: wd.l, r: wd.r },
    step = sx >= 2.2 ? 1 : sx >= 1.1 ? 2 : 4;
  const nd = (l: number, r: number, y1: number | string, y2: number | string) => {
    let d = '';
    for (let i = Math.ceil(l); i < r; i += step) d += `M${f1(XN(i + 0.5))} ${y1}V${y2}`;
    return d;
  };
  /* očká čakajúce na ihlách */
  for (const h of hold) {
    let d = '';
    for (let i = Math.ceil(h.a); i < h.b; i += step) d += `M${f1(XN(i + 0.5))} ${T}V${f1(Y(h.y))}`;
    G.push(
      `<path d="${d}" stroke="${F.thread}" stroke-width="${f1(Math.min(2, sx * 0.5))}" opacity=".75"/>`,
    );
  }
  /* a plain shape waits for its picture */
  const waits =
    order && !woven ? ` waits" style="--yarn:${mix(o.tint ?? st.col, '#000000', 0.24)}` : '';
  svg.push(
    `<g class="fab${waits}"${k ? ` clip-path="url(#${id}c)"` : ''}>${G.join('')}</g>`,
    ...names,
  );
  if (long) {
    const y = T + (hs * sc) / 2,
      w = (b - a) * sc,
      x = X(a) - 8,
      n = 6,
      z = [...Array(n + 1)]
        .map((_, i) => f1(x + (i * (w + 16)) / n) + ' ' + f1(y + (i % 2 ? 8 : -8)))
        .join('L');
    svg.push(`<path d="M${z}" class="cut"/>`);
  }
  /* lôžko a ihly */
  const hb = M.needles / 2,
    /* while knitting the bed runs off the edges, on the whole drawing it ends inside them */
    l0 = Math.max(XN(-hb), k ? -9 : 1),
    r0 = Math.min(XN(hb), k ? W + 9 : W - 1),
    un = (x: number) => ((x - cx) / sc + (a + b) / 2) * gs,
    vis = [Math.max(-hb, Math.floor(un(l0))), Math.min(hb, Math.ceil(un(r0)))],
    nx = f1(Math.min(2.2, Math.max(1, sx * 0.42)));
  svg.push(
    `<rect x="${f1(l0)}" y="22" width="${f1(r0 - l0)}" height="26" rx="4" class="b1"/><path d="M${f1(l0)} 27.5H${f1(r0)}M${f1(l0)} 43H${f1(r0)}" class="b2"/>`,
  );
  svg.push(
    `<path d="${nd(vis[0], nw.l, 33, 41) + nd(nw.r, vis[1], 33, 41)}" class="na" stroke-width="${nx}"/><path d="${nd(nw.l, nw.r, 31, T + 3)}" class="nb" stroke-width="${nx}"/>`,
  );
  for (const h of hold)
    svg.push(`<path d="${nd(h.a, h.b, 31, T + 15)}" class="nd" stroke-width="${nx}"/>`);
  if (k) {
    const hit = sN!.kind === 'hem' ? [] : flat(sN!.ev).filter((e) => e.r === k.rc);
    for (const e of hit) {
      if (['red', 'add', 'pat', 'mark'].includes(e.how)) continue;
      const out = SIGN[e.how] > 0,
        A: Point[] = [];
      if (e.side !== 'R') A.push(out ? [nw.l - e.n, nw.l] : [nw.l, nw.l + e.n]);
      if (e.side !== 'L') A.push(out ? [nw.r, nw.r + e.n] : [nw.r - e.n, nw.r]);
      for (const [u, v] of A)
        svg.push(
          `<path d="${nd(u, v, 31, T + 12)}" class="nx" stroke-width="${Math.max(3, +nx + 1)}"/>`,
        );
    }
  }
  const xl = XN(nw.l),
    xr = XN(nw.r),
    /* a few needles have their numbers beside them, not above */
    few = xr - xl < 34,
    tl = few ? xl - 20 : xl,
    tr = few ? xr + 20 : xr,
    tick = [10, 20, 50].find((t) => t * sx > 30) || 100;
  for (let t = Math.ceil(vis[0] / tick) * tick; t <= vis[1]; t += tick) {
    const x = XN(t);
    if (x < 12 || x > W - 12 || Math.abs(x - tl) < 24 || Math.abs(x - tr) < 24) continue;
    svg.push(`<text x="${f1(x)}" y="15" text-anchor="middle" class="mt">${Math.abs(t)}</text>`);
  }
  if (Number.isInteger(nw.l) && nw.r - nw.l > 0) {
    svg.push(
      `<text x="${f1(few ? xl - 6 : xl + sx / 2)}" y="15" text-anchor="${few ? 'end' : 'middle'}" class="ew">${Math.abs(nw.l < 0 ? nw.l : nw.l + 1)}</text><text x="${f1(few ? xr + 6 : xr - sx / 2)}" y="15" text-anchor="${few ? 'start' : 'middle'}" class="ew">${Math.abs(nw.r > 0 ? nw.r : nw.r - 1)}</text>`,
    );
  }
  if (!k) {
    const s0 = ol.parts[0].wide,
      b0 = ol.parts[0].patches[0],
      u = X(b0.L[0][0]),
      v = X(b0.R[0][0]),
      y = Y(0) + 13,
      se =
        p.max! > 4 && res.opt.seam && !res.tube && !p.band && !NOSIZE.includes(KIND[st.g]) ? 2 : 0,
      cm = (q: { n: number; g: number }) => fmt((q.n - se) / q.g) + ' cm',
      low = { n: (b0.R[0][0] - b0.L[0][0]) * s0.g, g: s0.g };
    svg.push(
      `<path d="M${f1(u)} ${f1(y - 5)}v10M${f1(v)} ${f1(y - 5)}v10M${f1(u)} ${f1(y)}H${f1(v)}" class="dm"/><text x="${f1((u + v) / 2)}" y="${f1(y + 17)}" text-anchor="middle">${p.band ? fmt(p.len!) + ' cm okraja' : cm(low)}</text>`,
    );
    if (wd.n > low.n * 1.04 || wd.cm > (low.n / low.g) * 1.04) {
      const yy = Y(wd.y),
        x1 = X(wd.l / wd.g),
        x2 = X(wd.r / wd.g);
      if (x2 - x1 > 54)
        svg.push(
          `<path d="M${f1(x1 + 3)} ${f1(yy + 1)}H${f1(x2 - 3)}" class="wl"/><text x="${f1((x1 + x2) / 2)}" y="${f1(yy + 18)}" text-anchor="middle" class="wt">${cm(wd)}</text>`,
        );
    }
  }
  return { W, H, body: svg.join(''), X: XN, T, nw, ol, woven, order, fabric, px: X, py: Y };
}
export type Drawing = ReturnType<typeof pic>;

export const svgOf = (source: Source, p: Piece, o: PicOptions, q = pic(source, p, o)) => {
  const z = o.z || 1;
  return `<svg class="pic" viewBox="0 0 ${q.W} ${q.H}" width="${Math.round(q.W * z)}" height="${Math.round(q.H * z)}" role="img" aria-label="Nákres: ${esc(p.name)}, šírka ${fmt(p.w)} cm, výška ${fmt(p.h)} cm">${q.body}</svg>`;
};

/** The bare shape of a piece with its size in centimetres. */
export function shape(source: Source, p: Piece) {
  const shapes = outline(source, p).parts.flatMap((part) =>
    part.patches.map((patch) => [...patch.L, ...[...patch.R].reverse()]),
  );
  const points = shapes.flat();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [x0, x1, y1] = [Math.min(...xs), Math.max(...xs), Math.max(...ys)];
  const w = x1 - x0;
  const h = y1 - Math.min(...ys);
  const polygons = shapes
    .map(
      (corners) =>
        `<polygon points="${corners.map(([x, y]) => `${f1(x - x0)},${f1(y1 - y)}`).join(' ')}"/>`,
    )
    .join('');
  return { w, h, svg: `<svg viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true">${polygons}</svg>` };
}
