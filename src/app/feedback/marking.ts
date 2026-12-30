import { PARTS } from '../input/input-screen';
import type { Workspace } from '../store/workspace';

/** The place of an idea that is not about any thing on the screen. */
export const IDEA = 'Nápad';

/* what a person sees as one thing, however many elements it is made of */
const THINGS =
  'button, a, input, select, textarea, label, summary, li, tr, p, h1, h2, h3, dt, dd, .now, .bar-title';
const LONGEST = 200;

const shorten = (text: string) => {
  return text.length > LONGEST ? text.slice(0, LONGEST - 1) + '…' : text;
};

const holds = (box: DOMRect, x: number, y: number) =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

/** The thing meant by a press at this place. */
export function thingAt(pressed: Element, x: number, y: number): Element {
  /* a disabled button lets the press through to what is under it */
  const disabled = [...pressed.querySelectorAll(':disabled')].find((e) =>
    holds(e.getBoundingClientRect(), x, y),
  );
  if (disabled) return disabled;
  const thing = pressed.closest(THINGS);
  if (thing) return thing;
  const drawing = pressed.closest('svg');
  /* a number in the drawing is a thing on its own, a line is not */
  if (drawing) return pressed.closest('text') ?? drawing;
  return pressed.closest('app-row-number') ?? pressed;
}

const KINDS: readonly [string, string][] = [
  ['button', 'Tlačidlo'],
  ['a', 'Odkaz'],
  ['input, select, textarea', 'Pole'],
  ['.st > li', 'Krok'],
  ['h1, h2, h3', 'Nadpis'],
  ['svg', 'Nákres'],
  ['text', 'V nákrese'],
];

/* a state of the counter is read as one number, not as three digits */
const withStates = (thing: Element, text: string) =>
  [...thing.querySelectorAll('app-row-number')].reduce((all, state) => {
    const digits = (state.textContent ?? '').replace(/\s/g, '');
    return all.replace([...digits].join(' '), digits);
  }, text);

const nameOf = (thing: Element) => {
  const label = thing.getAttribute('aria-label') ?? thing.getAttribute('title');
  if (label) return label;
  const field = thing as HTMLInputElement;
  if (field.labels?.length) return field.labels[0].textContent ?? '';
  /* only what can be seen, without hidden parts */
  return ((thing as HTMLElement).innerText ?? thing.textContent ?? '') || (field.value ?? '');
};

/** The marked thing in words, for the author. */
export function describe(thing: Element) {
  const box = thing.getBoundingClientRect();
  const large = box.width * box.height > 0.6 * innerWidth * innerHeight;
  if (large && !thing.matches(THINGS)) return 'Celá obrazovka';
  if (thing.matches('app-row-number')) {
    return 'Počítadlo: ' + (thing.textContent ?? '').replace(/\s/g, '');
  }
  const kind = KINDS.find(([selector]) => thing.matches(selector))?.[1];
  const name = shorten(withStates(thing, nameOf(thing).replace(/\s+/g, ' ').trim()));
  if (!kind) return name || 'Časť obrazovky';
  /* the name of a drawing begins with the word itself */
  if (name.startsWith(kind + ':')) return name;
  return name ? `${kind}: ${name}` : kind;
}

/** The way to the marked thing in the page, for the one who changes the code. */
export function pathOf(thing: Element) {
  const steps: string[] = [];
  for (let e: Element | null = thing; e && steps.length < 8; e = e.parentElement) {
    if (e.localName === 'app-root') break;
    const classes = [...e.classList].map((c) => '.' + c).join('');
    steps.unshift(e.localName + (e.id ? '#' + e.id : '') + classes);
  }
  return steps.join(' > ');
}

/** The way to exactly this element, as a selector. */
export function selectorOf(element: Element) {
  const steps: string[] = [];
  for (let e = element; e.localName !== 'app-root' && e.parentElement; e = e.parentElement) {
    steps.unshift(`:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`);
  }
  return ['app-root', ...steps].join(' > ');
}

/**
 * The marked thing after the app has drawn it again. A drawing is made anew when its room changes,
 * and it does when the strip above the app goes away.
 */
export function drawnAgain(before: Element, selector: string) {
  const found = document.querySelector(selector);
  if (!before.matches('text')) return found?.localName === before.localName ? found : null;
  const same = (e: Element | null) =>
    e?.localName === 'text' && e.textContent === before.textContent;
  if (same(found)) return found;
  /* in a drawing of another size there may be more or fewer numbers */
  const drawing = document.querySelector(selector.replace(/( > [^>]+)$/, ''))?.closest('svg');
  return [...(drawing?.querySelectorAll('text') ?? [])].find(same) ?? drawing ?? null;
}

/** The screen in the words of the app. */
export function placeOf(url: string, store: Workspace, thing: Element) {
  const [first, second, third] = url.split(/[?#]/)[0].split('/').filter(Boolean);
  if (first === 'novy') return `Nový projekt, krok ${second}`;
  if (first === 'projekt') {
    const piece = store.piece().name;
    if (second === 'pletiem') return `Pletiem, ${piece}`;
    /* on a wide screen the input and the instructions are side by side */
    if (thing.closest('#navod')) return `Návod, ${piece}`;
    const part =
      thing.closest<HTMLElement>('#zadanie [data-part]')?.dataset['part'] ??
      (second === 'zadanie' ? third : undefined);
    if (thing.closest('#zadanie') || second === 'zadanie') {
      return part && PARTS[part] ? `Zadanie, ${PARTS[part]}` : 'Zadanie';
    }
    return `Návod, ${piece}`;
  }
  const names: Record<string, string> = {
    vzorky: 'Vzorky',
    profil: 'Profil',
    pomoc: 'Pomoc',
    pripomienky: 'Pripomienky',
  };
  return names[first] ?? 'Projekty';
}
