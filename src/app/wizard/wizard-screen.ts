import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FeedbackButton } from '../feedback/feedback-button';
import { InputScreen } from '../input/input-screen';
import { Workspace } from '../store/workspace';
import { Icon } from '../ui/icon';

const STEPS: readonly { title: string; parts: readonly string[] }[] = [
  { title: 'Čo budete pliesť?', parts: ['vyrobok'] },
  { title: 'Stroj a vzorka', parts: ['vzorka', 'priadza'] },
  { title: 'Pre koho to bude?', parts: ['velkost'] },
  { title: 'Strih a vzor', parts: ['strih', 'vzory'] },
];

/** A new project, asked for in four steps. */
@Component({
  selector: 'app-wizard',
  imports: [FeedbackButton, Icon, InputScreen, RouterLink],
  templateUrl: './wizard-screen.html',
})
export class WizardScreen {
  readonly store = inject(Workspace);
  private readonly router = inject(Router);
  /** Number of the step, from the address. */
  readonly step = input(1, { transform: numberAttribute });

  readonly at = computed(() => Math.min(STEPS.length, Math.max(1, this.step() || 1)));
  readonly view = computed(() => STEPS[this.at() - 1]);
  readonly steps = STEPS;

  previous() {
    return this.at() === 1 ? ['/'] : ['/novy', this.at() - 1];
  }

  next() {
    if (this.at() < STEPS.length) {
      void this.router.navigate(['/novy', this.at() + 1]);
      return;
    }
    this.store.save(true);
    void this.router.navigate(['/projekt/navod'], { replaceUrl: true });
  }
}
