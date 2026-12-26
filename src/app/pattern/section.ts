import type { Side, How, SimRow, ShapeEvent, Section } from './types';

/* ===== Časť dielu a jej simulácia =====
   Úprava {r,side,n,how,z}: keď počítadlo ukáže r, urobí sa úprava a pletie sa ďalej.
   side: L, R, B (oba kraje naraz), RL (vpravo pri r, vľavo pri r+1), LR (naopak).
   how 'pat' je zmena vzoru: dl, dr hovoria, o koľko ihiel sa posunie ľavý a pravý kraj. */
export const SIGN: Record<How, number> = {
  dec: -1,
  bo: -1,
  hold: -1,
  wy: -1,
  red: -1,
  inc: 1,
  co: 1,
  ret: 1,
  add: 1,
  mark: 0,
  note: 0,
  pat: 0,
};
export function flat(ev: ShapeEvent[]): ShapeEvent[] {
  const a: ShapeEvent[] = [];
  for (const e of ev) {
    if (e.side === 'RL')
      a.push(
        { ...e, side: 'R' },
        { ...e, side: 'L', r: e.r + 1, late: true },
      ); /* late: druhá strana tej istej úpravy, na nákrese je v rovnakej výške */
    else if (e.side === 'LR')
      a.push({ ...e, side: 'L' }, { ...e, side: 'R', r: e.r + 1, late: true });
    else a.push(e);
  }
  return a
    .map((e, i): [ShapeEvent, number] => [e, i])
    .sort((x, y) => x[0].r - y[0].r || x[1] - y[1])
    .map((x) => x[0]);
}
export function sim(s: Section) {
  let l = s.x0,
    r = s.x1;
  const by = new Map<number, ShapeEvent[]>(),
    rows: SimRow[] = [];
  for (const e of flat(s.ev)) {
    if (!by.has(e.r)) by.set(e.r, []);
    by.get(e.r)!.push(e);
  }
  for (const [rc, it] of by) {
    const l0 = l,
      r0 = r;
    for (const e of it) {
      if (e.how === 'pat') {
        e.n0 = r - l;
        l += e.dl!;
        r += e.dr!;
        e.n1 = r - l;
        continue;
      }
      if (e.how === 'red') {
        l += Math.floor(e.n / 2);
        r -= Math.ceil(e.n / 2);
        continue;
      } /* ubúdanie po celej šírke */
      if (e.how === 'add') {
        l -= Math.floor(e.n / 2);
        r += Math.ceil(e.n / 2);
        continue;
      } /* pridávanie po celej šírke */
      const d = SIGN[e.how] * (e.n || 0);
      if (e.side !== 'L') r += d;
      if (e.side !== 'R') l -= d;
    }
    rows.push({ rc, it, l, r, l0, r0, n: r - l });
  }
  return { rows, l, r, n: r - l };
}
export const widthAt = (s: Section, rc: number) => {
  let n = s.x1 - s.x0,
    l = s.x0,
    r = s.x1;
  for (const q of sim(s).rows)
    if (q.rc <= rc) {
      n = q.n;
      l = q.l;
      r = q.r;
    }
  return { n, l, r };
};
/* vzor, ktorý sa pletie od daného stavu počítadla */
export const patAt = (s: Section, rc: number) => {
  let p = s.p0 || 'st';
  for (const e of s.ev) if (e.how === 'pat' && e.r <= rc) p = e.p!;
  return p;
};
export const flip: Record<Side, Side> = { L: 'R', R: 'L', B: 'B', RL: 'LR', LR: 'RL' };
export const mirror = (s: Section, title: string): Section => ({
  ...s,
  title,
  x0: -s.x1 || 0,
  x1: -s.x0 || 0,
  car: s.car === 'L' ? 'R' : 'L',
  mirror: true,
  ev: s.ev.map((e: ShapeEvent) =>
    e.how === 'pat' ? { ...e, dl: -e.dr! || 0, dr: -e.dl! || 0 } : { ...e, side: flip[e.side!] },
  ),
});
