/* How much of a project is knitted, for the list of projects. */
import { compute } from '../pattern';
import type { Piece } from '../pattern';
import { position } from '../knitting/counter';
import type { Progress, ProjectDoc } from './docs';
import { effective } from './effective';

const sectionRows = (p: Piece) => p.secs.map((s) => (s.rc1 - s.rc0) * (s.rep || 1));

function knittedRows(piece: Piece, saved: Progress | undefined, rows: number[]) {
  const all = rows.reduce((a, b) => a + b, 0);
  if (saved?.done) return all * piece.qty;
  if (!saved) return 0;
  const q = position(piece, saved);
  const before = rows.slice(0, q.i).reduce((a, b) => a + b, 0);
  return (q.kus - 1) * all + before + (q.op - 1) * (q.s.rc1 - q.s.rc0) + q.rc - q.s.rc0;
}

/** The knitted part of one piece, from 0 to 1. */
export function pieceShare(piece: Piece, saved: Progress | undefined) {
  const rows = sectionRows(piece);
  const total = rows.reduce((a, b) => a + b, 0) * piece.qty;
  return total ? Math.min(1, knittedRows(piece, saved, rows) / total) : 0;
}

/** The knitted part of the whole project, from 0 to 1. */
export function knitted(doc: ProjectDoc) {
  let done = 0;
  let total = 0;
  for (const piece of compute(effective(doc.st)).pieces) {
    const rows = sectionRows(piece);
    total += rows.reduce((a, b) => a + b, 0) * piece.qty;
    done += knittedRows(piece, doc.prog[piece.id], rows);
  }
  return total ? Math.min(1, done / total) : 0;
}
