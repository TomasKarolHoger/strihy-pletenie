import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import type { ProjectDoc } from '../store/docs';
import { Workspace } from '../store/workspace';

/** The saved projects, with export and import of everything. */
@Component({
  selector: 'app-projects',
  templateUrl: './projects-dialog.html',
})
export class ProjectsDialog {
  readonly store = inject(Workspace);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  /** The project whose delete button was pressed once. */
  readonly doomed = signal('');

  open() {
    this.doomed.set('');
    this.dialog().nativeElement.showModal();
  }

  close() {
    this.dialog().nativeElement.close();
  }

  /*
   * A click beside the window closes it. This has to be a method without a return value: a
   * listener that returns false cancels the click, which stops the file chooser of the import.
   */
  closeFromBackdrop(event: Event) {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  describe(id: string, doc: ProjectDoc) {
    const date = doc.upd > 1 ? ', ' + new Date(doc.upd).toLocaleDateString('sk-SK') : '';
    const current = id === this.store.id() ? ', práve otvorený' : '';
    return doc.st.mach.toUpperCase() + date + current;
  }

  show(id: string) {
    this.store.open(id);
    this.close();
  }

  remove(id: string) {
    if (this.doomed() !== id) {
      this.doomed.set(id);
      return;
    }
    this.store.remove(id);
  }

  newProject() {
    this.close();
    this.store.newProject();
  }

  copy() {
    this.close();
    this.store.saveCopy();
  }

  export() {
    const count = this.store.projects().length + this.store.swatches().length;
    this.close();
    if (!count) {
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
    const message = this.store.importFile(await file.text());
    this.close();
    this.store.notify(message);
  }
}
