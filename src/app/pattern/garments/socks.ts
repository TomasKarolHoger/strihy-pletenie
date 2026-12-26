import type { ShapeEvent, Section, Context } from '../types';
import { isRib } from '../stitches';
import { even, mult } from '../math';
import { hemSec } from '../edge';

/* ===== Ponožky ===== */
export function makeSock(c: Context) {
  const { g, v, tube } = c,
    type = c.hem('telo'),
    se = tube ? 0 : 1,
    k = tube ? 2 : 1,
    N = mult((v.footC + v.ease) * g.s, 4),
    H = N / 2 + se,
    W = tube ? N / 2 : N + 2 * se,
    hh = type === 'roll' ? 0 : v.hh,
    p0 = c.main;
  const s = Math.max(1, Math.round(N / 6)),
    L = Math.max(4, even((v.leg - hh) * g.r)),
    F = Math.max(4, even(v.foot * 0.96 * g.r) - 4 * s),
    x0 = tube ? -H / 2 : 0,
    x1 = x0 + H,
    hs = hemSec(c, W, hh, type, { tube, next: p0 });
  const cup = (t: string): Section => ({
    title: t,
    rc0: 0,
    rc1: 4 * s,
    x0,
    x1,
    car: 'R',
    cup: true,
    p0,
    ev: [
      ...Array.from({ length: s }, (_, i): ShapeEvent => ({
        r: 2 * i,
        n: 1,
        how: 'hold' as const,
        side: 'LR',
        z: 'päta',
      })),
      ...Array.from({ length: s }, (_, i): ShapeEvent => ({
        r: 2 * s + 2 * i,
        n: 1,
        how: 'ret' as const,
        side: 'LR',
        z: 'päta',
      })),
    ],
  });
  const toe = cup('Špička');
  toe.end = { how: 'graft' as const, n: H };
  if (even(v.foot * 0.96 * g.r) - 4 * s < 4)
    c.warn.push({
      t: 'w',
      m: 'Na chodidlo medzi pätou a špičkou nezostalo miesto. Skontrolujte hustotu alebo dĺžku chodidla.',
    });
  c.fin = [
    'Očká špičky zošite s očkami priehlavku neviditeľným stehom.',
    tube
      ? isRib(type)
        ? 'Zošite krátky šev na patente.'
        : 'Konce priadze zapošite.'
      : 'Zošite bočný šev od špičky po horný okraj.',
    'Druhú ponožku pleťte zrkadlovo: pätu robte na ľavej polovici ihiel.',
  ].filter((x, i) => i < 2 || !tube);
  return [
    {
      id: 'ponozka',
      name: 'Ponožka',
      qty: 2,
      secs: [
        ...(hs ? [hs] : []),
        {
          title: 'Lýtko',
          rc0: 0,
          rc1: L * k,
          k,
          tube,
          x0: -W / 2,
          x1: W / 2,
          car: 'R',
          p0,
          ev: [],
        },
        cup('Päta'),
        {
          title: 'Chodidlo',
          rc0: 0,
          rc1: F * k,
          k,
          tube,
          x0: -W / 2,
          x1: W / 2,
          car: 'R',
          p0,
          ev: [],
        },
        toe,
      ],
      w: N / g.s / (tube ? 2 : 1),
      h: v.leg + v.foot,
    },
  ];
}
