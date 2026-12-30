/**
 * The sky for any moment of the day. It is told a time (where you are on the timeline) and travels
 * there through the hours between, so colours blend, the sun arcs over and sets, and the moon follows.
 * Values are written straight to the page, and the loop sleeps once it has arrived.
 */
import { DAY, HOUR } from "./time";

type RGB = [number, number, number];
const rgb = (hex: string): RGB => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

/** Hour, top colour, colour at the hill, how far down the top colour holds (%), and how much it is night. */
const KEYS = ([
  [0, "#1c2757", "#5b6cb4", 20, 1],
  [4.5, "#1c2757", "#5b6cb4", 20, 1],
  [5.5, "#6a6bb0", "#f3aeb6", 14, 0.35],
  [6.5, "#ffc9b8", "#fff3c4", 10, 0],
  [7.6, "#c3e6ee", "#fff5c2", 20, 0],
  [8.6, "#9af3ff", "#fff7be", 29.7, 0],
  [16, "#9af3ff", "#fff7be", 29.7, 0],
  [17.3, "#a6d6ff", "#ffe3b0", 18, 0],
  [18.4, "#a9b8ff", "#ffc9a8", 10, 0],
  [19.4, "#6d6cbd", "#f3a3a8", 12, 0.35],
  [20.4, "#2c3675", "#7d77bf", 18, 0.85],
  [21.2, "#1c2757", "#5b6cb4", 20, 1],
  [24, "#1c2757", "#5b6cb4", 20, 1],
] as [number, string, string, number, number][]).map(([h, top, low, hold, night]) => ({ h, top: rgb(top), low: rgb(low), hold, night }));

const SUN = { rise: 5.4, set: 19.4 };
const MOON = { rise: 18.4, set: 30.2 };
const TRAVEL = 220; // ms; how loosely the sky trails the timeline

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const blend = (a: RGB, b: RGB, k: number) => a.map((v, i) => Math.round(mix(v, b[i], k))) as RGB;
const css = (c: RGB) => `rgb(${c.join(", ")})`;
const light = (c: RGB) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The sky at one moment, at rest. The night share runs 0 to 1; the tone says which text colour reads on it. */
function mixAt(t: number) {
  const h = (((t % DAY) + DAY) % DAY) / HOUR;
  const i = KEYS.findIndex((k) => k.h > h);
  const a = KEYS[i - 1];
  const b = KEYS[i];
  const k = (h - a.h) / (b.h - a.h);
  const top = blend(a.top, b.top, k);
  const night = mix(a.night, b.night, k);
  const tone = night > 0.4 ? "night" : light(top) < 0.5 ? "dim" : "day";
  return { h, top, low: blend(a.low, b.low, k), hold: mix(a.hold, b.hold, k), night, tone };
}
/** For a small sky with text low down in it: `bright` says that part of the sky needs dark text. */
export const skyAt = (t: number) => {
  const { top, low, night } = mixAt(t);
  return { top: css(top), low: css(low), night, bright: light(blend(top, low, 0.7)) > 0.22 };
};

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const wide = matchMedia("(min-width: 900px)");

export class SkyClock {
  private shown = Number.NaN;
  private target = 0;
  private raf = 0;
  private last = 0;
  private painted = 0;
  private world: HTMLElement;
  private edge = document.querySelector<HTMLElement>(".sky-edge")!;
  private meta = document.querySelector('meta[name="theme-color"]');
  private sun: HTMLElement;
  private moon: HTMLElement;
  private onWide = () => this.page();
  private top: RGB = [0, 0, 0];

  constructor(private el: HTMLElement) {
    this.world = el.closest<HTMLElement>(".world")!;
    this.sun = el.querySelector(".sun")!;
    this.moon = el.querySelector(".moon")!;
    wide.addEventListener("change", this.onWide);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    wide.removeEventListener("change", this.onWide);
    // The Critterpedia has no sky: leave the page and Safari's bars white.
    this.edge.style.background = "#ffffff";
    document.documentElement.style.backgroundColor = document.body.style.backgroundColor = "";
    this.meta?.setAttribute("content", "#ffffff");
  }

  /** Go to a time, in wall-clock ms. */
  to(t: number) {
    this.target = t;
    if (Number.isNaN(this.shown) || reduced.matches) {
      this.shown = t;
      this.draw();
      this.page();
      return;
    }
    // Another date: only the time of day matters, so take the short way round.
    const days = Math.round((t - this.shown) / DAY);
    if (Math.abs(t - this.shown) > DAY / 2) this.shown += days * DAY;
    if (this.raf || t === this.shown) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = Math.min(Math.max(now - this.last, 1), 50);
    this.last = now;
    this.shown = mix(this.shown, this.target, 1 - Math.exp(-dt / TRAVEL));
    const there = Math.abs(this.target - this.shown) < 20_000;
    if (there) this.shown = this.target;
    this.draw();
    // The colour behind the whole page is costlier to repaint, so it keeps up a few times a second.
    if (there || now - this.painted > 150) { this.painted = now; this.page(); }
    this.raf = there ? 0 : requestAnimationFrame(this.frame);
  };

  /** Safari paints this behind the clock and address bar. On desktop it would only show as a strip beside the scrollbar. */
  private page() {
    const colour = css(this.top);
    document.documentElement.style.backgroundColor = document.body.style.backgroundColor = wide.matches ? "" : colour;
    this.meta?.setAttribute("content", colour);
  }

  private draw() {
    const { h, top, low, hold, night, tone } = mixAt(this.shown);
    this.top = top;
    this.edge.style.backgroundColor = css(top);
    const s = this.el.style;
    s.setProperty("--top", css(top));
    s.setProperty("--low", css(low));
    s.setProperty("--hold", `${hold.toFixed(1)}%`);
    s.setProperty("--night", night.toFixed(3));
    s.setProperty("--turn", (h > 12 ? h - 24 : h).toFixed(2));
    // Clouds fall into shadow just as the clock turns white, so it reads on them too.
    s.setProperty("--shade", `${(Math.min(Math.max((night - 0.3) / 0.18, 0), 1) * 100).toFixed(0)}%`);
    // Dark or white clock, whichever reads better on this sky.
    if (this.world.dataset.sky !== tone) this.world.dataset.sky = tone;

    this.place(this.sun, (h - SUN.rise) / (SUN.set - SUN.rise));
    this.place(this.moon, ((h < 12 ? h + 24 : h) - MOON.rise) / (MOON.set - MOON.rise));
  }

  /** Along an arc from behind the hill, over the top, and down behind it again. */
  private place(el: HTMLElement, p: number) {
    const up = p > 0 && p < 1;
    if (el.hidden === up) el.hidden = !up;
    if (!up) return;
    const height = Math.sin(Math.PI * p) ** 0.6;
    // Past the clock on the left, so it never sits behind the time.
    const x = this.el.clientWidth * mix(0.38, 0.76, p);
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${mix(114, 34, height).toFixed(1)}px, 0) rotate(${mix(-28, 28, p).toFixed(1)}deg)`;
    el.style.setProperty("--low-sun", (1 - Math.min(height / 0.9, 1)).toFixed(3));
  }
}
