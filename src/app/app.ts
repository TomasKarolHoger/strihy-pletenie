import { DOCUMENT } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { InputScreen } from './input/input-screen';
import { InstructionsScreen } from './instructions/instructions-screen';
import { KnittingScreen } from './knitting/knitting-screen';
import { Workspace } from './store/workspace';
import { AppValue } from './ui/app-value';

/* on a phone the input and the instructions are separate views */
type View = 'zadanie' | 'navod' | 'pletiem';

@Component({
  imports: [AppValue, InputScreen, InstructionsScreen, KnittingScreen],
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
