import type { Kind, PartDef, ZoneSetting, Project } from './types';
import { hemFix, onBeds } from './stitches';

/* ===== Výrobky, ich diely a veľkosti ===== */
export const KIND: Record<string, Kind> = {
  sveter: 'top',
  kardigan: 'top',
  vesta: 'top',
  saty: 'top',
  sukna: 'skirt',
  nohavice: 'pants',
  plavky: 'swim',
  ciapka: 'hat',
  klobuk: 'brim',
  siltovka: 'cap',
  sal: 'scarf',
  satka: 'shawl',
  rukavice: 'hand',
  palciaky: 'hand',
  bezprste: 'hand',
  ponozky: 'foot',
  taska: 'bag',
};
export const HATS = ['hat', 'brim', 'cap'],
  TUBES = ['hat', 'brim', 'cap', 'hand', 'foot', 'scarf'],
  NOSIZE = ['scarf', 'shawl', 'bag'];
export const PARTS: Record<string, { l: string }> = {
  pred: { l: 'predný diel' },
  zad: { l: 'zadný diel' },
  rukav: { l: 'rukáv' },
  kap: { l: 'kapucňa' },
  krk: { l: 'lem výstrihu' },
  lega: { l: 'légy' },
  pri: { l: 'lem prieramku' },
  panel: { l: 'sukňa' },
  noha: { l: 'nohavica' },
  telo: { l: 'diel' },
  spod: { l: 'nohavičky' },
  kos: { l: 'košíček' },
  nohy: { l: 'lem okolo nôh' },
  bok: { l: 'bočnica' },
};
/* diely, ktorým sa dá zvoliť vlastný lem (hem) a vlastné vzory (zones) */
export function partsOf(st: Project, tube: boolean): PartDef[] {
  const k = KIND[st.g],
    o = st.opt,
    none = st.g === 'vesta' || (st.g === 'saty' && o.con === 'none'),
    P = (id: string, l: string, hem: string | null | false, zones: boolean = true): PartDef => ({
      id,
      l,
      hem,
      zones,
    }),
    B = (id: string, l: string): PartDef => ({ id, l, hem: l, zones: false, band: true });
  if (k === 'top')
    return [
      P('pred', st.g === 'kardigan' ? 'Predné diely' : 'Predný diel', 'Lem dole'),
      P('zad', 'Zadný diel', 'Lem dole'),
      ...(none ? [] : [P('rukav', 'Rukávy', 'Lem rukáva')]),
      ...(o.neck === 'h' ? [P('kap', 'Kapucňa', null)] : []),
      B('krk', o.neck === 'h' ? 'Lem kapucne' : o.neck === 't' ? 'Rolák' : 'Lem výstrihu'),
      ...(st.g === 'kardigan' ? [B('lega', 'Légy')] : []),
      ...(none ? [B('pri', 'Lem prieramkov')] : []),
    ];
  if (k === 'swim') {
    const men = (st.grp === 'v' ? st.vb : st.grp) === 'p',
      legs = B('nohy', 'Lem okolo nôh'),
      one = !men && o.swim !== '2';
    if (men) return [P('spod', 'Plavky', null), legs];
    if (one)
      return [
        P('pred', 'Predný diel', null),
        P('zad', 'Zadný diel', null),
        B('krk', 'Lem výstrihu'),
        B('pri', 'Lem prieramkov'),
        legs,
      ];
    return [
      ...(o.stop === 'b'
        ? [
            P('pred', 'Vrchný diel vpredu', 'Lem pod prsiami'),
            P('zad', 'Vrchný diel vzadu', 'Lem pod prsiami'),
            B('krk', 'Lem výstrihu'),
            B('pri', 'Lem prieramkov'),
          ]
        : [P('kos', 'Košíčky', null)]),
      P('spod', 'Nohavičky', null),
      legs,
    ];
  }
  if (k === 'skirt') return [P('panel', 'Diely sukne', 'Lem dole')];
  if (k === 'pants') return [P('noha', 'Nohavice', 'Lem dole')];
  if (k === 'scarf') return tube ? [] : [P('telo', 'Šál', null)];
  if (k === 'shawl') return [P('telo', 'Šatka', null)];
  if (k === 'hat') return [P('telo', 'Čiapka', 'Okraj', !tube)];
  if (k === 'brim') return tube ? [] : [P('telo', 'Hlava klobúka', null)];
  if (k === 'cap') return [P('telo', 'Šiltovka', 'Lem okolo hlavy', !tube)];
  if (k === 'bag')
    return [
      P('telo', 'Taška', 'Horný okraj'),
      ...(o.gus === 'y' ? [P('bok', 'Bočnice', 'Horný okraj')] : []),
    ];
  return [
    P('telo', k === 'foot' ? 'Ponožka' : 'Rukavica', k === 'foot' ? 'Horný lem' : 'Lem', false),
  ];
}
export const twoBeds = (st: Project) => st.mach === 'sk280' || !!st.two155;
/* lem dielu: vlastný, inak ten, ktorý je zvolený pre všetky */
export const hemOf = (st: Project, id: string) =>
  hemFix((st.hm || {})[id] || st.opt.hem, twoBeds(st));
export const mainPat = (st: Project) => onBeds(st.opt.pat || 'st', twoBeds(st));
/* vzory na diele zdola nahor: [{p}, {y, p}, …] */
export function zonesOf(st: Project, id: string): ZoneSetting[] {
  const two = twoBeds(st),
    m = mainPat(st),
    l = (st.zo || {})[id] || [],
    a = [{ y: 0, p: l[0] && l[0].p ? onBeds(l[0].p, two) : m }];
  return a.concat(
    l
      .slice(1)
      .filter((q: ZoneSetting) => typeof q.y === 'number' && isFinite(q.y) && q.y > 0)
      .map((q: ZoneSetting) => ({ y: q.y, p: q.p ? onBeds(q.p, two) : m }))
      .sort((x, y) => x.y - y.y),
  );
}
