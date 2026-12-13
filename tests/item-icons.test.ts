// Order 4.7: an icon of its own for every one of the hundred and six items (102, and 5.12a's four herbs and berries)
// (src/ui/item-icons.ts). Each is drawn, and no two may be alike: not the same
// markup, and not the same family in the same colours with the same sign.
// The board of all of them: node tools/screen/icons.mjs <file.html>.
// Run: node tests/item-icons.test.ts

import assert from 'node:assert/strict';
import { ITEMS } from '../src/game/data/items.ts';
import { itemColours, itemIcon } from '../src/ui/item-icons.ts';

const items = Object.values(ITEMS);
// 106, and order 8.8's three pieces of the last band (jav_forty, hat_forty, boots_forty)
assert.equal(items.length, 109, `the valley has ${items.length} items, not 109`);

const seen = new Map<string, string>();
for (const it of items) {
  const svg = itemIcon(it);
  assert.ok(svg.startsWith('<svg') && svg.includes('<path'), `${it.id}: no drawing`);
  const was = seen.get(svg);
  assert.ok(!was, `${it.id} is drawn the same as ${was}`);
  seen.set(svg, it.id);
}

// alike to the eye: the same family, colours within a step of each other, the same sign, and both trophies (framed) or neither
const near = (a: number, b: number): boolean => [16, 8, 0].every((s) => Math.abs(((a >> s) & 255) - ((b >> s) & 255)) < 40);
const sign = (svg: string): string => /class="sg" d="([^"]+)"/.exec(svg)?.[1] ?? '';
const alike: string[] = [];
for (let i = 0; i < items.length; i++) {
  for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.icon !== b.icon || (a.kind === 'trophy') !== (b.kind === 'trophy')) continue;
    const [am, as] = itemColours(a), [bm, bs] = itemColours(b);
    if (near(am, bm) && near(as, bs) && sign(itemIcon(a)) === sign(itemIcon(b))) alike.push(`${a.id} and ${b.id}`);
  }
}
assert.deepEqual(alike, [], 'alike to the eye: ' + alike.join('; '));

console.log(`item-icons: ${items.length} items, ${seen.size} icons, none alike`);
