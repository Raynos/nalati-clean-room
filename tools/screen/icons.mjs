#!/usr/bin/env node
// Every item's own icon on one page, by name (order 4.7; src/ui/item-icons.ts).
//   node tools/screen/icons.mjs <file.html>
import { writeFileSync } from 'node:fs';
import { ITEMS } from '../../src/game/data/items.ts';
import { itemIcon } from '../../src/ui/item-icons.ts';

const items = Object.values(ITEMS);
const out = process.argv[2];
const cells = items.map((it) => `<figure><div class="c">${itemIcon(it)}</div><figcaption>${it.name}</figcaption></figure>`).join('');
writeFileSync(out, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px;background:#131935;color:#f8f1df;font:600 10px/1.2 Optima,Avenir Next,sans-serif;display:grid;grid-template-columns:repeat(12,1fr);gap:10px}
figure{margin:0;text-align:center}.c{aspect-ratio:1;display:grid;place-items:center;border:1px solid rgba(230,199,128,.35);background:rgba(248,241,223,.035)}
svg{width:78%;height:78%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}figcaption{margin-top:5px;height:24px;overflow:hidden}</style>${cells}`);
console.log(`${items.length} icons: ${out}`);
