import type { CloudConfig } from './cloud-config';

/** `ng build -c emulator` works with the emulators of Firebase on this computer. */
export const CLOUD: CloudConfig = {
  apiKey: 'demo',
  authDomain: 'localhost',
  projectId: 'demo-knitdraft',
  emulator: { auth: 9099, firestore: 8085 },
};
