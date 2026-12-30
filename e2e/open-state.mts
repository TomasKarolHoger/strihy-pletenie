/*
 * Opens the app in the state in which a feedback was sent and makes a picture of it, with the
 * marked thing in an orange frame. The state is the .json file next to the picture on Drive. The
 * files belong to the user, so they must never get into the repository.
 *
 *   npm run build && node e2e/server.mjs &
 *   node --experimental-strip-types e2e/open-state.mts state.json [picture.png] [address]
 *
 * For exactly the same app, build the commit that is in the state as `build`.
 */
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { openState } from './state.ts';
import type { State } from './state.ts';

const [file, picture = 'state.png', address] = process.argv.slice(2);
const state = JSON.parse(await readFile(file, 'utf8')) as State;
const browser = await chromium.launch();
const { page, missing } = await openState(browser, state, address);
if (state.thing) {
  const thing = page.locator(state.thing);
  if (await thing.count()) {
    await thing.evaluate((e) => ((e as HTMLElement).style.outline = '4px solid #f07800'));
  } else missing.push(state.thing);
}
await page.screenshot({ path: picture });
console.log({ url: state.url, build: state.build, at: new Date(state.at), missing, picture });
await browser.close();
