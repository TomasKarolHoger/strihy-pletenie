/// <reference lib="webworker" />
/*
 * The pieces are knitted here, away from the page, so nothing on it waits for them. Only the
 * newest order is finished.
 */
import { weave } from './fabric';
import type { Fabric, Order, Woven } from './loom';
import { canSpin, cutOff } from './yarn-gl';

let newest = 0;
/* lets a newer order in */
const pause = () => new Promise((go) => setTimeout(go));

async function make(order: Order): Promise<Woven[] | null> {
  const { parts: sent, gauges, yarn, color } = JSON.parse(order.fabric) as Fabric,
    parts = sent.map((q) => {
      const rows = new Map(q.rows);
      return { ...q, Y: (rc: number) => rows.get(rc)! };
    }),
    cloth = { yarn, color, gauge: (id: string) => gauges[id], ...order.size },
    woven: Woven[] = [];
  for (let i = 0; i < parts.length; i++) {
    await pause();
    if (order.id !== newest || !canSpin()) return null;
    let made = weave(parts, i, cloth);
    /* the graphics card was taken away in the middle of the work */
    if (cutOff() && canSpin()) made = weave(parts, i, cloth);
    if (cutOff()) return null;
    const { picture, ...place } = made,
      blob = await picture.convertToBlob({ type: 'image/webp', quality: 0.93 });
    woven.push({ ...place, url: new FileReaderSync().readAsDataURL(blob) });
  }
  return woven;
}

addEventListener('message', async ({ data }: MessageEvent<Order>) => {
  newest = data.id;
  const woven = await make(data).catch(() => null);
  if (data.id === newest) postMessage({ id: data.id, woven });
});
