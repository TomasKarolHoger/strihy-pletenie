import type { pic } from './drawing';
import { forget, knitted } from './loom';

type Drawing = ReturnType<typeof pic>;

/** Puts the real fabric on a drawing which is already on the page, as soon as it is knitted. */
export function dress(box: Element, drawing: Drawing, ready?: () => void) {
  const { order } = drawing;
  if (!order) {
    forget();
    return;
  }
  knitted(order, (woven) => {
    /* looked up only now, the page may get the drawing after this call */
    const fab = box.isConnected && box.querySelector('.fab');
    if (!fab) return;
    const waits = fab.classList.contains('waits');
    if (woven) {
      const old = [...fab.querySelectorAll(':scope > [data-part]')];
      old[old.length - 1].insertAdjacentHTML('afterend', drawing.fabric(woven));
      drawing.woven = woven;
      old.forEach((e) => e.setAttribute('data-part', 'old'));
      fab.classList.toggle('fresh', waits);
      /* what was there stays under the pictures until they are all seen */
      setTimeout(
        () => {
          old.forEach((e) => e.remove());
          fab.classList.remove('waits');
        },
        waits ? 300 : 60,
      );
    } else {
      /* without pictures it gets the drawn stitches */
      fab.classList.remove('waits');
    }
    ready?.();
  });
}
