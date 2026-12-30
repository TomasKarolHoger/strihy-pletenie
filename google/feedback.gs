/*
 * Receives the feedback sent from KnitDraft: a row in this sheet, a picture on Drive and an e-mail.
 * It belongs to a Google Sheet (Extensions, Apps Script) and runs in the account of its owner.
 * Setting it up is described in README.md next to this file.
 *
 * No secret is written here. The code of the link is made by `setup` and kept in the sheet.
 */

const APP_ADDRESS = 'https://tomaskarolhoger.github.io/strihy-pletenie/';
const FOLDER = 'KnitDraft pripomienky';
const SHEET = 'Pripomienky';
const SETTINGS = 'Nastavenie';

/* the columns in their order; the rows may be sorted and filtered freely */
const COLUMNS = [
  { key: 'at', title: 'Dátum', width: 130 },
  { key: 'where', title: 'Kde', width: 160 },
  { key: 'what', title: 'Čo označila', width: 240 },
  { key: 'text', title: 'Pripomienka', width: 340 },
  { key: 'picture', title: 'Obrázok', width: 90 },
  { key: 'approved', title: 'Schválené', width: 90, choices: ['áno', 'nie'] },
  { key: 'state', title: 'Stav', width: 150, choices: ['Pracuje sa na tom', 'Hotovo'] },
  { key: 'answer', title: 'Vaša odpoveď', width: 300 },
  { key: 'replies', title: 'Jej odpovede', width: 300 },
  { key: 'edited', title: 'Upravené', width: 130 },
  { key: 'details', title: 'Podrobnosti', width: 200, hidden: true },
  { key: 'messages', title: 'Správy', width: 100, hidden: true },
  { key: 'thumb', title: 'Náhľad', width: 100, hidden: true },
  { key: 'id', title: 'Id', width: 100, hidden: true },
];
const LIMIT = {
  text: 4000,
  short: 1000,
  thumb: 40000,
  picture: 8000000,
  state: 8000000,
  items: 200,
};

/** Run once by hand. Running it again changes nothing that is already there. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET);
  if (!sheet) {
    sheet = book.insertSheet(SHEET, 0);
    sheet
      .getRange(1, 1, 1, COLUMNS.length)
      .setValues([COLUMNS.map((c) => c.title)])
      .setFontWeight('bold')
      .setBackground('#f1eefa');
    sheet.setFrozenRows(1);
    const rows = sheet.getMaxRows() - 1;
    COLUMNS.forEach((column, i) => {
      const cells = sheet.getRange(2, i + 1, rows, 1);
      cells.setVerticalAlignment('top').setWrap(!column.hidden);
      sheet.setColumnWidth(i + 1, column.width);
      if (['at', 'edited'].includes(column.key)) cells.setNumberFormat('d. m. yyyy h:mm');
      if (column.choices) {
        const rule = SpreadsheetApp.newDataValidation().requireValueInList(column.choices, true);
        cells.setDataValidation(rule.build());
      }
      if (column.hidden) sheet.hideColumns(i + 1);
    });
  }
  let settings = book.getSheetByName(SETTINGS);
  if (!settings) {
    const code = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    settings = book.insertSheet(SETTINGS, 1);
    settings
      .getRange('A1:A4')
      .setValues([
        ['Adresa webovej aplikácie (vložte ju sem po nasadení)'],
        ['Odkaz pre mamu (otvorí ho raz na každom zariadení)'],
        ['Adresa appky'],
        ['Tajný kód (nikomu ho neposielajte, je už v odkaze)'],
      ]);
    settings.getRange('B3:B4').setValues([[APP_ADDRESS], [code]]);
    /* semicolons, because a sheet in Slovak does not understand commas */
    settings
      .getRange('B2')
      .setFormula(
        '=IFERROR(B3&"#/spojit/"&REGEXEXTRACT(B1;"/s/([^/]+)/exec")&"/"&B4;"Najprv vyplňte adresu v B1")',
      );
    settings.getRange('A1:A4').setFontWeight('bold');
    settings.getRange('B1').setBackground('#f1eefa');
    settings.setColumnWidth(1, 380).setColumnWidth(2, 700);
    settings.getRange('A1:B4').setWrap(true);
  }
  folder();
  /* asks for the permission to send e-mail now and not when the first feedback comes */
  MailApp.getRemainingDailyQuota();
  owner();
  book.setActiveSheet(settings);
}

/** Opening the address in a browser only tells that the script works. */
function doGet() {
  return ContentService.createTextOutput('KnitDraft: skript beží.');
}

function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    const request = JSON.parse(event.postData.contents);
    if (!isKnown(request.code)) return answer({ ok: false, error: 'code' });
    lock.waitLock(30000);
    if (request.action === 'send') receive(request.item);
    else if (request.action === 'reply') receiveReply(request.id, request.message);
    else if (request.action === 'edit') return answer(rewrite(request));
    else if (request.action === 'list') return answer({ ok: true, items: list() });
    else return answer({ ok: false, error: 'action' });
    return answer({ ok: true });
  } catch (error) {
    console.error(error);
    return answer({ ok: false, error: 'failed' });
  } finally {
    lock.releaseLock();
  }
}

const answer = (body) =>
  ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);

function isKnown(code) {
  const settings = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SETTINGS);
  const right = settings ? String(settings.getRange('B4').getValue()) : '';
  return right.length >= 20 && code === right;
}

const owner = () => Session.getEffectiveUser().getEmail();

function folder() {
  const found = DriveApp.getFoldersByName(FOLDER);
  return found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER);
}

/* the place of every column by its title, so the columns may be moved */
function table() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  const values = sheet.getDataRange().getValues();
  const at = {};
  COLUMNS.forEach(({ key, title }) => (at[key] = values[0].indexOf(title)));
  const rows = values
    .slice(1)
    .map((cells, i) => {
      const row = { number: i + 2 };
      COLUMNS.forEach(({ key }) => (row[key] = at[key] < 0 ? '' : cells[at[key]]));
      return row;
    })
    .filter((row) => row.id);
  return { sheet, at, rows };
}

/* as rich text, so that nothing from outside can become a formula */
function writeText({ sheet, at }, number, key, text) {
  if (at[key] < 0) return;
  const value = SpreadsheetApp.newRichTextValue().setText(text).build();
  sheet.getRange(number, at[key] + 1).setRichTextValue(value);
}

const cut = (value, length) => String(value ?? '').slice(0, length);

function receive(item) {
  const id = cut(item.id, 64);
  if (!/^[\w-]{8,64}$/.test(id)) throw new Error('Wrong id');
  const place = table();
  /* sent again, because the answer did not reach the device */
  if (place.rows.some((row) => row.id === id)) return;

  const text = cut(item.text, LIMIT.text);
  const where = cut(item.where, LIMIT.short);
  const what = cut(item.what, LIMIT.short);
  const picture = savePicture(item, id);
  const state = saveState(item, id);
  const number = place.sheet.getLastRow() + 1;
  if (number > place.sheet.getMaxRows()) place.sheet.insertRowAfter(place.sheet.getMaxRows());
  const date = new Date(Number(item.at) || Date.now());
  place.sheet.getRange(number, place.at.at + 1).setValue(date);
  writeText(place, number, 'where', where);
  writeText(place, number, 'what', what);
  writeText(place, number, 'text', text);
  if (picture && place.at.picture >= 0) {
    const link = SpreadsheetApp.newRichTextValue().setText('Otvoriť').setLinkUrl(picture.getUrl());
    place.sheet.getRange(number, place.at.picture + 1).setRichTextValue(link.build());
  }
  const details = ['address', 'path', 'device'].map((key) => cut(item[key], LIMIT.short));
  if (state) details.push(`Stav appky: ${state.getUrl()}`);
  writeText(place, number, 'details', details.join('\n'));
  writeText(place, number, 'messages', '[]');
  writeText(place, number, 'thumb', isPicture(item.thumb, LIMIT.thumb) ? item.thumb : '');
  /* the id is last: a row without it is not finished and the item will be sent again */
  writeText(place, number, 'id', id);

  /* an idea is not about any thing on the screen */
  const about = what ? [`Kde: ${where}`, `Čo označila: ${what}`] : [`Druh: ${where}`];
  tell('KnitDraft: nová pripomienka', [text, '', ...about], picture);
}

const isPicture = (value, length) =>
  typeof value === 'string' &&
  value.length <= length &&
  /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);

function savePicture(item, id) {
  if (!isPicture(item.picture, LIMIT.picture)) return null;
  return saveFile(id, 'jpg', 'image/jpeg', () =>
    Utilities.base64Decode(item.picture.split(',')[1]),
  );
}

/* everything that is needed to open the app as it was, see e2e/state.ts in the repository */
function saveState(item, id) {
  const { appState } = item;
  if (typeof appState !== 'string' || !appState || appState.length > LIMIT.state) return null;
  return saveFile(id, 'json', 'application/json', () => JSON.stringify(JSON.parse(appState)));
}

function saveFile(id, ending, type, read) {
  try {
    const day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const name = `${day}-${id.slice(0, 8)}.${ending}`;
    return folder().createFile(Utilities.newBlob(read(), type, name));
  } catch (error) {
    /* the words are more important than the files */
    console.error(error);
    return null;
  }
}

/* a new text of an item, only until it is approved */
function rewrite({ id, text, at }) {
  const place = table();
  const row = place.rows.find((r) => r.id === id);
  const after = cut(text, LIMIT.text).trim();
  if (!row || !after || after === String(row.text)) return { ok: true };
  if (stateOf(row) !== 'sent') return { ok: false, error: 'closed' };
  /* a sheet made by an older version of this script does not have the column yet */
  if (place.at.edited < 0) {
    const last = place.sheet.getLastColumn();
    if (last === place.sheet.getMaxColumns()) place.sheet.insertColumnAfter(last);
    const { title, width } = COLUMNS.find((c) => c.key === 'edited');
    place.sheet
      .getRange(1, last + 1)
      .setValue(title)
      .setFontWeight('bold')
      .setBackground('#f1eefa');
    place.sheet.setColumnWidth(last + 1, width);
    place.at.edited = last;
  }
  place.sheet
    .getRange(row.number, place.at.edited + 1)
    .setValue(new Date(Number(at) || Date.now()))
    .setNumberFormat('d. m. yyyy h:mm');
  writeText(place, row.number, 'text', after);
  tell('KnitDraft: upravená pripomienka', [
    after,
    '',
    `Pred úpravou: ${row.text}`,
    `Kde: ${row.where}`,
  ]);
  return { ok: true };
}

function receiveReply(id, message) {
  const place = table();
  const row = place.rows.find((r) => r.id === id);
  if (!row) return;
  const messages = conversation(place, row);
  const reply = {
    id: cut(message.id, 64),
    from: 'user',
    text: cut(message.text, LIMIT.text),
    at: Number(message.at) || Date.now(),
  };
  if (messages.some((m) => m.id === reply.id)) return;
  messages.push(reply);
  writeText(place, row.number, 'messages', JSON.stringify(messages));
  const replies = messages.filter((m) => m.from === 'user').map((m) => m.text);
  writeText(place, row.number, 'replies', replies.join('\n\n'));
  tell('KnitDraft: odpoveď na Vašu správu', [
    reply.text,
    '',
    `K pripomienke: ${row.text}`,
    `Vaša odpoveď: ${row.answer}`,
  ]);
}

/*
 * The whole exchange of messages about one row. The author writes only into the cell with the
 * answer: before a reply comes, a change there corrects the message, after it, it is a new one.
 */
function conversation(place, row) {
  let messages = [];
  try {
    messages = JSON.parse(row.messages || '[]');
  } catch (error) {
    console.error(error);
  }
  const text = String(row.answer).trim();
  const known = messages.filter((m) => m.from === 'author').pop();
  if (text === (known ? known.text : '')) return messages;
  const last = messages[messages.length - 1];
  if (last && last === known) messages.pop();
  if (text) messages.push({ id: Utilities.getUuid(), from: 'author', text, at: Date.now() });
  else if (last !== known) return messages;
  writeText(place, row.number, 'messages', JSON.stringify(messages));
  return messages;
}

function stateOf(row) {
  const said = (value) => String(value).trim().toLowerCase();
  if (said(row.state) === 'hotovo') return 'done';
  if (said(row.approved) === 'nie') return 'rejected';
  if (said(row.state) === 'pracuje sa na tom') return 'working';
  return said(row.approved) === 'áno' ? 'approved' : 'sent';
}

function list() {
  const place = table();
  return place.rows
    .map((row) => ({
      id: row.id,
      at: new Date(row.at).getTime() || 0,
      where: String(row.where),
      text: String(row.text),
      edited: row.edited ? new Date(row.edited).getTime() || undefined : undefined,
      state: stateOf(row),
      thumb: String(row.thumb),
      messages: conversation(place, row),
    }))
    .sort((a, b) => b.at - a.at)
    .slice(0, LIMIT.items);
}

function tell(subject, lines, picture) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getUrl();
    const links = [picture ? `Obrázok: ${picture.getUrl()}` : '', `Tabuľka: ${sheet}`];
    const body = [...lines, '', ...links.filter(Boolean)].join('\n');
    const attachments = picture ? [picture.getBlob()] : [];
    MailApp.sendEmail(owner(), subject, body, { name: 'KnitDraft', attachments });
  } catch (error) {
    /* over the daily limit of e-mails, the row is in the sheet anyway */
    console.error(error);
  }
}
