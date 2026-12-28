/* The only file that knows Firebase. It is loaded when an account is used. */
import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
} from 'firebase/firestore';
import { previewScope } from '../store/storage-keys';
import type { CloudConfig } from './cloud-config';
import type { CloudRecord } from './sync';

export interface Person {
  id: string;
  name: string;
  email: string;
}

export function openCloud(config: CloudConfig) {
  const { emulator, ...options } = config;
  const app = initializeApp(options);
  const auth = getAuth(app);
  auth.languageCode = 'sk';
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, `http://127.0.0.1:${emulator.auth}`, { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', emulator.firestore);
  }
  /* a preview of a pull request must not touch the real projects */
  const records = (person: string) =>
    collection(db, 'users', person, 'docs' + previewScope(document.baseURI));

  return {
    onPerson: (tell: (person: Person | null) => void) =>
      onAuthStateChanged(auth, (user) =>
        tell(
          user && {
            id: user.uid,
            name: user.displayName ?? user.email ?? '',
            email: user.email ?? '',
          },
        ),
      ),

    async signIn() {
      if (emulator) {
        const mum = { sub: 'mama', email: 'mama@example.com', name: 'Mária Vzorová' };
        const credential = GoogleAuthProvider.credential(
          JSON.stringify({ ...mum, email_verified: true }),
        );
        await signInWithCredential(auth, credential);
        return;
      }
      const google = new GoogleAuthProvider();
      google.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, google);
    },

    signOut: () => signOut(auth),

    /** Tells about every change in the account; null while there is no connection. */
    watch: (
      person: string,
      tell: (records: Map<string, CloudRecord> | null) => void,
      fail: (error: unknown) => void,
    ) =>
      onSnapshot(
        records(person),
        { includeMetadataChanges: true },
        (all) => {
          if (all.metadata.fromCache) tell(null);
          else if (!all.metadata.hasPendingWrites) {
            tell(new Map(all.docs.map((d) => [d.id, d.data() as CloudRecord])));
          }
        },
        fail,
      ),

    /**
     * Writes one record, unless another device was faster: then `rev` is not the one this device
     * has seen and false is returned.
     */
    write: (person: string, id: string, seen: string | undefined, record: CloudRecord) =>
      runTransaction(db, async (transaction) => {
        const at = doc(records(person), id);
        const now = (await transaction.get(at)).data() as CloudRecord | undefined;
        if (now?.rev !== seen) return false;
        /* the content of a deleted record stays, it is the last chance to bring it back */
        transaction.set(at, record.deleted && now ? { ...record, doc: now.doc } : record);
        return true;
      }),
  };
}

export type Cloud = ReturnType<typeof openCloud>;
