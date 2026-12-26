/*
 * Highlight on the drawing: the rows a to b light up and the rest goes dark, with lines in the
 * rows where something is done. Ported from the original tool.
 */
import type { Piece } from '../pattern';
import type { pic } from './drawing';

type Shown = ReturnType<typeof pic>;

const f1 = (x: number) => x.toFixed(1);
export const unmark = (box: HTMLElement) => {
  box.querySelector('.mk')?.remove();
};
export function mark(
  box: HTMLElement,
  shown: Shown | null,
  piece: Piece,
  i: number,
  a: number,
  b: number,
  on: number[] = [],
) {
  const s = box.firstElementChild,
    q = shown && shown.ol.parts[i];
  if (!s || !q) return;
  unmark(box);
  const { px, py, W, right } = shown!,
    y1 = py(q.Y(b)),
    y2 = py(q.Y(a)),
    xs = q.patches.flatMap((t) => [...t.L, ...t.R]).map((v) => px(v[0])),
    lo = Math.min(...xs),
    hi = Math.max(...xs),
    band = y2 - y1 >= 2;
  /* pri rozdelenom diele (výstrih) ide čiara von len na tú stranu, kde polovica leží */
  const S = piece.secs,
    R = S[i - 1] && S[i - 1].split,
    L = S[i - 2] && S[i - 2].split && S[i].mirror,
    x1 = R ? lo : 54,
    x2 = L ? hi : Math.max(right, hi);
  const ys = on.map((r) => py(q.Y(r))),
    near = ys.some((y, k) => k && Math.abs(y - ys[k - 1]) < 8),
    inner = near ? [] : ys /* husté čiary by splynuli, vtedy stačí vyfarbený úsek */,
    line = (y: number, u: number, v: number, c: string) =>
      `<path d="M${f1(u)} ${f1(y)}H${f1(v)}" class="${c}"/>`;
  const shape = q.patches
    .map(
      (t) =>
        `<polygon points="${[...t.L, ...[...t.R].reverse()].map(([x, y]) => f1(px(x)) + ',' + f1(py(y))).join(' ')}"/>`,
    )
    .join('');
  const g = box.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'mk');
  g.innerHTML =
    `<defs><clipPath id="nha">${shape}</clipPath><clipPath id="nhb"><rect x="0" y="${f1(y1)}" width="${W}" height="${f1(Math.max(0, y2 - y1))}"/></clipPath></defs>` +
    (band
      ? `${y2 - y1 >= 7 ? '<g class="dim"></g>' : ''}<rect x="${f1(x1)}" y="${f1(y1)}" width="${f1(x2 - x1)}" height="${f1(y2 - y1)}" class="ms"/><g clip-path="url(#nhb)"><g clip-path="url(#nha)"><g class="copy"></g><rect x="0" y="${f1(y1)}" width="${W}" height="${f1(y2 - y1)}" class="mf"/></g></g>`
      : '') +
    `<g clip-path="url(#nha)">${[...inner, y1, y2].map((y) => line(y, 0, W, 'mh')).join('')}${inner.map((y) => line(y, 0, W, 'mi')).join('')}</g>` +
    (band ? line(y1, x1, x2, 'ml') : '') +
    line(y2, x1, x2, 'ml');
  if (band)
    for (const n of s.querySelector('.fab')!.children)
      for (const c of g.querySelectorAll('.dim,.copy')) c.append(n.cloneNode());
  const top = s.querySelector('.fab')!.nextSibling;
  s.insertBefore(g, top); /* pod nápisy a ihly */
}
