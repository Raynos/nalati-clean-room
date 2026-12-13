// Order 2.12: the judge of whose health is whose in a fight
// (tools/screen/whose.mjs), on the brass HUD as the reviewers saw it and as
// it is now. The screens' replay runs the same judge on the game in every
// view (node tools/screen/screen.mjs replay).
// Run: node tests/screen-whose.test.ts

import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

type Box = [number, number, number, number];
interface Side { bar: Box | null; label: string; labelBox: Box | null }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { judgeWhose, gap, APART } = (await import(join(root, 'tools/screen/whose.mjs'))) as {
  judgeWhose(o: { me: Side; foe: Side }): { ok: boolean; line: string };
  gap(a: Box, b: Box): number;
  APART: number;
};

const wolf: Side = { bar: [70, 38, 332, 41], label: 'Steppe Wolf', labelBox: [128, 16, 262, 31] };

// the boxes' gap
assert.equal(gap([0, 0, 10, 10], [5, 5, 20, 20]), 0);
assert.equal(gap([0, 0, 10, 10], [10, 30, 20, 40]), 20);
assert.equal(gap([0, 0, 10, 10], [13, 14, 20, 20]), 5);

// brass as the reviewers saw it (docs/look/screen/layout-2/fight-p.jpg): the rider's bar, unnamed, hung 25 px under the wolf's
{
  const r = judgeWhose({ me: { bar: [101, 66, 301, 69], label: '', labelBox: null }, foe: wolf });
  assert.equal(r.ok, false, r.line);
  assert.ok(/the rider's health has no label/.test(r.line), r.line);
  assert.ok(new RegExp(`under ${APART}`).test(r.line), r.line);
}
// named, but still stacked under the wolf's
{
  const r = judgeWhose({ me: { bar: [101, 70, 301, 75], label: 'Rider of Aq Bulaq', labelBox: [101, 56, 240, 65] }, foe: wolf });
  assert.equal(r.ok, false, r.line);
  assert.ok(/px apart, under/.test(r.line), r.line);
}
// apart, but unnamed
{
  const r = judgeWhose({ me: { bar: [18, 600, 218, 605], label: '', labelBox: null }, foe: wolf });
  assert.equal(r.ok, false, r.line);
}
// a label nearer the other bar than its own
{
  const r = judgeWhose({ me: { bar: [18, 600, 218, 605], label: 'Rider of Aq Bulaq', labelBox: [100, 44, 240, 53] }, foe: wolf });
  assert.equal(r.ok, false, r.line);
  assert.ok(/nearer the other bar/.test(r.line), r.line);
}
// no enemy's bar, or no rider's
assert.equal(judgeWhose({ me: { bar: [18, 600, 218, 605], label: 'Rider of Aq Bulaq', labelBox: [18, 586, 160, 595] }, foe: { bar: null, label: '', labelBox: null } }).ok, false);
assert.equal(judgeWhose({ me: { bar: null, label: '', labelBox: null }, foe: wolf }).ok, false);

// brass now: the rider's plate low on the left with his name over it; the wolf's at the top centre with its own
{
  const r = judgeWhose({ me: { bar: [18, 600, 218, 605], label: 'Rider of Aq Bulaq', labelBox: [18, 586, 160, 595] }, foe: wolf });
  assert.equal(r.ok, true, r.line);
  assert.ok(/^whose health is whose: the rider's under "Rider of Aq Bulaq"/.test(r.line), r.line);
}

console.log('screen-whose: ok');
