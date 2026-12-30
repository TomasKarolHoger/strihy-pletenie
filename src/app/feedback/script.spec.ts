import code from '../../../google/feedback.gs' with { loader: 'text' };

/* the few Google services the script uses, only as far as it needs them */
function google() {
  const mails: { subject: string; body: string }[] = [];
  const files: string[] = [];
  const makeSheet = () => {
    const cells: unknown[][] = [];
    const range = (row: number, column: number) => {
      const set = (value: unknown) => {
        (cells[row - 1] ??= [])[column - 1] = value;
        return target;
      };
      const target: Record<string, unknown> = {
        setValues: (values: unknown[][]) => {
          values.forEach((line, i) =>
            line.forEach((value, j) => ((cells[row - 1 + i] ??= [])[column - 1 + j] = value)),
          );
          return target;
        },
        setValue: set,
        setRichTextValue: ({ text }: { text: string }) => set(text),
        getValue: () => cells[row - 1]?.[column - 1] ?? '',
      };
      /* only the look of the cells */
      for (const look of [
        'setFontWeight',
        'setBackground',
        'setVerticalAlignment',
        'setWrap',
        'setNumberFormat',
        'setDataValidation',
        'setFormula',
      ]) {
        target[look] = () => target;
      }
      return target;
    };
    const sheet = {
      cells,
      getRange: (a: number | string, column = 1) => {
        if (typeof a === 'number') return range(a, column);
        return range(Number(a[1]), a.charCodeAt(0) - 64);
      },
      getDataRange: () => ({
        getValues: () => {
          const width = Math.max(...cells.map((r) => r.length));
          return cells.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''));
        },
      }),
      getMaxRows: () => 1000,
      getMaxColumns: () => 26,
      getLastColumn: () => Math.max(...cells.map((r) => r.length)),
      getLastRow: () => cells.length,
      setFrozenRows: () => sheet,
      setColumnWidth: () => sheet,
      hideColumns: () => sheet,
    };
    return sheet;
  };
  const sheets: Record<string, ReturnType<typeof makeSheet>> = {};
  const book = {
    getSheetByName: (name: string) => sheets[name] ?? null,
    insertSheet: (name: string) => (sheets[name] = makeSheet()),
    setActiveSheet: () => undefined,
    getUrl: () => 'https://sheet',
  };
  const rich = () => {
    let text = '';
    const builder = {
      setText: (t: string) => ((text = t), builder),
      setLinkUrl: () => builder,
      build: () => ({ text }),
    };
    return builder;
  };
  const rule = { requireValueInList: () => rule, build: () => rule };
  const file = (name: string) => (files.push(name), { getUrl: () => name, getBlob: () => name });
  const drive = { createFile: file };
  const services = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => book,
      newRichTextValue: rich,
      newDataValidation: () => rule,
    },
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => true, next: () => drive }),
      createFolder: () => drive,
    },
    MailApp: {
      getRemainingDailyQuota: () => 100,
      sendEmail: (_: string, subject: string, body: string) => mails.push({ subject, body }),
    },
    Session: {
      getEffectiveUser: () => ({ getEmail: () => 'owner' }),
      getScriptTimeZone: () => 'Europe/Bratislava',
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      base64Decode: (text: string) => text,
      formatDate: () => '2026-12-28',
      newBlob: (_: string, __: string, name: string) => name,
    },
    LockService: {
      getScriptLock: () => ({ waitLock: () => undefined, releaseLock: () => undefined }),
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (text: string) => ({ text, setMimeType: () => ({ text }) }),
    },
  };
  const names = Object.keys(services);
  const script = new Function(...names, `${code}\nreturn { setup, doPost };`)(
    ...Object.values(services),
  ) as { setup(): void; doPost(event: unknown): { text: string } };
  script.setup();
  const secret = String(sheets['Nastavenie'].cells[3][1]);
  const post = (body: object) =>
    JSON.parse(
      script.doPost({ postData: { contents: JSON.stringify({ code: secret, ...body }) } }).text,
    );
  const titles = () => sheets['Pripomienky'].cells[0] as string[];
  const cell = (title: string, value?: string) => {
    const row = sheets['Pripomienky'].cells[1];
    if (value !== undefined) row[titles().indexOf(title)] = value;
    return row[titles().indexOf(title)];
  };
  /* as it was made by the first version of the script */
  const dropColumn = (title: string) => {
    const at = titles().indexOf(title);
    sheets['Pripomienky'].cells.forEach((row) => row.splice(at, 1));
  };
  return {
    post,
    cell,
    dropColumn,
    titles,
    mails,
    files,
    rows: () => sheets['Pripomienky'].cells.length - 1,
  };
}

const item = {
  id: '11111111-2222',
  at: 1_800_000_000_000,
  where: 'Pletiem, Zadný diel',
  what: 'Tlačidlo: +1 riadok',
  text: '=2+2 je málo',
  picture: 'data:image/jpeg;base64,AAAA',
  thumb: 'data:image/jpeg;base64,AAAA',
};

describe('script of the feedback sheet', () => {
  it('writes a row, saves the picture and sends an e-mail, once for each item', () => {
    const { post, cell, mails, files, rows } = google();
    expect(post({ action: 'send', item })).toEqual({ ok: true });
    expect(post({ action: 'send', item })).toEqual({ ok: true });
    expect(rows()).toBe(1);
    expect(cell('Pripomienka')).toBe('=2+2 je málo');
    expect(cell('Kde')).toBe('Pletiem, Zadný diel');
    expect(files.length).toBe(1);
    expect(mails.length).toBe(1);
    expect(mails[0].body).toContain('=2+2 je málo');
  });

  it('saves the state of the app next to the picture', () => {
    const { post, cell, files, rows } = google();
    post({ action: 'send', item: { ...item, appState: '{"version":1}' } });
    expect(files).toEqual(['2026-12-28-11111111.jpg', '2026-12-28-11111111.json']);
    expect(cell('Podrobnosti')).toContain('Stav appky: 2026-12-28-11111111.json');
    post({ action: 'send', item: { ...item, id: '33333333-4444', appState: '{broken' } });
    expect(files.length).toBe(3);
    expect(rows()).toBe(2);
  });

  it('refuses a wrong code', () => {
    const { post, rows } = google();
    expect(post({ code: 'x'.repeat(64), action: 'send', item })).toEqual({
      ok: false,
      error: 'code',
    });
    expect(post({ code: undefined, action: 'list' }).error).toBe('code');
    expect(rows()).toBe(0);
  });

  it('shows the state chosen in the sheet', () => {
    const { post, cell } = google();
    post({ action: 'send', item });
    const state = () => post({ action: 'list' }).items[0].state;
    expect(state()).toBe('sent');
    cell('Schválené', 'áno');
    expect(state()).toBe('approved');
    cell('Stav', 'Pracuje sa na tom');
    expect(state()).toBe('working');
    cell('Stav', 'Hotovo');
    expect(state()).toBe('done');
    cell('Stav', '');
    cell('Schválené', 'nie');
    expect(state()).toBe('rejected');
  });

  it('changes the text until the item is approved', () => {
    const { post, cell, dropColumn, titles, mails } = google();
    dropColumn('Upravené');
    post({ action: 'send', item });
    const edit = (text: string) =>
      post({ action: 'edit', id: item.id, text, at: 1_800_000_002_000 });
    const listed = () => post({ action: 'list' }).items[0];
    expect(listed().edited).toBeUndefined();

    expect(edit('Je to malé.')).toEqual({ ok: true });
    expect(edit('Je to malé.')).toEqual({ ok: true });
    expect(titles().at(-1)).toBe('Upravené');
    expect(listed()).toMatchObject({ text: 'Je to malé.', edited: 1_800_000_002_000 });
    expect(mails.length).toBe(2);
    expect(mails[1].body).toContain('Pred úpravou: =2+2 je málo');
    edit('Je to veľmi malé.');
    expect(titles().filter((t) => t === 'Upravené').length).toBe(1);

    cell('Schválené', 'áno');
    expect(edit('Niečo iné.')).toEqual({ ok: false, error: 'closed' });
    expect(cell('Pripomienka')).toBe('Je to veľmi malé.');
  });

  it('keeps the exchange of messages in order', () => {
    const { post, cell, mails } = google();
    post({ action: 'send', item });
    const texts = () =>
      post({ action: 'list' }).items[0].messages.map((m: { text: string }) => m.text);
    expect(texts()).toEqual([]);
    cell('Vaša odpoveď', 'Zvacsim ho.');
    expect(texts()).toEqual(['Zvacsim ho.']);
    /* a correction before she replied */
    cell('Vaša odpoveď', 'Zväčším ho. Stačí to?');
    expect(texts()).toEqual(['Zväčším ho. Stačí to?']);

    const reply = { id: 'reply-0001', text: 'Áno, stačí.', at: 1_800_000_001_000 };
    post({ action: 'reply', id: item.id, message: reply });
    post({ action: 'reply', id: item.id, message: reply });
    expect(cell('Jej odpovede')).toBe('Áno, stačí.');
    expect(mails.length).toBe(2);
    cell('Vaša odpoveď', 'Hotovo.');
    expect(texts()).toEqual(['Zväčším ho. Stačí to?', 'Áno, stačí.', 'Hotovo.']);
  });
});
