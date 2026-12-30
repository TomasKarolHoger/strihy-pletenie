import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { App } from '../app';
import { routes } from '../app.routes';
import { STORAGE_KEY } from '../store/storage-keys';
import { whenSent } from './dates';
import { join } from './dictation';
import { describe as inWords } from './marking';

const SCRIPT = 'AKfycb_test-deployment-0001';
const CODE = 'c'.repeat(32);
const LINK_KEY = STORAGE_KEY + '-feedback-link';

interface Call {
  code: string;
  action: string;
  item?: Record<string, unknown>;
  id?: string;
  text?: string;
  message?: { text: string };
}

/* the sheet, as the app sees it */
function sheet() {
  const calls: Call[] = [];
  const state = { offline: false, editError: '', items: [] as object[] };
  vi.stubGlobal('fetch', async (url: string, options: { body: string }) => {
    if (!url.includes('script.google.com')) throw new Error('no font in tests');
    if (state.offline) throw new TypeError('offline');
    const call = JSON.parse(options.body) as Call;
    calls.push(call);
    const right = url.includes(SCRIPT) && call.code === CODE;
    const error = !right ? 'code' : call.action === 'edit' ? state.editError : '';
    const body = error ? { ok: false, error } : { ok: true, items: state.items };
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
      what: 'Nadpis: Ako odmerať vzorku',
      address: '/pomoc',
    });
    const state = JSON.parse(String(calls[0].item!['appState']));
    expect(state).toMatchObject({ version: 1, url: '/pomoc', open: { name: 'Sveter Miška' } });
    expect(state.thing).toContain(':nth-child');
    /* the link to the author stays in the device */
    expect(calls[0].item!['appState']).not.toContain(CODE);
  });

  it('sends an idea that is not about any thing', async () => {
    connect();
    const { calls, state } = sheet();
    const { page, start, field, write, toast, go } = await render('/pomoc');
    await start();
    await write('Chcem tlačiť.');
    field().form!.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(toast()).toContain('odoslané'));
    expect(calls[0].item).toMatchObject({ text: 'Chcem tlačiť.', where: 'Nápad', what: '' });
    expect(JSON.parse(String(calls[0].item!['appState'])).url).toBe('/pomoc');
    await start();
    expect(field().value).toBe('');
    state.items = [{ ...calls[0].item, state: 'sent', messages: [] }];
    await go('/pripomienky');
    await vi.waitFor(() => expect(page.querySelector('.fb-card .fb-idea')).toBeTruthy());
  });

  it('keeps what was written when a thing is marked after that', async () => {
    sheet();
    const { page, start, click, field, write } = await render('/pomoc');
    await start();
    await write('Toto');
    await click(page.querySelector('.help h2')!);
    expect(page.querySelector('.fb-strip')).toBeNull();
    expect(field().value).toBe('Toto');
  });

  describe('changing a sent text', () => {
    const base = { at: Date.now(), where: 'Pletiem', thumb: '', messages: [] };
    const open = async (editError = '') => {
      connect();
      const { calls, state } = sheet();
      state.editError = editError;
      state.items = [
        { ...base, id: 'one', text: 'Pôvodný', state: 'sent' },
        { ...base, id: 'two', text: 'Schválený', state: 'approved' },
      ];
      const app = await render('/pripomienky');
      const card = () => app.page.querySelector('[data-id="one"]')!;
      await vi.waitFor(() => expect(card()).toBeTruthy());
      const write = async (text: string) => {
        await app.click(card().querySelector('.fb-edit')!);
        const field = card().querySelector('textarea')!;
        expect(field.value).toBe('Pôvodný');
        field.value = text;
        field.dispatchEvent(new Event('input'));
        await new Promise((r) => setTimeout(r));
      };
      return { ...app, calls, state, card, write };
    };

    it('is possible only until it is approved', async () => {
      const { page, calls, card, write, click, toast } = await open();
      expect(page.querySelectorAll('.fb-edit').length).toBe(1);
      await write('Nový');
      await click(card().querySelector('.pri')!);
      await vi.waitFor(() => expect(toast()).toContain('Úprava je odoslaná'));
      expect(calls.at(-1)).toMatchObject({ action: 'edit', id: 'one', text: 'Nový' });
      expect(card().textContent).toContain('Nový');
      expect(card().textContent).toContain('upravené');
    });

    it('can be cancelled and taken back', async () => {
      const { page, calls, card, write, click } = await open();
      await write('Nový');
      await click(card().querySelector('.ghost')!);
      expect(card().querySelector('h2')!.textContent).toBe('Pôvodný');
      await click(page.querySelector('#toast button')!);
      expect(card().querySelector('textarea')!.value).toBe('Nový');
      expect(calls.some((c) => c.action === 'edit')).toBe(false);
    });

    it('waits for the new script and does not hold up the rest', async () => {
      const { page, calls, card, write, click, go } = await open('action');
      await write('Nový');
      await click(card().querySelector('.pri')!);
      await vi.waitFor(() => expect(page.textContent).toContain('nový skript'));
      expect(card().textContent).toContain('Čaká na odoslanie');
      await go('/pomoc');
      await go('/pripomienky');
      await vi.waitFor(() => expect(calls.filter((c) => c.action === 'edit').length).toBe(2));
      await vi.waitFor(() => expect(calls.at(-1)?.action).toBe('list'));
      expect(card().textContent).toContain('Nový');
    });

    it('shows the approved text when it came too late', async () => {
      const { state, card, write, click, toast } = await open('closed');
      await write('Nový');
      state.items = [{ ...base, id: 'one', text: 'Pôvodný', state: 'approved' }];
      await click(card().querySelector('.pri')!);
      await vi.waitFor(() => expect(toast()).toContain('už sa nedá upraviť'));
      expect(card().textContent).toContain('Pôvodný');
      expect(card().textContent).toContain('Schválené');
      expect(card().querySelector('.fb-edit')).toBeNull();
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

  it('names a drawing only once', () => {
    document.body.innerHTML =
      '<svg aria-label="Nákres: Rukáv, šírka 29,3 cm"></svg><svg aria-label="Rozpletený diel"></svg>';
    const [first, second] = document.querySelectorAll('svg');
    expect(inWords(first)).toBe('Nákres: Rukáv, šírka 29,3 cm');
    expect(inWords(second)).toBe('Nákres: Rozpletený diel');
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
