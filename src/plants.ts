// From OpenCities, builder/plants.mjs. Copyright (c) 2026 William Zhu and OpenCities contributors, MIT.
/** The catalog: what each plant is, what lists call it, and how it looks. There is one small file for each in `plants/`. */
import { LIST, STAND_INS } from "./catalog.js";
import { type Form, RED, ROUND, type Shape, SHAPES, USUAL } from "./shapes.js";

export type Plant = {
  id: string; name: string; scientific: string;
  /** The wider entry this one belongs to. It takes what it doesn't say from there. */
  parent?: string;
  alsoCalled?: string[]; shape?: Shape; leaves?: "green" | "red";
};
export type Found = Plant & { shape: Shape; leaves: "green" | "red"; form?: Form };

/** First words of rows that name no plant. */
const NOTHING = /^(unknown|other|non?|not|vacant|tree|n)$/;

/** A name as lists write it, without marks, ranks and the common name after a dash: "Prunus x yedoensis - Yoshino cherry" is "prunus yedoensis". */
export const plain = (name?: string | null) => (name ?? "").toLowerCase().split(" - ")[0].replace(/×/g, " x ").replace(/['‘’"().,]/g, " ").replace(/\b(x|var|subsp|ssp|f|cv|species|sp|spp)\b/g, " ").replace(/\s+/g, " ").trim();

/** Every entry by its id, as its file has it. */
export const PLANTS = new Map(LIST.map((p) => [p.id, p]));
export { STAND_INS };
const namesOf = (p: Plant) => [p.scientific, ...(p.alsoCalled ?? [])], byName = new Map(LIST.flatMap((p) => namesOf(p).map((n) => [plain(n), p] as const)));
const borrowed = new Map(Object.entries(STAND_INS).flatMap(([like, names]) => names.map((n) => [plain(n), PLANTS.get(like)!] as const)));
const genera = [...new Set([...byName.keys(), ...borrowed.keys()].map((n) => n.split(" ")[0]))].filter((n) => n.length > 5), spelled = new Map<string, string | undefined>();

/** Whether two words differ by one letter too many, missing or wrong, or by two neighbors in the wrong order. */
function slip(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
  return (x.length <= 1 && y.length <= 1) || (x.length === 2 && x === y[1] + y[0]);
}
/** The genus a list meant by a misspelled first word, such as "Patanus", when only one is that close. */
function meant(word: string) {
  if (!spelled.has(word)) { const near = word.length > 5 ? genera.filter((g) => g[0] === word[0] && slip(word, g)) : []; spelled.set(word, near.length === 1 ? near[0] : undefined); }
  return spelled.get(word);
}

/** What an entry says itself, or else its nearest parent that says it. It never looks at the same parent twice. */
export function from<K extends keyof Plant>(plant: Plant, field: K, plants = PLANTS): Plant[K] | undefined {
  const seen = new Set<Plant>();
  for (let p: Plant | undefined = plant; p && !seen.has(p); p = plants.get(p.parent ?? "")) { if (p[field]) return p[field]; seen.add(p); }
  return undefined;
}

/** How the conifers of each genus hold their branches. The rest hang like a cedar's. */
const PINES = ["pinus", "sciadopitys", "araucaria"], FIRS = ["abies", "picea", "pseudotsuga", "pseudolarix", "larix", "cunninghamia"];
function formFor(plant: Plant): Form | undefined {
  if (from(plant, "shape") !== "cone" || plant.id === "conifer") return undefined;
  const line = [plant.id, plant.parent ?? ""].map((id) => id.split("-")[0]);
  return line.some((g) => PINES.includes(g)) ? "pine" : line.some((g) => FIRS.includes(g)) ? "fir" : "cedar";
}
const dressed = (plant: Plant): Found => ({ ...plant, shape: from(plant, "shape") ?? "round", leaves: from(plant, "leaves") ?? "green", form: formFor(plant) });

/** An entry by its id, such as "olea", with the looks it takes from its parents. */
export const plantBy = (id: string): Found | null => { const p = PLANTS.get(id); return p ? dressed(p) : null; };

/** The most exact entry for a name, with the shape and leaves it takes from its parents, or null when the catalog has none. "Fagus sylvatica 'Purpurea Pendula'" is found as "Fagus sylvatica 'Purpurea'".
 * A plant without an entry gets the one that stands in for it, and a misspelled genus the one it means. */
export function plantOf(name?: string | null): Found | null {
  const all = plain(name).split(" "), genus = meant(all[0]);
  if (genus && genus !== all[0] && !genera.includes(all[0])) all[0] = genus;
  for (let words = all; words.length; words = words.slice(0, -1)) {
    const key = words.join(" "), plant = byName.get(key) ?? borrowed.get(key);
    if (plant) return dressed(plant);
  }
  return null;
}

/** Where a plant's shape is in SHAPES. A round tree with red leaves has its own. */
export const shapeNumber = (plant: { shape: Shape; leaves?: "green" | "red" }) => plant.leaves === "red" && plant.shape === "round" ? RED : SHAPES.indexOf(plant.shape);

/** Where a name's shape is in SHAPES. A plant that the catalog doesn't have is a round tree, and a row without a plant is the place's usual one. */
export function shapeOf(name?: string | null) {
  const plant = plantOf(name);
  if (plant) return shapeNumber(plant);
  const first = plain(name).match(/^[a-z]+/)?.[0];
  return !first || NOTHING.test(first) ? USUAL : ROUND;
}
