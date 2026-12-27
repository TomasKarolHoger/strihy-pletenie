import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';

/* what Chrome and Edge hand over when the app can be installed */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

/** The app as an installed one: offering the installation and telling about a new version. */
@Injectable({ providedIn: 'root' })
export class Installable {
  private readonly updates = inject(SwUpdate, { optional: true });
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly prompt = signal<InstallPrompt | null>(null);
  /** True once a newer version is downloaded and waits for a reload. */
  readonly newVersion = signal(false);
  readonly canInstall = () => this.prompt() !== null;

  constructor() {
    this.view?.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.prompt.set(e as InstallPrompt);
    });
    this.view?.addEventListener('appinstalled', () => this.prompt.set(null));
    if (!this.updates?.isEnabled) return;
    this.updates.versionUpdates.subscribe((e) => {
      if (e.type === 'VERSION_READY') this.newVersion.set(true);
    });
    /* the saved files are incomplete, only loading them again helps */
    this.updates.unrecoverable.subscribe(() => this.reload());
  }

  async install() {
    const prompt = this.prompt();
    /* the browser allows one question per offer */
    this.prompt.set(null);
    await prompt?.prompt();
  }

  /** Asks for a newer version, an installed app can stay open for days. */
  check() {
    if (this.updates?.isEnabled) void this.updates.checkForUpdate().catch(() => false);
  }

  reload() {
    this.view?.location.reload();
  }
}
