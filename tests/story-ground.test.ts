// A story fight's ground (the swarm-faults lane, 2026-12-15). Seed 3 on 9bcf0e1, hour 21: the level 2
// rider ran down chapter 1's pair of wolves at (102, 72), on the edge of the Field of Kings, and was
// killed at (114, 57) by a level 10 balbal of field_stones, risen at dusk 16 m from the pair's circle.
// The gate's overlevel check walks each chapter's marks with the enemy's own sight (a stone's 14 m);
// a fight does not stand on its mark, it runs: here 19 m off the pair's middle.
//
// So: every spawn group a main step calls up for its fight (whenStep, out of a room) keeps every
// group that is there while that chapter runs (any hour; the gate's rules: always-on, after a quest
// already done, behind a flag a step has set, not behind a flag set before it) of an enemy four or
// more levels over the chapter at least CHASE metres plus that enemy's sight from its circle.
// Run: node tests/story-ground.test.ts

import assert from 'node:assert/strict';
import { DATA } from '../src/game/data/index.ts';
import { getPoi } from '../src/world/layout.ts';

/** how far a fight runs from its group's circle (the pair was ridden down 14 m outside its 5 m circle) */
const CHASE = 20;
const OVER = 4;

const order = DATA.mainOrder;
const flagsBy = (upto: number): Set<string> => {
  const f = new Set<string>();
  for (const id of order.slice(0, upto)) for (const s of DATA.quests[id].steps) for (const x of [...(s.setOnStart ?? []), ...(s.setOnDone ?? [])]) f.add(x);
  return f;
};
const at = (g: { poi?: string; x?: number; z?: number }): { x: number; z: number } | null => {
  if (g.poi) {
    const p = getPoi(g.poi);
    return p ? { x: p.x, z: p.z } : null;
  }
  return { x: g.x ?? 0, z: g.z ?? 0 };
};

const faults: string[] = [];
let fights = 0;
for (let ci = 0; ci < order.length; ci++) {
  const q = DATA.quests[order[ci]];
  const before = flagsBy(ci);
  const during = flagsBy(ci + 1);
  for (const f of DATA.spawns) {
    if (f.room || !f.whenStep || f.whenStep.split(':')[0] !== q.id) continue;
    const c = at(f);
    if (!c) continue;
    fights++;
    for (const h of DATA.spawns) {
      if (h === f || h.room) continue;
      if (h.whenStep && h.whenStep.split(':')[0] !== q.id) continue;
      if (h.afterQuest && (order.indexOf(h.afterQuest) < 0 || order.indexOf(h.afterQuest) >= ci)) continue;
      if (h.whenFlag && !during.has(h.whenFlag)) continue;
      if (h.unlessFlag && before.has(h.unlessFlag)) continue;
      const e = DATA.enemies[h.enemy];
      if (!e || e.level < q.level + OVER) continue;
      const p = at(h);
      if (!p) continue;
      const gap = Math.hypot(c.x - p.x, c.z - p.z) - f.radius - h.radius;
      if (gap < CHASE + e.aggro) faults.push(`${f.id} (${f.whenStep}, chapter level ${q.level}): ${h.id} ${h.enemy} L${e.level} ${gap.toFixed(1)} m off, under ${CHASE} + ${e.aggro}`);
    }
  }
}

assert.ok(fights > 10, `saw the story's fights (${fights})`);
assert.deepEqual(faults, [], 'no enemy four levels over a chapter within a chase and its sight of the chapter\'s fight');
console.log(`ok - ${fights} story fights, none within ${CHASE} m and its sight of an enemy ${OVER} levels over its chapter`);
