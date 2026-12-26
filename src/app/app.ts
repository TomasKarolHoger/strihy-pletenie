import { DOCUMENT } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { InputScreen } from './input/input-screen';
import { InstructionsScreen } from './instructions/instructions-screen';
import { KnittingScreen } from './knitting/knitting-screen';
import { paper, printPaper } from './instructions/paper';
import { ProjectsDialog } from './projects/projects-dialog';
import { Workspace } from './store/workspace';
import { AppValue } from './ui/app-value';

/* on a phone the input and the instructions are separate views */
type View = 'zadanie' | 'navod' | 'pletiem';

@Component({
  imports: [AppValue, InputScreen, InstructionsScreen, KnittingScreen, ProjectsDialog],
  selector: 'app-root',
  templateUrl: './app.html',
  host: {
    '(window:pagehide)': 'store.flush()',
    '(document:visibilitychange)': 'saveWhenHidden()',
  },
})
export class App {
  readonly store = inject(Workspace);
  readonly view = signal<View>('zadanie');

  private readonly document = inject(DOCUMENT);

  print() {
    const store = this.store;
    printPaper(this.document, paper(store.title(), store.project(), store.result()));
  }

  saveWhenHidden() {
    if (this.document.hidden) this.store.flush();
  }

  constructor() {
    const document = this.document;
    effect(() => document.body.setAttribute('data-view', this.view()));
  }
}
