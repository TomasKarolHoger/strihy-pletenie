import type { StitchPattern } from './types';
import { clamp } from './math';

/* ===== Vzory pletenín =====
   a×b je líce × rub. ks, kr: o koľko je vzor hustejší ako hladká pletenina na šírku a na výšku; je to len odhad, kým nie je vlastná vzorka.
   pos: koľko očiek nesie jedna ihla šírky. */
export const PATS = [
  'st',
  'rib11',
  'rib22',
  'rib3x3',
  'rib4x2',
  'half',
  'full',
  'all',
  'mock1x1',
  'mock',
  'mock3x1',
  'lat1x1',
  'lat2x2',
  'lat3x3',
  'lat4x2',
];
export const PCACHE: Record<string, StitchPattern> = {};
export function pat(id: string): StitchPattern {
  if (PCACHE[id]) return PCACHE[id];
  const m = /^(rib|lat|mock)(\d{1,2})x(\d{1,2})$/.exec(
    ({ rib11: 'rib1x1', rib22: 'rib2x2', mock: 'mock2x1' } as Record<string, string>)[id] || id,
  );
  let P: StitchPattern;
  if (m) {
    const k = m[1] as 'rib' | 'lat' | 'mock',
      a = clamp(+m[2], 1, 20),
      b = clamp(+m[3], 1, 20),
      bal = (2 * Math.min(a, b)) / (a + b),
      x = a + '×' + b;
    P =
      k === 'rib'
        ? ({
            l: 'Patent ' + x,
            n: 'patent ' + x,
            v: 'patente ' + x,
            ac: 'patent ' + x,
            beds: 2,
            ks: a === 1 && b === 1 ? 1.2 : 1 + 0.25 * bal,
            kr: 1,
            pos: 1,
          } as StitchPattern)
        : k === 'lat'
          ? ({
              l: 'Ručne prehodený patent ' + x,
              n: 'ručne prehodený patent ' + x,
              v: 'ručne prehodenom patente ' + x,
              ac: 'ručne prehodený patent ' + x,
              beds: 1,
              ks: 1 + 0.2 * bal,
              kr: 1,
              pos: 1,
            } as StitchPattern)
          : ({
              l: 'Falošný patent ' + x,
              n: 'falošný patent ' + x,
              v: 'falošnom patente ' + x,
              ac: 'falošný patent ' + x,
              beds: 1,
              ks: (a + b) / (a + 0.3 * b),
              kr: 1,
              pos: a / (a + b),
            } as StitchPattern);
    Object.assign(P, { kind: k, a, b });
  } else
    P = ((
      {
        half: {
          kind: 'half',
          l: 'Poloanglický patent',
          n: 'poloanglický patent',
          v: 'poloanglickom patente',
          ac: 'poloanglický patent',
          beds: 2,
          ks: 1,
          kr: 1.35,
          pos: 1,
          a: 1,
          b: 1,
        },
        full: {
          kind: 'full',
          l: 'Anglický patent',
          n: 'anglický patent',
          v: 'anglickom patente',
          ac: 'anglický patent',
          beds: 2,
          ks: 0.9,
          kr: 1.75,
          pos: 1,
          a: 1,
          b: 1,
        },
        all: {
          kind: 'all',
          l: 'Plný patent',
          n: 'plný patent',
          v: 'plnom patente',
          ac: 'plný patent',
          beds: 2,
          ks: 0.9,
          kr: 1,
          pos: 2,
          a: 1,
          b: 1,
        },
      } as Record<string, Omit<StitchPattern, 'id'>>
    )[id] as StitchPattern) || {
      kind: 'st',
      l: 'Hladká pletenina',
      n: 'hladká pletenina',
      v: 'hladkej pletenine',
      ac: 'hladkú pleteninu',
      beds: 1,
      ks: 1,
      kr: 1,
      pos: 1,
      a: 1,
      b: 0,
    };
  P.id = P.kind === 'st' ? 'st' : id;
  return (PCACHE[id] = P);
}
export const isPat = (id: string) =>
  typeof id === 'string' &&
  (PATS.includes(id) || /^(rib|lat|mock)([1-9]|1\d|20)x([1-9]|1\d|20)$/.test(id));
/* vzor, ktorý sa na danom stroji dá upliesť; bez druhého lôžka sa patent prehadzuje ručne */
export const onBeds = (id: string, two: boolean) => {
  if (!isPat(id)) return 'st';
  const P = pat(id);
  return two || P.beds === 1 ? id : P.kind === 'rib' ? 'lat' + P.a + 'x' + P.b : 'st';
};

/* ===== Lemy ===== */
export const HEMX: Record<string, { l: string; n: string }> = {
  dbl: { l: 'Dvojitý lem', n: 'dvojitý lem' },
  roll: { l: 'Bez lemu, okraj sa roluje', n: 'bez lemu' },
};
export const hemInfo = (t: string) => HEMX[t] || pat(t);
export const isRib = (t: string) =>
  !HEMX[t] &&
  !['st', 'mock'].includes(pat(t).kind); /* jednoduchý lem v patente, ostatné lemy sú dvojité */
export const hemOk = (t: string, two: boolean) =>
  t in HEMX || (isPat(t) && t !== 'st' && (two || pat(t).beds === 1));
export const hemFix = (t: string, two: boolean) => (hemOk(t, two) ? t : two ? 'rib11' : 'dbl');
