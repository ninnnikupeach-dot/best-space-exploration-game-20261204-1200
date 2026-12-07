/**
 * Hand-in program for DRIFTLINE SURVEY.
 *
 * Copies game/ and screenshots/ into the output directory, then writes
 * dossier.json via vendor/makefun-game.ts.
 *
 * Run:
 *   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
 */

import { writeFileSync } from "node:fs";
import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

await mkdir(outDir, { recursive: true });
await cp(path.join(root, "game"), path.join(outDir, "game"), { recursive: true });
await cp(path.join(root, "screenshots"), path.join(outDir, "screenshots"), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = await buildDossier(outDir, caps);
  writeFileSync(path.join(outDir, "dossier.json"), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exit(1);
  }
  throw err;
}
