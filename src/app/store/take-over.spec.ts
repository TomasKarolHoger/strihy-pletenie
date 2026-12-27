import { exampleDocs, takeOverOldTool } from './docs';
import { MOVED_KEY, OLD_TOOL_KEY } from './storage-keys';

describe('projects of the original tool', () => {
  beforeEach(() => localStorage.clear());

  it('are taken over once', () => {
    const [id, example] = exampleDocs()[0];
    const changed = { ...example, name: 'Môj sveter', own: 'Môj sveter', upd: 5 };
    const old = JSON.stringify([[id, changed]]);
    localStorage.setItem(OLD_TOOL_KEY, old);

    const docs = takeOverOldTool(exampleDocs());
    expect(docs.map((d) => d[1].name)).toEqual(['Môj sveter']);
    expect(localStorage.getItem(MOVED_KEY)).toBe('1');
    expect(localStorage.getItem(OLD_TOOL_KEY)).toBe(old);

    const later = exampleDocs();
    expect(takeOverOldTool(later)).toBe(later);
  });
});
