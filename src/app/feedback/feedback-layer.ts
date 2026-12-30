import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { Icon } from '../ui/icon';
import { Dictation } from './dictation';
import { Feedback } from './feedback';
import { finishes } from './keys';
import { thingAt } from './marking';
import { Postbox } from './postbox';

const STRIP = 56;
/* the space around the marked thing inside its frame, and the width of the frame */
const GAP = 4;
const EDGE = 4;
/* a press must not do anything in the app while a thing is being chosen */
const PRESSES = [
  'pointerdown',
  'pointerup',
  'mousedown',
  'mouseup',
  'touchstart',
  'touchend',
  'mouseenter',
  'mouseover',
  'pointerover',
  'dblclick',
  'contextmenu',
  'click',
  'keydown',
  'keyup',
];

/**
 * The strip above the app while a thing is being chosen, the frame around it, the shade over the
 * rest and the writing line under the app. The strip and the line have their own room, the app gets smaller.
 */
@Component({
  selector: 'app-feedback-layer',
  imports: [Icon],
  host: {
    'data-feedback': '',
    '(window:online)': 'postbox.retry()',
    '(document:visibilitychange)': 'postbox.retry()',
    '(window:resize)': 'measureKeyboard()',
  },
  templateUrl: './feedback-layer.html',
})
export class FeedbackLayer {
  readonly feedback = inject(Feedback);
  readonly dictation = inject(Dictation);
  readonly postbox = inject(Postbox);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView!;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly line = viewChild<ElementRef<HTMLElement>>('line');
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  readonly hint = computed(() => {
    if (this.feedback.mode() === 'reply') return 'Odpovedzte Tomášovi';
    if (this.feedback.mode() === 'pick') return 'Alebo rovno napíšte nápad';
    return this.dictation.supported ? 'Napíšte alebo nadiktujte' : 'Napíšte pripomienku';
  });
  /** Where the frame of the marked thing is. */
  readonly frame = signal<{ x: number; y: number; w: number; h: number } | null>(null);
  readonly keyboard = signal(0);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const press = (event: Event) => this.press(event);
    for (const type of PRESSES) this.window.addEventListener(type, press, { capture: true });
    const viewport = this.window.visualViewport;
    const measure = () => this.measureKeyboard();
    viewport?.addEventListener('resize', measure);
    viewport?.addEventListener('scroll', measure);
    destroyRef.onDestroy(() => {
      for (const type of PRESSES) this.window.removeEventListener(type, press, { capture: true });
      viewport?.removeEventListener('resize', measure);
      viewport?.removeEventListener('scroll', measure);
    });

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.feedback.close());

    /* room for the strip and for the line, see --room in the styles */
    const root = this.document.documentElement;
    effect(() => {
      const top = this.feedback.mode() === 'pick' ? STRIP : 0;
      root.style.setProperty('--fb-top', top + 'px');
      root.classList.toggle('picking', ['pick', 'write'].includes(this.feedback.mode()));
    });
    afterRenderEffect(() => {
      this.feedback.text();
      this.dictation.listening();
      const keyboard = this.keyboard();
      const line = this.line()?.nativeElement;
      const field = this.field()?.nativeElement;
      if (field) {
        field.style.height = 'auto';
        field.style.height = field.scrollHeight + 'px';
        field.scrollTop = field.scrollHeight;
      }
      root.style.setProperty('--fb-bottom', (line ? line.offsetHeight + keyboard : 0) + 'px');
    });
    /* a newly marked thing must be seen above the line, and with a mouse writing can begin */
    afterRenderEffect(() => {
      const thing = this.feedback.thing();
      if (!thing || !this.line()) return;
      this.show(thing as HTMLElement);
      this.feedback.capture();
      if (this.window.matchMedia?.('(pointer: fine)').matches) this.field()?.nativeElement.focus();
    });
    /* the keyboard of a phone takes a half of the screen, the thing has to stay in sight */
    afterRenderEffect(() => {
      const thing = this.keyboard() && untracked(this.feedback.thing);
      if (thing) this.show(thing as HTMLElement);
    });
    this.followThing(destroyRef);
  }

  /* with some space around it, so the whole frame can be seen */
  private show(thing: HTMLElement | SVGElement) {
    const { scrollMargin } = thing.style;
    thing.style.scrollMargin = '12px';
    thing.scrollIntoView?.({ block: 'nearest' });
    thing.style.scrollMargin = scrollMargin;
  }

  /* the app may scroll or draw the thing again at any time, so the frame follows it */
  private followThing(destroyRef: DestroyRef) {
    let turn = 0;
    const follow = () => {
      const thing = this.feedback.thing();
      if (thing && !thing.isConnected) this.feedback.findAgain();
      const next = thing?.isConnected ? this.frameOf(thing) : null;
      const now = this.frame();
      if (JSON.stringify(now) !== JSON.stringify(next)) this.frame.set(next);
      if (thing) turn = this.window.requestAnimationFrame(follow);
    };
    effect(() => {
      this.feedback.thing();
      this.window.cancelAnimationFrame(turn);
      turn = this.window.requestAnimationFrame(follow);
    });
    destroyRef.onDestroy(() => this.window.cancelAnimationFrame(turn));
  }

  /* of a thing wider or higher than the screen, the frame would be out of sight */
  private frameOf(thing: Element) {
    const box = thing.getBoundingClientRect();
    const { clientWidth, clientHeight } = this.document.documentElement;
    const bottom = clientHeight - (this.line()?.nativeElement.offsetHeight ?? 0) - this.keyboard();
    const high = box.height + 2 * (GAP + EDGE) > bottom;
    const x1 = Math.max(box.left - GAP, EDGE);
    const x2 = Math.min(box.right + GAP, clientWidth - EDGE);
    const y1 = high ? Math.max(box.top - GAP, EDGE) : box.top - GAP;
    const y2 = high ? Math.min(box.bottom + GAP, bottom - EDGE) : box.bottom + GAP;
    return { x: x1, y: y1, w: Math.max(x2 - x1, 0), h: Math.max(y2 - y1, 0) };
  }

  /* the keyboard of a phone covers the bottom of the page, the line has to be above it */
  measureKeyboard() {
    const viewport = this.window.visualViewport;
    if (!viewport || viewport.scale > 1.01) return;
    const covered = this.window.innerHeight - viewport.height - viewport.offsetTop;
    this.keyboard.set(covered > 80 ? Math.round(covered) : 0);
  }

  private press(event: Event) {
    const mode = this.feedback.mode();
    if (mode === 'off') return;
    const key = event instanceof KeyboardEvent ? event.key : '';
    if (event.type === 'keydown' && key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.feedback.cancel();
      return;
    }
    if (mode === 'reply') return;
    const target = event.target as Node;
    const own = this.host.contains(target);
    const toast = target instanceof Element && target.closest('#toast button');
    if (own || toast) return;
    event.stopImmediatePropagation();
    /* scrolling by a finger or by keys goes on, a list or a field does not open */
    if (['mousedown', 'click', 'dblclick', 'contextmenu'].includes(event.type)) {
      event.preventDefault();
    }
    if (event.type !== 'click' || !(target instanceof Element)) return;
    const { clientX, clientY } = event as MouseEvent;
    this.feedback.mark(thingAt(target, clientX, clientY));
  }

  enter(event: Event) {
    if (!finishes(event)) return;
    event.preventDefault();
    void this.feedback.send();
  }

  type(text: string) {
    this.dictation.stop();
    this.feedback.write(text);
  }
}
