// Twin Worlds — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus three ES
// modules, no build step, no network). This program is the courier: it copies
// game/ and screenshots/ next to itself into the output directory and writes
// dossier.json with the vendored make.fun library, so the dossier the judge
// reads is byte for byte what the scorer rebuilds from the same files.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The bounty's caps: 3-4 screenshots of at most 256 KiB, game/ within the
// entry budget, dossier text capped so the judge's copy stays readable.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): number {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`${name}/ is missing beside main.ts`);
  cpSync(from, join(out, name), { recursive: true });
  let files = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else if (entry.isFile()) files++;
    }
  };
  walk(from);
  return files;
}

mkdirSync(out, { recursive: true });
const gameFiles = copyTree('game');
const shotFiles = copyTree('screenshots');
if (shotFiles < 3 || shotFiles > 4)
  console.error(`warning: screenshots/ holds ${shotFiles} files; the bounty wants 3 or 4`);

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).sort();
  const shotSummary = shots
    .map((name) => `${name} (${Math.round(statSync(join(out, 'screenshots', name)).size / 1024)} KiB)`)
    .join(', ');
  console.log(`Twin Worlds handed in: ${gameFiles} game files, ${shotFiles} screenshots [${shotSummary}]`);
  console.log(`dossier.json written (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: dossier refused — ${err.message}`);
  console.error('Fix the named file, then re-run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts');
  process.exitCode = 1;
}
