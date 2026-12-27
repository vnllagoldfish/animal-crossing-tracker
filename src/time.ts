/**
 * Island time is handled as "wall clock" milliseconds: the island's local date and time
 * written as if it were UTC. That keeps every calculation free of the device's own zone.
 */
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const formatters = new Map<string, Intl.DateTimeFormat>();

export function wallNow(zone: string): number {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone || undefined, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
    });
    formatters.set(zone, f);
  }
  const p = Object.fromEntries(f.formatToParts(Date.now()).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
}

export const hourOf = (t: number) => new Date(t).getUTCHours();
/** 1 to 12 */
export const monthOf = (t: number) => new Date(t).getUTCMonth() + 1;
export const dayStart = (t: number) => Math.floor(t / DAY) * DAY;
export const hourStart = (t: number) => Math.floor(t / HOUR) * HOUR;

/** ["11:20", "am"], or ["23:20", ""] on a 24 hour clock */
export function clock(t: number, h24: boolean, minutes: "always" | "auto" = "always"): [string, string] {
  const d = new Date(t);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const mm = String(m).padStart(2, "0");
  if (h24) return [`${String(h).padStart(2, "0")}:${mm}`, ""];
  return [minutes === "auto" && m === 0 ? `${h % 12 || 12}` : `${h % 12 || 12}:${mm}`, h < 12 ? "am" : "pm"];
}
export const clockText = (t: number, h24: boolean) => clock(t, h24, "auto").join(" ").trim();

export const shortDate = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

export const toInput = (t: number) => new Date(t).toISOString().slice(0, 16);
/** NaN unless it is a full "2026-10-02T11:20". Date.parse alone reads "" plus ":00Z" as the year 2000. */
export const fromInput = (s: string) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s) ? Date.parse(`${s}:00Z`) : NaN);
