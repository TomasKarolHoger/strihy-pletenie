/* Types of the pattern engine. Property names follow the original tool. */

export type Group = 'd' | 'p' | 'k';
export type MachineId = 'sk155' | 'sk280';
export type Side = 'L' | 'R' | 'B' | 'RL' | 'LR';
export type How =
  'dec' | 'bo' | 'hold' | 'wy' | 'red' | 'inc' | 'co' | 'ret' | 'add' | 'mark' | 'note' | 'pat';

export interface SwatchGauge {
  mode: string;
  s10: number;
  r10: number;
  s1: number;
  r1: number;
  ms: number;
  mw: number;
  mr: number;
  mh: number;
  rib: number | null;
}

export interface Yarn {
  name: string;
  kind: string;
  m100: number;
  ply: number;
  tens: string;
  wt: number;
  ww: number;
  wh: number;
}

export interface Options {
  con: string;
  neck: string;
  hem: string;
  fit: string;
  sh: string;
  dec: string;
  way: string;
  seam: boolean;
  crown: string;
  fold: boolean;
  layer: string;
  skirt: string;
  panels: number | string;
  pat: string;
  keep: string;
  sls: string;
  sll: string;
  slm: string;
  body: string;
  dl: string;
  leg: string;
  lsh: string;
  lp: string;
  swim: string;
  stop: string;
  shw: string;
  cap: string;
  dbl: boolean;
  gus: string;
  flap: string;
  hnd: string;
}

/** A pattern band of one part: pattern id and the height in cm where it starts. */
export interface ZoneSetting {
  y: number;
  p: string;
}

/** Everything the user enters for one project. */
export interface Project {
  g: string;
  mach: MachineId;
  two155: boolean;
  gaUser: boolean;
  gaEst: boolean;
  ga: SwatchGauge;
  yarn: Yarn;
  grp: Group | 'v';
  vb: Group;
  size: string;
  sizes: Record<string, string>;
  own: Record<Group, Record<string, number>>;
  over: Record<string, number>;
  opt: Options;
  hm: Record<string, string>;
  zo: Record<string, ZoneSetting[]>;
  pg: Record<string, { s10?: number; r10?: number }>;
  col: string;
}

/** Stitches and rows per cm. */
export interface Gauge {
  s: number;
  r: number;
}
export interface MainGauge extends Gauge {
  ok: boolean;
}
export interface PatternGauge extends Gauge {
  os: boolean;
  or: boolean;
}

export interface Machine {
  name: string;
  needles: number;
  pitch: number;
  card: number;
  bed2: string;
}

export type StitchKind = 'st' | 'rib' | 'lat' | 'mock' | 'half' | 'full' | 'all';

export interface StitchPattern {
  id: string;
  kind: StitchKind;
  l: string;
  n: string;
  v: string;
  ac: string;
  beds: number;
  ks: number;
  kr: number;
  pos: number;
  a: number;
  b: number;
}

/** A shaping action at one row counter value. */
export interface ShapeEvent {
  r: number;
  n: number;
  how: How;
  side?: Side;
  z?: string;
  /* pattern change */
  p?: string;
  q?: string;
  dl?: number;
  dr?: number;
  n0?: number;
  n1?: number;
  /* decreases spread over the whole width */
  to?: number;
  t?: number | string;
  late?: boolean;
}

/** A step of the increase/decrease plan: row offset and number of stitches. */
export interface Step {
  o: number;
  n: number;
}
export type Plan = (n: number, rows: number, leg: number) => Step[];

export interface SectionEnd {
  how: string;
  n: number;
  all?: boolean;
  z?: string;
  sh?: number;
  nn?: number;
  half?: boolean;
  cm?: number;
}

export interface Split {
  c: number;
  half?: boolean;
  v?: boolean;
  hold?: boolean;
}

/** A continuous piece of knitting with its own row counter. */
export interface Section {
  title: string;
  rc0: number;
  rc1: number;
  x0: number;
  x1: number;
  car: string;
  p0?: string;
  ev: ShapeEvent[];
  end?: SectionEnd;
  kind?: 'hem';
  type?: string;
  cm?: number;
  half?: number | boolean;
  tube?: boolean;
  N?: number;
  cast?: boolean;
  top?: boolean;
  next?: string;
  prev?: string;
  k?: number;
  mirror?: boolean;
  split?: Split;
  cap?: number;
  cup?: boolean;
  short?: string;
  wedge?: boolean;
  rep?: number;
  pick?: boolean;
  max?: number;
}

/** A pattern band converted to rows. */
export interface Band {
  y: number;
  p: string;
  r: number;
  s: number;
  r0: number;
}

/** Pattern bands of one part and the conversion between cm and rows. */
export interface Zones {
  id: string;
  z: Band[];
  H: number;
  T: number;
  s(row: number): number;
  r(row: number): number;
  p(row: number): string;
  next(row: number): number | null;
  starts(row: number): boolean;
  R(y: number): number;
  span(y: number, d: number): number;
  dn(row: number, d: number): number;
  cm(a: number, b: number): number;
  dodge(X: number | null | undefined, A?: number): void;
}

/** One edge of a part: n is the number of stitches from the centre. */
export interface Edge {
  P: Zones;
  r: number;
  n: number;
  n0: number;
  se: number;
  inner: boolean;
  ev: ShapeEvent[];
  J: Map<number, number>;
  at: ((row: number) => number) | null;
}

export interface Piece {
  id: string;
  name: string;
  qty: number;
  secs: Section[];
  w: number;
  h: number;
  note?: string;
  pair?: string;
  band?: boolean;
  len?: number;
  max?: number;
}

export interface Warning {
  t: 'e' | 'w' | 'i';
  m: string;
  p?: string;
}

/** Measurements in cm, by the keys used in the measurement fields. */
export type Measures = Record<MeasureKey, number>;
export type MeasureKey =
  | 'B'
  | 'H'
  | 'W'
  | 'ad'
  | 'ah'
  | 'an'
  | 'arm'
  | 'bh'
  | 'bk'
  | 'br'
  | 'bw'
  | 'bx'
  | 'cr'
  | 'cs'
  | 'cw'
  | 'd'
  | 'ease'
  | 'el'
  | 'elu'
  | 'elw'
  | 'ely'
  | 'fl'
  | 'foot'
  | 'footC'
  | 'fr'
  | 'gh'
  | 'h'
  | 'hand'
  | 'handL'
  | 'hc'
  | 'hd'
  | 'head'
  | 'hemw'
  | 'hgt'
  | 'hh'
  | 'hp'
  | 'hpw'
  | 'ht'
  | 'il'
  | 'ins'
  | 'kh'
  | 'kn'
  | 'knw'
  | 'kny'
  | 'kw'
  | 'l'
  | 'leg'
  | 'len'
  | 'ly'
  | 'nb'
  | 'nbh'
  | 'nd'
  | 'nw'
  | 'pd'
  | 'pw'
  | 'rise'
  | 'rs'
  | 'sb'
  | 'sc'
  | 'sh'
  | 'sl'
  | 'slu'
  | 'st'
  | 'sw'
  | 'tb'
  | 'tc'
  | 'th'
  | 'tk'
  | 'tl'
  | 'tor'
  | 'tw'
  | 'ua'
  | 'up'
  | 'v'
  | 'w'
  | 'wb'
  | 'wr'
  | 'wst'
  | 'wt'
  | 'wy'
  | 'xb'
  | 'cb'
  | 'ual'
  | 'slup';

/** Body measurements derived from a ready-made size. */
export type BodyKey =
  | 'ht'
  | 'B'
  | 'W'
  | 'H'
  | 'head'
  | 'cb'
  | 'xb'
  | 'ual'
  | 'ua'
  | 'ad'
  | 'bl'
  | 'len'
  | 'neck'
  | 'nd'
  | 'slope'
  | 'wr'
  | 'hipd'
  | 'skirt'
  | 'nb'
  | 'hand'
  | 'handL'
  | 'wy'
  | 'elb'
  | 'th'
  | 'kn'
  | 'an'
  | 'ins'
  | 'rise'
  | 'cross';
export type Body = Record<BodyKey, number> & { dl: Record<string, number> };

export interface Field {
  k: string;
  l: string;
  d: number;
  v: number;
  edited: boolean;
  body?: boolean;
  g?: string;
  min?: number;
  neg?: boolean;
}

export interface Fields {
  list: Field[];
  v: Measures;
  grp: Group;
  own?: boolean;
}

export interface PartDef {
  id: string;
  l: string;
  hem: string | null | false;
  zones: boolean;
  band?: boolean;
}

/** Shared context of one calculation. */
export interface Context {
  st: Project;
  g: MainGauge;
  M: Machine;
  two: boolean;
  tube: boolean;
  main: string;
  gp: (id: string) => PatternGauge;
  warn: Warning[];
  info: { cap?: number; ring?: number };
  fin: string[];
  keep: boolean;
  hold: boolean;
  se: number;
  v: Measures;
  body: { head?: number };
  zo: (id: string) => ZoneSetting[];
  hem: (id: string) => string;
  band: (id: string) => string;
  once: (key: string, warning: Warning) => void;
}

export interface Neck {
  c: number;
  e: Edge;
}

/** Settings of the front or back of a top. */
export interface TrunkSpec {
  w: number;
  hemw: number;
  len: number;
  con: string;
  sh: number;
  ad: number;
  nw: number;
  bx: number;
  lower: (e: Edge, P: Zones, A: number) => void;
  hem: string;
  hh: number;
  deep: (P: Zones, T: number, A: number) => number;
  /* filled in by trunk() */
  P: Zones;
  T: number;
  X: number;
  A: number;
  Rsh: number;
  Nn: number;
  Ssh: number;
  a: number;
  e: Edge;
  last: number;
  id: string;
  nn: (row: number) => number;
  aCm: number;
  arm: number;
  high: number;
  ahigh: number;
  end: SectionEnd;
}
export type Trunk = TrunkSpec;

export type TrunkInput = Pick<
  TrunkSpec,
  'w' | 'hemw' | 'len' | 'con' | 'sh' | 'ad' | 'nw' | 'bx' | 'lower' | 'hem' | 'hh' | 'deep'
>;

export interface HemOptions {
  x0?: number;
  title?: string;
  tube?: boolean;
  cast?: boolean;
  top?: boolean;
  next?: string;
  prev?: string;
}

/** Widths and shares of one trouser leg. */
export interface LegWidths {
  bw: number;
  kn?: number;
  th: number;
  lz: string;
  rz: string;
  lf: number;
  rf: number;
  back?: string;
  note?: string;
}

export type FieldOptions = Partial<Omit<Field, 'k' | 'l' | 'd' | 'v' | 'edited'>>;
export type AddField = (k: MeasureKey, l: string, def: number, x?: FieldOptions) => number;

/** One counter value of a simulated section. */
export interface SimRow {
  rc: number;
  it: ShapeEvent[];
  l: number;
  r: number;
  l0: number;
  r0: number;
  n: number;
}

/** Repeated actions merged into one instruction step. */
export interface Run extends ShapeEvent {
  r0: number;
  last: number;
  step: number;
  times: number;
  at: number[];
  alt?: number[];
}

export interface ShapeTag {
  z: string;
  how?: (n: number) => How;
  up?: boolean;
}

export type Kind =
  | 'top'
  | 'skirt'
  | 'pants'
  | 'swim'
  | 'hat'
  | 'brim'
  | 'cap'
  | 'scarf'
  | 'shawl'
  | 'hand'
  | 'foot'
  | 'bag';

/** One line of the written instructions. */
export interface Instruction {
  a: number;
  b: number;
  t: string;
  plain?: boolean;
  end?: boolean;
  at?: number[] | null;
  on?: number[];
  left?: number | null;
  swap?: boolean;
  work?: boolean;
}

export interface TorsoOptions {
  title?: string;
  p?: Partial<Piece>;
}
