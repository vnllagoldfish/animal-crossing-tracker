/** Twelve more directions for the critter sheet, each starting from a sheet found on Mobbin. Not part of the deployed site. */
import "@fontsource-variable/funnel-sans";
import "../src/tokens.css";
import "../src/app.css";
import "./directions.css";
import "./twelve.css";
import { StrictMode, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { CRITTERS, hoursText, inHour, inMonth, isOut, type Critter } from "../src/critters";
import { Place } from "../src/places";
import { skyAt } from "../src/sky";
import { clockText, HOUR, MONTHS } from "../src/time";
import { bells, Picture, sizeText, speedText } from "../src/ui";
import { APP, AT, buyer, Catch, Check, Day, Extras, MONTH, monthsText, NOW, PICKS, Prices, runs, status, Top, Where, Year, type View } from "./shared";

type Sheet = View & { caught: ReadonlySet<string>; flip: (id: string) => void };
const low = (t: string) => t[0].toLowerCase() + t.slice(1);
const at = (h: number) => clockText(Math.round(h * 60) * 60_000, false);
const Lines = ({ children }: { children: ReactNode }) => <dl className="dx-lines">{children}</dl>;
const Line = ({ name, gold, children }: { name: string; gold?: boolean; children: ReactNode }) => <div><dt>{name}</dt><dd data-gold={gold || undefined}>{children}</dd></div>;

/* 1. AllTrails: a park stamp, grey until you have been there */
function Stamp(v: Sheet) {
  const { c, on } = v;
  return (
    <div className="dx-sheet tw-stamp">
      <Top />
      <div className="tw-stamp-wrap" data-on={on || undefined}>
        <div className="tw-stamp-paper" data-kind={c.kind}>
          <div>
            <span className="tw-stamp-price">{bells(c.sell)}</span>
            <Picture c={c} image="book" size={150} />
            <h3>{c.name}</h3>
          </div>
        </div>
        <svg className="tw-postmark" viewBox="0 0 110 110" aria-hidden="true">
          <circle cx="55" cy="55" r="50" /><circle cx="55" cy="55" r="36" />
          <text x="55" y="53" textAnchor="middle">CAUGHT</text><text x="55" y="68" textAnchor="middle">JUL 10</text>
        </svg>
      </div>
      <Lines>
        <Line name="Find it"><Where c={c} size={16} /></Line>
        <Line name="Hours">{hoursText(c, "north", false)}</Line>
        <Line name="Months">{monthsText(c)}</Line>
        <Extras c={c} />
      </Lines>
      <Catch {...v} />
    </div>
  );
}

/* 2. stoic.: a badge standing in its own small landscape */
function Habitat(v: Sheet) {
  const { c } = v;
  const sky = skyAt(AT);
  const scene = c.kind === "sea" ? "floor" : c.kind === "fish" ? "water" : c.spot === "Flying" || c.spot === "Flowers" ? "air" : "land";
  return (
    <div className="dx-sheet tw-hab" data-scene={scene}>
      <Top />
      <div className="tw-hab-view" style={{ "--top": sky.top, "--low": sky.low } as CSSProperties}>
        <svg viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          {scene === "air" && <>
            <path className="s-far" d="M0 214C70 176 130 190 200 206s130-26 190-8v102H0z" />
            <path className="s-near" d="M0 246c90-26 170 6 240-4s110-16 150-6v64H0z" />
            {[[34, 236, 1], [78, 258, 0.8], [318, 226, 1.1], [360, 250, 0.85], [276, 256, 0.7]].map(([x, y, k], i) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
                <path className="s-stem" d="M0 0v38" />
                {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} className={i % 2 ? "s-petal" : "s-petal-b"} cy="-9" rx="7" ry="9" transform={`rotate(${r})`} />)}
                <circle className="s-eye" r="5" />
              </g>
            ))}
          </>}
          {scene === "water" && <>
            <path className="s-far" d="M0 78C60 40 110 52 170 74s150-30 220-8v60H0z" />
            <path className="s-water" d="M0 96c33-10 65-10 98 0s65 10 98 0 65-10 98 0 65 10 96 0v204H0z" />
            <path className="s-line" d="M36 138h54M300 128h40M58 262h34M316 246h48" />
          </>}
          {scene === "floor" && <>
            <rect className="s-deep" width="390" height="300" />
            <path className="s-ray" d="M70 0h50L60 300H-30zM210 0h34l40 300h-90zM310 0h26l90 300h-60z" />
            <path className="s-sand" d="M0 252c80-22 150-2 220-10s120-18 170-4v62H0z" />
            <path className="s-weed" d="M44 262c-16-30 14-44 0-78M62 264c12-24-10-36 4-60M340 254c-16-34 16-52 0-92M322 256c10-20-8-30 2-50" />
            <g className="s-bubble"><circle cx="96" cy="120" r="6" /><circle cx="110" cy="96" r="4" /><circle cx="296" cy="84" r="7" /><circle cx="282" cy="60" r="4" /></g>
          </>}
          {scene === "land" && <>
            <path className="s-far" d="M0 202C70 168 130 184 200 196s130-26 190-8v112H0z" />
            <path className="s-trunk" d="M52 90h24l8 160H42zM330 104h20l8 140h-38z" />
            <path className="s-leaf" d="M64 18l48 62H86l36 48H6l36-48H16zM340 44l40 52h-22l30 40h-96l30-40h-22z" />
            <path className="s-near" d="M0 240c90-22 170 4 240-4s110-14 150-4v68H0z" />
          </>}
        </svg>
        <Picture c={c} image="book" size={176} />
        <span className="tw-hab-where">{c.kind !== "sea" && <Place where={c.where} size={17} />}{c.where}</span>
      </div>
      <div className="tw-hab-body">
        <div className="dx-center"><h3>{c.name}</h3><p className="dx-status" data-out={status(c).out || undefined}>{status(c).text}</p></div>
        <Day c={c} />
        <Year c={c} />
        <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
        <Catch {...v} />
      </div>
    </div>
  );
}

/* 3. Google Maps: a place's opening hours */
function OpeningHours(v: Sheet) {
  const { c } = v;
  const s = status(c);
  const hours = hoursText(c, "north", false);
  return (
    <div className="dx-sheet tw-open">
      <Top />
      <div className="tw-open-head">
        <div><h3>{c.name}</h3><p><b data-out={s.out || undefined}>{s.out ? "Open" : "Closed"}</b> {s.out ? (s.big === "All day" ? "at all hours" : `until ${hours.split(" to ").at(-1)}`) : `until ${s.big}`}</p></div>
        <Picture c={c} image="icon" size={72} />
      </div>
      <div className="tw-open-do">
        <button type="button" aria-pressed={v.on} onClick={v.toggle}><Check size={20} />{v.on ? "Caught" : "Mark caught"}</button>
        <span><Where c={c} size={18} /></span>
      </div>
      <ul className="tw-open-list" aria-label="Hours by month">
        {Array.from({ length: 6 }, (_, i) => {
          const m = (MONTH - 1 + i) % 12;
          const open = inMonth(c, "north", m + 1);
          return <li key={m} data-now={!i || undefined} data-off={!open || undefined}><span>{MONTHS[m]}</span><span>{open ? hours : "Closed"}</span></li>;
        })}
      </ul>
      <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
    </div>
  );
}

/* 4. Apple Weather: drag along the sun's curve */
const curve = (h: number) => 128 + 70 * Math.cos((h / 24) * Math.PI * 2);
const wave = (a: number, b: number) => Array.from({ length: 49 }, (_, i) => a + ((b - a) * i) / 48).map((h, i) => `${i ? "L" : "M"}${((h / 24) * 390).toFixed(1)} ${curve(h).toFixed(1)}`).join("");
function Scrub(v: Sheet) {
  const { c } = v;
  const [t, setT] = useState(NOW);
  const sky = skyAt(AT - NOW * HOUR + t * HOUR);
  const out = inMonth(c, "north", MONTH) && inHour(c, "north", Math.floor(t) % 24);
  return (
    <div className="dx-sheet tw-scrub">
      <Top />
      <div className="tw-scrub-sky" data-bright={sky.bright || undefined} style={{ background: `linear-gradient(${sky.top}, ${sky.low})` }}>
        <p><strong>{at(t % 24)}</strong><span>{out ? "It's out" : inMonth(c, "north", MONTH) ? "Not out at this hour" : `Not out in ${MONTHS[MONTH - 1]}`}</span></p>
        <div className="tw-scrub-chart">
          <svg viewBox="0 0 390 250" aria-hidden="true">
            {runs(c).map(([a, b]) => <rect key={a} x={(a / 24) * 390} width={((b - a) / 24) * 390} y="36" height="214" className="tw-band" />)}
            <path d={wave(0, 24)} className="tw-curve" />
            {runs(c).map(([a, b]) => <path key={a} d={wave(a, b)} className="tw-curve-on" />)}
          </svg>
          <div className="tw-scrub-pic" data-out={out || undefined} style={{ left: `clamp(50px, ${(t / 24) * 100}%, 100% - 50px)`, top: curve(t) }}><Picture c={c} image="icon" size={76} /></div>
          <input type="range" min={0} max={23 + 11 / 12} step={1 / 12} value={t} onChange={(e) => setT(+e.target.value)} aria-label="Time of day" aria-valuetext={`${at(t)}, ${out ? "out" : "not out"}`} />
        </div>
        <div className="tw-scrub-scale" aria-hidden="true"><span>6 am</span><span>12 pm</span><span>6 pm</span></div>
      </div>
      <div className="tw-pad">
        <div className="dx-center"><h3>{c.name}</h3><Where c={c} /></div>
        <Year c={c} />
        <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
        <Catch {...v} />
      </div>
    </div>
  );
}

/* 5. Vrbo: the best months to go, as columns */
function YearMap(v: Sheet) {
  const { c } = v;
  const X = 40, W = 26, H = 9;
  return (
    <div className="dx-sheet tw-map">
      <Top />
      <div className="dx-count-head"><Picture c={c} image="icon" size={60} /><div><h3>{c.name}</h3><Where c={c} size={15} /></div></div>
      <svg viewBox="0 0 354 246" role="img" aria-label={`Out ${hoursText(c, "north", false)}, ${monthsText(c)}`}>
        {MONTHS.map((m, i) => <g key={m}>
          <text x={X + i * W + W / 2} y="12" textAnchor="middle" data-now={i + 1 === MONTH || undefined}>{m[0]}</text>
          <rect className="tw-map-col" x={X + i * W + 1.5} y="22" width={W - 3} height={H * 24} rx="7" />
          {inMonth(c, "north", i + 1) && runs(c).map(([a, b]) => <rect key={a} className="tw-map-on" x={X + i * W + 1.5} y={22 + a * H} width={W - 3} height={(b - a) * H} rx="7" />)}
        </g>)}
        {[0, 6, 12, 18].map((h) => <text key={h} x="0" y={22 + h * H + (h ? 4 : 9)}>{at(h)}</text>)}
        <line className="tw-map-now" x1={X} x2={X + 12 * W} y1={22 + NOW * H} y2={22 + NOW * H} />
        <circle className="tw-map-dot" cx={X + (MONTH - 0.5) * W} cy={22 + NOW * H} r="8" />
      </svg>
      <p className="tw-map-say"><b>You're here:</b> {MONTHS[MONTH - 1]}, 10:20 am. {status(c).text}.</p>
      <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
      <Catch {...v} />
    </div>
  );
}

/* 6. Joi: a month of dots */
function DaysLeft(v: Sheet) {
  const { c } = v;
  const here = inMonth(c, "north", MONTH);
  // Whole months from now until it leaves, or comes back
  let n = 0;
  while (n < 12 && inMonth(c, "north", ((MONTH - 1 + n) % 12) + 1) === here) n++;
  const days = Math.round((Date.UTC(2026, MONTH - 1 + n, 1) - Date.UTC(2026, 6, 10)) / 86_400_000);
  const turn = MONTHS[(MONTH - 1 + n + (here ? 11 : 0)) % 12];
  return (
    <div className="dx-sheet tw-days">
      <Top />
      <div className="tw-days-head">
        <h3>{c.name}</h3>
        <p>{n === 12 ? <><strong>All year</strong><span>It never leaves</span></> : <><strong>{days} days</strong><span>{here ? `until it leaves, at the end of ${turn}` : `until it comes back, in ${turn}`}</span></>}</p>
      </div>
      <div className="tw-dots" role="img" aria-label={`July, today is the 10th. ${here ? "Out all month" : "Not out this month"}`}>
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <b key={i}>{d}</b>)}
        {Array.from({ length: 31 }, (_, i) => (
          <i key={i} style={i ? undefined : { gridColumnStart: 4 }} data-past={i < 9 || undefined} data-on={(here && i > 9) || undefined} data-today={i === 9 || undefined}>
            {i === 9 && <Picture c={c} image="icon" size={50} />}
          </i>
        ))}
      </div>
      <Lines>
        <Line name="Hours">{hoursText(c, "north", false)}</Line>
        <Line name="Find it"><Where c={c} size={16} /></Line>
        <Line name="Sells for" gold>{bells(c.sell)}{buyer(c) && <em>{bells(c.sell * 1.5)} to {buyer(c)}</em>}</Line>
        <Extras c={c} />
      </Lines>
      <Catch {...v} />
    </div>
  );
}

/* 7. Canva: a short sheet with pages you swipe */
function Pages(v: Sheet) {
  const { c } = v;
  const [page, setPage] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const go = (i: number) => strip.current!.scrollTo({ left: i * strip.current!.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className="dx-sheet tw-pages">
      <Top />
      <div className="tw-strip" ref={strip} tabIndex={0} role="group" aria-label={`${c.name}, three pages`} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <section><Picture c={c} image="book" size={168} /><h3>{c.name}</h3><p className="dx-status" data-out={status(c).out || undefined}>{status(c).text}</p><Where c={c} /></section>
        <section><h3>When it's out</h3><p>{hoursText(c, "north", false)}, {monthsText(c)}</p><div className="tw-wide"><Day c={c} /><Year c={c} /></div></section>
        <section><h3>What it's worth</h3><strong className="tw-worth">{bells(c.sell)}</strong><p>bells at Nook's Cranny{buyer(c) && <>, or <b>{bells(c.sell * 1.5)}</b> from {buyer(c)}</>}</p><dl className="dx-facts"><Extras c={c} /></dl></section>
      </div>
      <div className="tw-tabs">{["About", "When", "Worth"].map((n, i) => <button key={n} type="button" aria-pressed={i === page} onClick={() => go(i)}>{n}</button>)}</div>
      <Catch {...v} />
    </div>
  );
}

/* 8. (Not Boring) Weather: one huge character, very little else */
function CloseUp(v: Sheet) {
  const { c } = v;
  return (
    <div className="dx-sheet tw-close" data-kind={c.kind}>
      <Top />
      <h3>{c.name}</h3>
      <div className="tw-close-pic"><Picture c={c} image="book" size={400} /></div>
      <div className="tw-close-foot">
        <p><b>{status(c).text}</b>{c.where}<br />{monthsText(c)}</p>
        <p><b>{bells(c.sell)}</b>bells{c.shadow && <><br />{sizeText(c.shadow)}</>}{c.speed && <><br />{speedText(c.speed)}</>}</p>
      </div>
      <Catch {...v} />
    </div>
  );
}

/* 9. (Not Boring) Weather's printed rows: a till receipt */
function Receipt(v: Sheet) {
  const { c } = v;
  const [n, setN] = useState(1);
  const who = buyer(c);
  return (
    <div className="dx-sheet tw-till">
      <div className="tw-paper">
        <div className="tw-till-head"><Picture c={c} image="icon" size={72} /><h3>{c.name}</h3><p>{hoursText(c, "north", false)} · {monthsText(c)}</p><p>{[c.where, c.weather, c.shadow && sizeText(c.shadow), c.speed && speedText(c.speed)].filter(Boolean).join(" · ")}</p></div>
        <div className="tw-step">
          <span>How many?</span>
          <div><button type="button" aria-label="One fewer" disabled={n === 1} onClick={() => setN(n - 1)}>−</button><output aria-live="polite">{n}</output><button type="button" aria-label="One more" disabled={n === 40} onClick={() => setN(n + 1)}>+</button></div>
        </div>
        <dl>
          <div><dt>{n} × {bells(c.sell)}</dt><dd>{bells(c.sell * n)}</dd></div>
          {who && <div><dt>{who} pays half as much again</dt><dd>+{bells(c.sell * n * 0.5)}</dd></div>}
        </dl>
        <div className="tw-total"><span>{who ? `Total from ${who}` : "Total"}</span><strong>{bells(c.sell * n * (who ? 1.5 : 1))}</strong></div>
        <Catch {...v} />
      </div>
    </div>
  );
}

/* 10. Instagram: a sheet that offers you the questions */
function Ask(v: Sheet) {
  const { c } = v;
  const s = status(c);
  const qa: [string, string][] = [
    ["Where are you?", `${c.where}.${c.weather === "Not in rain" ? " I stay in when it rains." : c.weather ? ` ${c.weather}, please.` : ""}`],
    ["What time?", hoursText(c, "north", false) === "All day" ? "Any time you like. I don't sleep." : `${hoursText(c, "north", false)}, every day.`],
    ["Which months?", monthsText(c) === "All year" ? "I live here all year." : `${monthsText(c)}. Then I'm off.`],
    ["What are you worth?", `${bells(c.sell)} bells.${buyer(c) ? ` ${buyer(c)} would give you ${bells(c.sell * 1.5)}.` : ""}`],
    ...(c.shadow ? [["How big are you?", `${sizeText(c.shadow)}, going by my shadow.${c.speed ? ` Speed: ${low(speedText(c.speed))}.` : ""}`] as [string, string]] : []),
  ];
  const [asked, setAsked] = useState<number[]>([0]);
  const box = useRef<HTMLDivElement>(null);
  const ask = (i: number) => { setAsked([...asked, i]); requestAnimationFrame(() => box.current?.scrollTo({ top: 9999, behavior: "smooth" })); };
  return (
    <div className="dx-sheet tw-ask" data-kind={c.kind}>
      <Top />
      <div className="tw-ask-head"><Picture c={c} image="icon" size={84} /><h3>{c.name}</h3></div>
      <div className="tw-chat" ref={box} aria-live="polite" tabIndex={0} role="log" aria-label={`Chat with ${c.name}`}>
        <p>{s.out ? `I'm ${low(s.text)}.` : `I'm not around. ${s.text}.`}</p>
        {asked.map((i) => qa[i] && <div key={i}><p data-me>{qa[i][0]}</p><p>{qa[i][1]}</p></div>)}
      </div>
      <div className="tw-chips">{qa.map(([q], i) => !asked.includes(i) && <button key={q} type="button" onClick={() => ask(i)}>{q}</button>)}</div>
      <Catch {...v} />
    </div>
  );
}

/* 11. Greg: swipe from one plant to the next */
function Neighbours(v: Sheet) {
  const all = CRITTERS.filter((o) => o.kind === v.c.kind && (o === v.c || isOut(o, "north", AT)));
  const first = Math.max(0, all.indexOf(v.c) - 4);
  const list = all.slice(first, first + 9);
  const [i, setI] = useState(list.indexOf(v.c));
  const c = list[i];
  const strip = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => { strip.current!.scrollLeft = list.indexOf(v.c) * 180; }, []);
  const go = (k: number) => strip.current!.scrollTo({ left: k * 180, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className="dx-sheet tw-next">
      <Top />
      <ul ref={strip} onScroll={(e) => setI(Math.max(0, Math.min(list.length - 1, Math.round(e.currentTarget.scrollLeft / 180))))} aria-label="Also out now">
        {list.map((o, k) => <li key={o.id} data-on={k === i || undefined}><button type="button" aria-label={o.name} aria-current={k === i || undefined} onClick={() => go(k)}><Picture c={o} image="book" size={140} /></button></li>)}
      </ul>
      <div className="dx-center"><h3>{c.name}</h3><p className="dx-status" data-out={status(c).out || undefined}>{status(c).text}</p><Where c={c} /></div>
      <Year c={c} />
      <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
      <Catch c={c} on={v.caught.has(c.id)} toggle={() => v.flip(c.id)} />
    </div>
  );
}

/* 12. Tide Guide: sun and moon side by side */
function DayNight(v: Sheet) {
  const { c } = v;
  const half = (from: number) => {
    const on = Array.from({ length: 12 }, (_, i) => inHour(c, "north", (from + i) % 24));
    const parts: string[] = [];
    on.forEach((x, i) => { if (x && !on[i - 1]) { let e = i; while (on[e]) e++; parts.push(e - i === 12 ? (from === 6 ? "All day" : "All night") : `${at((from + i) % 24)} to ${at((from + e) % 24)}`); } });
    return { on, parts };
  };
  return (
    <div className="dx-sheet tw-dn">
      <Top />
      <div className="tw-dn-two">
        {([["Day", 6, 13], ["Night", 18, 23]] as const).map(([name, from, look]) => {
          const { on, parts } = half(from);
          const sky = skyAt(AT - NOW * HOUR + look * HOUR);
          const here = (NOW >= 6 && NOW < 18) === (from === 6);
          return (
            <section key={name} data-half={name} style={{ background: `linear-gradient(${sky.top}, ${sky.low})` }}>
              <i className="tw-orb" aria-hidden="true" />
              <h4>{name}</h4>
              <p>{parts.length ? parts.map((p) => <span key={p}>{p}</span>) : <span>Not out</span>}</p>
              <div className="tw-dn-pic" data-here={(here && status(c).out) || undefined} data-off={!parts.length || undefined}><Picture c={c} image="icon" size={104} /></div>
              <div className="tw-cells" aria-hidden="true">{on.map((x, i) => <b key={i} data-on={x || undefined} data-now={Math.floor(NOW) === (from + i) % 24 || undefined} />)}</div>
            </section>
          );
        })}
      </div>
      <div className="tw-pad">
        <div className="dx-center"><h3>{c.name}</h3><Where c={c} /></div>
        <Year c={c} />
        <dl className="dx-facts"><Prices c={c} /><Extras c={c} /></dl>
        <Catch {...v} />
      </div>
    </div>
  );
}

const M = (id: string) => `https://mobbin.com/screens/${id}`;
const DIRECTIONS: [string, string, string, string, (v: Sheet) => ReactNode][] = [
  ["Stamp", "Grey until you catch it. Then it fills with colour and gets a dated postmark.", "AllTrails", M("48a12c03-1ba0-4f63-9514-78ba249c1c12"), Stamp],
  ["Habitat", "The critter in the place you'd find it: meadow, woods, river or sea floor.", "stoic.", M("3c6bbef6-6bdb-4f27-b1e4-dfb8f7b0cdb6"), Habitat],
  ["Opening hours", "Reads like a shop on a map: open or closed, then its hours month by month.", "Google Maps", M("1831d8be-0de5-4ed5-b9b5-c6d6d94a0e6a"), OpeningHours],
  ["Drag the day", "Drag the critter through the day. The sky changes, and it goes dark when it isn't out.", "Apple Weather", M("cbf32d6a-ee88-46cf-832b-eb05e839368f"), Scrub],
  ["Year map", "Months across, hours down. The pink dot is where you are now.", "Vrbo", M("73fac009-bcbe-48c5-9389-5dd03d4ad57c"), YearMap],
  ["Days left", "Counts the days until it leaves the island, over a calendar of dots.", "Joi", M("2520068f-7082-43ab-8365-afa4e19541f3"), DaysLeft],
  ["Swipe pages", "The shortest sheet. Three small pages: about, when and worth.", "Canva", M("c58a21a2-0540-40b4-8e4d-e7ad99dd13af"), Pages],
  ["Close-up", "One huge critter in its spray colours, with only the key facts.", "(Not Boring) Weather", M("69c1f76a-cd1b-44f7-a57a-dc917f948445"), CloseUp],
  ["Receipt", "All about bells. Set how many you caught and see the total.", "(Not Boring) Weather", M("69c1f76a-cd1b-44f7-a57a-dc917f948445"), Receipt],
  ["Ask it", "Tap a question and the critter answers.", "Instagram", M("b2c934be-3c3a-4c2a-9def-5540bed1db4e"), Ask],
  ["Neighbours", "Swipe sideways to the next critter that's out, without closing the sheet.", "Greg", M("caee6c2a-1f6f-48d0-bc7e-ebb9d10c2576"), Neighbours],
  ["Day and night", "Two skies side by side, with the critter lit up in the half you're in.", "Tide Guide", M("85a4dcfd-ade7-4bde-a8a5-eec04fa8588e"), DayNight],
];

function Page() {
  const [c, setC] = useState(PICKS[0]);
  const [caught, setCaught] = useState<ReadonlySet<string>>(new Set());
  const flip = (id: string) => setCaught((old) => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next; });
  return (
    <main className="dx-page tw-page">
      <header>
        <h1>Critter sheet, twelve more directions</h1>
        <div className="dx-picks" role="group" aria-label="Critter shown">
          {PICKS.map((p) => <button key={p.id} type="button" aria-pressed={p === c} onClick={() => setC(p)}><Picture c={p} image="icon" size={32} />{p.name}</button>)}
        </div>
      </header>
      <ol className="dx-grid">
        {DIRECTIONS.map(([name, note, app, url, Sheet], i) => (
          <li key={name} id={`d${i + 1}`}>
            <div className="dx-phone">
              <iframe src={`/?at=2026-07-10T10:20${APP[c.kind]}`} title="" scrolling="no" tabIndex={-1} aria-hidden="true" loading="lazy" />
              <div className="dx-scrim" />
              <Sheet key={c.id} c={c} on={caught.has(c.id)} toggle={() => flip(c.id)} caught={caught} flip={flip} />
            </div>
            <h2>{i + 1}. {name}</h2>
            <p>{note}</p>
            <a href={url} target="_blank" rel="noreferrer">Started from {app}</a>
          </li>
        ))}
      </ol>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Page /></StrictMode>);
