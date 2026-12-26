/* The row counter used at the machine: where the knitter is and what comes next. */
import { cap1, endText, intro, isRib, och, pl, rc3, swapText, table } from '../pattern';
import type { Piece, Project, Section, compute } from '../pattern';
import { edges } from '../instructions/drawing';
import { decFor } from '../instructions/facts';
import type { Progress } from '../store/workspace';

type Result = ReturnType<typeof compute>;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** The saved progress of a piece, kept inside what the piece has now. */
export function position(piece: Piece, saved: Progress = {}) {
  const i = Math.min(saved.i || 0, piece.secs.length - 1);
  const s = piece.secs[i];
  return {
    p: piece,
    s,
    i,
    op: clamp(saved.op || 1, 1, s.rep || 1),
    kus: Math.min(saved.kus || 1, piece.qty),
    rc: clamp(saved.rc ?? s.rc0, s.rc0, s.rc1),
    done: !!saved.done,
  };
}
export type Position = ReturnType<typeof position>;

const hasFold = (s: Section) => s.kind === 'hem' && !isRib(s.type!);

/** The name of one pass of the carriage, in three forms for counting. */
export function unit(s: Section): [string, string, string] {
  if (s.tube && s.kind !== 'hem') return ['prechod', 'prechody', 'prechodov'];
  if (s.tube && !isRib(s.type!)) return ['kolo', 'kolá', 'kôl'];
  return ['riadok', 'riadky', 'riadkov'];
}

/** True when something has to be done at this counter value. */
export const hasWork = (s: Section, rc: number) =>
  s.kind === 'hem'
    ? rc === s.rc1 || (hasFold(s) && rc === s.half)
    : rc === s.rc1 || table(s).some((q) => q.rc === rc);

/** The position after one more row. */
export function forward(q: Position): Progress {
  if (q.rc < q.s.rc1) return { rc: q.rc + 1 };
  if (q.op < (q.s.rep || 1)) return { op: q.op + 1, rc: q.s.rc0 };
  if (q.i < q.p.secs.length - 1) return { i: q.i + 1, rc: q.p.secs[q.i + 1].rc0, op: 1 };
  if (q.kus < q.p.qty) return { kus: q.kus + 1, i: 0, rc: q.p.secs[0].rc0, op: 1 };
  return { done: true };
}

/** The position one row back, or nothing at the very start. */
export function back(q: Position): Progress | null {
  const sections = q.p.secs;
  const endOf = (i: number) => ({ i, rc: sections[i].rc1, op: sections[i].rep || 1 });
  if (q.done) return { done: false };
  if (q.rc > q.s.rc0) return { rc: q.rc - 1 };
  if (q.op > 1) return { op: q.op - 1, rc: q.s.rc1 };
  if (q.i > 0) return endOf(q.i - 1);
  if (q.kus > 1) return { kus: q.kus - 1, ...endOf(sections.length - 1) };
  return null;
}

/** A move of several rows at once, with what had to be done on the way. */
export interface Leap {
  key: string;
  from: number;
  to: number;
  miss: { rc: number; t: string }[];
  short: boolean;
}

export const leapKey = (q: Position) => [q.p.id, q.i, q.op, q.kus].join();

/** Moves at most to the end of the section. */
export function leap(q: Position, rows: number): Leap | null {
  const { s, rc } = q;
  if (q.done || rc >= s.rc1) return null;
  const to = Math.min(s.rc1, rc + rows);
  const miss = table(s)
    .filter((x) => x.rc > rc && x.rc < to)
    .map((x) => ({ rc: x.rc, t: x.t }));
  const half = s.half as number;
  if (hasFold(s) && half > rc && half < to) {
    miss.push({ rc: half, t: '1 riadok čo najvoľnejšie, je to prehyb lemu' });
  }
  return { key: leapKey(q), from: rc, to, miss, short: to - rc < rows };
}

/** One card of the "what to do now" area. */
export interface Card {
  title: string;
  kind: '' | 'do' | 'miss';
  lines: { text: string; small?: boolean }[];
  /** Numbered finishing steps. */
  steps?: string[];
  /** What was skipped by a move of several rows. */
  missed?: { rc: number; t: string }[];
  more?: string;
  warning?: string;
  undoTo?: number;
}

const card = (title: string, lines: string[], kind: Card['kind'] = ''): Card => ({
  title,
  kind,
  lines: lines.map((text) => ({ text })),
});

/* what to do at a counter value where the piece is shaped */
function shaping(st: Project, q: Position): Card | null {
  const { s, rc } = q;
  const hit = table(s).find((x) => x.rc === rc);
  if (!hit) return null;
  const how = decFor(st, s, rc);
  const text = hit.t;
  const lines: Card['lines'] = [];
  if (hit.swap) {
    lines.push({ text: swapText(hit.swap) });
    if (s.ev.some((x) => x !== hit.swap && x.r === rc)) {
      lines.push({ text: 'Potom ' + text.split(' a ').slice(1).join(' a ') + '.' });
    }
  } else {
    lines.push({ text: cap1(text) + '.' });
  }
  const holding = /prídržnej/.test(text);
  const stay = hit.n >= 2 && hit.n <= 4 ? 'zostanú ' : 'zostane ';
  const count = holding ? pl(hit.n, 'ihla', 'ihly', 'ihiel') : och(hit.n);
  const needles = Number.isInteger(hit.l) ? ', ihly ' + edges(hit.l, hit.r) : '';
  lines.push({
    text: (holding ? 'V práci potom ' : 'Na stroji potom ') + stay + count + needles + '.',
    small: true,
  });
  if (/uberte/.test(text)) lines.push({ text: how.dec, small: true });
  else if (/pridajte/.test(text)) lines.push({ text: how.inc, small: true });
  return { title: 'Pri stave ' + rc3(rc), kind: 'do', lines };
}

/** The cards for the current position and the line about what comes after. */
export function advice(
  st: Project,
  res: Result,
  q: Position,
  progress: Record<string, Progress>,
  jumped: Leap | null,
): { cards: Card[]; next: string } {
  const { p, s, i, rc, op } = q;
  if (q.done) {
    const all = res.pieces.every((x) => progress[x.id]?.done);
    if (all) {
      const finish = { ...card('Všetko je upletené. Dokončenie', []), steps: res.fin };
      return { cards: [finish], next: '' };
    }
    const title = p.qty > 1 ? 'Všetky kusy sú hotové' : 'Diel je hotový';
    return { cards: [card(title, ['Pokračujte ďalším dielom.'])], next: '' };
  }

  const hem = s.kind === 'hem';
  const rib = hem && isRib(s.type!);
  const start = intro(p, s, i);
  const left = s.rc1 - rc;
  const cards: Card[] = [];
  if (rc === s.rc0 && op > 1) {
    cards.push(
      card(
        `${s.title} ${op} z ${s.rep}`,
        ['Všetky ihly sú v práci, počítadlo je na nule, vozík vpravo.'],
        'do',
      ),
    );
  } else if (rc === s.rc0) {
    const lines = (hem ? start.slice(0, -1) : start).map((text, j) => ({ text, small: j > 0 }));
    cards.push({ title: 'Než začnete: ' + s.title, kind: 'do', lines });
  }
  const shape = shaping(st, q);
  if (shape) cards.push(shape);
  if (hasFold(s) && rc === s.half) {
    cards.push(
      card(
        'Pri stave ' + rc3(rc),
        ['Ďalší riadok upleťte čo najvoľnejšie. Vznikne prehyb lemu.'],
        'do',
      ),
    );
  }
  if (rc === s.rc1) {
    const after = p.secs[i + 1] ? p.secs[i + 1].title : '';
    let text = 'Pokračujte časťou ' + after + '.';
    if (hem) text = start[start.length - 1];
    else if (s.end) text = endText(s);
    cards.push(card('Koniec časti ' + s.title, [text], 'do'));
  }

  /* a double hem has its fold half way */
  const fold = hasFold(s) && rc < (s.half as number) ? (s.half as number) - rc : 0;
  const busy = cards.length > 0;
  const following = table(s).find((x) => x.rc > rc);
  const u = unit(s);
  if (!busy) {
    let title = 'Pleťte rovno';
    if (hem) title = rib ? 'Pleťte patent' : 'Pleťte lem';
    const rows = following ? following.rc - rc : fold || left;
    const until = following ? '.' : fold ? ' po prehyb.' : ' po koniec časti.';
    cards.push(card(title, ['Ešte ' + pl(rows, ...u) + until]));
  }

  let next = '';
  if (following) next = `Potom pri stave ${rc3(following.rc)}: ${following.t}.`;
  else if (busy && left) {
    const what = hem ? (rib ? 'patent' : 'lem') : 'rovno';
    const until = fold ? ' po prehyb.' : ' po koniec časti.';
    next = `Potom pleťte ${what}, ${pl(fold || left, ...u)}${until}`;
  }

  if (jumped && jumped.to === rc && jumped.key === leapKey(q)) {
    const miss = jumped.miss;
    const shown = miss.slice(0, 6);
    const rest = miss.length - shown.length;
    cards.unshift({
      title:
        `Posunuté z ${rc3(jumped.from)} na ${rc3(jumped.to)}` +
        (jumped.short ? ', tam sa časť končí' : ''),
      kind: miss.length ? 'miss' : '',
      lines: miss.length ? [{ text: 'Cestou bolo treba urobiť:' }] : [],
      missed: shown,
      more: rest ? `a ešte ${pl(rest, 'úprava', 'úpravy', 'úprav')}, nájdete ich v návode.` : '',
      warning: miss.length ? 'Ak ste ich neurobili, vráťte sa.' : '',
      undoTo: jumped.from,
    });
  }
  return { cards, next };
}
