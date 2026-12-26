/** On a phone only the first sections start open. */
export const openOnStart = (always: boolean) =>
  always || !globalThis.matchMedia?.('(max-width:780px)').matches ? '' : null;
