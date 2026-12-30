/** One critter, up close: it rides the sun's path across the sky of the time shown, with its hours lit along the way. */
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { BY_ID, type Critter, type Hemisphere, hoursText, inHour, inMonth, whenText } from "./critters";
import { Panel } from "./Panel";
import { Place } from "./places";
import { skyAt } from "./sky";
import type { Settings } from "./store";
import { clockText, HOUR, MONTHS, monthOf } from "./time";
import { bells, sizeText, speedText } from "./ui";

interface Props {
  id: string | null; close: () => void; at: number; settings: Settings; wide: boolean;
  caught: ReadonlySet<string>; toggle: (id: string) => void;
}

export function Detail({ id, close, at, settings, wide, caught, toggle }: Props) {
  // Keep the last critter while the panel slides away.
  const last = useRef<Critter | null>(null);
  if (id) last.current = BY_ID.get(id) ?? null;
  const c = last.current;
  if (!c) return null;
  const h = settings.hemisphere;
  const on = caught.has(c.id);
  const buyer = c.kind === "insect" ? "Flick" : c.kind === "fish" ? "C.J." : null;
  return (
    <Panel open={id !== null} onClose={close} title={c.name} wide={wide} cover>
      <Arc c={c} at={at} settings={settings} />
      <div className="detail">
        <div className="detail-name">
          <p aria-hidden="true">{c.name}</p>
          <span>{c.kind !== "sea" && <Place where={c.where} size={18} />}{c.where}</span>
        </div>
        <Months c={c} h={h} at={at} />
        <dl className="facts">
          <Fact name="Nook's Cranny" gold>{bells(c.sell)}<span className="sr"> bells</span></Fact>
          {buyer && <Fact name={buyer} gold>{bells(c.sell * 1.5)}<span className="sr"> bells</span></Fact>}
          {c.shadow && <Fact name="Size">{sizeText(c.shadow)}</Fact>}
          {c.speed && <Fact name="Speed">{speedText(c.speed)}</Fact>}
          {c.weather && <Fact name="Weather">{c.weather}</Fact>}
        </dl>
        <button type="button" className="catch" aria-pressed={on} aria-label={`Caught ${c.name}`} onClick={() => toggle(c.id)}>
          {on && <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.3 3.2 6.3-6.8" /></svg>}
          {on ? "Caught" : "I caught this"}
        </button>
      </div>
    </Panel>
  );
}

/** The year in twelve letters: green when it is out, ringed for the month shown. */
export const Months = ({ c, h, at }: { c: Critter; h: Hemisphere; at: number }) => (
  <ol className="months" aria-label="Months">
    {MONTHS.map((m, i) => (
      <li key={m} data-on={inMonth(c, h, i + 1) || undefined} data-now={monthOf(at) === i + 1 || undefined}>
        <span aria-hidden="true">{m[0]}</span><span className="sr">{m}{inMonth(c, h, i + 1) ? ", out" : ", not out"}</span>
      </li>
    ))}
  </ol>
);

const Fact = ({ name, gold, children }: { name: string; gold?: boolean; children: ReactNode }) => (
  <div><dt>{name}</dt><dd data-gold={gold}>{children}</dd></div>
);

/* The day as an arc: midnight at both feet, noon at the top. Units are those of the drawing below. */
const W = 390;
const MID = W / 2;
const FOOT = 194;
const REACH = 150;
const RISE = 138;
const DISC = 34;
const PIC = 80;
const point = (hour: number): [number, number] => {
  const a = Math.PI * (1 - hour / 24);
  return [MID + REACH * Math.cos(a), FOOT - RISE * Math.sin(a)];
};
const path = (from: number, to: number) =>
  Array.from({ length: 41 }, (_, i) => point(from + ((to - from) * i) / 40))
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
const shift = (hour: number) => { const [x, y] = point(hour); return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`; };

/** Stretches out of the day, and the hours where they begin and end. */
function day(c: Critter, h: Hemisphere) {
  const runs: [number, number][] = [];
  const ends: number[] = [];
  for (let i = 0; i < 24; i++) {
    const on = inHour(c, h, i);
    const before = inHour(c, h, (i + 23) % 24);
    if (on !== before) ends.push(i === 0 && before ? 24 : i);
    if (!on) continue;
    const run = runs.at(-1);
    if (run?.[1] === i) run[1]++;
    else runs.push([i, i + 1]);
  }
  return { runs, ends };
}

function Arc({ c, at, settings }: { c: Critter; at: number; settings: Settings }) {
  const h = settings.hemisphere;
  const hour = (at / HOUR) % 24;
  const sky = skyAt(at);
  const { runs, ends } = day(c, h);
  const rider = useRef<SVGGElement>(null);

  // On opening, it travels the last few hours up to the time shown.
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = Math.max(hour - 5, 0);
    const frames = Array.from({ length: 17 }, (_, i) => ({ transform: shift(from + ((hour - from) * i) / 16) }));
    const ride = rider.current!.animate(frames, { duration: 900, delay: 120, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" });
    return () => ride.cancel();
  }, [c.id]);

  return (
    <div className="arc" data-bright={sky.bright || undefined} style={{ backgroundImage: `linear-gradient(${sky.top}, ${sky.low} 85%)` }}>
      <svg viewBox={`0 0 ${W} 262`} role="img" aria-label={`Out ${hoursText(c, h, settings.h24)}`}>
        <path d={path(0, 24)} className="arc-day" />
        {runs.map(([a, b]) => <path key={a} d={path(a, b)} className="arc-out" />)}
        {ends.map((e) => {
          const [x, y] = point(e);
          const dx = MID - x;
          const dy = FOOT + 20 - y;
          const away = (Math.abs(e - hour) < 2.1 ? 62 : 28) / Math.hypot(dx, dy); // clear of the critter
          return <text key={e} x={x + dx * away} y={y + dy * away + 4} textAnchor="middle">{clockText(e * HOUR, settings.h24)}</text>;
        })}
        <g ref={rider} style={{ transform: shift(hour) }}>
          <circle r={DISC} className={sky.night > 0.5 ? "arc-moon" : "arc-sun"} />
          <image href={`/critters/${settings.image}/${c.id}.webp`} x={-PIC / 2} y={-PIC / 2} width={PIC} height={PIC} />
        </g>
      </svg>
      <div className="arc-hill" />
      <p className="arc-when">{whenText(c, h, at, settings.h24).text}</p>
    </div>
  );
}
