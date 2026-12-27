import type { ReactNode } from "react";

/**
 * A small solid picture for each place an insect or fish is found, on a 16px grid, in the grey of
 * the bell beside it. `Cut` draws detail in the paper colour, so it reads as cut out of the shape.
 */
const Cut = ({ d, w = 1.3 }: { d: string; w?: number }) => <path className="cut" d={d} strokeWidth={w} />;
const Line = ({ d, w = 1.9 }: { d: string; w?: number }) => <path className="line-of" d={d} strokeWidth={w} />;
const ripple = (y: number) => `M.5 ${y}c1.25-1.6 2.5-1.6 3.75 0s2.5 1.6 3.75 0 2.5-1.6 3.75 0 2.5 1.6 3.75 0`;
/** Water with a wavy top, from y down to the foot of the icon */
const water = (y: number) => <path d={`${ripple(y)}V13.5a1.5 1.5 0 0 1-1.5 1.5H2A1.5 1.5 0 0 1 .5 13.5z`} />;

const tree = <><circle cx="8" cy="6.2" r="5.5" /><path d="M6.9 10h2.2v4.3a.7.7 0 0 1-.7.7h-.8a.7.7 0 0 1-.7-.7z" /><Cut d="M8 11.5V7.5M8 9.5l1.9-1.8" w={1.1} /></>;
const cedar = <path d="M7.3 1.1a.9.9 0 0 1 1.4 0l3.5 4.5c.4.5 0 1.2-.6 1.2h-.4l2.6 3.9c.4.6 0 1.3-.7 1.3H9.1v2.3a.7.7 0 0 1-.7.7h-.8a.7.7 0 0 1-.7-.7V12h-4c-.7 0-1.1-.7-.7-1.3l2.6-3.9h-.4c-.6 0-1-.7-.6-1.2z" />;
const shaken = (what: ReactNode) => <><g transform="translate(2.9 2.5) scale(.64)">{what}</g><Line d="M1.9 3.8c-.8 1.8-.8 3.8 0 5.6M14.1 3.8c.8 1.8.8 3.8 0 5.6" w={1.7} /></>;
const flower = (
  <>
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="8" cy="4.3" r="2.9" transform={`rotate(${a} 8 8.3)`} />)}
    <circle cx="8" cy="8.3" r="2.5" />
    <circle className="hole" cx="8" cy="8.3" r="1.6" />
  </>
);
const nearFlower = <><g transform="translate(-.7 4) scale(.76)">{flower}</g><Line d="M8.3 1.9h.1M11.5 3h.1M13.7 5.5h.1M14.5 8.7h.1" w={1.9} /></>;
const rock = "M2.7 6.9 6.9 2.9a1.5 1.5 0 0 1 1.7-.3l3.5 1.7c.4.2.7.6.8 1l1.6 6.9a1.3 1.3 0 0 1-1.3 1.6H2.3A1.3 1.3 0 0 1 1 12.2l1.2-4.5c.1-.3.3-.6.5-.8z";

const ART: Record<string, ReactNode> = {
  // Water
  "In the river": <><path d="M8.3.5h5c.6 0 .9.6.6 1.1-1.6 2.3-1.2 3.7.1 5.6 1.9 2.9.9 5.6-1.3 7.9a1.2 1.2 0 0 1-.9.4H3.1c-.7 0-1-.8-.5-1.3 2.5-2.3 3.3-3.7 1.9-5.9C2.6 5.3 4.4 2.7 7.4.8c.3-.2.6-.3.9-.3z" /><Cut d="M10 3C7.3 5.3 8.2 6.7 9.2 8.6c.8 1.6.2 3-1.2 4.3" /></>,
  "In a clifftop river": <><path d="M1.7 2h5.8C11.6 2 14 4.4 14 8.5v2.8H8.6V9.1c0-1.1-.6-1.7-1.7-1.7H1.7A.9.9 0 0 1 .8 6.5V2.9c0-.5.4-.9.9-.9z" /><Cut d="M3 4.7h4.5c2.5 0 3.8 1.3 3.8 3.8v1" w={1.2} /><Line d="M7 14h.1M10 14.2h2.6M15 14h.1" /></>,
  "At the river mouth": <><path d="M5.8 1h4.4c.1 3.5 1.2 5.2 4.5 6.5.5.2.8.6.8 1.1v4.9a1.5 1.5 0 0 1-1.5 1.5H2A1.5 1.5 0 0 1 .5 13.5V8.6c0-.5.3-.9.8-1.1C4.6 6.2 5.7 4.5 5.8 1z" /><Cut d={ripple(11.2)} w={1.2} /></>,
  "In a pond": <><ellipse cx="8" cy="8.5" rx="7.5" ry="5.5" /><Cut d="M4.2 7.3h4M8.5 10.5h3" /></>,
  "In the sea": <>{water(4)}<Cut d={`${ripple(7.8)}M.5 11.6c1.25-1.6 2.5-1.6 3.75 0s2.5 1.6 3.75 0 2.5-1.6 3.75 0 2.5 1.6 3.75 0`} w={1.2} /></>,
  "In the sea, when it rains": <><Line d="M4.3 1.5 3.3 4.3M8.6 1.5l-1 2.8M12.9 1.5l-1 2.8" />{water(8)}<Cut d={ripple(11.6)} w={1.2} /></>,
  "Off the pier": <><path d="M1.4 2h13.2a.9.9 0 0 1 .9.9v1.6a.9.9 0 0 1-.9.9H13v4.2h-2.6V5.4H5.6v4.2H3V5.4H1.4a.9.9 0 0 1-.9-.9V2.9c0-.5.4-.9.9-.9z" />{water(12)}</>,
  "Skimming rivers and ponds": <><ellipse cx="8" cy="8.5" rx="7.5" ry="5.5" /><ellipse className="cut" cx="8" cy="8.5" rx="4" ry="2.5" strokeWidth="1.3" /></>,
  "Flying near water": <><path d="M7.2 1.3a1 1 0 0 1 1.6 0C11.5 4.7 13.3 7.2 13.3 9.8a5.3 5.3 0 0 1-10.6 0c0-2.6 1.8-5.1 4.5-8.5z" /><Cut d="M5.3 10.1c.2 1.3 1 2.1 2.3 2.3" /></>,
  // Trees
  "On any tree": tree,
  "On hardwood or cedar": cedar,
  "On palm trees": <path d="M8.2 6.3C6.9 2.5 3.1 1.7.7 5.5c2-.6 3.7-.5 5.2.2-2.4.6-3.9 2.4-3.5 5.5C3.7 8.9 5.2 7.6 7.2 6.9c.4 3-.2 5.5-1.5 8.1h3.1c1.1-2.6 1.5-5.2.8-8.2 1.9.6 3.2 1.9 4.3 4 .3-3-1.1-4.7-3.3-5.3 1.4-.5 3-.5 4.8.2C13.3 2 10.1 2 8.9 4.9c.1-1.4.7-2.6 1.9-3.8C8.2 1.6 7.3 3.7 8.2 6.3z" />,
  "On tree stumps": <><path d="M2.8 4.7C2.8 3.1 5.1 2 8 2s5.2 1.1 5.2 2.7v5.8c0 1.3.6 2.2 1.7 2.9.5.4.3 1.3-.4 1.3h-13c-.7 0-.9-.9-.4-1.3 1.1-.7 1.7-1.6 1.7-2.9z" /><ellipse className="cut" cx="8" cy="4.8" rx="3.2" ry="1.3" strokeWidth="1.1" /><Cut d="M6 9.5v2.5M10 9v3" w={1.2} /></>,
  "Shake any tree": shaken(tree),
  "Shake a hardwood or cedar": shaken(cedar),
  "Disguised under trees": <><path d="M13.7 1.3c.5 0 .9.4 1 .9.7 7.9-4.3 12.9-10 10.9l-1.7 1.7a.95.95 0 0 1-1.4-1.4l1.5-1.6C.8 6 5.5 1.1 13.7 1.3z" /><Cut d="M5 11 10.3 5.7" /></>,
  // Flowers and air
  "On flowers": flower,
  "On white flowers": flower,
  "Flying near flowers": nearFlower,
  "Flying near blue, purple or black flowers": nearFlower,
  "Flying anywhere": <path d="M8 7C6.7 3.2.8.7.8 4.5c0 3 1.6 4.7 3.8 5-2 .9-1.9 4.7.6 4.7 1.7 0 2.5-1.8 2.8-3.5.3 1.7 1.1 3.5 2.8 3.5 2.5 0 2.6-3.8.6-4.7 2.2-.3 3.8-2 3.8-5C15.2.7 9.3 3.2 8 7z" />,
  "Flying near lights": <><path d="M8 .8a5.3 5.3 0 0 0-3.3 9.5c.5.4.8.8.8 1.4h5c0-.6.3-1 .8-1.4A5.3 5.3 0 0 0 8 .8z" /><Cut d="M5.5 6.1C5.5 4.6 6.5 3.5 8 3.5" /><Line d="M6.7 14.1h2.6" /></>,
  "Flying near trash or rotten turnips": <><path d="M5.5 2.2c0-.8.6-1.4 1.4-1.4h2.2c.8 0 1.4.6 1.4 1.4h3a.9.9 0 0 1 .9.9v.6a.9.9 0 0 1-.9.9h-11a.9.9 0 0 1-.9-.9v-.6c0-.5.4-.9.9-.9zM2.9 5.7h10.2l-.7 8a1.5 1.5 0 0 1-1.5 1.3H5.1a1.5 1.5 0 0 1-1.5-1.3z" /><Cut d="M6.4 8v4.5M9.6 8v4.5" /></>,
  // Ground and shore
  "On the ground": <><path d="M8 11.8C7.7 8 5.5 5.3 1.8 5c.2 3.7 2.3 6.5 6.2 6.8zM8 11.8C8.3 8 10.5 5.3 14.2 5c-.2 3.7-2.3 6.5-6.2 6.8zM8 9.5C6.5 6.7 6.5 4 8 1.2c1.5 2.8 1.5 5.5 0 8.3z" /><Line d="M1.9 14h12.2" /></>,
  "Dig where it is loudest": <path d="M5.7.8h4.6a1.1 1.1 0 0 1 0 2.2H9.2v4.3h2.5c.5 0 .9.4.9.9v2.3c0 2.4-1.6 3.8-4.3 4.6h-.6c-2.7-.8-4.3-2.2-4.3-4.6V8.2c0-.5.4-.9.9-.9h2.5V3H5.7a1.1 1.1 0 0 1 0-2.2z" />,
  "Pushing snowballs": <><circle cx="9.5" cy="6.5" r="5.7" /><Cut d="M9.7 3.5c1.6 0 2.7 1.1 2.8 2.7" /><Line d="M1.4 14.2h13.2M1.3 5h.7M1.3 8.7h1.1" w={1.7} /></>,
  "On rotten turnips or candy": <><path d="M8 5.8c4-1.5 7.2.3 7.2 3.2 0 3.3-3.3 4.2-6.6 6.2-.4.2-.8.2-1.2 0C4.1 13.2.8 12.3.8 9c0-2.9 3.2-4.7 7.2-3.2z" /><path d="M8 5.2C5.7 5.2 4.3 3.9 3.9 1.6 5.5 1.5 6.6 2 7.2 2.9 7.2 2 7.5 1.3 8 .6c.5.7.8 1.4.8 2.3.6-.9 1.7-1.4 3.3-1.3C11.7 3.9 10.3 5.2 8 5.2z" /><Cut d="M4 8.8c.2 1.3 1.1 1.9 2.3 2.5" /></>,
  "Hopping on a villager": <><path d="M2.3 1.9C2.2 1 3.1.6 3.8 1l2.7 1.9c1-.2 2-.2 3 0L12.2 1c.7-.4 1.6 0 1.5.9l-.3 4.6c1.9 4.5-1.1 8.2-5.4 8.2S.7 11 2.6 6.5z" /><Cut d="M5.5 8.4v.8M10.5 8.4v.8" w={1.7} /><Cut d="M7.3 11.3h1.4" /></>,
  "On rocks and bushes": <><path d={rock} /><Cut d="M7.7 3 6.7 7.8 2.5 7.3M6.7 7.8l3.3 2.5" w={1.2} /></>,
  "Hit a rock": <><g transform="translate(-.4 4.6) scale(.76)"><path d={rock} /></g><Line d="M8 3.5V1.5M11.2 5l1.6-2.2M12.7 8.3l2.1-.8" /></>,
  "On beach rocks": <><path d="M3 5.3 6.5 1.6a1.5 1.5 0 0 1 1.8-.3l3.3 1.8c.4.2.6.5.7.9l1.2 5.4c-1 .9-1.7.6-2.7-.3-1.6-1.5-3.5-1.5-5 0-1.2 1.1-2.2 1.2-3.9.4L2.6 6c.1-.3.2-.5.4-.7z" /><Cut d="M8 1.8 7.2 5.5" w={1.2} />{water(12.3)}</>,
  "Disguised on the shore": <><path d="M8 1.3c4.2 0 7.2 1.9 7.4 5 .2 3-2.2 5.8-6.3 8.2-.7.4-1.5.4-2.2 0C2.8 12.1.4 9.3.6 6.3c.2-3.1 3.2-5 7.4-5z" /><Cut d="M8 12.3V4.8M6.8 11.8 4.3 6M9.2 11.8 11.7 6" w={1.2} /></>,
};

export const Place = ({ where, size = 15 }: { where: string; size?: number }) => (
  <svg className="place" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">{ART[where]}</svg>
);
