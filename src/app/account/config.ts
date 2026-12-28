import type { CloudConfig } from './cloud-config';

/**
 * Which Firebase project keeps the accounts. These values are public, the projects are protected
 * by the sign-in and by firestore.rules.
 */
export const CLOUD: CloudConfig = {
  apiKey: 'AIzaSyDEkdxqROxnozi1gSlJfY5AmRq-yFyhSO0',
  authDomain: 'knitdraft.firebaseapp.com',
  projectId: 'knitdraft',
  storageBucket: 'knitdraft.firebasestorage.app',
  messagingSenderId: '569774867621',
  appId: '1:569774867621:web:156563c604f1634ca2f94c',
};
