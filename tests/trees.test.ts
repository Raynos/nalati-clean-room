// The zone's trees (docs/REMASTER-ZONE.md, thing 3): the files in public/flora/ that tools/flora/build.py writes and
// src/world/trees.ts draws. This test reads them as the game does and fails when:
//   - a level's file does not hold all six kinds, or a tree is not one unit tall on its foot, or its crown is not
//     where its header says;
//   - a tree is thin again: a poplar's crown under a third of its height across, its bole under a forty-fifth of
//     its height in radius, or a spruce's crown under a fifth across;
//   - a level costs more than it may: the far one more than 80 triangles a tree, the middle more than 1,300, the
//     near more than 9,000;
//   - what the title waits for grows (the load budget, docs/FEEL.md): the far level's file over 20 KB, or a phone's
//     four colour maps over 300 KB together;
//   - a map the game asks for by name is not there.
// Run: node tests/trees.test.ts

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TREE_KINDS, parseTrees } from '../src/world/trees.ts';

const FLORA = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'flora');
const read = (name: string): ReturnType<typeof parseTrees> => {
  const b = readFileSync(join(FLORA, name));
  return parseTrees(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const FILES = ['trees-near.bin', 'trees-mid.bin', 'trees-far.bin'];
const MOST = [9000, 1300, 80];

test('each level is one file of all six kinds, each tree one unit tall on its foot', () => {
  FILES.forEach((file, level) => {
    const got = read(file);
    assert.equal(got.level, level, `${file} says which level it is`);
    assert.deepEqual(got.trees.map((t) => t.head.kind).sort(), [...TREE_KINDS].sort(), `${file} holds every kind`);
    for (const { head, build } of got.trees) {
      assert.ok(build.leaf, `${head.kind} level ${level} has leaves`);
      assert.equal(!!build.wood, level === 0, `${head.kind} level ${level}: wood in its bark is the near level's`);
      assert.ok(build.tris > 0 && build.tris <= MOST[level], `${head.kind} level ${level} is ${build.tris} triangles (at most ${MOST[level]})`);
      let lo = Infinity;
      let hi = -Infinity;
      let wide = 0;
      for (const g of [build.wood, build.leaf]) {
        if (!g) continue;
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          lo = Math.min(lo, p.getY(i));
          hi = Math.max(hi, p.getY(i));
          wide = Math.max(wide, Math.hypot(p.getX(i), p.getZ(i)));
        }
        const n = g.getAttribute('normal');
        for (let i = 0; i < n.count; i += 7) {
          const len = Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
          assert.ok(len > 0.9 && len < 1.1, `${head.kind} level ${level}: a normal of length ${len.toFixed(2)}`);
        }
        assert.ok(g.index && g.index.count % 3 === 0, 'whole triangles');
      }
      // (a spruce's lowest boughs hang past its foot, into the slope it stands on)
      assert.ok(lo > -0.12 && lo < 0.03, `${head.kind} level ${level} stands on its foot (lowest ${lo.toFixed(3)})`);
      // (the topmost sprays stand over the last limb: the elm's by a quarter, on its middle level's bigger cards)
      // (and the far level's cards have room over the picture)
      assert.ok(hi > 0.9 && hi < (level === 2 ? 1.5 : 1.3), `${head.kind} level ${level} is one unit tall (${hi.toFixed(3)})`);
      // (the near tree's sprays reach past its limbs' ends; the far tree is cards with room round the picture)
      if (level === 0) assert.ok(wide > head.crown_radius * 0.8 && wide < head.crown_radius * 1.9, `${head.kind} level ${level} is ${wide.toFixed(2)} wide for a crown of ${head.crown_radius.toFixed(2)}`);
    }
  });
});

test('no tree is thin: a poplar is broad on a thick bole, a spruce is a dense spire', () => {
  for (const { head } of read('trees-far.bin').trees) {
    const across = head.crown_radius * 2;
    if (head.atlas === 'conifer') {
      assert.ok(across > 0.2 && across < 0.4, `${head.kind}: crown ${across.toFixed(2)} of its height across`);
    } else {
      assert.ok(across > 0.33, `${head.kind}: crown ${across.toFixed(2)} of its height across`);
      assert.ok(head.trunk_radius > 1 / 45, `${head.kind}: bole ${head.trunk_radius.toFixed(3)} of its height in radius`);
    }
  }
});

test('the title waits for little: the far level and a phone\'s colour maps', () => {
  const kb = (n: string): number => readFileSync(join(FLORA, n)).length / 1024;
  assert.ok(kb('trees-far.bin') < 20, `trees-far.bin is ${kb('trees-far.bin').toFixed(0)} KB`);
  const phone = ['broadleaf_base-1k.webp', 'conifer_base-1k.webp', 'bark_poplar_base-s.webp', 'bark_spruce_base-s.webp'];
  const sum = phone.reduce((s, n) => s + kb(n), 0);
  assert.ok(sum < 300, `a phone's colour maps are ${sum.toFixed(0)} KB`);
});

test('every map the game asks for is there', () => {
  for (const n of ['broadleaf', 'conifer', 'bark_poplar', 'bark_spruce']) {
    for (const s of ['_base', '_nrm', n.startsWith('bark') ? '_base-s' : '_base-1k']) assert.ok(existsSync(join(FLORA, `${n}${s}.webp`)), `${n}${s}.webp`);
  }
});

console.log(`\n${passed} trees tests passed`);
