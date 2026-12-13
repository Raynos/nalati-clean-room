// A shipped build's land, for src/game/shipped-lands.ts (docs/SAVES.md, "A world that changed").
//
// Saves written by a build the players had carry that build's core stamp, and no land of their own. To
// let them keep their place where the land round it has not changed since, the shipped build's land is
// kept by its core stamp. This prints that entry for the build whose tree is at <root>:
//
//   git archive <commit> src tests package.json | tar -x -C <dir>
//   ln -s $PWD/node_modules <dir>/node_modules
//   node tools/saves/land-table.ts <dir>
//
// The heightfield is read from that tree's own world; the tiles are hashed by THIS tree's world-stamp.ts,
// so the entry compares with what this build computes. With <root> this checkout, the line it prints
// must equal Physics.landTiles() packed (tests/world-save.test.ts checks the same).

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { landTiles, packLand } from '../../src/core/world-stamp.ts';

const root = resolve(process.argv[2] ?? '.');
const imp = (p: string): Promise<Record<string, unknown>> => import(pathToFileURL(`${root}/${p}`).href);
const { buildWorld } = (await imp('tests/world-fixture.ts')) as { buildWorld: (tier: string) => Promise<{ physics: unknown }> };
const { GROUP } = (await imp('src/core/physics.ts')) as { GROUP: { TERRAIN: number } };

interface Hf {
  handle: number;
  translation(): { x: number; z: number };
  heightfieldScale(): { x: number; z: number };
  heightfieldNCols(): number;
  heightfieldHeights(): Float32Array;
}
const ph = (await buildWorld('low')).physics as { world: { colliders: { forEach(f: (c: Hf) => void): void } }; entries: Map<number, { group: number }>; stamp(f?: unknown, core?: boolean): string };
let line = '';
ph.world.colliders.forEach((c) => {
  const e = ph.entries.get(c.handle);
  if (!e || !(e.group & GROUP.TERRAIN)) return;
  const t = c.translation(), s = c.heightfieldScale(), m = c.heightfieldNCols() + 1;
  line = packLand(landTiles({ heights: c.heightfieldHeights(), m, minX: t.x - s.x / 2, minZ: t.z - s.z / 2, cell: s.x / (m - 1) }));
});
console.log(`  '${ph.stamp(undefined, true)}': '${line}',`);
