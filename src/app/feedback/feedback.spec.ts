import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { App } from '../app';
import { routes } from '../app.routes';
import { STORAGE_KEY } from '../store/storage-keys';
import { whenSent } from './dates';
import { join } from './dictation';

const SCRIPT = 'AKfycb_test-deployment-0001';
const CODE = 'c'.repeat(32);
const LINK_KEY = STORAGE_KEY + '-feedback-link';

interface Call {
  code: string;
  action: string;
  item?: Record<string, unknown>;
  id?: string;
  message?: { text: string };
}

/* the sheet, as the app sees it */
function sheet() {
  const calls: Call[] = [];
  const state = { offline: false, items: [] as object[] };
  vi.stubGlobal('fetch', async (url: string, options: { body: string }) => {
    if (!url.includes('script.google.com')) throw new Error('no font in tests');
    if (state.offline) throw new TypeError('offline');
    const call = JSON.parse(options.body) as Call;
    calls.push(call);
    const right = url.includes(SCRIPT) && call.code === CODE;
    const body = right ? { ok: true, items: state.items } : { ok: false, error: 'code' };
    return { json: async () => body };
  });
  return { calls, state };
}

async function render(url: string) {
  TestBed.configureTestingModule({
    providers: [provideRouter(routes, withComponentInputBinding())],
  });
  const fixture = TestBed.createComponent(App);
  document.body.append(fixture.nativeElement);
  const router = TestBed.inject(Router);
  const page = fixture.nativeElement as HTMLElement;
  const go = async (to: string) => {
    await router.navigateByUrl(to);
    await fixture.whenStable();
  };
  const click = async (target: Element) => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  };
  const find = (label: string) => page.querySelector(`[aria-label="${label}"]`)!;
  const start = () => click(find('Poslať pripomienku'));
  const field = () => page.querySelector<HTMLTextAreaElement>('.fb-field textarea')!;
  const write = async (text: string) => {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const toast = () => page.querySelector('#toast')?.textContent ?? '';
  await go(url);
  return { page, router, go, click, find, start, field, write, toast };
}

const connect = () =>
  localStorage.setItem(LINK_KEY, JSON.stringify({ script: SCRIPT, code: CODE }));

describe('feedback', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('can be started from every screen', async () => {
    sheet();
    const { page, go } = await render('/');
    for (const { path } of routes) {
      if (path === '**' || path?.startsWith('spojit')) continue;
      const url = '/' + path!.replace(':step', '2').replace(':part', 'strih');
      await go(url);
      expect(page.querySelectorAll('[appFeedbackButton]').length, url).toBe(1);
    }
  });

  it('marks a thing without using it and sends the text', async () => {
    connect();
    const { calls } = sheet();
    const { page, router, start, click, field, write, toast } = await render('/pomoc');
    await start();
    expect(page.querySelector('.fb-strip')).toBeTruthy();
    await click(page.querySelector('.side nav a')!);
    expect(router.url).toBe('/pomoc');
    expect(page.querySelector('.fb-strip')).toBeNull();

    /* another press moves the mark */
    await click(page.querySelector('.help h2')!);
    expect(field()).toBeTruthy();
    await write('Toto je dlhé.');
    await click(page.querySelector('.fb-send')!);
    await vi.waitFor(() => expect(toast()).toContain('odoslané'));

    expect(page.querySelector('.fb-line')).toBeNull();
    expect(calls.map((c) => c.action)).toEqual(['send']);
    expect(calls[0].item).toMatchObject({
      text: 'Toto je dlhé.',
      where: 'Pomoc',
      what: 'Nadpis: Ako sa to počíta',
      address: '/pomoc',
    });
  });

  it('keeps the text without the internet and sends it later', async () => {
    connect();
    const { calls, state } = sheet();
    state.offline = true;
    const { page, start, click, write, toast, go } = await render('/pomoc');
    await start();
    await click(page.querySelector('.help h2')!);
    await write('Neskôr.');
    await click(page.querySelector('.fb-send')!);
    await vi.waitFor(() => expect(toast()).toContain('Uložené'));
    expect(localStorage.getItem(STORAGE_KEY + '-feedback')).toContain('Neskôr.');
    await go('/pripomienky');
    expect(page.querySelector('.fb-card')?.textContent).toContain('Čaká na odoslanie');

    state.offline = false;
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(calls.some((c) => c.action === 'send')).toBe(true));
    await vi.waitFor(() =>
      expect(page.querySelector('.fb-card')?.textContent).toContain('Odoslané'),
    );
  });

  it('takes back a cancelled text', async () => {
    sheet();
    const { page, start, click, find, field, write } = await render('/pomoc');
    await start();
    await click(page.querySelector('.help h2')!);
    await write('Omylom zrušené');
    await click(find('Zrušiť'));
    expect(field()).toBeNull();
    await click(page.querySelector('#toast button')!);
    expect(field().value).toBe('Omylom zrušené');
  });

  it('shows the states and sends a reply', async () => {
    connect();
    const { calls, state } = sheet();
    const base = { at: Date.now(), where: 'Pletiem', thumb: '' };
    const message = { id: 'm1', from: 'author', text: 'Stačí to?', at: Date.now() };
    state.items = [
      { ...base, id: 'one', text: 'Väčšie písmo', state: 'working', messages: [message] },
      { ...base, id: 'two', text: 'Iná farba', state: 'done', messages: [message] },
    ];
    const { page, click, write } = await render('/pripomienky');
    await vi.waitFor(() => expect(page.querySelectorAll('.fb-card').length).toBe(2));
    const [first, second] = page.querySelectorAll('.fb-card');
    expect(first.textContent).toContain('Pracuje sa na tom');
    expect(second.textContent).toContain('Hotovo');
    expect(second.querySelector('.fb-answer')).toBeNull();

    await click(first.querySelector('.fb-answer')!);
    await write('Áno.');
    await click(page.querySelector('.fb-send')!);
    await vi.waitFor(() => expect(calls.at(-1)?.action).toBe('reply'));
    expect(calls.at(-1)).toMatchObject({ id: 'one', message: { text: 'Áno.' } });
    expect(first.textContent).toContain('Vaša odpoveď');
  });

  it('connects the device by the link and does not keep the code in the address', async () => {
    sheet();
    const { page, router, go } = await render('/pripomienky');
    expect(page.textContent).toContain('ešte nie je spojené');
    await go('/spojit/short/code');
    expect(localStorage.getItem(LINK_KEY)).toBeNull();
    await go(`/spojit/${SCRIPT}/${CODE}`);
    expect(router.url).toBe('/pripomienky');
    expect(JSON.parse(localStorage.getItem(LINK_KEY)!)).toEqual({ script: SCRIPT, code: CODE });
    await vi.waitFor(() => expect(page.textContent).not.toContain('ešte nie je spojené'));
  });

  it('joins dictated sentences', () => {
    expect(join('', 'nerozumiem tomu')).toBe('Nerozumiem tomu');
    expect(join('Nerozumiem tomu.', ' čo s tým')).toBe('Nerozumiem tomu. Čo s tým');
    expect(join('Nerozumiem', 'tomu')).toBe('Nerozumiem tomu');
    expect(join('Nerozumiem ', ' ')).toBe('Nerozumiem ');
  });

  it('writes the day in words', () => {
    const now = new Date(2026, 11, 28, 12);
    expect(whenSent(new Date(2026, 11, 28, 10, 42).getTime(), now)).toBe('Dnes 10:42');
    expect(whenSent(new Date(2026, 11, 27, 18, 5).getTime(), now)).toBe('Včera 18:05');
    expect(whenSent(new Date(2026, 11, 22).getTime(), now)).toBe('22. decembra');
  });
});
