import { STORAGE_KEY } from '../store/storage-keys';

/** Where this device sends feedback. It comes only from the author's link, never from the code. */
export interface Connection {
  /** Id of the deployed Apps Script web app. */
  script: string;
  code: string;
}

const LINK_KEY = STORAGE_KEY + '-feedback-link';
const VALID = /^[\w-]{20,200}$/;

export function readConnection(): Connection | null {
  try {
    const saved = JSON.parse(localStorage.getItem(LINK_KEY) ?? 'null') as Connection | null;
    return saved && VALID.test(saved.script) && VALID.test(saved.code) ? saved : null;
  } catch {
    return null;
  }
}

export function keepConnection(script: string, code: string) {
  if (!VALID.test(script) || !VALID.test(code)) return false;
  try {
    localStorage.setItem(LINK_KEY, JSON.stringify({ script, code }));
    return true;
  } catch {
    return false;
  }
}
