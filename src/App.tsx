import { type MouseEvent, type RefObject, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  arrivesIn, BY_ID, type Critter, CRITTERS, type Hemisphere, hoursText, inHour, inMonth, isOut, type Kind, KINDS, leavesAfter, stretchAt, whenText,
} from "./critters";
import { Panel } from "./Panel";
import { RANGE_BEFORE, Sheet, type SheetHandle } from "./Sheet";
import { type Settings, useCaught, useMedia, useNow, useSettings } from "./store";
import { clock, clockText, DAY, dayStart, fromInput, HOUR, hourOf, MONTHS, monthOf, shortDate, toInput } from "./time";
import { Place } from "./places";
import { SkyClock } from "./sky";
import { bells, Choice, Icon, Picture, Speed, speedText, Tick } from "./ui";

type Sort = "left" | "sell" | "name";
interface Filter { groups: string[]; todo: boolean }
const NO_FILTER: Filter = { groups: [], todo: false };
const stripStart = (t: number) => dayStart(t) - RANGE_BEFORE * HOUR;
/** The tab and any chosen time live in the address, so a link can say "fish, tonight at 9". */
function fromUrl() {
  const q = new URLSearchParams(location.search);
  const tab = q.get("tab");
  const at = fromInput(q.get("at") ?? "");
  return { kind: (KINDS.some((k) => k.kind === tab) ? tab : "insect") as Kind, picked: Number.isFinite(at) ? at : null };
}

type Open = "filter" | "search" | "settings" | "time" | null;

export function App() {
  const [settings, patch] = useSettings();
  const [caught, toggleCaught] = useCaught();
  const now = useNow(settings.zone);
  const [first] = useState(fromUrl);
  const [kind, setKind] = useState<Kind>(first.kind);
  const [picked, setPicked] = useState<number | null>(first.picked);
  const [filters, setFilters] = useState<Record<Kind, Filter>>({ insect: NO_FILTER, fish: NO_FILTER, sea: NO_FILTER });
  const [sort, setSort] = useState<Sort>("left");
  const [open, setOpen] = useState<Open>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const wide = useMedia("(min-width: 900px)");
  const sheet = useRef<SheetHandle>(null);
  const sky = useRef<SkyClock>(null);

  const at = picked ?? now;
  const live = picked === null;
  const h = settings.hemisphere;
  const month = monthOf(at);

  const [from, setFrom] = useState(() => stripStart(at));
  const scrubbing = useRef(false);
  useEffect(() => { if (!scrubbing.current) setFrom(stripStart(at)); }, [at]);

  useEffect(() => {
    const q = new URLSearchParams();
    if (kind !== "insect") q.set("tab", kind);
    if (picked !== null) q.set("at", toInput(picked));
    const id = setTimeout(() => history.replaceState(null, "", q.size ? `?${q}` : location.pathname), 250);
    return () => clearTimeout(id);
  }, [kind, picked]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).matches?.("input:not([type=checkbox]):not([type=radio]), select, textarea");
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        setDetail(null);
        setOpen("search");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const filter = filters[kind];
  const setFilter = (f: Filter) => setFilters((all) => ({ ...all, [kind]: f }));

  // The list only changes on the hour, so key it on that and scrubbing stays cheap.
  const hour = Math.floor(at / HOUR) * HOUR;
  const out = useMemo(() => CRITTERS.filter((c) => c.kind === kind && isOut(c, h, hour)), [kind, h, hour]);
  // Everything the timeline may show as it scrolls. It puts a critter on the board when its chip is in view.
  const rows = useMemo(() => {
    const list = CRITTERS.filter((c) => c.kind === kind && (!filter.todo || !caught.has(c.id)) && matches(c, filter.groups));
    // Out now first, soonest to leave on top; then the rest, soonest to arrive on top.
    const turn = new Map(list.map((c) => {
      const now = stretchAt(c, h, hour);
      if (now) return [c.id, now.end];
      let next = hour;
      while (next < hour + DAY && !isOut(c, h, next)) next += HOUR;
      return [c.id, next + 2 * DAY];
    }));
    const by: Record<Sort, (a: Critter, b: Critter) => number> = {
      left: (a, b) => turn.get(a.id)! - turn.get(b.id)!,
      sell: (a, b) => b.sell - a.sell,
      name: () => 0,
    };
    return list.sort((a, b) => by[sort](a, b) || a.name.localeCompare(b.name));
  }, [filter, filter.todo ? caught : null, kind, h, hour, sort]);
  const outNow = useMemo(() => rows.filter((c) => isOut(c, h, hour)).length, [rows, h, hour]);

  const has = useRef(caught);
  has.current = caught;
  const toggle = useCallback((id: string) => { sheet.current?.tick(id, !has.current.has(id)); toggleCaught(id); }, [toggleCaught]);
  const openDetail = useCallback((id: string) => { setOpen(null); setDetail(id); }, []);

  // The rows arrive from the pill that was tapped. Keyboard presses (detail 0) switch at once, with no show.
  const pickKind = (k: Kind) => (e: MouseEvent<HTMLElement>) => {
    const pill = e.currentTarget;
    flushSync(() => setKind(k));
    if (e.detail) sheet.current?.enter(pill);
  };
  useEffect(() => {
    const pill = document.querySelector<HTMLElement>(".tab[aria-pressed=true]");
    if (pill) sheet.current?.enter(pill);
  }, []);
  const goLive = () => { setPicked(null); setOpen(null); requestAnimationFrame(() => sheet.current?.toTime(true)); };
  const noun = KINDS.find((k) => k.kind === kind)!.noun;
  const activeFilters = filter.groups.length + (filter.todo ? 1 : 0);
  const [digits, half] = clock(at, settings.h24);

  return (
    <>
    <div className="sky-edge" aria-hidden="true" />
    <div className="world">
      <Sky ref={sky} />
      <div className="app">
      <header className="top">
        <div className="clock">
          <button type="button" className="clock-button" onClick={() => setOpen("time")} aria-label={`Island time ${digits} ${half}, ${shortDate(at)}. Change the time shown`}>
            <span className="clock-time">{digits}{half && <i>{half}</i>}</span>
            <span className="clock-date">{shortDate(at)}</span>
          </button>
          {!live && <button type="button" className="pill" onClick={goLive}>Back to now</button>}
        </div>
        <div className="title">
          <h1>Active Now</h1>
          <div className="tools">
            <button type="button" className="tool" onClick={() => setOpen("filter")} aria-label={activeFilters ? `Filter, ${activeFilters} on` : "Filter"}>
              <Icon name="filter" />{activeFilters > 0 && <span className="badge">{activeFilters}</span>}
            </button>
            <button type="button" className="tool" onClick={() => setOpen("search")} aria-label="Search critters"><Icon name="search" /></button>
            <button type="button" className="tool" onClick={() => setOpen("settings")} aria-label="Settings"><Icon name="settings" /></button>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="tabs" role="group" aria-label="Critter type">
          {KINDS.map((k) => (
            <button key={k.kind} type="button" className="tab" data-kind={k.kind} aria-pressed={k.kind === kind} onClick={pickKind(k.kind)}>
              <Icon name={k.kind} {...{ insect: { w: 20, h: 20 }, fish: { w: 18, h: 16 }, sea: { w: 13, h: 16 } }[k.kind]} />
              <span>{k.label}</span>
              {k.kind === kind && <span className="fillet" aria-hidden="true" />}
            </button>
          ))}
          <button type="button" className="to-now" onClick={goLive} aria-label="Go to now" title="Go to now"><Icon name="now" w={18} h={18} /></button>
        </div>
        <Sheet
          ref={sheet} rows={rows} at={at} live={live} from={from} settings={settings}
          caught={caught} toggle={toggle} open={openDetail}
          label={`${KINDS.find((k) => k.kind === kind)!.label} out at ${clockText(at, settings.h24)}`}
          onTravel={(t) => sky.current?.to(t)}
          onScrub={(t) => { scrubbing.current = true; setPicked(t); }}
          onScrubEnd={(t) => { scrubbing.current = false; setFrom(stripStart(t)); }}
          empty={
            <>
              <p>{activeFilters ? `No ${noun} match your filters at these hours.` : `No ${noun} are out at these hours.`}</p>
              {activeFilters > 0 && <button type="button" className="pill" onClick={() => setFilter(NO_FILTER)}>Clear filters</button>}
            </>
          }
          footer={<LastChance kind={kind} month={month} h={h} image={settings.image} caught={caught} open={openDetail} noun={noun} />}
        />
      </main>

      <Panel open={open === "filter"} onClose={() => setOpen(null)} title={`Filter ${noun}`} wide={wide}>
        <Filters kind={kind} filter={filter} set={setFilter} out={out} caught={caught} />
        <Choice label="Sort by" value={sort} onChange={setSort} options={[["left", "Time left"], ["sell", "Price"], ["name", "Name"]]} />
        <div className="panel-foot">
          <button type="button" className="text-button" disabled={!activeFilters} onClick={() => setFilter(NO_FILTER)}>Clear all</button>
          <button type="button" className="solid" onClick={() => setOpen(null)}>Show {outNow}</button>
        </div>
      </Panel>
      <Panel open={open === "search"} onClose={() => setOpen(null)} title="Look up a critter" wide={wide} search>
        <Search at={at} settings={settings} caught={caught} open={openDetail} />
      </Panel>
      <Panel open={open === "settings"} onClose={() => setOpen(null)} title="Settings" wide={wide}>
        <SettingsForm settings={settings} patch={patch} />
      </Panel>
      <Panel open={open === "time"} onClose={() => setOpen(null)} title="Pick a time" wide={wide}>
        <p className="hint">See what is out at any date and time. You can also drag the pink marker along the hours.</p>
        <label className="field">
          <span className="field-label">Island date and time</span>
          <input type="datetime-local" className="input" value={toInput(at)}
            onChange={(e) => { const t = fromInput(e.target.value); if (Number.isFinite(t)) { setPicked(t); requestAnimationFrame(() => sheet.current?.toTime(false)); } }} />
        </label>
        <div className="panel-foot">
          <button type="button" className="text-button" disabled={live} onClick={goLive}>Back to now</button>
          <button type="button" className="solid" onClick={() => setOpen(null)}>Done</button>
        </div>
      </Panel>
      <Detail id={detail} close={() => setDetail(null)} at={at} settings={settings} wide={wide} caught={caught} toggle={toggle} />
      </div>
    </div>
    </>
  );
}

const matches = (c: Critter, groups: string[]) => {
  if (!groups.length) return true;
  // Within a heading any match will do. Across headings every heading must match.
  const heads = new Map<string, string[]>();
  for (const g of groups) { const [k, v] = g.split(":"); heads.set(k, [...(heads.get(k) ?? []), v]); }
  return [...heads].every(([k, vs]) => vs.includes(String(c[k as "family" | "spot" | "shadow" | "speed"])));
};

/** Where the stars sit, in % across and px down, and how big they are */
const STARS = [[6, 12, 2], [14, 48, 1.5], [22, 22, 1.5], [31, 60, 2], [37, 14, 2], [44, 44, 1.5], [51, 20, 2.5], [57, 58, 1.5], [63, 10, 1.5], [68, 38, 2], [75, 64, 1.5], [80, 18, 2], [86, 46, 1.5], [92, 26, 2.5], [97, 58, 1.5]];

function Sky({ ref }: { ref: RefObject<SkyClock | null> }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const clock = ref.current = new SkyClock(el.current!);
    return () => { clock.destroy(); };
  }, []);
  return (
  <div ref={el} className="sky" aria-hidden="true">
    <div className="sky-colour" />
    <div className="stars">{STARS.map(([x, y, r]) => <i key={x} style={{ left: `${x}%`, top: y, width: r, height: r }} />)}</div>
    <div className="moon" hidden><i /></div>
    <div className="sun" hidden><i /></div>
    <div className="clouds clouds-left" data-cloud="1">{["a", "b", "c", "d", "e", "f", "g"].map((x) => <i key={x} className={`cl-${x}`} />)}</div>
    <div className="clouds clouds-right" data-cloud="0.7">{["a", "b", "c", "d", "e"].map((x) => <i key={x} className={`cr-${x}`} />)}</div>
    <div className="wisp" data-cloud="1.6"><i /><i /><i /></div>
    <div className="wisp wisp-far" data-cloud="1.2"><i /><i /><i /></div>
    <div className="hill" />
  </div>
  );
}

function LastChance({ kind, month, h, image, caught, open, noun }: {
  kind: Kind; month: number; h: Hemisphere; image: Settings["image"]; caught: ReadonlySet<string>; open: (id: string) => void; noun: string;
}) {
  const leaving = useMemo(() => CRITTERS.filter((c) => c.kind === kind && leavesAfter(c, h, month)), [kind, h, month]);
  const next = (month % 12) + 1;
  const arriving = useMemo(() => CRITTERS.filter((c) => c.kind === kind && arrivesIn(c, h, next)), [kind, h, next]);
  // A month when nothing leaves still has something useful to say.
  const list = leaving.length ? leaving : arriving;
  return (
    <section className="last" aria-label={leaving.length ? "Last chance" : "Coming up"}>
      <div className="last-text">
        <h2>{leaving.length ? "Last chance" : "Nothing leaving"}</h2>
        <p>{leaving.length ? `Gone after ${MONTHS[month - 1]}` : arriving.length ? `New in ${MONTHS[next - 1]}` : `No ${noun} change soon`}</p>
      </div>
      <ul className="last-list" key={`${kind}${month}`}>
        {list.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => open(c.id)} aria-label={`${c.name}, ${caught.has(c.id) ? "caught" : "not caught"}`} title={c.name}>
              <Picture c={c} image={image} size={47} />
              {caught.has(c.id) ? <img src="/ui/tick.svg" alt="" className="mark" /> : <img src="/ui/cross.svg" alt="" className="mark" />}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const HEADINGS: Record<Kind, ["family" | "spot" | "shadow" | "speed", string][]> = {
  insect: [["family", "Type"], ["spot", "Where it spawns"]],
  fish: [["spot", "Where it swims"], ["shadow", "Shadow size"]],
  sea: [["shadow", "Shadow size"], ["speed", "How fast it moves"]],
};
const ORDER = ["X-Small", "Small", "Medium", "Large", "X-Large", "X-Large w/Fin", "XX-Large", "Long", "Stationary", "Very slow", "Slow", "Fast", "Very fast"];

function Filters({ kind, filter, set, out, caught }: {
  kind: Kind; filter: Filter; set: (f: Filter) => void; out: Critter[]; caught: ReadonlySet<string>;
}) {
  const flip = (g: string) => set({ ...filter, groups: filter.groups.includes(g) ? filter.groups.filter((x) => x !== g) : [...filter.groups, g] });
  return (
    <>
      <label className="switch-row">
        <span>Only what I still need</span>
        <span className="count">{out.filter((c) => !caught.has(c.id)).length}</span>
        <input type="checkbox" className="switch" checked={filter.todo} onChange={() => set({ ...filter, todo: !filter.todo })} />
      </label>
      {HEADINGS[kind].map(([key, title]) => {
        const values = [...new Set(CRITTERS.filter((c) => c.kind === kind).map((c) => c[key]!))]
          .sort((a, b) => (ORDER.includes(a) ? ORDER.indexOf(a) - ORDER.indexOf(b) : a.localeCompare(b)));
        return (
          <fieldset key={key} className="field">
            <legend>{title}</legend>
            <div className="chips">
              {values.map((v) => (
                <label key={v} className="chip">
                  <input type="checkbox" checked={filter.groups.includes(`${key}:${v}`)} onChange={() => flip(`${key}:${v}`)} />
                  <span>{v.replace("w/Fin", "with fin")} <small>{out.filter((c) => c[key] === v).length}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </>
  );
}

function Search({ at, settings, caught, open }: { at: number; settings: Settings; caught: ReadonlySet<string>; open: (id: string) => void }) {
  const [text, setText] = useState("");
  const q = useDeferredValue(text.trim().toLowerCase());
  const list = useRef<HTMLUListElement>(null);
  const found = useMemo(() => {
    if (!q) return [];
    return CRITTERS.filter((c) => `${c.name} ${c.family ?? ""} ${c.spot} ${c.where} ${c.speed ? speedText(c.speed) : ""}`.toLowerCase().includes(q))
      .sort((a, b) => rank(a, q) - rank(b, q) || a.name.localeCompare(b.name)).slice(0, 40);
  }, [q]);
  const move = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = [...(list.current?.querySelectorAll("button") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1);
    e.preventDefault();
    if (i < 0) (e.currentTarget.querySelector("input") as HTMLElement).focus();
    else all[Math.min(i, all.length - 1)]?.focus();
  };
  return (
    <div className="search" onKeyDown={move}>
      <label className="field">
        <span className="field-label">Name or place</span>
        <input className="input" type="search" autoFocus autoComplete="off" spellCheck={false} placeholder="tarantula, palm trees" value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && found[0]) open(found[0].id); }} />
      </label>
      <ul ref={list} className="results">
        {found.map((c) => {
          const when = whenText(c, settings.hemisphere, at, settings.h24);
          return (
            <li key={c.id}>
              <button type="button" onClick={() => open(c.id)}>
                <Picture c={c} image={settings.image} size={40} />
                <span className="result-text"><strong>{c.name}</strong><span className="result-where">{c.kind === "sea" && c.speed ? <><Speed speed={c.speed} />{speedText(c.speed)}</> : <><Place where={c.where} />{c.where}</>}</span></span>
                <span className="when" data-out={when.out || undefined}>{when.text}{caught.has(c.id) && <span className="sr">, caught</span>}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {q && !found.length && <p className="hint">No critter called “{text.trim()}”. Check the spelling, or try a place like “river”.</p>}
      {!q && <p className="hint">Search all 200 critters, including the ones that are not out.</p>}
    </div>
  );
}
const rank = (c: Critter, q: string) => { const n = c.name.toLowerCase(); return n.startsWith(q) ? 0 : n.includes(` ${q}`) ? 1 : n.includes(q) ? 2 : 3; };

const ZONES = Intl.supportedValuesOf("timeZone");
const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function SettingsForm({ settings, patch }: { settings: Settings; patch: (p: Partial<Settings>) => void }) {
  return (
    <>
      <label className="field">
        <span className="field-label">Time zone</span>
        <select className="input" value={settings.zone} onChange={(e) => patch({ zone: e.target.value })}>
          <option value="">This device ({deviceZone.replaceAll("_", " ")})</option>
          {ZONES.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
        </select>
      </label>
      <Choice label="Hemisphere" value={settings.hemisphere} onChange={(hemisphere) => patch({ hemisphere })} options={[["north", "Northern"], ["south", "Southern"]]} />
      <Choice label="Time format" value={settings.h24 ? "24" : "12"} onChange={(v) => patch({ h24: v === "24" })} options={[["12", "12 hour"], ["24", "24 hour"]]} />
      <Choice label="Pictures" value={settings.image} onChange={(image) => patch({ image })} options={[["icon", "Icons"], ["book", "Critterpedia"]]} />
      <p className="hint">
        What you catch is saved in this browser. Critter data comes from the{" "}
        <a href="https://github.com/Norviah/animal-crossing">animal-crossing database</a>, built on the community{" "}
        <a href="https://docs.google.com/spreadsheets/d/1mo7myqHry5r_TKvakvIhHbcEAEQpSiNoNQoIS8sMpvM">items</a> and{" "}
        <a href="https://docs.google.com/spreadsheets/d/1MMbsvDfu59OY9YBEAfHhFJ6O8vRTllNFgMrX7RBZuyI">translations</a> spreadsheets.
        A fan project, not affiliated with Nintendo.
      </p>
    </>
  );
}

function Detail({ id, close, at, settings, wide, caught, toggle }: {
  id: string | null; close: () => void; at: number; settings: Settings; wide: boolean; caught: ReadonlySet<string>; toggle: (id: string) => void;
}) {
  // Keep the last critter while the panel slides away.
  const last = useRef<Critter | null>(null);
  if (id) last.current = BY_ID.get(id) ?? null;
  const c = last.current;
  const h = settings.hemisphere;
  if (!c) return null;
  const when = whenText(c, h, at, settings.h24);
  const facts: [string, string][] = [
    ["Sells for", `${bells(c.sell)} bells`],
    ...(c.kind === "insect" ? [["Flick pays", `${bells(c.sell * 1.5)} bells`]] as [string, string][] : []),
    ...(c.kind === "fish" ? [["C.J. pays", `${bells(c.sell * 1.5)} bells`]] as [string, string][] : []),
    ...(c.shadow ? [["Shadow", c.shadow.replace("w/Fin", "with fin")]] as [string, string][] : []),
    ...(c.speed ? [["Speed", speedText(c.speed)]] as [string, string][] : []),
    ...(c.weather ? [["Weather", c.weather]] as [string, string][] : []),
  ];
  return (
    <Panel open={id !== null} onClose={close} title={c.name} wide={wide}>
      <div className="detail-top">
        <div className="detail-pic"><Picture c={c} image="book" size={140} /></div>
        <div>
          <p className="detail-when" data-out={when.out || undefined}>{when.text}</p>
          {c.kind !== "sea" && <p className="detail-where"><Place where={c.where} size={20} />{c.where}</p>}
          <label className="caught-row"><Tick c={c} on={caught.has(c.id)} toggle={toggle} /><span aria-hidden="true">Caught</span></label>
        </div>
      </div>
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd data-gold={v.endsWith("bells") || undefined}>{v}</dd></div>)}</dl>
      <h3>Months</h3>
      <ol className="months">
        {MONTHS.map((m, i) => (
          <li key={m} data-on={inMonth(c, h, i + 1) || undefined} data-now={monthOf(at) === i + 1 || undefined}>
            {m.slice(0, 3)}<span className="sr">{inMonth(c, h, i + 1) ? ", out" : ", not out"}</span>
          </li>
        ))}
      </ol>
      <h3>Hours <span>{hoursText(c, h, settings.h24)}</span></h3>
      <div className="hours" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => <i key={i} data-on={inHour(c, h, i) || undefined} data-now={hourOf(at) === i || undefined} />)}
      </div>
      <div className="hours-scale" aria-hidden="true">
        {[0, 6, 12, 18].map((i) => <span key={i}>{clockText(i * HOUR, settings.h24)}</span>)}
      </div>
    </Panel>
  );
}
