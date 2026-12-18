// Hand-in program for Kite & Cannon: copy game/ and screenshots/ from beside
// this file into the output directory and write the dossier the gate expects.
// Paths resolve from this script's own location, never the working directory,
// so the grader can run it from anywhere.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outDir, { recursive: true });
for (const part of ["game", "screenshots"]) {
  cpSync(join(here, part), join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log(`Kite & Cannon handed in: game/, screenshots/, dossier.json (${dossier.length} bytes) -> ${outDir}`);
