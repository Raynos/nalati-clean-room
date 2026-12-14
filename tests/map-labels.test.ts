// The map's place names (Gate 4, B20): on the map "ngri's Table" and "The Running Ground" were cut at the right
// edge, and "Horse Master's Yurts" and "Aq Bulaq Camp" lay under other places' marks. Every named place of the
// valley, all found, on a phone's map (its canvas 330 px across at two pixels to the point, as menus.ts draws it):
//   - every name is inside the map;
//   - no name lies over another;
//   - no name lies over a place's mark, the rider's arrow or the step's diamond.
// Run: node tests/map-labels.test.ts

import assert from 'node:assert/strict';
import { around, placeLabels, type Box } from '../src/ui/map-labels.ts';
import { POIS } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const meets = (a: Box, b: Box): boolean => a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.y0 < b.y1 - 0.01 && a.y1 > b.y0 + 0.01;

/** the places found in the shot b20-map-1 (Gate 4) */
const FOUND = ["Tengri's Table", "Horse-Master's Yurt", 'The Running Ground', "Eagle Hunter's Hut", 'Panlong Valley', 'Rim of the Sky', 'Snow Lotus Valley',
  'Crossroads Cairn', 'Wolf Meadows', 'Field of Kings', 'Aq Bulaq Camp', 'Kokpar Field', 'Künes Bridge', 'The Ford'];

/** the map as menus.ts drawMapBody lays it out: u px to the point, the world's 500 m across W px */
function layout(W: number, u: number, rider: { x: number; z: number }, step: { x: number; z: number } | null, only?: readonly string[]) {
  const k = W / 500;
  const marks: Box[] = [around((rider.x + 250) * k, (rider.z + 250) * k, 9 * u)];
  if (step) marks.push(around((step.x + 250) * k, (step.z + 250) * k, 8 * u));
  const names: Array<{ text: string; x: number; y: number; first: boolean }> = [];
  for (const p of POIS) {
    if (p.kind === 'entrance') continue;
    // (in the shot the dots without a name were people's and camps' small places: all kept as marks)
    if (only && !only.includes(p.name) && (p.r >= 8 || p.kind === 'camp' || p.kind === 'vista')) continue;
    const x = (p.x + 250) * k, y = (p.z + 250) * k;
    marks.push(around(x, y, 4 * u));
    if (p.r >= 8 || p.kind === 'camp' || p.kind === 'vista') names.push({ text: p.name, x, y, first: p.kind === 'camp' });
  }
  names.sort((a, b) => Number(b.first) - Number(a.first));
  // 10.5 pt Avenir's mean advance is about 0.56 of its size
  const items = names.map((n) => ({ x: n.x, y: n.y, r: 3 * u, w: n.text.length * 10.5 * 0.56 * u + 2 * u, h: 12.5 * u }));
  return { names, marks, spots: placeLabels(items, W, marks, 2 * u, 2 * u) };
}

/** inside, over no other name; how many lie over a mark, and how many were left off */
function judge(W: number, L: ReturnType<typeof layout>): { over: string[]; off: string[] } {
  const { names, marks, spots } = L;
  const over: string[] = [], off: string[] = [];
  for (const [i, b] of spots.entries()) {
    if (!b) {
      off.push(names[i].text);
      continue;
    }
    assert.ok(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= W && b.y1 <= W, `"${names[i].text}" past the edge: ${JSON.stringify(b)}`);
    for (let j = 0; j < i; j++) {
      const o = spots[j];
      assert.ok(!o || !meets(b, o), `"${names[i].text}" over "${names[j].text}"`);
    }
    // under a mark: more than a tenth of the name's box covered (a corner touching a dot leaves the name read)
    const area = (b.x1 - b.x0) * (b.y1 - b.y0);
    const hid = marks.reduce((s, m) => s + Math.max(0, Math.min(b.x1, m.x1) - Math.max(b.x0, m.x0)) * Math.max(0, Math.min(b.y1, m.y1) - Math.max(b.y0, m.y0)), 0);
    if (hid > area * 0.1) over.push(`${names[i].text} (${Math.round((hid / area) * 100)}%)`);
  }
  return { over, off };
}

test('the places found in the gate\'s shot: every name whole, inside the map, over no name and no mark', () => {
  const W = 660, u = 2;
  // the rider at Tengri's Table's corner and the step's diamond in the north-west, as in the shot b20-map-1
  const L = layout(W, u, { x: 186, z: -183 }, { x: -129, z: -174 }, FOUND);
  assert.equal(L.names.length, FOUND.length, `${L.names.map((n) => n.text).join(', ')}`);
  const { over, off } = judge(W, L);
  assert.deepEqual(off, [], 'left off');
  assert.deepEqual(over, [], 'over a mark');
  return `${L.names.length} names, ${L.marks.length} marks, on a ${W} px map`;
});

test('every place of the valley found: no name over another or past the edge; the crowded few left off', () => {
  const W = 660, u = 2;
  const L = layout(W, u, { x: 0, z: 0 }, { x: -129, z: -174 });
  const { over, off } = judge(W, L);
  assert.ok(off.length <= Math.ceil(L.names.length * 0.15), `${off.length} of ${L.names.length} left off: ${off.join(', ')}`);
  // the camps are placed first: none is left off
  for (const [i, n] of L.names.entries()) if (n.first) assert.ok(L.spots[i], `the camp "${n.text}" left off`);
  return `${L.names.length - off.length} of ${L.names.length} drawn (${off.join(', ') || 'none'} left off), ${over.length} touching a mark`;
});

test('a name at the very edge is pulled inside, not cut', () => {
  const [b] = placeLabels([{ x: 298, y: 150, r: 3, w: 80, h: 12 }], 300, []);
  assert.ok(b && b.x1 <= 300 && b.x0 >= 0);
  const [c] = placeLabels([{ x: 150, y: 1, r: 3, w: 40, h: 12 }], 300, []);
  assert.ok(c && c.y0 >= 0, 'not over the top edge');
});

test('two places side by side: the second name goes round the first', () => {
  const s = placeLabels([{ x: 100, y: 100, r: 3, w: 80, h: 12 }, { x: 110, y: 102, r: 3, w: 80, h: 12 }], 300, [around(100, 100, 4), around(110, 102, 4)]);
  assert.ok(s[0] && s[1] && !meets(s[0], s[1]));
});

console.log(`map-labels: ${passed} passed`);
