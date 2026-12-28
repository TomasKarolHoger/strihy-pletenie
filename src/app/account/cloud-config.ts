import type { FirebaseOptions } from 'firebase/app';

export interface CloudConfig extends FirebaseOptions {
  /** Ports of the local emulators, only for trying the account without the real service. */
  emulator?: { auth: number; firestore: number };
}
