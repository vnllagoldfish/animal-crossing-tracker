/** Six design directions for the critter sheet, side by side over the real app. Not part of the deployed site. */
import "@fontsource-variable/funnel-sans";
import "../src/tokens.css";
import "../src/app.css";
import "./directions.css";
import { StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { hoursText, inHour, inMonth } from "../src/critters";
import { Place } from "../src/places";
import { clockText, HOUR, MONTHS } from "../src/time";
import { bells, Picture, Speed } from "../src/ui";
import { NOW, MONTH, PICKS, APP, runs, monthsText, span, status, buyer, type View, Check, Catch, Top, Where, Day, Year, Prices, Extras } from "./shared";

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
