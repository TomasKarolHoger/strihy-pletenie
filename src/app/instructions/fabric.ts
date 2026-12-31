/*
 * A piece the way it comes off the machine, every stitch on its own needle. The rows are knitted
 * one after another by the instructions: decreased stitches are taken in two stitches from the
 * edge, so the outer columns lean with it, bound off ones end in a flat chain and the sides curl
 * away from the eye. Then the thread is led through the stitches, to and fro as the carriage goes.
 */
import { flat, pat, widthAt } from '../pattern';
import type { PatternGauge, Section, Yarn } from '../pattern';
import type { OutlinePart } from './drawing';
import { random, spinOf, strandOf } from './yarn-fibres';
import { spin } from './yarn-gl';
import type { Thread } from './yarn-gl';

export interface Cloth {
  yarn: Yarn;
  color: string;
  gauge: (id: string) => PatternGauge;
  /** Pixels in a centimetre, across and up. */
  sc: number;
  sy: number;
  /** The most pixels of the picture in one of the drawing. */
  res: number;
}
/** A picture of a knitted section, all the sizes are in centimetres. */
export interface Swatch {
  picture: OffscreenCanvas;
  /** From the middle of the bed to the left side, from the start of the piece to the top. */
  x: number;
  top: number;
  w: number;
  h: number;
  /** Size of the stitches in every patch. */
  grid: Grid[];
}
export interface Grid {
  x0: number;
  w: number;
  h: number;
  y0: number;
  y1: number;
  ribbed: boolean;
}

/* one column of stitches, from its first row to the last one */
interface Wale {
  id: number;
  from: number;
  /** Needles in the single rows. */
  at: number[];
  x: number[];
  start: 'on' | 'cast' | 'new';
  end: 'on' | 'chain' | 'loop' | 'taken';
  into?: Wale;
  /** Row in which it became the edge after others were bound off beside it. */
  bare: [number, boolean][];
}
interface Row {
  patch: number;
  /** Bottom of the row in centimetres. */
  y: number;
  wales: Wale[];
}
interface Bed {
  id: string;
  x0: number;
  /** Centimetres of a stitch and of a drawn row. */
  w: number;
  h: number;
  sub: number;
  a: number;
  b: number;
  r: number;
  y0: number;
  y1: number;
}
interface Cell {
  /** Middle of the stitch and how far it leans to the next row, in centimetres. */
  x: number;
  lean: number;
  bed: number;
  /** Place in the pattern, the number of the stitch and its row. */
  k: number;
  m: number;
  v: number;
  tall: number;
  bottom: boolean;
  /** Its end is under a chain. */
  tied: boolean;
  /** Taken in with its neighbour, it lies behind it. */
  back: boolean;
}
interface Chain {
  path: [number, number][];
  links: number;
  bed: number;
}

/** Stitches which are moved together with a transfer tool, for a decrease and an increase. */
const MOVED = 3;
const MOVED_OUT = 2;

/* rows of the section as they are knitted, with the needles which work in each of them */
function knit(part: OutlinePart, beds: Bed[], per: number[]) {
  const s = part.s,
    rows: Row[] = [],
    done: Wale[] = [],
    gathers: [number, number][] = [];
  let id = 0;
  const wale = (from: number, start: Wale['start']): Wale => ({
      id: id++,
      from,
      at: [],
      x: [],
      start,
      end: 'on',
      bare: [],
    }),
    many = (n: number, from: number, start: Wale['start']) =>
      Array.from({ length: Math.max(0, n) }, () => wale(from, start));
  let l = s.x0,
    wales = many(s.x1 - s.x0, 0, 'on');
  const out = (list: Wale[], end: Wale['end'], into?: Wale) => {
    for (const w of list) {
      w.end = end;
      w.into = into;
      if (w.at.length) done.push(w);
    }
  };
  const events = s.kind === 'hem' ? [] : flat(s.ev);
  let next = 0,
    v = 0;
  beds.forEach((bed, patch) => {
    const n = Math.max(1, Math.round((bed.y1 - bed.y0) / bed.h));
    for (let q = 0; q < n; q++, v++) {
      const y = bed.y0 + q * bed.h,
        /* changes are made when the counter shows their row, before the next one is knitted */
        now = y + 0.5 * bed.h * per[patch];
      for (; next < events.length; next++) {
        const e = events[next];
        if (e.how === 'pat') {
          if (part.Y(e.r) > y + 1e-6) break;
          out(wales, 'on');
          l += e.dl!;
          wales = many(wales.length - e.dl! + e.dr!, v, 'on');
          continue;
        }
        if (part.Y(e.r) > now) break;
        const count = e.n || 0;
        if (e.how === 'red' || e.how === 'add') {
          /* stitches changed along the whole row: it is hung anew on other needles */
          const was = wales.length,
            more = e.how === 'add' ? count : -count;
          out(wales, 'on');
          wales = many(was + more, v, 'on');
          l -= more > 0 ? Math.floor(count / 2) : -Math.floor(count / 2);
          gathers.push([v, Math.sqrt(wales.length / was)]);
          continue;
        }
        for (const side of ['L', 'R'] as const) {
          if (e.side === (side === 'L' ? 'R' : 'L')) continue;
          const left = side === 'L';
          if (e.how === 'dec')
            for (let k = 0; k < count && wales.length > 1; k++) {
              const at = Math.min(MOVED, Math.floor((wales.length - 1) / 2)),
                [gone] = wales.splice(left ? at : wales.length - 1 - at, 1);
              out(
                [gone],
                'taken',
                wales[left ? Math.max(0, at - 1) : wales.length - at] ?? wales[0],
              );
            }
          else if (e.how === 'inc')
            for (let k = 0; k < count; k++) {
              const at = Math.min(MOVED_OUT, wales.length);
              wales.splice(left ? at : wales.length - at, 0, wale(v, 'new'));
            }
          else if (e.how === 'bo' || e.how === 'hold' || e.how === 'wy') {
            out(
              left
                ? wales.splice(0, count)
                : wales.splice(Math.max(0, wales.length - count), count),
              e.how === 'bo' ? 'chain' : 'loop',
            );
            for (const w of left ? wales.slice(0, 7) : wales.slice(-7)) w.bare.push([v, left]);
          } else if (e.how === 'co' || e.how === 'ret') {
            const more = many(count, v, e.how === 'co' ? 'cast' : 'on');
            wales = left ? [...more, ...wales] : [...wales, ...more];
          } else continue;
          if (left) l += ['inc', 'co', 'ret'].includes(e.how) ? -count : count;
        }
      }
      wales.forEach((w, k) => w.at.push(l + k));
      rows.push({ patch, y, wales: [...wales] });
    }
  });
  out(wales, 'on');
  return { rows, wales: done, gathers };
}

/* slow bends, a piece is never quite straight */
const sway = (y: number, s: number) => {
  const at = Math.floor(y),
    t = y - at,
    f = t * t * (3 - 2 * t);
  return (random(at, s, 51) * (1 - f) + random(at + 1, s, 51) * f - 0.5) * 2;
};

const covers = (parts: OutlinePart[], i: number, up: boolean, gauge: Cloth['gauge']) =>
  parts
    .filter((_, k) => k !== i)
    .map((q) => {
      if (up && q.s.kind !== 'hem') {
        /* stitches bound off before the first row do not go on */
        const { l, r } = widthAt(q.s, q.s.rc0),
          w = 1 / gauge(q.patches[0].id).s;
        return [l * w, r * w, q.y0] as const;
      }
      const t = q.patches[up ? 0 : q.patches.length - 1],
        end = (a: number[][]) => a[up ? 0 : a.length - 1][0];
      return [end(t.L), end(t.R), up ? q.y0 : q.y1] as const;
    });

/* corners cut off twice, a chain does not break */
const round = (line: [number, number][]) => {
  for (let k = 0; k < 2; k++)
    line = [
      line[0],
      ...line.slice(1).flatMap(([x, y], n): [number, number][] => {
        const [a, b] = line[n];
        return [
          [a + (x - a) * 0.25, b + (y - b) * 0.25],
          [a + (x - a) * 0.75, b + (y - b) * 0.75],
        ];
      }),
      line[line.length - 1],
    ];
  return line;
};

type Plan = ReturnType<typeof plan>;
function plan(parts: OutlinePart[], i: number, { yarn, gauge, sc, sy }: Cloth) {
  const part = parts[i],
    s: Section = part.s,
    /* a very long piece is drawn shorter than it is, then a row stands for more of them */
    short = Math.max(1, Math.round(sc / sy)),
    per: number[] = [],
    beds = part.patches.map((t): Bed => {
      const P = pat(t.id),
        g = gauge(t.id),
        /* with tuck stitches only every second row is seen on the face */
        rows = (P.kind === 'full' || P.kind === 'half' ? 2 : 1) * short,
        plain = P.kind === 'st',
        both = P.kind === 'all',
        n = Math.max(1, Math.round(((t.y1 - t.y0) * g.r) / rows));
      per.push(1 / rows);
      return {
        id: t.id,
        /* a rib goes on over the same needles through the whole piece */
        x0: parts[0].s.x0,
        /* a hem is as wide as the stitches it is joined to */
        w: t.hem ? (t.R[0][0] - t.L[0][0]) / (s.x1 - s.x0) : 1 / g.s,
        h: (t.y1 - t.y0) / n,
        sub: both ? 2 : 1,
        a: plain || both ? 1 : P.a,
        b: plain ? 0 : both ? 1 : P.b,
        r: Math.round(strandOf(yarn, g.s) * 100) / 100,
        y0: t.y0,
        y1: t.y1,
      };
    }),
    { rows, wales, gathers } = knit(part, beds, per);

  /*
   * A moved column does not jump, it leans over a few rows. It leans in before a decrease and out
   * after an increase, so the stitches are crowded there and no hole opens.
   */
  const REACH = 9,
    middle = (part.s.x0 + part.s.x1) / 2;
  for (const w of wales) {
    w.x = [...w.at];
    const steps: [number, number][] = [];
    for (let k = 1; k < w.at.length; k++)
      if (w.at[k] !== w.at[k - 1]) steps.push([k, w.at[k] - w.at[k - 1]]);
    steps.forEach(([k, step], n) => {
      const inward = step > 0 === w.at[k] < middle,
        other = inward ? steps[n - 1] : steps[n + 1],
        /* one after another they make an even slope */
        walls = w.bare.filter(([v, left]) => left === step > 0 && v <= k + w.from),
        room = inward && walls.length ? k + w.from - walls[walls.length - 1][0] + 1 : REACH,
        far = Math.min(REACH, room, other ? Math.abs(other[0] - k) : REACH);
      for (let q = 1; q < far; q++) {
        const at = inward ? k - q : k + q - 1;
        if (at >= 0 && at < w.x.length) w.x[at] += (inward ? step : -step) * (1 - q / far);
      }
    });
  }
  const xOf = (w: Wale, v: number) => w.x[Math.max(0, Math.min(w.x.length - 1, v - w.from))];
  rows.forEach((row, v) => {
    const { wales: all } = row,
      n = all.length,
      outer = Math.min(MOVED, Math.floor(n / 2));
    for (const left of [true, false]) {
      const pick = (k: number) => all[left ? k : n - 1 - k],
        edge = pick(outer - 1);
      if (!edge) continue;
      const moved = edge.x[v - edge.from] - edge.at[v - edge.from],
        out = left ? -1 : 1,
        bend = 0.16 * sway(v / 7, left ? 1 : 2) + 0.07 * sway(v / 2.3, left ? 3 : 4);
      for (let k = 0; k < Math.min(n >> 1, outer + 4); k++) {
        const w = pick(k),
          at = v - w.from;
        /* neighbours give way a little */
        if (k >= outer) w.x[at] += moved * [0.62, 0.36, 0.17, 0.06][k - outer];
        w.x[at] += out * bend * Math.pow(0.72, k);
        /* the last column turns to the back */
        if (k === 0) w.x[at] -= out * 0.12;
      }
    }
  });

  /* where a whole row was gathered, the fabric narrows over a few rows on both sides */
  const EASE = 7;
  for (const [v, ratio] of gathers)
    for (let q = -EASE; q < EASE; q++) {
      const row = rows[v + q];
      if (!row?.wales.length) continue;
      const near = 1 - (q < 0 ? -q - 1 : q) / EASE,
        size = 1 + ((q < 0 ? ratio : 1 / ratio) - 1) * near * near,
        n = row.wales.length,
        mid = row.wales[0].at[v + q - row.wales[0].from] + (n - 1) / 2;
      for (const w of row.wales) {
        const at = v + q - w.from;
        w.x[at] = mid + (w.x[at] - mid) * size;
      }
    }

  const within = (list: ReturnType<typeof covers>, x: number, y: number) =>
      list.some(([p, q, at]) => Math.abs(at - y) < 0.05 && x > p - 0.02 && x < q + 0.02),
    tops = covers(parts, i, true, gauge),
    bottoms = covers(parts, i, false, gauge),
    first = part.patches[0],
    fold = !!first.hem && s.type !== 'roll' && ['st', 'mock'].includes(pat(first.id).kind),
    foldTop = fold && !!s.top,
    foldBottom = fold && !s.top,
    chained = s.split
      ? !s.split.hold
      : !['ret', 'retall', 'wyall', 'graft', 'gather', 'wedge', 'hold'].includes(s.end?.how ?? ''),
    lines: { y: number; bed: number; l: number; r: number; cells: Cell[] }[] = [],
    ends: { a: number; b: number; y: number; v: number; bed: number; cells: Cell[] }[] = [];

  rows.forEach((row, v) => {
    const bed = beds[row.patch],
      n = row.wales.length,
      cells: Cell[] = [],
      last = v === rows.length - 1,
      cm = (needle: number) => needle * bed.w;
    let run: (typeof ends)[0] | null = null;
    row.wales.forEach((w, k) => {
      const x = xOf(w, v),
        ending = v === w.from + w.at.length - 1,
        middle = cm(x + 0.5),
        up = ending && w.end === 'taken' && w.into ? w.into : w,
        /* a gathered row moves as a whole */
        most = up === w ? 5 : 1.3,
        same = !last && rows[v + 1].patch === row.patch,
        to = same ? (up === w && ending ? x : xOf(up, v + 1)) : x,
        open = last && !foldTop && !within(tops, middle, part.y1),
        chain = (ending && w.end === 'chain') || (open && chained),
        cell: Cell = {
          x: middle,
          lean: Math.max(-most, Math.min(most, to - x)) * bed.w,
          bed: row.patch,
          k: w.at[v - w.from] - bed.x0,
          m: w.id,
          v,
          tall: 1,
          tied: chain,
          back: ending && w.end === 'taken',
          bottom:
            v === w.from &&
            (w.start === 'cast' || (!v && !foldBottom && !within(bottoms, middle, part.y0))),
        };
      cells[k] = cell;
      if (chain) {
        run ??= { a: middle - bed.w / 2, b: 0, y: row.y + bed.h, v, bed: row.patch, cells: [] };
        run.b = middle + bed.w / 2;
        run.cells.push(cell);
      } else if (run) {
        ends.push(run);
        run = null;
      }
    });
    if (run) ends.push(run);
    lines.push({
      y: row.y,
      bed: row.patch,
      l: n ? cells[0].x - bed.w * 0.41 : 0,
      r: n ? cells[n - 1].x + bed.w * 0.41 : 0,
      cells,
    });
  });

  /* stitches bound off a few at a time make one slanted edge, not stairs */
  const chains: Chain[] = [];
  ends.sort((p, q) => p.a - q.a);
  while (ends.length) {
    const group = [ends.shift()!];
    for (;;) {
      const now = group[group.length - 1],
        bed = beds[now.bed],
        k = ends.findIndex(
          (e) => Math.abs(e.a - now.b) < 0.8 * bed.w && Math.abs(e.v - now.v) <= 4 && e.v !== now.v,
        );
      if (k < 0) break;
      /* the edge goes either up or down */
      if (group.length > 1 && (now.v - group[group.length - 2].v) * (ends[k].v - now.v) < 0) break;
      group.push(ends.splice(k, 1)[0]);
    }
    const bed = beds[group[0].bed],
      n = group.length - 1,
      end = group[n],
      /* a slope which starts on the first rows starts from the edge of the section below */
      foot = (e: (typeof ends)[0]) => (e.v <= 2 ? part.y0 : e.y - 0.6 * bed.h),
      line: [number, number][] = [
        [group[0].a, n && group[1].v > group[0].v ? foot(group[0]) : group[0].y],
        ...(n ? group : []).map((e): [number, number] => [(e.a + e.b) / 2, e.y]),
        [end.b, n && group[n - 1].v > end.v ? foot(end) : end.y],
      ],
      path = round(line).map(([x, y]): [number, number] => [
        x,
        y + 0.3 * Math.min(bed.h, 0.75 * bed.w),
      ]);
    const high = (x: number) => {
      for (let k = 1; k < path.length; k++)
        if (x <= path[k][0] || k === path.length - 1) {
          const [p, q] = [path[k - 1], path[k]];
          return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1);
        }
      return path[0][1];
    };
    /* the last stitches are pulled up to the chain */
    for (const e of group)
      for (const c of e.cells)
        c.tall = Math.max(0.5, Math.min(2.4, (high(c.x) - e.y + bed.h) / (1.5 * bed.h)));
    chains.push({ path, links: group.reduce((n, e) => n + e.cells.length, 0), bed: group[0].bed });
  }
  if (foldBottom || foldTop) {
    /* the other half of a folded hem goes on behind the fold */
    const from = lines[foldBottom ? 0 : lines.length - 1],
      bed = beds[from.bed],
      more = [1, 2].map((k) => ({
        ...from,
        y: from.y + k * (foldBottom ? -bed.h : bed.h),
        cells: from.cells.map((c) => ({ ...c, v: c.v + 1000 * k, lean: 0 })),
      }));
    if (foldBottom) lines.unshift(...more.reverse());
    else lines.push(...more);
  }
  return { beds, lines, chains, foldTop, foldBottom };
}

/* the way of the yarn through a stitch: across, up and towards the eye */
const LOOP = [
  [0.455, 0.14, -1.4],
  [0.45, 0.07, 0.3],
  [0.42, -0.05, 1.25],
  [0.345, -0.3, 1.35],
  [0.24, -0.62, 0.65],
  [0.175, -0.88, -0.2],
  [0.165, -1.15, -0.75],
  [0.3, -1.44, -1.2],
  [0.5, -1.53, -1.35],
  [0.7, -1.44, -1.2],
  [0.835, -1.15, -0.75],
  [0.825, -0.88, -0.2],
  [0.76, -0.62, 0.65],
  [0.655, -0.3, 1.35],
  [0.58, -0.05, 1.25],
  [0.55, 0.07, 0.3],
  [0.545, 0.14, -1.4],
] as const;

/* widths of the columns in a rib: the knit ones come together and hide a part of the purl ones */
const ribOf = (b: Bed) => {
  const kind = pat(b.id).kind,
    pull = !b.b ? 0 : kind === 'mock' ? 0.42 : b.a === 1 && b.b === 1 ? 0.55 : 0.42,
    wide = Array.from({ length: b.a + b.b }, (_, k) =>
      k < b.a ? 1 + (pull * b.b) / b.a : 1 - pull,
    ),
    from = wide.reduce<number[]>((s, x) => [...s, s[s.length - 1] + x], [0]);
  return { mock: kind === 'mock', tuck: kind === 'full' || kind === 'half', wide, from };
};

/* the thread of a section, in pixels of the drawing with y down */
function threadOf(
  { beds, lines, chains, foldTop, foldBottom }: Plan,
  part: OutlinePart,
  below: Plan | null,
  { yarn, color, sc, sy }: Cloth,
): Thread {
  const fibre = spinOf(yarn),
    main = beds[0],
    unit = Math.min(...beds.map((b) => b.w / b.sub)) * sc,
    points: number[] = [],
    tufts: number[] = [],
    /* a hem is folded round, not cut */
    bow = 0.5 * main.w * sc,
    foldAt = foldBottom ? -part.y0 * sy : foldTop ? -part.y1 * sy : 0,
    fold = foldBottom ? 1 : foldTop ? -1 : 0;
  let strand: number[][] = [];
  const cut = () => {
    if (strand.length > 1) {
      let s = 0;
      strand.forEach((p, k) => {
        const next = strand[k + 1],
          long = next ? Math.hypot(next[0] - p[0], next[1] - p[1], next[2] - p[2]) / unit : 0,
          put = (flag: number) => points.push(p[0], p[1], p[2], s, p[3], flag, p[4], long);
        /* the same twist, but smaller numbers */
        if (s > 400) s -= Math.floor(s * fibre.twist) / fibre.twist;
        if (!k) put(1);
        put(next ? p[5] : 1);
        if (!next) put(1);
        s += long;
      });
    }
    strand = [];
  };
  const add = (x: number, y: number, z: number, shade: number, R: number, flag: number) => {
    if (fold) {
      const over = fold * (y - foldAt) + bow;
      if (over > 0) {
        const turn = over / bow;
        y = foldAt + fold * (-bow + (bow + z) * Math.sin(turn));
        z = z * Math.cos(turn) - bow * (1 - Math.cos(turn));
      }
    }
    strand.push([x, y, z, shade, R, flag]);
  };
  /* one row, from the left; the carriage goes there and back */
  const lay = (line: Plan['lines'][0], beds: Bed[], v: number, flag: number) => {
    const { cells } = line;
    if (!cells.length) return;
    const b = beds[line.bed],
      { mock, tuck, wide, from } = ribOf(b),
      P = b.a + b.b,
      own = b.w / b.sub,
      w0 = own * sc,
      R = b.r * w0 * fibre.core * (tuck ? 1.08 : 1),
      h = b.h * sy,
      way: number[][] = [],
      columns = cells.flatMap((c, n) => {
        const crowd =
            n && n < cells.length - 1
              ? Math.max(0.55, Math.min(1.2, (cells[n + 1].x - cells[n - 1].x) / 2 / b.w))
              : 1,
          list = b.sub > 1 ? Array.from({ length: b.sub }, (_, k) => k) : [((c.k % P) + P) % P];
        return list.map((place, q) => ({
          c,
          x: c.x + (from[place] + wide[place] / 2 - (b.sub > 1 ? b.sub / 2 : place + 0.5)) * own,
          w: wide[place] * own * crowd,
          /* at the edge every needle works */
          knit: place < b.a || (mock && (!(n + q) || n === cells.length - 1)),
        }));
      });
    columns.forEach(({ c, x, w, knit }, n) => {
      const f = knit ? 1 : -1,
        /* the sides curl to the back, more is seen of it on the side away from the light */
        shade =
          1 -
          0.12 * Math.exp(-n / b.sub / 1.1) -
          0.24 * Math.exp((n - columns.length + 1) / b.sub / 1.1),
        seed = c.m * 389 + c.v * 7 + (knit ? 0 : 3),
        jig = (s: number, much: number) => (random(seed, s, 71) - 0.5) * fibre.uneven * much,
        dx = jig(1, 0.07) * w0,
        dy = jig(2, 0.13) * h,
        big = 1 + jig(3, 0.1),
        /* the purl columns lie behind the knit ones */
        deep = b.b ? (knit ? 0.5 * R : -1.1 * R) : 0,
        X = x * sc,
        Y = -line.y * sy,
        before = columns[n - 1],
        put = (u: number, v: number, q: number) => {
          const t = Math.max(0, Math.min(1, -v));
          way.push([
            X + dx + (u - 0.5) * big * w * sc + c.lean * sc * t * t * (3 - 2 * t),
            Y + dy + v * h * (v < 0 ? c.tall : 1),
            deep + q * f * R - (c.back ? 0.5 * R * t : 0),
            shade,
            R,
            flag,
          ]);
        };
      const between = (z: number) =>
        way.push([
          before ? ((before.x + before.w / 2 + x - w / 2) / 2) * sc : X - (w / 2) * sc,
          Y - 0.02 * h,
          z,
          shade,
          R,
          flag,
        ]);
      between(before && before.knit === knit ? deep - 1.05 * f * R : -0.6 * R);
      if (mock && !knit) {
        /* an empty needle, the yarn only passes */
        put(0.1, 0.02, 1);
        put(0.5, 0.1, 1.1);
        put(0.9, 0.02, 1);
      } else for (const [u, v, q] of LOOP) put(u, v, q);
      if (flag !== 2) tufts.push(X, Y, deep, (seed * 13) % 200000);
    });
    const last = columns[columns.length - 1],
      side = (at: number, x: number) => [x, -line.y * sy - at * h, -0.9 * R, 0.76, R, flag];
    way.push(side(0.02, (last.x + last.w / 2) * sc));
    if (v % 2) way.reverse();
    const end = strand[strand.length - 1];
    if (end) {
      /* the yarn goes up to the next row at the edge, unless stitches were bound off there */
      if (Math.abs(end[0] - way[0][0]) > 1.6 * w0) cut();
      else {
        const out = v % 2 ? 1 : -1;
        add(way[0][0] + out * 0.06 * w0, (end[1] + way[0][1]) / 2, -0.7 * R, 0.8, R, flag);
      }
    }
    for (const [x, y, z, shade, r, flag] of way) add(x, y, z, shade, r, flag);
  };
  const first = lines.find((q) => q.cells.length)!;
  /* the row in which the first one hangs, only to be covered and to cover */
  const base = below?.lines.filter((q) => q.cells.length).pop();
  if (below && base) {
    const b = below.beds[base.bed],
      cells = base.cells.filter((c) => !c.tied && c.x > first.l - b.w && c.x < first.r + b.w);
    lay({ ...base, cells }, below.beds, 0, 2);
    cut();
  }
  /* a few rows are one piece of the thread */
  const SOME = 6;
  for (let n = 0; n < lines.length; n += SOME) {
    lines.slice(n, n + SOME).forEach((line, k) => lay(line, beds, n + k, 0));
    /* the last row once more in the next piece would be seen twice, so the thread is cut at the edge */
    cut();
  }

  /* the first row is knitted into a cast on edge */
  if (!foldBottom) {
    const b = beds[first.bed],
      R = b.r * (b.w / b.sub) * sc * fibre.core,
      y = -first.y * sy,
      h = Math.min(b.h * sy, 0.75 * b.w * sc),
      P = b.a + b.b;
    let last: Cell | null = null;
    for (const c of first.cells.filter((c) => c.bottom)) {
      if (last && c.x - last.x > 1.5 * b.w) cut();
      const w = b.w * sc,
        X = c.x * sc;
      /* behind the purl stitches it goes deeper */
      const purl = b.sub === 1 && ((c.k % P) + P) % P >= b.a,
        Y = y - (purl ? 0.22 : 0.04) * h,
        z = purl ? -1.2 * R : 0;
      add(X - 0.42 * w, Y + 0.16 * h, z + 0.9 * R, 0.9, R, 0);
      add(X - 0.12 * w, Y - 0.08 * h, z + 1.5 * R, 0.9, R, 0);
      add(X + 0.14 * w, Y - 0.1 * h, z + 0.3 * R, 0.9, R, 0);
      add(X + 0.3 * w, Y + 0.2 * h, z - 0.9 * R, 0.9, R, 0);
      last = c;
    }
    cut();
  }

  /* stitches pulled up to a slanted chain part a little, the yarn behind them is seen there */
  for (const line of lines) {
    const b = beds[line.bed],
      w = b.w * sc,
      h = b.h * sy,
      R = b.r * (b.w / b.sub) * sc * fibre.core,
      high = (c?: Cell) => !!c?.tied,
      pulled = line.cells.filter((c, k, all) => high(c) || high(all[k - 1]) || high(all[k + 1]));
    if (!pulled.length) continue;
    const y = -line.y * sy;
    for (const c of pulled)
      for (const side of b.sub > 1 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.5, 0, 0.5]) {
        /* nothing sticks out at the sides */
        if (side < 0 ? c === line.cells[0] : side && c === line.cells[line.cells.length - 1])
          continue;
        for (const [u, v, q] of LOOP)
          add(
            c.x * sc + (side + ((u - 0.5) * 0.8) / b.sub) * w,
            y + v * h * (v < 0 ? c.tall * 0.95 : 1),
            (0.4 * q - 2.6) * R,
            0.7,
            R,
            0,
          );
        cut();
      }
  }

  /* bound off: every loop is pulled through the one beside it */
  for (const { path, links, bed } of chains) {
    const b = beds[bed],
      R = b.r * (b.w / b.sub) * sc * fibre.core,
      line = path.map(([x, y]) => [x * sc, -y * sy]),
      far = [0];
    for (let k = 1; k < line.length; k++)
      far.push(far[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
    const whole = far[far.length - 1],
      step = whole / (links + 0.6),
      thick = Math.min(0.95 * b.w * sc, 1.25 * b.h * sy),
      on = (at: number) => {
        let k = 1;
        while (k < line.length - 1 && far[k] < at) k++;
        const long = far[k] - far[k - 1] || 1,
          ux = (line[k][0] - line[k - 1][0]) / long,
          uy = (line[k][1] - line[k - 1][1]) / long,
          t = at - far[k - 1];
        return [line[k - 1][0] + ux * t, line[k - 1][1] + uy * t, ux, uy];
      };
    for (let n = 0; n < links; n++) {
      const seed = 5000 + n * 11 + Math.round(line[0][0]),
        jig = (random(seed, 1, 72) - 0.5) * fibre.uneven * 0.12;
      LOOP.forEach(([u, v, q], k) => {
        const ends = k === 0 || k === LOOP.length - 1,
          [x, y, ux, uy] = on((n - v + jig) * step),
          out = (u - 0.5) * thick * (1 + jig);
        /* the first link comes up from the fabric */
        add(x - uy * out, y + ux * out, (1.7 + q - (ends && !n ? 1.6 : 0)) * R, 0.95, R, 0);
      });
      cut();
    }
  }
  return {
    points: new Float32Array(points),
    tufts: new Float32Array(tufts),
    unit,
    radius: main.r * (main.w / main.sub) * sc * fibre.core,
    spin: fibre,
    color,
    gap: beds.some((b) => ribOf(b).mock) ? 1 : 0.52,
    floor: base ? -part.y0 * sy + (ribOf(main).mock ? 0.8 * main.h * sy : 0) : 1e6,
  };
}

/** A bigger picture is made less fine, phones have little memory. */
const MOST = 9e6;

export function weave(parts: OutlinePart[], i: number, cloth: Cloth): Swatch {
  const { sc, sy, yarn } = cloth,
    part = parts[i];
  const made = plan(parts, i, cloth),
    { beds, lines, foldTop, foldBottom } = made,
    middle = (part.patches[0].L[0][0] + part.patches[0].R[0][0]) / 2,
    under = parts.findIndex((q, k) => {
      const t = q.patches[q.patches.length - 1],
        end = (a: number[][]) => a[a.length - 1][0];
      return k !== i && Math.abs(q.y1 - part.y0) < 0.05 && end(t.L) < middle && end(t.R) > middle;
    }),
    thread = threadOf(made, part, under < 0 ? null : plan(parts, under, cloth), cloth),
    fibre = spinOf(yarn),
    big = Math.max(...beds.map((b) => b.w)) * sc,
    pad = Math.ceil(big * (1.4 + fibre.reach * (fibre.halo ? 1 : 0))) + 1,
    full = lines.filter((q) => q.cells.length),
    x = Math.min(...full.map((q) => q.l)) * sc - pad,
    y = -part.y1 * sy - pad,
    w = Math.max(...full.map((q) => q.r)) * sc + pad - x,
    h = -part.y0 * sy + pad - y;

  const res = Math.min(cloth.res, Math.sqrt(MOST / (w * h))),
    picture = new OffscreenCanvas(Math.ceil(w * res), Math.ceil(h * res)),
    g = picture.getContext('2d')!,
    /* on a coarse screen it is drawn twice as big, else the rows of small stitches make waves */
    more = res < 2 ? 2 : 1,
    twice = more > 1 ? new OffscreenCanvas(picture.width * more, picture.height * more) : picture,
    fine = twice.getContext('2d')!;
  spin(fine, thread, { x, y, s: res * more, w: twice.width, h: twice.height });
  if (more > 1) {
    g.imageSmoothingQuality = 'high';
    g.drawImage(twice, 0, 0, picture.width, picture.height);
  }

  g.globalCompositeOperation = 'source-atop';
  const py = (cm: number) => (-cm * sy - y) * res;
  if (foldTop || foldBottom) {
    /* a hem folded in two: round at the fold, sunk where it is joined */
    const [from, to] = foldBottom ? [part.y0, part.y1] : [part.y1, part.y0],
      shade = g.createLinearGradient(0, py(from), 0, py(to));
    shade.addColorStop(0, 'rgba(20,12,30,.22)');
    shade.addColorStop(0.07, 'rgba(20,12,30,.08)');
    shade.addColorStop(0.22, 'rgba(255,255,255,.07)');
    shade.addColorStop(0.5, 'rgba(255,255,255,.05)');
    shade.addColorStop(0.86, 'rgba(20,12,30,0)');
    shade.addColorStop(1, 'rgba(20,12,30,.2)');
    g.fillStyle = shade;
    g.fillRect(0, 0, picture.width, picture.height);
  }
  /* no fabric lies quite flat */
  const waves = Math.min(60, Math.round((w * h) / 5000));
  for (let k = 0; k < waves; k++) {
    const r = (30 + random(k, 3, 7) * 60) * res,
      u = random(k, 1, 7) * w * res,
      t = random(k, 2, 7) * h * res,
      soft = g.createRadialGradient(u, t, 0, u, t, r),
      tint = k % 2 ? '255,255,255' : '20,12,30';
    soft.addColorStop(0, `rgba(${tint},0.022)`);
    soft.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = soft;
    g.fillRect(u - r, t - r, 2 * r, 2 * r);
  }
  return {
    picture,
    x: x / sc,
    top: -y / sy,
    w: picture.width / res / sc,
    h: picture.height / res / sy,
    grid: beds.map((b) => ({
      x0: b.b ? b.x0 * b.w : 0,
      w: b.w,
      h: b.h,
      y0: b.y0,
      y1: b.y1,
      ribbed: !!b.b,
    })),
  };
}
