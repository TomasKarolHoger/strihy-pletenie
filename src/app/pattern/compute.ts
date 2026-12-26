import type { Kind, Piece, Context, Measures, Project, ShapeEvent, Warning } from './types';
import { MACH, TAB } from './data';
import { HEMX, hemFix, hemOk, isRib, pat } from './stitches';
import { lerp } from './math';
import { patAt, sim } from './section';
import { KIND, TUBES, hemOf, mainPat, partsOf, twoBeds, zonesOf } from './catalog';
import { fields } from './measurements';
import { gauge, gauges } from './gauge';
import { makeTop } from './garments/top';
import { makeSkirt } from './garments/skirt';
import { makePants } from './garments/pants';
import { makeBrim, makeCap, makeHat } from './garments/hats';
import { makeScarf, makeShawl } from './garments/scarf-shawl';
import { makeBag } from './garments/bag';
import { makeHand } from './garments/gloves';
import { makeSock } from './garments/socks';
import { makeSwim } from './garments/swim';
import { fmt, och, pl } from './format';

/* ===== Celý výpočet ===== */
export const MAKE: Record<Kind, (c: Context) => Piece[]> = {
  top: makeTop,
  skirt: makeSkirt,
  pants: makePants,
  swim: makeSwim,
  hat: makeHat,
  brim: makeBrim,
  cap: makeCap,
  scarf: makeScarf,
  shawl: makeShawl,
  hand: makeHand,
  foot: makeSock,
  bag: makeBag,
};
export const patList = (two: boolean) =>
  two
    ? ['st', 'rib11', 'rib22', 'rib3x3', 'rib4x2', 'half', 'full', 'all']
    : ['st', 'mock1x1', 'mock', 'mock3x1', 'lat1x1', 'lat2x2', 'lat3x3', 'lat4x2'];
export const hemList = (two: boolean) =>
  two
    ? ['rib11', 'rib22', 'rib3x3', 'rib4x2', 'half', 'full', 'all', 'dbl', 'mock', 'roll']
    : ['dbl', 'mock1x1', 'mock', 'mock3x1', 'lat1x1', 'lat2x2', 'lat3x3', 'lat4x2', 'roll'];
export function compute(st: Project) {
  const kind = KIND[st.g],
    g = gauge(st),
    M = MACH[st.mach],
    two = twoBeds(st),
    main = mainPat(st),
    gp = gauges(st, g, main),
    warn: Warning[] = [],
    told = new Set<string>();
  const flatOnly =
    main !== 'st' ||
    (['hat', 'brim', 'cap', 'scarf'].includes(kind) &&
      zonesOf(st, 'telo').some((q) => q.p !== 'st'));
  const tube =
    two &&
    st.opt.way === 'tube' &&
    !flatOnly &&
    TUBES.includes(kind) &&
    (kind !== 'scarf' || st.opt.layer === '2');
  const c: Context = {
    st,
    g,
    M,
    two,
    tube,
    main,
    gp,
    warn,
    v: {} as Measures,
    body: {},
    info: {},
    fin: [],
    keep: st.opt.keep === 'y',
    hold: st.opt.sh === 'hold',
    se: st.opt.seam ? 1 : 0,
    zo: (id: string) => zonesOf(st, id),
    hem: (id: string) => hemOf(st, id),
    band: (id: string) => {
      const own = (st.hm || {})[id];
      return own && hemOk(own, two)
        ? own
        : hemFix(st.opt.hem, two) === 'roll'
          ? 'dbl'
          : hemFix(st.opt.hem, two);
    },
    once: (k: string, w: Warning) => {
      if (!told.has(k)) {
        told.add(k);
        warn.push(w);
      }
    },
  };
  let f = fields(st);
  if (
    kind === 'top' &&
    st.opt.slm === 'sh' &&
    st.g !== 'vesta' &&
    !['drop', 'raglan', 'none'].includes(st.opt.con)
  ) {
    /* výšku hlavice zistím vopred, aby sedel odhad dĺžky od pleca */
    const t = { ...c, v: f.v, warn: [], info: {}, body: {}, once() {} } as Context;
    makeTop(t);
    f = fields(st, t.info.cap || 0);
  }
  c.v = f.v;
  c.body = {
    head:
      f.grp === 'k'
        ? lerp(TAB.k.size, TAB.k.head, f.v.ht || +st.size || 116)
        : f.grp === 'p'
          ? 58
          : 56,
  };
  if (!g.ok)
    warn.push({
      t: 'e',
      m: 'Hustota zatiaľ nedáva zmysel, preto počítam s náhradnou hodnotou. Skontrolujte počet očiek a riadkov.',
    });
  const plain = gp('st'),
    fill = 10 / plain.s / M.pitch;
  if (g.ok && main === 'st' && (fill < 0.5 || fill > 1.12))
    warn.push({
      t: 'w',
      m:
        (fill < 0.5
          ? 'Očko široké ' +
            fmt(10 / g.s) +
            ' mm je na rozostup ihiel ' +
            fmt(M.pitch) +
            ' mm nezvyčajne malé.'
          : 'Očko široké ' +
            fmt(10 / g.s) +
            ' mm je väčšie ako rozostup ihiel ' +
            fmt(M.pitch) +
            ' mm.') + ' Skontrolujte vzorku alebo zvolený stroj.',
    });
  const parts = partsOf(st, tube),
    used = new Map(); /* vzor → či je z neho celý diel (true) alebo len lem (false) */
  for (const p of parts) {
    if (p.zones) for (const q of c.zo(p.id)) used.set(q.p, true);
    const t = p.band ? c.band(p.id) : p.hem ? c.hem(p.id) : null;
    if (t && isRib(t) && !used.has(t)) used.set(t, false);
  }
  const guess = [...used]
    .filter(([id, big]) => big && (id === main ? st.gaEst : !(gp(id).os && gp(id).or)))
    .map(([id]) => id);
  if (guess.length)
    warn.push({
      t: 'w',
      m:
        (guess.length === 1 ? 'Hustota pre vzor ' : 'Hustoty pre vzory ') +
        guess
          .map((id) => pat(id).n + ' (' + fmt(gp(id).s * 10) + ' × ' + fmt(gp(id).r * 10) + ')')
          .join(', ') +
        (guess.length === 1 ? ' je' : ' sú') +
        ' zatiaľ len odhad. Upleťte vzorku a zadajte ju v časti ' +
        (guess.length === 1 && guess[0] === main ? 'Stroj a vzorka' : 'Vzory a patenty') +
        ', inak miery nebudú sedieť.',
    });
  const pieces = MAKE[kind](c);
  let sts = 0;
  for (const p of pieces) {
    p.max = 0;
    let gone = false; /* miery, pri ktorých by na stroji nič nezostalo */
    for (const s of p.secs) {
      const rep = s.rep || 1;
      if (s.kind === 'hem') {
        const w = s.x1 - s.x0;
        p.max = Math.max(p.max!, w);
        sts += p.qty * w * (s.tube ? 2 : 1) * (HEMX[s.type!] ? 1 : pat(s.type!).pos) * s.rc1;
        s.max = w;
        continue;
      }
      const q = sim(s);
      let y = s.rc0,
        w = s.x1 - s.x0,
        area = 0;
      s.max = w;
      if (w < 1 || s.rc1 <= s.rc0 || q.rows.some((e) => e.n < 1)) gone = true;
      for (const e of q.rows) {
        area += w * (e.rc - y) * pat(patAt(s, y)).pos;
        y = e.rc;
        w = e.n;
        s.max = Math.max(
          s.max,
          e.n,
          ...e.it.filter((a: ShapeEvent) => a.how === 'pat').map((a: ShapeEvent) => a.n1!),
        );
      }
      area += w * (s.rc1 - y) * pat(patAt(s, y)).pos;
      p.max = Math.max(p.max, s.max);
      sts += p.qty * area * rep;
    }
    if (gone)
      warn.push({
        t: 'e',
        p: p.id,
        m:
          p.name +
          ': pri týchto mierach by na stroji nezostali očká. Skontrolujte miery, ktoré ste prepísali.',
      });
    if (p.max > M.needles)
      warn.push({
        t: 'e',
        p: p.id,
        m:
          p.name +
          ' potrebuje ' +
          pl(p.max, 'ihlu', 'ihly', 'ihiel') +
          ', ale ' +
          M.name.replace('Silver Reed ', '') +
          ' ich má ' +
          M.needles +
          '. ' +
          (kind === 'skirt'
            ? 'Zvoľte viac dielov sukne.'
            : kind === 'pants' && st.opt.lp !== '2'
              ? 'Zvoľte nohavicu z predného a zadného dielu.'
              : 'Zmenšite voľnosť, alebo diel upleťte v dvoch pásoch po ' +
                och(Math.ceil(p.max / 2) + 1) +
                ' a zošite.'),
      });
  }
  const area = sts / (g.s * g.r) / pat(main).pos,
    y = st.yarn || {};
  const gsm = y.wt > 0 && y.ww > 0 && y.wh > 0 ? y.wt / (y.ww * y.wh) : 0,
    grams = gsm ? area * gsm * 1.1 : 0;
  return {
    g,
    M,
    two,
    main,
    gp,
    fields: f,
    pieces,
    warn,
    fin: c.fin,
    tube,
    flatOnly,
    opt: st.opt,
    parts,
    used,
    area,
    sts,
    grams,
    metres: grams && y.m100 > 0 ? (grams * y.m100) / 100 : 0,
    info: c.info,
  };
}
/* odporúčanie stroja podľa metráže priadze */
export function yarnHint(m100: number, ply: number) {
  const e = m100 / (ply || 1);
  if (!(e > 0)) return null;
  if (e >= 270)
    return { m: 'sk280', t: 'Táto hrúbka (' + Math.round(e) + ' m/100 g) sa hodí na SK280.' };
  if (e < 80)
    return {
      m: 'sk155',
      t: 'Priadza s ' + Math.round(e) + ' m/100 g môže byť priveľmi hrubá aj na SK155.',
    };
  if (e <= 210)
    return { m: 'sk155', t: 'Táto hrúbka (' + Math.round(e) + ' m/100 g) sa hodí na SK155.' };
  return {
    m: '',
    t: 'Hrúbka ' + Math.round(e) + ' m/100 g je na rozhraní oboch strojov, rozhodne vzorka.',
  };
}
