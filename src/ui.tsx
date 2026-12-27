import type { Critter } from "./critters";
import type { Settings } from "./store";

/** Icons are the SVG files exported from Figma, tinted through a mask so state can colour them. */
export const Icon = ({ name, w = 22, h = 22 }: { name: string; w?: number; h?: number }) => (
  <span className="icon" aria-hidden="true" style={{ width: w, height: h, maskImage: `url(/ui/${name}.svg)` }} />
);

export const Picture = ({ c, image, size }: { c: Critter; image: Settings["image"]; size: number }) => (
  <img src={`/critters/${image}/${c.id}.webp`} alt="" width={size} height={size} draggable={false} decoding="async" />
);

export const Tick = ({ c, on, toggle }: { c: Critter; on: boolean; toggle: (id: string) => void }) => (
  <input type="checkbox" className="tick" data-no-pan checked={on} onChange={() => toggle(c.id)} aria-label={`Caught ${c.name}`} />
);

const SPEEDS = ["Stationary", "Very slow", "Slow", "Medium", "Fast", "Very fast"];
export const speedText = (speed: string) => (speed === "Stationary" ? "Stays still" : speed);

/** A dial that reads the critter's speed: the arc fills and the needle swings from still to very fast. */
export const Speed = ({ speed }: { speed: string }) => {
  const level = SPEEDS.indexOf(speed) / (SPEEDS.length - 1);
  const arc = "M1.2 8.6a5.3 5.3 0 1 1 10.6 0";
  return (
    <svg className="speed" width="13" height="11" viewBox="0 0 13 11" fill="none" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path className="speed-rest" d={arc} />
      {level > 0 && <path d={arc} pathLength={1} strokeDasharray={`${level} 2`} />}
      <path d="M6.5 8.6V5.4" transform={`rotate(${-80 + level * 160} 6.5 8.6)`} />
    </svg>
  );
};

export const bells = (n: number) => n.toLocaleString("en-US");

export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="choice">
        {options.map(([v, text]) => (
          <label key={v}>
            <input type="radio" name={label} checked={v === value} onChange={() => onChange(v)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
