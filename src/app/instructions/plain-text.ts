/* The whole instructions as plain text, for copying. */
import { intro, rc3, steps } from '../pattern';
import type { Project, compute } from '../pattern';
import { low1 } from '../store/text';
import { facts, states, twin, usage } from './facts';
import { cut, gauges, machine, measures, patterns, size, yarn } from './overview';
import type { Row } from './overview';

type Result = ReturnType<typeof compute>;

function overview(st: Project, res: Result): Row[] {
  const list = (rows: Row[]) => rows.map(([name, value]) => `${name}: ${value}`).join('; ');
  const tension = st.yarn.tens ? 'hustota ' + st.yarn.tens : '';
  const sizes = measures(res).map(([name, value]) => `${low1(name)} ${value}`);
  const rows: Row[] = [
    ['Stroj', machine(st, res)],
    ['Vzorka', list(gauges(res))],
    ['Priadza', [yarn(st), tension].filter(Boolean).join(', ')],
    ['Veľkosť', size(st)],
    ['Strih', list(cut(st, res).map(([name, value]) => [name.toLowerCase(), value]))],
    ['Vzory a lemy', list(patterns(st, res).map(([name, value]) => [low1(name), value]))],
    ['Miery výrobku', sizes.join(', ') + ' cm'],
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
