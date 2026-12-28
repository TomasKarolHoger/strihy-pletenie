import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Account } from '../account/account';
import { Installable } from '../store/installable';
import { Prefs } from '../store/prefs';
import type { TextSize, Theme } from '../store/prefs';
import type { Choice } from '../store/choices';
import { Workspace } from '../store/workspace';
import { Icon } from '../ui/icon';
import { PageBar } from '../ui/page-bar';
import { Segment } from '../ui/segment';

/** Backups and the settings of this device. */
@Component({
  selector: 'app-profile',
  imports: [Icon, PageBar, RouterLink, Segment],
  templateUrl: './profile-screen.html',
})
export class ProfileScreen {
  readonly store = inject(Workspace);
  readonly prefs = inject(Prefs);
  readonly installable = inject(Installable);
  readonly account = inject(Account);
  /** True when the browser promised not to delete the projects by itself. */
  readonly persisted = signal(false);
  readonly themes: Choice[] = [
    ['light', 'Svetlý'],
    ['dark', 'Tmavý'],
    ['auto', 'Ako zariadenie'],
  ];
  readonly sizes: Choice[] = [
    ['normal', 'Bežný'],
    ['big', 'Väčší'],
    ['bigger', 'Najväčší'],
  ];
  /** Computers do not vibrate, so they are not offered the setting. */
  readonly canVibrate =
    'vibrate' in navigator && !!globalThis.matchMedia?.('(pointer: coarse)').matches;

  constructor() {
    void this.account.open().catch(() => undefined);
    void navigator.storage?.persisted?.().then((yes) => this.persisted.set(yes));
  }

  setTheme(theme: string) {
    this.prefs.theme.set(theme as Theme);
  }

  setText(size: string) {
    this.prefs.text.set(size as TextSize);
  }

  export() {
    if (!this.store.projects().length && !this.store.swatches().length) {
      this.store.notify('Zatiaľ nie je čo exportovať.');
      return;
    }
    const name = 'strihy-projekty-' + new Date().toISOString().slice(0, 10) + '.json';
    const url = URL.createObjectURL(
      new Blob([this.store.exportAll()], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.store.notify(`Súbor ${name} je uložený.`);
  }

  async import(input: HTMLInputElement) {
    const file = input.files?.[0];
    /* the same file can be chosen again */
    input.value = '';
    if (!file) return;
    this.store.notify(this.store.importFile(await file.text()));
  }
}
