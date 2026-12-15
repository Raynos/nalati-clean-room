// The enemy simulation (src/play/encounters.ts) against the real Logic, the
// real brains and a flat fake host; one section with real Rapier colliders.
// Run: node tests/encounters.test.ts

import { BURST_KHAN } from '../src/play/dungeon-plan.ts';
import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { GROUP, Physics } from '../src/core/physics.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents, HitInfo, TimePhase } from '../src/game/contract.ts';
import { type Logic, type LootRoll, createLogic } from '../src/game/logic.ts';
import type { ActorHit, EncounterHost, LiveTelegraph, PlayerHit, Projectile } from '../src/play/encounter-types.ts';
import { BARROW_DEAD_BLOB, Encounters, KHAN_BLOB } from '../src/play/encounters.ts';
import { KHAN_PHASE } from '../src/game/ai/bosses.ts';
import { getPoi } from '../src/world/layout.ts';
import { HORSE_BODY, capsuleGap } from '../src/game/bodies.ts';

const DT = 1 / 60;
/** Far outside the zone: no spawn group is within range, the fake ground goes on forever. */
const QUIET = { x: 2000, z: 2000 };

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

class FakeHost implements EncounterHost {
  anchors: Record<string, { x: number; y: number; z: number; r: number }> = {};
  land = true;
  hits: PlayerHit[] = [];
  spawned: Actor[] = [];
  removed: Actor[] = [];
  deaths: Array<{ a: Actor; hit: ActorHit; loot: LootRoll }> = [];
  actorHits: ActorHit[] = [];
  tels: LiveTelegraph[] = [];
  shots: Projectile[] = [];
  impacts: Array<{ id: number; kind: string; what: string; actor: Actor | null }> = [];
  strikes: Array<{ kind: string; landed: boolean }> = [];
  cues: string[] = [];

  heightAt(): number { return 0; }
  blocked(_x?: number, _z?: number, _room?: string): boolean { return false; }
  roomAnchor(room: string): { x: number; y: number; z: number; r: number } | null { return this.anchors[room] ?? null; }
  storm(): number { return 0; }
  hitPlayer(h: PlayerHit): boolean {
    this.hits.push({ ...h });
    return this.land;
  }
  onSpawn(a: Actor): void { this.spawned.push(a); }
  onRemove(a: Actor): void { this.removed.push(a); }
  onDeath(a: Actor, hit: ActorHit, loot: LootRoll): void { this.deaths.push({ a, hit: { ...hit }, loot }); }
  onActorHit(h: ActorHit): void { this.actorHits.push({ ...h }); }
  onTelegraph(t: LiveTelegraph): void { this.tels.push(t); }
  onShot(p: Projectile): void { this.shots.push(p); }
  onImpact(p: Projectile, what: string, actor: Actor | null): void { this.impacts.push({ id: p.id, kind: p.kind, what, actor }); }
  onStrike(_a: Actor, s: { kind: string }, landed: boolean): void { this.strikes.push({ kind: s.kind, landed }); }
  onCue(_a: Actor, name: string): void { this.cues.push(name); }
}

interface Rig {
  bus: Emitter<GameEvents>;
  logic: Logic;
  enc: Encounters;
  host: FakeHost;
  t: number;
  phase: TimePhase;
  kills: Array<GameEvents['enemy:killed']>;
}

function rig(phase: TimePhase = 'day', seed = 3, physics: Physics | null = null): Rig {
  const bus = new Emitter<GameEvents>();
  const r = { phase } as Rig;
  const logic = createLogic(bus, { phase: () => r.phase, playerPos: () => r.enc.player, isMounted: () => r.enc.player.mounted }, new MemStorage(), { seed });
  const host = new FakeHost();
  const enc = new Encounters(logic, bus, physics, host, { seed });
  Object.assign(r, { bus, logic, enc, host, t: 0, kills: [] });
  bus.on('enemy:killed', (e) => r.kills.push(e));
  at(r, QUIET.x, QUIET.z);
  return r;
}

function at(r: Rig, x: number, z: number): void {
  const p = r.enc.player;
  p.x = x;
  p.z = z;
  p.y = 0;
  p.vx = 0;
  p.vz = 0;
  p.speed = 0;
}

function run(r: Rig, seconds: number, each?: () => boolean | void): void {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    r.t += DT;
    if (each && each() === true) return;
    r.enc.update(DT, r.t, r.phase);
  }
}

const inGroup = (r: Rig, g: string): Actor[] => r.enc.actors.filter((a) => a.group === g && a.alive);
const hit = (power: number, weaponClass: HitInfo['weaponClass'] = 'sabre'): HitInfo => ({ weaponClass, power, mounted: false, gallop: 0 });

/** Low-arc launch direction from o to t at speed v under gravity g. */
function ballistic(ox: number, oy: number, oz: number, tx: number, ty: number, tz: number, v: number, g: number): { dx: number; dy: number; dz: number } {
  const hx = tx - ox;
  const hz = tz - oz;
  const D = Math.hypot(hx, hz);
  const H = ty - oy;
  const th = g > 0 ? Math.atan((v * v - Math.sqrt(v ** 4 - g * (g * D * D + 2 * H * v * v))) / (g * D)) : Math.atan2(H, D);
  return { dx: (hx / D) * Math.cos(th), dy: Math.sin(th), dz: (hz / D) * Math.cos(th) };
}

function face(r: Rig, a: Actor): void {
  const p = r.enc.player;
  p.yaw = Math.atan2(a.x - p.x, a.z - p.z);
}

// ------------------------------------------------------------ spawning by distance

test('a wolf group spawns when the player comes near and despawns when far', () => {
  const r = rig('day');
  const c = getPoi('wolf_meadows');
  at(r, c.x + 300, c.z);
  run(r, 1);
  assert.equal(inGroup(r, 'wm_pack').length, 0, 'nothing at 300 m');
  at(r, c.x + 100, c.z);
  run(r, 1);
  const wolves = inGroup(r, 'wm_pack');
  assert.equal(wolves.length, 3, 'the pack is placed at 100 m');
  for (const w of wolves) {
    assert.ok(Math.hypot(w.x - c.x, w.z - c.z) <= 18 + 3, 'inside the group radius');
    assert.ok(r.host.spawned.includes(w), 'onSpawn');
    assert.equal(w.def.id, 'wolf');
  }
  // deterministic placement: a second world puts them in the same spots
  const r2 = rig('day');
  at(r2, c.x + 100, c.z);
  run(r2, 0.3);
  const w2 = inGroup(r2, 'wm_pack');
  assert.equal(w2.length, 3);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(w2[i].homeX - wolves[i].homeX) < 1e-9 && Math.abs(w2[i].homeZ - wolves[i].homeZ) < 1e-9, 'same placement');

  at(r, c.x + 200, c.z);
  run(r, 1);
  assert.equal(inGroup(r, 'wm_pack').length, 0, 'gone beyond 170 m');
  for (const w of wolves) assert.ok(r.host.removed.includes(w), 'onRemove');
  // and back again
  at(r, c.x + 100, c.z);
  run(r, 1);
  assert.equal(inGroup(r, 'wm_pack').length, 3, 'respawned on return (despawned, not killed)');
});

// ------------------------------------------------------------ enemy blows

let unblockedMean = 0;
test('a wolf reaches and bites a standing player', () => {
  const r = rig('night');
  const wolf = r.enc.spawn('wolf', QUIET.x + 10, QUIET.z, { group: 't_bite' })!;
  assert.ok(wolf);
  run(r, 20, () => r.host.hits.length >= 4);
  assert.ok(r.host.hits.length > 0, 'bitten');
  for (const h of r.host.hits) {
    assert.ok(h.kind === 'bite', `kind ${h.kind}`);
    assert.ok(h.amount >= 1 && h.amount < 60, `sane amount ${h.amount}`);
    assert.equal(h.from, wolf);
    assert.equal(h.blocked, false);
    assert.ok(h.knock > 0);
  }
  assert.ok(r.enc.inCombat, 'in combat');
  assert.equal(r.enc.boss, null, 'a plain wolf is no boss');
  unblockedMean = r.host.hits.reduce((s, h) => s + h.amount, 0) / r.host.hits.length;
  assert.ok(r.host.strikes.length >= r.host.hits.length, 'onStrike for every blow');
  assert.ok(Math.hypot(wolf.x - QUIET.x, wolf.z - QUIET.z) >= 0.4 + 0.45 - 0.05, 'never inside the player');
});

test('an untouchable player takes no hit', () => {
  const r = rig('night');
  r.enc.player.untouchable = true;
  r.enc.spawn('wolf', QUIET.x + 10, QUIET.z, { group: 't_dodge' });
  run(r, 20);
  assert.equal(r.host.hits.length, 0, 'hitPlayer never called');
  assert.ok(r.host.strikes.length > 0, 'the wolf did attack');
  assert.ok(r.host.strikes.every((s) => !s.landed), 'onStrike: landed false');
});

test('a block from the front reduces damage and knock-back', () => {
  const r = rig('night');
  r.enc.player.blocking = true;
  const wolf = r.enc.spawn('wolf', QUIET.x + 10, QUIET.z, { group: 't_block' })!;
  run(r, 25, () => {
    face(r, wolf);
    return r.host.hits.length >= 4;
  });
  assert.ok(r.host.hits.length > 0);
  assert.ok(r.host.hits.every((h) => h.blocked), 'all blocked');
  const mean = r.host.hits.reduce((s, h) => s + h.amount, 0) / r.host.hits.length;
  assert.ok(mean <= Math.max(1, unblockedMean * 0.35), `blocked mean ${mean} vs ${unblockedMean}`);
  assert.ok(r.host.hits.every((h) => h.knock <= 3 * 1.3 * 0.3 + 1e-9 && !h.unhorse));

  // facing away does not block
  const r2 = rig('night');
  r2.enc.player.blocking = true;
  const w2 = r2.enc.spawn('wolf', QUIET.x + 10, QUIET.z, { group: 't_block2' })!;
  run(r2, 25, () => {
    face(r2, w2);
    r2.enc.player.yaw += Math.PI;
    return r2.host.hits.length >= 2;
  });
  assert.ok(r2.host.hits.length > 0 && r2.host.hits.every((h) => !h.blocked), 'a block behind you does nothing');
});

// ------------------------------------------------------------ killing, loot, corpses, respawn

test('a melee sweep kills a wolf: one kill event, loot as granted, corpse cleared, respawn on the timer', () => {
  const r = rig('day');
  const c = getPoi('wolf_meadows');
  at(r, c.x + 60, c.z);
  run(r, 0.5);
  const pack = inGroup(r, 'wm_pack');
  assert.equal(pack.length, 3);
  const wolf = pack[0];
  const tengeBefore = r.logic.tenge;
  const bagBefore = new Map(r.logic.list().map((e) => [e.item.id, e.count]));
  const hits = r.enc.melee({ x: wolf.x - 1.2, y: wolf.y, z: wolf.z, yaw: Math.PI / 2, range: 2.5, arc: 1.2, hit: hit(60), force: 0.7, max: 1 });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].actor, wolf);
  assert.ok(hits[0].killed && hits[0].amount > 0 && !hits[0].immune);
  assert.equal(r.kills.length, 1, 'enemy:killed exactly once');
  assert.equal(r.kills[0].def.id, 'wolf');
  assert.equal(r.kills[0].group, 'wm_pack');
  assert.equal(r.kills[0].weaponClass, 'sabre');
  assert.equal(r.kills[0].mounted, false);
  assert.equal(r.host.deaths.length, 1);
  const loot = r.host.deaths[0].loot;
  assert.ok(Array.isArray(loot.items) && loot.tenge > 0, 'loot rolled');
  assert.equal(r.logic.tenge - tengeBefore, loot.tenge, 'the loot is what Logic granted (host must not grant again)');
  for (const it of loot.items) assert.equal(r.logic.count(it.item) - (bagBefore.get(it.item) ?? 0), it.count, `item ${it.item}`);
  assert.ok(r.host.actorHits.some((h) => h.actor === wolf && h.killed), 'onActorHit for the killing blow');
  assert.equal(wolf.alive, false);
  assert.equal(wolf.pose, 'dead');
  assert.ok(r.enc.actors.includes(wolf), 'corpse stays');
  // hitting the corpse does nothing
  assert.equal(r.enc.damage(wolf, 50, 'sabre', wolf.x, wolf.z, 1).amount, 0);
  assert.equal(r.kills.length, 1);

  run(r, 4.8);
  assert.ok(r.enc.actors.includes(wolf), 'corpse still there at 4.8 s');
  run(r, 0.4);
  assert.ok(!r.enc.actors.includes(wolf), 'corpse cleared after 5 s');
  assert.ok(r.host.removed.includes(wolf), 'onRemove for the corpse');

  run(r, 110);
  assert.equal(inGroup(r, 'wm_pack').length, 2, 'not back before the 120 s respawn');
  run(r, 12);
  const back = inGroup(r, 'wm_pack');
  assert.equal(back.length, 3, 'respawned after 120 s');
  assert.ok(!back.includes(wolf), 'a new actor');
  assert.equal(r.kills.length, 1, 'no extra kill events');
});

test('a quest kill group comes back while the player waits at its marker (from out of reach)', () => {
  const r = rig('day');
  // chapter 1 done, and chapter 2 at its three (order 4.3): two of the three q_wolves fall, the step wants the third
  while (r.logic.progress('mq_wolves')?.step !== 2) r.logic.debugStep();
  const g = r.logic.data.spawns.find((s) => s.id === 'q_wolves')!;
  at(r, g.x!, g.z!);
  run(r, 0.5);
  const first = inGroup(r, 'q_wolves');
  assert.equal(first.length, g.count);
  for (const a of first.slice(0, 2)) r.enc.damage(a, 1e6, 'sabre', g.x!, g.z!, 0.5);
  assert.equal(r.logic.progress('mq_wolves')?.counts[0], 2);
  // stand on the marker: nothing may pop in on top of the player, but the pack must come back
  run(r, g.respawn + 2, () => {
    at(r, g.x!, g.z!);
  });
  const back = inGroup(r, 'q_wolves');
  assert.ok(back.length >= 2, `wolves came back while the player stood at the marker (${back.length})`);
  for (const a of back) if (!first.includes(a)) assert.ok(Math.hypot(a.homeX - g.x!, a.homeZ - g.z!) < 1e-6, 'they belong to the marked spot');
  // an ordinary group still waits until the player has gone
  const r2 = rig('day');
  const c = getPoi('wolf_meadows');
  at(r2, c.x, c.z);
  run(r2, 0.5);
  for (const a of inGroup(r2, 'wm_pack')) r2.enc.damage(a, 1e6, 'sabre', c.x, c.z, 0.5);
  run(r2, 130, () => {
    at(r2, c.x, c.z);
  });
  assert.equal(inGroup(r2, 'wm_pack').length, 0, 'no respawn under the nose of a player at an ordinary spot');
});

test('falling in battle (clear) keeps the dead dead until their respawn; the living come back whole', () => {
  const r = rig('day');
  const c = getPoi('wolf_meadows');
  at(r, c.x, c.z);
  run(r, 0.5);
  const pack = inGroup(r, 'wm_pack');
  assert.ok(pack.length >= 2, `a pack to fight (${pack.length})`);
  const g = r.logic.data.spawns.find((s) => s.id === 'wm_pack')!;
  const [dead, hurt] = pack;
  r.enc.damage(dead, 1e6, 'sabre', c.x, c.z, 0.5);
  r.enc.damage(hurt, 5, 'sabre', c.x, c.z, 0.5);
  run(r, 0.2);
  // the rider falls and wakes far away; then rides back soon after
  r.enc.clear();
  assert.equal(r.enc.actors.length, 0);
  run(r, 1, () => at(r, c.x, c.z));
  const back = inGroup(r, 'wm_pack');
  assert.equal(back.length, pack.length - 1, 'the one killed is still dead');
  for (const a of back) assert.equal(a.hp, a.maxHp, 'the living come back whole');
  // and its own respawn time still brings it back once the player has gone
  // (watched from 45 m: nothing respawns under the player's nose)
  run(r, g.respawn + 2, () => at(r, c.x + 45, c.z));
  assert.equal(inGroup(r, 'wm_pack').length, pack.length, 'respawned on its timer');
});

test('a foe owed to the saddle cannot be finished on foot (the step would never complete)', () => {
  const r = rig('day');
  let guard = 0;
  // (chapter 12's Walker step: order 7.7 put the move down and Kozhakhmet before it)
  const kill = r.logic.data.quests.mq_storm.steps.findIndex((s) => s.objectives.some((o) => o.type === 'kill' && o.enemy === 'storm_walker'));
  while ((r.logic.progress('mq_storm')?.step ?? -1) !== kill && guard++ < 80) r.logic.debugStep();
  assert.equal(r.logic.progress('mq_storm')?.step, kill, 'at the Storm Walker step');
  const sw = r.enc.spawn('storm_walker', QUIET.x, QUIET.z + 6, { group: 't_saddle' })!;
  r.enc.player.mounted = false;
  r.enc.damage(sw, 1e7, 'sabre', QUIET.x, QUIET.z, 0.5);
  assert.ok(sw.alive && sw.hp >= 1, 'holds at the edge of death against a rider on foot');
  r.enc.player.mounted = true;
  r.enc.damage(sw, 1e7, 'spear', QUIET.x, QUIET.z, 0.5);
  assert.ok(!sw.alive, 'falls to the mounted blow');
  assert.ok(r.logic.progress('mq_storm')?.step !== kill || r.logic.questState('mq_storm') === 'done', 'and the step counts it');
  // anyone else dies on foot as before
  const w = r.enc.spawn('wolf', QUIET.x + 8, QUIET.z, { group: 't_saddle2' })!;
  r.enc.player.mounted = false;
  r.enc.damage(w, 1e6, 'sabre', QUIET.x, QUIET.z, 0.5);
  assert.ok(!w.alive);
});

test('the Khan keeps three quarters of his wounds through the challenger\'s fall (zone clear)', () => {
  const r = rig('night');
  r.host.anchors.gold_chamber = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
  r.logic.setFlag('khan:wake');
  r.enc.player.room = 'gold_chamber';
  run(r, 0.5);
  const kh = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(kh, 'the Sleeper is on his throne');
  kh.hp = kh.maxHp - 4000;
  r.enc.clear();
  run(r, 0.5);
  const back = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(back && back !== kh, 'a new Sleeper after the clear');
  assert.ok(Math.abs(back.hp - (back.maxHp - 3000)) < 1, `three quarters of the wounds stay (${back.hp})`);
  // a second clear with no new wounds leaves him as he stands: the gold closes a quarter once, not at every fall
  r.enc.clear();
  run(r, 0.5);
  const again = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(Math.abs(again.hp - (again.maxHp - 3000)) < 1, `and no more (${again.hp})`);
  // struck again, the next fall closes a quarter of what is then missing
  r.enc.damage(again, 1000, 'sabre', QUIET.x, QUIET.z, 0.5);
  const left = again.maxHp - again.hp;
  r.enc.clear();
  run(r, 0.5);
  const third = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(Math.abs(third.maxHp - third.hp - left * 0.75) < 1, `a quarter of the new wound (${third.hp})`);
});

test('the Khan stays out of his mound when the rider falls in the chase', () => {
  const r = rig('night');
  r.host.anchors.gold_chamber = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
  r.logic.setFlag('khan:wake');
  r.enc.player.room = 'gold_chamber';
  run(r, 0.5);
  const kh = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  // he has burst out and ridden: phase 2, on the surface, wounded
  kh.phase = 2;
  kh.room = '';
  kh.hp = 6000;
  r.enc.player.room = '';
  r.enc.clear();
  run(r, 0.5);
  const back = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(back && back !== kh, 'he is back after the clear');
  assert.equal(back.room, '', 'on the surface, not under the mound');
  assert.ok(back.phase >= 2 && back.mounted, `in the saddle (phase ${back.phase})`);
  assert.ok(back.hp <= 6000 && back.hp > 5000, `with the wounds he carried (${back.hp})`);
  assert.ok(Math.hypot(back.x - BURST_KHAN.x, back.z - BURST_KHAN.z) < 30, 'by the broken mound');
});

test('a save made in the chase wakes to the chase: the Khan abroad, in the saddle, as wounded as he was', () => {
  // the director keeps the gold chamber anchored while he rides (khanOut): the fake host does the same
  const ride = (r: Rig): Actor | undefined => {
    r.host.anchors.gold_chamber = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
    r.enc.player.room = '';
    run(r, 0.5);
    return r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive);
  };
  const a = rig('night');
  a.logic.setFlag('khan:wake');
  a.logic.setFlag('khan:phase2');
  const kh = ride(a)!;
  assert.ok(kh && kh.room === '' && kh.phase === 2 && kh.mounted, 'out on the steppe in the saddle');
  kh.hp = 5000;
  run(a, 0.5);
  assert.deepEqual(a.logic.getBlob(KHAN_BLOB), { hp: 5000 }, 'his health is in the save');
  const text = a.logic.exportSave()!;
  assert.ok(text, 'the save reads back');

  // a fresh page loads it: no actor, no slot, nothing carried, only the save
  const b = rig('night');
  assert.ok(b.logic.importSave(text).ok && b.logic.load(), 'loaded');
  assert.ok(b.logic.hasFlag('khan:phase2'), 'the flags came back');
  const back = ride(b)!;
  assert.ok(back, 'he is there after the load');
  assert.equal(back.room, '', 'on the surface, not asleep under the mound');
  assert.ok(back.phase === 2 && back.mounted && back.mem.awake === 1 && !back.invulnerable, `riding (phase ${back.phase}, pose ${back.pose})`);
  assert.equal(back.hp, 5000, 'as wounded as the save kept him');
  assert.ok(Math.hypot(back.x - BURST_KHAN.x, back.z - BURST_KHAN.z) < 30, 'by the broken mound');
  assert.ok(!b.host.cues.includes('phase2'), 'and he does not burst out again');

  // saved in the last ride, under its line: he comes back in it
  const c = rig('night');
  c.logic.setFlag('khan:wake');
  c.logic.setFlag('khan:phase2');
  c.logic.setFlag('khan:phase3');
  c.logic.setBlob(KHAN_BLOB, { hp: 2100 });
  const last = ride(c)!;
  assert.ok(last.phase === 3 && last.mounted && last.room === '', `in the last ride (phase ${last.phase})`);
  assert.equal(last.hp, 2100);
});

test('an old save made in the chase (no health kept) resumes at the chase\'s start for its phase', () => {
  for (const [flags, share, phase] of [[['khan:phase2'], KHAN_PHASE.burst, 2], [['khan:phase2', 'khan:phase3'], KHAN_PHASE.ride, 3]] as const) {
    const r = rig('night');
    r.logic.setFlag('khan:wake');
    for (const f of flags) r.logic.setFlag(f);
    r.host.anchors.gold_chamber = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
    run(r, 0.5);
    const kh = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
    assert.ok(kh && kh.room === '' && kh.mounted, `abroad (${flags.join(', ')})`);
    assert.equal(kh.phase, phase, `phase ${phase}`);
    assert.ok(Math.abs(kh.hp - share * kh.maxHp) < 1, `at ${share} of his health (${kh.hp})`);
  }
  // a kept health above his phase's line (a spoiled or older blob) is held to it
  const r = rig('night');
  r.logic.setFlag('khan:wake');
  r.logic.setFlag('khan:phase2');
  r.logic.setBlob(KHAN_BLOB, { hp: 99999 });
  r.host.anchors.gold_chamber = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
  run(r, 0.5);
  const kh = r.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(Math.abs(kh.hp - KHAN_PHASE.burst * kh.maxHp) < 1, `held to the burst line (${kh.hp})`);
  // and before the burst he still sleeps in his chamber
  const s = rig('night');
  s.logic.setFlag('khan:wake');
  s.host.anchors.gold_chamber = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
  s.enc.player.room = 'gold_chamber';
  run(s, 0.5);
  const sl = s.enc.actors.find((a) => a.def.archetype === 'khan' && a.alive)!;
  assert.ok(sl.room === 'gold_chamber' && sl.phase === 1 && sl.hp === sl.maxHp, 'asleep and whole under the mound');
});

test('the Guardian keeps three quarters of his wounds through the challenger\'s fall, and his wights rise once', () => {
  const r = rig('night');
  r.host.anchors.guardian_vault = { x: QUIET.x, y: 0, z: QUIET.z, r: 12 };
  r.enc.player.room = 'guardian_vault';
  run(r, 0.5);
  const gd = r.enc.actors.find((a) => a.def.archetype === 'guardian' && a.alive)!;
  assert.ok(gd, 'the Guardian stands in his vault');
  gd.hp = gd.maxHp - 4000;
  r.enc.clear();
  run(r, 0.5);
  const back = r.enc.actors.find((a) => a.def.archetype === 'guardian' && a.alive)!;
  assert.ok(back && back !== gd, 'a new Guardian after the clear');
  assert.ok(Math.abs(back.hp - (back.maxHp - 3000)) < 1, `three quarters of the wounds stay (${back.hp})`);
  assert.equal(back.mem.summoned, 1, 'the wights he called do not come again');
});

// ------------------------------------------------------------ projectiles

test('a player arrow hits a distant wolf and sticks in it; aimTarget finds it', () => {
  const r = rig('day');
  const wolf = r.enc.spawn('wolf', QUIET.x, QUIET.z + 40, { group: 't_arrow' })!;
  wolf.mem.next = 1e9; // lie still
  run(r, 0.1);
  const aim = { x: 0, y: 0, z: 0 };
  const t = r.enc.aimTarget(QUIET.x, 1.5, QUIET.z, 0, 0, 1, 80, 0.3, aim);
  assert.equal(t, wolf, 'aim assist');
  assert.ok(Math.abs(aim.y - (wolf.y + r.enc.body(wolf).aimY)) < 1e-9);
  assert.equal(r.enc.aimTarget(QUIET.x, 1.5, QUIET.z, 1, 0, 0, 80, 0.3, aim), null, 'nothing to the east');
  const d = ballistic(QUIET.x, 1.5, QUIET.z, aim.x, aim.y, aim.z, 70, 9.8);
  const p = r.enc.fire({ kind: 'arrow', x: QUIET.x, y: 1.5, z: QUIET.z, ...d, speed: 70, gravity: 9.8, hit: hit(1, 'bow'), force: 0.3 });
  assert.equal(p.owner, null);
  assert.ok(r.enc.projectiles.includes(p));
  run(r, 2, () => !p.flying);
  assert.equal(p.flying, false);
  assert.equal(p.stuckIn, wolf, 'stuck in the wolf');
  assert.ok(r.host.impacts.some((i) => i.id === p.id && i.what === 'actor' && i.actor === wolf));
  assert.ok(r.host.actorHits.some((h) => h.actor === wolf && h.amount > 0 && h.weaponClass === 'bow'));
});

test('a head shot on a wight', () => {
  const r = rig('night');
  const w = r.enc.spawn('wight', QUIET.x, QUIET.z + 30, { group: 't_head' })!;
  assert.ok(w.hidden, 'dormant wights are hidden');
  assert.equal(r.enc.aimTarget(QUIET.x, 1.5, QUIET.z, 0, 0, 1, 80, 0.3, { x: 0, y: 0, z: 0 }), null, 'hidden: not a target');
  w.mem.provoked = 1;
  run(r, 2);
  assert.ok(!w.hidden && !w.invulnerable, 'risen');
  const b = r.enc.body(w);
  assert.ok(b.headY > 1.4 && b.headY < b.height);
  const ty = w.y + (b.headY + b.height) / 2;
  const dx = w.x - QUIET.x;
  const dz = w.z - QUIET.z;
  const dy = ty - 1.6;
  const l = Math.hypot(dx, dy, dz);
  const p = r.enc.fire({ kind: 'arrow', x: QUIET.x, y: 1.6, z: QUIET.z, dx: dx / l, dy: dy / l, dz: dz / l, speed: 70, gravity: 0, hit: hit(1, 'bow'), force: 0.3 });
  run(r, 1.5, () => !p.flying);
  const h = r.host.actorHits.find((x) => x.actor === w);
  assert.ok(h, 'hit the wight');
  assert.equal(h!.headshot, true, 'head shot');
  assert.equal(p.stuckIn, w);
});

test('a miss falls to the ground, sticks, and is cleared after ~6 s', () => {
  const r = rig('day');
  const p = r.enc.fire({ kind: 'arrow', x: QUIET.x, y: 1.5, z: QUIET.z, dx: 0.995, dy: 0.0998, dz: 0, speed: 40, gravity: 9.8, hit: hit(1, 'bow'), force: 0.3 });
  const id = p.id;
  run(r, 4, () => !p.flying);
  assert.equal(p.flying, false);
  assert.equal(p.stuckIn, null);
  assert.ok(Math.abs(p.y) < 1e-6, `on the ground (y ${p.y})`);
  assert.ok(p.x > QUIET.x + 20, 'flew a fair way');
  assert.ok(r.host.impacts.some((i) => i.id === id && i.what === 'ground'));
  run(r, 5.8);
  assert.ok(r.enc.projectiles.includes(p), 'still stuck at 5.8 s');
  run(r, 0.4);
  assert.ok(!r.enc.projectiles.includes(p), 'cleared');
  // a 70 m/s arrow never tunnels through a thin body
  const r2 = rig('day');
  const wolf = r2.enc.spawn('wolf', QUIET.x + 30, QUIET.z, { group: 't_tunnel' })!;
  wolf.mem.next = 1e9;
  const q = r2.enc.fire({ kind: 'arrow', x: QUIET.x, y: 0.5, z: QUIET.z, dx: 1, dy: 0, dz: 0, speed: 70, gravity: 0, hit: hit(1, 'bow'), force: 0.3 });
  r2.t += 0.1;
  r2.enc.update(0.1, r2.t, r2.phase); // one long frame: 7 m in a step
  run(r2, 1, () => !q.flying);
  assert.equal(q.stuckIn, wolf, 'caught in a long frame');
});

test('pierce passes through, a blast hits around the impact', () => {
  const r = rig('day');
  const a = r.enc.spawn('wolf', QUIET.x, QUIET.z + 10, { group: 't_pierce' })!;
  const b = r.enc.spawn('wolf', QUIET.x, QUIET.z + 16, { group: 't_pierce' })!;
  a.mem.next = 1e9;
  b.mem.next = 1e9;
  run(r, 0.05);
  const p = r.enc.fire({ kind: 'arrow', x: a.x, y: 0.5, z: QUIET.z, dx: 0, dy: 0, dz: 1, speed: 70, gravity: 0, hit: hit(0.2, 'bow'), force: 0.2, pierce: 1 });
  run(r, 1, () => !p.flying);
  assert.ok(r.host.actorHits.some((h) => h.actor === a) && r.host.actorHits.some((h) => h.actor === b), 'both wolves hit');
  assert.equal(p.stuckIn, b, 'stops in the second');

  const r2 = rig('day');
  const c1 = r2.enc.spawn('boar', QUIET.x + 2, QUIET.z + 20, { group: 't_blast' })!;
  const c2 = r2.enc.spawn('boar', QUIET.x - 2, QUIET.z + 21, { group: 't_blast' })!;
  const far = r2.enc.spawn('boar', QUIET.x, QUIET.z + 35, { group: 't_blast' })!;
  for (const x of [c1, c2, far]) x.mem.next = 1e9;
  run(r2, 0.05);
  // a javelin into the ground between the two
  const d = ballistic(QUIET.x, 1.5, QUIET.z, QUIET.x, 0, QUIET.z + 20.5, 30, 9.8);
  r2.enc.fire({ kind: 'javelin', x: QUIET.x, y: 1.5, z: QUIET.z, ...d, speed: 30, gravity: 9.8, hit: hit(0.5, 'javelin'), force: 0.6, radius: 4 });
  run(r2, 2);
  assert.ok(r2.host.actorHits.some((h) => h.actor === c1) && r2.host.actorHits.some((h) => h.actor === c2), 'blast hits both');
  assert.ok(!r2.host.actorHits.some((h) => h.actor === far), 'not the one 15 m away');
});

test('an enemy archer shoots the player', () => {
  const r = rig('night');
  const archer = r.enc.spawn('wight_archer', QUIET.x, QUIET.z + 15, { group: 't_archer' })!;
  archer.mem.provoked = 1;
  run(r, 40, () => r.host.hits.some((h) => h.kind === 'arrow'));
  const h = r.host.hits.find((x) => x.kind === 'arrow');
  assert.ok(r.host.shots.length > 0, 'it shot');
  assert.ok(h, 'an arrow landed');
  assert.equal(h!.from, archer);
  // (a blow of its level's weight, 1.5 over the rig's level-1 rider at most: order 8.8 put the archers at 16)
  assert.ok(h!.amount >= 1 && h!.amount < archer.def.damage * 2, `an arrow of ${h!.amount}`);
  assert.ok(r.host.impacts.some((i) => i.what === 'player' && i.kind === 'arrow'));
  assert.ok(r.host.tels.some((t) => t.actor === archer && t.shape === 'line'), 'aim telegraph');

  // untouchable: arrows fly through
  const r2 = rig('night');
  r2.enc.player.untouchable = true;
  const a2 = r2.enc.spawn('wight_archer', QUIET.x, QUIET.z + 15, { group: 't_archer2' })!;
  a2.mem.provoked = 1;
  run(r2, 25);
  assert.ok(r2.host.shots.length > 0);
  assert.equal(r2.host.hits.length, 0);
});

// ------------------------------------------------------------ telegraphs

test('telegraph lifecycle: appears, ages, follows, ends; dies with its actor', () => {
  const r = rig('day');
  const boar = r.enc.spawn('boar', QUIET.x, QUIET.z + 10, { group: 't_tele' })!;
  boar.mem.provoked = 1;
  let first: LiveTelegraph | null = null;
  let firstId = 0;
  let lastT = -1;
  let ended = false;
  run(r, 15, () => {
    if (!first && r.host.tels.length) {
      first = r.host.tels[0];
      firstId = first.id;
      assert.ok(r.enc.telegraphs.includes(first), 'listed when it starts');
      assert.equal(first.actor, boar);
      assert.equal(first.shape, 'line');
      assert.ok(first.dur > 0.3);
    }
    if (first && !ended) {
      const live = r.enc.telegraphs.find((t) => t.id === firstId);
      if (live) {
        assert.ok(live.t >= lastT && live.t < live.dur, 'ages toward its duration');
        lastT = live.t;
      } else {
        ended = true;
        return true;
      }
    }
  });
  assert.ok(first, 'the boar telegraphed its charge');
  assert.ok(ended, 'removed at the end');
  assert.ok(lastT >= (first as unknown as LiveTelegraph).dur - 2 * DT - 1e-9, `lived its full length (${lastT})`);

  // the next one: kill the boar mid-windup
  const n0 = r.host.tels.length;
  run(r, 20, () => r.host.tels.length > n0);
  assert.ok(r.host.tels.length > n0, 'another telegraph');
  assert.ok(r.enc.telegraphs.some((t) => t.actor === boar));
  const h = r.enc.damage(boar, 1e6, 'eagle', QUIET.x, QUIET.z, 1);
  assert.ok(h.killed);
  assert.equal(r.kills.at(-1)!.weaponClass, 'eagle');
  assert.ok(!r.enc.telegraphs.some((t) => t.actor === boar), 'gone with its actor');

  // follow: a stone warrior's stomp circle stays on it
  const r2 = rig('night');
  const st = r2.enc.spawn('stone_captain', QUIET.x, QUIET.z + 4, { group: 't_follow' })!;
  st.mem.provoked = 1;
  let checked = 0;
  run(r2, 40, () => {
    for (const t of r2.enc.telegraphs) {
      if (t.actor === st && t.shape === 'circle' && t.size === 6 && t.t > 0) {
        assert.ok(Math.hypot(t.x - st.x, t.z - st.z) < 1e-6, 'centred on the actor');
        checked++;
      }
    }
    return checked > 10;
  });
  assert.ok(checked > 0, 'saw a following stomp telegraph');
});

// ------------------------------------------------------------ phases and rooms

test('stone warriors only appear at dusk and night, the field\'s west four once the Lotus Ride is run', () => {
  const r = rig('dusk');
  at(r, 130 + 40, 50);
  run(r, 1);
  assert.equal(inGroup(r, 'field_stones').length, 0, 'none before the Lotus Ride (chapter 1\'s pair of wolves is 16 m off)');
  for (let n = 0; n < 200 && r.logic.questState('mq_courier') !== 'done'; n++) r.logic.debugStep();
  assert.equal(r.logic.questState('mq_courier'), 'done');
  r.phase = 'day';
  run(r, 1);
  assert.equal(inGroup(r, 'field_stones').length, 0, 'none by day');
  r.phase = 'dusk';
  run(r, 1);
  const stones = inGroup(r, 'field_stones');
  assert.equal(stones.length, 4, 'four at dusk');
  assert.ok(stones.every((s) => s.def.archetype === 'stone'));
  run(r, 5);
  assert.ok(r.host.cues.includes('wake'), 'they wake');
});

test('room groups wait for their room to be built', () => {
  const r = rig('night');
  const door = getPoi('barrow_door');
  at(r, door.x, door.z);
  run(r, 1);
  assert.equal(inGroup(r, 'b_ante').length, 0, 'no anchor: skipped');
  r.host.anchors.antechamber = { x: door.x + 5, y: -12, z: door.z, r: 7 };
  run(r, 1);
  const ws = inGroup(r, 'b_ante');
  assert.equal(ws.length, 3, 'placed in the room');
  for (const w of ws) {
    assert.equal(w.room, 'antechamber');
    assert.ok(Math.hypot(w.x - door.x - 5, w.z - door.z) <= 7, 'inside the room');
  }
  delete r.host.anchors.antechamber;
  run(r, 1);
  assert.equal(inGroup(r, 'b_ante').length, 0, 'gone with the room');
});

test('the barrow\'s dead stay down through a save and its load; an old save fills the rooms again (Gate 4)', () => {
  const door = getPoi('barrow_door');
  const room = (r: Rig): void => {
    at(r, door.x, door.z);
    r.enc.player.room = 'antechamber';
    r.host.anchors.antechamber = { x: door.x + 5, y: -12, z: door.z, r: 7 };
  };
  const a = rig('night');
  room(a);
  run(a, 1);
  const ws = inGroup(a, 'b_ante');
  assert.equal(ws.length, 3);
  // they lie in their niches until he comes among them
  run(a, 6, () => {
    at(a, ws[0].x + 1, ws[0].z);
    return ws.every((w) => !w.invulnerable);
  });
  for (const w of [ws[0], ws[2]]) a.enc.damage(w, 1e6, 'sabre', w.x + 1, w.z, 0.5);
  run(a, 0.5);
  assert.ok(!ws[0].alive && !ws[2].alive && ws[1].alive, 'two cut down');
  assert.deepEqual(a.logic.getBlob(BARROW_DEAD_BLOB), ['b_ante:0', 'b_ante:2'], 'the two killed are in the save');
  const text = a.logic.exportSave()!;

  // a fresh page loads it: one wight in the antechamber, not three
  const b = rig('night');
  assert.ok(b.logic.importSave(text).ok && b.logic.load(), 'loaded');
  const b2 = new Encounters(b.logic, b.bus, null, b.host, { seed: 3 });
  b.enc = b2;
  room(b);
  run(b, 1);
  assert.equal(inGroup(b, 'b_ante').length, 1, 'the cleared stay cleared');
  // and they rise on their own timer, as the save kept them
  const g = b.logic.data.spawns.find((s) => s.id === 'b_ante')!;
  run(b, g.respawn + 2, () => at(b, door.x + 40, door.z));
  room(b);
  run(b, 1);
  assert.equal(inGroup(b, 'b_ante').length, 3, 'back on their timer');
  assert.deepEqual(b.logic.getBlob(BARROW_DEAD_BLOB), [], 'and out of the save');

  // a save made before the blob was kept: the rooms fill as before
  const c = rig('night');
  room(c);
  run(c, 1);
  assert.equal(inGroup(c, 'b_ante').length, 3, 'an old save: every room full');
});

test('a yearling asleep by day wakes for a rider who comes within a few metres, and for a blow', () => {
  const g = { x: -90, z: 30 };
  const asleep = (r: Rig): Actor[] => inGroup(r, 'wm_yearlings').filter((a) => a.pose === 'sleep');
  for (const how of ['ridden up to', 'walked up to', 'struck'] as const) {
    const r = rig('day');
    at(r, g.x + 60, g.z);
    run(r, 1, () => at(r, g.x + 60, g.z));
    // (they lie in the meadow at 13:00, as the graphics lane found them)
    const lying = asleep(r);
    assert.ok(lying.length >= 1, `the yearlings lie asleep by day (${inGroup(r, 'wm_yearlings').map((a) => a.pose).join(', ')})`);
    const y = lying[0];
    if (how === 'struck') {
      r.enc.damage(y, 1, 'sabre', y.x + 30, y.z, 0.2);
      run(r, 1.5, () => at(r, y.x + 30, y.z));
    } else {
      r.enc.player.mounted = how === 'ridden up to';
      run(r, 2, () => at(r, y.x + 4, y.z));
    }
    assert.ok(y.pose !== 'sleep' && y.mem.mode !== 0, `${how}, the yearling is up (pose ${y.pose}, mode ${y.mem.mode})`);
  }
  // a man standing still on foot in the tall grass is hidden (player.ts concealed): he can stand 4 m off a sleeper
  // and watch it, as he could since 6cca31f; at 3 m it wakes
  const r = rig('day');
  run(r, 1, () => at(r, g.x + 60, g.z));
  const y = asleep(r)[0];
  r.enc.player.concealed = true;
  run(r, 2, () => at(r, y.x + 4, y.z));
  assert.equal(y.pose, 'sleep', 'hidden in the grass at 4 m, it sleeps on');
  run(r, 2, () => at(r, y.x + 3, y.z));
  assert.ok(y.pose !== 'sleep', 'at 3 m it wakes');
});

// ------------------------------------------------------------ summons

test('summons join the summoner group with a "+" and respect the budget', () => {
  const r = rig('night');
  const g = r.enc.spawn('tomb_guardian', QUIET.x, QUIET.z + 6, { group: 't_vault' })!;
  g.mem.provoked = 1;
  run(r, 2);
  r.enc.damage(g, g.maxHp * 0.55, 'sabre', QUIET.x, QUIET.z, 0.5); // into phase 2: three wights
  run(r, 4);
  const adds = r.enc.actors.filter((a) => a.group === 't_vault+');
  assert.equal(adds.length, 2, 'two adds');
  assert.ok(adds.every((a) => a.def.id === 'wight'));
  assert.equal(r.enc.boss, g, 'the guardian holds the boss bar');
});

// ------------------------------------------------------------ physics colliders

const ph = await Physics.create();
test('Rapier: actor colliders follow actors, props stop arrows', () => {
  const r = rig('day', 3, ph);
  const wolf = r.enc.spawn('wolf', QUIET.x, QUIET.z + 8, { group: 't_ph' })!;
  wolf.mem.next = 1e9;
  run(r, 0.1);
  const down = ph.raycast(wolf.x, 5, wolf.z, 0, -1, 0, 10, GROUP.ACTOR);
  assert.ok(down && down.user === wolf, 'the collider is under the wolf and carries it as user');
  ph.addStaticBox(QUIET.x + 15, 1, QUIET.z, 0.5, 2, 3);
  const p = r.enc.fire({ kind: 'arrow', x: QUIET.x, y: 1.5, z: QUIET.z, dx: 1, dy: 0, dz: 0, speed: 60, gravity: 0, hit: hit(1, 'bow'), force: 0.3 });
  run(r, 1, () => !p.flying);
  assert.ok(r.host.impacts.some((i) => i.id === p.id && i.what === 'static'), 'hit the box');
  assert.ok(Math.abs(p.x - (QUIET.x + 14.5)) < 0.05, `stopped at its face (${p.x - QUIET.x})`);
  r.enc.damage(wolf, 1e6, 'sabre', QUIET.x, QUIET.z, 0.5);
  run(r, 0.05);
  assert.equal(ph.raycast(wolf.x, 5, wolf.z, 0, -1, 0, 10, GROUP.ACTOR), null, 'a corpse does not block');
  r.enc.clear();
  assert.equal(r.enc.actors.length, 0);
});

// ------------------------------------------------------------ soak

test('60 s soak, ~25 actors: no NaN, no deep overlaps', () => {
  const r = rig('night', 11);
  const roster: Array<[string, number]> = [
    ['wolf', 6], ['boar', 3], ['leopard', 2], ['raider', 3], ['stone', 3], ['wight', 3], ['wight_archer', 2], ['ghost', 2], ['grey_mother', 1],
  ];
  let k = 0;
  for (const [id, n] of roster) {
    for (let i = 0; i < n; i++) {
      const ang = (k++ / 25) * Math.PI * 2;
      const rad = 16 + (k % 4) * 4;
      const a = r.enc.spawn(id, QUIET.x + Math.sin(ang) * rad, QUIET.z + Math.cos(ang) * rad, { group: `soak_${id}` });
      assert.ok(a, `spawned ${id}`);
      a!.mem.provoked = 1;
    }
  }
  assert.equal(r.enc.actors.length, 25);
  const p = r.enc.player;
  r.host.land = true;
  let worst = 0;
  let frames = 0;
  let shots = 0;
  run(r, 60, () => {
    frames++;
    const t = r.t;
    // circle, stop, circle; strike every second, shoot every 0.7 s
    const ang = t * 0.35;
    const moving = Math.floor(t / 6) % 3 !== 2;
    if (moving) {
      const nx = QUIET.x + Math.sin(ang) * 8;
      const nz = QUIET.z + Math.cos(ang) * 8;
      p.vx = (nx - p.x) / DT;
      p.vz = (nz - p.z) / DT;
      p.speed = Math.hypot(p.vx, p.vz);
      if (p.speed > 0.1) p.yaw = Math.atan2(p.vx, p.vz);
      p.x = nx;
      p.z = nz;
    } else {
      p.vx = p.vz = p.speed = 0;
    }
    p.untouchable = (t % 5) < 0.4;
    p.blocking = (t % 7) > 5;
    if (frames % 60 === 0) {
      for (const h of r.enc.melee({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, range: 2.6, arc: 2, hit: hit(1.2), force: 0.5 })) {
        assert.ok(Number.isFinite(h.amount) && h.amount >= 0);
      }
    }
    if (frames % 42 === 0) {
      const aim = { x: 0, y: 0, z: 0 };
      const tgt = r.enc.aimTarget(p.x, 1.5, p.z, Math.sin(p.yaw), 0, Math.cos(p.yaw), 60, 1.2, aim);
      if (tgt) {
        const d = ballistic(p.x, 1.5, p.z, aim.x, aim.y, aim.z, 60, 9.8);
        if (Number.isFinite(d.dy)) {
          r.enc.fire({ kind: 'arrow', x: p.x, y: 1.5, z: p.z, ...d, speed: 60, gravity: 9.8, hit: hit(0.6, 'bow'), force: 0.3 });
          shots++;
        }
      }
    }
    // invariants
    const live = r.enc.actors.filter((a) => a.alive);
    for (const a of r.enc.actors) {
      for (const f of ['x', 'y', 'z', 'yaw', 'hp', 'vx', 'vz', 'faceYaw', 'lift', 'poseT'] as const) {
        assert.ok(Number.isFinite(a[f]), `${a.def.id}#${a.id}.${f} = ${a[f]} at t=${t.toFixed(2)}`);
      }
    }
    for (const q of r.enc.projectiles) {
      assert.ok(Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.z) && Number.isFinite(q.vy), 'projectile NaN');
    }
    for (const tl of r.enc.telegraphs) assert.ok(Number.isFinite(tl.x) && Number.isFinite(tl.z) && Number.isFinite(tl.yaw));
    for (let i = 0; i < live.length; i++) {
      const a = live[i];
      if (a.hidden) continue;
      const ba = { ...r.enc.body(a) };
      for (let j = i + 1; j < live.length; j++) {
        const b = live[j];
        if (b.hidden || b.room !== a.room) continue;
        const bb = r.enc.body(b);
        if (a.y + ba.height < b.y || b.y + bb.height < a.y) continue;
        // (as the simulation keeps them apart: a mounted man is his horse's capsule, Encounters.gap)
        const gap = Encounters.gap(a, ba, b, bb);
        if (!gap) continue;
        const d = Math.hypot(gap.dx, gap.dz);
        const depth = (gap.r - d) / Math.min(ba.radius, bb.radius);
        if (depth > worst) worst = depth;
        assert.ok(d >= 0.5 * gap.r, `${a.def.id}#${a.id} and ${b.def.id}#${b.id} overlap deeply: d=${d.toFixed(2)} at t=${t.toFixed(2)} ${a.pose}/${a.attack} y${a.y.toFixed(2)} ${b.pose}/${b.attack} y${b.y.toFixed(2)} pd=${Math.hypot(a.x-p.x,a.z-p.z).toFixed(2)},${Math.hypot(b.x-p.x,b.z-p.z).toFixed(2)} n=${live.length}`);
      }
    }
  });
  assert.ok(r.host.hits.length > 0, 'the player was hit');
  assert.ok(r.host.hits.every((h) => Number.isFinite(h.amount) && h.amount >= 1 && Number.isFinite(h.knock)));
  assert.ok(r.host.actorHits.length > 0 && shots > 0, 'the player hit back');
  console.log(`# soak: ${r.host.hits.length} player hits, ${r.host.actorHits.length} actor hits, ${r.kills.length} kills, ${shots} arrows, worst overlap ${(worst * 100).toFixed(0)}% of a radius`);
});

test('a rider caught between the man on foot and his horse standing slips out clear of both (swarm 9bcf0e1)', () => {
  // he got down beside a raider: pushed off the man into the horse and off the horse into the man, the last push won,
  // and the raider stood up to 0.55 m in one or the other (10 of 120 places in the page, 0 now)
  const deep = (a: Actor, x: number, z: number, yaw: number, half: number, r: number): number => {
    const g = capsuleGap(x, z, yaw, half, a.x, a.z, a.yaw, HORSE_BODY.half, [0, 0]);
    return r + HORSE_BODY.r - Math.hypot(g[0], g[1]);
  };
  let worst = 0;
  for (const side of [0.4, 0.6, 0.8]) for (const along of [-0.5, 0, 0.5]) {
    const r = rig('day', 5);
    const B = { x: 0, z: 100 };
    at(r, B.x + 1.25, B.z);
    const p = r.enc.player;
    Object.assign(p, { mounted: false, radius: 0.32, height: 1.76, yaw: 0 });
    Object.assign(r.enc.steed, { on: true, x: B.x, z: B.z, yaw: 0 });
    const a = r.enc.spawn('raider', B.x + side, B.z + along, { group: 't_wedge' }) as Actor;
    a.mounted = true;
    a.yaw = 0;
    r.enc.makeWay(p.x, p.z, p.yaw);
    worst = Math.max(worst, deep(a, p.x, p.z, 0, 0, p.radius), deep(a, B.x, B.z, 0, HORSE_BODY.half, HORSE_BODY.r));
  }
  assert.ok(worst < 0.01, `clear of the man and his horse (deepest ${worst.toFixed(2)} m)`);
});

test('two riders in each other where neither can go straight off slip apart along what holds them (swarm 9bcf0e1)', () => {
  // seed 3: two of the Host 0.44 m in each other for ten frames at the mound's foot, each push shut to both
  const r = rig('night', 5);
  r.host.blocked = (x?: number) => Math.abs((x ?? 0) - 2000) > 0.3; // a lane running north, 0.6 m wide
  at(r, 2000, 2060);
  const a = r.enc.spawn('raider', 2000, 2000, { group: 't_lane' }) as Actor;
  const b = r.enc.spawn('raider', 2000.1, 2000.1, { group: 't_lane' }) as Actor;
  for (const q of [a, b]) {
    q.mounted = true;
    q.yaw = Math.PI / 2;
  }
  run(r, 0.25);
  const g = capsuleGap(a.x, a.z, a.yaw, HORSE_BODY.half, b.x, b.z, b.yaw, HORSE_BODY.half, [0, 0]);
  const depth = 2 * HORSE_BODY.r - Math.hypot(g[0], g[1]);
  assert.ok(depth < 0.3, `apart in the lane (${depth.toFixed(2)} m in each other)`);
});

test('a rider pushes the Host\'s riders, Kara Bek and an outrider off his horse against a bank too steep for them', () => {
  // the swarm on 3ea8a13: on the Ridge of Riders and the plateau's rim the rider's horse stood up to 1 m into
  // ghost, ghost_lancer, ghost_bek and raider_outrider, each held on a bank too steep for the fight's men (Combat.blocked's
  // cliffs), where the fight gave up its push. Here the ground east of x 1.6 is such a bank: shut to them as a way,
  // open to a shove (host.shut). He rides east into each at a walk, 2 s, the fight's turn and his own each frame.
  const deepest = (id: string, shut: boolean): number => {
    const r = rig('night', 5);
    const B = { x: 0, z: 100 };
    r.host.blocked = (x: number) => x > B.x + 1.6;
    if (shut) (r.host as EncounterHost).shut = () => false;
    at(r, B.x, B.z);
    const p = r.enc.player;
    Object.assign(p, { mounted: true, radius: 0.62, height: 2.5, yaw: Math.PI / 2, level: 14 });
    const a = r.enc.spawn(id, B.x + 3, B.z, { group: 't_bank' }) as Actor;
    assert.ok(a, `spawned ${id}`);
    a.mem.provoked = 1;
    const g = [0, 0];
    let worst = 0;
    run(r, 2, () => {
      p.x += 2 * DT;
      p.vx = 2;
      p.speed = 2;
      r.enc.makeWay(p.x, p.z, p.yaw);
      if (!a.alive || a.hidden) return;
      // the bodies watch's measure (tools/gate/bodies/watch.js): his horse's capsule against the rider's
      capsuleGap(p.x, p.z, p.yaw, HORSE_BODY.half, a.x, a.z, a.yaw, a.mounted ? HORSE_BODY.half : 0, g);
      worst = Math.max(worst, HORSE_BODY.r + (a.mounted ? HORSE_BODY.r : 0.3) - Math.hypot(g[0], g[1]));
    });
    return worst;
  };
  const lines: string[] = [];
  for (const id of ['ghost', 'ghost_lancer', 'ghost_bek', 'raider_outrider']) {
    const held = deepest(id, false);
    const now = deepest(id, true);
    assert.ok(held > 0.3, `${id}: the test holds him on the bank (${held.toFixed(2)} m deep with no shove)`);
    assert.ok(now <= 0.05, `${id}: at most 0.05 m into the rider's horse (${now.toFixed(2)})`);
    lines.push(`${id} ${now.toFixed(2)} m (held: ${held.toFixed(2)})`);
  }
  console.log(`# against a bank, deepest into the rider's horse: ${lines.join(', ')}`);
});

console.log(`# ${passed} encounter tests passed`);
