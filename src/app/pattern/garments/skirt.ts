import type { Context } from '../types';
import { even, spread } from '../math';
import { lay } from '../zones';
import { edge, evenSec, halfOf, hemSec, shape, straight } from '../edge';
import { fmt } from '../format';

/* ===== Sukňa ===== */
export function makeSkirt(c: Context) {
  const { st, v, se } = c,
    p = +st.opt.panels || 2,
    type = c.hem('panel'),
    hh = type === 'roll' ? 0 : v.hh,
    P = lay(c, 'panel', v.len - hh, hh, { top: Math.min(3, v.hd) });
  const R1 = Math.max(4, even(P.R(v.len - hh - v.hd))),
    R2 = Math.max(4, even(P.span(v.len - hh - v.hd, v.hd))),
    e = edge(P, halfOf(P, v.hemw / p, 0) + se, { se }),
    tag = { z: 'bok' };
  shape(e, R1 - 2, v.hp / p, spread, tag);
  straight(e, R1);
  shape(e, R1 + R2 - 2, v.wt / p, spread, tag);
  straight(e, R1 + R2);
  const hs = hemSec(c, 2 * e.n0, hh, type, { next: P.z[0].p }),
    wb = hemSec(c, 2 * e.n, v.wb, 'dbl', {
      title: 'Tunel na gumu',
      cast: false,
      top: true,
      prev: P.p(R1 + R2),
    });
  c.fin = [
    'Diely navlhčite, vypnite a nechajte uschnúť.',
    'Zošite bočné švy, v tuneli nechajte otvor.',
    'Prevlečte gumu dlhú asi ' + fmt(v.W * 0.9, 0) + ' cm a otvor zašite.',
  ];
  return [
    {
      id: 'panel',
      name: p === 2 ? 'Predný a zadný diel' : 'Diel sukne',
      qty: p,
      secs: [...(hs ? [hs] : []), evenSec(P, e, 'Sukňa', R1 + R2), wb!],
      w: (2 * e.n0 - 2 * se) / P.s(0),
      h: v.len + v.wb,
    },
  ];
}
