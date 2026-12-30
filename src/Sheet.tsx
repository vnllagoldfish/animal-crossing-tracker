import { type CSSProperties, type KeyboardEvent, memo, type PointerEvent, type ReactNode, type Ref, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef } from "react";
import { type Critter, hoursText, type Hemisphere, isAllDay, type Segment, segments, stretchAt, timeLeft } from "./critters";
import { enter } from "./entrance";
import { Place } from "./places";
import { ROW, SheetPhysics } from "./physics";
import type { Settings } from "./store";
import { burst } from "./cheer";
import { spray } from "./spray";
import { clock, clockText, DAY, HOUR, hourOf, shortDate } from "./time";
import { bells, Icon, Picture, Size, sizeText, Speed, speedText, Tick } from "./ui";

/** The strip covers the whole day plus six hours either side of it. */
export const RANGE_HOURS = 36;
export const RANGE_BEFORE = 6;
const STEP = 5 * 60_000;
const HOUR_WIDTH = 144;
const WIDTH = RANGE_HOURS * HOUR_WIDTH;
/** The pink line rests in the gap between pictogram and name, as drawn. */
const LEAD = 94;
/** Where a label's text begins, counted from its left edge. */
const TEXT_AT = 102;
/** Cards closing the gap a removed one left: slow and eased at both ends, so the eye can follow them. */
const CLOSE = { duration: 680, easing: "cubic-bezier(0.45, 0, 0.15, 1)" };
/** Cards making room for a new one: quick, so they are out of its way as it fades in. */
const OPEN = { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };

export interface SheetHandle { toTime: (smooth: boolean) => void; tick: (id: string, on: boolean, box?: HTMLElement) => void; enter: (origin: HTMLElement) => void }

interface Props {
  ref: Ref<SheetHandle>;
  /** Everything that could be on the board, in order */
  rows: Critter[];
  at: number;
  live: boolean;
  from: number;
  settings: Settings;
  caught: ReadonlySet<string>;
  toggle: (id: string, box?: HTMLElement) => void;
  open: (id: string) => void;
  /** The time the timeline is at: the marker's, moved along by any sideways scrolling */
  onTravel: (t: number) => void;
  onScrub: (t: number) => void;
  onScrubEnd: (t: number) => void;
  empty: ReactNode;
  label: string;
  /** Stays at the bottom of the window while the page scrolls */
  footer: ReactNode;
}

/**
 * The page scrolls up and down; only the hours scroll sideways. So on a phone the header slides
 * away, Safari's bars shrink, and the timeline fills the space. The rows are the only sideways
 * scroller; the ruler is moved to match, because a sticky ruler cannot live inside a scrolling box.
 * A critter is on the board only while one of its chips is in view.
 */
export function Sheet(p: Props) {
  const { rows, at, from, settings, live } = p;
  const root = useRef<HTMLElement>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const hoursStrip = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const physics = useRef<SheetPhysics>(null);
  const x = (t: number) => ((t - from) / HOUR) * HOUR_WIDTH;

  const spans = useMemo(
    () => new Map(rows.map((c) => [c.id, segments(c, settings.hemisphere, from, RANGE_HOURS)])),
    [rows, from, settings.hemisphere],
  );

  // Which critters are on the board. `view` is what the last scroll left in sight.
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const view = useRef({ left: x(at) - LEAD, width: innerWidth });
  const shown = useRef<Map<string, number>>(new Map());
  const pick = () => {
    const { left, width } = view.current;
    return rows.filter((c) => {
      // A little slack, so a chip resting on the edge does not blink on and off.
      const on = shown.current.has(c.id);
      return spans.get(c.id)!.some((s) => x(s.end) > left + (on ? 36 : 60) && x(s.start) < left + width - (on ? 0 : 24));
    });
  };
  const board = pick();
  const boardKey = board.map((c) => c.id).join();

  // Scroll position at which the timeline is "at" the marker. Moving away from it moves the sky.
  const home = useRef<number | null>(null);
  const travel = () => {
    const { left } = view.current;
    p.onTravel(at + ((left - (home.current ?? left)) / HOUR_WIDTH) * HOUR);
  };

  // Moves the ruler and the scroll mark, fits each label to its chip, and checks who is in view.
  const measure = () => {
    const el = lanes.current;
    if (!el) return;
    const left = el.scrollLeft;
    const width = el.clientWidth;
    view.current = { left, width };
    hoursStrip.current!.style.transform = `translate3d(${-left}px, 0, 0)`;
    if (thumb.current) {
      const track = thumb.current.parentElement!.clientWidth;
      const size = Math.max((width / WIDTH) * track, 32);
      thumb.current.style.width = `${size}px`;
      thumb.current.style.transform = `translateX(${(left / Math.max(WIDTH - width, 1)) * (track - size)}px)`;
    }
    for (const bar of bars.current) {
      const start = Number(bar.dataset.start);
      const end = Number(bar.dataset.end);
      const off = end < left || start > left + width + 100;
      if (bar.hasAttribute("data-off") !== off) bar.toggleAttribute("data-off", off);
      if (off) continue;
      const labelAt = Math.max(start, left);
      const chip = end - labelAt;
      const room = Math.min(chip, Math.max(left + width - labelAt, 220));
      const mode = chip < 170 ? "loose" : room >= 352 ? "full" : room >= 260 ? "compact" : "tight";
      if (bar.dataset.mode !== mode) bar.dataset.mode = mode;
      // Text stops where its chip stops.
      const text = `${Math.round(Math.max(room - TEXT_AT - 6, 0))}px`;
      if (bar.style.getPropertyValue("--room") !== text) bar.style.setProperty("--room", text);
      const inside = `${Math.round(Math.min(Math.max(chip - TEXT_AT - 4, 0), 400))}px`;
      if (bar.style.getPropertyValue("--inside") !== inside) bar.style.setProperty("--inside", inside);
    }
    travel();
    if (pick().map((c) => c.id).join() !== boardKey) redraw();
  };
  const bars = useRef<HTMLElement[]>([]);
  const measureRef = useRef(measure);
  measureRef.current = measure;

  useLayoutEffect(() => {
    const engine = new SheetPhysics(lanes.current!, ruler.current!, () => measureRef.current());
    engine.collect();
    physics.current = engine;
    const ro = new ResizeObserver(() => measureRef.current());
    ro.observe(lanes.current!);
    return () => { ro.disconnect(); engine.destroy(); };
  }, []);

  // When scrolling sideways brings a critter in or lets one go, the rest glide to their new places.
  const page = useRef(0);
  const drawn = useRef(rows);
  useLayoutEffect(() => {
    const before = shown.current;
    const items = [...lanes.current!.querySelectorAll<HTMLElement>("[data-row]")];
    shown.current = new Map(items.map((el, i) => [el.dataset.row!, i]));
    bars.current = [...lanes.current!.querySelectorAll<HTMLElement>(".bar")];
    // The same list, or one critter ticked out of it by the filter. A new list has its own entrance.
    const same = drawn.current === rows || Math.abs(drawn.current.length - rows.length) === 1;
    if (same && before.size && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const scrolled = scrollY - page.current; // a shorter list can pull the page up
      items.forEach((el, i) => {
        const was = before.get(el.dataset.row!);
        const by = was === undefined ? 0 : (was - i) * ROW + scrolled;
        // Added on top of whatever is still moving, so quick changes never jump.
        if (by) el.animate([{ translate: `0 ${by}px` }, { translate: "0 0" }], { ...(by > 0 ? CLOSE : OPEN), composite: "add" });
      });
    }
    page.current = scrollY;
    drawn.current = rows;
    physics.current?.collect();
    measure();
  }, [boardKey, rows, spans]);
  useEffect(() => {
    const track = () => { page.current = scrollY; };
    addEventListener("scroll", track, { passive: true });
    return () => removeEventListener("scroll", track);
  }, []);

  const jump = (left: number, smooth = false) => {
    lanes.current!.scrollTo({ left, behavior: smooth ? "smooth" : "instant" });
    if (smooth) return;
    physics.current?.sync();
    measureRef.current();
  };
  const toTime = (smooth: boolean) => {
    const left = Math.min(Math.max(x(at) - LEAD, 0), WIDTH - lanes.current!.clientWidth);
    home.current = left;
    jump(left, smooth);
  };
  /** A critter was ticked or unticked: its picture swings, and a new catch fills its card with colour. */
  const tick = (id: string, on: boolean, box?: HTMLElement) => {
    physics.current?.kick(id);
    const c = rows.find((r) => r.id === id);
    if (!on || !c) return;
    if (box) burst(box, c.kind); // not when it was ticked in the critter's own sheet
    const { left, width } = view.current;
    for (const bar of bars.current) {
      if (bar.dataset.of !== id || bar.hasAttribute("data-off")) continue;
      const start = Number(bar.dataset.start);
      const a = Math.max(left - start, 0);
      const b = Math.min(left + width, Number(bar.dataset.end)) - start;
      if (b - a > 20) spray(bar, c.kind, a, b - a);
    }
  };
  useImperativeHandle(p.ref, () => ({ toTime, tick, enter: (origin) => enter(root.current!, origin) }));

  // Crossing midnight moves the strip's start. Shift with it, so nothing appears to jump.
  const seen = useRef<number | null>(null);
  useLayoutEffect(() => {
    const old = seen.current;
    seen.current = from;
    const by = old === null ? 0 : ((old - from) / HOUR) * HOUR_WIDTH;
    if (old !== null && Math.abs(old - from) <= DAY) {
      if (home.current !== null) home.current += by;
      jump(lanes.current!.scrollLeft + by);
    } else toTime(false);
  }, [from]);

  /* The pin */
  const grab = useRef<number | null>(null);
  const timeAt = (clientX: number) => {
    const el = lanes.current!;
    const t = from + ((clientX - el.getBoundingClientRect().left + el.scrollLeft) / HOUR_WIDTH) * HOUR;
    return Math.min(Math.max(Math.round(t / STEP) * STEP, from), from + (RANGE_HOURS - 1) * HOUR);
  };
  const pinDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    grab.current = e.clientX - (e.currentTarget.getBoundingClientRect().left + e.currentTarget.offsetWidth / 2);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pinMove = (e: PointerEvent) => {
    if (grab.current === null) return;
    const t = timeAt(e.clientX - grab.current);
    if (t !== at) p.onScrub(t);
  };
  const pinUp = () => {
    if (grab.current === null) return;
    grab.current = null;
    p.onScrubEnd(at);
  };
  const pinKey = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -15, ArrowRight: 15, ArrowDown: -15, ArrowUp: 15, PageDown: -60, PageUp: 60 }[e.key];
    if (!by) return;
    e.preventDefault();
    p.onScrub(at + by * 60_000);
    p.onScrubEnd(at + by * 60_000);
  };
  // Dragging the marker takes the sky with it.
  useLayoutEffect(() => {
    if (grab.current !== null) home.current = view.current.left;
    travel();
  }, [at]);
  const showPin = () => {
    const gap = x(at) - lanes.current!.scrollLeft;
    if (gap < 20 || gap > lanes.current!.clientWidth - 40) toTime(false);
  };
  // Keep the pin in view when the keyboard moves it.
  useEffect(() => {
    if (document.activeElement?.classList.contains("pin") && grab.current === null) showPin();
  }, [at]);

  /* Up and down move between critters, left and right between the tick and the name. */
  const rowKeys = (e: KeyboardEvent) => {
    const now = (e.target as HTMLElement).closest<HTMLElement>("[data-cell]");
    if (!now || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const row = now.closest("[data-row]")!;
    const side = e.key === "ArrowLeft" || e.key === "ArrowRight";
    const target = side ? row : e.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
    const col = side ? (e.key === "ArrowRight" ? "name" : "tick") : now.dataset.cell;
    e.preventDefault();
    target?.querySelector<HTMLElement>(`.bar:not([data-off]) :is([data-cell="${col}"] input, button[data-cell="${col}"])`)?.focus();
  };

  const pinX = x(at);
  const hours = useMemo(() => Array.from({ length: RANGE_HOURS }, (_, i) => {
    const t = from + i * HOUR;
    const [n, half] = clock(t, settings.h24, "auto");
    return (
      <span key={i} className="hour" style={{ left: i * HOUR_WIDTH }}>
        {n} {half && <i>{half}</i>}{hourOf(t) === 0 && <b>{shortDate(t)}</b>}
      </span>
    );
  }), [from, settings.h24]);

  return (
    <>
      <section ref={root} className="sheet" aria-label={p.label} style={{ "--hour": `${HOUR_WIDTH}px`, "--row": `${ROW}px`, "--lane": `${WIDTH}px` } as CSSProperties}>
        <div ref={ruler} className="ruler">
          <div ref={hoursStrip} className="ruler-in">
            {hours}
            <button
              type="button" className="pin" data-no-pan role="slider"
              aria-label="Time shown" aria-valuemin={0} aria-valuemax={RANGE_HOURS * 60} aria-valuenow={Math.round((at - from) / 60_000)}
              aria-valuetext={`${clockText(at, settings.h24)}, ${shortDate(at)}`}
              style={{ transform: `translateX(${pinX}px) translateX(-50%)` }}
              onPointerDown={pinDown} onPointerMove={pinMove} onPointerUp={pinUp} onPointerCancel={pinUp} onKeyDown={pinKey}
              onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) showPin(); }}
            >
              <span>{live ? "NOW" : clockText(at, settings.h24)}</span>
            </button>
          </div>
        </div>
        <div ref={lanes} className="lanes" onKeyDown={rowKeys}>
          <div className="body">
            <div className="line" style={{ transform: `translateX(${pinX}px)` }} />
            <ul className="rows">
              {board.map((c) => {
                const s = stretchAt(c, settings.hemisphere, at);
                return (
                  <Row
                    key={c.id} c={c} from={from} segs={spans.get(c.id)!} now={s ? Math.max(s.start, from) : null}
                    left={s ? timeLeft(s, at) : ""} settings={settings} on={p.caught.has(c.id)} toggle={p.toggle} open={p.open}
                  />
                );
              })}
            </ul>
            {board.length === 0 && <div className="empty">{p.empty}</div>}
          </div>
        </div>
      </section>
      <div className="foot">
        <div className="cap" aria-hidden="true"><div className="track"><div ref={thumb} /></div></div>
        {p.footer}
      </div>
    </>
  );
}

interface RowProps {
  c: Critter; from: number; segs: Segment[]; settings: Settings;
  /** Start of the chip that covers the time shown, and how long it has left */
  now: number | null; left: string;
  on: boolean; toggle: (id: string, box?: HTMLElement) => void; open: (id: string) => void;
}

/** "4 pm to 9 pm", for a chip that is not running at the time shown. */
function chipText(c: Critter, h: Hemisphere, start: number, h24: boolean) {
  const s = stretchAt(c, h, start)!;
  return isAllDay(s, s.start) ? "All day" : `${clockText(s.start, h24)} to ${clockText(s.end, h24)}`;
}

const Row = memo(function Row({ c, from, segs, now, left, settings, on, toggle, open }: RowProps) {
  return (
    <li className="row" data-row={c.id}>
      {segs.map((s) => {
        const start = ((s.start - from) / HOUR) * HOUR_WIDTH;
        const end = ((s.end - from) / HOUR) * HOUR_WIDTH;
        const when = s.start !== now ? chipText(c, settings.hemisphere, s.start, settings.h24) : left === "All day" ? left : `Active ${left}`;
        return (
      <div key={s.start} className="bar" data-of={c.id} data-caught={on || undefined} data-start={start} data-end={end} style={{ left: start, width: end - start }}>
      <div className="label">
        <span data-cell="tick"><Tick c={c} on={on} toggle={toggle} /></span>
        <button type="button" className="label-button" data-cell="name" onClick={() => open(c.id)}>
          <span className="pic" data-spin><Picture c={c} image={settings.image} size={56} /></span>
          <span className="label-text">
            <strong>{c.name}</strong>
            <span className="meta">
              <span className="meta-pair">
              <span className="meta-where">
                {c.kind === "sea" && c.speed
                  ? <><Speed speed={c.speed} /><span><span className="sr">Speed: </span>{speedText(c.speed)}</span></>
                  : <><Place where={c.where} /><span>{c.where}</span></>}
              </span>
              {c.shadow && <span className="meta-size"><Size shadow={c.shadow} fish={c.kind === "fish"} /><span><span className="sr">Size: </span>{sizeText(c.shadow)}</span></span>}
              </span>
              <span className="meta-pair">
              <span className="meta-left"><Icon name="bell" w={11} h={11} />{when}</span>
              <span className="meta-sell"><span className="coin"><Icon name="coin" w={8} h={7} /></span>{bells(c.sell)}<span className="sr"> bells</span></span>
              </span>
            </span>
            <span className="meta-hours">Out {hoursText(c, settings.hemisphere, settings.h24)}</span>
          </span>
        </button>
      </div>
      </div>
        );
      })}
    </li>
  );
});
