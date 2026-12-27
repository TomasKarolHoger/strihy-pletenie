/*
 * Names under which data is kept in the browser. Previews of pull requests run on the same
 * address as the real app, so each of them gets its own names and cannot damage real projects.
 */
export function previewScope(address: string) {
  const preview = /\/pr-preview\/(pr-\d+)\//.exec(address);
  return preview ? '-' + preview[1] : '';
}

export const STORAGE_KEY =
  'strihy-pletenie-next' + previewScope(globalThis.document?.baseURI ?? '');
export const DOCS_KEY = STORAGE_KEY + '-docs';
