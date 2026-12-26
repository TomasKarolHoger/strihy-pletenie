import { DOCUMENT } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { InputScreen } from './input/input-screen';
import { InstructionsScreen } from './instructions/instructions-screen';
import { Workspace } from './store/workspace';
import { AppValue } from './ui/app-value';

/* on a phone only one of the two columns is shown */
type View = 'zadanie' | 'navod';

@Component({
  imports: [AppValue, InputScreen, InstructionsScreen],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly store = inject(Workspace);
  readonly view = signal<View>('zadanie');

  constructor() {
    const document = inject(DOCUMENT);
    effect(() => document.body.setAttribute('data-view', this.view()));
  }
}
