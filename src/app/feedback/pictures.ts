import { STORAGE_KEY } from '../store/storage-keys';

/*
 * Pictures and states of the app that wait for sending. They are too big for the storage where the
 * projects are, so they have their own database. Where it is blocked, they last until the page is
 * closed and then the feedback is sent with its text only.
 */
const STORE = 'pictures';
const recent = new Map<string, string>();
const stateKey = (id: string) => id + '/state';

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(STORAGE_KEY + '-feedback', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest<T>) {
  try {
    const db = await open();
    try {
      return await new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = ask(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return undefined;
  }
}

const keep = (key: string, value: string) => {
  recent.set(key, value);
  return run('readwrite', (store) => store.put(value, key));
};
const readKept = async (key: string) =>
  recent.get(key) ??
  ((await run('readonly', (store) => store.get(key))) as string | undefined) ??
  '';
const drop = (key: string) => {
  recent.delete(key);
  return run('readwrite', (store) => store.delete(key));
};

export const keepPicture = (id: string, picture: string) => keep(id, picture);
export const readPicture = (id: string) => readKept(id);
export const keepState = (id: string, state: string) => keep(stateKey(id), state);
export const readState = (id: string) => readKept(stateKey(id));

/** After the item was sent. */
export const dropFiles = (id: string) => Promise.all([drop(id), drop(stateKey(id))]);
