/*
 * How the records of this device and of the account become the same. Nothing here talks to the
 * service. Every write to the account gets a new `rev`; the device remembers the last one it has
 * seen and what the record looked like then, so it knows which side has changed since.
 */
import { newId, readRecord } from '../store/docs';
import type { Doc, Docs, ProjectDoc } from '../store/docs';

/** A record in the account. A deleted one stays there marked, so other devices learn about it. */
export interface CloudRecord {
  rev: string;
  deleted: boolean;
  /** When it was changed, by the clock of the device that did it. */
  upd: number;
  /** The record as JSON. */
  doc: string;
}

interface Seen {
  rev: string;
  /** Print of the record on this device at that moment, empty for a deleted one. */
  print: string;
}

/** `sent` are writes whose answer has not come, they may or may not be in the account. */
export type Known = Record<string, Seen & { sent?: Seen[] }>;

/* matches no record, so what is here is sent to the account */
const CHANGED = '?';

/** A short print of a record: the same text gives the same print. */
export function printOf(doc: Doc | undefined) {
  if (!doc) return '';
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const char of JSON.stringify(doc)) {
    const code = char.codePointAt(0)!;
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/* the example that nobody has worked on is on every device from the start */
const untouched = (doc: Doc | undefined) => doc?.t === 'projekt' && doc.upd <= 1;

const updOf = (doc: Doc) => (doc.t === 'projekt' ? doc.upd : 0);

/* differs in something worth keeping, not only in when it was saved or what was shown */
function worthKeeping(doc: Doc, winner: Doc): doc is ProjectDoc {
  if (doc.t !== 'projekt' || winner.t !== 'projekt') return false;
  const work = (d: ProjectDoc) => JSON.stringify([d.own, d.st, d.prog]);
  return work(doc) !== work(winner);
}

function parse(text: string) {
  try {
    return readRecord(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Takes the records of the account into those of the device. */
export function receive(docs: Docs, known: Known, cloud: ReadonlyMap<string, CloudRecord>) {
  const all = new Map(docs);
  const next: Known = { ...known };
  const keepCopy = (doc: ProjectDoc) => {
    const name = doc.name + ', druhá verzia';
    all.set(newId('p'), { ...doc, name, own: name });
  };
  for (const [id, remote] of cloud) {
    const seen = known[id]?.sent?.find((s) => s.rev === remote.rev) ?? known[id];
    if (seen?.rev === remote.rev) {
      next[id] = { rev: seen.rev, print: seen.print };
      continue;
    }
    const here = all.get(id);
    const there = remote.deleted ? undefined : parse(remote.doc);
    /* made by a newer version of the app, left alone until this one is updated */
    if (there === null) continue;

    const print = printOf(here);
    const take = () => {
      if (there) all.set(id, there);
      else all.delete(id);
      next[id] = { rev: remote.rev, print: printOf(there) };
    };
    const keep = () => {
      next[id] = { rev: remote.rev, print: CHANGED };
    };

    const unchanged = seen ? seen.print === print : !here || untouched(here);
    if (unchanged || !here || print === printOf(there)) {
      take();
    } else if (!there) {
      /* deleted there, changed here: the work wins over the deletion */
      if (seen || updOf(here) > remote.upd) keep();
      else take();
    } else if (here.t === 'projekt' && here.upd > updOf(there)) {
      if (worthKeeping(there, here)) keepCopy(there);
      keep();
    } else {
      if (worthKeeping(here, there)) keepCopy(here);
      take();
    }
  }
  /* the account does not have it any more, so it is sent there again */
  for (const id of Object.keys(next)) {
    if (next[id].rev && !cloud.has(id)) delete next[id];
  }
  return { docs: [...all] as Docs, known: next };
}

/** What has to be written to the account: a record, or undefined for a deleted one. */
export function outgoing(docs: Docs, known: Known) {
  const all = new Map(docs);
  const list = new Map<string, Doc | undefined>();
  for (const [id, doc] of all) {
    if (known[id] ? known[id].print !== printOf(doc) : !untouched(doc)) list.set(id, doc);
  }
  for (const id of Object.keys(known)) {
    if (known[id].print && !all.has(id)) list.set(id, undefined);
  }
  return list;
}

/** What stays on the device when another person signs in: only what the first one's account lacks. */
export const notKept = (docs: Docs, known: Known): Docs =>
  docs.filter(([id, doc]) => known[id]?.print !== printOf(doc));
