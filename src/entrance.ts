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

/** The Critterpedia unfolds from its open tab: the critter on top leads, the squares follow in one short wave. */
export function unfold(book: HTMLElement) {
  const tab = document.querySelector(".tab[aria-pressed=true]")?.getBoundingClientRect();
  if (reduced.matches || !tab) return;
  const x = tab.left + tab.width / 2;
  const y = tab.bottom;
  const lead = book.querySelector<HTMLElement>(".stage")!;
  const squares = [...book.querySelectorAll<HTMLElement>(".cell")]
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.bottom > 0 && box.top < innerHeight)
    .map(({ el, box }) => ({ el, far: Math.hypot(box.left + box.width / 2 - x, box.top - y) }));
  const most = Math.max(...squares.map((s) => s.far), 1);
  const all = [lead.animate([{ opacity: 0, translate: "0 -14px", scale: "0.96" }, { opacity: 1, translate: "0 0", scale: "1" }], { duration: 380, easing: OUT, fill: "backwards" })];
  for (const { el, far } of squares) {
    all.push(el.animate([{ opacity: 0, translate: "0 -10px", scale: "0.9" }, { opacity: 1, translate: "0 0", scale: "1" }], { duration: 340, delay: 40 + 220 * (far / most) ** 0.75, easing: OUT, fill: "backwards" }));
  }
  return () => { for (const a of all) a.cancel(); };
}

/** A tapped critter comes up to the top from the side its square is on. The blur hides the change of drawing. */
export function arrive(stage: HTMLElement, square: DOMRect) {
  if (reduced.matches) return;
  const picture = stage.querySelector<HTMLElement>(".stage-pic")!;
  const to = picture.getBoundingClientRect();
  const pull = (d: number) => Math.max(-44, Math.min(44, d * 0.3));
  const dx = pull(square.left + square.width / 2 - to.left - to.width / 2);
  const dy = pull(square.top + square.height / 2 - to.top - to.height / 2);
  const all = [
    picture.animate([{ opacity: 0, translate: `${dx}px ${dy}px`, scale: "0.7", filter: "blur(5px)" }, { opacity: 1, translate: "0 0", scale: "1", filter: "blur(0px)" }], { duration: 360, easing: OUT }),
    stage.querySelector(".stage-text")!.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 260, delay: 40, easing: OUT, fill: "backwards" }),
  ];
  return () => { for (const a of all) a.cancel(); };
}
