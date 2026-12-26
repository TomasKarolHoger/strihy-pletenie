import type { Zones, ZoneSetting, Band, Context } from './types';
import { pat } from './stitches';
import { even } from './math';
import { PARTS } from './catalog';
import { cap1, fmt } from './format';

/* ===== Pásma vzorov na jednom diele =====
   H je výška hlavnej časti v cm (bez lemu), výšky zmien sa zadávajú od dolného okraja aj s lemom.
   Riadky sa v každom pásme počítajú z hustoty jeho vzoru, preto sa prepočet cm na riadky robí po pásmach. */
export function lay(
  c: Context,
  id: string,
  H: number,
  hh: number,
  o: { top?: number; min?: number } = {},
): Zones {
  const z: Band[] = [],
    late: ZoneSetting[] = [];
  c.zo(id).forEach((q: ZoneSetting, i: number) => {
    const y = i ? q.y - hh : 0,
      l = z[z.length - 1];
    if (!i) z.push({ y: 0, p: q.p, r: 0, s: 0, r0: 0 });
    else if (!(y < H - (o.top ?? 1.5))) late.push(q);
    else if (y < l.y + 1) l.p = q.p; /* bližšie ako 1 cm nad predošlou zmenou, tá sa nahradí */
    else z.push({ y, p: q.p, r: 0, s: 0, r0: 0 });
  });
  for (let i = z.length; --i > 0;) if (z[i].p === z[i - 1].p) z.splice(i, 1);
  if (late.length)
    c.once('z' + id, {
      t: 'w',
      m:
        cap1(PARTS[id].l) +
        ': vzor ' +
        late.map((q) => pat(q.p).n + ' od ' + fmt(q.y) + ' cm').join(', ') +
        ' sa nepoužije, začínal by ' +
        ((o.top ?? 0) > 1.5 ? 'až v časti, kde sa tvarujú plecia alebo vrch' : 'nad koncom dielu') +
        '. Zadajte menšiu výšku.',
    });
  const len = (a: Band) => {
      const n = z[z.indexOf(a) + 1];
      return (n ? n.y : H) - a.y;
    },
    ref =
      c.keep && z.length > 1
        ? z.find((a) => a.p === c.main) || z.reduce((m, a) => (len(a) > len(m) ? a : m))
        : null;
  for (const a of z) {
    const g = c.gp(a.p);
    a.r = g.r;
    a.s = ref ? c.gp(ref.p).s : g.s;
  }
  let r0 = 0,
    rest = 0;
  for (const a of z) {
    const h = len(a) + rest,
      n = z.length > 1 ? Math.max(2, even(h * a.r)) : even(h * a.r);
    a.r0 = r0;
    r0 += n;
    rest = h - n / a.r;
  } /* čo ubudlo alebo pribudlo zaokrúhlením, doženie ďalšie pásmo */
  const zi = (row: number) => {
    let k = 0;
    for (let i = 1; i < z.length; i++) if (z[i].r0 <= row) k = i;
    return k;
  };
  const P: Zones = {
    id,
    z,
    H,
    T: Math.max(o.min || 0, r0),
    s: (row: number) => z[zi(row)].s,
    r: (row: number) => z[zi(row)].r,
    p: (row: number) => z[zi(row)].p,
    next: (row: number) => {
      const a = z.find((q) => q.r0 > row);
      return a ? a.r0 : null;
    },
    starts: (row: number) => row > 0 && z.some((q) => q.r0 === row),
    R: (y: number) => {
      let k = 0;
      for (let i = 1; i < z.length; i++) if (z[i].y <= y) k = i;
      return z[k].r0 + (y - z[k].y) * z[k].r;
    },
    span: (y: number, d: number) => (z.length === 1 ? d * z[0].r : P.R(y + d) - P.R(y)),
    /* koľko riadkov je d cm smerom dolu od riadka row */
    dn(row: number, d: number) {
      let i = zi(Math.max(0, row - 0.001)),
        acc = 0;
      for (;;) {
        const a = z[i],
          h = (row - a.r0) / a.r;
        if (d <= h || i === 0) return acc + d * a.r;
        acc += row - a.r0;
        d -= h;
        row = a.r0;
        i--;
      }
    },
    cm(a: number, b: number) {
      if (z.length === 1) return (b - a) / z[0].r;
      let t = 0;
      for (let i = 0; i < z.length; i++) {
        const x = Math.max(a, z[i].r0),
          y = Math.min(b, z[i + 1] ? z[i + 1].r0 : Infinity);
        if (y > x) t += (y - x) / z[i].r;
      }
      return t;
    },
    /* zmena vzoru nesmie padnúť do riadka, kde sa diel delí alebo začína prieramok */
    dodge(X: number | null | undefined, A: number) {
      z.forEach((q, i) => {
        if (!i) return;
        if (X != null && Math.abs(q.r0 - X) < 2) q.r0 = X - 2;
        if (A != null && q.r0 === A + 1) q.r0 = A;
      });
      for (let i = z.length; --i > 0;)
        if (z[i].r0 <= z[i - 1].r0) {
          z.splice(i - 1, 1);
          if (i === 1) {
            z[0].r0 = 0;
            z[0].y = 0;
          }
        } /* pásmo, na ktoré nezostal riadok, vypadne */
      for (let i = z.length; --i > 0;) if (z[i].p === z[i - 1].p) z.splice(i, 1);
    },
  };
  return P;
}
