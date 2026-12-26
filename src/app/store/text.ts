import { fmt } from '../pattern';

/** A number typed by the user, with a decimal comma or point. */
export function parseNumber(text: string): number | null {
  const x = parseFloat(text.replace(/\s/g, '').replace('−', '-').replace(',', '.'));
  return isFinite(x) ? x : null;
}

/** A number as shown in an input field. */
export const inputValue = (x: unknown) => (typeof x === 'number' && isFinite(x) ? fmt(x, 2) : '');
export const round2 = (x: number) => Math.round(x * 100) / 100;
export const low1 = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
