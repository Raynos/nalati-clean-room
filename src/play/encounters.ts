// The enemy simulation: spawning from the spawn table, brains, movement and
// body collision, enemy strikes and shots on the player, player blows and
// arrows on enemies, telegraphs and projectiles. No three.js: the view reads
// `actors`, `telegraphs` and `projectiles` every frame and reacts to the
// EncounterHost callbacks (see encounter-types.ts).
//
// Frame order (host):
//   1. refresh `enc.player` (position, velocity, yaw, radius/height, alive,
//      mounted, concealed, room, untouchable, blocking)
//   2. enc.update(dt, time, phase)       brains, movement, telegraphs, projectiles
//   3. player input: enc.melee(...) / enc.fire(...) / enc.damage(...)
//   4. draw: actors, telegraphs, projectiles
// melee/fire/damage may also be called before update; they act at once.
//
// Reuse rules (no per-frame allocation):
//   - `actors`, `telegraphs`, `projectiles` are stable arrays; their elements
//     are removed by swap-remove, so do not cache indices.
//   - Projectile and LiveTelegraph objects are pooled: once one leaves its
//     array the same object may come back as a new one (with a new `id`).
//   - ActorHit objects come from a ring of 64 and the array melee() returns is
//     reused: copy what you keep past the next melee/fire/damage/update call.
//   - body(a) returns an object owned by the simulation (updated per call).
//   - StrikeSpec handed to onStrike is the brain's scratch object: read it
//     inside the callback only.
//
// Loot: Logic itself grants XP, kill counts, quest progress AND rolls and
// grants the loot when it hears 'enemy:killed'. The LootRoll passed to
// onDeath is what Logic actually granted for that kill (captured from its
// item:gain / tenge:change events, minus any quest reward the kill
// completed). The host must NOT grant it again: show it, drop props, toast.

import { angleDelta, hashStr, makeRng, wrapAngle } from '../core/math.ts';
import type { ActorCollider, Physics } from '../core/physics.ts';
import { createBrain, newActor, resetAi } from '../game/ai/brains.ts';
import { KHAN_PHASE, khanAbroad } from '../game/ai/bosses.ts';
import { MODE } from '../game/ai/common.ts';
import type { Actor, AiWorld, Brain, HitEvent, ShotSpec, StrikeSpec, TelegraphSpec } from '../game/ai/types.ts';
import type { Archetype, Bus, EnemyDef, HitInfo, SpawnGroup, TimePhase } from '../game/contract.ts';
import type { Logic, LootRoll } from '../game/logic.ts';
import { kindOf } from '../game/ai/kinds.ts';
import { HORSE_BODY, capsuleGap } from '../game/bodies.ts';
import { BOSS_BONUS, stanceForce } from '../game/data/stances.ts';
import { getPoi } from '../world/layout.ts';
import { BURST_KHAN } from './dungeon-plan.ts';
import { WALKER, walkerBlow } from './table.ts';
import type {
  ActorHit, BodySize, EncounterHost, LiveTelegraph, MeleeSweep, PlayerHit, PlayerShot, PlayerState, Projectile,
} from './encounter-types.ts';

// Mirrors GROUP in core/physics.ts (not imported: that module pulls in three).
const MASK_PROPS = 2 | 16 | 64; // STATIC | DUNGEON | TRUNK
const MASK_SIGHT = 1 | 2 | 16 | 64; // + TERRAIN

const TAU = Math.PI * 2;
const SCAN_EVERY = 0.25;
const SPAWN_RANGE = 120;
const DESPAWN_RANGE = 170;
/** Inactive groups / orphaned summons vanish beyond this (or when hidden). */
const QUIET_RANGE = 60;
const RESPAWN_CLEAR = 25;
/**
 * The save's blob for the Khan out of his mound: `{ hp }`, kept while he rides the steppe, so a save made in the
 * chase wakes to the chase with him as wounded as he was. No mount or fight is saved (docs/SAVES.md); the flags say he
 * broke out, and a save without this blob (made before it was kept) resumes him at the chase's start for his phase.
 */
export const KHAN_BLOB = 'khan';
/**
 * The save's blob for the barrow's dead (Gate 4, last-fifteen): `["b_hall:0", ...]`, each a room group's slot killed
 * and not yet come back, kept as they fall and rise, so the rooms cleared before a save stay cleared on load.
 */
export const BARROW_DEAD_BLOB = 'barrowDead';
const FAR_TICK_RANGE = 90;
const FAR_TICK = 0.1;
const CORPSE_T = 5;
const BOSS_CORPSE_T = 12;
const SUMMON_BUDGET = 8;
const STUCK_T = 6;
const MAX_FLIGHT = 6;
const KB_T = 0.25;
const BLOCK_HALF = (70 * Math.PI) / 180;
const MAX_STEP = 0.1;

/** Archetype body table: on foot [radius, height], mounted [radius, height]. */
const BODY: Record<Archetype, readonly [number, number, number, number]> = {
  wolf: [0.45, 0.95, 0.45, 0.95],
  leopard: [0.5, 0.9, 0.5, 0.9],
  boar: [0.55, 1.0, 0.55, 1.0],
  stone: [0.6, 2.3, 0.6, 2.3],
  wight: [0.4, 1.8, 0.4, 1.8],
  wightArcher: [0.4, 1.8, 0.4, 1.8],
  raider: [0.4, 1.8, 0.8, 2.5],
  ghostRider: [0.4, 1.8, 0.8, 2.5],
  giant: [2.2, 9, 2.2, 9],
  guardian: [0.9, 3.2, 0.9, 3.2],
  khan: [0.55, 2.1, 0.9, 2.8],
};
const isBeast = (t: Archetype): boolean => t === 'wolf' || t === 'leopard' || t === 'boar';

// (a mounted man keeps apart as his horse's capsule along his heading, and the rider's own horse is one: clip QA B)
const _gap = [0, 0];
const _gapOut = { dx: 0, dz: 0, r: 0 };

/** Collision radius of projectiles against bodies. */
const SHOT_R: Record<Projectile['kind'], number> = {
  arrow: 0.08, javelin: 0.1, bolt: 0.3, spirit: 0.35, boulder: 0.7, player_arrow: 0.05, player_javelin: 0.08,
};
/** Knock-back speed an enemy projectile gives the player. */
const SHOT_KNOCK: Record<ShotSpec['kind'], number> = { arrow: 1.5, javelin: 3, bolt: 4, spirit: 2, boulder: 6 };
/** Ground-level blows: tested against the ground at the blow, not the actor's body. */
const isGroundBlow = (k: StrikeSpec['kind']): boolean => k === 'slam' || k === 'shockwave' || k === 'trample';
/** May be unblockable when power >= 2. */
const isHeavyKind = (k: StrikeSpec['kind']): boolean => k === 'slam' || k === 'shockwave' || k === 'trample' || k === 'charge';

// ------------------------------------------------------------ internal records

interface GroupState {
  g: SpawnGroup;
  /** Surface centre (rooms: refreshed from roomAnchor each scan). */
  cx: number;
  cz: number;
  anchorR: number;
  /** Room groups: the room is built. */
  anchored: boolean;
  activeNow: boolean;
  wasActive: boolean;
  inactiveSince: number;
  boss: boolean;
  slots: Slot[];
}

interface Slot {
  st: GroupState;
  index: number;
  actor: Actor | null;
  /** Time of death, -1 = never died (or reset). */
  deadAt: number;
  /** Killed with respawn 0: stays empty until the group goes inactive. */
  cleared: boolean;
  /** Health the next actor in this slot starts with (-1 = full): the Khan keeps half his wounds through a fall. */
  carryHp: number;
  /** The Khan had already broken out of his mound (phase 2 or 3) when the zone was cleared: he comes back outside, mounted. */
  carryAbroad: boolean;
}

interface Rec {
  a: Actor;
  brain: Brain;
  col: ActorCollider | null;
  colMounted: boolean;
  colOn: boolean;
  slot: Slot | null;
  summoned: boolean;
  summoner: Actor | null;
  removeAt: number;
  acc: number;
  kbx: number;
  kbz: number;
  kbT: number;
  body: BodySize;
}

class Tel implements LiveTelegraph {
  id = 0;
  actor!: Actor;
  shape: LiveTelegraph['shape'] = 'circle';
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  size = 0;
  width = 0;
  t = 0;
  dur = 0;
  // internal
  follow = false;
  /** Created this frame (its first pass neither ages nor moves it). */
  fresh = true;
  /** Follow: yaw offset to the actor's faceYaw not measured yet. */
  pending = true;
  yawOff = 0;
  fwd = 0;
  side = 0;
}

class Proj implements Projectile {
  id = 0;
  kind: Projectile['kind'] = 'arrow';
  owner: Actor | null = null;
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  px = 0;
  py = 0;
  pz = 0;
  gravity = 0;
  age = 0;
  flying = true;
  stuckT = 0;
  stuckIn: Actor | null = null;
  // internal
  def: EnemyDef | null = null;
  power = 1;
  room = '';
  blast = 0;
  hitR = 0.08;
  pierce = 0;
  force = 0;
  readonly hit: HitInfo = { weaponClass: 'bow', power: 1, mounted: false, gallop: 0 };
  readonly hitIds: number[] = [];
  /** Stuck in an actor: offset from its feet and its yaw at impact. */
  ox = 0;
  oy = 0;
  oz = 0;
  yaw0 = 0;
}

const newHit = (): ActorHit => ({
  actor: null as unknown as Actor, amount: 0, crit: false, killed: false, headshot: false, immune: false, blocked: false,
  x: 0, y: 0, z: 0, weaponClass: 'sabre',
});

// ------------------------------------------------------------ geometry

/**
 * First t in [0, 1] at which the segment p + t*d enters the upright cylinder
 * (axis at cx, cz; radius R; from y0 to y1). 0 if it starts inside, -1 if it
 * never enters.
 */
function segCylinder(
  px: number, py: number, pz: number, dx: number, dy: number, dz: number, cx: number, cz: number, y0: number, y1: number, R: number,
): number {
  const ox = px - cx;
  const oz = pz - cz;
  const c = ox * ox + oz * oz - R * R;
  if (c <= 0 && py >= y0 && py <= y1) return 0;
  let best = -1;
  const a = dx * dx + dz * dz;
  if (a > 1e-12) {
    const b = 2 * (ox * dx + oz * dz);
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t >= 0 && t <= 1) {
        const y = py + dy * t;
        if (y >= y0 && y <= y1) best = t;
      }
    }
  }
  if (dy !== 0) {
    // top and bottom caps
    let t = (y1 - py) / dy;
    if (t >= 0 && t <= 1 && (best < 0 || t < best)) {
      const x = ox + dx * t;
      const z = oz + dz * t;
      if (x * x + z * z <= R * R) best = t;
    }
    t = (y0 - py) / dy;
    if (t >= 0 && t <= 1 && (best < 0 || t < best)) {
      const x = ox + dx * t;
      const z = oz + dz * t;
      if (x * x + z * z <= R * R) best = t;
    }
  }
  return best;
}

// ------------------------------------------------------------ the simulation

export interface EncounterOpts {
  seed?: number;
  /** Hard cap on living spawned actors (summons have their own budget of 8). Default 28. */
  maxActors?: number;
}

export class Encounters {
  /** Refreshed by the host each frame before update(). */
  readonly player: PlayerState = {
    x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, speed: 0, alive: true, mounted: false, concealed: false, room: '',
    radius: 0.4, height: 1.8, untouchable: false, blocking: false,
  };
  /** Every actor in the world right now (alive, or dead and not yet removed). Stable array instance. */
  readonly actors: Actor[] = [];
  /** Live ground warnings. Stable array instance; elements are pooled. */
  readonly telegraphs: LiveTelegraph[];
  /** Flying and stuck projectiles of both sides. Stable array instance; elements are pooled. */
  readonly projectiles: Projectile[];

  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly physics: Physics | null;
  private readonly host: EncounterHost;
  private readonly seed: number;
  private readonly maxActors: number;
  private readonly rng: () => number;
  private readonly world: AiWorld;

  private readonly recs: Rec[] = [];
  private readonly byId = new Map<number, Rec>();
  private readonly brains = new Map<string, Brain>();
  private readonly groups: GroupState[] = [];
  private readonly groupById = new Map<string, GroupState>();
  private readonly tels: Tel[] = [];
  private readonly telPool: Tel[] = [];
  private readonly projs: Proj[] = [];
  private readonly projPool: Proj[] = [];
  private readonly hitRing: ActorHit[] = [];
  private hitN = 0;
  private readonly meleeHits: ActorHit[] = [];
  private readonly meleeCand: Rec[] = [];
  private readonly meleeDist: number[] = [];
  private readonly ph: PlayerHit = {
    amount: 0, from: null, def: null, fromX: 0, fromZ: 0, knock: 0, unhorse: false, kind: 'bite', blocked: false,
  };
  private readonly ev: HitEvent = { damage: 0, fromX: 0, fromZ: 0, force: 0, ambush: false };
  /** the push, m, of the melee blow being dealt (MeleeSweep.push) */
  private pushNext = 0;
  private readonly hi: HitInfo = { weaponClass: 'sabre', power: 1, mounted: false, gallop: 0 };
  private readonly scratchBody: BodySize = { radius: 0, height: 0, aimY: 0, headY: 0 };
  private readonly deadHit: ActorHit = newHit();

  private time = 0;
  private phase: TimePhase = 'day';
  private nextScan = 0;
  /** The Khan's health last written to the save's blob (-1: not yet). */
  private khanKept = -1;
  private nextId = 1;
  private nextTel = 1;
  private nextProj = 1;
  /** Actor whose brain is running (rooms for heightAt/blocked, summoner for summon). */
  private cur: Actor | null = null;
  private curRoom = '';
  private combat = false;
  private bossActor: Actor | null = null;

  // loot capture while 'enemy:killed' is being handled by Logic
  private capturing = false;
  private capTenge = 0;
  private capItems: Array<{ item: string; count: number }> = [];
  private readonly offs: Array<() => void> = [];

  constructor(logic: Logic, bus: Bus, physics: Physics | null, host: EncounterHost, opts: EncounterOpts = {}) {
    this.logic = logic;
    this.bus = bus;
    this.physics = physics;
    this.host = host;
    this.seed = opts.seed ?? 1;
    this.maxActors = opts.maxActors ?? 28;
    this.rng = makeRng(this.seed);
    this.telegraphs = this.tels;
    this.projectiles = this.projs;
    for (let i = 0; i < 64; i++) this.hitRing.push(newHit());
    resetAi();

    const w: AiWorld = {
      time: 0,
      phase: 'day',
      storm: 0,
      player: this.player,
      heightAt: (x, z) => this.host.heightAt(x, z, this.curRoom),
      blocked: (x, z) => this.host.blocked(x, z, this.curRoom),
      strike: (a, s) => this.strike(a, s),
      shoot: (a, s) => this.shoot(a, s),
      telegraph: (a, t) => this.telegraph(a, t),
      cue: (a, name, x, z) => this.host.onCue?.(a, name, x ?? a.x, z ?? a.z),
      summon: (id, x, z) => this.summon(id, x, z),
      flag: (name) => this.logic.setFlag(name),
      near: (a, radius, out) => this.near(a, radius, out),
      rand: () => this.rng(),
    };
    this.world = w;

    for (const g of logic.data.spawns) {
      let cx = g.x ?? 0;
      let cz = g.z ?? 0;
      if (!g.room && g.poi) {
        try {
          const p = getPoi(g.poi);
          cx = p.x;
          cz = p.z;
        } catch {
          continue; // unknown poi: the group cannot be placed
        }
      }
      const def = logic.data.enemies[g.enemy];
      if (!def) continue;
      const st: GroupState = {
        g, cx, cz, anchorR: 0, anchored: !g.room, activeNow: false, wasActive: false, inactiveSince: 0,
        boss: def.tier === 'boss', slots: [],
      };
      for (let i = 0; i < g.count; i++) st.slots.push({ st, index: i, actor: null, deadAt: -1, cleared: false, carryHp: -1, carryAbroad: false });
      this.groups.push(st);
      this.groupById.set(g.id, st);
    }
    // the barrow's dead the save kept (BARROW_DEAD_BLOB) stay down a full respawn from the load; a save without it
    // (older) fills every room again, as before
    const dead = logic.getBlob<unknown>(BARROW_DEAD_BLOB);
    if (Array.isArray(dead)) {
      for (const id of dead) {
        if (typeof id !== 'string') continue;
        const [gid, n] = id.split(':');
        const st = this.groupById.get(gid);
        const s = st?.g.room ? st.slots[Number(n)] : undefined;
        if (!s) continue;
        s.deadAt = 1e-3;
        if (st!.g.respawn <= 0) s.cleared = true;
      }
    }

    this.offs.push(bus.on('item:gain', (e) => {
      if (!this.capturing) return;
      const it = this.capItems.find((v) => v.item === e.item.id);
      if (it) it.count += e.count;
      else this.capItems.push({ item: e.item.id, count: e.count });
    }));
    this.offs.push(bus.on('tenge:change', (e) => {
      if (this.capturing && e.amount > 0) this.capTenge += e.amount;
    }));
    this.offs.push(bus.on('quest:done', (e) => {
      // a kill that finishes a quest also pays its reward: that is not loot
      if (!this.capturing) return;
      const r = e.quest.reward;
      this.capTenge = Math.max(0, this.capTenge - (r.tenge ?? 0));
      for (const ri of r.items ?? []) {
        const it = this.capItems.find((v) => v.item === ri.item);
        if (it) it.count -= ri.count ?? 1;
      }
      this.capItems = this.capItems.filter((v) => v.count > 0);
    }));
  }

  // ---------------------------------------------------------------- public state

  /** Any living actor has `aggro`. */
  get inCombat(): boolean {
    return this.combat;
  }

  /** Strongest aggro'd actor that is a boss/elite, for the boss bar, or null. */
  get boss(): Actor | null {
    return this.bossActor;
  }

  /** Solid size of an actor (object owned by the simulation, refreshed per call). */
  body(a: Actor): BodySize {
    const rec = this.byId.get(a.id);
    const out = rec && rec.a === a ? rec.body : this.scratchBody;
    this.computeBody(a, out);
    return out;
  }

  // ---------------------------------------------------------------- the frame

  update(dt: number, time: number, phase: TimePhase): void {
    if (!(dt > 0)) return;
    if (dt > MAX_STEP) dt = MAX_STEP;
    this.time = time;
    this.phase = phase;
    const w = this.world;
    w.time = time;
    w.phase = phase;
    this.player.level = this.logic.level;
    w.storm = this.host.storm();
    if (time < this.nextScan - SCAN_EVERY * 4) this.nextScan = time; // clock went back
    if (time >= this.nextScan) {
      this.nextScan = time + SCAN_EVERY;
      this.scan();
    }
    this.stepActors(dt);
    this.separate();
    this.separate();
    this.syncBodies();
    this.stepTelegraphs(dt);
    this.stepProjectiles(dt);
    this.cleanup();
    this.refreshCombat();
  }

  // ---------------------------------------------------------------- spawning

  /** Debug / scripts: put an enemy in the world now (null: unknown id or at the cap). */
  spawn(enemyId: string, x: number, z: number, opts: { group?: string; room?: string } = {}): Actor | null {
    const def = this.logic.data.enemies[enemyId];
    if (!def || this.livingSpawned() >= this.maxActors) return null;
    return this.addActor(def, x, z, opts.group ?? '', opts.room ?? '', 6, null, null, false);
  }

  /** Drop every warning and shot in the air (the fight just moved somewhere else). Actors stay. */
  hush(): void {
    while (this.projs.length) this.dropProj(this.projs.length - 1);
    while (this.tels.length) this.dropTel(this.tels.length - 1);
  }

  /**
   * Remove everything (player death respawn far away, zone reset). The living
   * come back fresh and whole when the player returns, but what the player
   * killed stays dead until its group's own respawn time: dying in the barrow
   * must not raise every wight between the door and the Sleeper again.
   */
  clear(): void {
    for (const rec of this.recs) {
      if (!rec.slot || !rec.a.alive) continue;
      rec.slot.deadAt = -1;
      // the Khan in his chamber: the gold closes over only a quarter of what was cut from him, as when the
      // challenger leaves (bosses.ts); a fall clears the zone and used to bring him back whole every time
      const a = rec.a;
      this.keepWounds(rec);
      // once he has broken out he stays out, with every wound he carries: a fall in the chase must not put him
      // back to sleep under a mound the story says is broken (the rider came back to an empty field)
      if (a.def.archetype === 'khan' && (a.phase ?? 1) >= 2) {
        rec.slot.carryHp = a.hp;
        rec.slot.carryAbroad = true;
      }
    }
    while (this.recs.length) this.removeRec(this.recs.length - 1);
    while (this.projs.length) this.dropProj(this.projs.length - 1);
    while (this.tels.length) this.dropTel(this.tels.length - 1);
    for (const st of this.groups) {
      st.activeNow = false;
      st.wasActive = false;
      for (const s of st.slots) s.actor = null;
    }
    this.combat = false;
    this.bossActor = null;
    this.nextScan = 0;
    this.khanKept = -1;
    resetAi();
  }

  /** Stop listening to the bus and remove everything. */
  dispose(): void {
    this.clear();
    for (const off of this.offs) off();
    this.offs.length = 0;
  }

  private livingSpawned(): number {
    let n = 0;
    for (const r of this.recs) if (r.a.alive && !r.summoned) n++;
    return n;
  }

  private brainFor(def: EnemyDef): Brain {
    let b = this.brains.get(def.id);
    if (!b) {
      b = createBrain(def);
      this.brains.set(def.id, b);
    }
    return b;
  }

  private addActor(
    def: EnemyDef, x: number, z: number, group: string, room: string, homeR: number, slot: Slot | null, summoner: Actor | null,
    summoned: boolean, homeX = x, homeZ = z,
  ): Actor {
    const y = this.host.heightAt(x, z, room);
    const a = newActor(this.nextId++, def, x, z, { group, room, homeR, y, yaw: this.rng() * TAU });
    a.homeX = homeX;
    a.homeZ = homeZ;
    const rec: Rec = {
      a, brain: this.brainFor(def), col: null, colMounted: a.mounted, colOn: true, slot, summoned, summoner, removeAt: Infinity, acc: 0, kbx: 0, kbz: 0, kbT: 0, body: { radius: 0, height: 0, aimY: 0, headY: 0 },
    };
    this.recs.push(rec);
    this.actors.push(a);
    this.byId.set(a.id, rec);
    if (slot) slot.actor = a;
    if (!summoned) {
      // summons initialise on their first update, after summonAdd's setup
      const prevCur = this.cur;
      const prevRoom = this.curRoom;
      this.cur = a;
      this.curRoom = room;
      rec.brain.init(a, this.world);
      this.cur = prevCur;
      this.curRoom = prevRoom;
    }
    const carried = !!slot && slot.carryHp > 0;
    if (slot && slot.carryHp > 0) {
      a.hp = Math.min(a.maxHp, slot.carryHp);
      a.mem.mended = 1;
      slot.carryHp = -1;
      // his gilded guard rose once already (at four fifths): it does not rise again for every attempt after
      if (def.archetype === 'khan' && a.hp <= 0.8 * a.maxHp) a.mem.sumW = 1;
      // nor do the Guardian's wights (called at half), and the Storm Walker does not kneel twice for the same wound
      if (def.archetype === 'guardian' && a.hp <= 0.65 * a.maxHp) a.mem.summoned = 1;
      if (def.archetype === 'giant') a.phase = a.hp <= 0.33 * a.maxHp ? 3 : a.hp <= 0.66 * a.maxHp ? 2 : 1;
    }
    // out of his mound, by a fall in the chase or by the save (the flags say he broke out and still rides): he comes
    // back outside and mounted, never asleep and whole in a chamber the story has broken
    if (slot && def.archetype === 'khan' && (slot.carryAbroad || this.khanOut())) {
      this.khanResume(a, carried);
      slot.carryAbroad = false;
      a.room = '';
      a.x = BURST_KHAN.x;
      a.z = BURST_KHAN.z;
      a.y = this.host.heightAt(a.x, a.z, '');
      a.yaw = BURST_KHAN.yaw;
      a.faceYaw = a.yaw;
      khanAbroad(a, this.world.time);
    }
    this.computeBody(a, rec.body);
    if (this.physics) {
      // (the Storm Walker stops a horse only at a post between his legs: a rider passes in under him, order 7.7)
      rec.col = this.physics.addActor(def.archetype === 'giant' ? WALKER.legs : rec.body.radius, rec.body.height, a);
      rec.col.setPosition(a.x, a.y, a.z);
      rec.colOn = !a.hidden;
      if (a.hidden) rec.col.setEnabled(false);
    }
    this.host.onSpawn?.(a);
    return a;
  }

  /** The Khan has broken out of his mound (khan:phase2) and has not fallen: the save's flags, as the director reads them. */
  private khanOut(): boolean {
    return this.logic.hasFlag('khan:phase2') && !this.logic.hasFlag('khan:fallen');
  }

  /**
   * The Khan's health as he comes back out on the steppe: as he stood when the rider fell (`carried`), else as the
   * save kept it (KHAN_BLOB), else (a save made before the blob was kept) the chase's start for the phase the flags
   * say. Never above the line he broke out at, nor, once the last ride began, above its line: the phase follows.
   */
  private khanResume(a: Actor, carried: boolean): void {
    const L = this.logic;
    const cap = (L.hasFlag('khan:phase3') ? KHAN_PHASE.ride : KHAN_PHASE.burst) * a.maxHp;
    let hp = cap;
    if (carried) hp = a.hp;
    else {
      const kept = L.getBlob<{ hp?: unknown }>(KHAN_BLOB);
      const v = kept && typeof kept === 'object' ? kept.hp : undefined;
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) hp = v;
    }
    a.hp = Math.max(1, Math.min(cap, hp));
    // nothing mends out on the steppe, and his gilded guard rose under the mound
    a.mem.mended = 1;
    a.mem.sumW = 1;
    this.khanKept = -1;
  }

  /** Keep the Khan's health in the save while he rides the steppe (KHAN_BLOB); written only when it changes. */
  private keepKhan(): void {
    for (const rec of this.recs) {
      const a = rec.a;
      if (!a.alive || a.def.archetype !== 'khan' || a.room !== '' || a.phase < 2) continue;
      const hp = Math.ceil(a.hp);
      if (hp !== this.khanKept) {
        this.khanKept = hp;
        this.logic.setBlob(KHAN_BLOB, { hp });
      }
      return;
    }
  }

  /** Keep the barrow's dead in the save (BARROW_DEAD_BLOB): written when one falls or rises. */
  private keepBarrowDead(): void {
    const ids: string[] = [];
    for (const st of this.groups) {
      if (!st.g.room) continue;
      for (const s of st.slots) {
        if (s.actor?.alive) continue;
        if (s.cleared || (s.deadAt >= 0 && (st.g.respawn <= 0 || this.time - s.deadAt < st.g.respawn))) ids.push(`${st.g.id}:${s.index}`);
      }
    }
    this.logic.setBlob(BARROW_DEAD_BLOB, ids);
  }

  /** The 4 Hz pass: group activity, despawns, spawns and respawns. */
  private scan(): void {
    this.keepKhan();
    const p = this.player;
    const time = this.time;
    for (const st of this.groups) st.activeNow = false;
    for (const g of this.logic.activeSpawns(this.phase)) {
      const st = this.groupById.get(g.id);
      if (st) st.activeNow = true;
    }
    for (const st of this.groups) {
      if (st.g.room) {
        const an = this.host.roomAnchor(st.g.room);
        st.anchored = an !== null;
        if (an) {
          st.cx = an.x;
          st.cz = an.z;
          st.anchorR = an.r;
        }
      }
      if (st.wasActive && !st.activeNow) {
        st.inactiveSince = time;
        // the next time it comes back it is a fresh group
        for (const s of st.slots) {
          s.cleared = false;
          s.deadAt = -1;
        }
      }
      st.wasActive = st.activeNow;
    }

    // despawns
    for (let i = this.recs.length - 1; i >= 0; i--) {
      const rec = this.recs[i];
      const a = rec.a;
      if (!a.alive) continue;
      if (a.mem.despawn === 1) {
        this.despawn(i);
        continue;
      }
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      const st = rec.slot ? rec.slot.st : null;
      if (st && !st.anchored) {
        this.despawn(i); // its room was torn down
        continue;
      }
      if (st && !st.activeNow) {
        if (!a.aggro && (a.hidden || d > QUIET_RANGE || (time - st.inactiveSince > 60 && a.pose !== 'sleep'))) this.despawn(i);
        continue;
      }
      if (rec.summoned && rec.summoner) {
        const sr = this.byId.get(rec.summoner.id);
        const orphan = !sr || !rec.summoner.alive;
        if (orphan && !a.aggro && (a.hidden || d > QUIET_RANGE)) {
          this.despawn(i);
          continue;
        }
      }
      if (a.def.tier !== 'boss' && !a.aggro && d > DESPAWN_RANGE) this.despawn(i);
    }

    // spawns and respawns
    let living = this.livingSpawned();
    for (const st of this.groups) {
      if (!st.activeNow || !st.anchored) continue;
      const g = st.g;
      if (!st.boss && (st.cx - p.x) ** 2 + (st.cz - p.z) ** 2 > SPAWN_RANGE * SPAWN_RANGE) continue;
      for (const s of st.slots) {
        if (s.actor || s.cleared) continue;
        // a crowded night must never keep a boss from his own fight
        if (living >= this.maxActors && !st.boss) break;
        const fresh = s.deadAt < 0;
        if (!fresh && (g.respawn <= 0 || time - s.deadAt < g.respawn)) continue;
        this.place(s);
        if (!fresh && g.room) this.keepBarrowDead();
        let homeX = PL.x;
        let homeZ = PL.z;
        if (!fresh && Math.hypot(PL.x - p.x, PL.z - p.z) < RESPAWN_CLEAR) {
          // a quest's kill-count group must come back while the player waits
          // at its marker: send the replacement in from out of reach instead
          if (!g.whenStep || g.room || !this.placeAway(s, p.x, p.z)) continue;
          homeX = st.cx;
          homeZ = st.cz;
        }
        const def = this.logic.data.enemies[g.enemy];
        const room = g.room ?? '';
        if (room) {
          this.addActor(def, PL.x, PL.z, g.id, room, Math.max(2, st.anchorR - 0.8), s, null, false, st.cx, st.cz);
        } else {
          this.addActor(def, PL.x, PL.z, g.id, room, Math.max(4, g.radius), s, null, false, homeX, homeZ);
        }
        living++;
      }
    }
  }

  /** Deterministic spot for a slot inside its group's area, into PL. */
  private place(s: Slot): void {
    const st = s.st;
    const room = st.g.room ?? '';
    const R = room ? Math.max(0, Math.min(st.g.radius, st.anchorR - 1)) : st.g.radius;
    const rnd = makeRng((hashStr(st.g.id) ^ Math.imul(s.index + 1, 0x9e3779b1) ^ this.seed) >>> 0);
    PL.x = st.cx;
    PL.z = st.cz;
    if (st.g.count === 1 && R < 4) return; // bosses and lone elites stand on their mark
    // a member stands where it can walk to the group's mark: not over a wall from it, on a ledge nobody reaches
    // (leopards paced a crag four minutes, a cliff between them and the rider)
    const open = !this.host.blocked(st.cx, st.cz, room);
    for (let k = 0; k < 24; k++) {
      const ang = rnd() * TAU;
      const rad = Math.sqrt(rnd()) * R;
      const x = st.cx + Math.sin(ang) * rad;
      const z = st.cz + Math.cos(ang) * rad;
      if (this.host.blocked(x, z, room)) continue;
      let walk = true;
      if (open && k < 18) {
        const n = Math.ceil(rad / 1.5);
        for (let i = 1; i < n && walk; i++) walk = !this.host.blocked(st.cx + ((x - st.cx) * i) / n, st.cz + ((z - st.cz) * i) / n, room);
      }
      if (!walk) continue;
      PL.x = x;
      PL.z = z;
      return;
    }
  }

  /**
   * A respawn spot for a surface slot at least RESPAWN_CLEAR from the player,
   * on a ring just outside reach round the group's centre, into PL. False if
   * every candidate is blocked.
   */
  private placeAway(s: Slot, px: number, pz: number): boolean {
    const st = s.st;
    const rnd = makeRng((hashStr(st.g.id) ^ Math.imul(s.index + 7, 0x85ebca6b) ^ Math.imul(Math.floor(this.time), 0x27d4eb2f) ^ this.seed) >>> 0);
    const R = RESPAWN_CLEAR + 4;
    for (let k = 0; k < 24; k++) {
      const ang = rnd() * TAU;
      const x = px + Math.sin(ang) * R;
      const z = pz + Math.cos(ang) * R;
      // stay on the group's side of the steppe: within its radius plus the ring
      if (Math.hypot(x - st.cx, z - st.cz) > st.g.radius + R) continue;
      if (this.host.blocked(x, z, '')) continue;
      PL.x = x;
      PL.z = z;
      return true;
    }
    return false;
  }

  private despawn(i: number): void {
    const rec = this.recs[i];
    if (rec.slot) rec.slot.deadAt = -1;
    this.keepWounds(rec);
    this.removeRec(i);
  }

  /**
   * The named (bosses, elites) come back with three quarters of what was cut from them, whether the rider fell or
   * they were lost at dawn: the Guardian stood whole again at every one of seven attempts, 37,000 damage for nothing.
   */
  private keepWounds(rec: Rec): void {
    const a = rec.a;
    if (!rec.slot || !a.alive || a.hp >= a.maxHp) return;
    // (once: one that has already mended since it was last struck is carried as it stands)
    if (a.def.tier === 'boss' || a.def.tier === 'elite') rec.slot.carryHp = a.mem.mended === 1 ? a.hp : a.hp + (a.maxHp - a.hp) * 0.25;
  }

  private summon(enemyId: string, x: number, z: number): Actor | null {
    const def = this.logic.data.enemies[enemyId];
    if (!def) return null;
    let n = 0;
    for (const r of this.recs) if (r.summoned && r.a.alive) n++;
    if (n >= SUMMON_BUDGET) return null;
    const by = this.cur;
    const room = by ? by.room : '';
    let sx = x;
    let sz = z;
    if (this.host.blocked(sx, sz, room)) {
      // nearest open spot on rings round the point, else at the summoner
      let found = false;
      for (let r = 1.5; r <= 6 && !found; r += 1.5) {
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * TAU;
          const tx = x + Math.sin(ang) * r;
          const tz = z + Math.cos(ang) * r;
          if (!this.host.blocked(tx, tz, room)) {
            sx = tx;
            sz = tz;
            found = true;
            break;
          }
        }
      }
      if (!found && by) {
        sx = by.x;
        sz = by.z;
      }
    }
    return this.addActor(def, sx, sz, (by ? by.group : '') + '+', room, 6, null, by, true);
  }

  // ---------------------------------------------------------------- brains and movement

  private stepActors(dt: number): void {
    const p = this.player;
    const host = this.host;
    const w = this.world;
    for (let i = 0; i < this.recs.length; i++) {
      const rec = this.recs[i];
      const a = rec.a;
      if (!a.alive) continue;
      rec.acc += dt;
      const far = !a.aggro && (a.x - p.x) ** 2 + (a.z - p.z) ** 2 > FAR_TICK_RANGE * FAR_TICK_RANGE;
      if (far && rec.acc < FAR_TICK) continue;
      const h = Math.min(rec.acc, MAX_STEP);
      rec.acc = 0;
      this.cur = a;
      this.curRoom = a.room;
      rec.brain.update(a, w, h);
      this.cur = null;
      this.curRoom = '';
      if (!a.alive) continue;

      let vx = a.vx;
      let vz = a.vz;
      if (rec.kbT > 0) {
        const k = rec.kbT / KB_T;
        vx += rec.kbx * k;
        vz += rec.kbz * k;
        rec.kbT -= h;
      }
      if (vx !== 0 || vz !== 0) {
        const nx = a.x + vx * h;
        const nz = a.z + vz * h;
        const room = a.room;
        // mem.sureT: a rider going straight at his line (the Khan's gold horse) takes any ground inside the zone
        const sure = room === '' && a.mem.sureT > w.time;
        if (sure ? Math.abs(nx) < 246 && Math.abs(nz) < 246 : !host.blocked(nx, nz, room) || host.blocked(a.x, a.z, room)) {
          a.x = nx;
          a.z = nz;
        } else if (!host.blocked(nx, a.z, room)) a.x = nx;
        else if (!host.blocked(a.x, nz, room)) a.z = nz;
      }
      const turn = angleDelta(a.yaw, a.faceYaw);
      const lim = a.turnRate * h;
      a.yaw = wrapAngle(a.yaw + (turn > lim ? lim : turn < -lim ? -lim : turn));
      // height now (separation tests vertical overlap); refreshed after the push
      a.y = host.heightAt(a.x, a.z, a.room) + a.lift;
    }
  }

  /**
   * How two bodies stand to each other as they keep apart: from a's nearest point to b's (dx, dz) and the sum of
   * their radii (r); a mounted man is his horse's capsule (HORSE_BODY), anything else its circle. Null when they
   * are too far apart to touch. The answer is one shared object, good until the next call.
   */
  static gap(a: Actor, ba: BodySize, b: Actor, bb: BodySize): { dx: number; dz: number; r: number } | null {
    const ha = Encounters.half(a), hb = Encounters.half(b);
    const r = (ha > 0 ? HORSE_BODY.r * Encounters.scaleOf(a) : ba.radius) + (hb > 0 ? HORSE_BODY.r * Encounters.scaleOf(b) : bb.radius);
    const reach = r + ha + hb;
    const ox = b.x - a.x, oz = b.z - a.z;
    if (ox > reach || ox < -reach || oz > reach || oz < -reach) return null;
    const g = capsuleGap(a.x, a.z, a.yaw, ha, b.x, b.z, b.yaw, hb, _gap);
    _gapOut.dx = g[0];
    _gapOut.dz = g[1];
    _gapOut.r = r;
    return _gapOut;
  }

  /** Half his horse's length along his heading when he is mounted (HORSE_BODY), else 0: a circle. */
  private static half(a: Actor): number {
    return a.mounted && !isBeast(a.def.archetype) ? HORSE_BODY.half * Encounters.scaleOf(a) : 0;
  }

  private static scaleOf(a: Actor): number {
    return a.def.scale > 0 ? a.def.scale : 1;
  }

  /** Inverse "mass" for the separation push: bosses barely move. */
  private static give(a: Actor, r: number): number {
    if (a.def.tier === 'boss') return 0.02;
    let k = 1 / (r * r);
    if (a.def.tier === 'elite') k *= 0.5;
    if (a.superArmor) k *= 0.5;
    return k;
  }

  /** Push overlapping bodies apart (actor vs actor, actor vs the player). */
  private separate(): void {
    const recs = this.recs;
    const n = recs.length;
    const host = this.host;
    for (let i = 0; i < n; i++) this.computeBody(recs[i].a, recs[i].body);
    for (let i = 0; i < n; i++) {
      const ra = recs[i];
      const a = ra.a;
      if (!a.alive || a.hidden) continue;
      const ba = ra.body;
      for (let j = i + 1; j < n; j++) {
        const rb = recs[j];
        const b = rb.a;
        if (!b.alive || b.hidden || b.room !== a.room) continue;
        const bb = rb.body;
        // a mounted man is his horse's capsule along his heading; anything else its circle
        const gap = Encounters.gap(a, ba, b, bb);
        if (!gap) continue;
        const rsum = gap.r, dx = gap.dx, dz = gap.dz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rsum * rsum) continue;
        if (a.y + ba.height < b.y || b.y + bb.height < a.y) continue; // one is above the other
        const d = Math.sqrt(d2);
        let nx: number;
        let nz: number;
        if (d > 1e-4) {
          nx = dx / d;
          nz = dz / d;
        } else {
          const ang = (a.id * 2.399 + b.id * 0.7) % TAU;
          nx = Math.sin(ang);
          nz = Math.cos(ang);
        }
        const over = rsum - d;
        const wa = Encounters.give(a, ba.radius);
        const wb = Encounters.give(b, bb.radius);
        const ka = (over * wa) / (wa + wb);
        const kb = over - ka;
        const ax = a.x - nx * ka;
        const az = a.z - nz * ka;
        const bx = b.x + nx * kb;
        const bz = b.z + nz * kb;
        const aOk = !host.blocked(ax, az, a.room);
        const bOk = !host.blocked(bx, bz, b.room);
        if (aOk && bOk) {
          a.x = ax;
          a.z = az;
          b.x = bx;
          b.z = bz;
        } else if (aOk) {
          a.x -= nx * over;
          a.z -= nz * over;
        } else if (bOk) {
          b.x += nx * over;
          b.z += nz * over;
        } else {
          // neither can go straight off (swarm 9bcf0e1, seed 3: two of the Host 0.44 m in each other for ten frames
          // at the mound's foot): the lighter slips along what holds him, as a body the rider stands in does, else the other
          const [m, k] = wb >= wa ? [b, 1] : [a, -1];
          const mx = m.x, mz = m.z;
          this.giveWay(m, nx * k, nz * k, over);
          if (m.x === mx && m.z === mz) {
            const o = m === a ? b : a;
            this.giveWay(o, -nx * k, -nz * k, over);
          }
        }
      }
    }
    this.clearPlayer();
  }

  /**
   * The rider has moved (his controller runs after the fight's step): the fight's bodies make way for him where he
   * is now, not a frame behind, when two horses close at a gallop (clip QA B). x, z, yaw: where he stands now.
   */
  makeWay(x: number, z: number, yaw: number): void {
    const p = this.player;
    p.x = x;
    p.z = z;
    p.yaw = yaw;
    // his horse standing means he is on foot: on the frame he gets down, the fight's copy still had him mounted
    // (synced before his controller ran), and his horse was left out of the pushes
    if (this.steed.on) p.mounted = false;
    this.clearPlayer();
  }

  /**
   * The player is moved by its own controller: actors make way. A body between the rider on foot and his horse
   * standing is pushed off the one into the other, so the pushes are made again, and one still caught slips out
   * along the horse's length (swarm 9bcf0e1: a raider stood 0.5 m in the rider a frame after he got down beside it,
   * and in his standing horse when the horse's push came last).
   */
  private clearPlayer(): void {
    for (let pass = 0; pass < 3; pass++) if (!this.clearOnce()) return;
    this.unwedge();
  }

  /** One round of the player's pushes (him, then his horse standing); how many bodies were moved. */
  private clearOnce(): number {
    const recs = this.recs;
    const n = recs.length;
    const p = this.player;
    let moved = 0;
    if (!p.alive) return 0;
    for (let i = 0; i < n; i++) {
      const a = recs[i].a;
      if (!a.alive || a.hidden || a.room !== p.room) continue;
      const ba = recs[i].body;
      // his horse and the rider's own are capsules along their headings (HORSE_BODY)
      const ha = Encounters.half(a), hp = p.mounted ? HORSE_BODY.half : 0;
      const rsum = (ha > 0 ? HORSE_BODY.r * Encounters.scaleOf(a) : ba.radius) + (hp > 0 ? HORSE_BODY.r : p.radius);
      const reach = rsum + ha + hp;
      const ox = a.x - p.x, oz = a.z - p.z;
      if (ox > reach || ox < -reach || oz > reach || oz < -reach) continue;
      const g = capsuleGap(p.x, p.z, p.yaw, hp, a.x, a.z, a.yaw, ha, _gap);
      const dx = g[0], dz = g[1];
      const d2 = dx * dx + dz * dz;
      if (d2 >= rsum * rsum) continue;
      if (a.y + ba.height < p.y || p.y + p.height < a.y) continue;
      const d = Math.sqrt(d2);
      const nx = d > 1e-4 ? dx / d : Math.sin(a.yaw + Math.PI);
      const nz = d > 1e-4 ? dz / d : Math.cos(a.yaw + Math.PI);
      this.giveWay(a, nx, nz, rsum - d);
      if (rsum - d > 1e-3) moved++;
    }
    // his horse standing where he left it, or coming to the whistle: the fight's bodies make way for it too
    const s = this.steed;
    if (!s.on || p.mounted || p.room) return moved;
    for (let i = 0; i < n; i++) {
      const a = recs[i].a;
      if (!a.alive || a.hidden || a.room) continue;
      const ba = recs[i].body;
      const ha = Encounters.half(a);
      const rsum = (ha > 0 ? HORSE_BODY.r * Encounters.scaleOf(a) : ba.radius) + HORSE_BODY.r;
      const reach = rsum + ha + HORSE_BODY.half;
      const ox = a.x - s.x, oz = a.z - s.z;
      if (ox > reach || ox < -reach || oz > reach || oz < -reach) continue;
      const g = capsuleGap(s.x, s.z, s.yaw, HORSE_BODY.half, a.x, a.z, a.yaw, ha, _gap);
      const d2 = g[0] * g[0] + g[1] * g[1];
      if (d2 >= rsum * rsum) continue;
      const d = Math.sqrt(d2);
      const nx = d > 1e-4 ? g[0] / d : Math.sin(s.yaw + Math.PI / 2);
      const nz = d > 1e-4 ? g[1] / d : Math.cos(s.yaw + Math.PI / 2);
      this.giveWay(a, nx, nz, rsum - d);
      if (rsum - d > 1e-3) moved++;
    }
    return moved;
  }

  /** How deep a body is in the rider (his circle on foot), m; 0 when clear. */
  private inRider(a: Actor, ba: BodySize): number {
    const p = this.player;
    if (a.y + ba.height < p.y || p.y + p.height < a.y) return 0;
    const ha = Encounters.half(a);
    const rsum = (ha > 0 ? HORSE_BODY.r * Encounters.scaleOf(a) : ba.radius) + p.radius;
    const g = capsuleGap(p.x, p.z, p.yaw, 0, a.x, a.z, a.yaw, ha, _gap);
    return Math.max(0, rsum - Math.hypot(g[0], g[1]));
  }

  /** How deep a body is in the rider's horse standing, m; 0 when clear. */
  private inSteed(a: Actor, ba: BodySize): number {
    const s = this.steed;
    const ha = Encounters.half(a);
    const rsum = (ha > 0 ? HORSE_BODY.r * Encounters.scaleOf(a) : ba.radius) + HORSE_BODY.r;
    const g = capsuleGap(s.x, s.z, s.yaw, HORSE_BODY.half, a.x, a.z, a.yaw, ha, _gap);
    return Math.max(0, rsum - Math.hypot(g[0], g[1]));
  }

  /**
   * A body still caught between the rider on foot and his horse after the pushes slips out along the horse's length,
   * toward the nearer end, to the first place a quarter metre apart that is clear of both (up to 4 m); else it stays.
   */
  private unwedge(): void {
    const p = this.player;
    const s = this.steed;
    if (!p.alive || !s.on || p.mounted || p.room) return;
    const tx = Math.sin(s.yaw), tz = Math.cos(s.yaw);
    for (const rec of this.recs) {
      const a = rec.a;
      if (!a.alive || a.hidden || a.room) continue;
      const ba = rec.body;
      if (this.inRider(a, ba) <= 1e-3 && this.inSteed(a, ba) <= 1e-3) continue;
      const x0 = a.x, z0 = a.z;
      const side = (a.x - s.x) * tx + (a.z - s.z) * tz >= 0 ? 1 : -1;
      let clear = false;
      for (let k = 1; k <= 16 && !clear; k++) {
        a.x = x0 + tx * side * 0.25 * k;
        a.z = z0 + tz * side * 0.25 * k;
        clear = !this.host.blocked(a.x, a.z, a.room) && this.inRider(a, ba) <= 1e-3 && this.inSteed(a, ba) <= 1e-3;
      }
      if (!clear) {
        a.x = x0;
        a.z = z0;
      }
    }
  }

  /**
   * A body the rider (or his horse) stands in gives way `over` m along (nx, nz): straight off; else along one axis
   * (shut behind him on one, he gives way along the other); else slipping aside along what holds him; and last onto
   * a bank too steep for the fight's men to walk onto (host.shut, not blocked): the rider's horse stands on that
   * bank, so the man beside it can be pushed there. Against a bank he stood in the rider's horse (swarm 3ea8a13:
   * the Host's riders on the Ridge of Riders, an outrider on the plateau's rim, up to 1 m deep). Not into deep
   * water, past the zone's edge, into a butt or through a room's wall.
   */
  private giveWay(a: Actor, nx: number, nz: number, over: number): void {
    const host = this.host;
    const room = a.room;
    const x = a.x + nx * over;
    const z = a.z + nz * over;
    if (!host.blocked(x, z, room)) {
      a.x = x;
      a.z = z;
      return;
    }
    if (!host.blocked(x, a.z, room)) {
      a.x = x;
      return;
    }
    if (!host.blocked(a.x, z, room)) {
      a.z = z;
      return;
    }
    // slipping aside: off him and along the hold, either hand (a quarter turn each way of the way off him)
    for (const side of [1, -1]) {
      const sx = a.x + (nx - side * nz) * over;
      const sz = a.z + (nz + side * nx) * over;
      if (!host.blocked(sx, sz, room)) {
        a.x = sx;
        a.z = sz;
        return;
      }
    }
    if (!(host.shut ? host.shut(x, z, room) : true)) {
      a.x = x;
      a.z = z;
    }
  }

  /** The rider's own horse while he is on foot (the host sets it each frame; on: false when he rides or it is away). */
  readonly steed = { on: false, x: 0, z: 0, yaw: 0 };

  /** Heights, and the Rapier colliders. */
  private syncBodies(): void {
    for (const rec of this.recs) {
      const a = rec.a;
      if (!a.alive) continue;
      a.y = this.host.heightAt(a.x, a.z, a.room) + a.lift;
      const col = rec.col;
      if (!col) continue;
      const on = !a.hidden;
      if (on !== rec.colOn) {
        col.setEnabled(on);
        rec.colOn = on;
      }
      if (rec.colMounted !== a.mounted) {
        rec.colMounted = a.mounted;
        const b = this.body(a);
        col.setSize(b.radius, b.height);
      }
      if (on) col.setPosition(a.x, a.y, a.z);
    }
  }

  private near(a: Actor, radius: number, out: Actor[]): number {
    let n = 0;
    const r2 = radius * radius;
    for (const rec of this.recs) {
      const o = rec.a;
      if (o === a || !o.alive) continue;
      if ((o.x - a.x) ** 2 + (o.z - a.z) ** 2 <= r2) out[n++] = o;
    }
    return n;
  }

  private computeBody(a: Actor, out: BodySize): void {
    const t = a.def.archetype;
    const row = BODY[t];
    const s = a.def.scale > 0 ? a.def.scale : 1;
    const m = a.mounted;
    let r = (m ? row[2] : row[0]) * s;
    let h = (m ? row[3] : row[1]) * s;
    if (t === 'giant' && a.pose === 'down') {
      // kneeling: head and heart come in reach
      h *= 0.6;
      r *= 1.1;
    }
    out.radius = r;
    out.height = h;
    if (isBeast(t)) {
      out.aimY = 0.6 * h;
      out.headY = 0.55 * h; // and only in the front third of the body (see projectile hits)
    } else if (m) {
      out.aimY = 0.76 * h;
      out.headY = 0.86 * h;
    } else {
      out.aimY = (t === 'giant' ? 0.65 : 0.6) * h;
      out.headY = 0.84 * h;
    }
  }

  // ---------------------------------------------------------------- enemy blows on the player

  private strike(a: Actor, s: StrikeSpec): boolean {
    // copy the brain's scratch spec now
    const kind = s.kind;
    const power = s.power;
    const knock = s.knock;
    const circle = s.atX !== undefined && s.atZ !== undefined;
    const cx = circle ? (s.atX as number) : a.x;
    const cz = circle ? (s.atZ as number) : a.z;
    const reach = circle ? (s.radius ?? s.range) : s.range;
    const arc = s.arc;
    const unhorse = s.unhorse === true;
    const p = this.player;
    let landed = false;
    if (p.alive && p.room === a.room && !p.untouchable) {
      let inside: boolean;
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d = Math.hypot(dx, dz);
      inside = d <= reach + p.radius;
      if (inside && !circle && arc < TAU - 1e-3 && d > 1e-3) {
        const off = Math.abs(angleDelta(a.yaw, Math.atan2(dx, dz)));
        inside = off <= arc / 2 + Math.atan(p.radius / d);
      }
      if (inside) {
        if (isGroundBlow(kind)) {
          const gy = circle ? this.host.heightAt(cx, cz, a.room) : a.y - a.lift;
          const up = p.y - gy;
          inside = up <= 1.6 && up >= -2.5;
        } else {
          const b = this.body(a);
          inside = p.y <= a.y + b.height + 0.4 && p.y + p.height >= a.y - 0.4;
        }
      }
      if (inside) {
        const canBlock = !(isHeavyKind(kind) && power >= 2);
        const blocked = p.blocking && canBlock && this.facing(a.x, a.z);
        const raw = this.logic.damageToPlayer(a.def, power);
        const ph = this.ph;
        ph.amount = blocked ? Math.max(1, Math.round(raw * 0.2)) : raw;
        ph.from = a;
        ph.def = a.def;
        ph.fromX = a.x;
        ph.fromZ = a.z;
        ph.knock = blocked ? knock * 0.3 : knock;
        ph.unhorse = unhorse && !blocked;
        ph.kind = kind;
        ph.blocked = blocked;
        landed = this.host.hitPlayer(ph);
      }
    }
    this.host.onStrike?.(a, s, landed);
    return landed;
  }

  /** The player faces (fx, fz) within the block cone. */
  private facing(fx: number, fz: number): boolean {
    const p = this.player;
    const dx = fx - p.x;
    const dz = fz - p.z;
    if (dx * dx + dz * dz < 1e-6) return true;
    return Math.abs(angleDelta(p.yaw, Math.atan2(dx, dz))) <= BLOCK_HALF;
  }

  // ---------------------------------------------------------------- telegraphs

  private telegraph(a: Actor, t: TelegraphSpec): void {
    const tl = this.telPool.pop() ?? new Tel();
    tl.id = this.nextTel++;
    tl.actor = a;
    tl.shape = t.shape;
    tl.x = t.x;
    tl.z = t.z;
    tl.y = this.host.heightAt(t.x, t.z, a.room);
    tl.yaw = t.yaw;
    tl.size = t.size;
    tl.width = t.width;
    tl.t = 0;
    tl.dur = t.dur > 0 ? t.dur : 0.01;
    tl.follow = t.follow === true;
    tl.fresh = true;
    tl.pending = true;
    tl.yawOff = 0;
    // offset from the actor in the telegraph's own frame
    const ox = t.x - a.x;
    const oz = t.z - a.z;
    const sy = Math.sin(t.yaw);
    const cy = Math.cos(t.yaw);
    tl.fwd = ox * sy + oz * cy;
    tl.side = ox * cy - oz * sy;
    this.tels.push(tl);
    this.host.onTelegraph?.(tl);
  }

  private stepTelegraphs(dt: number): void {
    for (let i = this.tels.length - 1; i >= 0; i--) {
      const tl = this.tels[i];
      const a = tl.actor;
      if (!a.alive || a.pose === 'stagger' || a.pose === 'down') {
        // dead or knocked out of the move: the warning would lie
        this.dropTel(i);
        continue;
      }
      if (tl.fresh) {
        tl.fresh = false;
        continue;
      }
      tl.t += dt;
      if (tl.t >= tl.dur) {
        this.dropTel(i);
        continue;
      }
      if (tl.follow) {
        // Turns with the actor's intended facing (faceYaw): the yaw offset is
        // measured on the first step after the telegraph appeared, once the
        // brain has set up the move's facing (lockY, tracking, horse heading).
        if (tl.pending) {
          tl.pending = false;
          tl.yawOff = angleDelta(a.faceYaw, tl.yaw);
        }
        const yaw = wrapAngle(a.faceYaw + tl.yawOff);
        const sy = Math.sin(yaw);
        const cy = Math.cos(yaw);
        tl.yaw = yaw;
        tl.x = a.x + sy * tl.fwd + cy * tl.side;
        tl.z = a.z + cy * tl.fwd - sy * tl.side;
        tl.y = this.host.heightAt(tl.x, tl.z, a.room);
      }
    }
  }

  private dropTel(i: number): void {
    const tl = this.tels[i];
    const last = this.tels.pop()!;
    if (last !== tl) this.tels[i] = last;
    this.telPool.push(tl);
  }

  // ---------------------------------------------------------------- projectiles

  private allocProj(): Proj {
    const p = this.projPool.pop() ?? new Proj();
    p.id = this.nextProj++;
    p.owner = null;
    p.age = 0;
    p.flying = true;
    p.stuckT = 0;
    p.stuckIn = null;
    p.def = null;
    p.power = 1;
    p.blast = 0;
    p.pierce = 0;
    p.force = 0;
    p.hitIds.length = 0;
    return p;
  }

  private shoot(a: Actor, s: ShotSpec): void {
    const p = this.allocProj();
    p.kind = s.kind;
    p.owner = a;
    p.def = a.def;
    p.power = s.power;
    p.room = a.room;
    p.blast = s.radius ?? 0;
    p.hitR = SHOT_R[s.kind];
    p.x = p.px = a.x;
    p.y = p.py = a.y + s.fromY;
    p.z = p.pz = a.z;
    // ballistic: `speed` is the horizontal speed, so the flight time is
    // distance / speed exactly as the brains assume when leading the target
    const g = s.gravity > 0 ? s.gravity : 0;
    const dx = s.aimX - p.x;
    const dy = s.aimY - p.y;
    const dz = s.aimZ - p.z;
    const D = Math.hypot(dx, dz);
    const sp = s.speed > 0.1 ? s.speed : 0.1;
    if (D < 0.05) {
      p.vx = 0;
      p.vz = 0;
      p.vy = dy >= 0 ? sp : -sp;
    } else {
      const T = D / sp;
      p.vx = dx / T;
      p.vz = dz / T;
      p.vy = dy / T + 0.5 * g * T;
    }
    p.gravity = g;
    this.projs.push(p);
    this.host.onShot?.(p);
  }

  /** Player ranged: launches a simulated projectile. */
  fire(shot: PlayerShot): Projectile {
    const p = this.allocProj();
    p.kind = shot.kind === 'javelin' ? 'player_javelin' : 'player_arrow';
    p.owner = null;
    p.room = this.player.room;
    p.blast = shot.radius ?? 0;
    p.hitR = SHOT_R[p.kind];
    p.pierce = Math.max(0, shot.pierce ?? 0);
    p.force = shot.force;
    const h = p.hit;
    h.weaponClass = shot.hit.weaponClass;
    h.power = shot.hit.power;
    h.mounted = shot.hit.mounted;
    h.gallop = shot.hit.gallop;
    h.headshot = false;
    h.backstab = shot.hit.backstab === true;
    h.still = shot.hit.still === true;
    p.x = p.px = shot.x;
    p.y = p.py = shot.y;
    p.z = p.pz = shot.z;
    const l = Math.hypot(shot.dx, shot.dy, shot.dz) || 1;
    p.vx = (shot.dx / l) * shot.speed;
    p.vy = (shot.dy / l) * shot.speed;
    p.vz = (shot.dz / l) * shot.speed;
    p.gravity = shot.gravity > 0 ? shot.gravity : 0;
    this.projs.push(p);
    this.host.onShot?.(p);
    return p;
  }

  private stepProjectiles(dt: number): void {
    let i = 0;
    while (i < this.projs.length) {
      const p = this.projs[i];
      // an enemy's shot in the air keeps its attack turn (order 3.3; common.ts takeToken, brains.ts post)
      if (p.flying && p.owner) p.owner.mem.shotT = this.time;
      if (!p.flying) {
        p.stuckT -= dt;
        const a = p.stuckIn;
        if (a) {
          const rec = this.byId.get(a.id);
          if (!rec || rec.a !== a) {
            this.dropProj(i);
            continue;
          }
          // ride along with the actor, turning with it
          const dy = a.yaw - p.yaw0;
          if (dy !== 0) {
            const s = Math.sin(dy);
            const c = Math.cos(dy);
            const ox = p.ox * c + p.oz * s;
            const oz = -p.ox * s + p.oz * c;
            const vx = p.vx * c + p.vz * s;
            const vz = -p.vx * s + p.vz * c;
            p.ox = ox;
            p.oz = oz;
            p.vx = vx;
            p.vz = vz;
            p.yaw0 = a.yaw;
          }
          p.px = p.x;
          p.py = p.y;
          p.pz = p.z;
          p.x = a.x + p.ox;
          p.y = a.y + p.oy;
          p.z = a.z + p.oz;
        }
        if (p.stuckT <= 0) {
          this.dropProj(i);
          continue;
        }
        i++;
        continue;
      }
      p.px = p.x;
      p.py = p.y;
      p.pz = p.z;
      p.age += dt;
      if (p.age > MAX_FLIGHT) {
        this.host.onImpact?.(p, 'expired', null);
        this.dropProj(i);
        continue;
      }
      const speed = Math.hypot(p.vx, p.vy, p.vz);
      const n = Math.max(1, Math.min(16, Math.ceil((speed * dt) / 1.5)));
      const h = dt / n;
      for (let k = 0; k < n && p.flying; k++) {
        const dx = p.vx * h;
        const dy = p.vy * h - 0.5 * p.gravity * h * h;
        const dz = p.vz * h;
        p.vy -= p.gravity * h;
        this.projSegment(p, dx, dy, dz);
      }
      if (p.flying && p.y < -500) {
        this.host.onImpact?.(p, 'expired', null);
        this.dropProj(i);
        continue;
      }
      i++;
    }
  }

  /** Move a flying projectile along one sub-step, resolving what it meets. */
  private projSegment(p: Proj, dx: number, dy: number, dz: number): void {
    const x0 = p.x;
    const y0 = p.y;
    const z0 = p.z;
    // ground
    let tG = -1;
    const hEnd = this.host.heightAt(x0 + dx, z0 + dz, p.room);
    const f1 = y0 + dy - hEnd;
    if (f1 < 0) {
      const f0 = y0 - this.host.heightAt(x0, z0, p.room);
      tG = f0 <= 0 ? 0 : f0 / (f0 - f1);
    }
    // props
    let tS = -1;
    if (this.physics) {
      const len = Math.hypot(dx, dy, dz);
      if (len > 1e-6) {
        const hit = this.physics.raycast(x0, y0, z0, dx, dy, dz, len, MASK_PROPS);
        if (hit) tS = hit.dist / len;
      }
    }
    let tWall = tG;
    let what: 'ground' | 'static' = 'ground';
    if (tS >= 0 && (tWall < 0 || tS < tWall)) {
      tWall = tS;
      what = 'static';
    }

    if (p.owner === null) {
      // player shot: actors first (pierce passes through some)
      for (;;) {
        let best = -1;
        let bestRec: Rec | null = null;
        for (const rec of this.recs) {
          const a = rec.a;
          if (!a.alive || a.hidden || a.room !== p.room) continue;
          if (p.hitIds.length && p.hitIds.includes(a.id)) continue;
          const b = this.body(a);
          const t = segCylinder(x0, y0, z0, dx, dy, dz, a.x, a.z, a.y, a.y + b.height, b.radius + p.hitR);
          if (t >= 0 && (best < 0 || t < best)) {
            best = t;
            bestRec = rec;
          }
        }
        if (!bestRec || (tWall >= 0 && tWall <= best)) break;
        const a = bestRec.a;
        const hx = x0 + dx * best;
        const hy = y0 + dy * best;
        const hz = z0 + dz * best;
        const hit = this.projectileHit(p, bestRec, hx, hy, hz);
        if (!hit.immune && p.pierce > 0) {
          p.pierce--;
          p.hitIds.push(a.id);
          continue;
        }
        p.x = hx;
        p.y = hy;
        p.z = hz;
        p.flying = false;
        if (hit.immune) {
          p.stuckT = 0; // glances off
        } else {
          p.stuckT = STUCK_T;
          p.stuckIn = a;
          p.ox = hx - a.x;
          p.oy = hy - a.y;
          p.oz = hz - a.z;
          p.yaw0 = a.yaw;
        }
        this.host.onImpact?.(p, 'actor', a);
        if (p.blast > 0) this.blastActors(p, hx, hy, hz, a);
        return;
      }
    } else {
      // enemy shot: the player
      const pl = this.player;
      if (pl.alive && !pl.untouchable && pl.room === p.room) {
        const t = segCylinder(x0, y0, z0, dx, dy, dz, pl.x, pl.z, pl.y, pl.y + pl.height, pl.radius + p.hitR);
        if (t >= 0 && (tWall < 0 || t < tWall)) {
          p.x = x0 + dx * t;
          p.y = y0 + dy * t;
          p.z = z0 + dz * t;
          p.flying = false;
          p.stuckT = 0;
          this.shotHitsPlayer(p);
          this.host.onImpact?.(p, 'player', null);
          return;
        }
      }
    }

    if (tWall >= 0) {
      p.x = x0 + dx * tWall;
      p.y = y0 + dy * tWall;
      p.z = z0 + dz * tWall;
      if (what === 'ground') p.y = Math.max(p.y, this.host.heightAt(p.x, p.z, p.room));
      p.flying = false;
      p.stuckT = p.kind === 'arrow' || p.kind === 'javelin' || p.kind === 'player_arrow' || p.kind === 'player_javelin' ? STUCK_T : 0;
      this.host.onImpact?.(p, what, null);
      if (p.blast > 0) {
        if (p.owner === null) this.blastActors(p, p.x, p.y, p.z, null);
        else this.blastPlayer(p);
      }
      return;
    }
    p.x = x0 + dx;
    p.y = y0 + dy;
    p.z = z0 + dz;
  }

  private shotHitsPlayer(p: Proj): void {
    const pl = this.player;
    const def = p.def;
    if (!def) return;
    // where it came from: back along its flight
    const sp = Math.hypot(p.vx, p.vz) || 1;
    const fx = pl.x - (p.vx / sp) * 3;
    const fz = pl.z - (p.vz / sp) * 3;
    const blocked = pl.blocking && this.facing(fx, fz);
    const raw = this.logic.damageToPlayer(def, p.power);
    const ph = this.ph;
    ph.amount = blocked ? Math.max(1, Math.round(raw * 0.2)) : raw;
    ph.from = p.owner;
    ph.def = def;
    ph.fromX = fx;
    ph.fromZ = fz;
    const knock = SHOT_KNOCK[p.kind as ShotSpec['kind']] ?? 1;
    ph.knock = blocked ? knock * 0.3 : knock;
    ph.unhorse = false;
    ph.kind = p.kind as ShotSpec['kind'];
    ph.blocked = blocked;
    this.host.hitPlayer(ph);
  }

  /** An enemy blast landed near the player. */
  private blastPlayer(p: Proj): void {
    const pl = this.player;
    if (!pl.alive || pl.untouchable || pl.room !== p.room) return;
    const d = Math.hypot(pl.x - p.x, pl.z - p.z);
    if (d > p.blast + pl.radius || pl.y - p.y > p.blast + 0.5 || p.y - (pl.y + pl.height) > p.blast) return;
    this.shotHitsPlayer(p);
  }

  /** A player blast: everything in the radius but the one hit directly. */
  private blastActors(p: Proj, x: number, y: number, z: number, skip: Actor | null): void {
    for (let i = 0; i < this.recs.length; i++) {
      const rec = this.recs[i];
      const a = rec.a;
      if (a === skip || !a.alive || a.hidden || a.room !== p.room) continue;
      const b = this.body(a);
      const d = Math.hypot(a.x - x, a.z - z) - b.radius;
      if (d > p.blast || y < a.y - p.blast || y > a.y + b.height + p.blast) continue;
      const hi = this.copyHit(p.hit);
      hi.headshot = false;
      this.hurt(rec, hi, 0, hi.weaponClass, p.force, x, z, a.x, a.y + b.aimY, a.z);
    }
  }

  private projectileHit(p: Proj, rec: Rec, hx: number, hy: number, hz: number): ActorHit {
    const a = rec.a;
    const b = this.body(a);
    let head = hy - a.y > b.headY;
    if (head && isBeast(a.def.archetype)) {
      // beasts: the head is the front third of the body
      const fwd = (hx - a.x) * Math.sin(a.yaw) + (hz - a.z) * Math.cos(a.yaw);
      head = fwd > b.radius / 3;
    }
    const hi = this.copyHit(p.hit);
    hi.headshot = head;
    const sp = Math.hypot(p.vx, p.vz) || 1;
    return this.hurt(rec, hi, 0, hi.weaponClass, p.force, a.x - (p.vx / sp) * 3, a.z - (p.vz / sp) * 3, hx, hy, hz)!;
  }

  private dropProj(i: number): void {
    const p = this.projs[i];
    const last = this.projs.pop()!;
    if (last !== p) this.projs[i] = last;
    p.owner = null;
    p.stuckIn = null;
    p.def = null;
    this.projPool.push(p);
  }

  // ---------------------------------------------------------------- hurting actors

  private copyHit(h: HitInfo): HitInfo {
    const o = this.hi;
    o.weaponClass = h.weaponClass;
    o.power = h.power;
    o.mounted = h.mounted;
    o.gallop = h.gallop;
    o.headshot = h.headshot === true;
    o.backstab = h.backstab === true;
    return o;
  }

  private nextHit(): ActorHit {
    const h = this.hitRing[this.hitN];
    this.hitN = (this.hitN + 1) % this.hitRing.length;
    return h;
  }

  /**
   * Apply one blow. `hi` (scratch) drives Logic.damageToEnemy; without it
   * `direct` is the amount. Returns null for actors that cannot be touched
   * (dead, hidden).
   */
  private hurt(
    rec: Rec, hi: HitInfo | null, direct: number, weaponClass: ActorHit['weaponClass'], force: number, fromX: number, fromZ: number,
    hx: number, hy: number, hz: number,
  ): ActorHit | null {
    const a = rec.a;
    if (!a.alive || a.hidden) return null;
    const hit = this.nextHit();
    hit.actor = a;
    hit.heavy = force >= 0.7;
    hit.kind = undefined;
    hit.x = hx;
    hit.y = hy;
    hit.z = hz;
    hit.weaponClass = weaponClass;
    hit.headshot = hi ? hi.headshot === true : false;
    hit.crit = false;
    hit.killed = false;
    hit.immune = false;
    hit.blocked = false;
    hit.amount = 0;
    const unaware = !a.aggro && a.mem.mode !== MODE.alert && a.mem.mode !== MODE.combat;
    const ev = this.ev;
    ev.fromX = fromX;
    ev.fromZ = fromZ;
    ev.force = force;
    ev.ambush = unaware;
    ev.damage = 0;

    if (a.invulnerable) {
      hit.immune = true;
      hit.headshot = false;
      this.host.onActorHit?.(hit);
      // still provokes (wakes the sleeping khan; remembered by statues)
      this.withActor(a, () => rec.brain.onHit(a, this.world, ev));
      return hit;
    }

    let amount: number;
    if (hi) {
      if (unaware) hi.backstab = true;
      const r = this.logic.damageToEnemy(a.def, hi);
      amount = r.amount;
      hit.crit = r.crit;
    } else amount = Math.max(0, Math.round(direct));
    // the Storm Walker (order 7.7, table.ts): only a pass at a canter or more tells on him, and one under him most
    if (a.def.archetype === 'giant') amount = Math.round(amount * walkerBlow(hi ? hi.mounted : false, hi ? hi.gallop : 0, Math.hypot(fromX - a.x, fromZ - a.z)));
    if (a.mem.exposed === 1) amount = Math.round(amount * 1.5);
    if (a.pose === 'block' && force < 0.7) {
      const off = Math.abs(angleDelta(a.yaw, Math.atan2(fromX - a.x, fromZ - a.z)));
      if (off <= BLOCK_HALF) {
        amount = Math.round(amount * 0.25);
        hit.blocked = true;
      }
    }
    hit.amount = amount;
    a.hp -= amount;
    ev.damage = amount;

    // knock-back: light for the big and the armoured, nothing for bosses
    let k = 5 * Math.max(0, Math.min(1.5, force));
    // a push of so many metres (Herder's sweeps): the knock-back slides linearly to rest over KB_T, and is the
    // whole of it (melee() takes away the brain's own stagger slide)
    if (this.pushNext > 0) k = (this.pushNext * 2) / KB_T;
    if (a.def.tier === 'boss') k *= 0.03;
    else if (a.def.tier === 'elite') k *= 0.3;
    else if (a.def.tier === 'rare') k *= 0.7;
    if (a.superArmor) k *= 0.4;
    if (a.mounted) k *= 0.5;
    if (k > 0.01) {
      const dx = a.x - fromX;
      const dz = a.z - fromZ;
      const d = Math.hypot(dx, dz);
      if (d > 1e-4) {
        rec.kbx = (dx / d) * k;
        rec.kbz = (dz / d) * k;
        rec.kbT = KB_T;
      }
    }

    // a foe the story wants brought down from the saddle (the Storm Walker, the Khan's last ride) holds at
    // the edge of death against a rider on foot: killed afoot he never counted and the step could not finish
    if (a.hp <= 0 && !this.player.mounted && this.owedToSaddle(a.def.id)) a.hp = 1;
    if (a.hp <= 0) {
      a.hp = 0;
      hit.killed = true;
      this.host.onActorHit?.(hit);
      this.kill(rec, hit);
    } else if (a.def.archetype === 'ghostRider' && a.mounted) {
      // the dead unhorsed are laid (order 7.2): a rider of the Host thrown from the saddle by a pass (riders.ts
      // throwOff) comes apart where he falls, and counts as brought down
      this.withActor(a, () => rec.brain.onHit(a, this.world, ev));
      if (!a.mounted && a.alive) {
        a.hp = 0;
        hit.killed = true;
      }
      this.host.onActorHit?.(hit);
      if (hit.killed) this.kill(rec, hit);
    } else {
      this.host.onActorHit?.(hit);
      this.withActor(a, () => rec.brain.onHit(a, this.world, ev));
    }
    return hit;
  }

  /** Whether an active quest step still owes a mounted kill of this enemy. */
  private owedToSaddle(enemyId: string): boolean {
    for (const p of this.logic.active()) {
      const step = this.logic.data.quests[p.id]?.steps[p.step];
      if (!step) continue;
      for (let k = 0; k < step.objectives.length; k++) {
        const o = step.objectives[k];
        if (o.type === 'kill' && o.mounted && o.enemy === enemyId && (p.counts[k] ?? 0) < (o.count ?? 1)) return true;
      }
    }
    return false;
  }

  private withActor(a: Actor, fn: () => void): void {
    const pc = this.cur;
    const pr = this.curRoom;
    this.cur = a;
    this.curRoom = a.room;
    fn();
    this.cur = pc;
    this.curRoom = pr;
  }

  private kill(rec: Rec, hit: ActorHit): void {
    const a = rec.a;
    a.alive = false;
    a.pose = 'dead';
    a.poseT = 0;
    a.poseDur = 0;
    a.attack = '';
    a.vx = 0;
    a.vz = 0;
    a.lift = 0;
    a.aggro = false;
    a.hidden = false;
    a.y = this.host.heightAt(a.x, a.z, a.room);
    rec.kbT = 0;
    rec.removeAt = this.time + (a.def.tier === 'boss' ? BOSS_CORPSE_T : CORPSE_T);
    if (rec.slot) {
      rec.slot.deadAt = this.time;
      if (rec.slot.st.g.respawn <= 0) rec.slot.cleared = true;
      if (rec.slot.st.g.room) this.keepBarrowDead();
    }
    if (rec.col && rec.colOn) {
      rec.col.setEnabled(false);
      rec.colOn = false;
    }
    for (let i = this.tels.length - 1; i >= 0; i--) if (this.tels[i].actor === a) this.dropTel(i);

    this.capturing = true;
    this.capTenge = 0;
    this.capItems = [];
    try {
      this.bus.emit('enemy:killed', {
        def: a.def, group: a.group || undefined, x: a.x, y: a.y, z: a.z, mounted: this.player.mounted, weaponClass: hit.weaponClass,
      });
    } finally {
      this.capturing = false;
    }
    const loot: LootRoll = { items: this.capItems, tenge: this.capTenge };
    this.capItems = [];
    this.host.onDeath?.(a, hit, loot);
  }

  /** Player melee: resolves an arc against actors, applies damage. The returned array is reused by the next call. */
  melee(sweep: MeleeSweep): ActorHit[] {
    const out = this.meleeHits;
    out.length = 0;
    const cand = this.meleeCand;
    const dist = this.meleeDist;
    cand.length = 0;
    dist.length = 0;
    const room = this.player.room;
    for (const rec of this.recs) {
      const a = rec.a;
      if (!a.alive || a.hidden || a.room !== room) continue;
      const b = this.body(a);
      const dx = a.x - sweep.x;
      const dz = a.z - sweep.z;
      const d = Math.hypot(dx, dz);
      if (d - b.radius > sweep.range) continue;
      if (sweep.y < a.y - 2 || sweep.y > a.y + b.height) continue;
      if (sweep.arc < TAU - 1e-3 && d > 1e-3) {
        const off = Math.abs(angleDelta(sweep.yaw, Math.atan2(dx, dz)));
        if (off > sweep.arc / 2 + Math.atan(b.radius / d)) continue;
      }
      // insertion by distance
      let k = cand.length;
      cand.push(rec);
      dist.push(d);
      while (k > 0 && dist[k - 1] > d) {
        cand[k] = cand[k - 1];
        dist[k] = dist[k - 1];
        k--;
      }
      cand[k] = rec;
      dist[k] = d;
    }
    const max = sweep.max ?? Infinity;
    for (let i = 0; i < cand.length && out.length < max; i++) {
      const rec = cand[i];
      const a = rec.a;
      const b = this.body(a);
      const d = dist[i] || 1;
      const hx = a.x - ((a.x - sweep.x) / d) * b.radius;
      const hz = a.z - ((a.z - sweep.z) / d) * b.radius;
      const hi = this.copyHit(sweep.hit);
      hi.headshot = false;
      // a stance's blow: heavy on its own kind, light on the rest; a boss of its kind takes a quarter more
      const st = sweep.stance;
      const kind = st ? kindOf(a, sweep.x, sweep.z) : null;
      const force = st ? stanceForce(st, kind, sweep.force) : sweep.force;
      if (st && kind === st.strong && a.def.tier === 'boss') hi.power *= BOSS_BONUS;
      this.pushNext = sweep.push ?? 0;
      const h = this.hurt(rec, hi, 0, hi.weaponClass, force, sweep.x, sweep.z, hx, a.y + b.aimY, hz);
      if (this.pushNext > 0) {
        a.mem.kbx = 0;
        a.mem.kbz = 0;
      }
      this.pushNext = 0;
      if (h) {
        if (st) h.kind = kind;
        out.push(h);
      }
    }
    for (let i = 0; i < cand.length; i++) cand[i] = undefined as unknown as Rec;
    cand.length = 0;
    return out;
  }

  /** Direct damage from other sources (eagle strike, horse trample, scripted). Dead or hidden actors take nothing (amount 0, no callbacks). */
  damage(a: Actor, amount: number, weaponClass: ActorHit['weaponClass'], fromX: number, fromZ: number, force: number): ActorHit {
    const rec = this.byId.get(a.id);
    if (rec && rec.a === a) {
      const b = this.body(a);
      const h = this.hurt(rec, null, amount, weaponClass, force, fromX, fromZ, a.x, a.y + b.aimY, a.z);
      if (h) return h;
    }
    const d = this.deadHit;
    d.actor = a;
    d.amount = 0;
    d.crit = false;
    d.killed = false;
    d.headshot = false;
    d.immune = false;
    d.blocked = false;
    d.x = a.x;
    d.y = a.y;
    d.z = a.z;
    d.weaponClass = weaponClass;
    return d;
  }

  /**
   * Best target for aim assist / lock: the living, visible actor nearest (by
   * angle) to the ray within `cone` radians and `range` metres, else null.
   * Writes its aim point (chest) to out.
   */
  aimTarget(
    ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, range: number, cone: number, out: { x: number; y: number; z: number },
    rank?: (a: Actor) => number,
  ): Actor | null {
    const l = Math.hypot(dx, dy, dz);
    if (l < 1e-9) return null;
    const ux = dx / l;
    const uy = dy / l;
    const uz = dz / l;
    const room = this.player.room;
    let best: Actor | null = null;
    let bestScore = Infinity;
    let bx = 0;
    let by = 0;
    let bz = 0;
    for (const rec of this.recs) {
      const a = rec.a;
      if (!a.alive || a.hidden || a.room !== room) continue;
      const b = this.body(a);
      const tx = a.x;
      const ty = a.y + b.aimY;
      const tz = a.z;
      const vx = tx - ox;
      const vy = ty - oy;
      const vz = tz - oz;
      const d = Math.hypot(vx, vy, vz);
      if (d < 1e-3 || d > range + b.radius) continue;
      const c = (vx * ux + vy * uy + vz * uz) / d;
      const ang = Math.acos(c > 1 ? 1 : c < -1 ? -1 : c) - Math.atan(b.radius / d);
      if (ang > cone) continue;
      // (rank: the caller's own order first, then the angle off the aim: the saddle's arrow, combat.ts)
      const score = Math.max(0, ang) + (d / Math.max(1, range)) * 0.05 + (rank ? rank(a) : 0);
      if (score >= bestScore) continue;
      if (!this.visible(ox, oy, oz, tx, ty, tz, d - b.radius, room)) continue;
      best = a;
      bestScore = score;
      bx = tx;
      by = ty;
      bz = tz;
    }
    if (best) {
      out.x = bx;
      out.y = by;
      out.z = bz;
    }
    return best;
  }

  private visible(ox: number, oy: number, oz: number, tx: number, ty: number, tz: number, reach: number, room: string): boolean {
    for (let k = 1; k < 8; k++) {
      const f = k / 8;
      const x = ox + (tx - ox) * f;
      const z = oz + (tz - oz) * f;
      if (oy + (ty - oy) * f < this.host.heightAt(x, z, room) - 0.1) return false;
    }
    if (this.physics && reach > 0.1) {
      const hit = this.physics.raycast(ox, oy, oz, tx - ox, ty - oy, tz - oz, reach, MASK_SIGHT);
      if (hit) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- removal and bookkeeping

  private cleanup(): void {
    for (let i = this.recs.length - 1; i >= 0; i--) {
      const rec = this.recs[i];
      if (!rec.a.alive && this.time >= rec.removeAt) this.removeRec(i);
    }
  }

  private removeRec(i: number): void {
    const rec = this.recs[i];
    const a = rec.a;
    const lastRec = this.recs.pop()!;
    const lastA = this.actors.pop()!;
    if (lastRec !== rec) {
      this.recs[i] = lastRec;
      this.actors[i] = lastA;
    }
    this.byId.delete(a.id);
    if (rec.slot && rec.slot.actor === a) rec.slot.actor = null;
    for (let k = this.tels.length - 1; k >= 0; k--) if (this.tels[k].actor === a) this.dropTel(k);
    // arrows stuck in it go with it (enemy shots in flight keep their owner reference)
    for (let k = this.projs.length - 1; k >= 0; k--) if (this.projs[k].stuckIn === a) this.dropProj(k);
    if (rec.col) rec.col.remove();
    rec.col = null;
    this.host.onRemove?.(a);
  }

  private refreshCombat(): void {
    let combat = false;
    let boss: Actor | null = null;
    for (const rec of this.recs) {
      const a = rec.a;
      if (!a.alive || !a.aggro) continue;
      combat = true;
      const t = a.def.tier;
      if (t !== 'boss' && t !== 'elite') continue;
      if (!boss) boss = a;
      else {
        const rank = t === 'boss' ? 2 : 1;
        const br = boss.def.tier === 'boss' ? 2 : 1;
        if (rank > br || (rank === br && a.maxHp > boss.maxHp)) boss = a;
      }
    }
    this.combat = combat;
    this.bossActor = boss;
  }
}

/** Scratch placement result. */
const PL = { x: 0, z: 0 };
