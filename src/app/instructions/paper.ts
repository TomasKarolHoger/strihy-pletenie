/* The printed pattern: a page about the project, then every piece with its drawing and steps. */
import { fmt, intro, rc3, ria, table } from '../pattern';
import type { Piece, Project, Section, compute } from '../pattern';
import { shape, svgOf } from './drawing';
import { facts, howTo, shownSteps, states, twin, usage } from './facts';
import { cut, gauges, machine, measures, patterns, size, yarn } from './overview';
import type { Row } from './overview';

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

/* all the pieces in one row and in the same scale, in millimetres of the paper */
const ROW = { w: 184, h: 40, gap: 6, most: 22 };

function shapes(st: Project, res: Result) {
  const all = res.pieces.map((p) => ({ p, ...shape({ st, res }, p) }));
  const room = (ROW.w - ROW.gap * (all.length - 1)) / all.reduce((sum, s) => sum + s.w, 0);
  const scale = Math.min(room, ROW.h / Math.max(...all.map((s) => s.h)), ROW.most / 10);
  return all
    .map(
      ({ p, w, svg }) =>
        `<figure><div style="width:${(w * scale).toFixed(1)}mm">${svg}</div>` +
        `<figcaption>${esc(p.name)}${p.qty > 1 ? ` ${p.qty}×` : ''}</figcaption></figure>`,
    )
    .join('');
}

const rows = (list: Row[]) =>
  list.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');

/* in two columns, read from the top down */
function block(heading: string, list: Row[]) {
  if (!list.length) return '';
  const title = heading ? `<h3>${heading}</h3>` : '';
  const half = Math.ceil(list.length / 2);
  return (
    `${title}<div class="ov2"><dl class="ov">${rows(list.slice(0, half))}</dl>` +
    `<dl class="ov">${rows(list.slice(half))}</dl></div>`
  );
}

function cover(title: string, st: Project, res: Result) {
  const [[mainName, main], ...others] = gauges(res);
  const metres = res.metres ? `, ${fmt(Math.round(res.metres / 10) * 10, 0)} m` : '';
  const about: Row[] = [
    ['Stroj', machine(st, res)],
    ['Vzorka', main],
    ['Priadza', yarn(st)],
    ['Spotreba', res.grams ? `asi ${fmt(res.grams, 0)} g${metres}` : ''],
    ['Hustota', String(st.yarn.tens || '')],
    ['Veľkosť', size(st)],
  ];
  const sizes = measures(res).map(([name, value]): Row => [name, value + ' cm']);
  return (
    `<header><h1>${esc(title)}</h1><div class="shapes">${shapes(st, res)}</div>` +
    block(
      '',
      about.filter(([, value]) => value),
    ) +
    block('Hustota ďalších vzorov', others) +
    block('Miery výrobku', sizes) +
    block('Strih', cut(st, res)) +
    block('Vzory a lemy', patterns(st, res)) +
    `<p class="hw">Hlavný vzor je ${esc(mainName.toLowerCase())}. ${res.grams ? 'Spotreba je na celý výrobok, vrátane 10 % rezervy.' : esc(usage(res))} ` +
    `Číslo v rámčeku je stav počítadla riadkov. Keď ho počítadlo ukáže, urobte úpravu a pleťte ďalej.</p></header>`
  );
}

/* the name of the project and the number of the page are at the bottom of every page */
function footer(title: string) {
  const text = [...title].map((c) => `\\${c.codePointAt(0)!.toString(16)} `).join('');
  return `<style>@page{@bottom-left{content:"${text}"}@bottom-right{content:counter(page) " z " counter(pages)}}</style>`;
}

export function paper(title: string, st: Project, res: Result) {
  return (
    footer(title) +
    cover(title, st, res) +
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
