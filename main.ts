// main.ts — the entry program for Cinder & Gale (best-two-player-fighting-game-20261129-1200).
//
// It hands the game in: copies game/ and screenshots/ from this repository
// into the output directory and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts, using the bounty gate's caps.
// It runs on Node 22 (type stripping) with the standard library only, no
// network, and both runs write the same bytes: files are copied in sorted
// path order and the dossier is a deterministic function of those files.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

// The gate's caps for this bounty (RULES.txt: The gate / The dossier).
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function main(): void {
  const repoRoot = resolve(import.meta.dirname ?? '.');
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) fail('game/ is missing from the repository');
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) fail('screenshots/ is missing from the repository');

  // The output directory is a mount point in the grader: clear only its
  // contents, never the directory itself.
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirNames(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }

  mkdirSync(join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  cpSync(gameDir, join(outDir, 'game'), { recursive: true, dereference: false });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true, dereference: false });

  const dossier = buildDossier(outDir, DOSSIER_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const shotCount = readdirNames(join(outDir, 'screenshots')).length;
  console.log(`main.ts: wrote ${join(outDir, 'game')} + ${shotCount} screenshots + dossier.json (${dossier.length} bytes)`);
}

function readdirNames(dir: string): string[] {
  // Sorted so both runs behave identically even on odd filesystems.
  return readdirSync(dir).sort();
}

main();
