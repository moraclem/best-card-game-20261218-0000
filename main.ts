// Hand-in program: copies game/ + screenshots/ to the output directory and
// writes dossier.json with the kit library. Paths resolve from this file, so
// the grader may run it from any working directory.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const rootDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

export function handInGame(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(rootDir, "game"), join(outDir, "game"), { recursive: true });
  cpSync(join(rootDir, "screenshots"), join(outDir, "screenshots"), { recursive: true });
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log(`handed in Orbital Dockyard to ${outDir} (${dossier.length} dossier bytes)`);
}

handInGame();
