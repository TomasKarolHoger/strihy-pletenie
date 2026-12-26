import type { Section, ShapeEvent, Context } from '../types';
import { even, spread } from '../math';
import { lay } from '../zones';
import { edge, evenSec, halfOf, jump, shape, straight, swaps, sync } from '../edge';

/* ===== Šál, šatka ===== */
export function makeScarf(c: Context) {
  const { st, g, v, tube } = c,
    dbl = st.opt.layer === '2',
    P = lay(c, 'telo', v.l, 0),
    wd = (r: number) => {
      const n = even(v.w * P.s(r));
      return dbl && !tube ? 2 * n + 2 : n;
    },
    W = wd(0),
    k = dbl && tube ? 2 : 1,
    rows = even(P.R(v.l)),
    e = edge(P, W / 2, { at: (r: number) => wd(r) / 2 });
  straight(e, rows);
  if (!dbl && c.zo('telo').every((q) => q.p === 'st'))
    c.warn.push({
      t: 'i',
      m: 'Jednovrstvová hladká pletenina sa na krajoch roluje. Ak má šál zostať plochý, zvoľte patent v časti Vzory a patenty alebo dvojitý šál.',
    });
  c.fin = [
    dbl
      ? tube
        ? 'Oba konce zošite alebo ozdobte strapcami.'
        : 'Zošite dlhý šev, obráťte na líc a zošite konce.'
      : 'Okraje navlhčite a vypnite.',
    ...(/Nákrčník/.test(st.size) ? ['Pri nákrčníku zošite začiatok s koncom.'] : []),
  ];
  return [
    {
      id: 'sal',
      name: 'Šál',
      qty: 1,
      secs: [
        {
          ...evenSec(P, e, 'Šál', rows * k),
          k,
          tube: k === 2,
          cast: true,
          end: { how: 'bo' as const, n: k === 2 ? 2 * W : 2 * e.n, all: true },
        },
      ],
      w: v.w,
      h: v.l,
    },
  ];
}
export function makeShawl(c: Context) {
  const { st, v } = c;
  if (c.zo('telo').every((q) => q.p === 'st'))
    c.warn.push({
      t: 'i',
      m: 'Hladká pletenina sa na krajoch roluje. Okraj obháčkujte, alebo zvoľte patent v časti Vzory a patenty.',
    });
  if (st.opt.shw === 's') {
    const P = lay(c, 'telo', v.l, 0),
      rows = even(P.R(v.l)),
      e = edge(P, halfOf(P, v.w, 0), { at: (r: number) => halfOf(P, v.w, r) });
    straight(e, rows);
    c.fin = [
      'Šatku navlhčite, vypnite do štvorca a nechajte uschnúť.',
      'Okraje obháčkujte alebo ozdobte strapcami.',
    ];
    return [
      {
        id: 'satka',
        name: 'Šatka',
        qty: 1,
        secs: [
          { ...evenSec(P, e, 'Šatka', rows), end: { how: 'bo' as const, n: 2 * e.n, all: true } },
        ],
        w: v.w,
        h: v.l,
      },
    ];
  }
  /* trojuholník od cípa k cípu: dlhá strana je vpravo rovná, vľavo sa pridáva a od polovice uberá */
  const P = lay(c, 'telo', v.l, 0),
    T = 2 * Math.round(even(P.R(v.l)) / 2),
    M = even(P.R(v.l / 2)),
    e = edge(P, 2, { at: null });
  P.dodge(null, M);
  shape(e, M, (r: number) => Math.max(3, Math.round(v.w * P.s(r))), spread, { z: 'cíp' });
  sync(e);
  const wide = e.n;
  shape(e, T - 1, () => 2, spread, { z: 'druhý cíp' });
  straight(e, T);
  const x1 = Math.ceil(wide / 2),
    s: Section = {
      title: 'Šatka',
      rc0: 0,
      rc1: T,
      x0: x1 - 2,
      x1,
      car: 'R',
      p0: P.z[0].p,
      ev: [
        ...swaps(
          P,
          0,
          T,
          (r: number) => -jump(e, r) || 0,
          () => 0,
        ),
        ...e.ev.map((q): ShapeEvent => ({ ...q, side: 'L' })),
      ],
      end: { how: 'bo' as const, n: e.n, all: true },
    };
  c.fin = [
    'Šatku navlhčite, vypnite do trojuholníka a nechajte uschnúť.',
    'Dlhú stranu obháčkujte, na dve kratšie strany môžete navliecť strapce.',
  ];
  return [
    {
      id: 'satka',
      name: 'Šatka',
      qty: 1,
      secs: [s],
      w: v.w,
      h: v.l,
      note: 'Pletie sa od jedného cípa k druhému. Vpravo je dlhá rovná strana.',
    },
  ];
}
