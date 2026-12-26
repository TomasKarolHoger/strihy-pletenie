import type { Field, Fields, Group, Project, Measures, MeasureKey, Body, AddField } from './types';
import { BAG, FOOT, HAND, HEAD, SCARF, SHAWL, TAB } from './data';
import { clamp, h5, lerp } from './math';
import { HATS, KIND, hemOf } from './catalog';

/* ===== Miery postavy ===== */
export function bodyOf(grp: Group, x: number): Body {
  const t = TAB[grp],
    c = t.c,
    b = {} as Body;
  if (grp === 'k') {
    const kt = TAB.k;
    b.ht = x;
    for (const k of ['B', 'W', 'H', 'head'] as const) b[k] = lerp(kt.size, kt[k], x);
    for (const k of ['cb', 'xb', 'ual', 'ua', 'ad'] as const) b[k] = lerp(c.x, c[k], x);
    Object.assign(b, {
      len: 0.33 * x + 6.5,
      neck: 0.05 * x + 9.6,
      nd: 0.032 * x + 1.7,
      slope: 0.012 * x + 0.8,
      wr: 0.05 * x + 7.2,
      hipd: 0.1 * x + 4,
      skirt: 0.3 * x,
      nb: clamp(0.006 * x + 0.7, 1, 1.7),
      hand: lerp(HAND.k.x, HAND.k.c, x),
      handL: lerp(HAND.k.x, HAND.k.l, x),
      wy: 0.205 * x + 5.3,
      elb: 1.5,
      th: 0.58,
      kn: 0.4,
      an: 0.28,
      ins: 0.545 * x - 12,
      rise: 0.115 * x + 7.3,
      cross: 0.37,
      dl: { t: 0.46 * x, n: 0.55 * x, k: 0.61 * x, m: 0.7 * x, x: 0.84 * x },
    });
  } else {
    b.B = x;
    b.W = lerp(t.B, t.W, x);
    b.H = lerp(t.B, t.H, x);
    const ac = (grp === 'd' ? TAB.d : TAB.p).c;
    for (const k of ['cb', 'bl', 'xb', 'ual', 'ua', 'ad'] as const) b[k] = lerp(ac.x, ac[k], x);
    if (grp === 'd')
      Object.assign(b, {
        len: b.bl + 18,
        neck: 17 + (x - 82) * 0.06,
        nd: 7.5,
        slope: 3.5,
        wr: 15 + (x - 82) * 0.083,
        hipd: 20,
        skirt: 60,
        nb: 2,
        head: 56,
        wy: b.bl,
        elb: 3.2,
        th: 0.57,
        kn: 0.375,
        an: 0.24,
        ins: 78,
        rise: 27 + (x - 95) * 0.05,
        cross: 0.37,
        dl: { t: b.bl + 33, n: b.bl + 48, k: b.bl + 58, m: b.bl + 72, x: b.bl + 96 },
      });
    else
      Object.assign(b, {
        len: b.bl + 3.5,
        neck: 17 + (x - 87) * 0.06,
        nd: 8.5,
        slope: 4,
        wr: 16.5 + (x - 87) * 0.1,
        hipd: 20,
        skirt: 60,
        nb: 2,
        head: 58,
        wy: 47 + (x - 100) * 0.05,
        elb: 3.2,
        th: 0.6,
        kn: 0.395,
        an: 0.23,
        ins: 80,
        rise: 28 + (x - 100) * 0.04,
        cross: 0.4,
        dl: { t: b.bl + 15, n: b.bl + 30, k: b.bl + 40, m: b.bl + 54, x: b.bl + 76 },
      });
  }
  return b;
}
export function sizesFor(gar: string, grp: Group) {
  const k = KIND[gar];
  if (k === 'scarf' || k === 'shawl')
    return Object.keys((k === 'scarf' ? SCARF : SHAWL)[grp]).map((s) => ({ v: s, l: s }));
  if (k === 'bag') return Object.keys(BAG).map((s) => ({ v: s, l: s }));
  if (k === 'foot') {
    const [a, b] = { d: [35, 42], p: [39, 47], k: [19, 38] }[grp];
    return Array.from({ length: b - a + 1 }, (_, i) => ({ v: String(a + i), l: 'EU ' + (a + i) }));
  }
  if (grp === 'k')
    return TAB.k.size
      .map((s, i) => ({ v: String(s), l: s + ' (' + TAB.k.age[i] + ')' }))
      .filter((s) => k !== 'hand' || +s.v >= 80);
  if (HATS.includes(k))
    return Object.entries(HEAD[grp]).map(([s, x]) => ({ v: s, l: s + ' (hlava ' + x + ' cm)' }));
  if (k === 'hand')
    return Object.entries(HAND[grp]).map(([s, x]) => ({
      v: s,
      l: s + ' (obvod dlane ' + String(x[0]).replace('.', ',') + ' cm)',
    }));
  return TAB[grp].size.map((s) => ({ v: String(s), l: String(s) }));
}
export const BODY0 = { d: '40', p: '52', k: '116' },
  HAT0 = { d: 'M', p: 'M', k: '116' };
export const DEFSIZE = {
  top: BODY0,
  skirt: { d: '40', k: '116' },
  pants: BODY0,
  swim: BODY0,
  hat: HAT0,
  brim: HAT0,
  cap: HAT0,
  hand: HAT0,
  foot: { d: '38', p: '43', k: '28' },
  scarf: { d: 'Dlhý šál', p: 'Dlhý šál', k: 'Dlhý šál' },
  shawl: { d: 'Cez plecia', p: 'Na krk', k: 'Na krk' },
  bag: { d: 'Stredná taška', p: 'Stredná taška', k: 'Malá kabelka' },
};

/* Polia s mierami. body = telesná miera (zadáva sa pri vlastných mierach), ostatné sú miery výrobku.
   capH: výška hlavice vsadeného rukáva v cm, treba ju, keď sa dĺžka rukáva meria od pleca */
export function fields(st: Project, capH = 0): Fields {
  const out: Field[] = [],
    v = {} as Measures,
    own = st.grp === 'v',
    grp: Group = st.grp === 'v' ? st.vb : st.grp,
    kind = KIND[st.g],
    o = st.opt,
    ov: Record<string, number> = st.over || {};
  const add: AddField = (k, l, def, x = {}) => {
    const d = x.neg ? Math.round(def * 2) / 2 : Math.max(0, h5(def)),
      u = ov[k],
      ok = typeof u === 'number' && isFinite(u) && (x.neg || u! >= (x.min || 0));
    v[k] = ok ? u! : d;
    out.push({ k, l, d, v: v[k], edited: ok && u !== d, ...x });
    return v[k];
  };
  const body: AddField = (k, l, def, x = {}) =>
    add(k, l, def, { body: true, g: 'Telesné miery', min: 1, ...x });
  const hem = (id: string) => hemOf(st, id);
  if (['top', 'skirt', 'pants', 'swim'].includes(kind)) {
    let b!: Body;
    const byB = kind === 'top' || kind === 'swim';
    if (grp === 'k')
      b = bodyOf('k', body('ht', 'Výška dieťaťa', own ? 116 : +st.size || 116, { min: 45 }));
    else {
      const i = Math.max(0, TAB[grp].size.indexOf(+st.size));
      b = bodyOf(
        grp,
        byB
          ? body('B', 'Obvod hrudníka', own ? TAB[grp].B[3] : TAB[grp].B[i], { min: 30 })
          : own
            ? TAB[grp].B[3]
            : TAB[grp].B[i],
      );
    }
    if (byB && grp === 'k') body('B', 'Obvod hrudníka', b.B, { min: 30 });
    body('W', 'Obvod pása', b.W, { min: 30 });
    body('H', 'Obvod bokov', b.H, { min: 30 });
    if (kind === 'top') topFields(st, b, grp, v, add, body, hem, capH);
    else if (kind === 'swim') swimFields(st, b, grp, v, add, body, hem);
    else if (kind === 'pants') pantsFields(st, b, grp, v, add, body, hem);
    else {
      const kf = grp === 'k' ? clamp(b.H / 98, 0.45, 1) : 1,
        G = 'Sukňa';
      add('len', 'Celková dĺžka', b.skirt, { g: G, min: 10 });
      add('wt', 'Obvod hore (s gumou)', Math.max(v.W + 2, v.H * 0.86), { g: G, min: 20 });
      add('hp', 'Obvod v bokoch', v.H + 4 * kf, { g: G, min: 25 });
      add('hemw', 'Obvod dolného okraja', v.hp + (o.skirt === 'a' ? 30 * kf : 0), {
        g: G,
        min: 25,
      });
      add('hd', 'Od pása po boky', b.hipd, { g: G, min: 3 });
      add('wb', 'Výška tunela na gumu', 3, { g: G, min: 1 });
      if (hem('panel') !== 'roll') add('hh', 'Výška dolného lemu', grp === 'k' ? 2 : 3, { g: G });
    }
  } else if (HATS.includes(kind)) {
    const x =
      grp === 'k'
        ? lerp(TAB.k.size, TAB.k.head, +st.size || 116)
        : HEAD[grp][st.size] || HEAD[grp]['M'];
    body('head', 'Obvod hlavy', x, { min: 25 });
    if (kind === 'hat') {
      const G = 'Čiapka';
      add('ease', 'Voľnosť (mínus = tesnejšia)', (-5 * v.head) / 56, { g: G, neg: true });
      add('hgt', 'Výška čiapky', 0.375 * v.head, { g: G, min: 8 });
      if (hem('telo') !== 'roll')
        add('hh', 'Výška okraja', ((o.fold ? 6 : 4.5) * v.head) / 56, { g: G });
    } else if (kind === 'brim') {
      const G = 'Klobúk';
      add('ease', 'Voľnosť (mínus = tesnejší)', 1, { g: G, neg: true });
      add('cs', 'Výška hlavy klobúka po dno', 0.19 * v.head, { g: G, min: 3 });
      add('br', 'Šírka krempy', 0.12 * v.head, { g: G, min: 2 });
    } else {
      const G = 'Šiltovka';
      add('ease', 'Voľnosť (mínus = tesnejšia)', (-2 * v.head) / 56, { g: G, neg: true });
      if (hem('telo') !== 'roll') add('hh', 'Výška lemu', 0.07 * v.head, { g: G });
      add('hgt', 'Výška od okraja po stred vrchu', 0.38 * v.head, { g: G, min: 8 });
      add('cw', 'Obvod v najširšom mieste', v.head + ((o.cap === 'b' ? 14 : 4) * v.head) / 56, {
        g: G,
        min: 25,
      });
      add('pw', 'Šírka šiltu', 0.33 * v.head, { g: G, min: 5 });
      add('pd', 'Hĺbka šiltu', 0.125 * v.head, { g: G, min: 2 });
    }
  } else if (kind === 'scarf') {
    const x = SCARF[grp][st.size] || Object.values(SCARF[grp])[0];
    add('w', 'Šírka', x[0], { g: 'Šál', min: 4 });
    add('l', 'Dĺžka', x[1], { g: 'Šál', min: 15 });
  } else if (kind === 'shawl') {
    const x = SHAWL[grp][st.size] || Object.values(SHAWL[grp])[0],
      G = 'Šatka';
    if (o.shw === 's') {
      const s = Math.round(x[0] * 0.7);
      add('w', 'Šírka', s, { g: G, min: 10 });
      add('l', 'Výška', s, { g: G, min: 10 });
    } else {
      add('l', 'Dlhá strana', x[0], { g: G, min: 20 });
      add('w', 'Hĺbka od dlhej strany po cíp', x[1], { g: G, min: 5 });
    }
  } else if (kind === 'bag') {
    const x = BAG[st.size] || BAG['Stredná taška'],
      G = 'Taška';
    add('w', 'Šírka', x[0], { g: G, min: 6 });
    add('h', 'Výška', x[1], { g: G, min: 6 });
    if (o.gus === 'y') add('d', 'Hĺbka dna', x[2], { g: G, min: 1.5 });
    if (o.flap === 'y') add('fl', 'Dĺžka klopy', x[1] * 0.6, { g: G, min: 3 });
    if (hem('telo') !== 'roll') add('hh', 'Výška horného okraja', 2.5, { g: G });
    add(
      'sl',
      o.hnd === '1' ? 'Dĺžka popruhu' : 'Dĺžka ucha',
      o.hnd === '1' ? 110 : x[1] > 35 ? 60 : 45,
      { g: G, min: 10 },
    );
    add('sb', o.hnd === '1' ? 'Šírka popruhu' : 'Šírka ucha', o.hnd === '1' ? 4 : 3, {
      g: G,
      min: 1,
    });
  } else if (kind === 'hand') {
    const x =
        grp === 'k'
          ? [lerp(HAND.k.x, HAND.k.c, +st.size || 116), lerp(HAND.k.x, HAND.k.l, +st.size || 116)]
          : HAND[grp][st.size] || HAND[grp]['M'],
      G = 'Rukavica',
      gl = st.g;
    body('hand', 'Obvod dlane bez palca', x[0], { min: 7 });
    body('handL', 'Dĺžka ruky od zápästia po špičku prostredníka', x[1], { min: 5 });
    add('ease', 'Voľnosť', gl === 'palciaky' ? 1 : gl === 'rukavice' ? 0 : -0.5, {
      g: G,
      neg: true,
    });
    if (hem('telo') !== 'roll') add('hh', 'Výška lemu na zápästí', 0.36 * v.handL, { g: G });
    add('gh', 'Od zápästia po začiatok palca', 0.34 * v.handL, { g: G, min: 1.5 });
    add('tc', 'Obvod palca', 0.36 * v.hand, { g: G, min: 3 });
    add(
      'tl',
      gl === 'bezprste' ? 'Dĺžka lemu palca' : 'Dĺžka palca',
      gl === 'bezprste' ? 0.09 * v.handL : 0.33 * v.handL,
      { g: G, min: 0.5 },
    );
    if (gl === 'bezprste') add('up', 'Výška nad palcom', 0.2 * v.handL, { g: G, min: 1 });
  } else {
    const f = (+st.size || 38) / 1.5 - 1.5,
      G = 'Ponožka';
    body('foot', 'Dĺžka chodidla', f, { min: 8 });
    body('footC', 'Obvod chodidla', lerp(FOOT.x, FOOT.c, v.foot), { min: 8 });
    add('ease', 'Voľnosť (mínus = tesnejšia)', -0.1 * v.footC, { g: G, neg: true });
    add('leg', 'Výška od päty po horný okraj', 0.75 * v.foot, { g: G, min: 3 });
    if (hem('telo') !== 'roll') add('hh', 'Výška lemu', 0.18 * v.foot, { g: G });
  }
  return { list: out, v, grp };
}
export const byFit = (fit: string) => (s: number, n: number, l: number, x: number) =>
  (({ s, n, l, o: x }) as Record<string, number>)[fit] ?? n;

/* sveter, rozopínací sveter, vesta, šaty a tunika */
export function topFields(
  st: Project,
  b: Body,
  grp: Group,
  v: Measures,
  add: AddField,
  body: AddField,
  hem: (id: string) => string,
  capH: number,
) {
  const o = st.opt,
    G = st.g,
    dress = G === 'saty',
    none = G === 'vesta' || (dress && o.con === 'none'),
    card = G === 'kardigan',
    con = none || o.con === 'none' ? 'set' : o.con;
  const waist = o.body === 'w',
    bell = o.sls === 'b',
    sho = o.slm === 'sh',
    hood = o.neck === 'h';
  const kf = clamp(v.B / 92, 0.45, 1.2),
    ks = Math.min(kf, 1),
    pick = byFit(o.fit);
  if (con === 'set') body('xb', 'Šírka chrbta medzi plecami', b.xb, { min: 10 });
  const cap = con === 'raglan' ? 0 : capH;
  if (!none) {
    body('ua', 'Obvod nadlaktia', b.ua, { min: 8 });
    if (bell) body('el', 'Obvod ruky v lakti', 0.55 * v.ua + 0.45 * b.wr + b.elb, { min: 7 });
    if (sho)
      body(
        'arm',
        'Od pleca po zápästie',
        con === 'drop'
          ? b.cb - b.xb / 2
          : b.ual + (con === 'raglan' ? b.ad * 0.7 : cap || b.ad * 0.7),
        { min: 12 },
      );
    else
      body(
        (con === 'drop' ? 'cb' : 'ual') as MeasureKey,
        con === 'drop' ? 'Od stredu chrbta cez plece po zápästie' : 'Od podpazušia po zápästie',
        con === 'drop' ? b.cb : b.ual,
        { min: 10 },
      );
    body('wr', 'Obvod zápästia', b.wr, { min: 6 });
  }
  if (hood) body('head', 'Obvod hlavy', b.head, { min: 25 });
  const T = 'Trup',
    S = 'Rukáv',
    W = 'Výstrih a lemy';
  add(
    'ease',
    'Voľnosť k hrudníku',
    Math.round(pick(0.02 * v.B, 4 + 0.05 * v.B, 6 + 0.09 * v.B, 10 + 0.14 * v.B)),
    { g: T, neg: true },
  );
  const w = v.B + v.ease,
    hipG = v.H + pick(1, 5, 10, 15) * kf;
  add('len', 'Celková dĺžka', dress ? b.dl[o.dl] || b.dl['k'] : b.len, { g: T, min: 10 });
  if (waist) {
    add('wst', 'Obvod v páse', w - pick(0.85, 0.65, 0.5, 0.4) * Math.max(0, v.B - v.W), {
      g: T,
      min: 20,
    });
    add('wy', 'Od pleca po pás', b.wy, { g: T, min: 5 });
    if (dress) {
      add('hpw', 'Obvod v bokoch', Math.max(hipG, v.wst), { g: T, min: 20 });
      add('hd', 'Od pása po boky', b.hipd, { g: T, min: 3 });
    }
  }
  const down = dress
    ? (waist ? v.hpw : Math.max(w, hipG)) +
      (o.skirt === 'a' ? 0.45 * Math.max(0, v.len - b.wy - b.hipd) : 0)
    : waist
      ? v.wst + (Math.max(hipG, v.wst) - v.wst) * clamp((v.len - v.wy) / b.hipd, 0, 1)
      : w;
  add('hemw', 'Obvod dolného okraja', down, { g: T, min: 20 });
  if (con === 'set')
    add('bx', 'Šírka medzi prieramkami', v.xb + pick(0, 1, 2, 3.5) * kf - (none ? 1.5 : 0), {
      g: T,
      min: 8,
    });
  const ad = b.ad + (grp === 'k' ? 0.6 : 1) + 0.08 * v.ease;
  add(
    'ad',
    con === 'raglan' ? 'Hĺbka raglánu' : 'Hĺbka prieramku',
    con === 'raglan' ? ad + b.slope : con === 'drop' ? ad + 1.2 * kf : ad + (none ? 1.5 * kf : 0),
    { g: T, min: 5 },
  );
  if (con !== 'raglan') add('sh', 'Skosenie pleca', con === 'drop' ? 0 : b.slope, { g: T });
  if (!none) {
    /* od pleca = od ramenného kĺbu; hlavica, resp. presah spadnutého ramena sa pri meraní od podpazušia nepočíta */
    const part = { d: 1, q: 0.7, e: 0.48, k: 0.24 }[o.sll] || 1,
      up =
        con === 'drop'
          ? Math.max(0, w / 4 - (v.xb ?? b.xb) / 2)
          : con === 'raglan'
            ? Math.max(0, v.ad - (b.xb - b.neck) / 2)
            : cap || v.ad * 0.62;
    const full = Math.max(
      8,
      con === 'drop' ? (sho ? v.arm - up : v.cb - w / 4) : sho ? v.arm - up : v.ual,
    );
    add(
      'sl',
      sho ? 'Dĺžka rukáva od pleca, s lemom' : 'Dĺžka rukáva od podpazušia, s lemom',
      full * part + (sho ? up : 0),
      { g: S, min: 5 },
    );
    v.slu = Math.max(4, v.sl - (sho ? up : 0));
    v.slup = up;
    if (con !== 'drop')
      add(
        'sw',
        'Obvod rukáva hore',
        v.ua + pick(3, 6, 9, 13) * kf + (con === 'raglan' ? 1.5 * kf : 0),
        { g: S, min: 8 },
      );
    const topW = con === 'drop' ? 2 * v.ad : v.sw,
      ely = 0.46 * full,
      elb = 0.55 * v.ua + 0.45 * v.wr + b.elb;
    if (bell && v.slu > ely + 4.5) {
      add('ely', sho ? 'Od pleca po lakeť' : 'Od podpazušia po lakeť', ely + (sho ? up : 0), {
        g: S,
        min: 3,
      });
      v.elu = v.ely - (sho ? up : 0);
      add('elw', 'Obvod rukáva v lakti', Math.min(topW, v.el + pick(2.5, 4, 6, 9) * kf), {
        g: S,
        min: 8,
      });
      add(
        'sc',
        'Obvod rukáva dolu',
        v.elw * (o.sll === 'q' ? pick(1.35, 1.45, 1.55, 1.65) : pick(1.5, 1.6, 1.7, 1.8)),
        { g: S, min: 6 },
      );
    } else if (bell) add('sc', 'Obvod rukáva dolu', topW * 1.3, { g: S, min: 6 });
    else {
      const f =
        o.sll === 'k'
          ? v.ua + pick(2.5, 5, 8, 12) * kf
          : o.sll === 'e'
            ? elb + pick(3, 5.5, 8, 11) * kf
            : o.sll === 'q'
              ? elb + (v.wr - elb) * 0.42 + pick(3, 4.5, 6.5, 8.5) * kf
              : v.wr + pick(3.5, 5, 6, 7) * kf;
      add('sc', 'Obvod rukáva dolu', o.sll && o.sll !== 'd' ? Math.min(topW, f) : f, {
        g: S,
        min: 6,
      });
    }
    if (hem('rukav') !== 'roll')
      add('hc', 'Výška lemu rukáva', (bell || o.sll === 'k' || o.sll === 'e' ? 2.5 : 5) * ks, {
        g: S,
      });
  }
  add('nw', 'Šírka výstrihu', b.neck - (con === 'raglan' ? 1.5 * kf : 0), { g: W, min: 5 });
  add(
    'nd',
    'Hĺbka predného výstrihu',
    o.neck === 'v' ? 0.9 * b.ad + 2 : o.neck === 't' ? b.nd - 1 : b.nd,
    { g: W, min: 2 },
  );
  if (con !== 'raglan') add('nb', 'Hĺbka zadného výstrihu', b.nb, { g: W });
  if (hood) {
    add('kh', 'Výška kapucne', 0.6 * v.head, { g: W, min: 12 });
    add('kw', 'Hĺbka kapucne od tváre po zátylok', 0.43 * v.head, { g: W, min: 8 });
  }
  add(
    'nbh',
    hood ? 'Výška lemu kapucne' : 'Výška lemu výstrihu',
    o.neck === 't' ? 18 * ks : grp === 'k' ? 2 : 2.5,
    { g: W, min: 1 },
  );
  if (card) add('bw', 'Šírka légy', grp === 'k' ? 2.5 : 3, { g: W, min: 1 });
  if (none) add('ah', 'Šírka lemu prieramku', grp === 'k' ? 1.5 : 2, { g: W, min: 1 });
  if (hem('pred') !== 'roll' || hem('zad') !== 'roll')
    add('hh', 'Výška lemu trupu', 5.5 * ks * (dress ? 0.55 : 1), { g: T });
}

export function pantsFields(
  st: Project,
  b: Body,
  grp: Group,
  v: Measures,
  add: AddField,
  body: AddField,
  hem: (id: string) => string,
) {
  const o = st.opt,
    kf = grp === 'k' ? clamp(v.H / 98, 0.45, 1) : 1,
    pick = byFit(o.fit),
    G = 'Nohavice',
    long = o.leg === 'd',
    short = o.leg === 'k';
  body('th', 'Obvod stehna', b.th * v.H, { min: 15 });
  if (!short) body('kn', 'Obvod kolena', b.kn * v.H, { min: 10 });
  if (long) body('an', 'Obvod členka', b.an * v.H, { min: 8 });
  body('ins', 'Vnútorná dĺžka nohy od rozkroku po členok', b.ins, { min: 8 });
  body('rise', 'Výška sedu od pása po stoličku', b.rise, { min: 8 });
  add('ease', 'Voľnosť k bokom', Math.round(pick(-0.03, 0.05, 0.1, 0.16) * v.H), {
    g: G,
    neg: true,
  });
  const hg = v.H + v.ease;
  add('il', 'Dĺžka nohavice od rozkroku, s lemom', v.ins * (short ? 0.2 : long ? 1 : 0.62), {
    g: G,
    min: 3,
  });
  add('rs', 'Výška sedu', v.rise + pick(-1, 1, 2, 3) * kf, { g: G, min: 8 });
  add(
    'tw',
    'Obvod nohavice v stehne',
    Math.max(v.th + pick(-1, 3, 7, 11) * kf, hg * pick(0.59, 0.62, 0.635, 0.64)),
    { g: G, min: 15 },
  );
  if (v.il > 0.43 * v.ins + 8 * kf) {
    add('kny', 'Od rozkroku po koleno', 0.43 * v.ins, { g: G, min: 3 });
    add(
      'knw',
      'Obvod nohavice v kolene',
      Math.min(
        v.tw,
        v.kn +
          (o.lsh === 'z'
            ? pick(1, 5, 8, 12)
            : o.lsh === 'r'
              ? pick(4, 10, 14, 18)
              : pick(1, 7, 10, 14)) *
            kf,
      ),
      { g: G, min: 10 },
    );
  }
  const bw = short
    ? v.tw * 0.95
    : o.lsh === 'z'
      ? (v.knw ?? v.tw) * (long ? 1.45 : 1.25)
      : o.lsh === 'r'
        ? (v.knw ?? v.tw * 0.9)
        : long
          ? v.an + pick(2, 7, 10, 13) * kf
          : v.kn * 0.95 + pick(1, 5, 8, 12) * kf;
  add('bw', 'Obvod nohavice dolu', o.lsh === 'z' ? bw : Math.min(bw, v.tw), { g: G, min: 8 });
  add('wt', 'Obvod hore (s gumou)', Math.max(v.W + 2, hg * 0.88), { g: G, min: 20 });
  add('br', 'Zvýšenie vzadu', 3 * kf, { g: G });
  add('wb', 'Výška tunela na gumu', grp === 'k' ? 2.5 : 3, { g: G, min: 1 });
  if (hem('noha') !== 'roll')
    add('hh', 'Výška dolného lemu', (long && o.lsh === 'u' ? 5 : 2.5) * kf, { g: G });
}

/* plavky sú o niečo menšie ako telo, aby po namočení držali */
export function swimFields(
  st: Project,
  b: Body,
  grp: Group,
  v: Measures,
  add: AddField,
  body: AddField,
  hem: (id: string) => string,
) {
  const o = st.opt,
    men = grp === 'p',
    one = !men && o.swim !== '2',
    bra = !men && !one && o.stop !== 'b',
    top = !men && !bra,
    kf = grp === 'k' ? clamp(v.H / 98, 0.45, 1) : 1,
    G = 'Plavky',
    U = 'Vrchný diel',
    D = 'Spodný diel';
  if (one)
    body('tor', 'Od pleca cez brucho po rozkrok', b.wy - 2 * kf + b.cross * v.H, { min: 20 });
  add(
    'ease',
    men ? 'Voľnosť k bokom (mínus = tesnejšie)' : 'Voľnosť k hrudníku (mínus = tesnejšie)',
    -0.07 * (men ? v.H : v.B),
    { g: G, neg: true },
  );
  const q = 1 + v.ease / (men ? v.H : v.B),
    T = one ? G : U;
  if (top) {
    if (one) {
      add('len', 'Dĺžka od pleca po rozkrok', v.tor * 0.95, { g: T, min: 18 });
      add('wst', 'Obvod v páse', v.W * q, { g: T, min: 20 });
      add('wy', 'Od pleca po pás', (b.wy - 1) * 0.97, { g: T, min: 5 });
      add('hpw', 'Obvod v bokoch', v.H * q, { g: T, min: 20 });
      add('ly', 'Výška výkroja na nohu', 0.16 * v.H, { g: T, min: 3 });
      add('cr', 'Šírka v rozkroku', men ? 9 : 4 + 0.03 * v.H, { g: T, min: 2 });
    } else {
      add('len', 'Dĺžka od pleca pod prsia', grp === 'k' ? 0.21 * v.ht : 0.23 * v.B + 11, {
        g: T,
        min: 10,
      });
      add('hemw', 'Obvod pod prsiami', (grp === 'k' ? 0.98 * v.B : 0.86 * v.B) * q, {
        g: T,
        min: 20,
      });
    }
    add('nw', 'Šírka výstrihu', 0.19 * v.B, { g: T, min: 4 });
    add('st', 'Šírka ramienka', grp === 'k' ? 3 : 4, { g: T, min: 1 });
    add('ad', 'Hĺbka prieramku', b.ad, { g: T, min: 5 });
    add('nd', 'Hĺbka predného výstrihu', 0.15 * v.B, { g: T, min: 2 });
    add('nb', 'Hĺbka zadného výstrihu', 0.16 * v.B, { g: T, min: 1 });
    if (!one && (hem('pred') !== 'roll' || hem('zad') !== 'roll'))
      add('hh', 'Výška lemu pod prsiami', 2.5 * kf, { g: T });
  } else if (bra) {
    add('tb', 'Šírka košíčka dolu', 0.19 * v.B, { g: U, min: 5 });
    add('tk', 'Výška košíčka', 0.19 * v.B, { g: U, min: 5 });
  }
  if (!one) {
    add('hpw', 'Obvod v bokoch', v.H * q, { g: D, min: 20 });
    add('fr', 'Výška vpredu od rozkroku po horný okraj', (men ? 0.26 : 0.25) * v.H, {
      g: D,
      min: 6,
    });
    add('bk', 'Výška vzadu od rozkroku po horný okraj', (men ? 0.29 : 0.285) * v.H, {
      g: D,
      min: 6,
    });
    add('bh', 'Výška bočného švu', (men ? 0.14 : 0.09) * v.H, { g: D, min: 1 });
    add('cr', 'Šírka v rozkroku', men ? 9 : 4 + 0.03 * v.H, { g: D, min: 2 });
    add('wb', 'Výška tunela na gumu', 1.5, { g: D, min: 1 });
  }
  add('nbh', 'Výška lemov', grp === 'k' ? 1 : 1.5, { g: G, min: 0.5 });
}
