import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { STORAGE_KEY } from './store/storage-keys';
import { Workspace } from './store/workspace';

async function render() {
  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const settle = () => fixture.whenStable();
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!;
  const input = (id: string) => page.querySelector<HTMLInputElement>('#' + id)!;
  const type = async (id: string, value: string) => {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
    await settle();
  };
  return { page, settle, button, input, type, store: TestBed.inject(Workspace) };
}

describe('input screen', () => {
  beforeEach(() => localStorage.clear());

  it('opens with the example project', async () => {
    const { page, input } = await render();
    expect(page.querySelector('h1')?.textContent).toContain('Strihy pre pletací stroj');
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

    button('Späť').click();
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
    const { page, button, settle, store } = await render();
    [...page.querySelectorAll('nav a')]
      .find((a) => a.textContent === 'Pletiem')!
      .dispatchEvent(new Event('click'));
    await settle();
    const counter = () => page.querySelector('#pletiem .dg')!.textContent!.replace(/\s/g, '');
    const start = counter();
    page.querySelector<HTMLButtonElement>('#pletiem .up')!.click();
    await settle();
    expect(counter()).not.toBe(start);
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"rc":1');
    button('−1').click();
    await settle();
    expect(counter()).toBe(start);
    button('+10').click();
    await settle();
    expect(page.textContent).toContain('Posunuté z');
    expect(store.progress()[store.piece().id].rc).toBe(10);
  });

  it('saves changes, starts a new project for another garment and reopens the old one', async () => {
    const { page, button, type, settle, store } = await render();
    await type('over-len', '70');
    button('Čiapka').click();
    await settle();
    expect(store.id()).toBeNull();
    expect(store.projects().length).toBe(1);
    expect(store.projects()[0][1].st.over['len']).toBe(70);

    button('Uložiť').click();
    await settle();
    expect(store.projects().length).toBe(2);
    store.open(store.projects()[1][0]);
    await settle();
    expect(store.project().g).toBe('sveter');
    expect(page.querySelectorAll('.pr li').length).toBe(2);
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
    expect(sheet.querySelectorAll('article').length).toBe(store.result().pieces.length + 1);
    expect(print).toHaveBeenCalled();
    sheet.remove();
  });

  it('lets the import button open the file chooser', async () => {
    const { page, button } = await render();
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
