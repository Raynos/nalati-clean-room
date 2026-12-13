// The horse's body for a test that makes a Steed or a herd without a browser: the three files of
// public/horse/, read from disk once and handed to the game as its own loader would hand them
// (src/actors/horse-body.ts fetches them; node has no page to fetch from). tests/horse-body.test.ts
// reads the same files itself, because it also compares them byte for byte with the script's.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HORSE_FILES, useHorseFiles } from '../src/actors/horse-body.ts';
import { parseHorseGlb, type HorseGlb } from '../src/actors/horse-glb.ts';

let read: HorseGlb[] | null = null;

/** Read public/horse/ and give it to the game, once; every Steed made after wears it. */
export function horseFromDisk(): HorseGlb[] {
  if (read) return read;
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'horse');
  read = useHorseFiles(HORSE_FILES.map((name) => {
    const bytes = readFileSync(join(dir, name));
    return parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  }));
  return read;
}
