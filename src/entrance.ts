/**
 * What happens when the list changes: the rows wake one after another, pushed out from the pill, then
 * the critters at the foot pop in. Nothing here blocks a tap.
 */

const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)"; // easeOutBack

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let running: Animation[] = [];

export function enter(sheet: HTMLElement, origin: HTMLElement) {
  // A second tap replaces the first run; they never pile up.
  for (const a of running) a.cancel();
  running = [];
  if (reduced.matches) return;

  // Read everything first, then write.
  const box = sheet.getBoundingClientRect();
  const from = origin.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.bottom;
  const scrolled = sheet.querySelector(".lanes")!.scrollLeft;
  const rows = [...sheet.querySelectorAll<HTMLElement>("[data-row]")]
    .map((el) => ({ el, mid: el.getBoundingClientRect().top + el.offsetHeight / 2 }))
    .filter((r) => r.mid > -40 && r.mid < innerHeight + 40);

  const strip = document.querySelector(".last-list")!;
  const view = strip.getBoundingClientRect();
  const critters = [...strip.children].map((li) => {
    const b = li.getBoundingClientRect();
    return { li, seen: b.right > view.left && b.left < view.right };
  });

  const play = (el: Element, frames: Keyframe[], o: KeyframeAnimationOptions) => running.push(el.animate(frames, { fill: "backwards", ...o }));

  // Gaps shrink down the list.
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
