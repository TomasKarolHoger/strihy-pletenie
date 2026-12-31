/*
 * The section which is pointed at: the rest of the piece goes pale and stays pale, the section lies
 * a little higher. The pointer has to rest for a moment first, so nothing flashes when it only
 * passes over the steps.
 */
import type { pic } from './drawing';
import type { Grid } from './fabric';

type Shown = ReturnType<typeof pic>;
/** A section of the piece and its rows, from and to. */
type Rows = [part: number, from: number, to: number];

/* milliseconds of rest: over the first step, over another one and outside */
const FIRST = 20;
const NEXT = 60;
const OUT = 130;
const NS = 'http://www.w3.org/2000/svg';
const f1 = (x: number) => x.toFixed(1);
let ids = 0;

export class Highlight {
  private box: Element | null = null;
  private shown: Shown | undefined;
  private now: Rows | null = null;
  private layer: SVGGElement | null = null;
  private wait: ReturnType<typeof setTimeout> | undefined;

  /** A new drawing has no highlight. */
  on(box: Element, shown: Shown | undefined) {
    clearTimeout(this.wait);
    this.box = box;
    this.shown = shown;
    this.now = null;
    this.layer = null;
  }

  show(rows: Rows | null) {
    clearTimeout(this.wait);
    if (String(rows) === String(this.now)) return;
    this.wait = setTimeout(() => this.put(rows), rows ? (this.now ? NEXT : FIRST) : OUT);
  }

  /** The look of the fabric has changed under the highlight. */
  again() {
    if (!this.layer || !this.now) return;
    const layer = this.lift(this.now);
    if (!layer) return;
    layer.classList.add('on', 'still');
    this.layer.replaceWith(layer);
    this.layer = layer;
    layer.getBoundingClientRect();
    layer.classList.remove('still');
  }

  private put(rows: Rows | null) {
    const svg = this.box?.querySelector('svg.pic'),
      old = this.layer;
    if (!svg) return;
    this.now = rows;
    this.layer = rows && this.lift(rows);
    if (this.layer) {
      (old ?? svg.querySelector('.fab')!).after(this.layer);
      /* the browser has to see it down first, then it goes up */
      this.layer.getBoundingClientRect();
      this.layer.classList.add('on');
    }
    svg.classList.toggle('lifted', !!this.layer);
    /* the old section goes while the new one comes, so the light on the fabric does not dip */
    old?.classList.remove('on');
    if (old) setTimeout(() => old.remove(), 220);
  }

  /** The rows of the section cut out of the fabric along its stitches. */
  private lift([i, from, to]: Rows): SVGGElement | null {
    const { shown, box } = this,
      part = shown?.ol.parts[i],
      fab = box?.querySelector('.fab');
    if (!shown || !part || !fab) return null;
    const { px, py } = shown,
      grid: Grid[] =
        shown.woven?.[i].grid ??
        /* a plain shape has no stitches, it is cut straight in tenths of a millimetre */
        part.patches.map((t) => ({ x0: 0, w: 1, h: 0.01, y0: t.y0, y1: t.y1, ribbed: true })),
      at = (rc: number) => {
        const y = part.Y(rc),
          g = grid.find((q) => y <= q.y1 + 0.001) ?? grid[grid.length - 1];
        return { g, n: Math.round((y - g.y0) / g.h), all: Math.round((g.y1 - g.y0) / g.h) };
      },
      low = at(from),
      high = at(to);
    if (high.g === low.g && high.n <= low.n) {
      /* a change without rows of its own is shown on one row, on a plain shape on a thin strip */
      const least = shown.woven ? 1 : Math.min(low.all, 30);
      low.n = Math.min(low.n, low.all - least);
      high.n = low.n + least;
    }
    const xs = part.patches.flatMap((t) => [...t.L, ...t.R]).map(([x]) => x),
      x0 = Math.min(...xs) - 1,
      x1 = Math.max(...xs) + 1;
    const edge = ({ g, n }: typeof low, open: number) => {
      const y = (rows: number) => py(g.y0 + (n + rows) * g.h);
      /* at an end of the section it goes round the whole edge */
      if (open) return [x0, x1].map((x) => [px(x), py(g.y0 + n * g.h + open)]);
      if (g.ribbed) return [x0, x1].map((x) => [px(x), y(0.1)]);
      const line: number[][] = [];
      for (let x = g.x0 + Math.floor((x0 - g.x0) / g.w) * g.w; x < x1; x += g.w)
        line.push(
          [px(x), y(0.3)],
          [px(x + 0.3 * g.w), y(-0.02)],
          [px(x + 0.5 * g.w), y(-0.2)],
          [px(x + 0.7 * g.w), y(-0.02)],
        );
      return line;
    };
    const first = low.g === grid[0] && low.n === 0,
      last = high.g === grid[grid.length - 1] && high.n >= high.all,
      over = 3 * low.g.h + 0.3,
      line = [...edge(low, first ? -over : 0), ...edge(high, last ? over : 0).reverse()],
      path = line.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L'),
      cx = (px(x0) + px(x1)) / 2,
      cy = py((low.g.y0 + low.n * low.g.h + high.g.y0 + high.n * high.g.h) / 2),
      id = 'lift' + ids++,
      layer = fab.ownerDocument.createElementNS(NS, 'g'),
      fabric = [...fab.querySelectorAll(`:scope > [data-part="${i}"]`)].map((e) => e.outerHTML);
    layer.setAttribute('class', 'lift');
    layer.style.transformOrigin = `${f1(cx)}px ${f1(cy)}px`;
    layer.innerHTML =
      `<clipPath id="${id}"><path d="M${path}Z"/></clipPath>` +
      `<g><g clip-path="url(#${id})">${fabric.join('')}</g></g>`;
    return layer;
  }
}
