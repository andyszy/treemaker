// Packs plants/*.json and stand-ins.json into src/catalog.ts, so the library works in a browser.
// `node scripts/plants.mjs ../opencities` first copies the newest catalog from there.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const from = process.argv[2];
if (from) {
  const source = join(from, "packages/opencities/src");
  rmSync("plants", { recursive: true });
  cpSync(join(source, "plants"), "plants", { recursive: true });
  cpSync(join(source, "stand-ins.json"), "stand-ins.json");
}
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const plants = readdirSync("plants").filter((f) => f.endsWith(".json")).sort().map((f) => read(join("plants", f)));
writeFileSync("src/catalog.ts", `// Made by scripts/plants.mjs from plants/ and stand-ins.json. Don't edit it here.
import type { Plant } from "./plants.js";

export const LIST: Plant[] = [
${plants.map((p) => `  ${JSON.stringify(p)},`).join("\n")}
];
/** Plants without an entry of their own, by the entry that looks most like them. */
export const STAND_INS: Record<string, string[]> = ${JSON.stringify(read("stand-ins.json"))};
`);
console.log(`${plants.length} plants`);
