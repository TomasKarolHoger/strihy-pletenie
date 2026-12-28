/*
 * A picture of the screen without asking for any permission: a copy of the page with its styles is
 * placed into an SVG image of the same size, so the browser lays it out in the same way.
 */
const SVG = 'http://www.w3.org/2000/svg';
const XHTML = 'http://www.w3.org/1999/xhtml';
/* the longer side of the picture in pixels */
const LONGEST = 1900;
const THUMB = { w: 168, h: 120 };

export interface Snapshot {
  picture: string;
  thumb: string;
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/* an image cannot load a font, so the font is put into it */
async function fontRules() {
  const link = document.querySelector<HTMLLinkElement>('link[href*="fonts.googleapis.com"]');
  if (!link) return '';
  const css = await (await fetch(link.href)).text();
  /* Slovak needs only these two sets of letters */
  const rules = [...css.matchAll(/\/\* (latin|latin-ext) \*\/\s*(@font-face\s*{[^}]*})/g)];
  const files = new Map<string, Promise<string>>();
  const embedded = rules.map(async ([, , rule]) => {
    const url = /url\((https:[^)]+)\)/.exec(rule)?.[1];
    if (!url) return rule;
    if (!files.has(url)) {
      files.set(
        url,
        fetch(url)
          .then((r) => r.blob())
          .then(dataUrl),
      );
    }
    return rule.replace(url, await files.get(url)!);
  });
  return (await Promise.all(embedded)).join('\n');
}
let fonts: Promise<string> | undefined;

/* as they were written, a rule read back from the browser can lose a border with a variable */
async function ownRules() {
  const texts = [...document.styleSheets].map(async ({ href, ownerNode }) => {
    if (!href) return ownerNode?.textContent ?? '';
    /* a sheet of another site is only the font */
    return href.startsWith(location.origin) ? (await fetch(href)).text() : '';
  });
  return (await Promise.all(texts)).join('\n');
}

/* where a sticky element would be if it did not stick */
function stuckBy(element: HTMLElement) {
  const { cssText } = element.style;
  const now = element.getBoundingClientRect();
  Object.assign(element.style, { position: 'relative', inset: 'auto' });
  const natural = element.getBoundingClientRect();
  element.style.cssText = cssText;
  if (!cssText) element.removeAttribute('style');
  return { x: now.left - natural.left, y: now.top - natural.top };
}

/* a copy that looks like the page now: with what was typed and where it was scrolled */
function copyOfPage() {
  const body = document.body.cloneNode(true) as HTMLElement;
  const live = document.body.querySelectorAll('*');
  const copies = body.querySelectorAll('*');
  live.forEach((element, i) => {
    if (!(element instanceof HTMLElement)) return;
    const copy = copies[i] as HTMLElement;
    if (element instanceof HTMLInputElement) {
      copy.setAttribute('value', element.value);
      copy.toggleAttribute('checked', element.checked);
    } else if (element instanceof HTMLSelectElement) {
      [...copy.children].forEach((option, k) =>
        option.toggleAttribute('selected', k === element.selectedIndex),
      );
    }
    const style = getComputedStyle(element);
    if (style.position === 'sticky') {
      const { x, y } = stuckBy(element);
      Object.assign(copy.style, { position: 'relative', inset: `${y}px auto auto ${x}px` });
    }
    /* a scroll bar that takes no room here would take it in the image */
    const borders = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    if (
      element.scrollHeight > element.clientHeight &&
      element.offsetWidth - borders - element.clientWidth < 1
    ) {
      copy.style.scrollbarWidth = 'none';
    }
    /* an image cannot be scrolled, so the content is moved instead */
    if (element.scrollTop || element.scrollLeft) {
      for (const child of copy.children) {
        (child as HTMLElement).style.translate = `${-element.scrollLeft}px ${-element.scrollTop}px`;
      }
    }
  });
  body.querySelectorAll('[data-feedback], script, #tlac').forEach((e) => e.remove());
  const comments = document.createTreeWalker(body, NodeFilter.SHOW_COMMENT);
  const found: Node[] = [];
  while (comments.nextNode()) found.push(comments.currentNode);
  found.forEach((c) => (c as Comment).remove());
  body.style.marginTop = `${-scrollY}px`;
  return body;
}

async function drawPage(dark: boolean) {
  /* the copy is made first, the page may change while the font is loading */
  const page = copyOfPage();
  const root = document.documentElement;
  const w = root.clientWidth;
  const h = innerHeight;
  const svg = document.createElementNS(SVG, 'svg');
  for (const { name, value } of [...root.attributes]) svg.setAttribute(name, value);
  svg.setAttribute('data-theme', dark ? 'dark' : 'light');
  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(h));
  const style = document.createElementNS(SVG, 'style');
  const frame = document.createElementNS(SVG, 'foreignObject');
  frame.setAttribute('width', '100%');
  frame.setAttribute('height', '100%');
  page.setAttribute('xmlns', XHTML);
  frame.append(page);
  svg.append(style, frame);
  fonts ??= fontRules();
  /* a link inside an image is no link for the browser, so it would lose its line */
  style.textContent =
    ':where(a[href]) { text-decoration: underline; }' +
    (await ownRules()) +
    (await fonts.catch(() => {
      fonts = undefined;
      return '';
    }));
  const image = new Image();
  image.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  return { image, w, h };
}

/** The app as it is on the screen, with the marked thing in a frame, and a small cut-out of it. */
export async function takeSnapshot(thing: Element, dark: boolean): Promise<Snapshot> {
  const box = thing.getBoundingClientRect();
  const page = getComputedStyle(document.body);
  const background = page.backgroundColor;
  /* the strip and the writing line are not a part of the app */
  const top = parseFloat(page.paddingTop) || 0;
  const bottom = parseFloat(page.paddingBottom) || 0;
  const { image, w, h } = await drawPage(dark);
  const height = h - top - bottom;
  const scale = Math.min(devicePixelRatio || 1, 2, LONGEST / Math.max(w, height));

  const canvas = (cw: number, ch: number) => {
    const element = document.createElement('canvas');
    element.width = Math.round(cw);
    element.height = Math.round(ch);
    const context = element.getContext('2d')!;
    context.fillStyle = background;
    context.fillRect(0, 0, element.width, element.height);
    return { element, context };
  };

  /* a small thing is in the middle of the cut-out, of a big one its beginning is shown */
  const cutW = Math.min(Math.max(box.width, 70), 260);
  const cutH = (cutW * THUMB.h) / THUMB.w;
  const cutX = box.width < cutW ? box.left - (cutW - box.width) / 2 : box.left;
  const cutY = box.height < cutH ? box.top - (cutH - box.height) / 2 : box.top;
  const small = canvas(THUMB.w, THUMB.h);
  const zoom = THUMB.w / cutW;
  small.context.drawImage(image, -cutX * zoom, -cutY * zoom, w * zoom, h * zoom);

  const full = canvas(w * scale, height * scale);
  full.context.scale(scale, scale);
  full.context.drawImage(image, 0, -top, w, h);
  full.context.strokeStyle = dark ? '#c3b3f5' : '#6650a4';
  full.context.lineWidth = 4;
  full.context.beginPath();
  full.context.roundRect(box.left - 4, box.top - top - 4, box.width + 8, box.height + 8, 10);
  full.context.stroke();

  return {
    picture: full.element.toDataURL('image/jpeg', 0.82),
    thumb: small.element.toDataURL('image/jpeg', 0.8),
  };
}
