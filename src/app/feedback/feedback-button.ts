import { Component, inject } from '@angular/core';
import { Icon } from '../ui/icon';
import { Feedback } from './feedback';

/** The icon in the header of every screen that starts giving feedback. */
@Component({
  selector: 'button[appFeedbackButton]',
  imports: [Icon],
  host: {
    type: 'button',
    class: 'icb tool',
    'aria-label': 'Poslať pripomienku',
    title: 'Poslať pripomienku',
    '(click)': 'feedback.start()',
  },
  template: '<app-icon name="comment-one" />',
})
export class FeedbackButton {
  readonly feedback = inject(Feedback);
}
