/*
 * Orders the pictures of knitted pieces and keeps them. Until a picture is ready the drawing shows
 * the plain piece, and it stays so on a device which cannot draw the yarn.
 */
import { flat } from '../pattern';
import type { PatternGauge, Yarn } from '../pattern';
import type { OutlinePart } from './drawing';
import type { Cloth, Swatch } from './fabric';

export type Woven = Omit<Swatch, 'picture'> & { url: string };
type Size = Pick<Cloth, 'sc' | 'sy' | 'res'>;
/** All that the look of the fabric depends on. */
export interface Fabric {
  /** With the heights of the rows in which something changes. */
  parts: (Omit<OutlinePart, 'Y'> & { rows: [number, number][] })[];
  gauges: Record<string, PatternGauge>;
  yarn: Yarn;
  color: string;
}
export interface Order {
  id: number;
  /** The fabric as text, the pictures are kept under it. */
  fabric: string;
  size: Size;
}
interface Kept {
  size: Size;
  woven: Woven[];
}

/** So many pieces are kept, the oldest one goes first. */
const MOST = 16;
const SIZES = 3;
const kept = new Map<string, Kept[]>();
let worker: Worker | null = null;
let able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined';
let id = 0;
let now: { order: Order; ready: Ready } | null = null;
let wait: ReturnType<typeof setTimeout> | undefined;

type Ready = (woven: Woven[] | null) => void;

const stretched = (have: Size, want: Size) =>
  Math.abs((have.sc * want.sy) / (have.sy * want.sc) - 1) > 0.12;
/*
 * A picture which is big enough and not stretched is used on a smaller drawing too. On a coarse
 * screen only one of the same size, a changed one would have waves in the rows of stitches.
 */
const fits = (have: Size, want: Size) => {
  const finer = (have.sc * have.res) / (want.sc * want.res),
    most = want.res < 2 ? 1.02 : Infinity;
  return finer > (want.res < 2 ? 0.98 : 0.9) && finer < most && !stretched(have, want);
};

/** The pictures if they are known, and an order for better ones if they are needed. */
export function pictures(parts: OutlinePart[], { yarn, color, gauge, ...size }: Cloth) {
  if (!able) return { woven: null, order: null };
  const gauges: Fabric['gauges'] = {};
  for (const t of parts.flatMap((q) => q.patches)) gauges[t.id] ??= gauge(t.id);
  const fabric = JSON.stringify({
      parts: parts.map(({ Y, ...q }) => ({
        ...q,
        rows: q.s.kind === 'hem' ? [] : flat(q.s.ev).map((e) => [e.r, Y(e.r)]),
      })),
      gauges,
      yarn,
      color,
    } as Fabric),
    all = kept.get(fabric),
    right = all?.find((q) => fits(q.size, size)),
    /* one of another size is better than none until the right one is ready */
    known = right ?? all?.find((q) => !stretched(q.size, size));
  const order = right ? null : { id: 0, fabric, size };
  return { woven: known?.woven ?? null, order };
}

function start() {
  const made = new Worker(new URL('./loom.worker', import.meta.url), { type: 'module' });
  made.onmessage = ({ data }: MessageEvent<{ id: number; woven: Woven[] | null }>) => {
    if (data.id !== now?.order.id) return;
    if (data.woven) {
      const { fabric, size } = now.order,
        others = kept.get(fabric) ?? [];
      kept.delete(fabric);
      kept.set(fabric, [{ size, woven: data.woven }, ...others].slice(0, SIZES));
      if (kept.size > MOST) kept.delete(kept.keys().next().value!);
    }
    finish(data.woven);
  };
  made.onerror = () => finish(null);
  return made;
}

function finish(woven: Woven[] | null) {
  const { ready } = now ?? {};
  now = null;
  if (!woven) {
    able = false;
    worker?.terminate();
    worker = null;
  }
  ready?.(woven);
}

/** Orders the pictures; only the last order is made. */
export function knitted(order: Order, ready: Ready) {
  const same = now?.order.fabric === order.fabric && fits(now.order.size, order.size);
  if (same) {
    now!.ready = ready;
    return;
  }
  now = { order: { ...order, id: ++id }, ready };
  clearTimeout(wait);
  /* the size of the window or the chosen project may still be changing */
  wait = setTimeout(() => {
    try {
      worker ??= start();
      worker.postMessage(now!.order);
    } catch {
      finish(null);
    }
  }, 60);
}

/** The page has moved on: what is being made is only kept for later. */
export function forget() {
  if (now) now.ready = () => undefined;
}
