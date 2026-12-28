import { STORAGE_KEY } from '../store/storage-keys';

/*
 * Pictures that wait for sending. They are too big for the storage where the projects are, so
 * they have their own database. Without it the feedback is sent with its text only.
 */
const STORE = 'pictures';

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

export const keepPicture = (id: string, picture: string) =>
  run('readwrite', (store) => store.put(picture, id));

export const readPicture = async (id: string) =>
  ((await run('readonly', (store) => store.get(id))) as string | undefined) ?? '';

export const dropPicture = (id: string) => run('readwrite', (store) => store.delete(id));
