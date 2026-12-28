import { Component, ElementRef, computed, inject } from '@angular/core';
import { Icon } from '../ui/icon';
import { PageBar } from '../ui/page-bar';
import { whenSent } from './dates';
import { Feedback } from './feedback';
import { Postbox } from './postbox';
import type { FeedbackItem, FeedbackState } from './postbox';

const STATES: Record<FeedbackState, string> = {
  sent: 'Odoslané',
  approved: 'Schválené',
  working: 'Pracuje sa na tom',
  done: 'Hotovo',
  rejected: 'Nebude',
};

const isClosed = (item: FeedbackItem) => item.state === 'done' || item.state === 'rejected';

/** Everything that was sent, each item with its state and the replies. */
@Component({
  selector: 'app-feedback',
  imports: [Icon, PageBar],
  templateUrl: './feedback-screen.html',
})
export class FeedbackScreen {
  readonly postbox = inject(Postbox);
  private readonly feedback = inject(Feedback);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly items = computed(() =>
    this.postbox.items().map((item) => ({
      ...item,
      when: whenSent(item.at),
      label: item.waiting ? 'Čaká na odoslanie' : STATES[item.state],
      /* the last word is the author's and the matter is still open */
      open: item.messages.at(-1)?.from === 'author' && !isClosed(item),
    })),
  );

  constructor() {
    void this.postbox.sync(true);
  }

  answer(id: string) {
    this.feedback.answer(id, this.element.querySelector(`[data-id="${CSS.escape(id)}"]`)!);
  }
}
