// Levels to 20 (order 8.8; V2-PLAN 6, "Levels and reward"; V2-BUILD 10's chapter levels). Done when: the main story
// alone brings a rider to chapters 1 to 4 at their level and to each later chapter a level under it, give or take a
// quarter of the next level; a bot that only hunts crosses every band; and a save from before keeps its level or
// gains. The bots here are the logic's view of one, as tests/logic.test.ts plays the chain: the kills each step asks
// for and nothing more, so what they earn is what the story pays. Run: node tests/levels.test.ts

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, Medal, TimePhase, WeaponClass } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { type Logic, LEVELS_20, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { AT_LEVEL_CHAPTERS, BAND, MAX_LEVEL, XP_TO_NEXT, arrivalLevel, xpForLevel, xpLevelFactor } from '../src/game/progression.ts';

// ------------------------------------------------------------ harness

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

interface Rig {
  bus: Emitter<GameEvents>;
  logic: Logic;
  world: { ph: TimePhase; mounted: boolean };
  here?: string;
  kills: number;
}

function rig(seed = 7, storage = new MemStorage()): Rig {
  const bus = new Emitter<GameEvents>();
  const world = { ph: 'day' as TimePhase, mounted: false };
  const logic = createLogic(bus, { phase: () => world.ph, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => world.mounted }, storage, { seed });
  const r: Rig = { bus, logic, world, kills: 0 };
  bus.on('quest:step', () => {
    if (r.here) bus.emit('poi:enter', { poi: r.here });
  });
  return r;
}
function killGroup(r: Rig, group: string, n: number, o: { mounted?: boolean; weapon?: WeaponClass } = {}): void {
  const g = DATA.spawns.find((s) => s.id === group);
  assert.ok(g, `unknown group ${group}`);
  const def = DATA.enemies[g.enemy];
  for (let i = 0; i < n; i++) {
    r.kills++;
    r.bus.emit('enemy:killed', { def, group, x: 0, y: 0, z: 0, mounted: o.mounted ?? r.world.mounted, weaponClass: o.weapon ?? 'sabre' });
  }
  r.logic.autoEquip();
}
const enter = (r: Rig, poi: string): void => {
  r.here = poi;
  r.bus.emit('poi:enter', { poi });
};
const talk = (r: Rig, npc: string) => r.logic.talk(npc);
const phase = (r: Rig, ph: TimePhase): void => {
  r.world.ph = ph;
  r.bus.emit('time:phase', { phase: ph });
};
const activity = (r: Rig, id: string, score: number, medal: Medal): void => r.bus.emit('activity:done', { activity: id, score, medal });
const flag = (r: Rig, ...fs: string[]): void => {
  for (const f of fs) r.logic.setFlag(f);
};
const done = (r: Rig, q: string): void => assert.ok(r.logic.completions(q) > 0, `${q} should be done (step ${r.logic.progress(q)?.step}: ${JSON.stringify(r.logic.objectiveLines(q))})`);

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

/** The levels section 10 gives the chapters, in the chain's order. */
const CHAPTER_LEVELS: Record<string, number> = {
  mq_arrival: 1, mq_wolves: 2, mq_horse: 3, mq_bow: 4, mq_courier: 5, mq_eagle: 7, ch7_mares: 8, mq_stones: 10,
  ch9_feast: 11, mq_riders: 12, ch11_verse: 13, mq_storm: 15, ch13_gold: 16, ch14_meadow: 17, mq_barrow: 18, mq_khan: 20,
};
const total = (L: Logic): number => xpForLevel(L.level) + L.xp;
/** A total of xp as a level with its fraction (7.25 is a quarter into level 7). */
const asLevel = (xp: number): number => {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++;
  return l >= MAX_LEVEL ? l : l + (xp - xpForLevel(l)) / XP_TO_NEXT[l];
};

// ------------------------------------------------------------ the curve and what rises with it

test('the curve: capped at 20, V1\'s figures to 13, then 400 more a level', () => {
  assert.equal(MAX_LEVEL, 20);
  assert.equal(BAND * 5, MAX_LEVEL, 'five bands of four');
  assert.deepEqual(XP_TO_NEXT.slice(1, 13), [300, 550, 850, 1200, 1600, 2000, 2400, 2800, 3200, 3600, 4000, 4400], 'V1 to 13');
  assert.deepEqual(XP_TO_NEXT.slice(13, 20), [4800, 5200, 5600, 6000, 6400, 6800, 7200], '4,800 from 13, then 400 a level to 20');
  assert.equal(XP_TO_NEXT[20], 0);
  assert.equal(xpForLevel(20), 68900);
  // past the cap nothing more comes
  const r = rig();
  r.logic.addXp(1e6);
  assert.equal(r.logic.level, 20);
  assert.equal(r.logic.xp, 0);
  assert.equal(r.logic.xpToNext, 0);
});

test('every chapter takes section 10\'s level; enemies, skills and gear rise with them', () => {
  assert.deepEqual(DATA.mainOrder, Object.keys(CHAPTER_LEVELS));
  for (const [id, l] of Object.entries(CHAPTER_LEVELS)) assert.equal(DATA.quests[id].level, l, id);
  const E = DATA.enemies;
  assert.equal(E.altyn_khan.level, 20, 'the Khan is level 20');
  // the bosses and elites at the chapter that meets them
  assert.ok(E.storm_walker.level >= 15 && E.tomb_guardian.level >= 17 && E.ghost_bek.level >= 12 && E.stone_captain.level >= 10);
  // no story fight asks for an enemy four levels over its chapter
  for (const id of DATA.mainOrder) {
    for (const st of DATA.quests[id].steps) {
      for (const o of st.objectives) {
        if (o.type !== 'kill') continue;
        const groups = DATA.spawns.filter((g) => (!o.group || g.id === o.group) && (!o.enemy || g.enemy === o.enemy) && (!o.archetype || E[g.enemy].archetype === o.archetype));
        const lo = Math.min(...groups.map((g) => E[g.enemy].level));
        assert.ok(lo < DATA.quests[id].level + 4, `${id} asks for L${lo} at L${DATA.quests[id].level}`);
      }
    }
  }
  // the skills spread over the bands, each stance's move open by the level the story brings a rider to its beat
  const sk = Object.values(DATA.skills);
  assert.equal(Math.min(...sk.map((s) => s.unlockLevel)), 2);
  assert.ok(Math.max(...sk.map((s) => s.unlockLevel)) >= 13, 'skills reach into the fourth band');
  const beats: Record<string, string> = { sk_whirlwind: 'mq_wolves', sk_impale: 'mq_eagle', sk_sweep: 'ch7_mares', sk_riposte: 'ch7_mares' };
  for (const [skill, beat] of Object.entries(beats)) {
    const i = DATA.mainOrder.indexOf(beat);
    assert.ok(DATA.skills[skill].unlockLevel <= arrivalLevel(i, DATA.quests[beat].level), `${skill} open by its beat in ${beat}`);
  }
  // gear: each weapon kind steps up to the last band, and every body slot has a piece in it
  for (const c of ['sabre', 'spear', 'axe', 'bow', 'javelin']) {
    const ls = Object.values(DATA.items).filter((i) => i.weaponClass === c).map((i) => i.level ?? 1).sort((a, b) => a - b);
    assert.ok(ls[0] <= 3 && ls[ls.length - 1] >= 17, `${c} steps ${ls}`);
    for (let k = 1; k < ls.length; k++) assert.ok(ls[k] - ls[k - 1] <= 6, `${c}: no gap over a band and a half (${ls})`);
  }
  for (const s of ['coat', 'hat', 'boots', 'charm']) {
    assert.ok(Object.values(DATA.items).some((i) => i.slot === s && (i.level ?? 1) >= 17), `a ${s} in the last band`);
  }
  // a weapon's damage keeps pace with its level: (damage + the rider's attack) over a same-level enemy's health, as V1
  for (const it of Object.values(DATA.items)) {
    if (!it.damage) continue;
    const L = it.level ?? 1;
    const share = (it.damage + 2 * (L - 1)) / (45 + 26 * (L - 1));
    assert.ok(share > 0.15 && share < 0.3, `${it.id} L${L} damage ${it.damage}: ${share.toFixed(2)} of a foe`);
  }
  // every piece of gear is in a shop or drops from something, and prices rise with the level
  const sold = new Set(Object.values(DATA.npcs).flatMap((n) => (n.vendor ?? []).map((v) => v.item)));
  const dropped = new Set(Object.values(E).flatMap((e) => e.loot.map((l) => l.item)));
  const given = new Set([
    ...Object.values(DATA.quests).flatMap((q) => [...(q.reward.items ?? []), ...q.steps.flatMap((s) => s.give ?? [])].map((g) => g.item)),
    ...Object.values(DATA.activities).flatMap((a) => Object.values(a.rewards).flatMap((w) => (w.items ?? []).map((g) => g.item))),
  ]);
  for (const it of Object.values(DATA.items)) {
    if (it.kind !== 'weapon' && it.kind !== 'armor') continue;
    assert.ok(sold.has(it.id) || dropped.has(it.id) || given.has(it.id), `${it.id} is nowhere to be had`);
  }
  const smith = DATA.npcs.smith.vendor!.map((v) => DATA.items[v.item]).filter((i) => i.kind === 'weapon' || i.kind === 'armor');
  assert.ok(Math.max(...smith.map((i) => i.level ?? 1)) >= 13, 'the smith\'s stock reaches the fourth band');
});

// ------------------------------------------------------------ the main story alone

/** Plays the main chain with the kills each step asks for and nothing else; the total xp as each chapter is taken up. */
function mainStory(): { arrive: Record<string, number>; end: number; level: number } {
  const r = rig(11);
  const L = r.logic;
  L.reset();
  const arrive: Record<string, number> = {};
  const seen = new Set<string>();
  const look = (): void => {
    for (const id of DATA.mainOrder) if (!seen.has(id) && (L.questState(id) === 'active' || L.completions(id) > 0)) {
      seen.add(id);
      arrive[id] = total(L);
    }
  };
  r.bus.on('quest:started', look);
  look();
  // 1. The Summer Road
  enter(r, 'bridge');
  enter(r, 'camp');
  talk(r, 'elder');
  done(r, 'mq_arrival');
  look();
  // 2. Grass Taller Than a Saddle
  enter(r, 'wolf_meadows');
  killGroup(r, 'q_wolves', 6);
  enter(r, 'camp');
  talk(r, 'elder');
  done(r, 'mq_wolves');
  // 3. A Horse Is the Wind
  enter(r, 'sky_rim');
  talk(r, 'horsemaster');
  r.bus.emit('horse:tamed', {});
  r.world.mounted = true;
  r.bus.emit('player:mount', { mounted: true });
  r.bus.emit('horse:named', { name: 'Tulpar' });
  r.bus.emit('player:mount', { mounted: true, run: 7 });
  done(r, 'mq_horse');
  // 4. The Still Moment
  enter(r, 'camp');
  talk(r, 'hunter');
  for (let i = 0; i < 5; i++) r.bus.emit('target:hit', {});
  r.bus.emit('reins:held', {});
  for (let i = 0; i < 5; i++) r.bus.emit('lane:hit', { still: false, gallop: true });
  enter(r, 'wolf_meadows');
  killGroup(r, 'wm_pack', 3, { weapon: 'bow', mounted: true });
  enter(r, 'camp');
  talk(r, 'hunter');
  done(r, 'mq_bow');
  // 5. The Lotus Ride
  talk(r, 'elder');
  activity(r, 'courier_lotus', 92, 'silver');
  enter(r, 'lotus_mouth');
  killGroup(r, 'q_courier_raiders', 4, { mounted: true });
  enter(r, 'eagle_hut');
  talk(r, 'eagle_hunter');
  done(r, 'mq_courier');
  // 6. Wings Over the Field
  enter(r, 'leopard_crags');
  flag(r, 'climb:eyrie');
  r.world.mounted = false;
  killGroup(r, 'eyrie_leopards', 4);
  talk(r, 'eagle_hunter');
  r.world.mounted = true;
  for (let i = 0; i < 3; i++) r.bus.emit('eagle:mark', { tag: 'waking_stones' });
  enter(r, 'camp');
  talk(r, 'elder');
  done(r, 'mq_eagle');
  // 7. Riders in Red
  flag(r, 'mares:horn', 'mares:caught', 'mares:turned', 'mares:camp');
  killGroup(r, 'mares_wolves', 3);
  flag(r, 'mares:loose', 'mares:karabas', 'mares:plaque', 'mares:home');
  done(r, 'ch7_mares');
  // 8. When the Stones Wake
  enter(r, 'camp');
  talk(r, 'smith');
  flag(r, 'puzzle:circle');
  phase(r, 'dusk');
  enter(r, 'kurgan_field');
  killGroup(r, 'field_stones', 5);
  enter(r, 'stone_ring');
  killGroup(r, 'ring_captain', 1);
  phase(r, 'night');
  enter(r, 'camp');
  talk(r, 'elder');
  flag(r, 'move:up', 'yurt:high');
  done(r, 'mq_stones');
  // 9. Feast of Four Roads
  flag(r, 'feast:in');
  talk(r, 'shepherd');
  flag(r, 'feast:bout');
  talk(r, 'elder');
  enter(r, 'kokpar_field');
  flag(r, 'feast:host', 'feast:round');
  talk(r, 'elder');
  done(r, 'ch9_feast');
  // 10. The Host on the Ridge
  enter(r, 'riders_ridge');
  flag(r, 'riders:beside');
  killGroup(r, 'ridge_host', 5, { mounted: true });
  killGroup(r, 'ridge_bek', 1, { mounted: true, weapon: 'spear' });
  phase(r, 'dawn');
  enter(r, 'campfire');
  talk(r, 'bard');
  done(r, 'mq_riders');
  // 11. The Verse No One Sings
  phase(r, 'night');
  flag(r, 'verse:across', 'climb:veil', 'verse:read', 'verse:sung');
  done(r, 'ch11_verse');
  // 12. Tengri's Table: the move down (when the chapter opens with it), then the Walker
  phase(r, 'day');
  enter(r, 'camp');
  for (let i = 0; i < 3 && L.progress('mq_storm')?.step !== undefined && DATA.quests.mq_storm.steps[L.progress('mq_storm')!.step].objectives[0].type !== 'kill'; i++) {
    const st = DATA.quests.mq_storm.steps[L.progress('mq_storm')!.step];
    const o = st.objectives[0];
    if (o.type === 'talk') talk(r, o.npc);
    else if (o.type === 'flag') flag(r, o.flag);
    else if (o.type === 'reach') enter(r, o.poi);
  }
  enter(r, 'herd_yurt');
  talk(r, 'horsemaster');
  enter(r, 'storm_ground');
  killGroup(r, 'q_storm_walker', 1, { mounted: true, weapon: 'spear' });
  enter(r, 'camp');
  talk(r, 'elder');
  done(r, 'mq_storm');
  // 13. What Was Taken
  flag(r, 'gold:camp', 'gold:parley', 'gold:carried');
  for (const n of [1, 2, 3]) {
    flag(r, 'gold:wave' + n);
    killGroup(r, 'gold_wave' + n, 3);
  }
  flag(r, 'gold:lights');
  done(r, 'ch13_gold');
  // 14. The Empty Meadow
  flag(r, 'meadow:horn', 'meadow:up', 'meadow:turned', 'meadow:stays');
  talk(r, 'elder');
  done(r, 'ch14_meadow');
  // 15. The Barrow of the Forty
  enter(r, 'barrow_door');
  r.world.mounted = false;
  r.bus.emit('world:interact', { target: 'barrow_door' });
  killGroup(r, 'b_hall', 4);
  flag(r, 'barrow:hall', 'puzzle:barrow', 'barrow:chasm');
  killGroup(r, 'b_chasm', 3);
  killGroup(r, 'b_guardian', 1);
  done(r, 'mq_barrow');
  // 16. The Sleeper in Gold
  r.bus.emit('world:interact', { target: 'gold_door' });
  flag(r, 'khan:phase2', 'khan:phase3');
  phase(r, 'dawn');
  killGroup(r, 'b_khan', 1, { mounted: true, weapon: 'spear' });
  enter(r, 'camp');
  talk(r, 'elder');
  done(r, 'mq_khan');
  return { arrive, end: total(L), level: L.level };
}

test('the main story alone brings a rider to chapters 1-4 at their level, and each later one a level under it', () => {
  const { arrive, end, level } = mainStory();
  console.log('\n  chapter        level  wants  arrives (xp)       off');
  const bad: string[] = [];
  DATA.mainOrder.forEach((id, i) => {
    const want = arrivalLevel(i, DATA.quests[id].level);
    const off = (arrive[id] - xpForLevel(want)) / XP_TO_NEXT[want];
    console.log(`  ${id.padEnd(14)} ${String(DATA.quests[id].level).padStart(5)} ${String(want).padStart(6)} ${asLevel(arrive[id]).toFixed(2).padStart(8)} (${String(arrive[id]).padStart(5)}) ${off >= 0 ? '+' : ''}${off.toFixed(2)}`);
    if (Math.abs(off) > 0.25) bad.push(`${id} ${off.toFixed(2)}`);
  });
  console.log(`  the end: level ${level} (${end} xp)\n`);
  assert.equal(AT_LEVEL_CHAPTERS, 4);
  assert.deepEqual(bad, [], 'every chapter within a quarter of a level of its arrival');
  assert.equal(level, 20, 'the Khan broken, the rider is at the top of the levels');
});

// ------------------------------------------------------------ a rider who only hunts

/** The story done up to the last chapter a rider of `level` has reached: the world is as it is for him then. */
function storyAt(level: number, seed: number): Rig {
  const storage = new MemStorage();
  const completions: Record<string, number> = {};
  const quests: Record<string, { id: string; step: number; counts: number[]; done: boolean }> = {};
  const flags = ['unlock:horse', 'unlock:bow', LEVELS_20];
  DATA.mainOrder.forEach((id, i) => {
    if (arrivalLevel(i + 1, DATA.quests[DATA.mainOrder[i + 1]]?.level ?? MAX_LEVEL) > level) return;
    completions[id] = 1;
    quests[id] = { id, step: DATA.quests[id].steps.length - 1, counts: [], done: true };
    for (const st of DATA.quests[id].steps) {
      for (const f of [...(st.setOnStart ?? []), ...(st.setOnDone ?? [])]) flags.push(f);
      for (const o of st.objectives) if (o.type === 'flag') flags.push(o.flag);
    }
  });
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { level, xp: 0, flags, completions, quests } }));
  const r = rig(seed, storage);
  assert.ok(r.logic.load());
  assert.equal(r.logic.level, level);
  return r;
}

test('a rider who only hunts crosses every band: each level has ground near it, and no level takes an evening', () => {
  const PHASES: TimePhase[] = ['day', 'dusk', 'night'];
  const rows: string[] = [];
  let worst = 0;
  for (let level = 1; level < MAX_LEVEL; level++) {
    const r = storyAt(level, 100 + level);
    const L = r.logic;
    // his ground: the overworld's groups of plain enemies near his level that are out at some hour, as the bot's
    // grind picks them (tools/bot/bot.js groundsFor), and the barrow's rooms once the story has opened them
    let best: { id: string; per: number; phase: TimePhase } | undefined;
    for (const ph of PHASES) {
      for (const g of DATA.spawns) {
        const e = DATA.enemies[g.enemy];
        if (e.tier !== 'normal' || e.level > level + 1 || e.level < level - 3) continue;
        if (g.room && !L.hasFlag('barrow:open')) continue;
        if (!L.spawnActive(g, ph)) continue;
        const per = e.xp * xpLevelFactor(e.level, level);
        if (!best || per > best.per) best = { id: g.id, per, phase: ph };
      }
    }
    assert.ok(best, `no ground for a rider of level ${level}`);
    phase(r, best.phase);
    let kills = 0;
    while (L.level === level && kills < 200) {
      killGroup(r, best.id, 1, { mounted: false });
      kills++;
    }
    assert.equal(L.level, level + 1, `level ${level} gains a level by hunting ${best.id}`);
    worst = Math.max(worst, kills);
    rows.push(`L${level}: ${kills} at ${best.id} (${DATA.spawns.find((g) => g.id === best!.id)!.enemy})`);
  }
  console.log('  ' + rows.join('\n  '));
  // V1's dearest level by the hunt (13 to 15 on its barrow and ridge) took about 30; none here takes twice that
  assert.ok(worst <= 60, `the dearest level by the hunt takes ${worst} kills`);
});

// ------------------------------------------------------------ saves from before

test('a save from before the change keeps its level or gains', () => {
  const dir = new URL('../tools/fixtures/saves/', import.meta.url).pathname;
  const lines: string[] = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const sv = JSON.parse(readFileSync(dir + f, 'utf8')) as { keys: Record<string, string> };
    const raw = sv.keys[SAVE_KEY];
    if (!raw) continue;
    const before = JSON.parse(raw) as { state: { level: number; xp: number } };
    const storage = new MemStorage();
    storage.setItem(SAVE_KEY, raw);
    const r = rig(5, storage);
    assert.ok(r.logic.load(), `${f} loads`);
    const L = r.logic;
    const was = xpForLevel(before.state.level) + before.state.xp;
    assert.ok(L.level >= before.state.level, `${f}: level ${before.state.level} -> ${L.level}`);
    assert.ok(total(L) >= Math.min(was, xpForLevel(MAX_LEVEL)), `${f}: xp ${was} -> ${total(L)}`);
    assert.ok(L.hasFlag(LEVELS_20), `${f} carried once`);
    // the chapter in hand never asks more of it than a rider who came by the story alone
    const id = L.active().find((p) => DATA.quests[p.id].kind === 'main')?.id;
    if (id) assert.ok(L.level >= arrivalLevel(DATA.mainOrder.indexOf(id), DATA.quests[id].level), `${f} at ${id}`);
    if (L.level !== before.state.level) lines.push(`${f.replace('.json', '')} ${before.state.level} -> ${L.level}`);
    // and once carried, a save is not carried again: a level lost to nothing, a level not given twice
    assert.ok(L.save());
    const again = rig(6, storage);
    assert.ok(again.logic.load());
    assert.equal(again.logic.level, L.level);
    assert.equal(again.logic.xp, L.xp);
  }
  console.log(`  lifted: ${lines.join('; ') || 'none'}`);
  // a save at V1's cap, 15, finished: lifted to the new top, and one in the middle that is ahead keeps its xp
  const storage = new MemStorage();
  const completions = Object.fromEntries(DATA.mainOrder.map((q) => [q, 1]));
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { level: 15, xp: 0, completions } }));
  const r = rig(8, storage);
  assert.ok(r.logic.load());
  assert.equal(r.logic.level, 20, 'the story finished: the top of the levels');
  const s2 = new MemStorage();
  s2.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { level: 9, xp: 1234, completions: { mq_arrival: 1, mq_wolves: 1 }, quests: { mq_horse: { id: 'mq_horse', step: 0, counts: [], done: false } } } }));
  const r2 = rig(9, s2);
  assert.ok(r2.logic.load());
  assert.equal(r2.logic.level, 9, 'ahead of its chapter: kept');
  assert.equal(r2.logic.xp, 1234);
  // a new game carries the mark and is never lifted
  const r3 = rig(10);
  r3.logic.reset();
  assert.ok(r3.logic.hasFlag(LEVELS_20));
});

console.log(`\n${passed} tests passed`);
