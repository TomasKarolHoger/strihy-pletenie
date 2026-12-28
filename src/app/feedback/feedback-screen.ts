import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  viewChildren,
} from '@angular/core';
import { Icon } from '../ui/icon';
import { PageBar } from '../ui/page-bar';
import { whenSent } from './dates';
import { Feedback } from './feedback';
import { finishes } from './keys';
import { IDEA } from './marking';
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
  readonly feedback = inject(Feedback);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fields = viewChildren<ElementRef<HTMLTextAreaElement>>('field');

  readonly items = computed(() =>
    this.postbox.items().map((item) => ({
      ...item,
      when: whenSent(item.at) + (item.edited ? ', upravené' : ''),
      waits: !!item.waiting || !!item.rewritten,
      label: item.waiting || item.rewritten ? 'Čaká na odoslanie' : STATES[item.state],
      idea: item.where === IDEA,
      /* once it is approved, the work goes by the approved text */
      editable: item.state === 'sent',
      /* the last word is the author's and the matter is still open */
      open: item.messages.at(-1)?.from === 'author' && !isClosed(item),
    })),
  );

  constructor() {
    void this.postbox.sync(true);
    afterRenderEffect(() => {
      this.feedback.edits();
      for (const { nativeElement: field } of this.fields()) {
        field.style.height = 'auto';
        /* the edge is not a part of the content */
        field.style.height = field.scrollHeight + field.offsetHeight - field.clientHeight + 'px';
      }
    });
  }

  private card(id: string) {
    return this.element.querySelector(`[data-id="${CSS.escape(id)}"]`)!;
  }

  edit(id: string, text: string) {
    this.feedback.edit(id, text);
    afterNextRender(
      () => {
        const field = this.card(id).querySelector('textarea');
        field?.focus();
        field?.setSelectionRange(text.length, text.length);
      },
      { injector: this.injector },
    );
  }

  enter(event: Event, id: string, before: string) {
    if (!finishes(event)) return;
    event.preventDefault();
    void this.feedback.saveEdit(id, before);
  }

  answer(id: string) {
    this.feedback.answer(id, this.card(id));
  }
}
