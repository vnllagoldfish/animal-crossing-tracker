/**
 * What happens when the list changes: colour flows out of the pill (wave.ts), the rows wake as it
 * passes, then the critters at the foot pop in. Nothing here blocks a tap.
 */
import { drawWave } from "./wave";

const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)"; // easeOutBack

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let running: Animation[] = [];

export function bloom(sheet: HTMLElement, origin: HTMLElement) {
  // A second tap replaces the first wave; they never pile up.
  for (const a of running) a.cancel();
  running = [];
  if (reduced.matches) return;

  // Read everything first, then write.
  const box = sheet.getBoundingClientRect();
  const from = origin.getBoundingClientRect();
  const layer = document.querySelector<HTMLCanvasElement>(".bloom")!;
  const page = layer.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.bottom;
  const pills = document.querySelector(".tabs")!.getBoundingClientRect().top;
  const scrolled = sheet.querySelector(".lanes")!.scrollLeft;
  const rows = [...sheet.querySelectorAll<HTMLElement>("[data-row]")]
    .map((el) => ({ el, mid: el.getBoundingClientRect().top + el.offsetHeight / 2 }))
    .filter((r) => r.mid > -40 && r.mid < innerHeight + 40);

  // It only ever flows down from the pills, so the title above stays clean.
  layer.style.setProperty("--from", `${Math.max(pills - page.top, 0)}px`);

  const strip = document.querySelector(".last-list")!;
  const view = strip.getBoundingClientRect();
  const critters = [...strip.children].map((li) => {
    const b = li.getBoundingClientRect();
    return { li, seen: b.right > view.left && b.left < view.right };
  });

  const play = (el: Element, frames: Keyframe[], o: KeyframeAnimationOptions) => running.push(el.animate(frames, { fill: "backwards", ...o }));

  const wave = drawWave(layer, x / page.width, (y - page.top) / page.height);
  if (wave) running.push(wave);
  if (origin.classList.contains("tab")) {
    play(origin, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease", pseudoElement: "::before" });
  }

  // Each row wakes as the front reaches it, pushed out from the pill. Gaps shrink down the list.
  for (const { el, mid } of rows) {
    const t = Math.min(Math.max((mid - y) / (innerHeight - y), 0), 1);
    const delay = 40 + 260 * t ** 0.75;
    el.style.transformOrigin = `${scrolled + x - box.left}px 0`;
    play(el, [{ opacity: 0, translate: "0 -22px", scale: "0.93" }, { opacity: 1, translate: "0 0", scale: "1" }], { duration: 520, delay, easing: OUT });
    for (const label of el.querySelectorAll(".bar:not([data-off]) .label")) play(label, [{ filter: "blur(6px)" }, { filter: "blur(0px)" }], { duration: 420, delay, easing: OUT });
    for (const pic of el.querySelectorAll(".bar:not([data-off]) [data-spin]")) play(pic, [{ scale: "0.7" }, { scale: "1" }], { duration: 480, delay: delay + 40, easing: POP });
  }

  // Then the strip at the foot: one critter at a time, a little quicker each time. Any scrolled out of sight come with the last.
  let delay = 260;
  let gap = 75;
  for (const { li, seen } of critters) {
    play(li, [{ opacity: 0, scale: "0.4", translate: "0 10px" }, { opacity: 1, offset: 0.4 }, { opacity: 1, scale: "1", translate: "0 0" }], { duration: 420, delay, easing: POP });
    if (!seen) continue;
    delay += gap;
    gap = Math.max(gap - 5, 40);
  }
}
