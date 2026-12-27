import { previewScope } from './storage-keys';

describe('storage names', () => {
  it('keeps the data of every preview apart from the real app', () => {
    expect(previewScope('https://example.org/strihy-pletenie/next/')).toBe('');
    expect(previewScope('https://example.org/strihy-pletenie/pr-preview/pr-12/')).toBe('-pr-12');
  });
});
