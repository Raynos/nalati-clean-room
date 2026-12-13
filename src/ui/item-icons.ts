// An icon of its own for each of the hundred and six items (order 4.7; 5.12a's four herbs and berries).
// Drawn in code, on the 24-unit grid of the hand-drawn family (icons.ts):
// the family's line over a fill in the item's own colours (a weapon's metal,
// wood and wrap from its gear look, src/actors/gear.ts; anything else from
// the words of its name), and in the top corner a small sign of what sets it
// apart (the moon of the moon sabre, the forty of the forty's bow, the wolf's
// ears of the wolf hat). A test (tests/item-icons.test.ts) draws all of them
// and fails when any two are alike.

import type { ItemDef } from '../game/contract.ts';
import { gearLook } from '../actors/gear.ts';
import { hasIcon } from './icons.ts';

const hex = (c: number): string => '#' + c.toString(16).padStart(6, '0');

/** each family's shape to fill (closed, under its line) and its line (as icons.ts draws it) */
const FAMILY: Record<string, { fill: string; line: string; detail?: string }> = {
  sabre: { fill: 'M6.700 17.300c5-2.600 9.600-7 11.800-13.300 0 6.800-3.600 11.800-9.600 15.500z', line: 'M4.500 19.500l2.200-2.200M6.700 17.300c5-2.600 9.600-7 11.800-13.300 0 6.800-3.600 11.800-9.600 15.500M5.600 14.900l3.600 3.600M3.600 20.400l1.400-1.400', detail: 'M3.600 20.400l1.400-1.400' },
  spear: { fill: 'M20.500 3.500l-1.200 5.200-4-4z', line: 'M4 20L16.200 7.800M20.500 3.500l-1.200 5.200-4-4zM7.500 13.500l3 3', detail: 'M4 20L12 12' },
  axe: { fill: 'M12.600 6.400c2.600-2.600 6-2.900 8-1.400-.600 3-2.200 5.600-5 7.200z', line: 'M5 20L15.500 9.500M12.600 6.400c2.600-2.600 6-2.900 8-1.400-.600 3-2.200 5.600-5 7.200zM13.400 11.600l-1.700-1.700', detail: 'M5 20l5-5' },
  bow: { fill: 'M6 3.500c7 1.600 12.500 7 14.500 14.500L6 3.500z', line: 'M6 3.500c7 1.600 12.500 7 14.500 14.500M6 3.500l14.500 14.500M4 20L15.600 8.400M4 20l.600-3.200M4 20l3.200-.600', detail: 'M13 6.300l1.400 1.400' },
  javelin: { fill: 'M20.500 3.500l-1.600 4.600-3-3z', line: 'M3.500 20.500L17 7M20.500 3.500l-1.600 4.600-3-3zM6.200 14.600l1 3.200 3.200 1M9.400 11.400l1 3.200', detail: 'M6.200 14.600l1 3.200 3.200 1' },
  coat: { fill: 'M9 3.800l3 2.400 3-2.400 5 3-1.800 4.400-2.200-.800v9.800H8v-9.800l-2.200.800L4 6.800z', line: 'M9 3.800l3 2.400 3-2.400 5 3-1.800 4.400-2.200-.800v9.800H8v-9.800l-2.200.800L4 6.800zM12 6.200v14', detail: 'M8 15.500h8' },
  hat: { fill: 'M6.500 16.500c0-6 2-10.500 5.500-12.500 3.500 2 5.500 6.500 5.500 12.500zM4.500 16.500h15v2.500h-15z', line: 'M4.500 16.500h15M6.500 16.500c0-6 2-10.500 5.500-12.500 3.500 2 5.500 6.500 5.500 12.500M4.500 16.500v2.500h15v-2.500M12 4v-1', detail: 'M4.500 17.700h15' },
  boots: { fill: 'M8 3.800h5v9.200l5.500 2.500c1 .400 1.500 1.200 1.500 2.200v2.500H8z', line: 'M8 3.800h5v9.200l5.500 2.500c1 .400 1.500 1.200 1.500 2.200v2.500H8zM8 16.500h12M8 8h5', detail: 'M8 8h5' },
  charm: { fill: 'M12 6.500a5 5 0 110 10 5 5 0 010-10z', line: 'M12 3.500v3M12 6.500a5 5 0 110 10 5 5 0 010-10zM12 16.500v4M9.500 20.500h5M12 9.500a2 2 0 110 4 2 2 0 010-4z', detail: 'M12 16.500v4' },
  fang: { fill: 'M7.500 4.500c3-.800 6-.800 9 0-.200 6-1.600 11.200-4.500 15C9.100 15.700 7.700 10.500 7.500 4.500z', line: 'M7.500 4.500c3-.800 6-.800 9 0-.200 6-1.600 11.200-4.500 15C9.100 15.700 7.700 10.500 7.500 4.500zM10 5.200c.200 3 .800 5.600 2 8' },
  feather: { fill: 'M19.500 4.500c-7 0-12 4-12.500 12.500 8.500-.500 12.500-5.500 12.500-12.500z', line: 'M5 19.500L15.500 9M19.500 4.500c-7 0-12 4-12.500 12.500 8.500-.500 12.500-5.500 12.500-12.500zM9.500 15h5M11.500 12.500h5.500' },
  stone: { fill: 'M5 15.500l2-7 5.500-3.500 5 2.500 2 6.500-3.500 5h-8z', line: 'M5 15.500l2-7 5.500-3.500 5 2.500 2 6.500-3.500 5h-8zM7 8.500l4.500 3.500 6-4.500M11.500 12l-.500 7M11.500 12l8 2' },
  gold: { fill: 'M12 4a8 8 0 110 16 8 8 0 010-16z', line: 'M12 4a8 8 0 110 16 8 8 0 010-16zM12 7.500l1.400 3 3.100.300-2.400 2 .800 3.200-2.900-1.800-2.900 1.800.800-3.200-2.400-2 3.100-.300z' },
  saddle: { fill: 'M4 9.500c2.500 1.500 5 1.500 7 0 1.500 2 5 2.500 9 1l-1 4.500H6z', line: 'M4 9.500c2.500 1.500 5 1.500 7 0 1.500 2 5 2.500 9 1l-1 4.500H6zM8.500 15v4.500h3.500V15M17.500 15v2.500', detail: 'M8.500 15v4.500h3.500V15' },
  bridle: { fill: 'M7 4.500c5-1 9 1 10.500 5l-2 8.500-4.500 2-3.500-5.500z', line: 'M7 4.500c5-1 9 1 10.500 5l-2 8.500-4.500 2-3.500-5.500zM7.500 14.500l8-1M9 8.500l7.500 2M17.500 9.500l3 5', detail: 'M17.500 9.500l3 5' },
  blanket: { fill: 'M4.500 6.500h15v11h-15z', line: 'M4.500 6.500h15v11h-15zM4.500 10h15M4.500 14h15M8.500 6.500v11M15.500 6.500v11', detail: 'M4.500 10h15M4.500 14h15' },
  flask: { fill: 'M10.400 7.700l-4 8.600c-.800 1.900.400 4.200 2.600 4.200h6c2.200 0 3.400-2.300 2.600-4.200l-4-8.600z', line: 'M9.500 3.500h5M10.400 3.500v4.200l-4 8.600c-.800 1.900.400 4.200 2.600 4.200h6c2.200 0 3.400-2.300 2.600-4.200l-4-8.600V3.500M7.600 14h8.800' },
  herb: { fill: 'M12 13.500c-3.500 0-6-2-6.500-5.500 3.500 0 6 2 6.500 5.500zM12 10.500c3.500 0 6-2 6.500-5.500-3.500 0-6 2-6.500 5.500z', line: 'M12 20.500V9.500M12 13.500c-3.500 0-6-2-6.500-5.500 3.500 0 6 2 6.500 5.500zM12 10.500c3.500 0 6-2 6.500-5.500-3.500 0-6 2-6.500 5.500zM12 17c-2.500 0-4-1-5-3M12 17c2.500 0 4-1 5-3' },
  food: { fill: 'M5 12.500h14c0 4-3 7-7 7s-7-3-7-7z', line: 'M5 12.500h14c0 4-3 7-7 7s-7-3-7-7zM4 12.500h16M9 9.500c0-2 1.500-2 1.500-4M13 9.500c0-2 1.500-2 1.500-4' },
  pelt: { fill: 'M7 4.500l2.400 1.600h5.200L17 4.500l1.600 3.200-1.400 2 2.600 5.200-3 1.200.400 3.400-3.200-1-2 1.500-2-1.500-3.200 1 .400-3.400-3-1.200 2.600-5.200-1.400-2z', line: 'M7 4.500l2.400 1.600h5.200L17 4.500l1.600 3.200-1.400 2 2.600 5.200-3 1.200.400 3.400-3.200-1-2 1.500-2-1.500-3.200 1 .400-3.400-3-1.200 2.600-5.200-1.400-2z' },
  coin: { fill: 'M12 4a8 8 0 110 16 8 8 0 010-16z', line: 'M12 4a8 8 0 110 16 8 8 0 010-16zM9.600 9.400h4.800M9.600 12h4.800M12 9.400v6.400' },
  ribbon: { fill: 'M12 3.500a4 4 0 110 8 4 4 0 010-8zM9.500 10.500L7 20.500l5-3 5 3-2.500-10z', line: 'M12 3.500a4 4 0 110 8 4 4 0 010-8zM9.500 10.500L7 20.500l5-3 5 3-2.500-10' },
  relic: { fill: 'M12 3.500l6.500 4v9l-6.500 4-6.500-4v-9z', line: 'M12 3.500l6.500 4v9l-6.500 4-6.500-4v-9zM12 3.500v17M5.500 7.500l13 9M18.500 7.500l-13 9' },
  horn: { fill: 'M4 8c1-2 3-3 5-3 6 0 10.500 4 11 11l-3.500 1.500C16 12 13 9.500 9 9.500c-1 0-2 .500-2.500 1.500z', line: 'M4 8c1-2 3-3 5-3 6 0 10.500 4 11 11l-3.500 1.500C16 12 13 9.500 9 9.500c-1 0-2 .500-2.500 1.500zM16.500 17.500l3.500-1.500' },
  heart: { fill: 'M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.400a4.300 4.300 0 017.500 2.400C19.500 15.400 12 20 12 20z', line: 'M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.400a4.300 4.300 0 017.500 2.400C19.500 15.400 12 20 12 20z' },
  key: { fill: 'M8.500 9a4 4 0 110 8 4 4 0 010-8z', line: 'M8.500 9a4 4 0 110 8 4 4 0 010-8zM12 12.500h8.500M17 12.500v3M20 12.500v2.500' },
};

/** the colours a word of a name gives (the steppe's: felt, hide, horn, brass, the dyes of the carpets) */
const WORD: Record<string, number> = {
  white: 0xf0ead8, felt: 0xd8c8a8, quilted: 0x3a5a9a, blue: 0x3a5a9a, lamellar: 0x7a5236, brown: 0x7a5236, akbars: 0xe8eef4, snow: 0xe8eef4, scale: 0xc89a58, bronze: 0xc89a58,
  golden: 0xe8c060, gold: 0xe8c060, kings: 0xe8c060, red: 0xb8302a, black: 0x2a2a30, silver: 0xd8dee8, ghost: 0x9adcff, host: 0x9adcff, iron: 0xaab0b8, kalpak: 0xf0ead8,
  fox: 0xc8642a, wolf: 0x8a8a90, ibex: 0x9a7a5a, riding: 0x8a2a22, plain: 0x8a6a4a, rope: 0xb8a070, studded: 0xd8a83a, kokpar: 0x2a2a30, wind: 0x9acbe0, stitched: 0x3a5a9a,
  sky: 0x7ab8e8, tumar: 0xc8a040, fang: 0xe8e0c8, owl: 0xa89070, kamshy: 0x6a4a30, storm: 0x5a6a8a, sun: 0xe8c060, kumis: 0xf2ead2, old: 0xc8b890, draught: 0x7a9a5a,
  baursak: 0xd8a060, kazy: 0x8a3a2a, kurt: 0xf0e8d0, honey: 0xe8b040, beshbarmak: 0xd8c090, mane: 0x5a7ab8, boar: 0x6a5040, hide: 0x6a5040, tusk: 0xe8e0c8, leopard: 0xd8c08a,
  claw: 0xe8e0c8, stolen: 0xd8dee8, arrowhead: 0xaab0b8, shard: 0x8a8e94, watcher: 0x6ab8a0, eye: 0x6ab8a0, pale: 0xe8e0d0, grave: 0xc8a040, bone: 0xe8e0c8, fulgurite: 0x6a7a9a,
  edelweiss: 0xf0f0e8, eagle: 0x6a4a2a, seal: 0x8a8e94, horn: 0xc8b080, heart: 0xc84040, key: 0xe8c060, grey: 0x9a9aa0, mother: 0x9a9aa0, kokzhal: 0x8a6a4a, ak: 0xd8dee8,
  bars: 0xd8dee8, captain: 0x8a3a2a, bek: 0xb8302a, guardian: 0xc8a040, khan: 0xe8c060, raider: 0x9a3a2a, smoke: 0x6a6a70, moss: 0x5a7a4a, faceless: 0x3a3a40, forty: 0x28303a,
  // the healer's herbs and berries (order 5.12a): grey-green wormwood, purple thyme, orange buckthorn, near-black currant
  wormwood: 0xa8b498, thyme: 0x9a6ab8, buckthorn: 0xe88a2a, currant: 0x3a2440,
};

/** the sign in the top corner: a word of the name, drawn small (on a 7-unit square at 16.5, 0.5) */
const SIGN: Array<[RegExp, string]> = [
  // (the ones that would read alike to another of their family come first)
  [/guardian/, 'M17 1.800h6v2.400a3 3 0 01-6 0zM18.700 3.300h.300M21 3.300h.300'],
  [/fulgurite/, 'M20 .800v3.200l-2.600 3M20 4l2.600 3'],
  [/honey/, 'M20 1l2.400 1.400v2.800L20 6.600l-2.400-1.400V2.400z'],
  [/arrowhead/, 'M20 .800l2.600 4h-5.200zM20 4.800v2.400'],
  [/reed/, 'M17.200 7c.900-2 .900-4 0-6M20 7c.900-2 .900-4 0-6M22.800 7c.900-2 .900-4 0-6'],
  [/moon/, 'M21.500 2.200a3.200 3.200 0 10.300 5.600 2.600 2.600 0 01-.300-5.600z'],
  [/dawn|sun/, 'M20 2.600a1.400 1.400 0 110 2.800 1.400 1.400 0 010-2.800zM20 .600v1M20 6.400v1M16.600 4h1M22.400 4h1M17.600 1.600l.700.700M21.700 5.700l.700.700M22.400 1.600l-.700.700'],
  [/forty/, 'M17 1.500v3.200h2.400M18.800 1.500v5M20.600 1.500h2.200v5h-2.200z'],
  [/thunder|storm|fulgurite/, 'M21 .800l-3 3.500h2l-1 3.200 3.500-4h-2.100z'],
  [/gold|kings|khan|guardian/, 'M17 6.500h6l.500-4.500-2 1.800L20 1.200l-1.500 2.600-2-1.800z'],
  [/snow|akbars|ak_bars|edelweiss/, 'M20 .800v6.400M17.200 2.400l5.600 3.200M22.800 2.400l-5.600 3.200'],
  [/eagle|owl|feather/, 'M16.800 3.200c1.400-.200 2.400.400 3.200 1.600.800-1.200 1.800-1.800 3.200-1.600M20 4.800v2'],
  [/wolf|grey_mother/, 'M17 6.500l.600-5 2.400 2.400 2.400-2.400.600 5'],
  [/fox/, 'M17 6.500c3 0 5.500-1.500 5.800-5-1.600.800-2.600 2.200-3.200 3.400'],
  [/ghost|host|bek|faceless|smoke/, 'M17.500 7V3.800a2.500 2.500 0 015 0V7l-1.200-.900-1.300.900-1.300-.900z'],
  [/barrow|grave|bone|seal|moss/, 'M17 7l3-6 3 6zM20 3.200v2'],
  [/boar|tusk/, 'M17.200 6.500c2.800 0 4.600-1.800 5.200-5'],
  [/leopard|claw|kokzhal/, 'M17.600 2v4M20 1.200v5M22.400 2v4'],
  [/red|riding|captain|raider/, 'M20 1c-1.800 2.400-2.600 3.800-2.600 4.800a2.600 2.600 0 005.200 0c0-1-.800-2.400-2.600-4.800z'],
  [/sky|wind|mane/, 'M16.800 3c1.200-1 2.200-1 3.200 0s2 1 3.200 0M16.800 6c1.200-1 2.200-1 3.200 0s2 1 3.200 0'],
  [/silver|steel|iron|stolen|arrowhead|shard/, 'M20 .800l3 3.200-3 3.200-3-3.200z'],
  [/watcher|eye/, 'M16.800 4c1-1.500 2-2.200 3.200-2.200s2.200.700 3.200 2.200c-1 1.500-2 2.200-3.200 2.200S17.800 5.500 16.800 4zM20 3.300v1.400'],
  [/kokpar|courier|horse/, 'M17.200 7V4a2.800 2.800 0 015.600 0v3'],
  [/birch|ash|reed|wood|herb|draught/, 'M17.200 6.800c0-3.400 2.400-5.600 5.600-5.600 0 3.400-2.400 5.600-5.600 5.600zM17.200 6.800l3-3'],
  [/old|plain|rope|kalpak|felt/, 'M17 4h6'],
  [/damask|stitched|tumar|scale|lamellar|studded/, 'M17 2h6M17 4h6M17 6h6'],
  [/sinew|horn|recurve|ibex/, 'M17 6.800c0-3.500 1.600-5.600 4-5.600 1.400 0 2 .900 2 1.800s-.700 1.500-1.500 1.500'],
  [/heart|honey|kazy|baursak|kurt|beshbarmak|kumis/, 'M20 2.200a1.800 1.800 0 110 3.600 1.800 1.800 0 010-3.600z'],
];

/** what fills a weapon (its metal or its wood), and its line's accent (the wrap or the tassel) */
function weaponColours(it: ItemDef): [number, number] {
  const L = gearLook(it.look);
  if (it.weaponClass === 'bow') return [L.wood, L.wrap];
  return [L.metal, it.weaponClass === 'javelin' || it.weaponClass === 'spear' ? L.wood : L.wrap];
}

function wordColour(id: string, fallback: number): number {
  const words = id.split('_');
  // the word that is not the family's own name says the colour (coat_quilted, trophy_grey_mother)
  for (const w of words.slice(1).concat(words.slice(0, 1))) if (w in WORD) return WORD[w];
  return fallback;
}

/** the item's own colours: the fill and a second for the detail */
export function itemColours(it: ItemDef): [number, number] {
  if (it.kind === 'weapon') return weaponColours(it);
  const main = wordColour(it.id, 0x8a7a60);
  // a second colour from its look's word if it has one (coat_felt's look is coat_white), else a darker main
  const second = it.look ? wordColour(it.look, main) : main;
  return [main, second === main ? shade(main, 0.6) : second];
}

const shade = (c: number, k: number): number => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);

/** a trophy is framed in brass corners, as a thing hung in the yurt; a thing for a tale has the tale's seal at its foot */
const KIND_MARK: Partial<Record<ItemDef['kind'], string>> = {
  trophy: '<path class="km" d="M1.500 6V1.500H6M1.500 18v4.500H6M22.500 18v4.500H18" stroke="#e6c780" stroke-width="1.300"/>',
  quest: '<path class="km" d="M2 19.500l2.500-2.500 2.500 2.500-2.500 2.500z" fill="#e6c780" stroke="none"/>',
};

const cache = new Map<string, string>();

/** The item's own icon, as inline SVG markup (it takes the cell's text colour for its line). */
export function itemIcon(it: ItemDef, cls = ''): string {
  const key = it.id + '|' + cls;
  const hit = cache.get(key);
  if (hit) return hit;
  const fam = FAMILY[it.icon] ?? FAMILY[hasIcon(it.icon) ? 'charm' : 'charm'];
  const [main, second] = itemColours(it);
  const sign = SIGN.find(([re]) => re.test(it.id) || (it.look ? re.test(it.look) : false));
  const rank = it.rarity === 'legendary' ? 3 : it.rarity === 'epic' ? 2 : it.rarity === 'rare' ? 1 : 0;
  const glow = rank >= 2 ? `<path d="${fam.fill}" fill="none" stroke="${hex(second)}" stroke-width="3.2" opacity="0.35"/>` : '';
  const svg = `<svg class="ic item-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${glow}<path d="${fam.fill}" fill="${hex(main)}" stroke="none"/>${fam.detail ? `<path d="${fam.detail}" stroke="${hex(second)}" stroke-width="2.200"/>` : ''}<path d="${fam.line}"/>${sign ? `<path class="sg" d="${sign[1]}" stroke="#e6c780" stroke-width="1.300"/>` : ''}${KIND_MARK[it.kind] ?? ''}</svg>`;
  cache.set(key, svg);
  return svg;
}
