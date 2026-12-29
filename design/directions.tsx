/** Six design directions for the critter sheet, side by side over the real app. Not part of the deployed site. */
import "@fontsource-variable/funnel-sans";
import "../src/tokens.css";
import "../src/app.css";
import "./directions.css";
import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BY_ID, hoursText, inHour, inMonth, isAllDay, stretchAt, whenText, type Critter } from "../src/critters";
import { Place } from "../src/places";
import { clockText, HOUR, MONTHS } from "../src/time";
import { bells, Picture, Speed, speedText } from "../src/ui";

const AT = Date.UTC(2026, 6, 10, 10, 20);
const NOW = 10 + 20 / 60;
const MONTH = 7;
const PICKS = ["madagascan-sunset-moth", "stringfish", "moon-jellyfish", "tarantula"].map((id) => BY_ID.get(id)!);
const APP: Record<Critter["kind"], string> = { insect: "", fish: "&tab=fish", sea: "&tab=sea" };

/** Runs of set hours in one day, as [start, end] in hours. */
const runs = (c: Critter) => {
  const out: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    if (!inHour(c, "north", i)) continue;
    const last = out.at(-1);
    if (last && last[1] === i) last[1]++; else out.push([i, i + 1]);
  }
  return out;
};
const monthsText = (c: Critter) => {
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
const span = (ms: number) => {
  const min = Math.round(ms / 60_000);
  return [Math.floor(min / 60) && `${Math.floor(min / 60)} hr`, min % 60 && `${min % 60} min`].filter(Boolean).join(" ");
};
/** The one thing to know: how long is left, or when it is next out. */
const status = (c: Critter) => {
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
const buyer = (c: Critter) => (c.kind === "insect" ? "Flick" : c.kind === "fish" ? "C.J." : null);
const extras = (c: Critter): [string, string][] => [
  ...(c.shadow ? [["Shadow", c.shadow]] as [string, string][] : []),
  ...(c.speed ? [["Speed", speedText(c.speed)]] as [string, string][] : []),
  ...(c.weather ? [["Weather", c.weather]] as [string, string][] : []),
];

interface View { c: Critter; on: boolean; toggle: () => void }

const Check = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.3 3.2 6.3-6.8" /></svg>
);
const Catch = ({ on, toggle }: View) => (
  <button type="button" className="dx-catch" aria-pressed={on} onClick={toggle}>{on && <Check />}{on ? "Caught" : "I caught this"}</button>
);
const Top = () => <div className="dx-grab" aria-hidden="true" />;
const Where = ({ c, size = 18 }: { c: Critter; size?: number }) => <span className="dx-where">{c.kind !== "sea" && <Place where={c.where} size={size} />}{c.where}</span>;

/** The day as a strip: hours out filled, now marked. */
const Day = ({ c, labels = true }: { c: Critter; labels?: boolean }) => (
  <div className="dx-day" role="img" aria-label={`Out ${hoursText(c, "north", false)}`}>
    <div className="dx-day-track">
      {runs(c).map(([a, b]) => <i key={a} style={{ left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%` }} />)}
      <b style={{ left: `${(NOW / 24) * 100}%` }} />
    </div>
    {labels && <div className="dx-day-scale"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>}
  </div>
);
/** The year as twelve letters. */
const Year = ({ c }: { c: Critter }) => (
  <div className="dx-year" role="img" aria-label={`Out ${monthsText(c)}`}>
    {MONTHS.map((m, i) => <span key={m} data-on={inMonth(c, "north", i + 1) || undefined} data-now={i + 1 === MONTH || undefined}>{m[0]}</span>)}
  </div>
);
const Prices = ({ c }: { c: Critter }) => (
  <>
    <div><dt>Nook's Cranny</dt><dd data-gold>{bells(c.sell)}</dd></div>
    {buyer(c) && <div><dt>{buyer(c)}</dt><dd data-gold>{bells(c.sell * 1.5)}</dd></div>}
  </>
);
const Extras = ({ c }: { c: Critter }) => <>{extras(c).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</>;

/* 1 */
function Peek(v: View) {
  const { c } = v;
  const [more, setMore] = useState(false);
  const s = status(c);
  return (
    <div className="dx-sheet dx-peek">
      <Top />
      <div className="dx-peek-row">
        <Picture c={c} image="icon" size={64} />
        <div>
          <h3>{c.name}</h3>
          <p className="dx-status" data-out={s.out || undefined}>{s.text}</p>
          <Where c={c} size={15} />
        </div>
        <button type="button" className="dx-peek-tick" aria-pressed={v.on} aria-label={`Caught ${c.name}`} onClick={v.toggle}><Check size={24} /></button>
      </div>
      <div className="dx-fold" data-open={more || undefined}>
        <div inert={!more}>
          <Day c={c} />
          <Year c={c} />
          <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
        </div>
      </div>
      <button type="button" className="dx-more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Less" : "Hours, months and price"}</button>
    </div>
  );
}

/* 2 */
function Countdown(v: View) {
  const { c } = v;
  const s = status(c);
  return (
    <div className="dx-sheet dx-count">
      <Top />
      <div className="dx-count-head"><Picture c={c} image="icon" size={56} /><div><h3>{c.name}</h3><Where c={c} size={15} /></div></div>
      <p className="dx-count-big" data-out={s.out || undefined}><strong>{s.big}</strong><span>{s.small}</span></p>
      <Day c={c} />
      <dl className="dx-lines">
        <div><dt>Months</dt><dd>{monthsText(c)}</dd></div>
        <Extras c={c} />
        <div><dt>Sells for</dt><dd data-gold>{bells(c.sell)}{buyer(c) && <em>{bells(c.sell * 1.5)} to {buyer(c)}</em>}</dd></div>
      </dl>
      <Catch {...v} />
    </div>
  );
}

/* 3 */
const ARC = { cx: 195, cy: 196, rx: 163, ry: 146 };
const onArc = (h: number): [number, number] => {
  const a = Math.PI * (1 - h / 24);
  return [ARC.cx + ARC.rx * Math.cos(a), ARC.cy - ARC.ry * Math.sin(a)];
};
const arc = (a: number, b: number) => Array.from({ length: 41 }, (_, i) => onArc(a + ((b - a) * i) / 40)).map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
function SkyArc(v: View) {
  const { c } = v;
  const s = status(c);
  const all = runs(c);
  const [x, y] = onArc(NOW);
  const ends = all.length === 1 && all[0][1] - all[0][0] === 24 ? [] : [...new Set(all.flat())].filter((h) => h > 0 && h < 24);
  return (
    <div className="dx-sheet dx-sky">
      <Top />
      <div className="dx-sky-view">
        <svg viewBox="0 0 390 250" role="img" aria-label={`Out ${hoursText(c, "north", false)}`}>
          <path d={arc(0, 24)} className="dx-arc" />
          {all.map(([a, b]) => <path key={a} d={arc(a, b)} className="dx-arc-on" />)}
          {ends.map((h) => {
            const [ex, ey] = onArc(h);
            const k = Math.abs(h - NOW) < 2 ? 60 : 27; // clear of the critter
            const dx = ARC.cx - ex, dy = ARC.cy + 20 - ey, d = Math.hypot(dx, dy);
            return <text key={h} x={ex + (dx / d) * k} y={ey + (dy / d) * k + 4} textAnchor="middle">{clockText(h * HOUR, false)}</text>;
          })}
          <circle cx={x} cy={y} r="34" className="dx-sun" />
        </svg>
        <div className="dx-rider" style={{ left: `${(x / 390) * 100}%`, top: y + 12 }}><Picture c={c} image="icon" size={84} /></div>
        <p className="dx-sky-status">{s.text}</p>
        <div className="dx-hill" />
      </div>
      <div className="dx-sky-body">
        <div className="dx-center"><h3>{c.name}</h3><Where c={c} /></div>
        <Year c={c} />
        <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
        <Catch {...v} />
      </div>
    </div>
  );
}

/* 4 */
const ring = (r: number, from: number, to: number) => {
  const p = (t: number) => { const a = t * Math.PI * 2 - Math.PI / 2; return `${(170 + r * Math.cos(a)).toFixed(2)} ${(170 + r * Math.sin(a)).toFixed(2)}`; };
  return `M${p(from)}A${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${p(to)}`;
};
const spot = (r: number, t: number) => ({ x: 170 + r * Math.cos(t * Math.PI * 2 - Math.PI / 2), y: 170 + r * Math.sin(t * Math.PI * 2 - Math.PI / 2) });
function Dial(v: View) {
  const { c } = v;
  const s = status(c);
  const a = spot(94, NOW / 24), b = spot(126, NOW / 24);
  return (
    <div className="dx-sheet dx-dial">
      <Top />
      <div className="dx-center"><h3>{c.name}</h3><p className="dx-status" data-out={s.out || undefined}>{s.text}</p></div>
      <div className="dx-dial-face">
        <svg viewBox="0 0 340 340" role="img" aria-label={`Out ${hoursText(c, "north", false)}, ${monthsText(c)}`}>
          {MONTHS.map((m, i) => (
            <g key={m} className="dx-month" data-on={inMonth(c, "north", i + 1) || undefined} data-now={i + 1 === MONTH || undefined}>
              <path d={ring(148, i / 12 + 0.004, (i + 1) / 12 - 0.004)} />
              <text {...spot(148, (i + 0.5) / 12)} dy="4" textAnchor="middle">{m.slice(0, 3)}</text>
            </g>
          ))}
          {Array.from({ length: 24 }, (_, i) => <path key={i} className="dx-hour" data-on={inHour(c, "north", i) || undefined} d={ring(114, i / 24 + 0.003, (i + 1) / 24 - 0.003)} />)}
          {[0, 6, 12, 18].map((h) => <text key={h} className="dx-hour-text" {...spot(88, h / 24)} dy="4" textAnchor="middle">{clockText(h * HOUR, false)}</text>)}
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="dx-hand" />
        </svg>
        <Picture c={c} image="book" size={122} />
      </div>
      <div className="dx-center"><Where c={c} /></div>
      <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
      <Catch {...v} />
    </div>
  );
}

/* 5 */
function Card(v: View) {
  const { c } = v;
  const s = status(c);
  return (
    <div className="dx-sheet dx-card" data-kind={c.kind}>
      <div className="dx-card-pic"><Picture c={c} image="book" size={236} /></div>
      <h3>{c.name}</h3>
      <p className="dx-card-line">{s.text}</p>
      <dl className="dx-tiles">
        <div className="dx-wide"><dt>Find it</dt><dd><Where c={c} /></dd></div>
        <div><dt>Hours</dt><dd>{hoursText(c, "north", false)}</dd></div>
        <div><dt>Months</dt><dd>{monthsText(c)}</dd></div>
        <Prices c={c} />
        <Extras c={c} />
      </dl>
      <Catch {...v} />
    </div>
  );
}

/* 6 */
function Words(v: View) {
  const { c } = v;
  const s = status(c);
  const b = (x: ReactNode) => <strong>{x}</strong>;
  const hours = hoursText(c, "north", false);
  const low = (t: string) => t[0].toLowerCase() + t.slice(1);
  return (
    <div className="dx-sheet dx-words">
      <Top />
      <div className="dx-words-head"><h3>{c.name}</h3><Picture c={c} image="icon" size={64} /></div>
      <p>
        Look {c.where.startsWith("Flying") ? "for it " : ""}{b(<>{c.kind !== "sea" && <><Place where={c.where} size={21} /> </>}{low(c.where)}</>)}{" "}
        {hours === "All day" ? <>at {b("any hour")}</> : <>from {b(hours.replace(", ", " and "))}</>}, {monthsText(c) === "All year" ? b("all year") : b(monthsText(c))}
        {c.weather && <>, but {b(low(c.weather))}</>}.
      </p>
      {(c.shadow || c.speed) && <p>
        {c.shadow && <>Its shadow is {b(c.shadow.toLowerCase().replace("xx-", "extra extra ").replace("x-", "extra "))}</>}{c.shadow && c.speed && " and "}
        {c.speed && <>{c.shadow ? "it" : "It"} {c.speed === "Stationary" ? b("stays still") : <>swims at a {b(<><Speed speed={c.speed} /> {low(c.speed)}</>)} pace</>}</>}.
      </p>}
      <p>It sells for {b(<i>{bells(c.sell)} bells</i>)}{buyer(c) && <>, or {b(<i>{bells(c.sell * 1.5)}</i>)} if {buyer(c)} is visiting</>}.</p>
      <div className="dx-words-foot"><p className="dx-status" data-out={s.out || undefined}>{s.text}</p><Catch {...v} /></div>
    </div>
  );
}

const DIRECTIONS: [string, string, (v: View) => ReactNode][] = [
  ["Peek", "A small card that leaves the timeline in view. Tap to unfold the rest.", Peek],
  ["Countdown", "Leads with the time you have left, in your display font.", Countdown],
  ["Sky arc", "The critter rides the sun's path, with its hours lit up along it.", SkyArc],
  ["Dial", "Hours and months become two rings around the critter.", Dial],
  ["Big card", "A collector's card in each type's spray colours, with the critter breaking out of the top.", Card],
  ["Plain words", "No charts. A few sentences you could read out loud.", Words],
];

function Page() {
  const [c, setC] = useState(PICKS[0]);
  const [caught, setCaught] = useState<ReadonlySet<string>>(new Set());
  const toggle = () => setCaught((old) => { const next = new Set(old); if (!next.delete(c.id)) next.add(c.id); return next; });
  return (
    <main className="dx-page">
      <header>
        <h1>Critter sheet, six directions</h1>
        <div className="dx-picks" role="group" aria-label="Critter shown">
          {PICKS.map((p) => <button key={p.id} type="button" aria-pressed={p === c} onClick={() => setC(p)}><Picture c={p} image="icon" size={32} />{p.name}</button>)}
        </div>
      </header>
      <ol className="dx-grid">
        {DIRECTIONS.map(([name, note, Sheet], i) => (
          <li key={name} id={`d${i + 1}`}>
            <div className="dx-phone" data-clear={i === 0 || undefined}>
              <iframe src={`/?at=2026-07-10T10:20${APP[c.kind]}`} title="" scrolling="no" tabIndex={-1} aria-hidden="true" />
              <div className="dx-scrim" />
              <Sheet c={c} on={caught.has(c.id)} toggle={toggle} />
            </div>
            <h2>{i + 1}. {name}</h2>
            <p>{note}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Page /></StrictMode>);
