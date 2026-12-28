import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { STORAGE_KEY } from './store/storage-keys';
import { Workspace } from './store/workspace';

async function render(url = '/projekt/zadanie') {
  TestBed.configureTestingModule({
    providers: [provideRouter(routes, withComponentInputBinding())],
  });
  const fixture = TestBed.createComponent(App);
  const router = TestBed.inject(Router);
  const settle = () => fixture.whenStable();
  const go = async (to: string) => {
    await router.navigateByUrl(to);
    await settle();
  };
  await go(url);
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text || b.getAttribute('aria-label') === text,
    )!;
  const input = (id: string) => page.querySelector<HTMLInputElement>('#' + id)!;
  const type = async (id: string, value: string) => {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
    await settle();
  };
  const click = async (element: Element) => {
    (element as HTMLElement).click();
    await settle();
  };
  return { page, settle, go, click, button, input, type, router, store: TestBed.inject(Workspace) };
}

describe('input screen', () => {
  beforeEach(() => localStorage.clear());

  it('opens with the example project', async () => {
    const { page, input } = await render();
    expect(page.querySelectorAll('.gar button').length).toBe(17);
    expect(input('own-B').value).toBe('85');
    expect(input('over-len').value).toBe('60');
  });

  it('recalculates after a change and can undo it', async () => {
    const { button, input, type, settle, store } = await render();
    const stitches = () => store.result().sts;
    const before = stitches();

    await type('over-len', '75,5');
    expect(store.project().over['len']).toBe(75.5);
    expect(stitches()).toBeGreaterThan(before);

    button('Vrátiť zmenu').click();
    await settle();
    expect(input('over-len').value).toBe('60');
    expect(stitches()).toBe(before);
  });

  it('offers sizes and cut options of the chosen garment', async () => {
    const { page, button, settle, store } = await render();
    button('Čiapka').click();
    await settle();
    expect(store.project().g).toBe('ciapka');
    expect(page.textContent).toContain('Vrch čiapky');
    expect(page.textContent).not.toContain('Typ rukáva');
  });

  it('shows the chosen size in the list', async () => {
    const { button, input, settle, store } = await render();
    button('Dámske').click();
    await settle();
    expect(store.project().size).not.toBe('');
    expect(input('size').value).toBe(store.project().size);
  });

  it('saves a swatch and keeps the project after a reload', async () => {
    const { page, button, type, settle } = await render();
    await type('y-name', 'Alpaka');
    button('Uložiť túto vzorku').click();
    await settle();
    expect(page.querySelector('#sw')?.textContent).toContain('Alpaka');
    expect(localStorage.getItem(STORAGE_KEY)).toContain('Alpaka');
  });

  it('adds a pattern higher on a part', async () => {
    const { button, settle, store } = await render();
    button('Pridať vzor vyššie').click();
    await settle();
    expect(Object.values(store.project().zo)[0].length).toBe(2);
  });

  it('shows the instructions of every piece', async () => {
    const { page, settle, store } = await render();
    const tabs = () => [...page.querySelectorAll<HTMLButtonElement>('[role=tab]')];
    expect(tabs().length).toBe(store.result().pieces.length);
    tabs()[1].click();
    await settle();
    expect(page.querySelector('#steps h2')?.textContent).toContain(store.result().pieces[1].name);
    expect(page.querySelectorAll('#steps .st li').length).toBeGreaterThan(0);
  });

  it('counts rows at the machine and remembers them', async () => {
    const { page, button, settle, store } = await render('/projekt/pletiem');
    const counter = () => page.querySelector('#pletiem .dg')!.textContent!.replace(/\s/g, '');
    const start = counter();
    page.querySelector<HTMLButtonElement>('#pletiem .up')!.click();
    await settle();
    expect(counter()).not.toBe(start);
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"rc":1');
    button('O riadok späť').click();
    await settle();
    expect(counter()).toBe(start);
    button('+10').click();
    await settle();
    expect(page.textContent).toContain('Posunuté z');
    expect(store.progress()[store.piece().id].rc).toBe(10);
  });

  it('saves changes and starts a new project for another garment', async () => {
    const { button, type, settle, go, store } = await render();
    await type('over-len', '70');
    button('Čiapka').click();
    await settle();
    expect(store.id()).toBeNull();
    expect(store.projects().length).toBe(1);
    expect(store.projects()[0][1].st.over['len']).toBe(70);

    await go('/projekt/navod');
    expect(store.projects().length).toBe(2);
    expect(store.status()).toBe('Uložené');
  });

  it('keeps the new project of another garment once it is worked on', async () => {
    const { button, type, store } = await render();
    button('Čiapka').click();
    button('Šál').click();
    expect(store.projects().length).toBe(1);
    await type('y-name', 'Alpaka');
    expect(store.projects().length).toBe(2);
    expect(store.status()).toBe('Uložené');
  });

  it('asks for a new project in four steps and then lists it', async () => {
    const { page, button, click, go, router, store } = await render('/');
    expect(page.querySelectorAll('.cards .card').length).toBe(1);
    await click(page.querySelector('.cards .new button')!);
    expect(router.url).toBe('/novy/1');
    await click(button('Čiapka'));
    for (let step = 1; step < 4; step++) await click(button('Ďalej'));
    expect(store.projects().length).toBe(1);
    await click(button('Vytvoriť návod'));
    expect(router.url).toBe('/projekt/navod');
    await go('/');
    expect(page.querySelectorAll('.cards .card').length).toBe(2);
  });

  it('does not keep a new project that was abandoned', async () => {
    const { page, click, go, store } = await render('/');
    await click(page.querySelector('.cards .new button')!);
    await go('/');
    expect(store.projects().length).toBe(1);
  });

  it('remembers the ticked steps of the instructions', async () => {
    const { page, click, store } = await render('/projekt/navod');
    await click(page.querySelector('#steps .tick')!);
    expect(page.querySelector('#steps .st li')!.classList).toContain('done');
    expect(store.progress()[store.piece().id].tick?.length).toBe(1);
  });

  it('deletes a project and can bring it back', async () => {
    const { button, click, router, store } = await render('/projekt/navod');
    await click(button('Vymazať projekt'));
    expect(router.url).toBe('/');
    expect(store.projects().length).toBe(0);
    await click(button('Vrátiť späť'));
    expect(store.projects().length).toBe(1);
    expect(store.toast()).toBe('');
  });

  it('takes back a jump to another part while knitting', async () => {
    const { page, button, click, store } = await render('/projekt/pletiem');
    await click(button('+10'));
    const place = () => {
      const { i, rc } = store.progress()[store.piece().id];
      return [i, rc];
    };
    const before = place();
    await click(page.querySelectorAll('.parts button')[1]);
    expect(place()).not.toEqual(before);
    await click(button('Vrátiť späť'));
    expect(place()).toEqual(before);
  });

  it('switches the look and remembers it', async () => {
    const { button, click } = await render('/profil');
    await click(button('Tmavý'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    await click(button('Ako zariadenie'));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('moves projects and swatches through the export file', async () => {
    const { button, settle, store } = await render();
    button('Uložiť túto vzorku').click();
    await settle();
    const file = store.exportAll();
    store.remove(store.projects()[0][0]);
    store.deleteSwatch(store.swatches()[0].id);
    expect(store.projects().length).toBe(0);

    expect(store.importFile(file)).toBe('Importované projekty: 1, vzorky: 1.');
    expect(store.projects()[0][1].name).toBe('Sveter Miška');
    expect(store.swatches().length).toBe(1);
    expect(store.importFile(file)).toContain('Preskočené: 1');
    expect(store.importFile('{}')).toBe('Tento súbor nie je export z tohto nástroja.');
  });

  it('builds the printed pattern', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const { button, store } = await render();
    button('Vytlačiť').click();
    const sheet = document.getElementById('tlac')!;
    const pieces = store.result().pieces;
    expect(sheet.querySelectorAll('header figure').length).toBe(pieces.length);
    expect(sheet.querySelector('header')!.textContent).toContain('Celková dĺžka60 cm');
    expect(sheet.querySelectorAll('article').length).toBe(pieces.length + 1);
    expect(print).toHaveBeenCalled();
    sheet.remove();
  });

  it('lets the import button open the file chooser', async () => {
    const { page, button } = await render('/profil');
    const input = page.querySelector<HTMLInputElement>('input[type=file]')!;
    let cancelled: boolean | undefined;
    /* registered on the document, so it runs after every listener on the way up */
    const watch = (event: Event) => {
      if (event.target !== input) return;
      cancelled = event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', watch);
    document.body.append(page);
    button('Importovať').click();
    document.removeEventListener('click', watch);
    page.remove();
    expect(cancelled).toBe(false);
  });
});
