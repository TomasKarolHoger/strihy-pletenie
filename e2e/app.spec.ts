import { expect, test } from '@playwright/test';

let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
});
test.afterEach(() => expect(errors).toEqual([]));

test('makes a new project and lists it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Nový projekt' }).click();
  await page.getByRole('button', { name: 'Čiapka', exact: true }).click();
  for (let step = 0; step < 3; step++) await page.getByRole('button', { name: 'Ďalej' }).click();
  await page.getByRole('button', { name: 'Vytvoriť návod' }).click();
  await expect(page.locator('#steps li').first()).toBeVisible();
  await page.goto('/#/');
  await expect(page.locator('.card')).toHaveCount(2);
});

test('counts rows and remembers them after a reload', async ({ page }) => {
  await page.goto('/#/projekt/pletiem');
  const counter = page.locator('.state .rc');
  await expect(counter).toHaveText('000');
  await page.locator('.stepper .up').click();
  await page.locator('.stepper .up').click();
  await expect(counter).toHaveText('002');
  await page.reload();
  await expect(counter).toHaveText('002');
  await page.getByRole('button', { name: 'O riadok späť' }).click();
  await page.getByRole('button', { name: 'O riadok späť' }).click();
  await expect(counter).toHaveText('000');
});

test('keeps a changed measure', async ({ page, isMobile }) => {
  await page.goto('/#/projekt/zadanie/miery');
  const length = page.locator('#over-len');
  /* on a computer the measures are one of the sections that open on a press */
  const open = async () => {
    if (!isMobile) await page.locator('[data-part="miery"] > summary').click();
  };
  await open();
  await length.fill('72');
  await length.blur();
  await page.reload();
  await open();
  await expect(length).toHaveValue('72');
});

test('prepares the pattern for printing', async ({ page, isMobile }) => {
  await page.addInitScript(() => (window.print = () => undefined));
  await page.goto('/#/projekt/navod');
  /* on a phone it is one of the options */
  if (isMobile) await page.getByRole('button', { name: 'Možnosti projektu' }).click();
  await page.getByRole('button', { name: 'Vytlačiť' }).click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#tlac h1')).toHaveText('Sveter Miška');
  await expect(page.locator('#tlac article h2').last()).toHaveText('Dokončenie');
});

test('no screen is wider than the window', async ({ page }) => {
  for (const screen of [
    '',
    'projekt/navod',
    'projekt/zadanie',
    'projekt/pletiem',
    'vzorky',
    'profil',
    'pomoc',
  ]) {
    await page.goto('/#/' + screen);
    await expect(page.locator('main :is(a, button):visible').first()).toBeVisible();
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra, screen).toBeLessThanOrEqual(0);
  }
});

test('opens without the internet', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  /* the first visit downloads the files, the next one is served from the device */
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const names = await caches.keys();
        const kept = await Promise.all(names.map(async (n) => (await caches.open(n)).keys()));
        return kept.flat().filter((r) => /\.(js|css|woff2)$/.test(new URL(r.url).pathname)).length;
      }),
    )
    .toBeGreaterThanOrEqual(4);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.card').first()).toBeVisible();
});

test.describe('drawing of a piece', () => {
  test.use({ serviceWorkers: 'block' });
  const step = '#steps li[data-k]';

  test('lifts the rows of the step under the pointer', async ({ page, isMobile }) => {
    test.skip(isMobile, 'there is no pointer');
    await page.goto('/#/projekt/navod');
    await page.locator(step).first().hover();
    await expect(page.locator('.pic.lifted .lift.on')).toHaveCount(1);
    await page.locator('.nums').hover();
    await expect(page.locator('.lift')).toHaveCount(0);
  });

  test('stays plain without a graphics card', async ({ page }) => {
    await page.goto('/#/projekt/navod');
    await expect(page.locator('#pic .fab:not(.waits) polygon').first()).toBeAttached();
    await expect(page.locator('#pic .fab image')).toHaveCount(0);
  });

  test('shows the knitted fabric', async ({ page, isMobile }) => {
    test.skip(isMobile, 'it is the same and it takes long');
    test.setTimeout(150_000);
    /* there is no graphics card here, so the processor is let to do its work */
    await page.context().route(/worker-\w+\.js$/, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace('swiftshader|', '');
      await route.fulfill({ response, body });
    });
    await page.goto('/#/projekt/navod');
    await page.getByRole('tab', { name: 'Rolák' }).click();
    await expect(page.locator('#pic .fab:not(.waits) image').first()).toBeAttached({
      timeout: 120_000,
    });
    await expect(page.locator('#pic .fab polygon')).toHaveCount(0);
  });
});
