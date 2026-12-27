// Builds src/critters.json and public/critters/* from the Norviah/animal-crossing database.
// Usage: npm run data            (reads Creatures.json from GitHub)
//        npm run data -- <path>  (reads a local copy)
//        add --no-images to rebuild the JSON alone
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "https://raw.githubusercontent.com/Norviah/animal-crossing/master/json/combined/Creatures.json";
const args = process.argv.slice(2);
const local = args.find((a) => !a.startsWith("--"));
const creatures = local ? JSON.parse(await readFile(local, "utf8")) : await (await fetch(SOURCE)).json();

const KIND = { Insects: "insect", Fish: "fish", "Sea Creatures": "sea" };
const slug = (s) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-");
const mask = (list) => list.flat().reduce((bits, n) => bits | (1 << n), 0);
const title = (s) => s[0].toUpperCase() + s.slice(1);

/** Broad family, used by the filter. The database has no such field, so it comes from the name. */
function family(c) {
  if (c.sourceSheet !== "Insects") return null;
  const n = c.name.toLowerCase();
  if (/butterfly|birdwing|moth|bluebottle|emperor/.test(n)) return "Butterflies and moths";
  if (/dragonfly|damselfly/.test(n)) return "Dragonflies";
  if (/stag/.test(n)) return "Stags";
  if (/beetle|dynastid|^horned |ladybug|firefly/.test(n)) return "Beetles";
  if (/cicada/.test(n)) return "Cicadas";
  if (/cricket|grasshopper|locust|mantis/.test(n)) return "Crickets and mantises";
  return "Other bugs";
}

/** [how to find it, as a sentence, and its filter group] */
function place(c) {
  if (c.sourceSheet === "Sea Creatures") return ["On the sea floor", "Sea floor"];
  const w = c.whereHow;
  const table = c.sourceSheet === "Fish" ? {
    Sea: ["In the sea", "Sea"],
    "Sea (rainy days)": ["In the sea, when it rains", "Sea"],
    River: ["In the river", "River"],
    "River (clifftop)": ["In a clifftop river", "River"],
    "River (mouth)": ["At the river mouth", "River"],
    Pier: ["Off the pier", "Pier"],
    Pond: ["In a pond", "Pond"],
  } : {
    "On trees (any kind)": ["On any tree", "Trees"],
    "On hardwood/cedar trees": ["On hardwood or cedar", "Trees"],
    "On palm trees": ["On palm trees", "Palm trees"],
    "On tree stumps": ["On tree stumps", "Tree stumps"],
    "Shaking trees": ["Shake any tree", "Trees"],
    "Shaking trees (hardwood or cedar only)": ["Shake a hardwood or cedar", "Trees"],
    "Disguised under trees": ["Disguised under trees", "Trees"],
    "Flying near flowers": ["Flying near flowers", "Flying"],
    "Flying near blue/purple/black flowers": ["Flying near blue, purple or black flowers", "Flying"],
    "Flying near water": ["Flying near water", "Flying"],
    "Flying near light sources": ["Flying near lights", "Flying"],
    "Flying near trash (boots, tires, cans, used fountain fireworks) or rotten turnips": ["Flying near trash or rotten turnips", "Flying"],
    Flying: ["Flying anywhere", "Flying"],
    "On flowers": ["On flowers", "Flowers"],
    "On white flowers": ["On white flowers", "Flowers"],
    "On the ground": ["On the ground", "Ground"],
    "Underground (dig where noise is loudest)": ["Dig where it is loudest", "Ground"],
    "Pushing snowballs": ["Pushing snowballs", "Ground"],
    "On rotten turnips or candy": ["On rotten turnips or candy", "Ground"],
    "On villagers": ["Hopping on a villager", "Ground"],
    "On rivers/ponds": ["Skimming rivers and ponds", "Water"],
    "From hitting rocks": ["Hit a rock", "Rocks and shore"],
    "On rocks/bushes": ["On rocks and bushes", "Rocks and shore"],
    "On beach rocks": ["On beach rocks", "Rocks and shore"],
    "Disguised on shoreline": ["Disguised on the shore", "Rocks and shore"],
  };
  if (!table[w]) throw new Error(`No place mapping for "${w}" (${c.name})`);
  return table[w];
}

const out = creatures.map((c) => {
  const [where, spot] = place(c);
  const { north, south } = c.hemispheres;
  return {
    id: slug(c.name),
    kind: KIND[c.sourceSheet],
    num: c.num,
    name: title(c.name),
    family: family(c),
    where,
    spot,
    sell: c.sell,
    shadow: c.shadow ?? null,
    speed: c.movementSpeed ?? null,
    weather: c.weather && c.weather !== "Any weather" ? (c.weather === "Rain only" ? "Only in rain" : "Not in rain") : null,
    // Bit h of hours = out during hour h. Bit m of months = out in month m (1 to 12).
    hours: [mask(north.timeArray), mask(south.timeArray)],
    months: [mask(north.monthsArray), mask(south.monthsArray)],
  };
});
out.sort((a, b) => a.kind.localeCompare(b.kind) || a.num - b.num);

const root = new URL("../", import.meta.url);
await writeFile(new URL("src/critters.json", root), JSON.stringify(out));
console.log(`${out.length} critters`);
if (args.includes("--no-images")) process.exit();

const sets = { icon: ["iconImage", 128], book: ["critterpediaImage", 320] };
for (const dir of Object.keys(sets)) await mkdir(new URL(`public/critters/${dir}/`, root), { recursive: true });

const jobs = creatures.flatMap((c) =>
  Object.entries(sets).map(([dir, [key, size]]) => async () => {
    const res = await fetch(c[key]);
    if (!res.ok) throw new Error(`${res.status} ${c[key]}`);
    const img = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86, alphaQuality: 90 })
      .toBuffer();
    await writeFile(new URL(`public/critters/${dir}/${slug(c.name)}.webp`, root), img);
  }),
);
await Promise.all(Array.from({ length: 12 }, async () => { while (jobs.length) await jobs.pop()(); }));
