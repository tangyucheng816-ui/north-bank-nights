// North Bank Nights: the hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json beside them with the kit library, so
// the dossier is byte for byte what the scorer rebuilds from the same
// files. MAKEFUN_OUTPUT_DIR stands in for /output outside the grader.
// The copy is sorted and carries no timestamps, so two runs write the
// same bytes.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The gate's caps, as the kit library documents them.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true, mode: 0o755 });
  let copied = 0;
  const names = readdirSync(fromDir).sort();
  for (const name of names) {
    const from = join(fromDir, name);
    const to = join(toDir, name);
    if (statSync(from).isDirectory()) {
      copied += copyTree(from, to);
    } else {
      copyFileSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

function handIn(): void {
  for (const part of ['game', 'screenshots']) {
    const source = join(repoDir, part);
    if (!existsSync(source)) {
      throw new Error(`missing ${part}/ beside main.ts`);
    }
  }
  mkdirSync(outputDir, { recursive: true, mode: 0o755 });
  const gameFiles = copyTree(join(repoDir, 'game'), join(outputDir, 'game'));
  const shots = copyTree(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier, { mode: 0o644 });
  console.log(
    `handed in ${gameFiles} game files, ${shots} screenshots, ` +
    `dossier.json ${dossier.length} bytes -> ${outputDir}`,
  );
}

handIn();
