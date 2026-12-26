import type { Step } from './types';

/* ===== Pomocné výpočty ===== */
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const even = (x: number) => 2 * Math.round(x / 2);
export const mult = (x: number, k: number) => k * Math.max(1, Math.round(x / k));
export const h5 = (x: number) => Math.round(x * 2) / 2;
export const total = (a: number[]) => a.reduce((p, c) => p + c, 0);
export function lerp(xs: number[], ys: number[], x: number) {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++)
    if (x <= xs[i])
      return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
}
/* rovnomerne rozloží n očiek do daného počtu riadkov: [{o: posun v riadkoch, n: očká}] */
export function spread(n: number, rows: number, slowFirst?: boolean | number): Step[] {
  n = Math.round(n);
  rows = Math.max(1, Math.floor(rows));
  if (n <= 0) return [];
  const E = Math.min(n, rows),
    per = Math.floor(n / E),
    more = n - per * E,
    iv = Math.floor(rows / E),
    out: Step[] = [];
  let o = 0,
    longer = rows - iv * E;
  if (longer <= E * 0.2) longer = 0; /* radšej pravidelný krok a na konci pár rovných riadkov */
  for (let i = 0; i < E; i++) {
    o += iv + ((slowFirst === true ? i < longer : i >= E - longer) ? 1 : 0);
    out.push({ o, n: per + (i < more ? 1 : 0) });
  }
  return out;
}
/* krivka zložená z pásiem [[podiel očiek, podiel riadkov], …] */
export function zones(n: number, rows: number, z: number[][]): Step[] {
  const out: Step[] = [];
  let dn = 0,
    dr = 0,
    pn = 0,
    pr = 0;
  z.forEach(([a, b], i) => {
    pn += a;
    pr += b;
    const last = i === z.length - 1,
      k = (last ? n : Math.round(n * pn)) - dn,
      r = (last ? rows : Math.round(rows * pr)) - dr;
    spread(k, r).forEach((e) => out.push({ o: dr + e.o, n: e.n }));
    dn += k;
    dr += r;
  });
  return out;
}
/* okrúhly výstrih: kroky od najväčšieho po najmenší */
export function neckSteps(n: number, k: number): number[] {
  const c = (i: number) => Math.round(n * (1 - (1 - i / k) ** 2)),
    a = [];
  for (let i = 1; i <= k; i++) a.push(c(i) - c(i - 1));
  return a.filter(Boolean).sort((x, y) => y - x);
}
/* krivka po dvojiciach riadkov: f(0)=0, f(1)=1 je podiel hotovej zmeny; kroky idú od najmenšieho (up) alebo od najväčšieho */
export function pairs(n: number, k: number, f: (u: number) => number, up: boolean) {
  const a: number[] = [];
  let was = 0;
  for (let i = 1; i <= k; i++) {
    const x = Math.max(was, Math.round(n * f(i / k)));
    a.push(x - was);
    was = x;
  }
  a.sort((x, y) => (up ? x - y : y - x));
  return a.map((q, i) => ({ o: 2 * i, n: q })).filter((q) => q.n);
}
/* celé rozostupy čo najbližšie k ideálnym so súčtom S, žiadny menší ako min; [] keď sa to nedá */
export function whole(ideal: number[], S: number, min: number) {
  const k = S / total(ideal),
    q = ideal.map((x) => Math.max(min, x * k)),
    d = q.map(Math.floor),
    by = q
      .map((x, i) => [x - d[i], i])
      .sort((x, y) => y[0] - x[0])
      .map((x) => x[1]);
  let left = S - total(d);
  for (let i = 0; left > 0; i = (i + 1) % d.length) {
    d[by[i]]++;
    left--;
  }
  while (left < 0) {
    let j = -1;
    d.forEach((x, i) => {
      if (x > min && (j < 0 || x - q[i] > d[j] - q[j])) j = i;
    });
    if (j < 0) return [];
    d[j]--;
    left++;
  }
  return d;
}
/* rozostupy zoradené do kopca: k miestu peak rastú, za ním rovnako klesajú */
export function hill(d: number[], peak: number = d.length / 2): number[] {
  const big = [...d].sort((x, y) => y - x),
    out: number[] = [];
  d.map((x, i) => i)
    .sort((i, j) => Math.abs(i + 0.5 - peak) - Math.abs(j + 0.5 - peak) || j - i)
    .forEach((i, k) => {
      out[i] = big[k];
    });
  return out;
}
/* Hlavica vsadeného rukáva ako zvonová krivka: pri podpazuší a pri vrchu sa uberá rýchlo, v strede pomaly.
   Horná polovica je zrkadlom dolnej. max je uzavretie pri podpazuší, ďalšie kroky už nie sú väčšie.
   u0 je podiel očiek, ktorý ubudol pred zmenou vzoru, vtedy sa pokračuje v tej istej krivke. */
export function bell(n: number, rows: number, max: number, u0 = 0): Step[] {
  n = Math.round(n);
  if (n <= 0) return [];
  const from = u0 ? 0 : 2,
    sides = u0 ? 1 : 2,
    N = n / (1 - u0),
    t0 = (1 - Math.cos(Math.PI * u0)) / 2,
    R = (rows - from) / (1 - t0),
    at = (y: number) => (N * Math.acos(1 - 2 * clamp(y / R, 0, 1))) / Math.PI,
    top: number[] = [];
  /* väčšie kroky hneď po podpazuší a rovnaké tesne pod vrchom, po dvojiciach riadkov */
  for (let j = 1, last = Math.max(3, max); 4 * j < R; j++) {
    const k = Math.min(last, Math.round(at(2 * j)) - total(top));
    if (k < 3 || sides * (total(top) + k) >= n) break;
    top.push(k);
    last = k;
  }
  let m: number, S: number;
  for (;;) {
    m = n - sides * total(top);
    S = rows - from - 2 * sides * top.length;
    if (m <= S || S < 4) break;
    top.push(
      clamp(Math.ceil((m - S + 2 * sides) / sides), 2, Math.max(2, Math.floor((m - 1) / sides))),
    );
    top.sort((x, y) => y - x);
  }
  if (m < 0 || m > S)
    return pairs(n, Math.max(1, Math.floor((rows - from) / 2)), (t: number) => t, true).map(
      (q) => ({ o: q.o + from, n: q.n }),
    );
  /* ďalej po jednom očku. Z možných rozložení sa vyberie to, ktoré je najbližšie ku krivke:
     a krát každý riadok, b krát striedavo po 2 a po 1 riadku, stred po 2 a viac riadkoch, hore to isté v opačnom poradí */
  const low = u0 ? 0 : total(top),
    us = Array.from({ length: m }, (_, k) => u0 + ((1 - u0) * (low + k + 1)) / (n + 1)),
    w = us.map((u) => Math.sin(Math.PI * u)),
    ideal = w.map((x) => (x / total(w)) * S);
  let best: { er: number; d: number[] } | null = null;
  if (m && !u0)
    for (let a = 0; 2 * a <= m; a++)
      for (let b = 0; 2 * (a + 2 * b) <= m; b++) {
        if (b === 1 || (b && !a)) continue;
        const e = a + 2 * b,
          k = m - 2 * e,
          rest = S - 2 * (a + 3 * b),
          mid = k && rest >= 2 * k ? hill(whole(ideal.slice(e, m - e), rest, 2)) : [];
        if (k !== mid.length || (!k && rest) || (b && k && mid[0] > 2)) continue;
        const A = [...Array(a).fill(1), ...Array(b).fill([2, 1]).flat()],
          d = [...A, ...mid, ...[...A].reverse()];
        let y = 0,
          z = 0,
          er = 0;
        d.forEach((x, i) => {
          y += ideal[i];
          z += x;
          er += (z - y) ** 2;
        });
        if (!best || er < best.er - 1e-9) best = { er, d };
      }
  const out: Step[] = [],
    d: number[] = best
      ? (best as { d: number[] }).d
      : m
        ? hill(whole(ideal, S, 1), u0 ? us.filter((u) => u < 0.5).length : undefined)
        : [];
  let o = from;
  if (!u0)
    for (const k of top) {
      out.push({ o, n: k });
      o += 2;
    }
  for (const x of d) {
    if (u0) o += x;
    out.push({ o, n: 1 });
    if (!u0) o += x;
  }
  o = rows - 2 * top.length;
  for (const k of [...top].reverse()) {
    out.push({ o, n: k });
    o += 2;
  }
  return out.filter((q) => q.o < rows);
}
export const parts = (n: number, m: number) =>
  Array.from({ length: m }, (_, i) => Math.floor(n / m) + (i < n % m ? 1 : 0));
