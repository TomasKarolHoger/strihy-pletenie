import { exampleDocs } from '../store/docs';
import type { Docs, ProjectDoc } from '../store/docs';
import { notKept, outgoing, printOf, receive } from './sync';
import type { CloudRecord, Known } from './sync';

const project = (upd: number, own = 'Sveter'): ProjectDoc => ({
  ...(exampleDocs()[0][1] as ProjectDoc),
  name: own,
  own,
  upd,
});
const remote = (rev: string, doc: ProjectDoc, deleted = false): CloudRecord => ({
  rev,
  deleted,
  upd: doc.upd,
  doc: JSON.stringify(doc),
});
const cloud = (records: Record<string, CloudRecord>) => new Map(Object.entries(records));
const seen = (rev: string, doc?: ProjectDoc): Known[string] => ({ rev, print: printOf(doc) });
const names = (docs: Docs) => docs.map(([, d]) => d.name).sort();

describe('exchange with the account', () => {
  const old = project(100);
  const newer = project(200, 'Sveter 2');

  it('sends a new project and does not send it again', () => {
    const docs: Docs = [['p1', old]];
    expect([...outgoing(docs, {})]).toEqual([['p1', old]]);
    expect(outgoing(docs, { p1: seen('a', old) }).size).toBe(0);
  });

  it('does not send the example until it is worked on', () => {
    expect(outgoing(exampleDocs(), {}).size).toBe(0);
  });

  it('takes a change made on another device', () => {
    const next = receive([['p1', old]], { p1: seen('a', old) }, cloud({ p1: remote('b', newer) }));
    expect(names(next.docs)).toEqual(['Sveter 2']);
    expect(outgoing(next.docs, next.known).size).toBe(0);
  });

  it('sends and takes a deletion', () => {
    expect([...outgoing([], { p1: seen('a', old) })]).toEqual([['p1', undefined]]);
    const next = receive(
      [['p1', old]],
      { p1: seen('a', old) },
      cloud({ p1: remote('b', old, true) }),
    );
    expect(next.docs).toEqual([]);
    expect(outgoing(next.docs, next.known).size).toBe(0);
  });

  it('keeps the work when the project was deleted elsewhere', () => {
    const next = receive(
      [['p1', newer]],
      { p1: seen('a', old) },
      cloud({ p1: remote('b', old, true) }),
    );
    expect(names(next.docs)).toEqual(['Sveter 2']);
    expect(outgoing(next.docs, next.known).has('p1')).toBe(true);
  });

  it('keeps both versions when both devices changed the project', () => {
    const base = { p1: seen('a', project(50)) };
    const here = receive([['p1', newer]], base, cloud({ p1: remote('b', old) }));
    expect(names(here.docs)).toEqual(['Sveter 2', 'Sveter, druhá verzia']);
    expect(outgoing(here.docs, here.known).size).toBe(2);

    const there = receive([['p1', old]], base, cloud({ p1: remote('b', newer) }));
    expect(names(there.docs)).toEqual(['Sveter 2', 'Sveter, druhá verzia']);
    expect(there.docs.find(([id]) => id === 'p1')![1].name).toBe('Sveter 2');
    expect(outgoing(there.docs, there.known).size).toBe(1);
  });

  it('makes no second version when only the time of saving differs', () => {
    const next = receive([['p1', project(100)]], {}, cloud({ p1: remote('b', project(300)) }));
    expect(next.docs.length).toBe(1);
  });

  it('recognises its own write whose answer was lost', () => {
    const known: Known = { p1: { ...seen('a', old), sent: [seen('b', newer)] } };
    const later = project(300, 'Sveter 3');
    const next = receive([['p1', later]], known, cloud({ p1: remote('b', newer) }));
    expect(names(next.docs)).toEqual(['Sveter 3']);
    expect(outgoing(next.docs, next.known).has('p1')).toBe(true);
  });

  it('leaves alone what it cannot read', () => {
    const broken = { ...remote('b', newer), doc: '{"t":"nieco"}' };
    const next = receive([['p1', old]], { p1: seen('a', old) }, cloud({ p1: broken }));
    expect(names(next.docs)).toEqual(['Sveter']);
    expect(outgoing(next.docs, next.known).size).toBe(0);
  });

  it('sends again what the account has lost', () => {
    const next = receive([['p1', old]], { p1: seen('a', old) }, cloud({}));
    expect(outgoing(next.docs, next.known).has('p1')).toBe(true);
  });

  it('leaves the projects of one person out of the account of another', () => {
    const docs: Docs = [
      ['p1', old],
      ['p2', newer],
    ];
    expect(names(notKept(docs, { p1: seen('a', old) }))).toEqual(['Sveter 2']);
  });
});
