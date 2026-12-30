import { type MouseEvent, type RefObject, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { arrivesIn, type Critter, CRITTERS, type Hemisphere, isOut, type Kind, KINDS, leavesAfter, stretchAt, whenText } from "./critters";
import { Book, type Shelf } from "./Book";
import { Detail } from "./Detail";
import { Panel } from "./Panel";
import { RANGE_BEFORE, Sheet, type SheetHandle } from "./Sheet";
import { type Settings, useCaught, useMedia, useNow, useSettings } from "./store";
import { clock, clockText, DAY, dayStart, fromInput, HOUR, MONTHS, monthOf, shortDate, toInput } from "./time";
import { Place } from "./places";
import { SkyClock } from "./sky";
import { Choice, Icon, Picture, SIZES, Speed, SPEEDS, speedText } from "./ui";

/** "book" is the Critterpedia's order. "type" is each list's own: insects by family, fish by size, sea creatures by speed. */
type Sort = "book" | "type" | "left" | "sell" | "name";
const TYPE_SORT: Record<Kind, string> = { insect: "Species", fish: "Size", sea: "Speed" };
const FAMILIES = ["Butterflies and moths", "Dragonflies", "Cicadas", "Crickets and mantises", "Beetles", "Stags", "Other bugs"];
/** Within a family, the Critterpedia's own order keeps look-alikes side by side. */
const typeRank = (c: Critter) =>
  c.kind === "insect" ? FAMILIES.indexOf(c.family!) * 100 + c.num
  : c.kind === "fish" ? SIZES.indexOf(c.shadow!)
  : SPEEDS.indexOf(c.speed!);
interface Filter { groups: string[]; todo: boolean }
const NO_FILTER: Filter = { groups: [], todo: false };
const stripStart = (t: number) => dayStart(t) - RANGE_BEFORE * HOUR;
/** The tab and any chosen time live in the address, so a link can say "fish, tonight at 9". */
function fromUrl() {
  const q = new URLSearchParams(location.search);
  const tab = q.get("tab");
  const at = fromInput(q.get("at") ?? "");
  const known = KINDS.some((k) => k.kind === tab) ? (tab as Kind) : null;
  const book = q.get("view") === "book";
  return { kind: book ? "insect" : known ?? "insect", shelf: (book && known) || "all", picked: Number.isFinite(at) ? at : null, book } as { kind: Kind; shelf: Shelf; picked: number | null; book: boolean };
}

type Open = "filter" | "search" | "settings" | "time" | null;

export function App() {
  const [settings, patch] = useSettings();
  const [caught, toggleCaught] = useCaught();
  const now = useNow(settings.zone);
  const [first] = useState(fromUrl);
  const [kind, setKind] = useState<Kind>(first.kind);
  // The Critterpedia is a page of its own, with its own tab and its own critter up top.
  const [book, setBook] = useState(first.book);
  const [shelf, setShelf] = useState<Shelf>(first.shelf);
  const [shown, setShown] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(first.picked);
  const [filters, setFilters] = useState<Record<Kind, Filter>>({ insect: NO_FILTER, fish: NO_FILTER, sea: NO_FILTER });
  const [sort, setSort] = useState<Sort>("book");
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
    const tab = book ? shelf : kind;
    if (tab !== (book ? "all" : "insect")) q.set("tab", tab);
    if (picked !== null) q.set("at", toInput(picked));
    if (book) q.set("view", "book");
    const id = setTimeout(() => history.replaceState(null, "", q.size ? `?${q}` : location.pathname), 250);
    return () => clearTimeout(id);
  }, [kind, shelf, picked, book]);

  // Opening the book adds a step to the browser's history, so swiping back leaves it too.
  const opened = useRef(false);
  const place = useRef(0);
  const openBook = () => {
    place.current = scrollY;
    opened.current = true;
    history.pushState(null, "", location.href);
    setShelf("all");
    setShown(null);
    setBook(true);
  };
  const closeBook = () => { if (opened.current) history.back(); else setBook(false); };
  useEffect(() => {
    const back = () => { opened.current = false; setBook(false); };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  useEffect(() => { if (first.book) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff"); }, []);
  const turned = useRef(book);
  useLayoutEffect(() => {
    if (turned.current === book) return;
    turned.current = book;
    scrollTo({ top: book ? 0 : place.current, behavior: "instant" });
    const pill = document.querySelector<HTMLElement>(".tab[aria-pressed=true]");
    if (!book && pill) sheet.current?.enter(pill);
  }, [book]);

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
    // By time: out now first, soonest to leave on top; then the rest, soonest to arrive on top.
    const turn = new Map(list.map((c) => {
      const now = stretchAt(c, h, hour);
      if (now) return [c.id, now.end];
      let next = hour;
      while (next < hour + DAY && !isOut(c, h, next)) next += HOUR;
      return [c.id, next + 2 * DAY];
    }));
    const by: Record<Sort, (a: Critter, b: Critter) => number> = {
      book: (a, b) => a.num - b.num,
      type: (a, b) => typeRank(a) - typeRank(b) || turn.get(a.id)! - turn.get(b.id)!,
      left: (a, b) => turn.get(a.id)! - turn.get(b.id)!,
      sell: (a, b) => b.sell - a.sell,
      name: () => 0,
    };
    return list.sort((a, b) => by[sort](a, b) || a.name.localeCompare(b.name));
  }, [filter, filter.todo ? caught : null, kind, h, hour, sort]);
  const outNow = useMemo(() => rows.filter((c) => isOut(c, h, hour)).length, [rows, h, hour]);

  const has = useRef(caught);
  has.current = caught;
  const toggle = useCallback((id: string, box?: HTMLElement) => { sheet.current?.tick(id, !has.current.has(id), box); toggleCaught(id); }, [toggleCaught]);
  const openDetail = useCallback((id: string) => { setOpen(null); setDetail(id); }, []);
  // In the book, a critter found by searching goes up top instead.
  const showInBook = (id: string) => {
    setOpen(null);
    setShelf((s) => (s === "all" || CRITTERS.some((c) => c.id === id && c.kind === s) ? s : "all"));
    setShown(id);
    requestAnimationFrame(() => document.querySelector(`[data-critter="${id}"]`)?.scrollIntoView({ block: "center" }));
  };

  // The rows arrive from the pill that was tapped. Keyboard presses (detail 0) switch at once, with no show.
  const pickKind = (k: Kind) => (e: MouseEvent<HTMLElement>) => {
    const pill = e.currentTarget;
    flushSync(() => setKind(k));
    if (e.detail) sheet.current?.enter(pill);
  };
  useEffect(() => {
    const pill = document.querySelector<HTMLElement>(".tab[aria-pressed=true]");
    if (pill && !first.book) sheet.current?.enter(pill);
  }, []);
  const goLive = () => { setPicked(null); setOpen(null); requestAnimationFrame(() => sheet.current?.toTime(true)); };
  const noun = KINDS.find((k) => k.kind === kind)!.noun;
  const activeFilters = filter.groups.length + (filter.todo ? 1 : 0);
  const [digits, half] = clock(at, settings.h24);

  return (
    <>
    <div className="sky-edge" aria-hidden="true" />
    <div className="world" data-book={book || undefined}>
      {!book && <Sky ref={sky} />}
      <div className="app">
      <header className="top">
        {!book && <div className="clock">
          <button type="button" className="clock-button" onClick={() => setOpen("time")} aria-label={`Island time ${digits} ${half}, ${shortDate(at)}. Change the time shown`}>
            <span className="clock-time">{digits}{half && <i>{half}</i>}</span>
            <span className="clock-date">{shortDate(at)}</span>
          </button>
          {!live && <button type="button" className="pill" onClick={goLive}>Back to now</button>}
          <button type="button" className="book-button" onClick={openBook} aria-label="Critterpedia" title="Critterpedia"><Icon name="book" w={24} h={24} /></button>
        </div>}
        <div className="title">
          {book
            ? <><h1 className="sr">Critterpedia</h1><button type="button" className="back" onClick={closeBook}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 9H3.500M8 4L3 9l5 5" /></svg>Back</button></>
            : <h1>Active Now</h1>}
          <div className="tools">
            {!book && <button type="button" className="tool" onClick={() => setOpen("filter")} aria-label={activeFilters ? `Filter, ${activeFilters} on` : "Filter"}>
              <Icon name="filter" />{activeFilters > 0 && <span className="badge">{activeFilters}</span>}
            </button>}
            <button type="button" className="tool" onClick={() => setOpen("search")} aria-label="Search critters"><Icon name="search" /></button>
            <button type="button" className="tool" onClick={() => setOpen("settings")} aria-label="Settings"><Icon name="settings" /></button>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="tabs" role="group" aria-label="Critter type">
          {book && <button type="button" className="tab" aria-pressed={shelf === "all"} onClick={() => setShelf("all")}><span>All</span>{shelf === "all" && <span className="fillet" aria-hidden="true" />}</button>}
          {KINDS.map((k) => (
            <button key={k.kind} type="button" className="tab" data-kind={k.kind} aria-pressed={k.kind === (book ? shelf : kind)} onClick={book ? () => setShelf(k.kind) : pickKind(k.kind)}>
              <Icon name={k.kind} {...{ insect: { w: 20, h: 20 }, fish: { w: 18, h: 16 }, sea: { w: 13, h: 16 } }[k.kind]} />
              <span>{k.label}</span>
              {k.kind === (book ? shelf : kind) && <span className="fillet" aria-hidden="true" />}
            </button>
          ))}
          {!book && <button type="button" className="to-now" onClick={goLive} aria-label="Go to now" title="Go to now"><Icon name="now" w={18} h={18} /></button>}
        </div>
        {book ? <Book shelf={shelf} at={at} settings={settings} caught={caught} toggle={toggleCaught} shown={shown} show={setShown} /> : <Sheet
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
        />}
      </main>

      <Panel open={open === "filter"} onClose={() => setOpen(null)} title={`Filter ${noun}`} wide={wide}>
        <Filters kind={kind} filter={filter} set={setFilter} out={out} caught={caught} />
        <Choice label="Sort by" value={sort} onChange={setSort} options={[["book", "Critterpedia"], ["type", TYPE_SORT[kind]], ["left", "Time left"], ["sell", "Price"], ["name", "Name"]]} />
        <div className="panel-foot">
          <button type="button" className="text-button" disabled={!activeFilters} onClick={() => setFilter(NO_FILTER)}>Clear all</button>
          <button type="button" className="solid" onClick={() => setOpen(null)}>Show {outNow}</button>
        </div>
      </Panel>
      <Panel open={open === "search"} onClose={() => setOpen(null)} title="Look up a critter" wide={wide} search>
        <Search at={at} settings={settings} caught={caught} open={book ? showInBook : openDetail} />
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

export function Sky({ ref }: { ref: RefObject<SkyClock | null> }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const clock = ref.current = new SkyClock(el.current!);
    return () => { clock.destroy(); if (ref.current === clock) ref.current = null; };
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
          .sort((a, b) => (key === "shadow" ? SIZES.indexOf(a) - SIZES.indexOf(b) : key === "speed" ? SPEEDS.indexOf(a) - SPEEDS.indexOf(b) : a.localeCompare(b)));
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
