/*
 * Saved projects and swatches in the browser. The records and the export file have the same
 * shape as in the original tool, so its export can be imported here.
 */
import { compute, fix, isPat } from '../pattern';
import type { Project } from '../pattern';
import { effective } from './effective';
import { EXAMPLE, EXAMPLE_NAME } from './example';
import { DOCS_KEY, MOVED_KEY, OLD_TOOL_KEY } from './storage-keys';

export const APP_ID = 'strihy-pletenie';

/** Where the knitting of one piece is: section, row counter, repeat and copy. */
export interface Progress {
  i?: number;
  rc?: number;
  op?: number;
  kus?: number;
  done?: boolean;
  /** Steps of the written instructions that were ticked off. */
  tick?: string[];
}

export type SwatchData = Pick<Project, 'mach' | 'two155' | 'ga' | 'yarn' | 'col' | 'pg'> & {
  pat: string;
};

export interface ProjectDoc {
  t: 'projekt';
  /** The shown name; `own` is what the user typed, empty for an automatic name. */
  name: string;
  own: string;
  st: Project;
  prog: Record<string, Progress>;
  piece: string;
  upd: number;
}

export interface SwatchDoc {
  t: 'vzorka';
  name: string;
  st: SwatchData;
}

export type Doc = ProjectDoc | SwatchDoc;
export type Docs = [id: string, doc: Doc][];

export const newId = (prefix: string) =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const exampleDocs = (): Docs => [
  [
    'pmy3fqdbvp66s',
    {
      t: 'projekt',
      name: EXAMPLE_NAME,
      own: EXAMPLE_NAME,
      st: fix(EXAMPLE),
      prog: {},
      piece: '',
      upd: 1,
    },
  ],
];

/** The saved records, or null when nothing was ever stored. */
export function readDocs(): Docs | null {
  try {
    const saved = JSON.parse(localStorage.getItem(DOCS_KEY) ?? 'null') as unknown;
    return Array.isArray(saved) ? (saved as Docs) : null;
  } catch {
    return null;
  }
}

export function writeDocs(docs: Docs): boolean {
  try {
    localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
    return true;
  } catch {
    return false;
  }
}

/**
 * Takes over, once, what the original tool saved in this browser. The newer of two versions of a
 * project stays. Returns the records, or the same array when there was nothing to take.
 */
export function takeOverOldTool(docs: Docs): Docs {
  try {
    if (localStorage.getItem(MOVED_KEY)) return docs;
    const old = JSON.parse(localStorage.getItem(OLD_TOOL_KEY) ?? 'null') as unknown;
    if (!Array.isArray(old)) return docs;
    const all = importDocs(docs, JSON.stringify({ app: APP_ID, docs: old })).docs;
    if (!writeDocs(all)) return docs;
    localStorage.setItem(MOVED_KEY, '1');
    return all;
  } catch {
    return docs;
  }
}

export const exportText = (docs: Docs) =>
  JSON.stringify({ app: APP_ID, version: 1, docs }, null, 1);

/* pattern ids from a file end up in the drawing, so unknown ones are dropped */
function cleanPatterns(st: Project) {
  for (const part of Object.keys(st.zo)) {
    st.zo[part] = st.zo[part].filter((z) => !z.p || isPat(z.p));
    if (!st.zo[part].length) delete st.zo[part];
  }
  for (const part of Object.keys(st.hm)) {
    if (!/^[a-z0-9]+$/.test(st.hm[part])) delete st.hm[part];
  }
  for (const id of Object.keys(st.pg)) {
    if (!isPat(id)) delete st.pg[id];
  }
  return st;
}

/** A record from a file or from the account, or nothing when it cannot be used. */
export function readRecord(value: unknown): Doc | null {
  const doc = value as Partial<ProjectDoc> | Partial<SwatchDoc> | null;
  if (!doc || typeof doc.st !== 'object' || !doc.st) return null;
  try {
    if (doc.t === 'vzorka') {
      const full = cleanPatterns(fix(doc.st as Partial<Project>));
      const { mach, two155, ga, yarn, col, pg } = full;
      const pat = isPat((doc.st as SwatchData).pat) ? (doc.st as SwatchData).pat : 'st';
      return { t: 'vzorka', name: String(doc.name), st: { mach, two155, ga, yarn, col, pg, pat } };
    }
    if (doc.t !== 'projekt') return null;
    const st = cleanPatterns(fix(doc.st as Project));
    compute(effective(st));
    return {
      t: 'projekt',
      name: String(doc.name ?? ''),
      own: String(doc.own ?? ''),
      st,
      prog: typeof doc.prog === 'object' && doc.prog ? doc.prog : {},
      piece: String(doc.piece ?? ''),
      upd: Number(doc.upd) || 0,
    };
  } catch {
    return null;
  }
}

/**
 * Adds the records of an export file. A record that is already here is replaced only by a
 * newer one. Throws when the file is not an export of this tool.
 */
export function importDocs(current: Docs, text: string) {
  const file = JSON.parse(text) as { app?: string; docs?: unknown };
  if (file.app !== APP_ID || !Array.isArray(file.docs)) throw new Error('not an export file');
  const all = new Map(current);
  let projects = 0;
  let swatches = 0;
  let skipped = 0;
  for (const entry of file.docs as unknown[]) {
    const [id, value] = Array.isArray(entry) ? entry : [];
    const doc = typeof id === 'string' && /^\w+$/.test(id) ? readRecord(value) : null;
    const old = all.get(id as string);
    if (!doc || (old?.t === 'projekt' && doc.t === 'projekt' && old.upd >= doc.upd)) {
      skipped++;
      continue;
    }
    all.set(id as string, doc);
    if (doc.t === 'projekt') projects++;
    else swatches++;
  }
  return { docs: [...all] as Docs, projects, swatches, skipped };
}
