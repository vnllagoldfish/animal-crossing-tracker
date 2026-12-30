/** Small rewards for ticking a critter off in the Critterpedia. Each one starts at the checkbox and never blocks a tap. */
import type { Kind } from "./critters";

export type Cheer = "confetti" | "burst" | "stamp" | "hop" | "tally";
/** The one the app uses */
export const CHEER: Cheer = "burst";

export interface Moment { box: HTMLElement; card: HTMLElement; picture: HTMLElement; kind: Kind; count: number; of: number }

const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const COLOURS: Record<Kind, string[]> = {
  insect: ["var(--mint)", "var(--sun)", "var(--pink)", "var(--insect-c)"],
  fish: ["var(--mint)", "var(--fish-b)", "var(--fish-c)", "var(--sun)"],
  sea: ["var(--sea-a)", "var(--sea-c)", "var(--pink)", "var(--mint)"],
};

/** Somewhere to draw, centred on the checkbox. It takes itself away when the last piece lands. */
function layer(box: HTMLElement) {
  const at = box.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "cheer";
  el.setAttribute("aria-hidden", "true");
  el.style.transform = `translate(${at.left + at.width / 2}px, ${at.top + at.height / 2}px)`;
  document.body.append(el);
  const add = (style: Partial<CSSStyleDeclaration>, parent: HTMLElement = el) => {
    const piece = document.createElement("i");
    Object.assign(piece.style, style);
    return parent.appendChild(piece);
  };
  return { el, add, size: at.width, done: (all: Animation[]) => Promise.allSettled(all.map((a) => a.finished)).then(() => el.remove()) };
}

const pop = (el: HTMLElement, from = 0.6, ms = 360) => el.animate([{ scale: `${from}` }, { scale: "1" }], { duration: ms, easing: POP });
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Paper thrown up from the checkbox, slowed by the air, then falling. */
function confetti({ box, kind }: Moment) {
  const { add, size, done } = layer(box);
  const near = size > 24 ? 1 : 0.72;
  pop(box);
  done(Array.from({ length: 22 }, (_, i) => {
    const round = i % 4 === 0;
    const w = between(5, 8);
    const piece = add({ width: `${w}px`, height: `${round ? w : w * 1.5}px`, margin: "-4px", borderRadius: round ? "50%" : "1.5px", background: COLOURS[kind][i % 4] });
    const angle = -Math.PI / 2 + between(-1.15, 1.15);
    const speed = between(250, 520) * near;
    const spin = between(-540, 540);
    const tilt = between(1.5, 4);
    const last = between(0.75, 1.05);
    // Worked out ahead as frames, so it runs off the main thread.
    const frames = Array.from({ length: 21 }, (_, k) => {
      const t = (last * k) / 20;
      const drag = (1 - Math.exp(-4.2 * t)) / 4.2;
      const x = Math.cos(angle) * speed * drag + Math.sin(t * 9 + i) * 5 * t;
      const y = Math.sin(angle) * speed * drag + 210 * t * t;
      return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(spin * t).toFixed(0)}deg) scaleY(${round ? 1 : Math.cos(tilt * t * Math.PI).toFixed(2)})`, opacity: k < 15 ? 1 : (20 - k) / 5 };
    });
    return piece.animate(frames, { duration: last * 1000, fill: "both" });
  }));
}

/** A ring opens and short rays shoot out of it. */
export function burst(box: HTMLElement, kind: Kind) {
  if (reduced.matches) return;
  const { add, size, done } = layer(box);
  const r = Math.max(size * 1.15, 26);
  pop(box, 0.5, 420);
  const ring = add({ width: `${r * 2}px`, height: `${r * 2}px`, margin: `${-r}px`, borderRadius: "50%", boxShadow: "inset 0 0 0 5px var(--mint)" });
  const all = [ring.animate([{ transform: "scale(0.3)", opacity: 1 }, { opacity: 1, offset: 0.35 }, { transform: "scale(1.15)", opacity: 0 }], { duration: 460, easing: OUT, fill: "both" })];
  for (let i = 0; i < 10; i++) {
    const long = i % 2 === 0;
    const ray = add({ width: "4px", height: long ? "13px" : "4px", margin: long ? "-6.5px -2px" : "-2px", borderRadius: "2px", background: COLOURS[kind][i % 4] });
    const turn = `rotate(${i * 36}deg)`;
    all.push(ray.animate([
      { transform: `${turn} translateY(${-r * 0.45}px) scaleY(0.3)`, opacity: 1 },
      { transform: `${turn} translateY(${-r * 1.35}px) scaleY(1)`, opacity: 1, offset: 0.5 },
      { transform: `${turn} translateY(${-r * (long ? 1.75 : 1.95)}px) scaleY(0.1)`, opacity: 0 },
    ], { duration: 620, delay: 50, easing: OUT, fill: "both" }));
  }
  done(all);
}

/** The tick comes down like a passport stamp and the card feels it. */
function stamp({ box, card, picture }: Moment) {
  const { add, size, done } = layer(box);
  const HIT = 170;
  const s = size * 1.05;
  const seal = add({ width: `${s}px`, height: `${s}px`, margin: `${-s / 2}px`, background: "url(/ui/check-on.svg) center / contain no-repeat" });
  const puff = add({ width: `${s}px`, height: `${s}px`, margin: `${-s / 2}px`, borderRadius: "34%", boxShadow: "0 0 0 3px var(--mint)" });
  box.animate([{ opacity: 0 }, { opacity: 0 }], { duration: HIT });
  card.animate([{ scale: "1", rotate: "0deg" }, { scale: "0.955", rotate: "-0.8deg", offset: 0.25 }, { scale: "1.012", rotate: "0.3deg", offset: 0.6 }, { scale: "1", rotate: "0deg" }], { duration: 380, delay: HIT, easing: "ease-out" });
  picture.animate([{ translate: "0 0" }, { translate: "0 -7px", offset: 0.4 }, { translate: "0 0" }], { duration: 340, delay: HIT + 20, easing: "ease-in-out" });
  done([
    seal.animate([{ transform: "scale(3.2) rotate(-22deg)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "scale(1) rotate(0deg)", opacity: 1 }], { duration: HIT, easing: "cubic-bezier(0.55, 0, 1, 0.45)", fill: "backwards" }),
    puff.animate([{ transform: "scale(0.9)", opacity: 0.9 }, { transform: "scale(1.9)", opacity: 0 }], { duration: 420, delay: HIT, easing: OUT, fill: "both" }),
  ]);
}

/** The critter jumps for joy: it crouches, leaps, lands soft and wobbles. */
function hop({ box, picture }: Moment) {
  pop(box);
  const up = Math.max(picture.getBoundingClientRect().height * 0.34, 16);
  picture.style.transformOrigin = "50% 90%";
  picture.animate([
    { transform: "translateY(0) scale(1, 1)", easing: "ease-out" },
    { transform: "translateY(0) scale(1.16, 0.8)", offset: 0.14, easing: OUT },
    { transform: `translateY(${-up}px) scale(0.92, 1.1) rotate(-7deg)`, offset: 0.4, easing: "ease-in" },
    { transform: "translateY(0) scale(1.14, 0.84) rotate(0deg)", offset: 0.62, easing: "ease-out" },
    { transform: `translateY(${-up * 0.22}px) scale(0.97, 1.05) rotate(3deg)`, offset: 0.78, easing: "ease-in-out" },
    { transform: "translateY(0) scale(1.03, 0.97)", offset: 0.9, easing: "ease-in-out" },
    { transform: "translateY(0) scale(1, 1)" },
  ], { duration: 760 });
}

/** Your total pops up from the checkbox and rolls over to the new number. */
function tally({ box, count, of }: Moment) {
  document.querySelectorAll(".cheer:has(.cheer-tally)").forEach((old) => old.remove());
  const { el, size, done } = layer(box);
  pop(box);
  const chip = document.createElement("div");
  chip.className = "cheer-tally";
  chip.innerHTML = `<span><i style="font-style:normal">${count - 1}</i><b>${count}</b></span> of ${of}`;
  el.append(chip);
  const at = box.getBoundingClientRect();
  const w = chip.offsetWidth;
  // Kept on screen when the checkbox is near an edge
  const mid = at.left + at.width / 2;
  const x = Math.min(Math.max(mid - w / 2, 8), document.documentElement.clientWidth - 8 - w) - mid;
  const y = -size / 2 - 42;
  chip.style.left = `${x}px`;
  chip.style.top = `${y}px`;
  chip.style.transformOrigin = `${-x}px 48px`;
  const [was, is] = chip.querySelectorAll<HTMLElement>("i, b");
  const roll = { duration: 420, delay: 240, easing: OUT, fill: "both" } as const;
  was.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-100%)", opacity: 0 }], roll);
  is.animate([{ transform: "translateY(100%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], roll);
  done([chip.animate([
    { transform: "translateY(14px) scale(0.6)", opacity: 0, easing: POP },
    { transform: "none", opacity: 1, offset: 0.2 },
    { transform: "none", opacity: 1, offset: 0.86, easing: "ease-in" },
    { transform: "translateY(-8px) scale(0.98)", opacity: 0 },
  ], { duration: 1500, fill: "both" })]);
}

const SHOW: Record<Cheer, (m: Moment) => void> = { confetti, burst: (m) => burst(m.box, m.kind), stamp, hop, tally };

export function cheer(style: Cheer, moment: Moment) {
  if (!reduced.matches) SHOW[style](moment);
}
