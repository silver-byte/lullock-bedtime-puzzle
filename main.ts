// Lullock build: copy game/ and screenshots/ beside this file to the output
// directory and write dossier.json there via the kit's buildDossier.
// Run directly with Node 22: `node main.ts`.
import { mkdirSync, cpSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });

  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  if (existsSync(gameDir)) cpSync(gameDir, join(out, 'game'), { recursive: true });
  if (existsSync(shotsDir)) cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exit(1);
  } else {
    throw err;
  }
}