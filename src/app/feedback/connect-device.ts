import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { Workspace } from '../store/workspace';
import { keepConnection } from './connection';
import { Postbox } from './postbox';

/** Opening the author's link connects the device. The code does not stay in the address. */
export const connectDevice: CanActivateFn = (route) => {
  const { script, code } = route.params as Record<string, string>;
  const kept = keepConnection(script, code);
  if (kept) inject(Postbox).reconnect();
  inject(Workspace).notify(
    kept
      ? 'Hotovo, pripomienky z tohto zariadenia prídu Tomášovi.'
      : 'Odkaz nie je celý. Poproste Tomáša, nech ho pošle znova.',
  );
  return inject(Router).parseUrl('/pripomienky');
};
