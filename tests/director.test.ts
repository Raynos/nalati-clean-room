// The world director (src/play/director.ts), its placements and the barrow
// plan, against the real Logic, the real data, the real baked Zone and (for
// the barrow) the real enemy simulation.
// Run: node tests/director.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { POIS, getPoi, getZone } from '../src/world/layout.ts';
import { Director } from '../src/play/director.ts';
import { ARCADE } from '../src/game/pressure.ts';
import type { DirectorHost, DirectorPlayer, PickupState, Prompt, Spot } from '../src/play/director-types.ts';
import {
  BOXES, BURST_KHAN, BURST_PLAYER, CHASM, DOORWAYS, ENTRY, OBSTACLES, ROOMS, TORCHES, blockedAt, boxCeiling, boxFloor,
  floorAt, getBox, getRoom, roomAt,
} from '../src/play/dungeon-plan.ts';
import { Encounters } from '../src/play/encounters.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { BUTTS, MARKS, NPC_SPOTS, PICKUPS, SHOOTING_LINE, VISTAS } from '../src/play/placements.ts';

const zone = getZone();
const DT = 1 / 30;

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

class Host implements DirectorHost {
  travels: Spot[] = [];
  rests: TimePhase[] = [];
  doors: string[] = [];
  picked: string[] = [];
  falls: Array<{ to: Spot; damage: number }> = [];
  vistas: string[] = [];
  activities: string[] = [];
  bursts: Spot[] = [];
  travel(to: Spot): void { this.travels.push(to); }
  restUntil(p: TimePhase): void { this.rests.push(p); }
  onDoor(id: string): void { this.doors.push(id); }
  onPickup(p: PickupState): void { this.picked.push(p.id); }
  onFall(to: Spot, damage: number): void { this.falls.push({ to, damage }); }
  onVista(poi: string): void { this.vistas.push(poi); }
  startActivity(a: string): void { this.activities.push(a); }
  onKhanBurst(k: Spot): void { this.bursts.push(k); }
}

interface Rig {
  bus: Emitter<GameEvents>;
  logic: Logic;
  host: Host;
  dir: Director;
  p: DirectorPlayer;
  phase: TimePhase;
  storage: MemStorage;
  events: Array<keyof GameEvents>;
  actors: Actor[];
}

function rig(opts: { save?: object; actors?: Actor[] } = {}): Rig {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  if (opts.save) storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: opts.save }));
  const r = { phase: 'day' } as Rig;
  const p: DirectorPlayer = { x: 1.5, y: 0, z: 226, yaw: Math.PI, mounted: false, room: null, alive: true };
  const logic = createLogic(bus, { phase: () => r.phase, playerPos: () => p, isMounted: () => p.mounted }, storage, { seed: 5 });
  if (opts.save) assert.ok(logic.load(), 'crafted save loads');
  const host = new Host();
  const actors = opts.actors ?? [];
  const dir = new Director(logic, bus, host, { zone, actors });
  const events: Array<keyof GameEvents> = [];
  for (const k of ['poi:enter', 'npc:talk', 'world:pickup', 'world:interact', 'target:hit', 'toast'] as const) bus.on(k, () => events.push(k));
  Object.assign(r, { bus, logic, host, dir, p, storage, events, actors });
  return r;
}

/** Put the player at (x, z) on the surface (or on a room floor) and run a frame. */
function at(r: Rig, x: number, z: number, room: string | null = null, yawTo?: { x: number; z: number }): void {
  r.p.x = x;
  r.p.z = z;
  r.p.room = room;
  r.p.y = room ? floorAt(x, z, room) : zone.heightAt(x, z);
  if (yawTo) r.p.yaw = Math.atan2(yawTo.x - x, yawTo.z - z);
  r.dir.update(DT, r.p);
}

/** Stand 1.2 m in front of an interactable, facing it, and run a frame. */
function goTo(r: Rig, id: string): void {
  const it = r.dir.interactables.find((i) => i.id === id);
  assert.ok(it, `no interactable ${id}`);
  const a = it.kind === 'npc' ? it.yaw : 0;
  at(r, it.x + Math.sin(a) * 1.2, it.z + Math.cos(a) * 1.2, it.room, it);
}

/** Read the whole dialogue, return every line's text. */
function readAll(r: Rig): string[] {
  const out: string[] = [];
  for (let k = 0; k < 40 && r.dir.dialogue; k++) {
    const d = r.dir.dialogue;
    out.push(`${d.speaker}: ${d.line}`);
    if (d.index === d.total - 1 && d.options.length) break;
    r.dir.advance();
  }
  return out;
}

const pr = (r: Rig): Prompt | null => r.dir.prompt;
const done = (q: string): object => ({ [q]: 1 });
const MAIN_BEFORE_BARROW = ['mq_arrival', 'mq_wolves', 'mq_horse', 'mq_bow', 'mq_courier', 'mq_eagle', 'mq_stones', 'mq_riders', 'mq_storm'];

// ------------------------------------------------------------ placements

function placementProblem(x: number, z: number): string | null {
  if (Math.abs(x) > 246 || Math.abs(z) > 246) return 'out of bounds';
  if (zone.waterDepthAt(x, z) > 0.3) return `in water ${zone.waterDepthAt(x, z).toFixed(2)} m`;
  const h = zone.heightAt(x, z);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const dh = Math.abs(zone.heightAt(x + Math.sin(a), z + Math.cos(a)) - h);
    if (dh >= 1.2) return `slope ${dh.toFixed(2)} m/m`;
  }
  return null;
}

test('every pickup sits on dry, walkable ground outside the yurts, ids unique, counts cover the quests', () => {
  const ids = new Set<string>();
  for (const p of PICKUPS) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    ids.add(p.id);
    const why = placementProblem(p.x, p.z);
    assert.equal(why, null, `${p.id} at (${p.x}, ${p.z}): ${why}`);
    for (const poi of POIS) if (poi.kind === 'npc') assert.ok(Math.hypot(p.x - poi.x, p.z - poi.z) >= poi.r, `${p.id} inside ${poi.id}`);
  }
  const need: Record<string, number> = {};
  for (const q of Object.values(DATA.quests)) for (const st of q.steps) for (const o of st.objectives) if (o.type === 'pickup') need[o.kind] = Math.max(need[o.kind] ?? 0, o.count);
  assert.ok(Object.keys(need).length >= 6, 'six pickup kinds in the quests');
  for (const [kind, n] of Object.entries(need)) {
    const have = PICKUPS.filter((p) => p.kind === kind).length;
    assert.ok(have >= n, `${kind}: ${have} placed, quests need ${n}`);
  }
});

test('pickups are where the quest text says', () => {
  const of = (k: string) => PICKUPS.filter((p) => p.kind === k);
  for (const p of of('snow_lotus')) assert.ok(zone.heightAt(p.x, p.z) > 60 && p.x < -100 && p.z < -140, `${p.id} high in Snow Lotus Valley`);
  for (const p of of('feather')) assert.ok(zone.heightAt(p.x, p.z) > 28, `${p.id} on high rocks`);
  for (const p of of('lamb')) assert.ok(zone.heightAt(p.x, p.z) < 10 && Math.abs(p.x) < 100 && p.z > 50 && p.z < 160, `${p.id} on the valley floor`);
  const pole = getPoi('ribbon_pole');
  for (const p of of('ribbon')) assert.ok(p.x > pole.x && p.z > pole.z, `${p.id} downwind (south-east) of the pole`);
  const caches = of('cache');
  const quads = new Set(caches.map((c) => `${Math.sign(c.x)}${Math.sign(c.z)}`));
  assert.equal(quads.size, 4, 'hoards in every quarter of the zone');
});

test('vistas stand inside their POI; eagle marks are balbals in the Field of Kings', () => {
  for (const v of VISTAS) {
    const poi = getPoi(v.poi);
    assert.equal(poi.kind, 'vista');
    assert.ok(Math.hypot(v.x - poi.x, v.z - poi.z) < poi.r, `${v.poi} spot inside its radius`);
    assert.equal(placementProblem(v.x, v.z), null, v.poi);
  }
  assert.equal(VISTAS.length, POIS.filter((p) => p.kind === 'vista').length, 'every vista POI');
  const field = getPoi('kurgan_field');
  const stones = MARKS.filter((m) => m.tag === 'waking_stones');
  assert.ok(stones.length >= 3);
  for (const m of stones) {
    assert.ok(Math.hypot(m.x - field.x, m.z - field.z) < field.r, `${m.id} in the field`);
    assert.equal(placementProblem(m.x, m.z), null, m.id);
  }
  assert.equal(new Set(MARKS.map((m) => m.id)).size, MARKS.length);
});

test('NPC spots: on the hub side of their POI, apart, clear of the fire and the pole', () => {
  for (const n of Object.values(DATA.npcs)) {
    const s = NPC_SPOTS[n.id];
    assert.ok(s, `spot for ${n.id}`);
    assert.equal(placementProblem(s.x, s.z), null, n.id);
    const poi = getPoi(n.poi);
    const shared = Object.values(DATA.npcs).filter((m) => m.poi === n.poi).length > 1 || n.poi === 'campfire';
    const d = Math.hypot(s.x - poi.x, s.z - poi.z);
    if (shared) assert.ok(d >= 2 && d <= 3, `${n.id} on the 2-3 m arc round ${n.poi}: ${d.toFixed(2)}`);
    else assert.ok(d <= 1.5, `${n.id} within 1.5 m of ${n.poi}: ${d.toFixed(2)}`);
    assert.ok(Math.hypot(s.x - 38, s.z - 100) >= 2 && Math.hypot(s.x - 34, s.z - 92) >= 2, `${n.id} clear of fire and pole`);
  }
  const spots = Object.values(NPC_SPOTS);
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++)
      assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z) >= 1.2, `${spots[i].npc} / ${spots[j].npc} apart`);
  // keepers face the camp hub
  const e = NPC_SPOTS.elder;
  assert.ok(Math.abs(e.yaw - Math.atan2(36 - e.x, 96 - e.z)) < 1e-9);
});

test('archery butts: on the strip west of camp, ~14 m from the shooting line, facing it', () => {
  assert.equal(BUTTS.length, 3);
  for (const b of BUTTS) {
    assert.ok(b.x >= 4 && b.x <= 10 && b.z >= 84 && b.z <= 96, `(${b.x}, ${b.z}) on the strip`);
    const d = Math.hypot(SHOOTING_LINE.x - b.x, SHOOTING_LINE.z - b.z);
    assert.ok(d > 12 && d < 16, `14 m out: ${d.toFixed(1)}`);
    assert.equal(placementProblem(b.x, b.z), null);
    const yawTo = Math.atan2(SHOOTING_LINE.x - b.x, SHOOTING_LINE.z - b.z);
    assert.ok(Math.abs(b.yaw - yawTo) < 1e-9, 'faces the line');
  }
});

// ------------------------------------------------------------ the barrow plan

test('barrow plan: room ids match spawns and markers; sizes; real coordinates', () => {
  for (const g of DATA.spawns) if (g.room) assert.ok(getRoom(g.room), `spawn ${g.id} room ${g.room} exists`);
  for (const m of ['b_hall', 'b_chasm', 'b_guardian', 'b_khan']) assert.ok(DATA.spawns.find((g) => g.id === m)?.room, `marker ${m} is a room group`);
  const hall = getRoom('hall_forty')!;
  assert.ok(hall.w >= 22 && hall.d >= 14, 'hall 22 x 14');
  const vault = getRoom('guardian_vault')!;
  assert.ok(Math.max(vault.w, vault.d) >= 24 && Math.min(vault.w, vault.d) >= 20, 'guardian arena ~24 m');
  const gold = getRoom('gold_chamber')!;
  assert.ok(gold.w >= 26 && gold.d >= 26, 'gold chamber 26 m');
  assert.equal(gold.x, 168);
  assert.equal(gold.z, 88, 'directly under the Golden Mound');
  const door = getPoi('barrow_door');
  assert.ok(Math.hypot(ENTRY.x - door.x, ENTRY.z - door.z) < 20, 'the entry is just inside the barrow door');
  assert.ok(getRoom('antechamber')!.x === 112 && getRoom('antechamber')!.z === 46, 'antechamber under the Dungeon Mound');
  // gold chamber's vault rises above the plain, inside the mound
  assert.ok(gold.y + gold.h > zone.heightAt(120, 88), 'ceiling above ground level outside the mound');
});

test('barrow plan: every ceiling stays >= 2.5 m under the grass', () => {
  let worst = Infinity;
  let where = '';
  for (const b of BOXES) {
    const top = boxCeiling(b);
    for (let x = b.x - b.w / 2; x <= b.x + b.w / 2 + 1e-6; x += 0.5) {
      for (let z = b.z - b.d / 2; z <= b.z + b.d / 2 + 1e-6; z += 0.5) {
        const cover = zone.heightAt(x, z) - top;
        if (cover < worst) {
          worst = cover;
          where = `${b.id} (${x}, ${z})`;
        }
      }
    }
  }
  for (const r of ROOMS) {
    for (let x = r.x - r.w / 2; x <= r.x + r.w / 2 + 1e-6; x += 0.5)
      for (let z = r.z - r.d / 2; z <= r.z + r.d / 2 + 1e-6; z += 0.5) {
        const cover = zone.heightAt(x, z) - (r.y + r.h);
        if (cover < worst) {
          worst = cover;
          where = `${r.id} (${x}, ${z})`;
        }
      }
  }
  assert.ok(worst >= 2.5, `thinnest cover ${worst.toFixed(2)} m at ${where}`);
});

test('barrow plan: doorways join their boxes, stairs are walkable, the route connects', () => {
  for (const d of DOORWAYS) {
    const a = getBox(d.a)!;
    const b = getBox(d.b)!;
    assert.ok(a && b, d.id);
    const onEdge = (bx: typeof a): boolean => Math.abs(d.x - bx.x) <= bx.w / 2 + 1e-6 && Math.abs(d.z - bx.z) <= bx.d / 2 + 1e-6;
    assert.ok(onEdge(a) && onEdge(b), `${d.id} lies on both boxes`);
    assert.ok(Math.abs(boxFloor(a, d.x, d.z) - boxFloor(b, d.x, d.z)) < 0.05, `${d.id}: floors meet`);
  }
  for (const b of BOXES) {
    const len = b.axis === 'x' ? b.w : b.d;
    assert.ok(Math.abs(b.rise) / len <= 0.5, `${b.id} slope`);
  }
  // walk the route on a 0.5 m grid: entry -> gold chamber, with one jump at the chasm gap
  const key = (x: number, z: number): string => `${x},${z}`;
  const walk = (x: number, z: number): string | null => {
    for (const b of BOXES) if (Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2) return b.id;
    return null;
  };
  const seen = new Set<string>();
  const q: Array<[number, number]> = [[ENTRY.x, ENTRY.z]];
  seen.add(key(ENTRY.x, ENTRY.z));
  let reached = false;
  while (q.length) {
    const [x, z] = q.shift()!;
    if (walk(x, z) === 'gold_chamber') reached = true;
    const steps: Array<[number, number]> = [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]];
    // the jump: from the end of span_a to the start of span_b
    if (Math.abs(x - CHASM.gap.x0) < 0.26 && Math.abs(z - CHASM.span.z) < 0.6) steps.push([CHASM.gap.x1 - CHASM.gap.x0, 0]);
    for (const [dx, dz] of steps) {
      const nx = x + dx;
      const nz = z + dz;
      const k = key(nx, nz);
      if (seen.has(k) || !walk(nx, nz)) continue;
      const from = getBox(walk(x, z)!)!;
      const to = getBox(walk(nx, nz)!)!;
      if (Math.abs(boxFloor(from, x, z) - boxFloor(to, nx, nz)) > 0.6) continue;
      seen.add(k);
      q.push([nx, nz]);
    }
  }
  assert.ok(reached, 'the gold chamber is reachable from the entry');
  // and not without the jump
  assert.equal(floorAt((CHASM.gap.x0 + CHASM.gap.x1) / 2, CHASM.span.z, 'chasm'), CHASM.abyssY, 'the gap drops to the abyss');
  assert.ok(blockedAt((CHASM.gap.x0 + CHASM.gap.x1) / 2, CHASM.span.z, 'chasm'), 'enemies cannot walk the gap');
  assert.ok(!blockedAt(157, CHASM.span.z, 'chasm'), 'the span is walkable');
});

test('barrow plan: roomAt / floorAt / blockedAt / anchors', () => {
  assert.equal(roomAt(ENTRY.x, ENTRY.y, ENTRY.z), 'antechamber');
  assert.equal(roomAt(133, zone.heightAt(133, 44), 44), null, 'the grass over the hall is the surface');
  assert.equal(roomAt(133, -7, 44), 'hall_forty');
  assert.equal(roomAt(162, -20, 44), 'chasm', 'falling in the chasm is still the chasm');
  assert.equal(roomAt(168, -10, 88), 'gold_chamber');
  assert.equal(roomAt(0, 0, 0), null);
  assert.equal(floorAt(112, 60, 'antechamber'), -2.5, 'top of the dromos');
  assert.ok(blockedAt(133, 37.1, 'hall_forty'), 'against the wall');
  assert.ok(blockedAt(126, 40, 'hall_forty'), 'a pillar');
  assert.ok(blockedAt(112, 46, 'hall_forty'), 'another room');
  assert.ok(!blockedAt(119.5, 46, 'antechamber') && !blockedAt(118, 46, 'antechamber'), 'room and corridor join without a seam');
  for (const r of ROOMS) {
    const a = r.anchor;
    assert.ok(!blockedAt(a.x, a.z, r.id), `${r.id} anchor is clear`);
    assert.equal(floorAt(a.x, a.z, r.id), a.y, `${r.id} anchor on the floor`);
    // most of the spawn disc is walkable
    let ok = 0;
    for (let k = 0; k < 32; k++) {
      const ang = (k / 32) * Math.PI * 2;
      const R = Math.max(0, a.r - 1) * ((k % 4) + 1) / 4;
      if (!blockedAt(a.x + Math.sin(ang) * R, a.z + Math.cos(ang) * R, r.id)) ok++;
    }
    assert.ok(ok >= 20, `${r.id}: ${ok}/32 spawn points walkable`);
  }
  for (const o of OBSTACLES) assert.ok(getRoom(o.room) && roomAt(o.x, getRoom(o.room)!.y, o.z) === o.room, `obstacle in ${o.room}`);
  for (const t of TORCHES) assert.equal(roomAt(t.x, t.y, t.z), t.room, 'torch in its room');
});

// ------------------------------------------------------------ interactions and dialogue

test('arrival: POI discovery, Marat, then the elder: prompt, talk, outro, and the next intro after the wolves', () => {
  const r = rig();
  const L = r.logic;
  assert.equal(L.progress('mq_arrival')?.step, 0);
  at(r, 1.5, 226);
  assert.equal(r.dir.place, 'The Ford');
  // Marat lends his mare (order 4.2; people.ts stands him on the south bank, here he is at his post)
  goTo(r, 'shepherd');
  assert.equal(pr(r)?.icon, 'talk');
  assert.ok(r.dir.interact());
  const marat = readAll(r);
  assert.ok(marat.some((l) => l.includes('Take my old mare')), 'Marat lends his mare');
  while (r.dir.dialogue) r.dir.choose('bye');
  assert.ok(L.hasFlag('lent:mare'));
  r.p.mounted = true;
  r.bus.emit('player:mount', { mounted: true });
  L.setFlag('drive:corral');
  at(r, 40, 90);
  assert.equal(L.progress('mq_arrival')?.step, 3, 'the flock in, Sarybai to speak with');
  assert.equal(r.dir.place, 'Aq Bulaq Camp');
  const n0 = r.events.filter((e) => e === 'poi:enter').length;
  at(r, 40.2, 90.1);
  assert.equal(r.events.filter((e) => e === 'poi:enter').length, n0, 'once per entry');

  goTo(r, 'elder');
  assert.equal(pr(r)?.text, 'Talk to Grandfather Sarybai');
  assert.equal(pr(r)?.icon, 'talk');
  const talks = r.events.filter((e) => e === 'npc:talk').length;
  assert.ok(r.dir.interact());
  assert.equal(r.events.filter((e) => e === 'npc:talk').length, talks + 1, 'npc:talk emitted once (by Logic)');
  assert.ok(r.dir.dialogue, 'a dialogue opens');
  assert.equal(r.dir.prompt, null, 'no prompt while talking');
  const lines = readAll(r);
  assert.ok(lines.some((l) => l.includes('kylysh')), 'the welcome, and the sabre handed up');
  const d = r.dir.dialogue as { speaker: string; title?: string } | null;
  assert.equal(d!.speaker, 'Grandfather Sarybai');
  assert.equal(d!.title, 'Aqsaqal of Aq Bulaq');
  while (r.dir.dialogue) r.dir.choose('bye');
  const wolf = DATA.enemies.wolf_yearling;
  for (const group of ['ch1_wolf', 'ch1_pair', 'ch1_pair']) r.bus.emit('enemy:killed', { def: wolf, group, x: 0, y: 0, z: 0, mounted: true, weaponClass: 'sabre' });
  assert.ok(L.completions('mq_arrival') > 0 && L.questState('mq_wolves') === 'active');
  r.dir.update(DT, r.p);
  assert.ok(readAll(r).some((l) => l.includes('wolves come to the flock')), 'the next main quest intro');
  while (r.dir.dialogue) r.dir.choose('bye');
  assert.equal(r.dir.dialogue, null);
});

test('side quest offer, pickups only while wanted, turn-in; barks; vendor; activity', () => {
  const r = rig({ save: { level: 3, completions: { ...done('mq_arrival'), ...done('mq_wolves'), ...done('mq_bow'), ...done('mq_horse') }, flags: ['unlock:horse'] } });
  const L = r.logic;
  const lamb = r.dir.pickups.find((p) => p.kind === 'lamb')!;
  assert.ok(!lamb.shown && !lamb.taken, 'no lambs before the quest');
  goTo(r, 'shepherd');
  r.dir.interact();
  readAll(r);
  const offer = r.dir.dialogue!.options.find((o) => o.id === 'accept:sq_lambs');
  assert.ok(offer && offer.kind === 'accept', `offers the lambs: ${r.dir.dialogue!.options.map((o) => o.id)}`);
  r.dir.choose('accept:sq_lambs');
  assert.ok(r.dir.dialogue && readAll(r).some((l) => l.includes('Five lambs')), 'the intro plays');
  assert.equal(L.questState('sq_lambs'), 'active');
  r.dir.close();
  assert.ok(lamb.shown, 'lambs are out now');
  // gather five, on foot; not from the saddle
  let n = 0;
  for (const p of r.dir.pickups.filter((q) => q.kind === 'lamb')) {
    if (n === 5) break;
    r.p.mounted = true;
    // (not from the saddle by the walk-up's own rule; with the assist, director.ts SADDLE_REACH, it is offered there)
    ARCADE.on = false;
    goTo(r, p.id);
    assert.ok(pr(r)?.id !== p.id, 'no lamb from the saddle');
    ARCADE.on = true;
    goTo(r, p.id);
    assert.equal(pr(r)?.id, p.id, 'with the assist, the lamb from the saddle');
    r.p.mounted = false;
    goTo(r, p.id);
    assert.equal(pr(r)?.text, 'Pick up the lost lamb');
    assert.ok(r.dir.interact());
    assert.ok(p.taken && L.pickedUp(p.id));
    n++;
  }
  assert.equal(L.pickupCount('lamb'), 5);
  assert.deepEqual(r.host.picked.length, 5);
  assert.ok(r.dir.pickups.filter((p) => p.kind === 'lamb').every((p) => !p.shown), 'the sixth lamb is no longer offered');
  goTo(r, 'shepherd');
  r.dir.interact();
  assert.ok(readAll(r).some((l) => l.includes('not a tooth mark')), 'turn-in outro');
  assert.ok(L.completions('sq_lambs') > 0);
  r.dir.choose('bye');

  // a bark
  goTo(r, 'child_timur');
  r.dir.interact();
  const d = r.dir.dialogue!;
  assert.ok(DATA.npcs.child_timur.barks.includes(d.line), 'a bark');
  assert.deepEqual(d.options.map((o) => o.id), ['bye']);
  r.dir.advance();
  assert.ok(r.dir.dialogue, 'options hold the last line');
  r.dir.choose('bye');

  // vendor
  goTo(r, 'smith');
  r.dir.interact();
  readAll(r);
  assert.ok(r.dir.dialogue!.vendor);
  r.dir.choose('vendor');
  assert.deepEqual(r.dir.shop, { npc: 'smith', name: 'Temirkhan' });
  assert.equal(r.dir.dialogue, null);
  assert.equal(r.dir.prompt, null);
  at(r, 36, 96);
  assert.equal(r.dir.shop, null, 'walking off closes the stall');

  // an activity
  goTo(r, 'race_steward');
  r.dir.interact();
  readAll(r);
  r.dir.choose('activity:race_valley');
  assert.deepEqual(r.host.activities, ['race_valley']);
  assert.equal(r.dir.dialogue, null);

  // caches are always out and pay through Logic
  const cache = r.dir.pickups.find((p) => p.kind === 'cache')!;
  assert.ok(cache.shown);
  const tenge = L.tenge;
  goTo(r, cache.id);
  r.dir.interact();
  assert.ok(L.tenge > tenge, 'the hoard pays');
});

test('camp fire rest, the bounty board, the bard, archery butts, vistas', () => {
  const r = rig();
  goTo(r, 'campfire');
  assert.equal(pr(r)?.text, 'Rest by the fire');
  r.dir.interact();
  const opts = r.dir.dialogue!.options.map((o) => o.id);
  for (const ph of ['rest:dawn', 'rest:day', 'rest:dusk', 'rest:night']) assert.ok(opts.includes(ph), ph);
  r.dir.choose('rest:dusk');
  assert.deepEqual(r.host.rests, ['dusk']);
  assert.equal(r.dir.dialogue, null);
  // the bard offers it too
  goTo(r, 'bard');
  r.dir.interact();
  readAll(r);
  r.dir.choose('rest');
  r.dir.choose('rest:night');
  assert.deepEqual(r.host.rests, ['dusk', 'night']);
  // the board
  goTo(r, 'bounty_board');
  assert.equal(pr(r)?.icon, 'board');
  r.dir.interact();
  assert.ok(r.dir.board);
  r.dir.update(DT, r.p);
  assert.equal(r.dir.prompt, null);
  r.dir.closeBoard();
  // butts
  assert.equal(r.dir.targets.filter((t) => !t.lane).length, 3);
  // the long lane's marks (order 4.5): a hit is the lane's, not the butts'
  const lane = r.dir.targets.filter((t) => t.lane);
  assert.equal(lane.length, 7);
  let laneHit: { still: boolean; gallop: boolean } | null = null;
  const off = r.bus.on('lane:hit', (e) => (laneHit = e));
  assert.ok(r.dir.arrowHit(lane[2].x, lane[2].y + 0.3, lane[2].z, { still: true, gallop: 0.9 }));
  assert.deepEqual(laneHit, { still: true, gallop: true });
  off();
  const t = r.dir.targets[0];
  assert.ok(r.dir.arrowHit(t.x + Math.sin(t.yaw) * 0.1, t.y + 0.2, t.z + Math.cos(t.yaw) * 0.1));
  assert.ok(!r.dir.arrowHit(t.x, t.y + 1.5, t.z), 'over the top');
  assert.equal(r.events.filter((e) => e === 'target:hit').length, 1);
  // a vista
  const v = VISTAS[0];
  at(r, v.x, v.z);
  goTo(r, `vista:${v.poi}`);
  assert.equal(pr(r)?.icon, 'eye');
  r.dir.interact();
  assert.deepEqual(r.host.vistas, [v.poi]);
  assert.ok(r.logic.isDiscovered(v.poi));
  // save / load of director state
  const saved = JSON.parse(JSON.stringify(r.dir.save()));
  r.dir.load(undefined);
  assert.ok(!r.dir.hasViewed(v.poi));
  r.dir.load(saved);
  assert.ok(r.dir.hasViewed(v.poi));
});

test('the ribbon pole is offered only for the tie-back step', () => {
  const r = rig({ save: { level: 3, completions: done('mq_arrival') } });
  goTo(r, 'ribbon_pole');
  assert.ok(pr(r)?.id !== 'ribbon_pole');
  assert.ok(r.logic.accept('sq_ribbons'));
  while (r.dir.dialogue) r.dir.close();
  for (const p of r.dir.pickups.filter((q) => q.kind === 'ribbon').slice(0, 9)) {
    goTo(r, p.id);
    r.dir.interact();
    while (r.dir.dialogue) r.dir.close();
  }
  assert.equal(r.logic.progress('sq_ribbons')?.step, 1);
  goTo(r, 'ribbon_pole');
  r.p.yaw = Math.atan2(34 - r.p.x, 92 - r.p.z);
  r.dir.update(DT, r.p);
  assert.equal(pr(r)?.id, 'ribbon_pole', `prompt ${pr(r)?.id}`);
  r.dir.interact();
  assert.ok(r.logic.completions('sq_ribbons') > 0);
});

// ------------------------------------------------------------ the barrow, end to end

function barrowSave(): object {
  const completions: Record<string, number> = {};
  for (const q of MAIN_BEFORE_BARROW) completions[q] = 1;
  return {
    level: 13,
    completions,
    quests: { mq_barrow: { id: 'mq_barrow', step: 0, counts: [0], done: false } },
    tracked: 'mq_barrow',
    bag: { seal_watchers: 1, horn_host: 1, storm_heart: 1, kumis: 3 },
    flags: ['unlock:horse', 'unlock:bow', 'unlock:eagle'],
  };
}

test('the barrow: seal the door open, enter, wake the rooms, cross the hall and the chasm, the guardian, the gold door, the khan bursts out', () => {
  const r = rig({ save: barrowSave() });
  const L = r.logic;
  // the real enemy simulation, hosted by the plan
  const encHost: EncounterHost = {
    heightAt: (x, z, room) => (room ? floorAt(x, z, room) : zone.heightAt(x, z)),
    blocked: (x, z, room) => blockedAt(x, z, room),
    roomAnchor: (room) => r.dir.roomAnchor(room),
    storm: () => 0,
    hitPlayer: () => false,
  };
  const enc = new Encounters(L, r.bus, null, encHost, { seed: 9 });
  const dir = new Director(L, r.bus, r.host, { zone, actors: enc.actors, burstDelay: 1 });
  r.dir.dispose();
  r.dir = dir;
  let t = 0;
  const frame = (n = 1): void => {
    for (let i = 0; i < n; i++) {
      t += DT;
      dir.update(DT, r.p);
      const ep = enc.player;
      ep.x = r.p.x;
      ep.y = r.p.y;
      ep.z = r.p.z;
      ep.room = r.p.room ?? '';
      ep.alive = true;
      enc.update(DT, t, r.phase);
    }
  };

  // closed: nothing anchored, the door is sealed
  assert.equal(dir.roomAnchor('hall_forty'), null);
  goTo(r, 'barrow_door');
  assert.equal(dir.prompt?.text, 'Set the Seal of the Watchers in the door');
  assert.equal(dir.prompt?.icon, 'door');
  dir.interact();
  assert.ok(L.hasFlag('barrow:open'), 'the seal opens it');
  assert.deepEqual(r.host.doors, ['barrow_door']);
  assert.equal(L.progress('mq_barrow')?.step, 1);
  assert.ok(dir.dialogue && dir.dialogue.line.includes('The seal fits'), 'the outro plays from the bus');
  dir.close();
  assert.equal(dir.roomAnchor('hall_forty'), null, 'rooms sleep while you are outside');
  goTo(r, 'barrow_door');
  assert.equal(dir.prompt?.text, 'Enter the Barrow of the Forty');
  dir.interact();
  const into = r.host.travels.at(-1)!;
  assert.equal(into.room, 'antechamber');

  // underground
  at(r, into.x, into.z, into.room, { x: into.x, z: into.z - 5 });
  assert.equal(dir.place, 'Antechamber of the Forty');
  assert.ok(dir.roomAnchor('hall_forty'), 'awake now');
  frame(10);
  const ante = enc.actors.filter((a) => a.group === 'b_ante');
  assert.equal(ante.length, 3, 'the antechamber wights rise');
  const barrowGroups = new Set(DATA.spawns.filter((g) => g.room).map((g) => g.id));
  for (const a of enc.actors) {
    if (!a.room) {
      assert.ok(!barrowGroups.has(a.group), `${a.def.id}: barrow groups spawn in rooms`);
      continue; // the surface outside (raiders by day)
    }
    assert.ok(!blockedAt(a.x, a.z, a.room), `${a.def.id} placed on open floor in ${a.room}`);
    assert.ok(Math.abs(a.y - floorAt(a.x, a.z, a.room)) < 0.01, 'on the floor');
  }
  assert.ok(enc.actors.some((a) => a.group === 'b_hall'), 'the hall is manned');
  assert.ok(enc.actors.some((a) => a.group === 'b_guardian'), 'the guardian waits');
  assert.ok(!enc.actors.some((a) => a.group === 'b_khan'), 'the khan sleeps unspawned until the gold door');
  // the way out is at the top of the dromos
  goTo(r, 'barrow_exit');
  assert.equal(dir.prompt?.text, 'Climb out of the barrow');

  // lay four of the Forty's hounds down and cross the hall (order 8.3: the hall is a pack)
  const hound = DATA.enemies.grave_hound;
  for (let i = 0; i < 4; i++) r.bus.emit('enemy:killed', { def: hound, group: 'b_hall', x: 0, y: 0, z: 0, mounted: false, weaponClass: 'sabre' });
  at(r, 133, 44, 'hall_forty');
  assert.equal(dir.place, 'Hall of the Forty');
  assert.ok(!L.hasFlag('barrow:hall'));
  at(r, 146, 44, 'hall_forty');
  assert.ok(L.hasFlag('barrow:hall'), 'crossing the hall');
  assert.equal(L.progress('mq_barrow')?.step, 2, 'on to the ossuary');
  // the grille holds the stair until the marks are covered (chapter15.test.ts plays the stones)
  const back = r.host.travels.length;
  at(r, 146.5, 44, 'hall_forty');
  assert.equal(r.host.travels.length, back + 1, 'the grille turns you back');
  L.setFlag('puzzle:barrow');
  assert.equal(L.progress('mq_barrow')?.step, 3, 'on to the chasm');
  while (dir.dialogue) dir.close();
  at(r, 146.5, 44, 'hall_forty');
  assert.equal(r.host.travels.length, back + 1, 'the grille is up');

  // the chasm: fall, respawn, then jump it
  at(r, 152, 44, 'chasm');
  at(r, 160, 44, 'chasm');
  r.p.x = 162.2;
  r.p.y = -14;
  dir.update(DT, r.p);
  assert.equal(r.host.falls.length, 1, 'fell');
  assert.equal(r.host.falls[0].to.room, 'chasm');
  assert.ok(r.host.falls[0].to.x < 155, 'back on the west ledge');
  r.p.y = -20;
  dir.update(DT, r.p);
  assert.equal(r.host.falls.length, 1, 'one fall, one respawn');
  at(r, 152, 44, 'chasm');
  assert.ok(!L.hasFlag('barrow:chasm'));
  at(r, 166, 44, 'chasm');
  at(r, 171, 44, 'chasm');
  assert.ok(L.hasFlag('barrow:chasm'), 'across');
  const bowman = DATA.enemies.wight_archer_gilded;
  for (let i = 0; i < 3; i++) r.bus.emit('enemy:killed', { def: bowman, group: 'b_chasm', x: 0, y: 0, z: 0, mounted: false, weaponClass: 'sabre' });
  assert.equal(L.progress('mq_barrow')?.step, 4);

  // the guardian, then the gold door
  at(r, 168, 60, 'guardian_vault');
  goTo(r, 'gold_door');
  assert.equal(dir.prompt?.text, 'The gold door: locked');
  dir.interact();
  assert.ok(r.events.includes('toast'), 'locked: a toast');
  const guardian = enc.actors.find((a) => a.def.id === 'tomb_guardian')!;
  assert.ok(guardian && guardian.room === 'guardian_vault');
  r.bus.emit('enemy:killed', { def: guardian.def, group: 'b_guardian', x: 0, y: 0, z: 0, mounted: false, weaponClass: 'sabre' });
  assert.ok(L.completions('mq_barrow') > 0 && L.count('golden_key') === 1);
  assert.equal(L.questState('mq_khan'), 'active');
  while (dir.dialogue) dir.close();
  goTo(r, 'gold_door');
  assert.equal(dir.prompt?.text, 'Open the gold door with the Golden Key');
  dir.interact();
  assert.ok(L.hasFlag('khan:wake'));
  assert.deepEqual(r.host.doors, ['barrow_door', 'gold_door']);
  assert.equal(L.progress('mq_khan')?.step, 1);
  while (dir.dialogue) dir.close();
  frame(1);
  assert.equal(dir.prompt?.id === 'gold_door', false, 'an open door is no longer offered');

  // the Sleeper: wake him, wound him to 60 %: he bursts out of the mound
  at(r, 168, 80, 'gold_chamber');
  frame(15);
  const khan = enc.actors.find((a) => a.def.id === 'altyn_khan')!;
  assert.ok(khan, 'the khan is in his chamber');
  assert.equal(khan.room, 'gold_chamber');
  r.p.z = 84;
  frame(150); // he notices, rises (3 s)
  assert.ok(khan.mem.awake === 1, `the khan is awake (pose ${khan.pose})`);
  enc.damage(khan, khan.hp - khan.maxHp * 0.55, 'sabre', r.p.x, r.p.z, 0.5);
  frame(3);
  assert.ok(L.hasFlag('khan:phase2'), 'the brain sets khan:phase2');
  assert.equal(L.progress('mq_khan')?.step, 2, 'the Sleeper roused');
  assert.ok(dir.roomAnchor('gold_chamber'));
  frame(Math.ceil(1.2 / DT));
  const up = r.host.travels.at(-1)!;
  assert.equal(up.room, null, 'carried up to the surface');
  assert.ok(Math.hypot(up.x - 168, up.z - 88) < 40, 'onto the Golden Mound');
  assert.equal(up.x, BURST_PLAYER.x);
  assert.equal(khan.room, '', 'the khan is out on the steppe');
  assert.equal(khan.x, BURST_KHAN.x);
  assert.ok(Math.abs(khan.y - zone.heightAt(khan.x, khan.z)) < 0.01);
  assert.equal(r.host.bursts.length, 1);
  // on the surface the gold chamber stays anchored while he rides; the rest sleep
  at(r, up.x, up.z, null);
  frame(10);
  assert.ok(dir.roomAnchor('gold_chamber') && !dir.roomAnchor('hall_forty'));
  assert.ok(enc.actors.includes(khan) && khan.alive, 'he is still in the world');
  assert.ok(!enc.actors.some((a) => a.group === 'b_hall'), 'the barrow emptied behind you');
  enc.dispose();
});

test('a sealed door says why; mounted riders get no door prompt', () => {
  const r = rig();
  goTo(r, 'barrow_door');
  assert.equal(pr(r)?.text, 'Barrow of the Forty: sealed');
  r.dir.interact();
  assert.ok(r.events.includes('toast'));
  assert.equal(r.host.travels.length, 0);
  r.p.mounted = true;
  goTo(r, 'barrow_door');
  assert.ok(pr(r)?.id !== 'barrow_door');
});

test('queued scripted dialogue and its then()', () => {
  const r = rig();
  let ran = 0;
  r.bus.emit('dialogue', { lines: [{ who: 'player', text: 'one' }, { who: 'elder', text: 'two' }], then: () => ran++ });
  r.bus.emit('dialogue', { lines: [{ who: 'player', text: 'three' }] });
  assert.equal(r.dir.dialogue?.line, 'one');
  assert.equal(r.dir.dialogue?.speaker, 'You');
  r.dir.advance();
  assert.equal(r.dir.dialogue?.speaker, 'Grandfather Sarybai');
  r.dir.advance();
  assert.equal(ran, 1);
  assert.equal(r.dir.dialogue?.line, 'three');
  r.dir.advance();
  assert.equal(r.dir.dialogue, null);
  // death closes panels
  goTo(r, 'bounty_board');
  r.dir.interact();
  r.p.alive = false;
  r.dir.update(DT, r.p);
  assert.ok(!r.dir.board && r.dir.prompt === null);
});

console.log(`\n${passed} passed`);
