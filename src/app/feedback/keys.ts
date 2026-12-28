/** With a mouse the Enter key finishes the writing. On a phone it makes a new line. */
export function finishes(event: Event) {
  const { isComposing, shiftKey } = event as KeyboardEvent;
  return !isComposing && !shiftKey && !!window.matchMedia?.('(pointer: fine)').matches;
}
