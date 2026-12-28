/* The printed pattern: an overview, then every piece with its drawing and instructions. */
import { intro, rc3, ria, table } from '../pattern';
import type { Piece, Project, Section, compute } from '../pattern';
import { svgOf } from './drawing';
import { facts, howTo, shownSteps, states, twin, usage } from './facts';
import { overview } from './plain-text';

type Result = ReturnType<typeof compute>;

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const chip = (rc: number, light?: boolean) =>
  `<span class="rc${light ? ' lt' : ''}">${[...rc3(rc)].map((d) => `<i><b>${d}</b></i>`).join('')}</span>`;
const range = (a: number, b: number, light?: boolean) =>
  `<span class="rng">${chip(a, light)}${b !== a ? '–' + chip(b, light) : ''}</span>`;
const paragraphs = (lines: string[], cls = '') =>
  lines.map((t) => `<p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p>`).join('');

function stepList(s: Section) {
  const items = shownSteps(s).map((e) => {
    const kind = e.plain ? 'plain' : e.end ? 'end' : e.swap ? 'swap' : '';
    const at = e.at && e.at.length > 1 ? `<span class="at">pri stave ${states(e.at)}</span>` : '';
    const left =
      e.left != null
        ? `<span class="lft"><small>${e.work ? 'v práci' : 'na stroji'}</small> ${e.left}</span>`
        : '';
    return `<li class="${kind}">${range(e.a, e.b, e.plain)}<div>${esc(e.t)}${at}</div>${left}</li>`;
  });
  return items.length ? `<ol class="st">${items.join('')}</ol>` : '';
}

function sections(p: Piece) {
  /* a single section with the name of the piece needs no heading of its own */
  const solo = p.secs.length === 1 && p.secs[0].title === p.name;
  return p.secs
    .map((s, i) => {
      let note = '';
      if (s.kind === 'hem') note = ` <small>${ria(s.rc1)}</small>`;
      else if (s.rep) note = ` <small>${s.rep}×</small>`;
      const heading = solo ? '' : `<h3>${esc(s.title)}${note}</h3>`;
      return `<section class="sec">${heading}${paragraphs(intro(p, s, i))}${stepList(s)}</section>`;
    })
    .join('');
}

function article(st: Project, res: Result, p: Piece, index: number) {
  const low = p.band || p.h < 14;
  /* a small straight band needs no drawing */
  const plain = !p.band && low && !p.secs.some((s) => table(s).length);
  const drawing = plain
    ? ''
    : svgOf({ st, res }, p, { id: 't' + index, w: 640, hmax: low ? 110 : 270, print: true });
  const numbers = facts(res, p)
    .map(([n, l]) => `<b>${n}</b> ${l}`)
    .join(' &nbsp; ');
  return (
    `<article${low ? ' class="fn"' : ''}><h2>${esc(p.name)}${p.qty > 1 ? ', ' + p.qty + '×' : ''}</h2>` +
    drawing +
    `<p class="fx">${numbers}</p>` +
    (p.pair ? paragraphs([twin(p)]) : '') +
    (p.note && !p.secs[0].pick ? paragraphs([p.note]) : '') +
    sections(p) +
    paragraphs(howTo(st, p), 'hw') +
    '</article>'
  );
}

export function paper(title: string, st: Project, res: Result) {
  const rows = overview(st, res)
    .map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`)
    .join('');
  return (
    `<h1>${esc(title)}</h1><table class="ov">${rows}</table>` +
    `<p>Číslo v rámčeku je stav počítadla riadkov. Keď ho počítadlo ukáže, urobte úpravu a pleťte ďalej. ${esc(usage(res))}</p>` +
    res.pieces.map((p, i) => article(st, res, p, i)).join('') +
    `<article class="fn"><h2>Dokončenie</h2><ol>${res.fin.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></article>`
  );
}

/** Prints the pattern. The print styles hide everything except the element made here. */
export function printPaper(document: Document, html: string) {
  let sheet = document.getElementById('tlac');
  if (!sheet) {
    sheet = document.createElement('div');
    sheet.id = 'tlac';
    document.body.append(sheet);
  }
  sheet.innerHTML = html;
  document.defaultView?.print();
}
