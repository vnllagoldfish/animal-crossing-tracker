/** Data and small parts that both comparison pages use. */
import { BY_ID, hoursText, inHour, inMonth, isAllDay, stretchAt, whenText, type Critter } from "../src/critters";
import { Place } from "../src/places";
import { clockText, HOUR, MONTHS } from "../src/time";
import { bells, speedText } from "../src/ui";

export const AT = Date.UTC(2026, 6, 10, 10, 20);
export const NOW = 10 + 20 / 60;
export const MONTH = 7;
export const PICKS = ["madagascan-sunset-moth", "stringfish", "moon-jellyfish", "tarantula"].map((id) => BY_ID.get(id)!);
export const APP: Record<Critter["kind"], string> = { insect: "", fish: "&tab=fish", sea: "&tab=sea" };

/** Runs of set hours in one day, as [start, end] in hours. */
export const runs = (c: Critter) => {
  const out: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    if (!inHour(c, "north", i)) continue;
    const last = out.at(-1);
    if (last && last[1] === i) last[1]++; else out.push([i, i + 1]);
  }
  return out;
};
export const monthsText = (c: Critter) => {
  const on = (m: number) => inMonth(c, "north", ((m + 11) % 12) + 1);
  const out: string[] = [];
  for (let m = 1; m <= 12; m++) {
    if (!on(m) || on(m - 1)) continue;
    let e = m;
    while (on(e + 1)) e++;
    out.push(e === m ? MONTHS[m - 1] : `${MONTHS[m - 1]} to ${MONTHS[(e - 1) % 12]}`);
  }
  return out.join(" and ") || "All year";
};
export const span = (ms: number) => {
  const min = Math.round(ms / 60_000);
  return [Math.floor(min / 60) && `${Math.floor(min / 60)} hr`, min % 60 && `${min % 60} min`].filter(Boolean).join(" ");
};
/** The one thing to know: how long is left, or when it is next out. */
export const status = (c: Critter) => {
  const s = stretchAt(c, "north", AT);
  const when = whenText(c, "north", AT, false);
  if (s && isAllDay(s, AT)) return { out: true, big: "All day", small: "out at any hour this month", text: when.text };
  if (s) return { out: true, big: span(s.end - AT), small: `left, until ${clockText(s.end, false)}`, text: when.text };
  if (inMonth(c, "north", MONTH)) {
    let t = Math.ceil(AT / HOUR) * HOUR;
    while (!stretchAt(c, "north", t)) t += HOUR;
    return { out: false, big: clockText(t, false), small: `is when it comes out, in ${span(t - AT)}`, text: when.text };
  }
  return { out: false, big: when.text.replace("Back in ", ""), small: "is when it comes back", text: when.text };
};
export const buyer = (c: Critter) => (c.kind === "insect" ? "Flick" : c.kind === "fish" ? "C.J." : null);
export const extras = (c: Critter): [string, string][] => [
  ...(c.shadow ? [["Shadow", c.shadow]] as [string, string][] : []),
  ...(c.speed ? [["Speed", speedText(c.speed)]] as [string, string][] : []),
  ...(c.weather ? [["Weather", c.weather]] as [string, string][] : []),
];

export interface View { c: Critter; on: boolean; toggle: () => void }

export const Check = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.3 3.2 6.3-6.8" /></svg>
);
export const Catch = ({ on, toggle }: View) => (
  <button type="button" className="dx-catch" aria-pressed={on} onClick={toggle}>{on && <Check />}{on ? "Caught" : "I caught this"}</button>
);
export const Top = () => <div className="dx-grab" aria-hidden="true" />;
export const Where = ({ c, size = 18 }: { c: Critter; size?: number }) => <span className="dx-where">{c.kind !== "sea" && <Place where={c.where} size={size} />}{c.where}</span>;

/** The day as a strip: hours out filled, now marked. */
export const Day = ({ c, labels = true }: { c: Critter; labels?: boolean }) => (
  <div className="dx-day" role="img" aria-label={`Out ${hoursText(c, "north", false)}`}>
    <div className="dx-day-track">
      {runs(c).map(([a, b]) => <i key={a} style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%` }} />)}
      <b style={{ left: `${(NOW / 24) * 100}%` }} />
    </div>
    {labels && <div className="dx-day-scale"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>}
  </div>
);
/** The year as twelve letters. */
export const Year = ({ c }: { c: Critter }) => (
  <div className="dx-year" role="img" aria-label={`Out ${monthsText(c)}`}>
    {MONTHS.map((m, i) => <span key={m} data-on={inMonth(c, "north", i + 1) || undefined} data-now={i + 1 === MONTH || undefined}>{m[0]}</span>)}
  </div>
);
export const Prices = ({ c }: { c: Critter }) => (
  <>
    <div><dt>Nook's Cranny</dt><dd data-gold>{bells(c.sell)}</dd></div>
    {buyer(c) && <div><dt>{buyer(c)}</dt><dd data-gold>{bells(c.sell * 1.5)}</dd></div>}
  </>
);
export const Extras = ({ c }: { c: Critter }) => <>{extras(c).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</>;
