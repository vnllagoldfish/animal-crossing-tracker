/** Colour that flows through a card from its checkbox when a critter is ticked off, and never leaves the card. */
import type { Kind } from "./critters";
import { drawWave } from "./wave";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
/** Drawing surfaces are few and costly to make, so a handful are kept and passed round. The oldest is reused first. */
const pool: { box: HTMLElement; canvas: HTMLCanvasElement; wave: Animation | null }[] = [];
const MOST = 4;

export function spray(bar: HTMLElement, kind: Kind, left: number, width: number) {
  if (reduced.matches) return;
  let one = pool.length < MOST ? pool.find((s) => !s.wave) : pool[0];
  if (one) {
    one.wave?.cancel();
    pool.splice(pool.indexOf(one), 1);
  } else {
    const box = document.createElement("div");
    box.className = "spray";
    box.setAttribute("aria-hidden", "true");
    one = { box, canvas: box.appendChild(document.createElement("canvas")), wave: null };
  }
  pool.push(one);
  const { box, canvas } = one;
  // Only the part of the card in view: an all-day card is thousands of pixels wide.
  box.dataset.kind = kind;
  canvas.style.left = `${left}px`;
  canvas.style.width = `${width}px`;
  bar.append(box);
  const tick = bar.querySelector(".tick")!.getBoundingClientRect();
  const area = canvas.getBoundingClientRect();
  const wave = one.wave = drawWave(canvas, (tick.left + tick.width / 2 - area.left) / area.width, (tick.top + tick.height / 2 - area.top) / area.height);
  const spent = one;
  const clear = () => { if (spent.wave !== wave) return; spent.wave = null; box.remove(); };
  if (wave) wave.onfinish = clear;
  else clear();
}
