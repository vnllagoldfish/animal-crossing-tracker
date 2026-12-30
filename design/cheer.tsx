/** Five ways to celebrate a tick in the Critterpedia, each on the real page. Not part of the deployed site. */
import "@fontsource-variable/funnel-sans";
import "../src/tokens.css";
import "../src/app.css";
import "./cheer.css";
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Book } from "../src/Book";
import type { Cheer } from "../src/cheer";
import { CRITTERS, type Kind } from "../src/critters";
import type { Settings } from "../src/store";
import { AT } from "./shared";

const flow = (id: string) => `https://mobbin.com/flows/${id}`;
const MOJS: [string, string] = ["mo.js", "https://github.com/mojs/mojs"];
const OPTIONS: { style: Cheer; name: string; note: string; from: [string, string][]; kind: Kind; first: string }[] = [
  { style: "confetti", name: "Confetti", note: "Paper flies up from the checkbox and flutters down.", kind: "insect", first: "monarch-butterfly", from: [["Tiimo on Mobbin", flow("19793099-74ff-49e2-9d4b-d1034785dec8")], ["canvas-confetti", "https://github.com/catdad/canvas-confetti"]] },
  { style: "burst", name: "Burst", note: "A mint ring opens and bright rays shoot out.", kind: "fish", first: "koi", from: [MOJS] },
  { style: "stamp", name: "Stamp", note: "The tick lands like a passport stamp and the card feels it.", kind: "sea", first: "octopus", from: [["AllTrails on Mobbin", flow("4fa85fa7-fca4-4e4f-be12-d8305ad48408")]] },
  { style: "hop", name: "Happy hop", note: "The critter crouches, jumps and lands with a wobble.", kind: "insect", first: "ladybug", from: [["Animate.css", "https://github.com/animate-css/animate.css"]] },
  { style: "tally", name: "Count up", note: "Your total pops up and rolls over to the new number.", kind: "fish", first: "sea-horse", from: [["Numo on Mobbin", flow("358681a1-0935-4964-be70-bc1afa137edf")], ["NumberFlow", "https://github.com/barvian/number-flow"]] },
];
const settings = { zone: "", hemisphere: "north", h24: false, image: "icon" } as Settings;

function Demo({ o, i }: { o: (typeof OPTIONS)[number]; i: number }) {
  const [caught, setCaught] = useState<ReadonlySet<string>>(() => new Set(CRITTERS.filter((c) => (c.num * 7) % 10 < 3 && c.id !== o.first).map((c) => c.id)));
  const [shown, show] = useState<string>(o.first);
  const frame = useRef<HTMLDivElement>(null);
  const toggle = (id: string) => setCaught((old) => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next; });
  const play = () => {
    const box = () => frame.current!.querySelector<HTMLInputElement>(".stage .tick")!;
    if (box().checked) box().click();
    setTimeout(() => box().click(), 60);
  };
  return (
    <li id={o.style}>
      <div className="ch-head">
        <div><h2>{i + 1}. {o.name}</h2><p>{o.note}</p></div>
        <button type="button" className="pill" onClick={play}>Play</button>
      </div>
      <div ref={frame} className="ch-frame" tabIndex={0} role="region" aria-label={`${o.name} preview`}>
        <Book shelf={o.kind} at={AT} settings={settings} caught={caught} toggle={toggle} shown={shown} show={show} style={o.style} />
      </div>
      <p className="ch-from">Started from {o.from.map(([name, url], k) => <span key={url}>{k > 0 && " and "}<a href={url} target="_blank" rel="noreferrer">{name}</a></span>)}</p>
    </li>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main className="ch-page">
      <h1>Five checkmark animations</h1>
      <p>Tick any checkbox, big or small.</p>
      <ol>{OPTIONS.map((o, i) => <Demo key={o.style} o={o} i={i} />)}</ol>
    </main>
  </StrictMode>,
);
