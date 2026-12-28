import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../ui/icon';
import { isPhone } from '../ui/layout';
import { PageBar } from '../ui/page-bar';
import { RowNumber } from '../ui/row-number';

interface Topic {
  id: string;
  title: string;
}

/* what is needed at work, and then where the numbers come from */
const GROUPS: Topic[][] = [
  [
    { id: 'vzorka', title: 'Ako odmerať vzorku' },
    { id: 'miery', title: 'Kde sa berú miery' },
    { id: 'pocitadlo', title: 'Čo znamená číslo v okienkach' },
    { id: 'pletenie', title: 'Ovládanie pri pletení' },
    { id: 'instalacia', title: 'Inštalácia appky' },
  ],
  [
    { id: 'vypocet', title: 'Ako sa počítajú očká a riadky' },
    { id: 'tabulky', title: 'Odkiaľ sú tabuľky mier' },
    { id: 'appka', title: 'O aplikácii' },
  ],
];
const TOPICS = GROUPS.flat();

/** The topics and beside them the chosen one. On a phone they are two screens. */
@Component({
  selector: 'app-help',
  imports: [Icon, PageBar, RouterLink, RowNumber],
  templateUrl: './help-screen.html',
})
export class HelpScreen {
  /** From the address, empty until a topic is chosen. */
  readonly topic = input<string>();
  readonly groups = GROUPS;
  private readonly found = computed(() => TOPICS.find((t) => t.id === this.topic()) ?? TOPICS[0]);
  readonly shown = computed(() => this.found().id);
  readonly title = computed(() => this.found().title);
  /* the list is a step of its own only on a phone */
  readonly back = computed(() => (this.topic() && isPhone() ? '/pomoc' : '/'));
}
