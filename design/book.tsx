/** Ten ways to lay out the Critterpedia, on phone and desktop. Not part of the deployed site. */
import "@fontsource-variable/funnel-sans";
import "../src/tokens.css";
import "../src/app.css";
import "./directions.css";
import "./book.css";
import { StrictMode, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Sky } from "../src/App";
import { BY_ID, CRITTERS, inHour, inMonth, isOut, KINDS, whenText, type Critter, type Kind } from "../src/critters";
import { Place } from "../src/places";
import type { SkyClock } from "../src/sky";
import { MONTHS } from "../src/time";
import { bells, Icon, Picture, SPEEDS, speedText, Tick } from "../src/ui";
import { AT, MONTH, status } from "./shared";

const Cell = ({ c, on, open }: { c: Critter; on: boolean; image: "icon"; open: (id: string) => void }) => (
  <button type="button" className="cell" data-caught={on || undefined} onClick={() => open(c.id)} aria-label={`${c.name}${on ? ", caught" : ""}`} title={c.name}>
    <Picture c={c} image="icon" size={64} />{on && <span className="cell-tick" />}
  </button>
);

interface View { kind: Kind; list: Critter[]; caught: ReadonlySet<string>; toggle: (id: string) => void; pick: (id: string) => void; picked: Critter | null; wide: boolean }

const groupOf = (c: Critter) => (c.kind === "insect" ? c.family! : c.kind === "fish" ? c.spot : speedText(c.speed!));
/** Insects by family, fish by water, sea creatures by speed, each in Critterpedia order. */
const groups = (list: Critter[]) => {
  const all = new Map<string, Critter[]>();
  for (const c of list) all.set(groupOf(c), [...(all.get(groupOf(c)) ?? []), c]);
  const out = [...all];
  return list[0].kind === "sea" ? out.sort((a, b) => SPEEDS.map(speedText).indexOf(a[0]) - SPEEDS.map(speedText).indexOf(b[0])) : out;
};
const have = (l: Critter[], caught: ReadonlySet<string>) => l.filter((c) => caught.has(c.id)).length;
const Bar = ({ of, n }: { of: number; n: number }) => <i className="bk-bar" aria-hidden="true"><i style={{ width: `${(n / of) * 100}%` }} /></i>;
const Grid = ({ v, list, names }: { v: View; list: Critter[]; names?: boolean }) => (
  <ul className="book-grid">{list.map((c) => <li key={c.id}><Cell c={c} on={v.caught.has(c.id)} image="icon" open={v.pick} />{names && <span>{c.name}</span>}</li>)}</ul>
);

/* 1 */
const Classic = (v: View) => (
  <section className="book"><p className="book-count"><b>{have(v.list, v.caught)}</b> of {v.list.length} caught</p><Grid v={v} list={v.list} /></section>
);

/* 2 */
const Stickers = (v: View) => (
  <section className="book bk-stick">
    <p className="book-count"><b>{have(v.list, v.caught)}</b> of {v.list.length} found</p>
    <ul>{v.list.map((c) => (
      <li key={c.id}><button type="button" aria-pressed={v.caught.has(c.id)} onClick={() => v.toggle(c.id)}><Picture c={c} image="icon" size={76} /><span>{c.name}</span></button></li>
    ))}</ul>
  </section>
);

/* 3 */
const Cards = (v: View) => (
  <section className="book bk-cards">
    <ul>{v.list.map((c) => (
      <li key={c.id} data-caught={v.caught.has(c.id) || undefined}>
        <button type="button" onClick={() => v.pick(c.id)}>
          <Picture c={c} image="icon" size={92} />
          <strong>{c.name}</strong>
          <span className="bk-tags"><span>{c.kind !== "sea" && <Place where={c.where} size={12} />}{c.kind === "sea" ? speedText(c.speed!) : c.spot}</span><span data-gold>{bells(c.sell)}</span></span>
        </button>
        <Tick c={c} on={v.caught.has(c.id)} toggle={v.toggle} />
      </li>
    ))}</ul>
  </section>
);

/* 4 */
const Shelves = (v: View) => (
  <section className="book bk-shelves">
    {groups(v.list).map(([name, l]) => (
      <section key={name}>
        <h2>{name}<span>{have(l, v.caught)} of {l.length}</span></h2>
        <ul tabIndex={0} aria-label={name}>{l.map((c) => <li key={c.id}><Cell c={c} on={v.caught.has(c.id)} image="icon" open={v.pick} /></li>)}</ul>
      </section>
    ))}
  </section>
);

/* 5 */
function Pages(v: View) {
  const strip = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const pages = Array.from({ length: Math.ceil(v.list.length / 20) }, (_, i) => v.list.slice(i * 20, i * 20 + 20));
  const show = v.wide ? 2 : 1;
  const last = Math.ceil(pages.length / show) - 1;
  useEffect(() => { strip.current!.scrollLeft = 0; setPage(0); }, [v.kind, v.wide]);
  const go = (i: number) => strip.current!.scrollTo({ left: i * strip.current!.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <section className="book bk-pages">
      <div className="bk-strip" ref={strip} tabIndex={0} aria-label="Pages" onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {pages.map((l, i) => (
          <div key={i} className="bk-page">
            <div className="bk-rings" aria-hidden="true"><i /><i /><i /><i /></div>
            <ul>{l.map((c) => <li key={c.id}><Cell c={c} on={v.caught.has(c.id)} image="icon" open={v.pick} /></li>)}</ul>
            <p>{l[0].num} to {l.at(-1)!.num}</p>
          </div>
        ))}
      </div>
      <div className="bk-turn">
        <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => go(page - 1)}><Arrow back /></button>
        <span>{page + 1} of {last + 1}</span>
        <button type="button" aria-label="Next page" disabled={page >= last} onClick={() => go(page + 1)}><Arrow /></button>
      </div>
    </section>
  );
}
const Arrow = ({ back }: { back?: boolean }) => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={back ? "M11 3.5L5.5 9l5.5 5.5" : "M7 3.5L12.500 9 7 14.500"} /></svg>;

/* 6 */
function Zoom(v: View) {
  const [size, setSize] = useState(58);
  return (
    <section className="book bk-zoom" data-names={size >= 96 || undefined} style={{ "--cell": `${size}px` } as CSSProperties}>
      <div className="bk-size">
        <Icon name={v.kind} w={12} h={12} />
        <input type="range" min={36} max={160} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Picture size" />
        <Icon name={v.kind} w={24} h={24} />
      </div>
      <Grid v={v} list={v.list} names />
    </section>
  );
}

/* 7 */
function Stage(v: View) {
  const c = v.picked?.kind === v.kind ? v.picked : v.list[0];
  return (
    <section className="book bk-stage">
      <div className="bk-show">
        <Picture c={c} image="book" size={150} />
        <div>
          <h2>{c.name}</h2>
          <p className="dx-status" data-out={status(c).out || undefined}>{whenText(c, "north", AT, false).text}</p>
          <p>{c.where}</p>
          <p className="bk-gold">{bells(c.sell)} bells</p>
        </div>
        <Tick c={c} on={v.caught.has(c.id)} toggle={v.toggle} />
      </div>
      <ul className="book-grid">{v.list.map((o) => <li key={o.id} data-on={o === c || undefined}><Cell c={o} on={v.caught.has(o.id)} image="icon" open={v.pick} /></li>)}</ul>
    </section>
  );
}

/* 8 */
function When(v: View) {
  const next = (c: Critter) => { let n = 1; while (!inMonth(c, "north", ((MONTH - 1 + n) % 12) + 1)) n++; return n; };
  const parts: [string, Critter[]][] = [
    ["Out now", v.list.filter((c) => isOut(c, "north", AT))],
    ["Later today", v.list.filter((c) => inMonth(c, "north", MONTH) && !inHour(c, "north", 10))],
    ...Array.from({ length: 11 }, (_, i): [string, Critter[]] => [`Back in ${MONTHS[(MONTH + i) % 12]}`, v.list.filter((c) => !inMonth(c, "north", MONTH) && next(c) === i + 1)]),
  ];
  return (
    <section className="book bk-when">
      {parts.filter(([, l]) => l.length).map(([name, l], i) => (
        <section key={name} data-later={i > 0 || undefined}><h2>{name}<span>{have(l, v.caught)} of {l.length}</span></h2><Grid v={v} list={l} /></section>
      ))}
    </section>
  );
}

/* 9 */
function Folders(v: View) {
  const [open, setOpen] = useState<string | null>(null);
  const all = groups(v.list);
  const now = all.find(([n]) => n === open);
  if (now) return (
    <section className="book bk-folder-open">
      <h2><button type="button" onClick={() => setOpen(null)} aria-label="All groups"><Arrow back /></button>{now[0]}<span>{have(now[1], v.caught)} of {now[1].length}</span></h2>
      <Grid v={v} list={now[1]} />
    </section>
  );
  return (
    <section className="book bk-folders">
      <ul>{all.map(([name, l]) => (
        <li key={name}><button type="button" onClick={() => setOpen(name)}>
          <span className="bk-four">{l.slice(0, 4).map((c) => <Picture key={c.id} c={c} image="icon" size={52} />)}</span>
          <strong>{name}</strong>
          <span className="bk-far"><Bar n={have(l, v.caught)} of={l.length} />{have(l, v.caught)}/{l.length}</span>
        </button></li>
      ))}</ul>
    </section>
  );
}

/* 10 */
function Scrap(v: View) {
  const n = v.wide ? 7 : 3;
  // Dealt out one at a time, so the order still reads across
  const cols = Array.from({ length: n }, (_, i) => v.list.filter((_, k) => k % n === i));
  return (
    <section className="book bk-scrap">
      {cols.map((l, i) => <ul key={i}>{l.map((c) => (
        <li key={c.id}><button type="button" data-caught={v.caught.has(c.id) || undefined} onClick={() => v.pick(c.id)}><img src={`/critters/book/${c.id}.webp`} alt="" draggable={false} /><span>{c.name}</span>{v.caught.has(c.id) && <span className="cell-tick" />}</button></li>
      ))}</ul>)}
    </section>
  );
}

const M = (id: string) => `https://mobbin.com/screens/${id}`;
const OPTIONS: [string, string, string, string, (v: View) => ReactNode][] = [
  ["Classic grid", "The site you sent, in your whites and greys. Every critter at once, in Critterpedia order.", "acnhcritterpedia.com", "https://acnhcritterpedia.com/", Classic],
  ["Stickers", "Grey shapes until you find them. Tap one to fill it in.", "Swarm", M("e3bb25f0-8176-452c-8c3f-c0216a27c1af"), Stickers],
  ["Big cards", "Your timeline cards as a grid, with name, place, price and checkbox.", "Me+", M("c4485d6d-f960-41f8-89df-4bb4d8f668c5"), Cards],
  ["Shelves", "One row per family, water or speed. Swipe a row sideways.", "Fitbit", M("ba698d97-e42d-46b1-9e98-628021e131e4"), Shelves],
  ["Book pages", "Twenty to a page, turned like the in-game book. Desktop shows two pages.", "Finch", M("83509751-7c83-4eeb-ba04-f9e3c37689d3"), Pages],
  ["Zoom", "Slide to go from tiny pictures to big ones with names.", "Higgsfield", M("f2bf9a77-cf71-44a7-9171-f4a724d39332"), Zoom],
  ["Picked on top", "The one you tap shows large above the grid, or beside it on desktop.", "Savee", M("e44be854-5f79-4367-b678-45d6a38d302d"), Stage],
  ["By when", "Out now first, then later today, then the month each one is back.", "corner", M("2fcd0d19-8482-4120-b7d7-66387e609be3"), When],
  ["Folders", "Start with groups and their progress. Tap one to see inside.", "Expedia", M("e7ac5bf1-9de7-41e2-ae9c-5bc145ae3c80"), Folders],
  ["Scrapbook", "The detailed drawings at their own shapes, like cut-outs.", "Recraft", M("2307fe2b-691d-4448-b4ed-1c98baef9353"), Scrap],
];

function Frame({ i, wide, caught, toggle }: { i: number; wide: boolean; caught: ReadonlySet<string>; toggle: (id: string) => void }) {
  const [name, , , , Option] = OPTIONS[i];
  const [kind, setKind] = useState<Kind>("insect");
  const [picked, setPicked] = useState<Critter | null>(null);
  const sky = useRef<SkyClock>(null);
  useEffect(() => { sky.current?.to(AT); }, []);
  const v: View = { kind, list: CRITTERS.filter((c) => c.kind === kind).sort((a, b) => a.num - b.num), caught, toggle, pick: (id) => setPicked(BY_ID.get(id)!), picked, wide };
  const peek = i !== 6 && picked?.kind === kind ? picked : null;
  return (
    <div className="bk-frame" data-wide={wide || undefined}>
      <div className="bk-scroll" tabIndex={0} role="region" aria-label={`${name} preview`}>
        <div className="world">
          <Sky ref={sky} />
          <div className="app">
            <header className="top">
              <div className="clock">
                <div className="clock-button"><span className="clock-time">10:20<i>am</i></span><span className="clock-date">Jul 10</span></div>
                <span className="book-button" aria-pressed="true"><Icon name="book" w={24} h={24} /></span>
              </div>
              <div className="title"><h1>Critterpedia</h1><div className="tools"><span className="tool"><Icon name="search" /></span><span className="tool"><Icon name="settings" /></span></div></div>
            </header>
            <div className="main">
              <div className="tabs" role="group" aria-label="Critter type">
                {KINDS.map((k) => (
                  <button key={k.kind} type="button" className="tab" aria-pressed={k.kind === kind} onClick={() => setKind(k.kind)}>
                    <Icon name={k.kind} {...{ insect: { w: 20, h: 20 }, fish: { w: 18, h: 16 }, sea: { w: 13, h: 16 } }[k.kind]} /><span>{k.label}</span>{k.kind === kind && <span className="fillet" aria-hidden="true" />}
                  </button>
                ))}
              </div>
              <Option key={kind} {...v} />
            </div>
          </div>
        </div>
      </div>
      {peek && (
        <div className="bk-peek">
          <Picture c={peek} image="icon" size={52} />
          <div><strong>{peek.name}</strong><span>{whenText(peek, "north", AT, false).text}</span></div>
          <Tick c={peek} on={caught.has(peek.id)} toggle={toggle} />
          <button type="button" aria-label="Close" onClick={() => setPicked(null)}><Icon name="cross" w={14} h={14} /></button>
        </div>
      )}
    </div>
  );
}

function Page() {
  const [wide, setWide] = useState(false);
  // A part-filled collection, so caught and missing both show
  const [caught, setCaught] = useState<ReadonlySet<string>>(() => new Set(CRITTERS.filter((c) => (c.num * 7) % 10 < 4).map((c) => c.id)));
  const toggle = (id: string) => setCaught((old) => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next; });
  return (
    <main className="dx-page bk-all" data-wide={wide || undefined}>
      <header>
        <h1>Critterpedia, ten interfaces</h1>
        <div className="dx-picks" role="group" aria-label="Screen size">
          <button type="button" aria-pressed={!wide} onClick={() => setWide(false)}>Phone</button>
          <button type="button" aria-pressed={wide} onClick={() => setWide(true)}>Desktop</button>
        </div>
      </header>
      <ol className="dx-grid">
        {OPTIONS.map(([name, note, app, url], i) => (
          <li key={name} id={`b${i + 1}`}>
            <Frame i={i} wide={wide} caught={caught} toggle={toggle} />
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
