/* ===== Texty ===== */
export const pl = (n: number, a: string, b: string, c: string) =>
  n + ' ' + (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
export const fmt = (x: number, d = 1) =>
  (Math.round(x * 10 ** d) / 10 ** d).toString().replace('.', ',');
export const och = (n: number) => pl(n, 'očko', 'očká', 'očiek'),
  ria = (n: number) => pl(n, 'riadok', 'riadky', 'riadkov'),
  ihl = (n: number) => pl(n, 'ihlu', 'ihly', 'ihiel');
export const rc3 = (n: number) => String(n).padStart(3, '0');
export const jeOch = (n: number) => (n >= 2 && n <= 4 ? 'sú ' : 'je ') + och(n),
  vsetky = (n: number) => (n >= 2 && n <= 4 ? 'všetky ' : 'všetkých ') + och(n),
  zvysne = (n: number) => (n <= 4 ? 'vyšné ' : 'vyšných ') + och(n);
export const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const KAZDE: Record<number, string> = {
    2: 'druhé',
    3: 'tretie',
    4: 'štvrté',
    5: 'piate',
    6: 'šieste',
  },
  KAZDU: Record<number, string> = { 2: 'druhú', 3: 'tretiu', 4: 'štvrtú', 5: 'piatu', 6: 'šiestu' };
