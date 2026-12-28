/* What the project is made of, in rows of a name and a value, for the paper and for copying. */
import { CUT_CONTROLS, cutContext } from '../input/cut-controls';
import { partText } from '../input/pattern-section';
import { KIND, NOSIZE, cap1, fmt, pat } from '../pattern';
import type { Project, compute } from '../pattern';
import { effective } from '../store/effective';
import { low1 } from '../store/text';

type Result = ReturnType<typeof compute>;
export type Row = [name: string, value: string];

const SIZES = { d: 'dámska ', p: 'pánska ', k: 'detská ' };

export const machine = (st: Project, res: Result) =>
  res.M.name + (st.mach === 'sk155' && st.two155 ? ' s druhým lôžkom' : '');

/** The gauge of the main pattern and then of the others. */
export function gauges(res: Result): Row[] {
  const g = res.g;
  const others = [...res.used].filter(([id, big]) => id !== res.main && big);
  return [
    [cap1(pat(res.main).n), `${fmt(g.s * 10)} očiek × ${fmt(g.r * 10)} riadkov na 10 cm`],
    ...others.map(([id]): Row => {
      const h = res.gp(id);
      const estimate = h.os && h.or ? '' : ' (odhad)';
      return [pat(id).n, `${fmt(h.s * 10)} × ${fmt(h.r * 10)}${estimate}`];
    }),
  ];
}

export function yarn({ yarn: y }: Project) {
  const parts = [
    y.name,
    y.kind && !String(y.name).toLowerCase().includes(y.kind.toLowerCase()) ? y.kind : '',
    y.m100 ? fmt(y.m100) + ' m/100 g' : '',
    y.ply > 1 ? y.ply + ' nite spolu' : '',
  ];
  return parts.filter(Boolean).join(', ');
}

export function size(st: Project) {
  if (NOSIZE.includes(KIND[st.g]) && st.grp !== 'v') return st.size;
  return st.grp === 'v' ? 'vlastné miery' : SIZES[st.grp] + st.size;
}

export function cut(st: Project, res: Result): Row[] {
  const opt = effective(st).opt as unknown as Record<string, unknown>;
  return CUT_CONTROLS.filter((c) => c[3](cutContext(st, res))).flatMap(
    ([name, label, items]): Row[] => {
      const item = items.find(([v]) => v === String(opt[name]));
      return item ? [[label, low1(item[1])]] : [];
    },
  );
}

export const patterns = (st: Project, res: Result): Row[] =>
  res.parts.map((p) => [p.l, partText(st, p)]);

/** The measures of the finished garment in centimetres. */
export const measures = (res: Result): Row[] =>
  res.fields.list.filter((f) => !f.body).map((f) => [f.l, fmt(f.v)]);
