// Data integrity: every id referenced anywhere exists, every quest is
// reachable, dialogue fits a phone, spawn caps hold.
// Run: node tests/data.test.ts

import assert from 'node:assert/strict';
import type { Archetype, Objective, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { POIS } from '../src/world/layout.ts';

const { items, skills, enemies, spawns, npcs, quests, activities, happenings } = DATA;
const poiIds = new Set(POIS.map((p) => p.id));
const groupIds = new Set(spawns.map((g) => g.id));
const ICONS = new Set('sabre spear axe bow javelin coat hat boots charm saddle bridle blanket flask food pelt fang stone gold herb feather key relic scroll coin lotus ribbon horn heart'.split(' '));
const PICKUP_KINDS = new Set(['lamb', 'snow_lotus', 'ribbon', 'petroglyph', 'feather', 'cache']);
const INTERACT_TARGETS = new Set(['barrow_door', 'gold_door', 'ribbon_pole']);
const EAGLE_TAGS = new Set(['waking_stones']);
const ROOMS = new Set(['antechamber', 'hall_forty', 'ossuary', 'chasm', 'guardian_vault', 'gold_chamber']);
const MAX_LINE = 140;

let checks = 0;
const ok = (cond: unknown, msg: string): void => {
  checks++;
  assert.ok(cond, msg);
};

// ------------------------------------------------------------ items
for (const [id, it] of Object.entries(items)) {
  ok(it.id === id, `item id mismatch ${id}`);
  ok(ICONS.has(it.icon), `item ${id} has unknown icon ${it.icon}`);
  ok(it.desc.length > 0 && it.desc.length <= MAX_LINE, `item ${id} desc length ${it.desc.length}`);
  if (it.slot) {
    ok(!!it.look, `equippable ${id} needs a look`);
    ok(it.kind === 'weapon' || it.kind === 'armor' || it.kind === 'tack', `slotted ${id} kind ${it.kind}`);
  }
  if (it.kind === 'weapon') {
    ok(it.weaponClass && it.damage && it.damage > 0, `weapon ${id} needs class and damage`);
    ok(it.slot === (it.weaponClass === 'bow' || it.weaponClass === 'javelin' ? 'ranged' : 'melee'), `weapon ${id} slot`);
  }
  if (it.kind === 'consumable') ok(it.heal !== undefined || it.buff !== undefined, `consumable ${id} does nothing`);
}
for (const c of ['sabre', 'spear', 'axe', 'bow', 'javelin']) {
  const ws = Object.values(items).filter((i) => i.weaponClass === c);
  ok(ws.length >= 4, `need >=4 ${c} tiers, have ${ws.length}`);
  ok(Math.min(...ws.map((w) => w.level ?? 1)) <= 5 && Math.max(...ws.map((w) => w.level ?? 1)) >= 12, `${c} tiers should span 1-15`);
}
for (const s of ['coat', 'hat', 'boots', 'charm', 'saddle', 'bridle', 'blanket']) {
  ok(Object.values(items).filter((i) => i.slot === s).length >= 3, `need >=3 items for slot ${s}`);
}
ok(Object.values(items).filter((i) => i.rarity === 'legendary').length >= 4, 'a few legendaries');

// ------------------------------------------------------------ skills
const sk = Object.values(skills);
ok(sk.length === 10, 'ten skills');
ok(new Set(sk.map((s) => s.move)).size === 10, 'every move used once');
for (const c of ['sabre', 'spear', 'axe', 'bow', 'javelin']) ok(sk.filter((s) => s.weapon === c).length === 2, `two ${c} skills`);
// the levels to 20 (order 8.8): the last skill opens in the fourth band
ok(Math.min(...sk.map((s) => s.unlockLevel)) === 2 && Math.max(...sk.map((s) => s.unlockLevel)) === 14, 'unlocks spread 2..14');
for (const s of sk) ok(ICONS.has(s.icon), `skill ${s.id} icon`);

// ------------------------------------------------------------ enemies
for (const [id, e] of Object.entries(enemies)) {
  ok(e.id === id, `enemy id ${id}`);
  for (const l of e.loot) ok(items[l.item], `enemy ${id} drops unknown item ${l.item}`);
  ok(e.tenge[0] <= e.tenge[1], `enemy ${id} tenge range`);
  ok(e.armor >= 0 && e.armor <= 0.8, `enemy ${id} armor`);
  if (e.tier === 'elite' || e.tier === 'boss') ok(!!e.title, `${id} needs a title`);
}
const normalArchetypes = new Set(Object.values(enemies).filter((e) => e.tier === 'normal').map((e) => e.archetype));
for (const a of normalArchetypes) ok(Object.values(enemies).some((e) => e.archetype === a && e.tier === 'rare'), `archetype ${a} needs a rare`);
for (const id of ['grey_mother', 'ak_bars', 'stone_captain', 'ghost_bek']) ok(enemies[id]?.tier === 'elite', `elite ${id}`);
// the levels to 20 (order 8.8): each boss at its chapter's level less one, the Khan at the top
ok(enemies.storm_walker.archetype === 'giant' && enemies.storm_walker.level >= 15 && enemies.storm_walker.level <= 16, 'storm walker');
ok(enemies.tomb_guardian.archetype === 'guardian' && enemies.tomb_guardian.level >= 17, 'tomb guardian');
ok(enemies.altyn_khan.archetype === 'khan' && enemies.altyn_khan.level === 20 && enemies.altyn_khan.tier === 'boss', 'altyn khan');
const band: Partial<Record<Archetype, [number, number]>> = {
  wolf: [1, 4], boar: [4, 6], raider: [5, 11], leopard: [7, 10], stone: [10, 12], ghostRider: [12, 15], wight: [16, 18], wightArcher: [16, 18],
};
for (const e of Object.values(enemies)) {
  const b = band[e.archetype];
  // the barrow's hounds are wolves of the dead's level (order 8.3)
  // (and the barrow's dead after the Khan are their own twins at 20, order 8.7)
  if (e.of) ok(e.level === 20 && enemies[e.of] !== undefined, `${e.id} a twin at 20 of ${e.of}`);
  else if (b && e.id !== 'grave_hound') ok(e.level >= b[0] && e.level <= b[1], `${e.id} level ${e.level} outside band ${b}`);
}

// ------------------------------------------------------------ spawns
ok(groupIds.size === spawns.length, 'spawn group ids unique');
for (const g of spawns) {
  ok(enemies[g.enemy], `spawn ${g.id} unknown enemy ${g.enemy}`);
  ok(g.poi ? poiIds.has(g.poi) : g.x !== undefined && g.z !== undefined, `spawn ${g.id} needs a poi or x/z`);
  ok(g.count >= 1 && g.count <= 6, `spawn ${g.id} count ${g.count}`);
  if (g.room) ok(ROOMS.has(g.room), `spawn ${g.id} room ${g.room}`);
  if (g.whenStep) {
    const [qid, s] = g.whenStep.split(':');
    ok(quests[qid] && Number(s) < quests[qid].steps.length, `spawn ${g.id} whenStep ${g.whenStep}`);
  }
  if (g.x !== undefined) ok(Math.abs(g.x) <= 250 && Math.abs(g.z!) <= 250, `spawn ${g.id} out of zone`);
}
// live caps: always-on overworld groups per phase, plus the largest conditional group
const PHASES: TimePhase[] = ['dawn', 'day', 'dusk', 'night'];
const caps: string[] = [];
for (const ph of PHASES) {
  const inPhase = spawns.filter((g) => !g.room && (!g.phases || g.phases.includes(ph)));
  const base = inPhase.filter((g) => !g.whenStep && !g.whenFlag).reduce((s, g) => s + g.count, 0);
  const extra = Math.max(0, ...inPhase.filter((g) => g.whenStep || g.whenFlag).map((g) => g.count));
  caps.push(`${ph} ${base}+${extra}`);
  ok(base + extra <= 46, `too many live enemies at ${ph}: ${base}+${extra}`);
}
// (before the Khan falls: the summer's twins, order 8.7, stand in their places after it)
const barrow = spawns.filter((g) => g.room && g.whenFlag !== 'khan:fallen').reduce((s, g) => s + g.count, 0);
ok(spawns.filter((g) => g.room && g.whenFlag === 'khan:fallen').reduce((s, g) => s + g.count, 0) <= 24, 'the barrow after the Khan');
ok(barrow <= 24, `barrow population ${barrow}`);
// every area has enemies
for (const poi of ['wolf_meadows', 'reed_marsh', 'poplar_grove', 'leopard_crags', 'lotus_ledge', 'kurgan_field', 'stone_ring', 'riders_ridge', 'wolf_den', 'storm_ground']) {
  const p = POIS.find((q) => q.id === poi)!;
  const near = spawns.some((g) => {
    const gx = g.poi ? POIS.find((q) => q.id === g.poi)!.x : g.x!;
    const gz = g.poi ? POIS.find((q) => q.id === g.poi)!.z : g.z!;
    return Math.hypot(gx - p.x, gz - p.z) <= p.r + 30;
  });
  ok(near, `no enemies near ${poi}`);
}
for (const r of ROOMS) ok(spawns.some((g) => g.room === r), `room ${r} empty`);

// ------------------------------------------------------------ npcs
for (const [id, n] of Object.entries(npcs)) {
  ok(n.id === id && poiIds.has(n.poi), `npc ${id} poi ${n.poi}`);
  ok(n.barks.length >= 2, `npc ${id} barks`);
  for (const b of n.barks) ok(b.length <= MAX_LINE, `npc ${id} bark too long: ${b}`);
  for (const v of n.vendor ?? []) ok(items[v.item], `npc ${id} sells unknown ${v.item}`);
}
for (const id of ['elder', 'smith', 'healer', 'hunter', 'bard', 'trader', 'kokpar_master', 'race_steward', 'horsemaster', 'eagle_hunter']) ok(npcs[id], `npc ${id} required`);
ok(npcs.horsemaster.poi === 'herd_yurt' && npcs.eagle_hunter.poi === 'eagle_hut', 'horsemaster / eagle hunter placement');
ok(Object.values(npcs).filter((n) => n.look === 'child').length >= 2, 'children');

// ------------------------------------------------------------ activities
for (const [id, a] of Object.entries(activities)) {
  ok(a.id === id && poiIds.has(a.poi), `activity ${id}`);
  for (const r of Object.values(a.rewards)) for (const it of r.items ?? []) ok(items[it.item], `activity ${id} rewards unknown ${it.item}`);
  if (a.kind === 'kokpar') ok(a.medals.gold > a.medals.silver && a.medals.silver > a.medals.bronze, `${id} medal order`);
  else ok(a.medals.gold < a.medals.silver && a.medals.silver < a.medals.bronze, `${id} medal order`);
}

// ------------------------------------------------------------ quests
const speakers = new Set([...Object.keys(npcs), ...Object.keys(enemies), 'player']);
const checkLines = (where: string, lines: Array<{ who: string; text: string }> | undefined): void => {
  for (const l of lines ?? []) {
    ok(speakers.has(l.who), `${where}: unknown speaker ${l.who}`);
    ok(l.text.length <= MAX_LINE, `${where}: line too long (${l.text.length}): ${l.text}`);
  }
};
const checkObjective = (where: string, o: Objective): void => {
  switch (o.type) {
    case 'talk': ok(npcs[o.npc], `${where}: npc ${o.npc}`); break;
    case 'kill':
      if (o.enemy) ok(enemies[o.enemy], `${where}: enemy ${o.enemy}`);
      if (o.group) ok(groupIds.has(o.group), `${where}: group ${o.group}`);
      if (o.archetype) ok(Object.values(enemies).some((e) => e.archetype === o.archetype), `${where}: archetype ${o.archetype}`);
      // the enemy must actually spawn somewhere
      ok(spawns.some((g) => (!o.group || g.id === o.group) && (!o.enemy || g.enemy === o.enemy) && (!o.archetype || enemies[g.enemy].archetype === o.archetype)), `${where}: nothing spawns to kill`);
      break;
    case 'reach': ok(poiIds.has(o.poi), `${where}: poi ${o.poi}`); break;
    case 'collect': ok(items[o.item], `${where}: item ${o.item}`); ok(Object.values(enemies).some((e) => e.loot.some((l) => l.item === o.item)), `${where}: ${o.item} never drops`); break;
    case 'pickup': ok(PICKUP_KINDS.has(o.kind), `${where}: pickup kind ${o.kind}`); break;
    case 'interact': ok(INTERACT_TARGETS.has(o.target), `${where}: interact ${o.target}`); break;
    case 'eagle_mark': ok(EAGLE_TAGS.has(o.tag) || groupIds.has(o.tag) || poiIds.has(o.tag), `${where}: eagle tag ${o.tag}`); break;
    case 'activity': ok(activities[o.activity], `${where}: activity ${o.activity}`); break;
    default: break;
  }
};
for (const [id, q] of Object.entries(quests)) {
  ok(q.id === id, `quest id ${id}`);
  ok(q.steps.length > 0, `quest ${id} has steps`);
  if (q.giver) ok(npcs[q.giver], `quest ${id} giver ${q.giver}`);
  for (const r of q.requires ?? []) ok(quests[r], `quest ${id} requires unknown ${r}`);
  for (const it of q.reward.items ?? []) ok(items[it.item], `quest ${id} rewards unknown ${it.item}`);
  ok(q.summary.length <= 160, `quest ${id} summary too long`);
  checkLines(`${id} intro`, q.intro);
  q.steps.forEach((st, i) => {
    ok(st.text.length <= 100, `${id}:${i} tracker text too long`);
    ok(st.objectives.length > 0, `${id}:${i} no objectives`);
    if (st.marker) ok(poiIds.has(st.marker) || groupIds.has(st.marker), `${id}:${i} marker ${st.marker}`);
    for (const o of st.objectives) checkObjective(`${id}:${i}`, o);
    for (const g of st.give ?? []) ok(items[g.item], `${id}:${i} gives unknown ${g.item}`);
    checkLines(`${id}:${i} outro`, st.outro);
  });
}
// reachability: closure over requires
const reachable = new Set<string>();
for (let changed = true; changed; ) {
  changed = false;
  for (const q of Object.values(quests)) {
    if (!reachable.has(q.id) && (q.requires ?? []).every((r) => reachable.has(r))) {
      reachable.add(q.id);
      changed = true;
    }
  }
}
for (const id of Object.keys(quests)) ok(reachable.has(id), `quest ${id} unreachable`);

// V2 4.1: the horse comes before the bow (the horse follows the wolves, the bow the horse, the courier the bow);
// chapter 7, Riders in Red, between the eagle and the stones (order 6.5)
const MAIN = ['mq_arrival', 'mq_wolves', 'mq_horse', 'mq_bow', 'mq_courier', 'mq_eagle', 'ch7_mares', 'mq_stones', 'ch9_feast', 'mq_riders', 'ch11_verse', 'mq_storm', 'ch13_gold', 'ch14_meadow', 'mq_barrow', 'mq_khan'];
ok(JSON.stringify(DATA.mainOrder) === JSON.stringify(MAIN), 'main order');
MAIN.forEach((id, i) => {
  const q = quests[id];
  ok(q.kind === 'main' && q.intro && q.intro.length, `${id} main with intro`);
  if (i > 0) ok(q.requires?.includes(MAIN[i - 1]), `${id} chains from ${MAIN[i - 1]}`);
  if (i > 0) ok(q.level >= quests[MAIN[i - 1]].level, `${id} level climbs`);
});
ok(quests.mq_arrival.level === 1 && quests.mq_khan.level === 20, 'main levels 1 -> 20');
// the bow is the bow chapter's: Erbol hands it over at its first step, and nothing before it gives a bow
ok(quests.mq_bow.steps[0].setOnDone?.includes('unlock:bow') && quests.mq_bow.steps[0].give?.some((g) => g.item === 'bow_recurve'), 'bow unlock in the bow chapter');
for (const id of MAIN.slice(0, MAIN.indexOf('mq_bow'))) {
  const q = quests[id];
  ok(!q.reward.unlock?.includes('unlock:bow') && !q.steps.some((st) => st.setOnDone?.includes('unlock:bow') || st.setOnStart?.includes('unlock:bow')), `${id} unlocks the bow before its chapter`);
  ok(![...(q.reward.items ?? []), ...q.steps.flatMap((st) => st.give ?? [])].some((g) => items[g.item]?.weaponClass === 'bow'), `${id} gives a bow before its chapter`);
}
ok(Object.values(quests).filter((q) => q.kind === 'side').length >= 8, '8+ side quests');
ok(Object.values(quests).filter((q) => q.kind === 'bounty').length >= 9, '9+ bounties');
for (const [id, h] of Object.entries(happenings)) {
  const q = quests[h.quest];
  ok(q && q.kind === 'happening' && q.steps.length === 1 && h.seconds > 0, `happening ${id}`);
  if (h.poi) ok(poiIds.has(h.poi), `happening ${id} poi`);
}
for (const id of ['hap_wolf_raid', 'hap_stampede', 'hap_caravan', 'hap_ghost_procession', 'hap_storm_front']) ok(happenings[id], `happening ${id}`);
// every pickup kind is used by some quest, with the counts the presentation places
const pickupNeeds: Record<string, number> = {};
for (const q of Object.values(quests)) for (const st of q.steps) for (const o of st.objectives) if (o.type === 'pickup') pickupNeeds[o.kind] = Math.max(pickupNeeds[o.kind] ?? 0, o.count);
assert.deepEqual(pickupNeeds, { lamb: 5, snow_lotus: 6, ribbon: 9, petroglyph: 7, feather: 5, cache: 12 });
// vista quest covers every vista
const vistas = POIS.filter((p) => p.kind === 'vista').map((p) => p.id).sort();
const vq = quests.sq_vistas.steps[0].objectives.filter((o) => o.type === 'reach').map((o) => (o as { poi: string }).poi).sort();
assert.deepEqual(vq, vistas);

console.log(`data ok: ${checks} checks; live enemies per phase: ${caps.join(', ')}; barrow ${barrow}`);
