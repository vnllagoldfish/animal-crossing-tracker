/** The Critterpedia: the critter you tapped up top with its months and hours, and every other one below in the game's order. */
import { memo, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { cheer, type Cheer, CHEER } from "./cheer";
import { BY_ID, CRITTERS, type Critter, hoursText, type Kind, KINDS } from "./critters";
import { Months } from "./Detail";
import { arrive, unfold } from "./entrance";
import { Place } from "./places";
import { spray } from "./spray";
import type { Settings } from "./store";
import { bells, Picture, speedText, Tick } from "./ui";

export type Shelf = Kind | "all";

const SHELVES = KINDS.map((k) => ({ ...k, list: CRITTERS.filter((c) => c.kind === k.kind).sort((a, b) => a.num - b.num) }));

interface Props {
  shelf: Shelf; at: number; settings: Settings; caught: ReadonlySet<string>; toggle: (id: string) => void;
  shown: string | null; show: (id: string) => void; style?: Cheer;
}

export function Book({ shelf, at, settings, caught, toggle, shown, show, style = CHEER }: Props) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shelves = useMemo(() => SHELVES.filter((s) => shelf === "all" || s.kind === shelf), [shelf]);
  const picked = shown ? BY_ID.get(shown)! : null;
  const c = picked && (shelf === "all" || picked.kind === shelf) ? picked : shelves[0].list[0];
  const h = settings.hemisphere;

  // The page unfolds from its open tab.
  useLayoutEffect(() => unfold(root.current!), [shelf]);
  // A critter comes up from the square that was tapped.
  const from = useRef<DOMRect | null>(null);
  const pick = useCallback((id: string, square: HTMLElement) => { from.current = square.getBoundingClientRect(); show(id); }, [show]);
  useLayoutEffect(() => {
    const start = from.current;
    from.current = null;
    stage.current!.querySelector(".spray")?.remove(); // colour still running belongs to the last critter
    if (start) return arrive(stage.current!, start);
  }, [c.id]);

  const has = useRef(caught);
  has.current = caught;
  const tick = useCallback((id: string, box: HTMLElement) => {
    const now = has.current;
    if (!now.has(id)) {
      const { kind } = BY_ID.get(id)!;
      const all = SHELVES.find((s) => s.kind === kind)!.list;
      const card = box.closest<HTMLElement>(".cell, .stage")!;
      spray(card, kind, 0, card.clientWidth);
      cheer(style, { box, card, picture: card.querySelector("img")!, kind, count: all.filter((o) => now.has(o.id)).length + 1, of: all.length });
    }
    toggle(id);
  }, [toggle, style]);

  return (
    <section ref={root} className="book" aria-label="Critterpedia">
      <div className="book-in">
        <div ref={stage} className="stage" data-caught={caught.has(c.id) || undefined}>
          <div className="stage-pic"><Picture c={c} image="book" size={190} /></div>
          <div className="stage-text" aria-live="polite">
            <h2>{c.name}</h2>
            <p className="stage-hours">{hoursText(c, h, settings.h24)}</p>
            <p className="stage-place">{c.kind === "sea" ? `${speedText(c.speed!)} on the sea floor` : <><Place where={c.where} size={14} />{c.where}</>}</p>
            <p className="stage-sell">{bells(c.sell)} bells</p>
          </div>
          <Tick c={c} on={caught.has(c.id)} toggle={tick} />
          <Months c={c} h={h} at={at} />
        </div>
        <div>
          {shelves.map((s) => (
            <section key={s.kind} className="shelf">
              <h2>{s.label}<span><b>{s.list.filter((o) => caught.has(o.id)).length}</b> of {s.list.length} caught</span></h2>
              <ul className="book-grid">{s.list.map((o) => <Cell key={o.id} c={o} on={caught.has(o.id)} shown={o === c} image={settings.image} pick={pick} tick={tick} />)}</ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}

const Cell = memo(({ c, on, shown, image, pick, tick }: {
  c: Critter; on: boolean; shown: boolean; image: Settings["image"]; pick: (id: string, square: HTMLElement) => void; tick: (id: string, box: HTMLElement) => void;
}) => (
  <li className="cell" data-critter={c.id} data-caught={on || undefined} data-shown={shown || undefined}>
    <button type="button" className="cell-pick" aria-pressed={shown} onClick={(e) => pick(c.id, e.currentTarget)} aria-label={c.name} title={c.name}>
      <Picture c={c} image={image} size={64} />
    </button>
    <Tick c={c} on={on} toggle={tick} />
  </li>
));
