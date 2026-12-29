/**
 * Scroll physics for the sheet. Native scrolling stays in charge (so touch, trackpad and
 * keyboard all feel normal). On top of it, sideways scrolling moves every row on its own spring.
 * Scrolling up and down leaves the rows perfectly steady.
 *   x     rows trail the scroll
 *   tilt  whole rows lean with speed, less on wide screens where a small angle travels far
 *   spin  pictograms swing like charms on a string
 * Only transforms are written, only for rows on screen, and the loop sleeps once all is still.
 */
class Spring {
  p = 0;
  v = 0;
  step(dt: number, stiffness: number, damping: number) {
    this.v += (-stiffness * this.p - damping * this.v) * dt;
    this.p += this.v * dt;
  }
  clamp(max: number) {
    if (Math.abs(this.p) <= max) return;
    this.p = Math.sign(this.p) * max;
    if (this.p * this.v > 0) this.v = 0;
  }
  get still() { return Math.abs(this.p) < 0.08 && Math.abs(this.v) < 1.6; }
  stop() { this.p = this.v = 0; }
}

interface Body {
  el: HTMLElement;
  icons: HTMLElement[];
  /** 0.75 to 1.25, so neighbours never move in lockstep */
  weight: number;
  x: Spring; tilt: Spring; spin: Spring;
  moved: boolean;
}

/** Height of a row and the gap under it */
export const ROW = 80;

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export class SheetPhysics {
  private bodies: Body[] = [];
  private byId = new Map<string, Body>();
  private clouds: { el: HTMLElement; depth: number; x: Spring }[] = [];
  private raf = 0;
  private last = 0;
  private left: number;
  private anchor: number | null = null;
  private fling = { x: 0, y: 0 };
  private drag: { id: number; x: number; y: number; t: number; axis: "x" | "y" | null; sideways: boolean } | null = null;
  private off: AbortController = new AbortController();

  /** `box` scrolls sideways; the window scrolls up and down. */
  constructor(private box: HTMLElement, private ruler: HTMLElement, private onFrame: () => void) {
    this.left = box.scrollLeft;
    const o = { signal: this.off.signal, passive: true } as const;
    box.addEventListener("scroll", () => { this.onFrame(); this.wake(); }, o);
    // The ruler does not scroll by itself: it hands sideways wheels to the rows.
    ruler.addEventListener("wheel", (e) => {
      const by = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (Math.abs(by) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      box.scrollLeft += by * (e.deltaMode ? 16 : 1);
    }, { signal: this.off.signal, passive: false });
    addEventListener("pointermove", this.move, o);
    addEventListener("pointerup", this.up, o);
    addEventListener("pointercancel", this.up, o);
    // Once a finger becomes a scroll, only touch events keep reporting where it is.
    addEventListener("touchmove", (e) => { this.anchor = e.touches[0].clientY; }, o);
    addEventListener("wheel", (e) => { this.fling.x = this.fling.y = 0; this.anchor = e.clientY; }, o);
    for (const el of [box, ruler]) {
      el.addEventListener("pointerdown", this.down, o);
      // A drag that panned the sheet must not also press the button it started on.
      el.addEventListener("click", (e) => {
        if (this.swallow) { e.preventDefault(); e.stopPropagation(); }
        this.swallow = false;
      }, { signal: this.off.signal, capture: true });
    }
    for (const el of document.querySelectorAll<HTMLElement>("[data-cloud]")) {
      this.clouds.push({ el, depth: Number(el.dataset.cloud), x: new Spring() });
    }
  }

  private swallow = false;

  /** Call after the row list renders. Rows that stay keep their motion. */
  collect() {
    const next = new Map<string, Body>();
    this.bodies = [...this.box.querySelectorAll<HTMLElement>("[data-row]")].map((el) => {
      const id = el.dataset.row!;
      const old = this.byId.get(id);
      const parts = { el, icons: [...el.querySelectorAll<HTMLElement>("[data-spin]")] };
      let hash = 7;
      for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
      const body = old ? Object.assign(old, parts)
        : { ...parts, weight: 0.75 + (hash / 997) * 0.5, x: new Spring(), tilt: new Spring(), spin: new Spring(), moved: false };
      next.set(id, body);
      return body;
    });
    this.byId = next;
  }

  /** A nudge for one pictogram, when it is ticked off. */
  kick(id: string) {
    const b = this.byId.get(id);
    if (!b || reduced.matches) return;
    b.spin.v += 420;
    this.wake();
  }

  destroy() {
    this.off.abort();
    cancelAnimationFrame(this.raf);
    for (const b of this.bodies) this.rest(b);
    for (const c of this.clouds) c.el.style.transform = "";
  }

  /** Forget a jump the app itself made, so it does not fling the rows. */
  sync() {
    this.left = this.box.scrollLeft;
  }

  private down = (e: PointerEvent) => {
    this.fling.x = this.fling.y = 0;
    this.swallow = false;
    this.anchor = e.clientY;
    const el = e.target as HTMLElement;
    // Fingers scroll the rows natively. On the ruler, a sideways drag is ours (see touch-action there).
    const sideways = e.pointerType !== "mouse";
    if (e.button !== 0 || (sideways && !this.ruler.contains(el))) return;
    if (el.closest("[data-no-pan]")) return;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, axis: null, sideways };
  };

  private move = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 5) return;
      // One direction per drag, so a sideways pull never catches on a little up and down.
      d.axis = d.sideways || Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      this.box.setPointerCapture(e.pointerId);
      this.box.dataset.panning = "";
    }
    if (d.axis === "x") this.box.scrollLeft -= dx;
    else scrollBy({ top: -dy, behavior: "instant" });
    const dt = Math.max(e.timeStamp - d.t, 1);
    const mix = 0.4;
    if (d.axis === "x") this.fling.x += (-dx / dt - this.fling.x) * mix;
    else this.fling.y += (-dy / dt - this.fling.y) * mix;
    Object.assign(d, { x: e.clientX, y: e.clientY, t: e.timeStamp });
  };

  private up = (e: PointerEvent) => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    delete this.box.dataset.panning;
    if (!d.axis) return;
    this.swallow = true;
    setTimeout(() => { this.swallow = false; }, 0);
    if (e.timeStamp - d.t > 60 || reduced.matches) this.fling.x = this.fling.y = 0;
    this.wake();
  };

  private wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private rest(b: Body) {
    b.x.stop(); b.tilt.stop(); b.spin.stop();
    if (!b.moved) return;
    b.moved = false;
    b.el.style.transform = "";
    for (const icon of b.icons) icon.style.transform = "";
  }

  private frame = (now: number) => {
    const { box } = this;
    const dt = Math.min(Math.max(now - this.last, 1), 50);
    this.last = now;

    const flinging = !this.drag && Math.hypot(this.fling.x, this.fling.y) > 0.02;
    if (flinging) {
      box.scrollLeft += this.fling.x * dt;
      scrollBy({ top: this.fling.y * dt, behavior: "instant" });
      const decay = Math.exp(-dt / 325);
      this.fling.x *= decay;
      this.fling.y *= decay;
    }

    const left = box.scrollLeft;
    const width = box.clientWidth;
    const height = innerHeight;
    // Read once, before anything is written.
    const first = box.getBoundingClientRect().top;
    // A long jump: move there, do not whip the rows.
    const cap = (n: number, max: number) => Math.max(-max, Math.min(max, n));
    const dx = cap(left - this.left, 90);
    this.left = left;

    let busy = flinging || dx !== 0;
    if (reduced.matches) {
      for (const b of this.bodies) this.rest(b);
      this.raf = busy ? requestAnimationFrame(this.frame) : 0;
      return;
    }

    const steps = Math.ceil(dt / 8);
    const h = dt / steps / 1000;
    const anchor = this.anchor ?? height / 2;
    const maxTilt = Math.min(1.7, 680 / width);

    this.bodies.forEach((b, i) => {
      const mid = first + (i + 0.5) * ROW;
      if (mid < -ROW * 1.5 || mid > height + ROW * 1.5) return this.rest(b);

      b.x.p += dx * 0.16 * b.weight;
      b.tilt.v += dx * 0.35 * ((anchor - mid) / height) * 2 * b.weight;
      b.spin.v += dx * 12 * b.weight;

      for (let s = 0; s < steps; s++) {
        b.x.step(h, 190, 17);
        b.tilt.step(h, 180, 15);
        b.spin.step(h, 150 * b.weight, 9);
      }
      b.x.clamp(18);
      b.tilt.clamp(maxTilt);
      b.spin.clamp(26);

      if (b.x.still && b.tilt.still && b.spin.still) return this.rest(b);
      busy = true;
      b.moved = true;
      // The row is a day and a half wide, so it has to pivot on the part you can see.
      b.el.style.transformOrigin = `${(left + width / 2).toFixed(0)}px 50%`;
      b.el.style.transform = `translate3d(${b.x.p.toFixed(2)}px, 0, 0) rotate(${b.tilt.p.toFixed(3)}deg)`;
      for (const icon of b.icons) icon.style.transform = `rotate(${b.spin.p.toFixed(2)}deg)`;
    });

    for (const c of this.clouds) {
      c.x.p -= dx * 0.1 * c.depth;
      for (let s = 0; s < steps; s++) c.x.step(h, 40, 8);
      c.x.clamp(40);
      if (c.x.still) { c.x.stop(); c.el.style.transform = ""; continue; }
      busy = true;
      c.el.style.transform = `translate3d(${c.x.p.toFixed(2)}px, 0, 0)`;
    }

    this.raf = busy ? requestAnimationFrame(this.frame) : 0;
  };
}
