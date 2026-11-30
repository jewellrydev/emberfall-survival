// Emberfall Vale — entry handoff.
// Copies the playable game and its screenshots into the output directory,
// then asks the vendored make.fun library to write the dossier that the
// scorer will compare against its own. Exits 0 quickly on success; on a
// refusal it prints every problem found and exits 1.

import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isPng(bytes: Buffer): boolean {
  return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
}

function isJpeg(bytes: Buffer): boolean {
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

// Walk game/ once, counting entries and bytes and noting the longest path.
function walkGame(dir: string, rel: string, tally: { entries: number; bytes: number; longest: number }): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    tally.entries += 1;
    tally.longest = Math.max(tally.longest, Buffer.byteLength(childRel, 'utf8'));
    if (entry.isDirectory()) {
      walkGame(join(dir, entry.name), childRel, tally);
    } else if (entry.isFile()) {
      tally.bytes += lstatSync(join(dir, entry.name)).size;
    }
  }
}

// A plain-language report of everything that makes this entry unhandable,
// so a failure tells the builder exactly what to fix.
function refusalReport(err: DossierError): string[] {
  const lines = [`refused: ${err.message}`];
  const gameDir = join(here, 'game');
  const tally = { entries: 0, bytes: 0, longest: 0 };
  try {
    walkGame(gameDir, '', tally);
    lines.push(`game/: ${tally.entries} entries, ${tally.bytes} bytes, longest path ${tally.longest} bytes`);
    if (tally.entries > (caps.game_max_files ?? Infinity)) lines.push(`game/ holds ${tally.entries} entries, over the ${caps.game_max_files} allowed`);
    if (tally.bytes > (caps.game_max_bytes ?? Infinity)) lines.push(`game/ totals ${tally.bytes} bytes, over the ${caps.game_max_bytes} allowed`);
    if (tally.longest > GAME_PATH_MAX_BYTES) lines.push(`a game path is ${tally.longest} bytes, over the ${GAME_PATH_MAX_BYTES} allowed`);
  } catch (e) {
    lines.push(`game/ cannot be walked (${(e as Error).message})`);
  }
  const indexPath = join(gameDir, 'index.html');
  try {
    const size = lstatSync(indexPath).size;
    lines.push(`game/index.html: ${size} bytes`);
    if (size > INDEX_HTML_MAX_BYTES) lines.push(`game/index.html is ${size} bytes, over the ${INDEX_HTML_MAX_BYTES} allowed`);
  } catch {
    lines.push('game/index.html is missing');
  }
  const shotsDir = join(here, 'screenshots');
  try {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => e.name)
      .sort();
    lines.push(`screenshots/: ${names.length} files (${names.join(', ') || 'none'})`);
    if (names.length < 1 || names.length > (caps.screenshots?.max ?? DOSSIER_MAX_IMAGES)) {
      lines.push(`screenshots/ must hold 1 to ${caps.screenshots?.max ?? DOSSIER_MAX_IMAGES} images`);
    }
    for (const name of names) {
      if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith('.') || name.startsWith('-')) {
        lines.push(`screenshots/${name}: invalid name (letters, digits, . _ -, 1-128 chars)`);
        continue;
      }
      const bytes = readFileSync(join(shotsDir, name));
      if (bytes.length > (caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES)) {
        lines.push(`screenshots/${name} is ${bytes.length} bytes, over the ${caps.screenshots?.max_bytes} allowed`);
      }
      if (!isPng(bytes) && !isJpeg(bytes)) {
        lines.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  } catch (e) {
    lines.push(`screenshots/ cannot be read (${(e as Error).message})`);
  }
  return lines;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    for (const line of refusalReport(err)) console.error(line);
    process.exit(1);
  }
  throw err;
}
