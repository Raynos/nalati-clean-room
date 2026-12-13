// Chapter 15, The Barrow of the Forty (order 8.3, V2-BUILD 8.3): V1's barrow
// with its play made new. Every room asks something of its own: the hall a
// pack (the Forty's hounds), the ossuary a puzzle (its stones open the grille
// over the chasm stair), the chasm archers on the far ledge and the jump. The
// Guardian's two phases are two kinds (src/game/ai/kinds.ts): behind his
// shield a blade, his shield bash a charge; with the shield down a charger,
// stone between his runs, winded when a run misses.
//
// The bot plays the beats from the door to the key on the real Director and
// Encounters, and then fights the Guardian twice, two ways, and wins both: the
// stances (Falcon's parry while he is a blade, Impaler's set spear against
// the gore), and the feet (one stance, no guard: out of every blow, cutting
// him between them and while he is winded).
// Run: node tests/chapter15.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { resetBoards } from '../src/game/ai/common.ts';
import { kindOf } from '../src/game/ai/kinds.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { OSSUARY, OSSUARY_STONES, PRIZES } from '../src/game/data/puzzles.ts';
import { STANCES, type StanceDef } from '../src/game/data/stances.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { StonePuzzle, solveStones } from '../src/game/puzzles.ts';
import { Director } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer, Spot } from '../src/play/director-types.ts';
import { CHASM, blockedAt, floorAt, getRoom, roomAnchor } from '../src/play/dungeon-plan.ts';
import type { EncounterHost, PlayerHit } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { type GuardRider, Guards } from '../src/play/guards.ts';
import { getZone } from '../src/world/layout.ts';

const zone = getZone();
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
const BARROW = DATA.quests.mq_barrow;

test('every room asks its own: a pack in the hall, the stones in the ossuary, archers and the jump at the chasm', () => {
  const steps = BARROW.steps;
  assert.equal(steps.length, 5);
  const hall = DATA.spawns.find((g) => g.id === 'b_hall')!;
  assert.equal(DATA.enemies[hall.enemy].archetype, 'wolf', 'the hall is a pack of hounds');
  assert.ok(!DATA.spawns.some((g) => g.room === 'hall_forty' && DATA.enemies[g.enemy].archetype === 'wightArcher'), 'no bows in the hall');
  assert.ok(steps[1].objectives.some((o) => o.type === 'kill' && o.enemy === 'grave_hound'));
  assert.ok(steps[2].objectives.some((o) => o.type === 'flag' && o.flag === PRIZES.barrow.flag), 'the stones are a step');
  assert.ok(steps[3].objectives.some((o) => o.type === 'flag' && o.flag === 'barrow:chasm'), 'the jump');
  assert.ok(steps[3].objectives.some((o) => o.type === 'kill' && o.group === 'b_chasm'), 'the archers on the ledge');
  assert.ok(steps[4].objectives.some((o) => o.type === 'kill' && o.enemy === 'tomb_guardian'));
});

// ------------------------------------------------------------ the beats, on the real Director and Encounters

class Host implements DirectorHost {
  travels: Spot[] = [];
  falls: Spot[] = [];
  doors: string[] = [];
  travel(to: Spot): void { this.travels.push(to); }
  onDoor(id: string): void { this.doors.push(id); }
  onFall(to: Spot): void { this.falls.push(to); }
}

test('a bot plays the barrow: the door, the pack, the grille and the stones, the jump under the bows, the Guardian, the key', () => {
  const DT = 1 / 30;
  resetBoards();
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  const done: Record<string, number> = {};
  for (const q of ['mq_arrival', 'mq_wolves', 'mq_horse', 'mq_bow', 'mq_courier', 'mq_eagle', 'mq_stones', 'mq_riders', 'mq_storm']) done[q] = 1;
  storage.setItem(SAVE_KEY, JSON.stringify({
    v: SAVE_VERSION, savedAt: 0, state: {
      level: 17, completions: done, quests: { mq_barrow: { id: 'mq_barrow', step: 0, counts: [0], done: false } }, tracked: 'mq_barrow',
      bag: { seal_watchers: 1, horn_host: 1, kumis: 3 }, flags: ['unlock:horse', 'unlock:bow', 'unlock:eagle'],
    },
  }));
  const phase: TimePhase = 'day';
  const p: DirectorPlayer = { x: 1.5, y: 0, z: 226, yaw: Math.PI, mounted: false, room: null, alive: true };
  const L: Logic = createLogic(bus, { phase: () => phase, playerPos: () => p, isMounted: () => false }, storage, { seed: 15 });
  assert.ok(L.load());
  const host = new Host();
  let dir!: Director;
  const encHost: EncounterHost = {
    heightAt: (x, z, room) => (room ? floorAt(x, z, room) : zone.heightAt(x, z)),
    blocked: (x, z, room) => blockedAt(x, z, room),
    roomAnchor: (room) => dir.roomAnchor(room),
    storm: () => 0,
    hitPlayer: () => false,
  };
  const enc = new Encounters(L, bus, null, encHost, { seed: 15 });
  dir = new Director(L, bus, host, { zone, actors: enc.actors });
  let t = 0;
  const at = (x: number, z: number, room: string | null): void => {
    p.x = x;
    p.z = z;
    p.room = room;
    p.y = room ? floorAt(x, z, room) : zone.heightAt(x, z);
    dir.update(DT, p);
  };
  const frame = (n = 1): void => {
    for (let i = 0; i < n; i++) {
      t += DT;
      dir.update(DT, p);
      Object.assign(enc.player, { x: p.x, y: p.y, z: p.z, room: p.room ?? '', alive: true });
      enc.update(DT, t, phase);
    }
  };
  /** Cut down every live one of a group, with the blows the game deals. */
  const layDown = (group: string): number => {
    let n = 0;
    for (const a of enc.actors.filter((x) => x.group === group && x.alive)) {
      for (let k = 0; k < 200 && a.alive; k++) enc.damage(a, a.maxHp * 0.4, 'sabre', p.x, p.z, 0.6);
      n++;
    }
    frame(2);
    return n;
  };
  const step = (): number | undefined => L.progress('mq_barrow')?.step;

  // the door
  const door = dir.interactables.find((i) => i.id === 'barrow_door')!;
  at(door.x, door.z + 1.2, null);
  dir.interact();
  assert.ok(L.hasFlag('barrow:open'));
  while (dir.dialogue) dir.close();
  at(door.x, door.z + 1.2, null);
  dir.interact();
  const into = host.travels.at(-1)!;
  assert.equal(into.room, 'antechamber');
  at(into.x, into.z, into.room);
  frame(10);

  // the hall: a pack of the Forty's hounds, which read as a pack close in
  at(130, 44, 'hall_forty');
  frame(30);
  const hounds = enc.actors.filter((a) => a.group === 'b_hall');
  assert.equal(hounds.length, 5, 'five hounds rise in the hall');
  assert.ok(hounds.every((a) => a.def.id === 'grave_hound' && a.room === 'hall_forty'));
  frame(90);
  const close = hounds.filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < 3);
  assert.ok(close.length >= 1, 'the pack closes in');
  assert.ok(close.every((a) => kindOf(a, p.x, p.z) === 'pack' || kindOf(a, p.x, p.z) === 'charge'), 'a pack about you');
  assert.ok(layDown('b_hall') >= 4);
  at(145, 44, 'hall_forty');
  assert.ok(L.hasFlag('barrow:hall'));
  assert.equal(step(), 2, 'on to the ossuary');

  // the grille: no way down to the chasm until the marks are covered
  const n0 = host.travels.length;
  at(146.6, 44, 'hall_forty');
  assert.equal(host.travels.length, n0 + 1, 'the grille turns him back');
  assert.ok(host.travels.at(-1)!.x < 146 && host.travels.at(-1)!.room === 'hall_forty');

  // the ossuary: the bot pushes the stones onto the marks, standing behind each push
  const B = new StonePuzzle(OSSUARY, OSSUARY_STONES);
  const path = solveStones(B)!;
  assert.ok(path && path.length > 2);
  for (const s of path) {
    const c = B.cellAt(...B.stones[s.i]);
    const sx = c.x - s.dc * OSSUARY.cell * 0.9;
    const sz = c.z - s.dr * OSSUARY.cell * 0.9;
    at(sx, sz, 'ossuary');
    B.act(s.i, sx, sz);
  }
  assert.ok(B.solved);
  L.setFlag(PRIZES.barrow.flag); // as src/play/puzzles.ts pays it
  assert.equal(step(), 3, 'the grille is up');
  while (dir.dialogue) dir.close();
  const n1 = host.travels.length;
  at(146.6, 44, 'hall_forty');
  assert.equal(host.travels.length, n1, 'the stair is open');

  // the chasm: archers on the far ledge, and the jump under them
  at(152, 44, 'chasm');
  frame(30);
  const bows = enc.actors.filter((a) => a.group === 'b_chasm');
  assert.equal(bows.length, 3);
  assert.ok(bows.every((a) => a.x >= 170), 'the archers hold the far ledge');
  at(160, 44, 'chasm');
  p.x = CHASM.gap.x0 + 0.8;
  p.y = CHASM.fallY - 1; // a short jump: down
  dir.update(DT, p);
  assert.equal(host.falls.length, 1, 'a short jump falls');
  at(152, 44, 'chasm');
  at(CHASM.gap.x1 + 0.6, 44, 'chasm');
  at(CHASM.crossedX + 1, 44, 'chasm');
  assert.ok(L.hasFlag('barrow:chasm'), 'across');
  assert.equal(step(), 3, 'the archers still stand');
  frame(150); // the dead rise
  assert.equal(layDown('b_chasm'), 3);
  assert.equal(step(), 4, 'on to the Guardian');

  // the Guardian and the key
  at(168, 58, 'guardian_vault');
  frame(150);
  const g = enc.actors.find((a) => a.def.id === 'tomb_guardian')!;
  assert.ok(g && g.room === 'guardian_vault');
  layDown('b_guardian');
  assert.ok(L.completions('mq_barrow') > 0 && L.count('golden_key') === 1, 'the key');
  enc.dispose();
});

// ------------------------------------------------------------ the Guardian: two kinds, won two ways

const VAULT = getRoom('guardian_vault')!;
const DT = 1 / 60;

class Rider implements GuardRider {
  pos = { x: VAULT.x, y: VAULT.y, z: VAULT.z - 6 };
  yaw = 0;
  mounted = false;
  alive = true;
  blocking = false;
  room = 'guardian_vault';
  canAct = true;
  hand: 'melee' | 'ranged' | 'none' = 'melee';
  meleeClass: StanceDef['weapon'] = 'sabre';
  rush(): void {}
  perform(): void {}
}

interface Fight { moves: Set<string>; won: boolean; secs: number; taken: number; maxHp: number; kinds: Map<string, Set<string>>; heavy: number; parries: number; sets: number; winded: number }

/** One fight from the vault's door. `way`: 'stances' or 'feet'. */
function fight(way: 'stances' | 'feet', seed: number): Fight {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  const me = new Rider();
  const guards = new Guards();
  let enc!: Encounters;
  let taken = 0;
  let winded = 0;
  const host: EncounterHost = {
    heightAt: (x, z, room) => (room ? floorAt(x, z, room) : 0),
    blocked: (x, z, room) => blockedAt(x, z, room),
    roomAnchor: () => null, // only the one Guardian: no group spawns
    storm: () => 0,
    hitPlayer: (h: PlayerHit) => {
      if (guards.parry(h, me, enc)) return false;
      taken += h.amount;
      return true;
    },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {},
    onCue: (_a: Actor, cue: string) => { if (cue === 'winded') winded++; },
  };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => false }, new MemStorage(), { seed });
  while (logic.level < 17) logic.addXp(logic.xpToNext);
  // what he carries down by now: the Batyr's crescent and Kara Bek's lance; the stance is the weapon in his hand
  const ARMS: Record<string, string> = { sabre: 'sabre_moon', spear: 'spear_bek' };
  for (const id of Object.values(ARMS)) logic.add(id);
  enc = new Encounters(logic, bus, null, host, { seed });
  const g = enc.spawn('tomb_guardian', VAULT.x, VAULT.z + 2, { group: 'b_guardian', room: 'guardian_vault' }) as Actor;
  assert.ok(g, 'the Guardian stands');
  const maxHp = logic.stats().maxHp;
  const kinds = new Map<string, Set<string>>([['1', new Set()], ['2', new Set()]]);
  let heavy = 0;
  let swingAt = 0;
  let time = 0;
  const speed = 6;
  const move = (yaw: number, v: number): void => {
    const nx = me.pos.x + Math.sin(yaw) * v * DT;
    const nz = me.pos.z + Math.cos(yaw) * v * DT;
    if (!blockedAt(nx, nz, me.room)) {
      me.pos.x = nx;
      me.pos.z = nz;
    } else if (!blockedAt(me.pos.x, nz, me.room)) me.pos.z = nz;
    else if (!blockedAt(nx, me.pos.z, me.room)) me.pos.x = nx;
  };
  let side = 1;
  const moves = new Set<string>();
  for (; time < 400 && g.alive && taken < maxHp; time += DT) {
    const dx = g.x - me.pos.x;
    const dz = g.z - me.pos.z;
    const d = Math.hypot(dx, dz);
    const to = Math.atan2(dx, dz);
    const k = kindOf(g, me.pos.x, me.pos.z);
    if (k) kinds.get(String(g.phase))!.add(k);
    const atk = g.attack;
    if (atk) moves.add(atk);
    const threat = g.pose === 'windup' || g.pose === 'charge' || g.pose === 'strike';
    const left = g.poseDur - g.poseT;
    // his two wights first, when they are up
    let foe = g;
    let fd = d;
    for (const a of enc.actors) {
      if (a === g || !a.alive || a.hidden || a.pose === 'special' || a.room !== me.room) continue;
      const ad = Math.hypot(a.x - me.pos.x, a.z - me.pos.z);
      if (foe === g || ad < fd) {
        foe = a;
        fd = ad;
      }
    }
    const fto = Math.atan2(foe.x - me.pos.x, foe.z - me.pos.z);
    let pressed = false;
    me.blocking = false;
    const stance = g.phase === 2 && foe === g ? STANCES.impaler : STANCES.falcon;
    guards.stance = stance;
    if (logic.equipped('melee')?.id !== ARMS[stance.weapon]) {
      logic.equip(ARMS[stance.weapon]);
      assert.equal(logic.equipped('melee')?.id, ARMS[stance.weapon]);
    }
    me.meleeClass = stance.weapon;
    let busy = false;
    if (threat && (atk === 'whirl' || atk === 'pillar')) {
      // out of the ring and off the marked flags, keeping off the walls
      const cx = VAULT.x - me.pos.x;
      const cz = VAULT.z - me.pos.z;
      const cn = Math.hypot(cx, cz) || 1;
      const away = atk === 'whirl' ? Math.atan2(-dx / (d || 1) + (0.8 * cx) / cn, -dz / (d || 1) + (0.8 * cz) / cn) : to + side * Math.PI / 2;
      move(away, speed);
      busy = true;
    } else if (threat && (atk === 'gore' || atk === 'shield_bash')) {
      if (way === 'stances' && stance.guard === 'set') {
        // face it and set the spear
        me.yaw = to;
        me.blocking = true;
      } else if (way === 'stances' && atk === 'shield_bash' && foe === g) {
        me.yaw = to;
        me.blocking = true;
        pressed = g.pose === 'windup' ? left < 0.12 : g.poseT < 0.05;
      } else move(g.mem.lockY + side * Math.PI / 2, speed + 1); // aside, out of its line
      busy = true;
    } else if (threat && atk === 'cleave' && d < 6.2) {
      if (way === 'stances') {
        me.yaw = to;
        me.blocking = true;
        pressed = g.pose === 'windup' && left < 0.12;
      } else move(to + Math.PI, speed);
      busy = true;
    }
    if (!threat) side = (Math.floor(time / 3) % 2) * 2 - 1;
    if (!busy && foe !== g && foe.pose === 'windup' && fd < 4) {
      if (way === 'stances') {
        // Falcon's against the wight's blade
        me.yaw = fto;
        me.blocking = true;
        pressed = foe.poseDur - foe.poseT < 0.12;
      } else move(fto + Math.PI, speed); // out of its reach
      busy = true;
    }
    // Impaler's against the charger: stand off and let him come onto the spear; cut him while he is stopped or winded
    const open = g.pose === 'stagger' || (g.pose === 'recover' && atk === 'gore');
    if (!busy && stance.guard === 'set' && !open) {
      me.yaw = to;
      if (d < 6) move(to + Math.PI, speed);
      else if (d > 9) move(to, speed);
      busy = true;
    }
    if (!busy) {
      me.yaw = fto;
      if (fd > 2.2) move(fto, speed);
      else if (time >= swingAt) {
        swingAt = time + 0.5;
        const hits = enc.melee({
          x: me.pos.x, y: me.pos.y, z: me.pos.z, yaw: fto, range: 2.6 + stance.strike.reach, arc: stance.strike.arc, max: stance.strike.max,
          stance, hit: { weaponClass: stance.weapon, power: 1.05, mounted: false, gallop: 0 }, force: 0.4,
        });
        for (const h of hits) if (h.heavy) heavy++;
      }
    }
    me.pos.y = floorAt(me.pos.x, me.pos.z, me.room);
    Object.assign(enc.player, { x: me.pos.x, y: me.pos.y, z: me.pos.z, yaw: me.yaw, room: me.room, alive: true, level: 17, blocking: me.blocking });
    enc.update(DT, time, 'day');
    guards.update(time, me, pressed, enc);
  }
  const parries = guards.log.filter((e) => e.what === 'parried').length;
  const sets = guards.log.filter((e) => e.what === 'set').length;
  enc.dispose();
  return { moves, won: !g.alive && taken < maxHp, secs: time, taken: Math.round(taken), maxHp, kinds, heavy, parries, sets, winded };
}

test('the Guardian is two kinds: behind his shield a blade (his bash a charge); with it down a charger, stone between runs', () => {
  const f = fight('stances', 3);
  const k1 = [...f.kinds.get('1')!].sort();
  const k2 = [...f.kinds.get('2')!].sort();
  console.log(`# phase 1: ${k1.join(', ')}; phase 2: ${k2.join(', ')}`);
  assert.ok(f.kinds.get('1')!.has('blade') && !f.kinds.get('1')!.has('stone'), 'phase 1 is a blade');
  assert.ok(f.kinds.get('2')!.has('stone') && f.kinds.get('2')!.has('charge') && !f.kinds.get('2')!.has('blade'), 'phase 2 a charger');
});

test('the bot wins the Guardian two ways: the stances (parry the blade, set the spear to the gore), and the feet', () => {
  const rows: string[] = [];
  const seen = new Set<string>();
  for (const way of ['stances', 'feet'] as const) {
    for (const seed of [3, 8]) {
      const f = fight(way, seed);
      rows.push(`${way}/${seed}: ${f.won ? 'won' : 'lost'} in ${f.secs.toFixed(0)} s, took ${f.taken}/${f.maxHp}, ${f.heavy} heavy, ${f.parries} parries, ${f.sets} sets, ${f.winded} winded`);
      assert.ok(f.won, `${way} wins (seed ${seed}): ${rows.at(-1)}`);
      if (way === 'stances') assert.ok(f.parries >= 1 && f.sets >= 1, `the stances did the work: ${rows.at(-1)}`);
      else assert.ok(f.winded >= 1, `a gore ran past him: ${rows.at(-1)}`);
      for (const m of f.moves) seen.add(m);
    }
  }
  for (const m of ['shield_bash', 'cleave', 'pillar', 'gore', 'whirl']) assert.ok(seen.has(m), `he uses ${m} (${[...seen].join(', ')})`);
  console.log('# ' + rows.join('; '));
});

console.log(`chapter15: ${passed} passed`);
