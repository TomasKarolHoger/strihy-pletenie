import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openState } from './state';

/* requests of a service worker could not be answered here */
test.use({ serviceWorkers: 'block' });

/* the link of the author and the sheet, only pretended */
async function connect(page: Page) {
  const items: Record<string, string>[] = [];
  await page.addInitScript(() => {
    const link = { script: 'A'.repeat(30), code: 'secret'.repeat(5) };
    localStorage.setItem('strihy-pletenie-next-feedback-link', JSON.stringify(link));
  });
  await page.route('https://script.google.com/**', (route) => {
    const call = route.request().postDataJSON();
    if (call.action === 'send') items.push(call.item);
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { ok: true, items: [] },
    });
  });
  return items;
}

const seen = (page: Page) =>
  page.evaluate(() => ({
    text: document.querySelector<HTMLElement>('main')!.innerText,
    fields: [...document.querySelectorAll<HTMLInputElement>('main input')].map((f) => f.value),
    disabled: [...document.querySelectorAll('main button')].map((b) => b.matches(':disabled')),
    scrolled: document.documentElement.scrollTop,
  }));

async function sendIdea(page: Page, items: Record<string, string>[]) {
  await page.getByRole('button', { name: 'Poslať pripomienku' }).click();
  await page.locator('.fb-field textarea').fill('Nápad');
  await page.locator('.fb-send').click();
  await expect.poll(() => items.length).toBe(1);
  expect(items[0]['appState']).not.toContain('secret');
  return JSON.parse(items[0]['appState']);
}

test('knitting can be opened as it was when feedback was sent', async ({ page, browser }) => {
  const items = await connect(page);
  await page.goto('/#/projekt/pletiem');
  await page.locator('.stepper .up').click();
  await page.getByRole('button', { name: 'O 10 riadkov dopredu' }).click();
  await expect(page.locator('.state .rc')).not.toHaveText('001');
  /* on a phone the icon is above, so the page is scrolled to it first */
  await page.getByRole('button', { name: 'Poslať pripomienku' }).scrollIntoViewIfNeeded();
  const before = await seen(page);
  const { page: again, missing } = await openState(browser, await sendIdea(page, items));
  expect(missing).toEqual([]);
  expect(await seen(again)).toEqual(before);
  await again.context().close();
});

test('an unfinished change can be opened with the steps back', async ({ page, browser }) => {
  const items = await connect(page);
  await page.goto('/#/projekt/zadanie/miery');
  const section = page.locator('[data-part="miery"]');
  if (!(await section.evaluate((d: HTMLDetailsElement) => d.open))) {
    await section.locator('> summary').click();
  }
  const length = page.locator('#over-len');
  await length.fill('72');
  await length.blur();
  await length.fill('7');
  await length.evaluate((field) => field.scrollIntoView({ block: 'center' }));
  const before = await seen(page);
  const state = await sendIdea(page, items);
  const { page: again, missing } = await openState(browser, state);
  expect(missing).toEqual([]);
  expect(await seen(again)).toEqual(before);
  await expect(again.getByRole('button', { name: 'Vrátiť zmenu' })).toBeEnabled();
  await again.context().close();
});

test('a drawing stays marked when it is drawn again', async ({ page }) => {
  await page.goto('/#/projekt/pletiem');
  const drawing = page.locator('svg.pic');
  await expect(drawing).toBeVisible();
  await page.getByRole('button', { name: 'Poslať pripomienku' }).click();
  await expect(page.locator('.fb-strip')).toBeVisible();
  await drawing.click({ position: { x: 4, y: 150 } });
  /* the strip is gone, so the drawing has more room */
  await expect(page.locator('.fb-strip')).toHaveCount(0);
  await expect(page.locator('.fb-frame')).toBeVisible();
  const box = (await drawing.boundingBox())!;
  await expect
    .poll(async () => (await page.locator('.fb-frame').boundingBox())!.width)
    .toBeGreaterThan(box.width - 12);
});

test('the marked thing can be found again', async ({ page, browser }) => {
  const items = await connect(page);
  await page.goto('/#/projekt/navod');
  await page.getByRole('button', { name: 'Poslať pripomienku' }).click();
  const step = page.locator('#steps li').nth(3);
  const text = await step.innerText();
  await step.click();
  await page.locator('.fb-field textarea').fill('Nerozumiem');
  await page.locator('.fb-send').click();
  await expect.poll(() => items.length, { timeout: 15_000 }).toBe(1);
  const state = JSON.parse(items[0]['appState']);
  const { page: again } = await openState(browser, state);
  expect(await again.locator(state.thing).innerText()).toBe(text);
  await again.context().close();
});
