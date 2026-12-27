import raw from "./critters.json";
import { clockText, DAY, HOUR, hourOf, hourStart, MONTHS, monthOf } from "./time";

export type Kind = "insect" | "fish" | "sea";
export type Hemisphere = "north" | "south";

export interface Critter {
  id: string;
  kind: Kind;
  num: number;
  name: string;
  family: string | null;
  where: string;
  spot: string;
  sell: number;
  shadow: string | null;
  speed: string | null;
  weather: string | null;
  hours: number[];
  months: number[];
}

export interface Segment { start: number; end: number }

export const CRITTERS = raw as Critter[];
export const BY_ID = new Map(CRITTERS.map((c) => [c.id, c]));
export const KINDS: { kind: Kind; label: string; noun: string }[] = [
  { kind: "insect", label: "Insects", noun: "insects" },
  { kind: "fish", label: "Fish", noun: "fish" },
  { kind: "sea", label: "Sea Creatures", noun: "sea creatures" },
];

const side = (h: Hemisphere) => (h === "north" ? 0 : 1);
export const inMonth = (c: Critter, h: Hemisphere, month: number) => (c.months[side(h)] & (1 << month)) !== 0;
export const inHour = (c: Critter, h: Hemisphere, hour: number) => (c.hours[side(h)] & (1 << hour)) !== 0;
export const isOut = (c: Critter, h: Hemisphere, t: number) => inMonth(c, h, monthOf(t)) && inHour(c, h, hourOf(t));

/** Every stretch the critter is out between `from` and `from + hours`. */
export function segments(c: Critter, h: Hemisphere, from: number, hours: number): Segment[] {
  const out: Segment[] = [];
  for (let i = 0; i < hours; i++) {
    const t = from + i * HOUR;
    if (!isOut(c, h, t)) continue;
    const last = out.at(-1);
    if (last?.end === t) last.end = t + HOUR;
    else out.push({ start: t, end: t + HOUR });
  }
  return out;
}

/** The stretch around `t`, looking at most a day each way. Null when the critter is not out. */
export function stretchAt(c: Critter, h: Hemisphere, t: number): Segment | null {
  if (!isOut(c, h, t)) return null;
  let start = hourStart(t);
  let end = start + HOUR;
  while (end - t < DAY && isOut(c, h, end)) end += HOUR;
  while (t - start < DAY && isOut(c, h, start - HOUR)) start -= HOUR;
  return { start, end };
}

export const isAllDay = (s: Segment, t: number) => s.end - t >= DAY;

export function timeLeft(s: Segment, t: number): string {
  if (isAllDay(s, t)) return "All day";
  const min = Math.round((s.end - t) / 60_000);
  const h = Math.floor(min / 60);
  return h ? `${h} hr` : `${min} min`;
}

/** Hours as people say them: "8 am to 5 pm", "4 am to 8 am, 5 pm to 7 pm", "All day". */
export function hoursText(c: Critter, h: Hemisphere, h24: boolean): string {
  const spans: string[] = [];
  for (let i = 0; i < 24; i++) {
    if (!inHour(c, h, i) || inHour(c, h, (i + 23) % 24)) continue;
    let e = i;
    while (inHour(c, h, e % 24)) e++;
    spans.push(`${clockText(i * HOUR, h24)} to ${clockText((e % 24) * HOUR, h24)}`);
  }
  return spans.length ? spans.join(", ") : "All day";
}

/** One line for search and details: when can I next find this? */
export function whenText(c: Critter, h: Hemisphere, t: number, h24: boolean): { out: boolean; text: string } {
  const now = stretchAt(c, h, t);
  if (now) return { out: true, text: isAllDay(now, t) ? "Out all day" : `Out until ${clockText(now.end, h24)}` };
  for (let i = 1; i <= 24; i++) {
    const next = hourStart(t) + i * HOUR;
    if (isOut(c, h, next)) return { out: false, text: `Out at ${clockText(next, h24)}` };
  }
  for (let i = 1; i <= 12; i++) {
    const m = ((monthOf(t) - 1 + i) % 12) + 1;
    if (inMonth(c, h, m)) return { out: false, text: `Back in ${MONTHS[m - 1]}` };
  }
  return { out: false, text: "" };
}

export const leavesAfter = (c: Critter, h: Hemisphere, month: number) => inMonth(c, h, month) && !inMonth(c, h, (month % 12) + 1);
export const arrivesIn = (c: Critter, h: Hemisphere, month: number) => inMonth(c, h, month) && !inMonth(c, h, ((month + 10) % 12) + 1);
