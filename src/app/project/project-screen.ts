import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { InputScreen, PARTS } from '../input/input-screen';
import { InstructionsScreen } from '../instructions/instructions-screen';
import { paper, printPaper } from '../instructions/paper';
import { Workspace } from '../store/workspace';
import { AppValue } from '../ui/app-value';
import { Icon } from '../ui/icon';
import { isPhone } from '../ui/layout';
import { Menu } from '../ui/menu';

/** One project: what was entered and the instructions, side by side on a wide screen. */
@Component({
  selector: 'app-project',
  imports: [AppValue, Icon, InputScreen, InstructionsScreen, Menu, RouterLink],
  templateUrl: './project-screen.html',
})
export class ProjectScreen {
  readonly store = inject(Workspace);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly nameBox = viewChild.required<ElementRef<HTMLInputElement>>('name');

  readonly tab = input<'zadanie' | 'navod'>('navod');
  /** The section of the input shown alone on a phone. */
  readonly part = input<string>();
  readonly only = computed(() => {
    const part = this.part();
    return part && PARTS[part] && isPhone() ? [part] : null;
  });
  readonly partName = computed(() => (this.only() ? PARTS[this.part()!] : ''));
  /** The delete button was pressed once. */
  readonly doomed = signal(false);

  back() {
    return this.only() ? ['/projekt/zadanie'] : ['/'];
  }

  rename() {
    /* the menu gives the focus back to its button first */
    setTimeout(() => this.nameBox().nativeElement.select());
  }

  copy() {
    this.store.saveCopy();
  }

  print() {
    const store = this.store;
    printPaper(this.document, paper(store.title(), store.project(), store.result()));
  }

  remove() {
    if (!this.doomed()) {
      this.doomed.set(true);
      return;
    }
    const name = this.store.title();
    const id = this.store.id();
    void this.router.navigate(['/']).then(() => {
      if (id) this.store.remove(id);
      this.store.notify(`Projekt „${name}“ je vymazaný.`);
    });
  }
}
