/* Short facts and advice around the written instructions, ported from the original tool. */
import { fmt, isRib, onAll, pat, patAt, patHow, rc3, steps } from '../pattern';
import type { Piece, Project, Section, compute } from '../pattern';

type Result = ReturnType<typeof compute>;
export type Fact = [value: number | string, label: string, main?: number];

const bodyRows = (p: Piece) =>
  p.secs.reduce((n, s) => n + (s.kind === 'hem' || s.mirror ? 0 : (s.rc1 - s.rc0) / (s.k || 1)), 0);
export function facts(res: Result, p: Piece) {
  const h = p.secs[0],
    hem = h.kind === 'hem',
    n = hem ? h.N! : onAll(h, h.rc0, h.x1 - h.x0),
    a: Fact[] = [[n, p.band ? 'očiek napichnúť' : h.pick ? 'očiek na ihly' : 'očiek nahodiť', 1]],
    rep = p.secs.find((s) => s.rep);
  if (hem) a.push([h.rc1, p.band ? 'riadkov' : 'riadkov lemu']);
  const b = bodyRows(p);
  if (b) a.push([b, rep ? 'riadkov v kline' : hem ? 'riadkov po leme' : 'riadkov']);
  if (rep) a.push([rep.rep + '×', 'zopakovať klin']);
  if (p.max! > (hem ? h.x1 - h.x0 : h.x1 - h.x0))
    a.push([
      (res.tube ? 2 : 1) * p.max!,
      p.secs.some((s) => s.ev.some((e) => e.how === 'pat')) ? 'ihiel najviac' : 'očiek najviac',
    ]);
  if (p.qty > 1) a.push([p.qty + '×', 'upliesť']);
  a.push([fmt(p.band ? p.len! : p.w) + ' × ' + fmt(p.h), 'cm']);
  return a;
}
/* dlhý zoznam stavov skrátim, krok je aj tak pravidelný */
export const states = (a: number[]) =>
  a.length > 26
    ? [...a.slice(0, 4).map(rc3), '…', ...a.slice(-2).map(rc3)].join(', ')
    : a.map(rc3).join(', ');
const DEC: Record<string, { dec: string; inc: string }> = {
  ff: {
    dec: 'Uberajte 2 očká od kraja: trojihlovým prenášačom posuňte tri krajné očká o jednu ihlu dovnútra, tretia ihla od nového kraja tak ponesie dve očká. Prázdnu ihlu vysuňte z práce (A).',
    inc: 'Pridávajte 2 očká od kraja: dvojihlovým prenášačom posuňte dve krajné očká o jednu ihlu von a na prázdnu ihlu zaveste slučku spod susedného očka, aby nevznikla dierka.',
  },
  edge: {
    dec: 'Uberajte na samom kraji: krajné očko preveste jednoihlovým prenášačom na susednú ihlu a prázdnu ihlu vysuňte z práce (A).',
    inc: 'Pridávajte na samom kraji: vysuňte do práce (B) ďalšiu ihlu, pri nasledujúcom riadku sa na nej vytvorí nové očko.',
  },
  rib: {
    dec: 'V patente uberajte na samom kraji: krajné očko preveste na najbližšiu pracujúcu ihlu, aj keď je na druhom lôžku, a prázdnu ihlu vysuňte z práce.',
    inc: 'V patente pridávajte na samom kraji: vysuňte do práce ďalšiu ihlu na tom lôžku, kde podľa striedania patrí.',
  },
};
export const decFor = (st: Project, s: Section, rc: number) =>
  DEC[
    pat(patAt(s, rc - 0.5)).beds === 2
      ? 'rib'
      : ['sal', 'ciapka', 'klobuk', 'ponozky', 'taska'].includes(st.g)
        ? 'edge'
        : st.opt.dec
  ];
const patsIn = (p: Piece) => [
  ...new Set(
    p.secs.flatMap((s) =>
      s.kind === 'hem'
        ? isRib(s.type!) && !['rib'].includes(pat(s.type!).kind)
          ? [s.type!]
          : []
        : [s.p0 || 'st', ...s.ev.filter((e) => e.how === 'pat').map((e) => e.p!)],
    ),
  ),
];
export function howTo(st: Project, p: Piece) {
  const t = new Set<string>();
  for (const how of ['dec', 'inc'] as const)
    for (const s of p.secs)
      for (const e of s.ev || []) if (e.how === how) t.add(decFor(st, s, e.r)[how]);
  if (p.secs.some((s) => s.ev.some((e) => e.how === 'co')))
    t.add(
      'Nahadzovanie na kraji: vysuňte do práce toľko ihiel, koľko očiek pridávate, a priadzu okolo nich postupne oviňte.',
    );
  if (p.secs.some((s) => s.ev.some((e) => e.how === 'hold')))
    t.add(
      'Skrátené riadky: ihly vysunuté do polohy D nepletú, ak je na vozíku zapnuté pridržiavanie. Priadzu vždy veďte popod krajnú pridržanú ihlu.',
    );
  return [...t, ...patHow(patsIn(p))];
}
export const twin = (p: Piece) =>
  p.pair
    ? `Druhú ${p.pair} upleťte zrkadlovo: začnite s vozíkom vľavo a úpravy robte pri tých istých stavoch na opačnej strane.`
    : '';
export const shownSteps = (s: Section) =>
  s.mirror
    ? steps(s).filter((x) => x.end)
    : steps(s); /* zrkadlová polovica má v návode len koniec */
export const usage = (res: Result) =>
  res.grams
    ? `Spotreba asi ${fmt(res.grams, 0)}\u00a0g${res.metres ? ' (' + fmt(Math.round(res.metres / 10) * 10, 0) + '\u00a0m)' : ''} priadze na celý výrobok, vrátane 10\u00a0% rezervy.`
    : 'Spotrebu priadze vypočítam, keď v časti Priadza zadáte hmotnosť a rozmery vzorky.';
