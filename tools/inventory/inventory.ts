// Order 0.4a, the inventory: everything V1 has, read from its own code and
// data, and everything the V2 book adds, each with the order that owes it.
//
// Run: node tools/inventory/inventory.ts
//   (node 24 strips the types itself; add --experimental-strip-types on an
//   older node.)
//
// Writes docs/INVENTORY.md. The owners are hand-written in
// tools/inventory/owners.json (part 1, keyed by kind and id) and
// tools/inventory/v2-adds.json (part 2, the lines and their owners). Run it
// again after either file or src/ changes. It fails if a line has no owner,
// an owner names an order the book does not have, an owner entry matches
// nothing, or a count drifts from V1's code.
//
// Where a thing is in a data table, the table is imported. Where it lives
// only in code, the source is parsed, or (where no parse is honest) listed
// here by hand with the file and line it comes from.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
// V1's code, not the working tree's: src/ is V2's now. The control checkout
// (.control/src, at v1-control c24e8d3, order 0.1a) holds V1 as it shipped.
const SRC = join(ROOT, '.control', 'src', 'src');
assert.ok(existsSync(join(SRC, 'game/data/index.ts')), `no V1 tree at ${SRC}: check out v1-control (c24e8d3) at .control/src`);
const src = (p: string): string => readFileSync(join(SRC, p), 'utf8');

const { DATA } = await import(join(SRC, 'game/data/index.ts'));
const { POIS, ROADS } = await import(join(SRC, 'world/layout.ts'));
const { ROOMS } = await import(join(SRC, 'play/dungeon-plan.ts'));
const { SFX } = await import(join(SRC, 'audio/synth/sfx.ts'));
const { LOOPS } = await import(join(SRC, 'audio/synth/loops.ts'));
const { MUSIC_STATES, STINGER_IDS } = await import(join(SRC, 'audio/music.ts'));
const { PICKUPS, PICKUP_TEXT, MARKS, VISTAS } = await import(join(SRC, 'play/placements.ts'));
const { HORSE_ROLE } = await import(join(SRC, 'game/ai/herd.ts'));
const { CRITTER, CRITTER_STATE } = await import(join(SRC, 'game/ai/critters.ts'));
const { QUALITIES } = await import(join(SRC, 'core/engine.ts'));

// ------------------------------------------------------------ parse helpers

/** The quoted members of `type Name = 'a' | 'b' ...;` in a source file. */
function union(file: string, name: string): string[] {
  const s = src(file);
  const m = new RegExp(`type ${name}\\s*=([^;]*);`).exec(s);
  assert.ok(m, `no type ${name} in ${file}`);
  return [...m[1].replace(/\/\/[^\n]*/g, '').matchAll(/'([^']*)'/g)].map((x) => x[1]).filter((x) => x !== '');
}

/** Keys written as `  key: <head>` at two spaces inside `const NAME ... = {`. */
function keysOf(file: string, name: string, head: string): string[] {
  const s = src(file);
  const start = s.indexOf(`const ${name}`);
  assert.ok(start >= 0, `no const ${name} in ${file}`);
  const end = s.indexOf('\n};', start);
  const body = s.slice(start, end);
  return [...body.matchAll(new RegExp(`^  (\\w+): ${head}`, 'gm'))].map((x) => x[1]);
}

/** Every `data-k="..."` in a stretch of a source file. */
function dataKeys(file: string, from: string, to: string): string[] {
  const s = src(file);
  const a = s.indexOf(from);
  const b = s.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `no stretch ${from}..${to} in ${file}`);
  return [...s.slice(a, b + to.length).matchAll(/data-k="([a-z0-9]+)"/g)].map((x) => x[1]);
}

// ------------------------------------------------------------ lines

interface Line {
  kind: string;
  id: string;
  text: string;
  owner?: string;
  /** what became of it (order 9.4): remade, kept, retired or short, with its evidence (states.json) */
  state?: string;
}
interface Kind {
  name: string;
  part: 1 | 2;
  /** Where the count comes from in V1's code (part 1) or the book (part 2). */
  source: string;
  lines: Line[];
  /** The count in V1's code, found separately from the lines where possible. */
  code: number;
}

const kinds: Kind[] = [];
function kind(name: string, source: string, list: Array<[string, string]>, code = list.length): void {
  kinds.push({ name, part: 1, source, code, lines: list.map(([id, text]) => ({ kind: name, id, text })) });
}
/** A hand list: [id, text] pairs, with the count being the list itself. */
const hand = (rows: string): Array<[string, string]> =>
  rows.trim().split('\n').map((r) => {
    const i = r.indexOf('|');
    return [r.slice(0, i).trim(), r.slice(i + 1).trim()];
  });
/** Look up a description for each parsed key; a key with none is an error. */
function described(keys: string[], dict: Record<string, string>, where: string): Array<[string, string]> {
  for (const k of keys) assert.ok(dict[k], `${where}: no description for "${k}" (V1's code has grown: describe it here)`);
  for (const k of Object.keys(dict)) assert.ok(keys.includes(k), `${where}: "${k}" is described but no longer in V1's code`);
  return keys.map((k) => [k, dict[k]]);
}

// ============================================================ PART 1: V1

// ---- the living
const enemies = Object.values(DATA.enemies) as any[];
kind('enemy', 'src/game/data/enemies.ts, ENEMIES', enemies.map((e) => [e.id,
  `${e.name}${e.title ? `, ${e.title}` : ''} (${e.archetype}, ${e.tier}, level ${e.level})`]));

const npcs = Object.values(DATA.npcs) as any[];
kind('person', 'src/game/data/npcs.ts, NPCS', npcs.map((n) => [n.id, `${n.name}, ${n.title} (at ${n.poi})`]));

// src/play/riding.ts: `const RIVAL_NAMES` (race and kokpar rivals, not exported)
const rivals = [...(/const RIVAL_NAMES = \[([^\]]*)\]/.exec(src('play/riding.ts'))![1].matchAll(/'([^']+)'/g))].map((m) => m[1]);
kind('rival rider', 'src/play/riding.ts, RIVAL_NAMES', rivals.map((n) => [n.toLowerCase(), `${n}, a rival in the baiga and at kokpar`]));

// Animals. The herd roles and critter kinds are imported; the rest live only
// in code, each with its file.
const herdRoles = Object.keys(HORSE_ROLE);
const critters = Object.keys(CRITTER);
kind('animal', 'herd.ts HORSE_ROLE, critters.ts CRITTER, and by hand', [
  ['steed', "The player's horse, ridden and named (src/actors/steed.ts, HORSE in quadruped.ts)"],
  ['wild_stallion', 'The wild stallion broken in mq_horse (src/play/riding.ts, herd index 0)'],
  ...herdRoles.map((r): [string, string] => [`herd_${r}`, `Wild herd: ${r} (src/game/ai/herd.ts HORSE_ROLE)`]),
  ...critters.map((c): [string, string] => [c, `${c[0].toUpperCase()}${c.slice(1)} (src/game/ai/critters.ts CRITTER; body in skyviews.ts)`]),
  ['lost_lamb', 'Lost lamb, carried home in sq_lambs (placements.ts; the sheep frame, skyviews.ts:217)'],
  ['small_birds', 'Small birds in flocks that burst from the grass (src/play/skylife.ts Birds)'],
  ['heron', 'Grey heron of Heron Marsh (src/play/herons.ts)'],
  ['eagle', 'Aqqanat, the golden eagle (src/play/skylife.ts Eagle; skyviews.ts buildEagle)'],
  ['eyrie_eagle', 'The eagle on her eyrie with two chicks, still (src/world/props.ts:993)'],
  ['raider_horse', "A raider's horse, under the men in red (src/play/actorviews.ts, mounts)"],
  ['host_horse', 'A horse of the Host, under the ghost riders (src/play/actorviews.ts, mounts)'],
  ['rival_horse', "A rival's horse in races and kokpar (src/play/ridingviews.ts)"],
]);

// ---- the ground
kind('plant', 'by hand: src/world/flora.ts, grass.ts, placements.ts', hand(`
spruce      | Schrenk spruce on the shady slopes (flora.ts:34 spruceGeo)
far_spruce  | Spruce for the far hills (flora.ts:401 farSpruceGeo)
poplar      | Poplar along the water (flora.ts:223 poplarGeo)
far_poplar  | Poplar for the far plains (flora.ts:424 farPoplarGeo)
elm         | The Wishing Elm, 16 m (flora.ts:349 elmGeo)
reeds       | Reed beds in the shallows and Heron Marsh (flora.ts:245 reedGeo)
grass       | Short grass blades in three bands of detail (grass.ts)
tall_grass  | Grass taller than a saddle, with seed heads (grass.ts:150)
buttercup   | Wildflower: buttercup (grass.ts:154)
cranesbill  | Wildflower: cranesbill violet (grass.ts:155)
edelweiss   | Wildflower: edelweiss (grass.ts:156)
poppy       | Wildflower: poppy (grass.ts:157)
forgetmenot | Wildflower: forget-me-not (grass.ts:158)
far_flowers | Wildflower drifts on the far hills (terrain.ts:114)
snow_lotus  | Snow lotus, gathered round the Lake of the Sleeping Sky (placements.ts)
`));

kind('prop', 'by hand: src/world/props.ts, barrow.ts, worldviews.ts, ridingviews.ts', hand(`
rocks          | Boulders, crag blocks and talus (flora.ts:453 rockGeo)
ribbon_pole    | The ribbon pole, heart of the aul (props.ts:497)
campfire       | Camp fire: stone ring, logs, kazan on a tripod, seats (props.ts:519)
bounty_board   | Roofed notice board with pinned hides (props.ts:551)
forge          | The smith's awning, anvil, forge and rack of blades (props.ts:567)
corral         | Corral fence ring with its gate (props.ts:612, fenceRing)
hitching_rail  | Hitching rail and saddles by the corral gate (props.ts:623)
camp_clutter   | Two-wheeled cart, drying line, churn, pails, wood pile (props.ts:636)
elder_standard | The elder's standard by his door (props.ts:488)
flag_lines     | Flag lines strung through the camp (props.ts:397)
balbals        | Balbal stone figures with cups (props.ts:450)
crossroads     | Crossroads cairn and signpost (props.ts:892)
pass_shrine    | Shrine of the Pass (props.ts:902)
nine_tails     | Cairn of the Nine Tails (props.ts:914)
den            | Den of the Grey Mother: tor, slab, bones, snag (props.ts:916)
eyrie          | The eyrie on the Leopard Crags (props.ts:993)
eagle_rock     | Eagle Rock, its prow and ribbon staff (props.ts:1046)
rim_cairn      | The Rim of the Sky's cairn (props.ts:1094)
ledge_cairn    | Hunter's cairn on the goat track to Lotus Ledge (props.ts:1100)
tengri_table   | Tengri's Table: ring of stones, sky poles, ovoo, slab (props.ts:1104)
herd_rail      | The horse-master's rail and saddle racks (props.ts:1170)
eagle_perch    | The eagle hunter's T perch and hide frame (props.ts:1219)
elm_ribbons    | Ribbons on stakes round the Wishing Elm (props.ts:1236)
race_posts     | A start gate at each race course (props.ts:1247)
kokpar_flags   | Pennants round the kokpar field (props.ts:1268)
mound_kerbs    | Kerbs, ring and stele of the Golden Mound (props.ts:810)
mound_balbals  | Balbal line up the Golden Mound's flank (props.ts:832)
lesser_mounds  | Lesser mounds, a stele each (props.ts:842)
watcher_circle | Circle of the Watchers and its kerb (props.ts:855)
barrow_jars    | Antechamber: offering jars and the first balbals (barrow.ts:497)
barrow_shields | Hall of the Forty: shields and spears on the walls (barrow.ts:509)
barrow_bones   | Ossuary: shelves of skulls, heaps of bones (barrow.ts:529)
barrow_span    | The chasm's broken span, rubble and braziers (barrow.ts:315, 550)
barrow_vault   | Guardian's vault: stone warriors, fire bowls (barrow.ts:573)
barrow_gold    | Sleeper's chamber: gold heaps, bier, sun wheel (barrow.ts:602)
barrow_horse   | A horse laid out with its tack on a bier (barrow.ts:462)
gold_door      | The gold door that sinks into the floor (barrow.ts:667)
butts          | The camp's archery butts (worldviews.ts; placements.ts)
pickup_models  | Lamb, ribbon, petroglyph stone, hoard, lotus, feather (worldviews.ts)
kokpar_goat    | The kokpar goat carcass (ridingviews.ts)
kazans         | The kokpar goals, the kazans (ridingviews.ts)
`));

kind('building', 'by hand: src/world/props.ts, barrow.ts', hand(`
elder_yurt   | The elder's yurt, blue and ochre (props.ts:482)
healer_yurt  | The healer's yurt, green and red (props.ts:484)
camp_yurts   | Five more yurts of the aul (props.ts:485)
herd_yurt    | The horse-master's yurt on the plateau (props.ts:1172)
eagle_hut    | The eagle hunter's hut of stone and sod (props.ts:1190)
bridge       | Künes Bridge, deck, rails, horse-tail posts (props.ts:676)
barrow_door  | Door of the Barrow of the Forty and its walls (props.ts:778)
road_gates   | The four road gates (props.ts:1282)
barrow       | The barrow's rooms, stairs and passages (barrow.ts:303)
`));

// ---- weather, hour, sky, effects
kind('weather', "src/play/skylife-types.ts, type WeatherKind", union('play/skylife-types.ts', 'WeatherKind').map((w) => [w, `Weather: ${w} (skylife.ts Weather)`]));
kind('hour', 'src/game/contract.ts, type TimePhase', union('game/contract.ts', 'TimePhase').map((h) => [h, `Time of day: ${h} (sky.ts palette keys)`]));
kind('sky and water', 'by hand: src/world/sky.ts, water.ts, terrain.ts', hand(`
sky_dome      | Sky dome and the time-of-day palette (sky.ts)
sun           | The sun (sky.ts)
moon          | The moon (sky.ts)
stars         | Stars and the Milky Way (sky.ts)
clouds        | Painted clouds (sky.ts)
cloud_shadow  | Cloud shadows on the ground (gfx/globals.ts:95)
haze          | Fog and distance haze (sky.ts fog keys)
far_ranges    | The far steppe and ranges beyond the zone (terrain.ts far field)
river         | The Künes river in its braids (water.ts, layout.ts RIVER)
stream        | The stream (water.ts, layout.ts STREAM)
lake          | Lake of the Sleeping Sky (water.ts, layout.ts LAKE)
tarn          | Mirror Tarn (water.ts, layout.ts TARN)
waterfall     | Veil of the Snow Maiden, the falling water (water.ts)
`));

const fxMethods = [...src('gfx/fx.ts').matchAll(/^  (\w+)\(/gm)].map((m) => m[1]).filter((m) => m !== 'constructor' && m !== 'update');
const hitMats = union('gfx/fx.ts', 'HitMaterial');
kind('effect', 'src/gfx/fx.ts methods and HitMaterial, and by hand', [
  ...described(fxMethods, {
    hit: 'Hit burst (one per kind of body, below)',
    dust: 'Dust kicked up by feet and hooves',
    cuttings: 'Grass cuttings thrown by a blade',
    splash: 'Splash in water',
    shock: 'Shockwave ring on the ground (slams, landings)',
    death: 'Burst when an enemy dies',
    wake: 'Streak behind an arrow or javelin in flight',
    sparkle: 'Sparkle on loot and pickups',
    fountain: 'Fountain of light (level up, gold)',
    erupt: 'Earth erupting (stones waking, the mound bursting)',
    arc: "A blade's arc",
    telegraphs: 'Ground warnings before a blow lands',
  }, 'fx.ts').map(([k, t]): [string, string] => [`fx_${k}`, `${t} (fx.ts ${k})`]),
  ...hitMats.map((m): [string, string] => [`hit_${m}`, `Hit mark on ${m} (fx.ts HitMaterial)`]),
  ...hand(`
fire_smoke   | Camp fires and the smoke that rises (props.ts FireSpot)
yurt_glow    | Hearth and lantern light in the yurts after dark (props.ts:322)
torches      | Barrow torches and fire bowls, baked light (barrow.ts:219)
rider_lamp   | The lamp that follows the rider underground (barrow.ts:103)
rain_fx      | Rain falling (skyviews.ts RAIN)
lightning    | Lightning bolts, warned before they strike (skyviews.ts)
storm_cell   | The storm cell's dark cloud (skylife.ts Weather)
fall_mist    | Spray and mist where the waterfall strikes its pool (worldviews.ts:336)
pickup_beam  | A beam of light over each pickup (worldviews.ts BEAM)
race_gates   | Race gates of light (ridingviews.ts)
cloth_wind   | Cloth, banners and ribbons moving in the wind (props.ts:152)
gold_glint   | Gold catching the flames (barrow.ts:111)
bloom        | Bloom on bright light (core/engine.ts)
`),
]);

// ---- items
const items = Object.values(DATA.items) as any[];
const itemKinds: Array<[string, string]> = [['weapon', 'weapon'], ['armor', 'worn'], ['tack', 'tack'], ['consumable', 'food and drink'], ['material', 'material'], ['quest', 'quest item'], ['trophy', 'trophy']];
for (const [k, name] of itemKinds) {
  const list = items.filter((i) => i.kind === k);
  kind(name, `src/game/data/items.ts, ITEMS (kind '${k}')`, list.map((i) => [i.id,
    `${i.name}${i.weaponClass ? ` (${i.weaponClass}, level ${i.level})` : i.slot ? ` (${i.slot}, level ${i.level})` : ''}. Icon: ${i.icon}`]));
}

const iconKeys = keysOf('ui/icons.ts', 'ICONS', '[SF]\\(');
kind('icon', 'src/ui/icons.ts, ICONS', iconKeys.map((k) => [k, `Icon "${k}" (icons.ts)`]));

// ---- skills and story
const skills = Object.values(DATA.skills) as any[];
kind('skill', 'src/game/data/skills.ts, SKILLS', skills.map((s) => [s.id, `${s.name} (${s.weapon}, from level ${s.unlockLevel})`]));

const quests = DATA.quests as Record<string, any>;
kind('chapter', 'src/game/data/quests-main.ts, MAIN_QUESTS', (DATA.mainOrder as string[]).map((id, i) => [id, `${i + 1}. ${quests[id].title} (level ${quests[id].level})`]));
for (const [k, name] of [['side', 'side quest'], ['happening', 'happening'], ['bounty', 'bounty']]) {
  const list = Object.values(quests).filter((q) => q.kind === k);
  kind(name, `src/game/data/quests-side.ts (kind '${k}')`, list.map((q) => [q.id, `${q.title} (level ${q.level})`]));
}

const acts = Object.values(DATA.activities) as any[];
kind('race and match', 'src/game/data/activities.ts, ACTIVITIES', acts.map((a) => [a.id, `${a.name} (${a.kind})`]));
const medals: Array<[string, string]> = [];
for (const a of acts.filter((x) => x.kind !== 'kokpar')) {
  for (const m of ['bronze', 'silver', 'gold']) {
    const prize = a.rewards[m].items.map((i: any) => DATA.items[i.item].name).join(', ');
    medals.push([`${a.id}_${m}`, `${a.name}, ${m}: ${a.medals[m]} s; wins ${prize}`]);
  }
}
kind('medal', 'src/game/data/activities.ts, race and courier medals', medals);
const kok = DATA.activities.kokpar;
kind('rank', 'src/game/data/activities.ts, KOKPAR_RANKS', (Object.entries(DATA.kokparRanks) as Array<[string, string]>).map(([m, r]) => [r.toLowerCase().replace(/ /g, '_'),
  `${r} (kokpar ${m}, ${kok.medals[m]} goals); wins ${kok.rewards[m].items.map((i: any) => DATA.items[i.item].name).join(', ')}`]));

const pickKinds = Object.keys(PICKUP_TEXT);
kind('find', 'src/play/placements.ts, PICKUPS, MARKS and VISTAS', [
  ...pickKinds.map((k): [string, string] => [k, `${PICKUP_TEXT[k].text}: ${PICKUPS.filter((p: any) => p.kind === k).length} placed`]),
  ['eagle_mark', `Balbals that turned to the Golden Mound, marked by the eagle: ${MARKS.length}`],
  ['vista', `Vistas, the high places of sq_vistas: ${VISTAS.length}`],
]);

// ---- places
kind('place', 'src/world/layout.ts, POIS', (POIS as any[]).map((p) => [p.id, `${p.name} (${p.kind}, at ${p.x}, ${p.z})`]));
kind('road', 'src/world/layout.ts, ROADS', (ROADS as any[]).map((r) => [r.id, `${r.name} (${r.kind})`]));
kind('barrow room', 'src/play/dungeon-plan.ts, ROOMS', (ROOMS as any[]).map((r) => [r.id, `${r.name} (${r.kind})`]));

// ---- screens and settings
const panels = union('ui/menus.ts', 'Panel').filter((p) => p !== '');
const frontCards = [...src('ui/front.ts').matchAll(/<div class="fr-(\w+)">/g)].map((m) => m[1]);
const hudKeys = dataKeys('ui/hud.ts', 'h-hurt', 'h-xp" data-k="xp"><i></i></div>');
const rideKeys = dataKeys('play/ridingviews.ts', "root.className = 'rd'", "rd-card");
const rideTop = ['top', 'warn', 'count', 'bal', 'tug', 'card'];
assert.ok(rideTop.every((k) => rideKeys.includes(k) || k === 'card'), 'riding HUD keys moved');
kind('screen', 'menus.ts Panel, front.ts cards, hud.ts and ridingviews.ts data-k, floaters.ts', [
  ['talk', 'Conversation: who speaks, the line typed out, choices (menus.ts .tk)'],
  ...described(panels, {
    bag: 'Saddlebags: gear slots, stats, the bag grid',
    quests: 'Journal: the active quests',
    map: 'Map of the Nalati Grasslands, with progress and legend',
    pause: 'Rest a Moment: settings, save, unstuck, new journey, keys',
    shop: 'Trade: buy and sell',
    board: 'Bounty Board',
    name: 'Naming the horse',
  }, 'menus.ts Panel').map(([k, t]): [string, string] => [`panel_${k}`, t]),
  ...described(frontCards, {
    title: 'Title card over a live view of the camp',
    dead: 'The card when the rider falls',
    end: 'The last card when the main story is told',
    black: 'A fade to black between scenes',
  }, 'front.ts').map(([k, t]): [string, string] => [`card_${k}`, t]),
  ...described(hudKeys, {
    hurt: 'Hurt vignette', dir: 'Direction a hurt came from', lvl: 'Level badge', who: 'Rider name plate', whosub: 'Horse name under it',
    hp: 'Health bar', st: 'Stamina bar', sd: "Horse's wind bar", buffs: 'Food and drink buffs', zone: 'Name of the place you are in',
    map: 'Minimap', clock: 'Clock of the day', quest: 'Quest tracker', menu: 'Menu buttons (journal, bag, map, pause)',
    boss: 'Boss bar with name, title and phase pips', cross: 'Crosshair with the draw ring', mark: 'Hit marker', prompt: 'Interaction prompt',
    feed: 'Feed of gains and messages', banner: 'Banner for quests, places and levels', stick: 'Touch stick', padl: 'Left-thumb buttons',
    pad: 'Right-thumb buttons', bar: 'Desktop action bar', sd2: "Desktop horse's wind bar", hp2: 'Desktop health bar', st2: 'Desktop stamina bar',
    slots: 'Desktop skill and item slots', xp: 'Experience bar',
  }, 'hud.ts').map(([k, t]): [string, string] => [`hud_${k}`, t]),
  ['floater_numbers', 'Damage numbers (floaters.ts fl-num)'],
  ['floater_plates', 'Name plates over enemies, by tier (floaters.ts fl-plate)'],
  ['floater_tags', 'Name tags over people with quest marks (floaters.ts fl-tag)'],
  ['ride_top', 'Race and kokpar header: clock, place, score (ridingviews.ts rd-top)'],
  ['ride_warn', 'Race warning: off course, missed gate (ridingviews.ts rd-warn)'],
  ['ride_count', 'Race countdown (ridingviews.ts rd-count)'],
  ['ride_bal', 'Breaking the stallion: balance and trust (ridingviews.ts rd-bal)'],
  ['ride_tug', 'Kokpar tug of war (ridingviews.ts rd-tug)'],
  ['ride_card', 'Offer card to start a race or match (ridingviews.ts rd-card)'],
  ['touch_guide', "The thumbs' guide on a phone (menus.ts TOUCH_GUIDE)"],
  ['key_list', 'The key list on a desktop (menus.ts pause panel)'],
]);

// src/ui/menus.ts pause panel (render, 'pause'), and engine QUALITIES
const qualities = Object.keys(QUALITIES);
kind('setting', 'menus.ts pause panel, input.ts InputSettings, engine.ts QUALITIES', [
  ['look_speed', 'Look speed, one slider for touch and mouse (menus.ts data-s="look")'],
  ['sound_volume', 'Sound, one volume (menus.ts data-s="vol")'],
  ['invert_look', 'Invert look up and down (menus.ts data-a="inv")'],
  ['graphics', 'Graphics: Auto, Smooth, Balanced, Rich (menus.ts data-a="gfx")'],
  ['save_now', 'Save now (menus.ts data-a="save")'],
  ['unstuck', 'Unstuck (menus.ts data-a="unstuck")'],
  ['new_journey', 'Start a new journey (menus.ts data-a="wipe")'],
  ['autosave', 'The save, one copy under nalati. keys (src/game/saves.ts)'],
  ...qualities.map((q): [string, string] => [`quality_${q}`, `Quality tier ${q} (engine.ts QUALITIES, ?q=)`]),
]);

// ---- sound
kind('sound effect', 'src/audio/synth/sfx.ts, SFX', Object.keys(SFX).map((k) => [k, `Sound: ${k}`]));
kind('ambient loop', 'src/audio/synth/loops.ts, LOOPS', Object.keys(LOOPS).map((k) => [k, `Loop: ${k}`]));
kind('music state', 'src/audio/music.ts, MUSIC_STATES', (MUSIC_STATES as string[]).filter((m) => m !== 'none').map((k) => [k, `Music: ${k}`]));
kind('stinger', 'src/audio/music.ts, STINGER_IDS', (STINGER_IDS as string[]).map((k) => [k, `Stinger: ${k}`]));

// ---- buttons
const btns = union('core/input.ts', 'Btn');
const keyMap = /const KEYS: Record<string, Btn> = \{([^}]*)\}/.exec(src('core/input.ts'))![1];
const keysFor = (b: string): string[] => [...keyMap.matchAll(/(\w+): '(\w+)'/g)].filter((m) => m[2] === b).map((m) => m[1]);
const mouse: Record<string, string> = { attack: 'LMB', fire: 'LMB', aim: 'RMB', block: 'RMB' };
const padSrc = src('ui/hud.ts');
const onPad = (b: string): boolean => new RegExp(`\\b${b}: \\[`).test(padSrc) || (b === 'attack' && /main: \[/.test(padSrc)) || (b === 'whistle' && /horse: \[/.test(padSrc)) || (b === 'fire' && /fire2: \[/.test(padSrc));
kind('button', 'src/core/input.ts, type Btn and KEYS; hud.ts PAD', [
  ...btns.map((b): [string, string] => {
    const k = [...keysFor(b), ...(mouse[b] ? [mouse[b]] : [])];
    return [b, `${b}: ${k.length ? k.join(', ') : 'no key'}${onPad(b) ? '; a touch button' : ''}`];
  }),
  ['move', 'Move: WASD or arrows; the touch stick'],
  ['look', 'Look: the mouse when captured; a drag on touch'],
  ['zoom', 'Camera distance: the mouse wheel'],
  ['talk_next', 'Talk: E, Space or Enter goes on; Escape leaves (menus.ts)'],
  ['talk_choice', 'Talk: digit keys choose an answer (menus.ts)'],
]);

// ---- motion
const clips = keysOf('actors/animator.ts', 'CLIPS', 'clip\\(');
const loops = union('actors/animator.ts', 'LoopPose');
const stances = union('actors/animator.ts', 'Stance').filter((s) => s !== 'none');
kind('human motion', 'src/actors/animator.ts: CLIPS, LoopPose, Stance, and update() by hand', [
  ...clips.map((c): [string, string] => [`clip_${c}`, `One-shot clip: ${c} (animator.ts CLIPS)`]),
  ...loops.map((l): [string, string] => [`loop_${l}`, `Loop pose: ${l} (animator.ts LoopPose)`]),
  ...stances.map((s): [string, string] => [`stance_${s}`, `Stance at rest with the ${s} (animator.ts:411)`]),
  ...hand(`
stand      | Standing, weight on one leg (animator.ts:320)
walk       | Walk, from speed and direction (animator.ts:279)
run        | Run, from speed and direction (animator.ts:279)
crouch     | Crouch walk in tall grass (animator.ts:382)
air        | Jump and fall (animator.ts:396)
ride       | Seat on a horse at each gait, with lean (animator.ts:446)
block      | Guard (animator.ts:488)
bow_draw   | The bow drawn, third person (animator.ts:500)
aim_pitch  | Aim pitch through the spine (animator.ts:537)
flinch     | Flinch from a hit (animator.ts:544)
death      | Death fall (animator.ts:544)
cloth      | Skirt, sash and braid trailing (animator.ts:589)
blink      | Blinks, shut for good in death (animator.ts:619)
head_track | A head that follows you (people.ts)
`),
]);
kind('four-legged motion', 'src/actors/quadruped.ts QuadAnim, steed.ts, critters.ts CRITTER_STATE', [
  ...hand(`
q_stand   | Standing (QuadAnim gait 0)
q_walk    | Walk (gait 1)
q_trot    | Trot (gait 2)
q_canter  | Canter (gait 3)
q_gallop  | Gallop (gait 4)
q_turn    | Lean and bend into a turn (QuadAnim turn)
q_head    | Head from grazing to alert (QuadAnim head)
q_rear    | Rear (QuadAnim rear > 0; steed rearT)
q_buck    | Buck (QuadAnim rear < 0; the stallion's bucking)
q_act     | Lunge or bite (QuadAnim act)
q_dead    | Death (QuadAnim dead)
q_flash   | Hit flash (QuadAnim flash)
h_jump    | The horse's jump (steed.ts:113)
`),
  ...(Object.keys(CRITTER_STATE)).map((s): [string, string] => [`critter_${s}`, `Small herd animal: ${s} (critters.ts CRITTER_STATE)`]),
  ['deer_bound', 'Deer bounding in a zigzag (critters.ts:366)'],
  ['ibex_uphill', 'Ibex fleeing uphill (critters.ts:367)'],
  ['marmot_stand', 'Marmot standing up and whistling (skyviews.ts:503)'],
]);
kind('enemy pose', 'src/game/ai/types.ts, type Pose', union('game/ai/types.ts', 'Pose').map((p) => [p, `Enemy pose: ${p} (beasts in actorviews.ts, men by HumanAnimator)`]));
const heronStates = [...src('play/herons.ts').matchAll(/^const (STAND|FLY|LAND) = \d;/gm)].map((m) => m[1].toLowerCase());
const eagleStates = union('play/skylife-types.ts', 'EagleState');
kind('bird motion', 'herons.ts states, skylife.ts BIRD_STATE, skylife-types.ts EagleState', [
  ...heronStates.map((s): [string, string] => [`heron_${s}`, `Heron: ${s} (herons.ts)`]),
  ['heron_stab', 'Heron: a stab at the water (herons.ts:222)'],
  ...['sit', 'fly', 'land'].map((s): [string, string] => [`birds_${s}`, `Small birds: ${s} (skylife.ts BIRD_STATE)`]),
  ...eagleStates.map((s): [string, string] => [`eagle_${s}`, `Eagle: ${s} (skylife-types.ts EagleState)`]),
]);
kind('first-person motion', 'src/actors/viewmodel.ts, ViewState', hand(`
fp_bow_draw  | The horn bow flexing as it is drawn, both hands (viewmodel.ts)
fp_aim_zoom  | Aim zoom (viewmodel.ts ViewState.aim)
fp_javelin   | A javelin over the shoulder, and its throw (viewmodel.ts throwT)
fp_bob       | Bob on foot and in the saddle (viewmodel.ts speed, mounted)
`));

// `--ids` prints part 1's kinds and ids and stops: a start for owners.json.
if (process.argv.includes('--ids')) {
  for (const k of kinds) console.log(`${k.name} (${k.lines.length}): ${k.lines.map((l) => l.id).join(' ')}`);
  process.exit(0);
}

// ============================================================ PART 2: V2

interface Add { id: string; text: string; owner: string }
const adds = JSON.parse(readFileSync(join(HERE, 'v2-adds.json'), 'utf8')) as Record<string, Add[] | string>;
for (const [name, list] of Object.entries(adds)) {
  if (name.startsWith('_')) continue;
  const rows = list as Add[];
  kinds.push({ name, part: 2, source: 'tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10', code: rows.length,
    lines: rows.map((a) => ({ kind: name, id: a.id, text: a.text, owner: a.owner })) });
}

// ============================================================ owners

const owners = JSON.parse(readFileSync(join(HERE, 'owners.json'), 'utf8')) as Record<string, Record<string, string>>;
const used = new Set<string>();
for (const k of kinds.filter((x) => x.part === 1)) {
  const map = owners[k.name];
  assert.ok(map, `owners.json has no section "${k.name}"`);
  for (const l of k.lines) {
    let o: string | undefined;
    if (map[l.id] !== undefined) { o = map[l.id]; used.add(`${k.name}/${l.id}`); }
    else {
      for (const [key, v] of Object.entries(map)) {
        if (key.startsWith('re:') && new RegExp(key.slice(3)).test(l.id)) { o = v; used.add(`${k.name}/${key}`); break; }
      }
      if (o === undefined && map['*'] !== undefined) { o = map['*']; used.add(`${k.name}/*`); }
    }
    l.owner = o;
  }
}
// an owner entry that matches nothing is stale
for (const [kn, map] of Object.entries(owners)) {
  if (kn.startsWith('_')) continue;
  assert.ok(kinds.some((k) => k.name === kn && k.part === 1), `owners.json section "${kn}" is not a kind`);
  for (const key of Object.keys(map)) {
    if (key.startsWith('_')) continue;
    assert.ok(used.has(`${kn}/${key}`), `owners.json ${kn}/${key} matches no line`);
  }
}

// the orders of the book, from its own headings: **0.4a The inventory** ...
const book = readFileSync(join(ROOT, 'docs/V2-BUILD.md'), 'utf8');
const ORDERS = new Set([...book.matchAll(/^\*\*(\d+\.\d+[a-z]?) /gm)].map((m) => m[1]));
for (const m of book.matchAll(/^- (\d+\.\d+[a-z]) /gm)) ORDERS.add(m[1]); // 2.1a..2.1g are listed, not headed
const STATE = /^(kept|retired): \S/;
const ORDER_REF = /\b(\d+\.\d+[a-z]?)\b/g;
function status(o: string): 'kept' | 'retired' | 'owed' {
  return o.startsWith('kept:') ? 'kept' : o.startsWith('retired:') ? 'retired' : 'owed';
}
const bad: string[] = [];
for (const k of kinds) {
  for (const l of k.lines) {
    const o = l.owner;
    if (!o) { bad.push(`${k.name}/${l.id}: no owner`); continue; }
    if (!STATE.test(o) && !/^(\d+\.\d+[a-z]?|stage \d)\b/.test(o)) bad.push(`${k.name}/${l.id}: owner "${o}" is not an order, kept or retired`);
    for (const m of o.matchAll(ORDER_REF)) if (!ORDERS.has(m[1])) bad.push(`${k.name}/${l.id}: names order ${m[1]}, which the book does not have`);
  }
  const ids = new Set<string>();
  for (const l of k.lines) { assert.ok(!ids.has(l.id), `${k.name}: id ${l.id} twice`); ids.add(l.id); }
}
assert.deepEqual(bad, [], `lines without a good owner:\n${bad.join('\n')}`);

// ============================================================ states (9.4)

// What became of each line, from tools/inventory/states.json: keyed as
// owners.json is, for every kind of both parts. A line with no state, a state
// of another word, a short line with no picture, a picture that is not there,
// or an entry that matches nothing fails the run.
type State = 'remade' | 'kept' | 'retired' | 'short';
const STATES: State[] = ['remade', 'kept', 'retired', 'short'];
const states = JSON.parse(readFileSync(join(HERE, 'states.json'), 'utf8')) as Record<string, Record<string, string>>;
const usedS = new Set<string>();
const badS: string[] = [];
for (const k of kinds) {
  const map = states[k.name];
  assert.ok(map, `states.json has no section "${k.name}"`);
  for (const l of k.lines) {
    let s: string | undefined;
    if (map[l.id] !== undefined) { s = map[l.id]; usedS.add(`${k.name}/${l.id}`); }
    else {
      for (const [key, v] of Object.entries(map)) {
        if (key.startsWith('re:') && new RegExp(key.slice(3)).test(l.id)) { s = v; usedS.add(`${k.name}/${key}`); break; }
      }
      if (s === undefined && map['*'] !== undefined) { s = map['*']; usedS.add(`${k.name}/*`); }
    }
    if (!s) { badS.push(`${k.name}/${l.id}: no state`); continue; }
    const word = s.slice(0, s.indexOf(':')) as State;
    if (!STATES.includes(word) || !/^\w+: \S/.test(s)) { badS.push(`${k.name}/${l.id}: "${s.slice(0, 40)}" is not remade, kept, retired or short`); continue; }
    if (word === 'short') {
      const pic = /; picture: (\S+)$/.exec(s);
      if (!pic) badS.push(`${k.name}/${l.id}: a short line needs "; picture: <path or none>" at its end`);
      else if (pic[1] !== 'none' && !existsSync(join(ROOT, pic[1]))) badS.push(`${k.name}/${l.id}: no picture at ${pic[1]}`);
    }
    if (word === 'retired' && !/^retired: [0-9a-f]{7,}\b/.test(s)) badS.push(`${k.name}/${l.id}: a retired line names its commit first`);
    l.state = s;
  }
}
for (const [kn, map] of Object.entries(states)) {
  if (kn.startsWith('_')) continue;
  assert.ok(kinds.some((k) => k.name === kn), `states.json section "${kn}" is not a kind`);
  for (const key of Object.keys(map)) if (!key.startsWith('_') && !usedS.has(`${kn}/${key}`)) badS.push(`states.json ${kn}/${key} matches no line`);
}
assert.deepEqual(badS, [], `lines without a good state:\n${badS.join('\n')}`);
const stateOf = (l: Line): State => l.state!.slice(0, l.state!.indexOf(':')) as State;

// ============================================================ counts

// The five the book names (V2-BUILD.md 0.4a). Each is counted again here
// straight from V1's code, not from the lines above.
const countPlaces = POIS.length;
const book5: Array<[string, string, number, number, string]> = [
  ['enemy', 'enemies', 35, Object.keys(DATA.enemies).length, 'src/game/data/enemies.ts ENEMIES'],
  ['person', 'people', 13, Object.keys(DATA.npcs).length, 'src/game/data/npcs.ts NPCS'],
  ['place', 'places', 43, countPlaces, 'src/world/layout.ts POIS'],
  ['side quest', 'side quests', 13, Object.values(quests).filter((q) => q.kind === 'side').length, 'src/game/data/quests-side.ts SIDE_QUESTS'],
  ['item', 'items', 102, Object.keys(DATA.items).length, 'src/game/data/items.ts ITEMS'],
];
const itemLines = kinds.filter((k) => itemKinds.some(([, n]) => n === k.name)).reduce((s, k) => s + k.lines.length, 0);
const linesOf = (n: string): number => (n === 'item' ? itemLines : kinds.find((k) => k.name === n)!.lines.length);

// Expected from V1's code: these are the asserted figures. Where the book's
// figure differs, the code's is used and the difference is reported.
const CODE_FIGURES: Record<string, number> = { enemy: 35, person: 13, place: 48, 'side quest': 13, item: 102 };
for (const [n, , , code, where] of book5) {
  assert.equal(code, CODE_FIGURES[n], `V1's code now has ${code} ${n} lines in ${where}; it had ${CODE_FIGURES[n]}`);
  assert.equal(linesOf(n), code, `inventory has ${linesOf(n)} ${n} lines, V1's code ${code}`);
}
for (const k of kinds) assert.equal(k.lines.length, k.code, `${k.name}: ${k.lines.length} lines, ${k.code} in code`);
// parsed against imported, where both exist
assert.equal(kinds.find((k) => k.name === 'sound effect')!.lines.length, union('audio/audio.ts', 'SfxId').length, 'SFX keys and SfxId differ');
assert.equal(kinds.find((k) => k.name === 'ambient loop')!.lines.length, union('audio/audio.ts', 'LoopId').length, 'LOOPS keys and LoopId differ');

// ============================================================ write

const tally = (ls: Line[]): Record<'owed' | 'kept' | 'retired', number> => {
  const t = { owed: 0, kept: 0, retired: 0 };
  for (const l of ls) t[status(l.owner!)]++;
  return t;
};
const all = kinds.flatMap((k) => k.lines);
const tAll = tally(all);
const tallyS = (ls: Line[]): Record<State, number> => {
  const t = { remade: 0, kept: 0, retired: 0, short: 0 };
  for (const l of ls) t[stateOf(l)]++;
  return t;
};
const sAll = tallyS(all);
const p1 = kinds.filter((k) => k.part === 1);
const p2 = kinds.filter((k) => k.part === 2);

const out: string[] = [];
out.push('# The inventory');
out.push('');
out.push('Orders 0.4a and 9.4. Written by `tools/inventory/inventory.ts`; do not');
out.push('edit it by hand. Owners live in `tools/inventory/owners.json` (part 1)');
out.push('and `tools/inventory/v2-adds.json` (part 2), what became of each line');
out.push('in `tools/inventory/states.json`. Part 1 is read from V1 as it shipped');
out.push('(v1-control, c24e8d3, checked out at `.control/src`). Run it again with');
out.push('`node tools/inventory/inventory.ts`.');
out.push('');
out.push('Each line is one thing: its id, what it is, and after the arrow the');
out.push('order that remakes or builds it, or "kept" with the reason, or');
out.push('"retired" with what takes its place. "stage N" means no order names it,');
out.push('and it goes to the stage whose chapters first use it. Part 1 is read');
out.push("from V1's code and data; each kind names its source. Part 2 is what");
out.push('the book adds that V1 never had: every motion a beat of section 10');
out.push('asks for, and every thing the orders build. The harness of stages 0');
out.push('and 1 is not a thing in the game and is not listed.');
out.push('');
out.push('After "now" is what became of it (order 9.4), decided from the code and');
out.push('the git log at 10c6945: **remade** (V2 has rebuilt it, with the commit),');
out.push("**kept** (V1's version stands by decision, with the decision),");
out.push('**retired** (removed, with the commit) or **short** (V2 owed it and fell');
out.push('short of it or did not reach it, with the reason and a picture under');
out.push('`docs/look/` where one exists).');
out.push('');
out.push(`Lines: ${all.length}. Remade: ${sAll.remade}. Kept: ${sAll.kept}. Retired: ${sAll.retired}.`);
out.push(`Short: ${sAll.short}.`);
out.push('');
out.push("## The book's five counts");
out.push('');
out.push('| Kind        | Book | V1 code | Lines | Source                       |');
out.push('|-------------|------|---------|-------|------------------------------|');
for (const [n, label, bk, code, where] of book5) {
  const src2 = where.replace('src/game/data/', '').replace('src/world/', '');
  out.push(`| ${label.padEnd(11)} | ${String(bk).padStart(4)} | ${String(code).padStart(7)} | ${String(linesOf(n)).padStart(5)} | ${src2.padEnd(28)} |`);
}
out.push('');
const nonNpc = (POIS as any[]).filter((p) => p.kind !== 'npc').length;
out.push(`V1's code has ${countPlaces} named places in \`POIS\`, not 43. The book's`);
out.push(`figure matches the ${nonNpc} that are not of kind \`npc\` (the elder's,`);
out.push("healer's, horse-master's and eagle hunter's homes and the smith's");
out.push('stall). All of them are listed.');
out.push('');
out.push('## Counts by kind');
out.push('');
out.push('| Part | Kind                | Lines | Remade | Kept | Retired | Short |');
out.push('|------|---------------------|-------|--------|------|---------|-------|');
for (const k of kinds) {
  const t = tallyS(k.lines);
  out.push(`| ${String(k.part).padEnd(4)} | ${k.name.padEnd(19)} | ${String(k.lines.length).padStart(5)} | ${String(t.remade).padStart(6)} | ${String(t.kept).padStart(4)} | ${String(t.retired).padStart(7)} | ${String(t.short).padStart(5)} |`);
}
out.push('');
const section = (title: string, list: Kind[]): void => {
  out.push(`## ${title}`);
  out.push('');
  for (const k of list) {
    out.push(`### ${k.name} (${k.lines.length})`);
    out.push('');
    out.push(`From ${k.source}.`);
    out.push('');
    for (const l of k.lines) {
      const w = stateOf(l);
      out.push(`- \`${l.id}\` ${l.text} -> ${l.owner}. Now **${w}**:${l.state!.slice(w.length + 1)}`);
    }
    out.push('');
  }
};
section("Part 1: what V1 has", p1);
section('Part 2: what V2 adds', p2);
writeFileSync(join(ROOT, 'docs/INVENTORY.md'), out.join('\n'));

// ============================================================ print

const pad = (s: string, n: number): string => s.padEnd(n);
console.log(`inventory: ${all.length} lines, ${p1.length + p2.length} kinds -> docs/INVENTORY.md`);
for (const k of kinds) {
  const t = tallyS(k.lines);
  console.log(`  ${k.part} ${pad(k.name, 20)} ${String(k.lines.length).padStart(4)}  remade ${t.remade}, kept ${t.kept}, retired ${t.retired}, short ${t.short}`);
}
console.log(`owed ${tAll.owed}, kept ${tAll.kept}, retired ${tAll.retired}; none without an owner`);
console.log(`now: remade ${sAll.remade}, kept ${sAll.kept}, retired ${sAll.retired}, short ${sAll.short}; none without a state`);
for (const [n, label, bk, code] of book5) {
  const note = bk === code ? 'as the book says' : `the book says ${bk}`;
  console.log(`count ${pad(label, 12)} ${String(code).padStart(4)} in V1's code, ${String(linesOf(n)).padStart(4)} lines (${note})`);
}
