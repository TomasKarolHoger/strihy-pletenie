import type { PatternGauge, Project, MainGauge } from './types';
import { pat } from './stitches';
import { clamp } from './math';

/* ===== Hustota ===== */
export function gauge(st: Project): MainGauge {
  let s: number, r: number;
  const q = st.ga;
  if (q.mode === '1') {
    s = q.s1;
    r = q.r1;
  } else if (q.mode === 'm') {
    s = q.ms / q.mw;
    r = q.mr / q.mh;
  } else {
    s = q.s10 / 10;
    r = q.r10 / 10;
  }
  const ok = isFinite(s) && isFinite(r) && s >= 0.3 && s <= 8 && r >= 0.3 && r <= 12;
  if (!ok) {
    s = clamp(isFinite(s) && s > 0 ? s : 2.8, 0.3, 8);
    r = clamp(isFinite(r) && r > 0 ? r : 4, 0.3, 12);
  }
  return { s, r, ok };
}
/* hustota každého vzoru: hlavný má vzorku v časti Stroj a vzorka, ostatné majú vlastnú alebo zatiaľ odhad */
export function gauges(st: Project, g: MainGauge, main: string) {
  const K = pat(main),
    C: Record<string, PatternGauge> = {};
  return (id: string) => {
    if (C[id]) return C[id];
    if (id === main) return (C[id] = { s: g.s, r: g.r, os: true, or: true });
    const q = (st.pg || {})[id] || {},
      P = pat(id),
      os = q.s10! > 0,
      or = q.r10! > 0;
    return (C[id] = {
      s: os ? clamp(q.s10! / 10, 0.3, 8) : clamp((g.s * P.ks) / K.ks, 0.3, 8),
      r: or ? clamp(q.r10! / 10, 0.3, 12) : clamp((g.r * P.kr) / K.kr, 0.3, 12),
      os,
      or,
    });
  };
}
