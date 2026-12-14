// Systems + a scripted full playthrough of the main quest.
// Run: node tests/logic.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, HitInfo, Medal, TimePhase, WeaponClass } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { XP_TO_NEXT, xpForLevel } from '../src/game/progression.ts';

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
  storage: MemStorage;
  log: Array<keyof GameEvents>;
  kills: number;
}

function rig(seed = 7, storage = new MemStorage()): Rig {
  const bus = new Emitter<GameEvents>();
  const world = { ph: 'day' as TimePhase, mounted: false };
  const log: Array<keyof GameEvents> = [];
  for (const k of ['quest:started', 'quest:step', 'quest:done', 'quest:removed', 'level:up', 'dialogue', 'discover', 'save', 'flag:set'] as const) {
    bus.on(k, () => log.push(k));
  }
  const logic = createLogic(bus, { phase: () => world.ph, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => world.mounted }, storage, { seed });
  const r: Rig = { bus, logic, world, storage, log, kills: 0 };
  // the presentation re-announces the POI the player stands in on each new step
  bus.on('quest:step', () => {
    if (r.here) bus.emit('poi:enter', { poi: r.here });
  });
  return r;
}
interface Rig { here?: string }

function kill(r: Rig, enemy: string, n = 1, o: { group?: string; mounted?: boolean; weapon?: WeaponClass } = {}): void {
  const def = DATA.enemies[enemy];
  assert.ok(def, `unknown enemy ${enemy}`);
  for (let i = 0; i < n; i++) {
    r.kills++;
    r.bus.emit('enemy:killed', { def, group: o.group, x: 0, y: 0, z: 0, mounted: o.mounted ?? r.world.mounted, weaponClass: o.weapon ?? 'sabre' });
  }
  r.logic.autoEquip();
}
function killGroup(r: Rig, group: string, n: number, o: { mounted?: boolean; weapon?: WeaponClass } = {}): void {
  const g = DATA.spawns.find((s) => s.id === group);
  assert.ok(g, `unknown group ${group}`);
  kill(r, g.enemy, n, { ...o, group });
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
const pickup = (r: Rig, kind: string, n: number): void => {
  const have = r.logic.pickupCount(kind);
  for (let i = 0; i < n; i++) r.bus.emit('world:pickup', { kind, id: `${kind}_${have + i}` });
};
const activity = (r: Rig, id: string, score: number, medal: Medal): void => r.bus.emit('activity:done', { activity: id, score, medal });
const acceptFrom = (r: Rig, npc: string, quest: string): void => {
  const t = r.logic.talk(npc);
  assert.ok(t.options.some((o) => o.id === `accept:${quest}`), `${npc} should offer ${quest}; has ${t.options.map((o) => o.id)}`);
  const res = r.logic.choose(npc, `accept:${quest}`);
  assert.ok(res && res.lines.length > 0, `accepting ${quest} plays its intro`);
  assert.equal(r.logic.questState(quest), 'active');
};
/** the horse chapter, its five steps: the rim, Kozhakhmet, the stallion broken, his name, and his first: taken on the run at the whistle */
const breakHorse = (r: Rig, name = 'Tulpar'): void => {
  enter(r, 'sky_rim');
  talk(r, 'horsemaster');
  r.bus.emit('horse:tamed', {});
  r.world.mounted = true;
  r.bus.emit('player:mount', { mounted: true });
  r.bus.emit('horse:named', { name });
  r.bus.emit('player:mount', { mounted: true, run: 7 });
};
/** chapter 1 (order 4.2): Marat lends his mare, the drive into the corral, Sarybai's welcome and sabre, a wolf then a pair from the saddle */
const chapter1 = (r: Rig): void => {
  talk(r, 'shepherd');
  r.world.mounted = true;
  r.bus.emit('player:mount', { mounted: true });
  r.logic.setFlag('drive:corral');
  talk(r, 'elder');
  killGroup(r, 'ch1_wolf', 1, { mounted: true });
  killGroup(r, 'ch1_pair', 2, { mounted: true });
  r.world.mounted = false;
};
/** chapter 2 (order 4.3): down at the grass's edge, one wolf then three on foot, back to Sarybai, who has Marat's mare given back */
const chapter2 = (r: Rig): void => {
  r.logic.setFlag('wolves:down');
  killGroup(r, 'q_wolves_one', 1, { mounted: false });
  killGroup(r, 'q_wolves', 3, { mounted: false });
  talk(r, 'elder');
};
const expectDone = (r: Rig, q: string): void => assert.ok(r.logic.completions(q) > 0 && r.logic.questState(q) !== 'active',`${q} should be done (step ${r.logic.progress(q)?.step}: ${JSON.stringify(r.logic.objectiveLines(q))})`);

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// ------------------------------------------------------------ unit-ish

test('fresh game starts on the summer road', () => {
  const r = rig();
  assert.equal(r.logic.level, 1);
  assert.equal(r.logic.questState('mq_arrival'), 'active');
  assert.equal(r.logic.tracked, 'mq_arrival');
  assert.equal(r.logic.marker(), 'start', 'Marat, on the south bank where the road comes in (order 4.2)');
  assert.equal(r.storage.getItem(SAVE_KEY), null, 'constructing logic must not overwrite a save');
  r.logic.reset();
  assert.ok(r.log.includes('quest:started') && r.log.includes('dialogue'), 'reset plays the opening');
  assert.ok(r.storage.getItem(SAVE_KEY), 'reset writes a new save');
});

test('damage maths: level, lance at the gallop, headshots, armour', () => {
  const r = rig(1);
  r.logic.add('spear_boar');
  r.logic.equip('spear_boar');
  const wolf = DATA.enemies.wolf;
  const avg = (hit: HitInfo, n = 400): number => {
    let s = 0;
    for (let i = 0; i < n; i++) s += r.logic.damageToEnemy(wolf, hit).amount;
    return s / n;
  };
  const foot = avg({ weaponClass: 'spear', power: 1, mounted: false, gallop: 0 });
  const gallop = avg({ weaponClass: 'spear', power: 1, mounted: true, gallop: 1 });
  const trot = avg({ weaponClass: 'spear', power: 1, mounted: true, gallop: 0.3 });
  assert.ok(gallop > foot * 1.8 && gallop > trot * 1.3, `lance scales with gallop: ${foot} / ${trot} / ${gallop}`);
  const head = avg({ weaponClass: 'bow', power: 1, mounted: false, gallop: 0, headshot: true });
  const body = avg({ weaponClass: 'bow', power: 1, mounted: false, gallop: 0 });
  assert.ok(head > body * 1.6, 'headshot');
  const stone = { ...DATA.enemies.stone, level: 1 };
  assert.ok(avg({ weaponClass: 'spear', power: 1, mounted: false, gallop: 0 }) > r.logic.damageToEnemy(stone, { weaponClass: 'spear', power: 1, mounted: false, gallop: 0 }).amount * 0.9, 'armour reduces');
  const low = r.logic.damageToPlayer(DATA.enemies.wolf_yearling, 1);
  const high = r.logic.damageToPlayer(DATA.enemies.wight, 1);
  assert.ok(high > low * 5, 'higher-level enemies hit much harder');
  assert.ok(r.logic.eagleDamage(wolf) > 0);
});

test('inventory: stacks, equip, use, buffs expire, vendor', () => {
  const r = rig(2);
  r.logic.add('kumis', 150);
  const kumisStacks = r.logic.list().filter((e) => e.item.id === 'kumis');
  assert.deepEqual(kumisStacks.map((e) => e.count), [99, 53]);
  assert.equal(r.logic.equipped('coat')?.id, 'coat_felt');
  r.logic.add('sabre_iron');
  assert.equal(r.logic.equipped('melee')?.id, 'sabre_iron', 'empty slot auto-fills');
  r.logic.add('bow_recurve');
  assert.equal(r.logic.equip('bow_recurve'), false, 'level 2 bow at level 1');
  const atk = r.logic.stats().attack;
  r.logic.add('kazy');
  const eff = r.logic.use('kazy');
  assert.ok(eff && eff.buff?.stat === 'attack');
  assert.equal(r.logic.stats().attack, atk + 6);
  r.logic.update(301);
  assert.equal(r.logic.stats().attack, atk, 'buff expired');
  assert.equal(r.logic.use('wolf_pelt'), null);
  r.logic.addTenge(1000);
  const t0 = r.logic.tenge;
  assert.ok(r.logic.buy('healer', 'draught').ok);
  assert.equal(r.logic.tenge, t0 - DATA.items.draught.value);
  assert.equal(r.logic.stockLeft('healer', 'draught'), 2);
  assert.equal(r.logic.buy('healer', 'sabre_steppe').ok, false, 'healer sells no swords');
  assert.ok(r.logic.sell('kumis', 10).ok);
  assert.equal(r.logic.sell('golden_key').ok, false);
  r.logic.addXp(XP_TO_NEXT[1] + XP_TO_NEXT[2]);
  assert.equal(r.logic.level, 3);
  assert.deepEqual(r.logic.skillsFor('sabre').map((s) => s.move), ['whirlwind']);
  assert.deepEqual(r.logic.skillsFor('bow').map((s) => s.move), ['volley']);
});

test('happenings time out; bounties fill the board', () => {
  const r = rig(3);
  talk(r, 'elder'); // nothing: Marat first, on the south bank (order 4.2)
  assert.equal(r.logic.progress('mq_arrival')?.step, 0);
  chapter1(r);
  expectDone(r, 'mq_arrival');
  assert.ok(r.logic.startHappening('hap_wolf_raid'));
  assert.equal(r.logic.startHappening('hap_wolf_raid'), false, 'one at a time');
  assert.ok(r.logic.spawnActive(DATA.spawns.find((g) => g.id === 'hap_wolf_raid')!));
  r.logic.update(121);
  assert.equal(r.logic.questState('hap_wolf_raid'), 'available');
  assert.ok(r.log.includes('quest:removed'));
  assert.equal(r.logic.spawnActive(DATA.spawns.find((g) => g.id === 'hap_wolf_raid')!), false);
  const board = r.logic.bountyBoard();
  assert.ok(board.length >= 1 && board.every((q) => q.kind === 'bounty'));
  assert.equal(r.logic.abandon('mq_wolves'), false, 'main quests stay');
});

test('a save made in the bow chapter before its two new steps keeps the step it was on (order 4.5)', () => {
  const storage = new MemStorage();
  const a = rig(4, storage);
  a.logic.reset();
  chapter1(a);
  chapter2(a);
  breakHorse(a);
  talk(a, 'hunter');
  assert.ok(a.logic.hasFlag('steps:mq_bow:4.5'), 'the chapter begun in its new order');
  for (let i = 0; i < 5; i++) a.bus.emit('target:hit', {});
  // as the old order had it: past the butts, at the wolves (step 2 then), one wolf down, no flag
  a.logic.clearFlag('steps:mq_bow:4.5');
  assert.equal(a.logic.progress('mq_bow')?.step, 2);
  assert.ok(a.logic.save());
  a.logic.dispose();
  const b = rig(5, storage);
  assert.ok(b.logic.load());
  assert.equal(b.logic.progress('mq_bow')?.step, 4, 'on at the wolves, past the reins and the lane');
  assert.ok(b.logic.hasFlag('steps:mq_bow:4.5'));
  assert.ok(b.logic.hasFlag('first:reins'), 'past the lesson: he holds his line with the reins dropped');
  assert.ok(b.logic.save());
  const c = rig(6, storage);
  assert.ok(c.logic.load());
  assert.equal(c.logic.progress('mq_bow')?.step, 4, 'moved once, not again');
});

test('save / load round trip mid-quest', () => {
  const storage = new MemStorage();
  const a = rig(4, storage);
  a.logic.reset();
  chapter1(a);
  chapter2(a);
  breakHorse(a);
  talk(a, 'hunter');
  for (let i = 0; i < 5; i++) a.bus.emit('target:hit', {});
  // the reins dropped, then the long lane: a hit off the gallop does not count (order 4.5)
  a.bus.emit('reins:held', {});
  a.bus.emit('lane:hit', { still: false, gallop: false });
  for (let i = 0; i < 4; i++) a.bus.emit('lane:hit', { still: i % 2 === 0, gallop: true });
  assert.equal(a.logic.progress('mq_bow')?.step, 3);
  a.bus.emit('lane:hit', { still: false, gallop: true });
  kill(a, 'wolf', 1, { weapon: 'bow', mounted: false });
  kill(a, 'wolf', 1, { weapon: 'bow', mounted: true });
  a.logic.setBlob('player.pos', { x: 12, y: 1, z: 40 });
  a.logic.setFlag('test:flag');
  assert.equal(a.logic.progress('mq_bow')?.step, 4);
  assert.deepEqual(a.logic.progress('mq_bow')?.counts, [1], 'a wolf shot on foot is not one from the saddle');
  assert.ok(a.logic.save());
  const snapshot = {
    level: a.logic.level, xp: a.logic.xp, tenge: a.logic.tenge, list: a.logic.list().map((e) => `${e.item.id}x${e.count}`),
    melee: a.logic.equipped('melee')?.id, ranged: a.logic.equipped('ranged')?.id, progress: a.logic.progress('mq_bow'),
    tracked: a.logic.tracked, discovered: a.logic.discovered(),
  };
  a.logic.dispose();

  const b = rig(5, storage);
  assert.ok(b.logic.load());
  assert.deepEqual({
    level: b.logic.level, xp: b.logic.xp, tenge: b.logic.tenge, list: b.logic.list().map((e) => `${e.item.id}x${e.count}`),
    melee: b.logic.equipped('melee')?.id, ranged: b.logic.equipped('ranged')?.id, progress: b.logic.progress('mq_bow'),
    tracked: b.logic.tracked, discovered: b.logic.discovered(),
  }, snapshot);
  assert.deepEqual(b.logic.getBlob('player.pos'), { x: 12, y: 1, z: 40 });
  assert.ok(b.logic.hasFlag('unlock:bow') && b.logic.hasFlag('test:flag'));
  assert.equal(b.logic.questState('mq_wolves'), 'done');
  kill(b, 'wolf', 2, { weapon: 'bow', mounted: true });
  assert.equal(b.logic.progress('mq_bow')?.step, 5, 'quest continues after load');
  storage.setItem(SAVE_KEY, '{"v":99}');
  assert.equal(b.logic.load(), false, 'a newer version is not loaded');
  b.logic.update(31);
  assert.equal(storage.getItem(SAVE_KEY), '{"v":99}', 'a newer build\'s save is never written over (docs/SAVES.md)');
  storage.setItem(SAVE_KEY, '{"v":1}');
  assert.equal(b.logic.load(), false, 'an older version rejected');
  b.logic.update(31);
  assert.ok(JSON.parse(storage.getItem(SAVE_KEY)!).v === SAVE_VERSION, 'autosave after 30 s');
});

// ------------------------------------------------------------ V1 saves on the new chain (7.13)

/** a real V1 save, made by the bot playing the control (tools/fixtures/saves), loaded into a rig */
function v1Save(id: string, seed = 3): Rig {
  const sv = JSON.parse(readFileSync(new URL(`../tools/fixtures/saves/${id}.json`, import.meta.url).pathname, 'utf8')) as { keys: Record<string, string> };
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, sv.keys[SAVE_KEY]);
  const r = rig(seed, storage);
  assert.ok(r.logic.load(), `${id} loads`);
  return r;
}
const inHand = (r: Rig): string => {
  const p = r.logic.active().find((q) => DATA.quests[q.id].kind === 'main');
  return p ? `${p.id}:${p.step}` : 'none';
};

test('7.13: a V1 save keeps what it finished and holds; its chapter in hand follows the new chain', () => {
  // in the wolves' chapter: its steps are new (order 4.3), so the hunt begins again at the grass's edge, on Marat's
  // lent mare (STEPS_REMADE)
  const w = v1Save('mid-kill');
  assert.equal(inHand(w), 'mq_wolves:0');
  assert.equal(w.logic.progress('mq_wolves')?.counts[0] ?? 0, 0, 'the hunt begun again');
  assert.ok(w.logic.hasFlag('lent:mare') && w.logic.hasFlag('steps:mq_wolves:4.3'));
  // the start and the middle of V1's bow chapter, with no horse yet: the start of the horse chapter, with the bow
  for (const id of ['start-mq_bow', 'mid-hit_target']) {
    const r = v1Save(id);
    const L = r.logic;
    assert.equal(inHand(r), 'mq_horse:0', id);
    assert.equal(L.tracked, 'mq_horse', `${id} tracks the horse`);
    assert.ok(L.hasFlag('unlock:bow') && L.equipped('ranged')?.id === 'bow_recurve', `${id} keeps its bow`);
    assert.equal(L.questState('mq_wolves'), 'done');
    assert.equal(L.questState('mq_bow'), 'locked', `${id}: the bow chapter waits for the horse`);
    const level = L.level;
    breakHorse(r);
    expectDone(r, 'mq_horse');
    assert.equal(inHand(r), 'mq_bow:0', `${id}: the bow chapter from its start`);
    enter(r, 'camp');
    talk(r, 'hunter');
    assert.equal(L.count('bow_recurve') + (L.equipped('ranged')?.id === 'bow_recurve' ? 1 : 0), 1, `${id}: Erbol's bow is not given twice`);
    assert.ok(L.level >= level);
  }
  // V1's horse chapter, the bow already finished: its step kept, and on to the courier, not back to the bow
  for (const [id, step] of [['start-mq_horse', 0], ['mid-tame', 2]] as const) {
    const r = v1Save(id);
    assert.equal(inHand(r), `mq_horse:${step}`, id);
    assert.equal(r.logic.questState('mq_bow'), 'done');
    r.world.mounted = true;
    if (step === 0) breakHorse(r);
    else {
      r.bus.emit('horse:tamed', {});
      r.bus.emit('horse:named', { name: 'Tulpar' });
      r.bus.emit('player:mount', { mounted: true, run: 7 });
    }
    expectDone(r, 'mq_horse');
    assert.equal(inHand(r), 'mq_courier:0', `${id} goes on to the courier`);
  }
  // later chapters: untouched
  for (const [id, key] of [['start-mq_courier', 'mq_courier:0'], ['mid-activity', 'mq_courier:1'], ['start-mq_eagle', 'mq_eagle:0'], ['start-mq_khan', 'mq_khan:0']] as const) {
    assert.equal(inHand(v1Save(id)), key, id);
  }
});

// ------------------------------------------------------------ the playthrough

test('full playthrough: arrival to the Sleeper in Gold', () => {
  const r = rig(11);
  const L = r.logic;
  L.reset();
  const rows: Array<{ quest: string; level: number; xp: number; total: number; kills: number }> = [];
  let hit20: string | undefined;
  r.bus.on('level:up', (e) => {
    if (e.level === 20) hit20 = L.tracked;
  });
  const done = (q: string): void => {
    expectDone(r, q);
    rows.push({ quest: q, level: L.level, xp: L.xp, total: xpForLevel(L.level) + L.xp, kills: r.kills });
  };

  // 1. The Summer Road (order 4.2): Marat's mare lent, the drive, the sabre handed up, the wolves at the flock
  enter(r, 'start');
  assert.equal(L.marker(), 'start');
  talk(r, 'shepherd');
  assert.ok(L.hasFlag('lent:mare'), 'Marat lends his mare');
  r.world.mounted = true;
  r.bus.emit('player:mount', { mounted: true });
  assert.equal(L.marker(), 'corral');
  L.setFlag('drive:corral');
  assert.equal(L.equipped('melee'), undefined, 'no blade before Sarybai hands one up');
  talk(r, 'elder');
  assert.equal(L.equipped('melee')?.id, 'sabre_iron', 'the plain sabre, handed up');
  killGroup(r, 'ch1_wolf', 1, { mounted: false });
  assert.equal(L.progress('mq_arrival')?.step, 4, 'a wolf killed on foot is not one from the mare');
  killGroup(r, 'ch1_wolf', 1, { mounted: true });
  killGroup(r, 'ch1_pair', 2, { mounted: true });
  r.world.mounted = false;
  done('mq_arrival');
  assert.equal(L.equipped('melee')?.id, 'sabre_iron');
  acceptFrom(r, 'shepherd', 'sq_lambs');
  // pelts, ribbons, the race, kokpar, the tusks and the high places are no longer side quests (5.4a): the board's
  // jobs, the finds, the activities
  for (const q of ['sq_pelts', 'sq_ribbons']) assert.ok(!talk(r, DATA.quests[q].giver!).options.some((o) => o.id === `accept:${q}`), `${q} folded away`);

  // 2. Wolves in the tall grass (order 4.3): down at the edge, one then three on foot, Marat's mare given back
  assert.equal(L.marker(), 'q_wolves_one');
  enter(r, 'wolf_meadows');
  L.setFlag('wolves:down');
  killGroup(r, 'wm_yearlings', 3);
  killGroup(r, 'q_wolves_one', 1, { mounted: true });
  assert.equal(L.progress('mq_wolves')?.step, 1, 'a wolf killed from the saddle is not one on foot');
  killGroup(r, 'q_wolves_one', 1);
  assert.ok(L.hasFlag('show:whirlwind'), 'Whirlwind shown as the three come');
  killGroup(r, 'q_wolves', 3);
  killGroup(r, 'wm_yearlings', 2);
  pickup(r, 'lamb', 2);
  pickup(r, 'ribbon', 3);
  enter(r, 'camp');
  talk(r, 'elder');
  assert.ok(L.hasFlag('lent:back'), 'Marat has his mare back');
  done('mq_wolves');

  // 3. A horse is the wind: the long climb on foot
  enter(r, 'crossroads');
  killGroup(r, 'cross_raiders', 2);
  enter(r, 'panlong');
  killGroup(r, 'pass_wolves', 2);
  killGroup(r, 'pass_wolves', 2);
  enter(r, 'pass_shrine');
  enter(r, 'dragon_climb');
  enter(r, 'sky_rim');
  talk(r, 'horsemaster');
  r.bus.emit('horse:tamed', {});
  assert.ok(L.hasFlag('unlock:horse'));
  r.world.mounted = true;
  r.bus.emit('player:mount', { mounted: true });
  r.bus.emit('horse:named', { name: 'Tulpar' });
  assert.ok(L.questState('mq_horse') !== 'done', 'his first is still to come: the whistle');
  r.bus.emit('player:mount', { mounted: true, run: 7 });
  done('mq_horse');
  assert.equal(L.getBlob('horse.name'), 'Tulpar');

  // 4. The still moment: Erbol gives the bow himself
  assert.ok(!L.hasFlag('unlock:bow') && !L.equipped('ranged'), 'no bow before its chapter');
  enter(r, 'camp');
  talk(r, 'hunter');
  assert.ok(L.hasFlag('unlock:bow'));
  assert.equal(L.equipped('ranged')?.id, 'bow_recurve');
  for (let i = 0; i < 5; i++) r.bus.emit('target:hit', {});
  r.bus.emit('reins:held', {});
  for (let i = 0; i < 5; i++) r.bus.emit('lane:hit', { still: false, gallop: true });
  enter(r, 'wolf_meadows');
  killGroup(r, 'wm_pack', 3, { weapon: 'bow', mounted: true });
  killGroup(r, 'wm_hunters', 2, { weapon: 'bow' });
  pickup(r, 'lamb', 3);
  for (let i = 0; i < 6 && L.count('wolf_pelt') < 5; i++) kill(r, 'wolf_hunter', 1);
  if (L.count('wolf_pelt') < 5) L.add('wolf_pelt', 5 - L.count('wolf_pelt')); // bought off a herder
  enter(r, 'camp');
  talk(r, 'shepherd');
  done('sq_lambs');
  const pelts = L.count('wolf_pelt');
  assert.ok(L.accept('job_pelts'));
  done('job_pelts');
  assert.equal(L.count('wolf_pelt'), pelts - 3, 'pelts handed over to the board\'s job');
  talk(r, 'hunter');
  done('mq_bow');
  // a happening at the flock
  assert.ok(L.startHappening('hap_wolf_raid'));
  killGroup(r, 'hap_wolf_raid', 4);
  done('hap_wolf_raid');

  // 5. The Lotus Ride
  enter(r, 'camp');
  talk(r, 'elder');
  assert.ok(talk(r, 'elder').options.some((o) => o.id === 'activity:courier_lotus'));
  killGroup(r, 'cross_raiders', 2, { mounted: true });
  activity(r, 'courier_lotus', 92, 'silver');
  enter(r, 'lotus_mouth');
  killGroup(r, 'q_courier_raiders', 4, { mounted: true, weapon: 'sabre' });
  enter(r, 'eagle_hut');
  talk(r, 'eagle_hunter');
  done('mq_courier');
  // side: first race, kokpar, the smith's tusks, the Grey Mother, ribbons
  enter(r, 'race_valley');
  activity(r, 'race_valley', 66, 'bronze');
  enter(r, 'kokpar_field');
  activity(r, 'kokpar', 3, 'bronze');
  assert.ok(L.accept('job_tusks'));
  enter(r, 'reed_marsh');
  for (let i = 0; i < 8 && L.count('boar_tusk') < 4; i++) killGroup(r, i % 2 ? 'marsh_tuskers' : 'marsh_boars', 1);
  if (L.count('boar_tusk') < 4) L.add('boar_tusk', 4 - L.count('boar_tusk'));
  done('job_tusks');
  const mothers = DATA.spawns.filter((g) => g.enemy === 'grey_mother');
  assert.ok(!mothers.some((g) => L.spawnActive(g)), 'no Grey Mother before her quest: a wolf cull cannot take her from it');
  acceptFrom(r, 'shepherd', 'sq_grey_mother');
  assert.deepEqual(mothers.filter((g) => L.spawnActive(g)).map((g) => g.id), ['den_mother'], 'she is in her den, fresh, for her quest');
  enter(r, 'wolf_den');
  killGroup(r, 'den_guard', 1);
  killGroup(r, 'den_mother', 1);
  talk(r, 'shepherd');
  done('sq_grey_mother');
  assert.deepEqual(mothers.filter((g) => L.spawnActive(g)).map((g) => g.id), ['den_mother_again'], 'and comes back now and then as a rare');
  enter(r, 'poplar_grove');
  assert.ok(L.accept('b_kaban') || L.questState('b_kaban') === 'active');
  killGroup(r, 'poplar_boars', 2);
  killGroup(r, 'poplar_kaban', 1);
  done('b_kaban');
  pickup(r, 'ribbon', 6);
  r.bus.emit('world:interact', { target: 'ribbon_pole' });
  killGroup(r, 'wolfroad_raiders', 2, { mounted: true });

  // 6. Wings over the Field
  enter(r, 'lotus_mouth');
  killGroup(r, 'wolfroad_raiders', 2, { mounted: true });
  enter(r, 'leopard_crags');
  // the climb (order 6.1): on top of the eyrie
  L.setFlag('climb:eyrie');
  r.world.mounted = false;
  killGroup(r, 'crag_leopards', 3);
  killGroup(r, 'crag_snow', 2);
  talk(r, 'eagle_hunter');
  assert.ok(L.hasFlag('unlock:eagle'));
  enter(r, 'kurgan_field');
  r.world.mounted = true;
  killGroup(r, 'kings_raiders', 2);
  killGroup(r, 'mound_robbers', 2);
  for (let i = 0; i < 3; i++) r.bus.emit('eagle:mark', { tag: 'waking_stones' });
  enter(r, 'camp');
  talk(r, 'elder');
  done('mq_eagle');
  // side: a bounty, a caravan
  const board = L.bountyBoard();
  assert.equal(board.length, 3);
  const raiders = board.find((q) => q.id === 'b_cull_raiders') ? 'b_cull_raiders' : board[0].id;
  assert.ok(L.accept(raiders));
  if (raiders === 'b_cull_raiders') {
    assert.ok(L.startHappening('hap_caravan'));
    killGroup(r, 'hap_caravan', 4);
    killGroup(r, 'kings_raiders', 2);
    // the camels through (order 5.4: the call's own ask, src/play/calls.ts)
    L.setFlag('call:hap_caravan:won');
    done('hap_caravan');
    done('b_cull_raiders');
  } else {
    L.abandon(raiders);
  }

  // 7. Riders in Red (order 6.5): it waits for the night, then each beat by its flag (tests/mares.test.ts plays them)
  assert.equal(L.questState('ch7_mares'), 'active', 'chapter 7 is taken up as chapter 6 ends');
  for (const f of ['horn', 'caught', 'turned', 'camp']) L.setFlag('mares:' + f);
  killGroup(r, 'mares_wolves', 3);
  for (const f of ['loose', 'karabas', 'plaque', 'home']) L.setFlag('mares:' + f);
  assert.equal(L.questState('ch7_mares'), 'done');

  // 8. When the stones wake (order 6.7: Temirkhan's axe before dusk, the circle opens at dusk, and the move up)
  enter(r, 'camp');
  talk(r, 'smith');
  assert.equal(L.count('axe_bronze') + (L.equipped('melee')?.id === 'axe_bronze' ? 1 : 0), 1, 'Temirkhan gives the axe');
  L.setFlag('puzzle:circle');
  phase(r, 'dusk');
  enter(r, 'kurgan_field');
  const captain = DATA.spawns.find((g) => g.id === 'ring_captain')!;
  assert.ok(!L.spawnActive(captain), 'the Captain sleeps until the balbals are broken');
  killGroup(r, 'field_stones', 4);
  killGroup(r, 'field_stones_e', 2);
  killGroup(r, 'field_spears', 2);
  enter(r, 'stone_ring');
  assert.ok(L.spawnActive(captain), 'and wakes for his own step');
  killGroup(r, 'ring_guard', 2);
  killGroup(r, 'ring_captain', 1);
  phase(r, 'night');
  enter(r, 'camp');
  talk(r, 'elder');
  L.setFlag('move:up');
  L.setFlag('yurt:high');
  done('mq_stones');
  assert.equal(L.count('seal_watchers'), 1);

  // 9. Feast of Four Roads (order 7.1; tests/chapter9.test.ts plays its beats): the camps in, the feast, the bout,
  // the council, down to the field, the match broken off by the Host, his bolt, and Sarybai
  assert.equal(L.questState('ch9_feast'), 'active', 'chapter 9 is taken up as chapter 8 ends');
  L.setFlag('feast:in');
  talk(r, 'shepherd');
  L.setFlag('feast:bout');
  talk(r, 'elder');
  r.world.mounted = true;
  enter(r, 'kokpar_field');
  for (const f of ['host', 'round']) L.setFlag('feast:' + f);
  talk(r, 'elder');
  done('ch9_feast');

  // 10. The host on the ridge (already night); the Host rides past and he stands (order 7.2; tests/chapter10.test.ts
  // plays the beat), then the fight
  r.world.mounted = true;
  enter(r, 'riders_ridge');
  L.setFlag('riders:beside');
  assert.ok(L.hasFlag('first:dead'), 'his first, before the fight');
  const bek = DATA.spawns.find((g) => g.id === 'ridge_bek')!;
  assert.ok(!L.spawnActive(bek), 'Kara Bek waits until the host is broken');
  killGroup(r, 'ridge_host', 3, { mounted: true });
  killGroup(r, 'ridge_lancers', 2, { mounted: true });
  killGroup(r, 'ridge_lancers', 2, { mounted: true });
  assert.ok(L.spawnActive(bek), 'and rides out for his own step');
  killGroup(r, 'ridge_bek', 1, { mounted: true, weapon: 'spear' });
  enter(r, 'ridge_cairn');
  killGroup(r, 'ridge_host', 2, { mounted: true });
  phase(r, 'dawn');
  enter(r, 'campfire');
  talk(r, 'bard');
  done('mq_riders');
  // he rides again for his bounty ("The Standard Returns")
  assert.ok(!DATA.spawns.filter((g) => g.enemy === 'ghost_bek').some((g) => L.spawnActive(g, 'night')), 'no Kara Bek between his step and his bounty');
  assert.ok(L.accept('b_kara_bek'), 'his bounty can be taken');
  assert.ok(L.spawnActive(DATA.spawns.find((g) => g.id === 'ridge_bek_again')!, 'night'), 'and he rides for it');
  L.abandon('b_kara_bek');

  // chapter 11, The Verse No One Sings (order 7.3; src/play/verse.ts plays its beats, tests/chapter11.test.ts climbs it)
  assert.equal(L.questState('ch11_verse'), 'active', 'chapter 11 is taken up as chapter 10 ends');
  phase(r, 'night');
  for (const f of ['verse:across', 'climb:veil', 'verse:read', 'verse:sung']) L.setFlag(f);
  done('ch11_verse');
  assert.equal(L.questState('mq_storm'), 'active', 'and chapter 12 follows it');

  // 12. Tengri's Table (order 7.7; tests/chapter12.test.ts plays its beats): the elder asks the way over the river and
  // the camp comes down to the road camp in the storm; his first is on the way
  talk(r, 'elder');
  assert.deepEqual(L.talk('elder').options.filter((o) => o.kind === 'choice').map((o) => o.id), ['via:bridge', 'via:ford'], 'the elder asks the way');
  L.choose('elder', 'via:ford');
  assert.ok(L.hasFlag('move:via:ford') && !L.talk('elder').options.some((o) => o.kind === 'choice'), 'told once');
  L.setFlag('move:down');
  assert.ok(L.hasFlag('first:thunder'), 'his first, on the move down');
  // then, plus the vistas and The Leopard and the Snow on the way (order 8.6; tests/snow.test.ts climbs it)
  phase(r, 'day');
  acceptFrom(r, 'healer', 'sq_snow');
  enter(r, 'glacier_lake');
  enter(r, 'lotus_ledge');
  killGroup(r, 'ledge_leopard', 1);
  killGroup(r, 'ledge_ak_bars', 1);
  L.setFlag('climb:snow');
  L.setFlag('snow:lotus');
  talk(r, 'healer');
  done('sq_snow');
  enter(r, 'herd_range');
  killGroup(r, 'plateau_thieves', 2, { mounted: true });
  enter(r, 'herd_yurt');
  talk(r, 'horsemaster');
  assert.ok(L.hasFlag('storm:summon'), 'the storm builds as you ride out');
  enter(r, 'storm_ground');
  assert.ok(L.spawnActive(DATA.spawns.find((g) => g.id === 'q_storm_walker')!));
  killGroup(r, 'q_storm_walker', 1, { mounted: true, weapon: 'spear' });
  assert.ok(!L.spawnActive(DATA.spawns.find((g) => g.id === 'q_storm_walker')!), 'storm is broken');
  enter(r, 'sky_rim');
  enter(r, 'eagle_rock');
  enter(r, 'mound_crown');
  enter(r, 'camp');
  talk(r, 'elder');
  done('mq_storm');
  enter(r, 'eagle_hut');

  // chapter 13, What Was Taken (order 8.1; src/play/gold.ts plays its beats): the parley, the gold, the door
  assert.equal(L.questState('ch13_gold'), 'active', 'chapter 13 is taken up as chapter 12 ends');
  for (const f of ['camp', 'parley', 'carried']) L.setFlag('gold:' + f);
  r.world.mounted = false;
  for (const n of [1, 2, 3]) {
    L.setFlag('gold:wave' + n);
    killGroup(r, 'gold_wave' + n, 3);
  }
  L.setFlag('gold:lights');
  done('ch13_gold');
  assert.equal(L.count('trophy_raider_bek'), 1, 'his brand handed over at the parley');

  // chapter 14, The Empty Meadow (order 8.2; src/play/meadow.ts plays its drive): the horn, the herd, the door
  for (const f of ['horn', 'up', 'turned', 'stays']) L.setFlag('meadow:' + f);
  assert.ok(L.hasFlag('first:herd'), 'his first: he chooses you');
  talk(r, 'elder');
  done('ch14_meadow');

  // 10. The Barrow of the Forty
  enter(r, 'barrow_door');
  r.world.mounted = false;
  r.bus.emit('world:interact', { target: 'barrow_door' });
  killGroup(r, 'b_ante', 3);
  killGroup(r, 'b_hall', 4);
  L.setFlag('barrow:hall');
  assert.equal(L.progress('mq_barrow')?.step, 2);
  L.setFlag('puzzle:barrow'); // chapter 15 (order 8.3): the ossuary's stones open the chasm stair
  killGroup(r, 'b_ossuary', 3);
  L.setFlag('barrow:chasm');
  killGroup(r, 'b_chasm', 3);
  killGroup(r, 'b_guardian', 1);
  done('mq_barrow');
  assert.equal(L.count('golden_key'), 1);
  // the vault stays empty after a zone reset (falling in the khan's chamber, climbing out)
  assert.ok(!L.spawnActive(DATA.spawns.find((g) => g.id === 'b_guardian')!), 'the Guardian stays down');

  // 11. The Sleeper in Gold
  r.bus.emit('world:interact', { target: 'gold_door' });
  assert.ok(L.spawnActive(DATA.spawns.find((g) => g.id === 'b_khan')!), 'the khan wakes');
  assert.equal(L.objectiveLines('mq_khan')[0].text, 'The Sleeper roused');
  L.setFlag('khan:phase2');
  assert.equal(L.objectiveLines('mq_khan')[0].text, 'Riding him down');
  r.world.mounted = true;
  L.setFlag('khan:phase3');
  phase(r, 'dawn');
  const levelAtKhan = L.level;
  killGroup(r, 'b_khan', 1, { mounted: true, weapon: 'spear' });
  enter(r, 'camp');
  talk(r, 'elder');
  done('mq_khan');

  // ---- verdict
  console.log('\n  quest              level  total xp  kills');
  for (const row of rows) console.log(`  ${row.quest.padEnd(18)} ${String(row.level).padStart(5)} ${String(row.total).padStart(9)} ${String(row.kills).padStart(6)}`);
  console.log(`  level 20 reached during: ${hit20}\n`);

  for (const q of DATA.mainOrder) expectDone(r, q);
  assert.ok(L.hasFlag('game:complete'));
  assert.equal(L.equipped('melee')?.id === 'sabre_dawn' || L.count('sabre_dawn') === 1, true, 'final legendary');
  // the levels to 20 (order 8.8): this rider does side work too, so he meets each chapter at its level or one over
  // (tests/levels.test.ts plays the story alone, a level under from chapter 5)
  assert.ok(levelAtKhan >= 19, `level ${levelAtKhan} for the final boss`);
  assert.ok(hit20 === 'mq_barrow' || hit20 === 'mq_khan', `level 20 should arrive late, not during ${hit20}`);
  const at = (q: string): number => rows.find((x) => x.quest === q)!.level;
  assert.ok(at('mq_storm') <= 17, `not long before: level ${at('mq_storm')} after the storm`);
  for (const [i, id] of DATA.mainOrder.slice(0, -1).entries()) {
    const row = rows.find((x) => x.quest === id);
    const next = DATA.quests[DATA.mainOrder[i + 1]].level;
    if (row) assert.ok(row.level <= next + 1, `after ${id} level ${row.level}: no more than one over ${next}`);
  }
  assert.ok(r.kills <= 160, `kills ${r.kills}`);
  assert.ok(L.active().every((p) => DATA.quests[p.id].kind !== 'main'), 'no main quest left');
  // level rises steadily with the story
  const mains = rows.filter((x) => x.quest.startsWith('mq_'));
  for (let i = 1; i < mains.length; i++) assert.ok(mains[i].level >= mains[i - 1].level);
  assert.ok(at('mq_eagle') >= 8 && at('mq_eagle') <= 9, `level after mq_eagle: ${at('mq_eagle')}`);
});

console.log(`\n${passed} tests passed`);
