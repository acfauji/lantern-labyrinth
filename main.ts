// Lantern Labyrinth's entrypoint (Node 22, standard library only). It hands in the
// static game in game/ and the screenshots the maker took of it: it mirrors both
// into the output directory and writes dossier.json there with the vendored
// make.fun library, then prints a short manifest so a local run shows what it sent.
//
// Run it locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`;
// in the grader /output stands in for the same directory.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, copied from its gate description: the text cap shapes the
// dossier; the rest refuse an entry the scorer would refuse, locally and early.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: Math.min(4, DOSSIER_MAX_IMAGES), max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

function requireDir(path: string, what: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    console.error(`main.ts: ${what} is missing at ${path}`);
    process.exit(1);
  }
}

/** Copy a directory tree into the output, returning how many files it held. */
function mirror(source: string, target: string): number {
  cpSync(source, target, { recursive: true });
  let files = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else files += 1;
    }
  };
  walk(target);
  return files;
}

requireDir(join(ROOT, 'game'), 'game/');
requireDir(join(ROOT, 'screenshots'), 'screenshots/');
mkdirSync(OUTPUT, { recursive: true });

if (existsSync(join(OUTPUT, 'game'))) cpSync(join(OUTPUT, 'game'), join(OUTPUT, 'game'), { recursive: true, force: true });
const gameFiles = mirror(join(ROOT, 'game'), join(OUTPUT, 'game'));
const shotFiles = mirror(join(ROOT, 'screenshots'), join(OUTPUT, 'screenshots'));

if (statSync(join(OUTPUT, 'game', 'index.html')).size > INDEX_HTML_MAX_BYTES) {
  console.error('main.ts: game/index.html is over the scorer\'s 1 MiB cap');
  process.exit(1);
}

try {
  const dossier = buildDossier(OUTPUT, CAPS);
  if (dossier.byteLength > DOSSIER_MAX_BYTES) {
    console.error(`main.ts: dossier.json is ${dossier.byteLength} bytes, over the cap`);
    process.exit(1);
  }
  writeFileSync(join(OUTPUT, 'dossier.json'), dossier);
  console.log(`main.ts: handed in ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.byteLength} bytes -> ${OUTPUT}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: buildDossier refused the entry: ${error.message}`);
  process.exit(1);
}
