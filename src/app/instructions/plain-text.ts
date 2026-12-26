/* The whole instructions as plain text, for copying. */
import { KIND, cap1, fmt, intro, pat, rc3, steps } from '../pattern';
import type { Project, compute } from '../pattern';
import { CUT_CONTROLS, cutContext } from '../input/cut-controls';
import { partText } from '../input/pattern-section';
import { low1 } from '../store/text';
import { effective } from '../store/effective';
import { facts, states, twin, usage } from './facts';

type Result = ReturnType<typeof compute>;

export function overview(st: Project, res: Result): [string, string][] {
  const g = res.g;
  const y = st.yarn;
  const others = [...res.used].filter(([id, big]) => id !== res.main && big);
  const opt = effective(st).opt as unknown as Record<string, unknown>;
  const size = { d: 'dámska ', p: 'pánska ', k: 'detská ' };
  const gauge =
    cap1(pat(res.main).n) +
    `: ${fmt(g.s * 10)} očiek × ${fmt(g.r * 10)} riadkov na 10 cm` +
    others
      .map(([id]) => {
        const h = res.gp(id);
        const estimate = h.os && h.or ? '' : ' (odhad)';
        return `; ${pat(id).n}: ${fmt(h.s * 10)} × ${fmt(h.r * 10)}${estimate}`;
      })
      .join('');
  const yarn = [
    y.name,
    y.kind && !String(y.name).toLowerCase().includes(y.kind.toLowerCase()) ? y.kind : '',
    y.m100 ? fmt(y.m100) + ' m/100 g' : '',
    y.ply > 1 ? y.ply + ' nite spolu' : '',
    y.tens ? 'hustota ' + y.tens : '',
  ];
  const cut = CUT_CONTROLS.filter((c) => c[3](cutContext(st, res))).map(([name, label, items]) => {
    const item = items.find(([v]) => v === String(opt[name]));
    return item ? `${label.toLowerCase()}: ${item[1].toLowerCase()}` : '';
  });
  let sizeText = st.size;
  if (KIND[st.g] !== 'bag') {
    sizeText = st.grp === 'v' ? 'vlastné miery' : size[st.grp] + st.size;
  }
  const rows: [string, string][] = [
    ['Stroj', res.M.name + (st.mach === 'sk155' && st.two155 ? ' s druhým lôžkom' : '')],
    ['Vzorka', gauge],
    ['Priadza', yarn.filter(Boolean).join(', ')],
    ['Veľkosť', sizeText],
    ['Strih', cut.filter(Boolean).join('; ')],
    ['Vzory a lemy', res.parts.map((p) => low1(p.l) + ': ' + partText(st, p)).join('; ')],
    [
      'Miery výrobku',
      res.fields.list
        .filter((f) => !f.body)
        .map((f) => low1(f.l) + ' ' + fmt(f.v))
        .join(', ') + ' cm',
    ],
  ];
  return rows.filter((r) => r[1]);
}

export function plainText(title: string, st: Project, res: Result) {
  const lines = [title, ...overview(st, res).map(([k, v]) => k + ': ' + v), usage(res)];
  for (const p of res.pieces) {
    lines.push('', p.name.toUpperCase() + (p.qty > 1 ? ` (${p.qty}×)` : ''));
    lines.push(
      facts(res, p)
        .map(([n, l]) => n + ' ' + l)
        .join(', '),
    );
    if (p.pair) lines.push(twin(p));
    if (p.note && !p.secs[0].pick) lines.push(p.note);
    p.secs.forEach((s, i) => {
      lines.push('', s.title + (s.rep ? ` (${s.rep}×)` : '') + ':', ...intro(p, s, i));
      for (const e of s.mirror ? steps(s).filter((x) => x.end) : steps(s)) {
        const range = rc3(e.a) + (e.b !== e.a ? '–' + rc3(e.b) : '');
        const left = e.left != null ? `${e.work ? ' V práci ' : ' Na stroji '}${e.left}.` : '';
        const at = e.at && e.at.length > 1 ? ` Pri stave ${states(e.at)}.` : '';
        lines.push(range + '  ' + e.t + left + at);
      }
    });
  }
  lines.push('', 'DOKONČENIE', ...res.fin.map((t, i) => i + 1 + '. ' + t));
  return lines.join('\n');
}
