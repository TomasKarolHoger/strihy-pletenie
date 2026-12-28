import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FeedbackButton } from '../feedback/feedback-button';
import { Icon } from './icon';

/** The top bar of a simple screen: a way back and the name of the screen. */
@Component({
  selector: 'header[appPageBar]',
  imports: [FeedbackButton, Icon, RouterLink],
  host: { class: 'bar' },
  template: `<a class="icb back-link" [routerLink]="back()" aria-label="Späť"
      ><app-icon name="arrow-left"
    /></a>
    <h1>{{ heading() }}</h1>
    <button appFeedbackButton></button>`,
})
export class PageBar {
  readonly heading = input.required<string>();
  readonly back = input('/');
}
