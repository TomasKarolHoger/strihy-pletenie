/*
 * What single kinds of yarn are spun of: plies, the fibres in them and the loose ones around.
 */
import type { Yarn } from '../pattern';

/** How a yarn is spun and what its fibres are like. */
export interface Spin {
  plies: number;
  /** Turns of the plies in one width of a stitch. */
  twist: number;
  /** Fibres in the whole yarn which are drawn. */
  fibres: number;
  /** Thickness of a fibre, 1 is a fine one. */
  coarse: number;
  /** How much the fibres wander out of line. */
  loose: number;
  /** Waves on the fibre. */
  crimp: number;
  /** Difference in the shade of single fibres. */
  mix: number;
  /** Thick and thin places. */
  slub: number;
  /** Differences between stitches. */
  uneven: number;
  /** Gloss and how sharp it is. */
  shine: number;
  gloss: number;
  /** Thickness of the spun core against the whole yarn. */
  core: number;
  /** Loose fibres on one stitch, their length in stitches, their waves and how well they are seen. */
  halo: number;
  reach: number;
  curl: number;
  veil: number;
}

const MERINO: Spin = {
  plies: 4,
  twist: 0.62,
  fibres: 84,
  coarse: 1,
  loose: 0.1,
  crimp: 0.12,
  mix: 0.1,
  slub: 0.03,
  uneven: 0.35,
  shine: 0.12,
  gloss: 14,
  core: 1,
  halo: 7,
  reach: 0.35,
  curl: 1,
  veil: 0.34,
};
const SPUN: Record<string, Spin> = {
  Merino: MERINO,
  /* carded wool of two plies: fibres lie in all directions, short ends stick out */
  Vlna: {
    ...MERINO,
    plies: 2,
    twist: 0.42,
    fibres: 74,
    coarse: 1.5,
    loose: 0.42,
    crimp: 0.5,
    mix: 0.3,
    slub: 0.16,
    uneven: 0.6,
    shine: 0.05,
    gloss: 8,
    halo: 26,
    reach: 0.5,
    curl: 1.6,
    veil: 0.5,
  },
  /* long smooth fibres, softly spun, with a silky veil */
  Alpaka: {
    ...MERINO,
    plies: 2,
    twist: 0.3,
    fibres: 84,
    coarse: 0.9,
    loose: 0.24,
    crimp: 0.05,
    mix: 0.16,
    slub: 0.05,
    uneven: 0.5,
    shine: 0.3,
    gloss: 9,
    halo: 20,
    reach: 1.05,
    curl: 0.45,
    veil: 0.5,
  },
  /* a thin core, most of the yarn is a brushed cloud of long lustrous hair */
  Mohér: {
    ...MERINO,
    plies: 2,
    twist: 0.5,
    fibres: 46,
    coarse: 1,
    loose: 0.5,
    crimp: 0.2,
    mix: 0.2,
    slub: 0.12,
    uneven: 0.9,
    shine: 0.4,
    gloss: 10,
    core: 0.56,
    halo: 153,
    reach: 1.7,
    curl: 0.9,
    veil: 0.69,
  },
  /* many hard-twisted plies, no hair */
  Bavlna: {
    ...MERINO,
    plies: 5,
    twist: 0.85,
    fibres: 80,
    coarse: 0.9,
    loose: 0.03,
    crimp: 0,
    mix: 0.06,
    slub: 0,
    uneven: 0.22,
    shine: 0.1,
    gloss: 20,
    halo: 0.25,
    reach: 0.2,
    veil: 0.25,
  },
  /* endless filaments, heavy and glossy */
  Bambus: {
    ...MERINO,
    plies: 3,
    twist: 0.4,
    fibres: 100,
    coarse: 0.75,
    loose: 0.02,
    crimp: 0,
    mix: 0.05,
    slub: 0,
    uneven: 0.2,
    shine: 0.95,
    gloss: 22,
    halo: 0,
    reach: 0,
  },
  /* one stiff strand with thick and thin places and straight splinters */
  Ľan: {
    ...MERINO,
    plies: 1,
    twist: 0.3,
    fibres: 58,
    coarse: 1.9,
    loose: 0.16,
    crimp: 0,
    mix: 0.36,
    slub: 0.28,
    uneven: 0.55,
    shine: 0.3,
    gloss: 12,
    core: 0.92,
    halo: 2.2,
    reach: 0.5,
    curl: 0.15,
    veil: 0.5,
  },
  /* bulky and even, with a short fuzz all over */
  Akryl: {
    ...MERINO,
    plies: 3,
    twist: 0.45,
    fibres: 78,
    coarse: 1.25,
    loose: 0.16,
    crimp: 0.3,
    mix: 0.04,
    slub: 0,
    uneven: 0.15,
    shine: 0.26,
    gloss: 11,
    halo: 16,
    reach: 0.24,
    curl: 2.2,
    veil: 0.4,
  },
  'Zmes s vlnou': {
    ...MERINO,
    plies: 3,
    twist: 0.5,
    coarse: 1.25,
    loose: 0.24,
    crimp: 0.3,
    mix: 0.17,
    slub: 0.06,
    uneven: 0.5,
    halo: 16,
    reach: 0.4,
    curl: 1.4,
    veil: 0.42,
  },
  'Zmes s bavlnou': {
    ...MERINO,
    plies: 4,
    twist: 0.7,
    coarse: 1,
    loose: 0.07,
    crimp: 0.08,
    mix: 0.18,
    slub: 0.02,
    uneven: 0.3,
    halo: 4,
    reach: 0.28,
  },
};
/** Ends held together lie beside each other, so there are more plies which turn less. */
export const spinOf = (yarn: Yarn): Spin => {
  const spin = SPUN[yarn.kind] ?? MERINO;
  return yarn.ply > 1
    ? { ...spin, plies: Math.min(6, spin.plies + yarn.ply - 1), twist: spin.twist * 0.55 }
    : spin;
};
/**
 * Radius of the yarn in widths of a stitch. A thick yarn in a dense swatch fills the fabric,
 * a thin one in a loose swatch leaves holes.
 */
export const strandOf = (yarn: Yarn, stitchesPerCm: number) => {
  if (!(yarn.m100 > 0)) return 0.235;
  /* millimetres, from the weight of the yarn and the usual density of a spun thread */
  const across = Math.sqrt(((4e5 / yarn.m100) * (yarn.ply || 1)) / (Math.PI * 300));
  return Math.max(0.14, Math.min(0.27, 0.235 * Math.pow((across * stitchesPerCm) / 2.8, 0.75)));
};

const hash = (x: number, y: number, s = 0) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 1, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export const random = hash;

/** The colour of the yarn under a light: in the shadow it is deeper, not grey. */
export const shaded = (base: number[], l: number) =>
  base.map((b) =>
    l < 1 ? l * Math.pow(b, 1 + 0.4 * (1 - l)) : b + (1 - b) * Math.min(1, (l - 1) * 0.6),
  );
export const rgb = (color: string) =>
  [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16) / 255);
