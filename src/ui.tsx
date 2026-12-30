import type { Critter } from "./critters";
import type { Settings } from "./store";

/** Icons are the SVG files exported from Figma, tinted through a mask so state can colour them. */
export const Icon = ({ name, w = 22, h = 22 }: { name: string; w?: number; h?: number }) => (
  <span className="icon" aria-hidden="true" style={{ width: w, height: h, maskImage: `url(/ui/${name}.svg)` }} />
);

export const Picture = ({ c, image, size }: { c: Critter; image: Settings["image"]; size: number }) => (
  <img src={`/critters/${image}/${c.id}.webp`} alt="" width={size} height={size} draggable={false} decoding="async" />
);

export const Tick = ({ c, on, toggle }: { c: Critter; on: boolean; toggle: (id: string, box: HTMLElement) => void }) => (
  <input type="checkbox" className="tick" data-no-pan checked={on} onChange={(e) => toggle(c.id, e.currentTarget)} aria-label={`Caught ${c.name}`} />
);

export const SPEEDS = ["Stationary", "Very slow", "Slow", "Medium", "Fast", "Very fast"];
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

/** Shadow sizes, smallest first */
export const SIZES = ["X-Small", "Small", "Medium", "Large", "X-Large", "X-Large w/Fin", "XX-Large", "Long"];
export const sizeText = (shadow: string) => shadow.replace(" w/Fin", ", fin");

const FISH = "M1 5.5C2.4 3 4.4 1.6 6.5 1.6c1.7 0 3 .9 4 2.2l1.9-1.4c.4-.3.9.1.7.6L12.2 5.5l.9 2.5c.2.5-.3.9-.7.6L10.5 7.2c-1 1.3-2.3 2.2-4 2.2C4.4 9.4 2.4 8 1 5.5z";
const BLOB = "M7 .7c3 0 5.3 2 5.3 4.9S10 10.3 7 10.3 1.7 8.4 1.7 5.6 4 .7 7 .7z";
const SCALE: Record<string, [number, number]> = {
  "X-Small": [0.42, 0.42], Small: [0.55, 0.55], Medium: [0.68, 0.68], Large: [0.8, 0.8],
  "X-Large": [0.9, 0.9], "X-Large w/Fin": [0.9, 0.9], "XX-Large": [1, 1], Long: [1, 0.5],
};
/** The shadow seen in the water, solid at its own size inside the largest one. */
export const Size = ({ shadow, fish }: { shadow: string; fish: boolean }) => {
  const [x, y] = SCALE[shadow] ?? [1, 1];
  const d = fish ? FISH : BLOB;
  return (
    <svg className="size" width="14" height="11" viewBox="0 0 14 11" aria-hidden="true">
      <path className="size-most" d={d} />
      <path d={d} transform={`translate(7 5.5) scale(${x} ${y}) translate(-7 -5.5)`} />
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
