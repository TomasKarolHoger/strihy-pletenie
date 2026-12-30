import type { Browser } from '@playwright/test';

/** What src/app/feedback/app-state.ts sends with each feedback. */
export interface State {
  version: number;
  build: string;
  at: number;
  url: string;
  open: unknown;
  docs: unknown;
  prefs: unknown;
  view: unknown;
  window: {
    width: number;
    height: number;
    scale: number;
    touch: boolean;
    dark: boolean;
    zone: string;
    language: string;
    browser: string;
  };
  page: {
    x: number;
    y: number;
    unfolded: string[];
    fields: { at: string; value: string; checked?: boolean }[];
    scrolled: { at: string; x: number; y: number }[];
  };
  thing?: string;
}

const KEY = 'strihy-pletenie-next';

/** Opens the app as it was. Returns the page and what of the state was not found in it. */
export async function openState(
  browser: Browser,
  state: State,
  address = 'http://localhost:4300/',
) {
  if (state.version !== 1) throw new Error('Unknown version of the state: ' + state.version);
  const { window: w, page: shown } = state;
  const context = await browser.newContext({
    viewport: { width: w.width, height: w.height },
    deviceScaleFactor: w.scale,
    isMobile: w.touch,
    hasTouch: w.touch,
    colorScheme: w.dark ? 'dark' : 'light',
    timezoneId: w.zone,
    locale: w.language,
    userAgent: w.browser,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(state.at);
  await page.addInitScript(
    ([key, { open, docs, prefs, view }]) => {
      /* only for the first time, so the app can be used and loaded again after that */
      if (sessionStorage.getItem('opened')) return;
      sessionStorage.setItem('opened', '1');
      localStorage.setItem(key, JSON.stringify(open));
      localStorage.setItem(key + '-docs', JSON.stringify(docs));
      localStorage.setItem(key + '-prefs', JSON.stringify(prefs));
      sessionStorage.setItem(key + '-view', JSON.stringify(view));
    },
    [KEY, state] as const,
  );
  await page.goto(address + '#' + state.url);
  await page.locator('main').first().waitFor();
  await page.evaluate(() => document.fonts.ready);

  const missing = await page.evaluate(async (shown) => {
    const missing: string[] = [];
    const find = (at: string) => {
      const element = document.querySelector(at);
      if (!element) missing.push(at);
      return element;
    };
    const drawn = () =>
      new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await drawn();
    for (const details of document.querySelectorAll<HTMLDetailsElement>('app-root details[open]')) {
      if (!shown.unfolded.some((at) => details.matches(at))) details.open = false;
    }
    for (const at of shown.unfolded) {
      const details = find(at) as HTMLDetailsElement | null;
      if (details) details.open = true;
    }
    await drawn();
    /* what was written in a field but not confirmed yet */
    for (const { at, value, checked } of shown.fields) {
      const field = find(at) as HTMLInputElement | null;
      if (!field) continue;
      if (field.value !== value) field.value = value;
      if (checked !== undefined && field.checked !== checked) field.checked = checked;
    }
    await drawn();
    document.documentElement.scrollTo({ left: shown.x, top: shown.y, behavior: 'instant' });
    for (const { at, x, y } of shown.scrolled) {
      find(at)?.scrollTo({ left: x, top: y, behavior: 'instant' });
    }
    await drawn();
    return missing;
  }, shown);
  return { page, missing };
}
