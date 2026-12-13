// Enemy brains against a fake AiWorld and a scripted player, plus the herd
// and critter sims (tests/ai-herd.test.ts).
// Run: node tests/ai.test.ts

import assert from 'node:assert/strict';
import { angleDelta, clamp, makeRng } from '../src/core/math.ts';
import { KHAN_ROUTE } from '../src/game/ai/bosses.ts';
import { createBrain, newActor, resetAi } from '../src/game/ai/brains.ts';
import { isAttackPose } from '../src/game/ai/common.ts';
import type { Actor, AiPlayer, AiWorld, Brain, Pose, ShotSpec, StrikeSpec, TelegraphSpec } from '../src/game/ai/types.ts';
import type { TimePhase } from '../src/game/contract.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { GHOST_PATHS, GREAT_MOUND, HALF, distToPolyline, getZone, newSurface } from '../src/world/layout.ts';

const DT = 1 / 60;
const zone = getZone();
const results: string[] = [];

// ------------------------------------------------------------ the fake world

interface SpawnOpts {
  group?: string;
  room?: string;
  homeR?: number;
}

const WINDUP_MIN = 0.35 - 1e-6;

class Sim implements AiWorld {
  time = 0;
  phase: TimePhase = 'day';
  storm = 0;
  player: AiPlayer = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, speed: 0, alive: true, mounted: false, concealed: false, room: '' };
  actors: Actor[] = [];
  brains = new Map<number, Brain>();
  rng: () => number;
  real: boolean;
  nextId = 1;
  // logs
  violations: string[] = [];
  strikes: Array<{ a: Actor; s: StrikeSpec; t: number; attack: string; hit: boolean }> = [];
  shots: Array<{ a: Actor; kind: string; t: number; attack: string }> = [];
  teles = 0;
  cues: Record<string, number> = {};
  flags = new Set<string>();
  attacksSeen = new Map<string, Set<string>>();
  summons: string[] = [];
  playerHits = 0;
  // windup bookkeeping
  private obs = new Map<number, { pose: Pose; t: number }>();
  private windupStart = new Map<number, number>();
  private chain = new Map<number, boolean>();
  onFlag: ((name: string) => void) | null = null;

  constructor(seed = 1, real = false) {
    this.rng = makeRng(seed);
    this.real = real;
    resetAi();
  }

  heightAt(x: number, z: number): number {
    return this.real ? zone.heightAt(x, z) : 0;
  }
  blocked(x: number, z: number): boolean {
    if (Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1) return true;
    if (!this.real) return false;
    return zone.waterDepthAt(x, z) > 0.8 || zone.slopeAt(x, z) > 0.9;
  }
  private armed(a: Actor, what: string): void {
    const ok =
      ((a.pose === 'windup' || a.pose === 'aim') && a.poseT >= WINDUP_MIN) ||
      ((a.pose === 'strike' || a.pose === 'charge' || a.pose === 'leap') && this.chain.get(a.id) === true);
    if (!ok) this.violations.push(`${a.def.id} ${what} '${a.attack}' in pose ${a.pose} t=${a.poseT.toFixed(2)} without a >= 0.35 s windup`);
    let s = this.attacksSeen.get(a.def.archetype);
    if (!s) this.attacksSeen.set(a.def.archetype, (s = new Set()));
    s.add(a.attack);
  }
  strike(a: Actor, s: StrikeSpec): boolean {
    this.armed(a, 'strike');
    const p = this.player;
    let hit: boolean;
    if (s.atX !== undefined && s.atZ !== undefined) hit = Math.hypot(p.x - s.atX, p.z - s.atZ) <= (s.radius ?? s.range);
    else {
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      hit = d <= s.range && Math.abs(angleDelta(a.yaw, Math.atan2(p.x - a.x, p.z - a.z))) <= s.arc / 2 + 0.2;
    }
    if (!(s.power > 0) || !Number.isFinite(s.range)) this.violations.push(`${a.def.id} bad strike spec`);
    this.strikes.push({ a, s: { ...s }, t: this.time, attack: a.attack, hit });
    if (hit) this.playerHits++;
    return hit;
  }
  shoot(a: Actor, s: ShotSpec): void {
    this.armed(a, 'shot');
    if (!Number.isFinite(s.aimX) || !Number.isFinite(s.aimZ) || !Number.isFinite(s.aimY)) this.violations.push(`${a.def.id} NaN shot`);
    this.shots.push({ a, kind: s.kind, t: this.time, attack: a.attack });
  }
  telegraph(a: Actor, t: TelegraphSpec): void {
    if (!Number.isFinite(t.x) || !Number.isFinite(t.z) || !Number.isFinite(t.yaw) || !(t.dur > 0)) this.violations.push(`${a.def.id} bad telegraph`);
    this.teles++;
  }
  cue(_a: Actor, name: string): void {
    this.cues[name] = (this.cues[name] ?? 0) + 1;
  }
  summon(enemyId: string, x: number, z: number): Actor | null {
    if (!ENEMIES[enemyId]) {
      this.violations.push(`summon of unknown enemy ${enemyId}`);
      return null;
    }
    this.summons.push(enemyId);
    return this.spawn(enemyId, x, z, {});
  }
  flag(name: string): void {
    this.flags.add(name);
    this.onFlag?.(name);
  }
  near(a: Actor, radius: number, out: Actor[]): number {
    let n = 0;
    for (const o of this.actors) {
      if (o === a || !o.alive) continue;
      if (Math.hypot(o.x - a.x, o.z - a.z) <= radius) out[n++] = o;
    }
    return n;
  }
  rand(): number {
    return this.rng();
  }

  spawn(id: string, x: number, z: number, o: SpawnOpts): Actor {
    const def = ENEMIES[id];
    assert.ok(def, `unknown enemy ${id}`);
    const a = newActor(this.nextId++, def, x, z, { group: o.group ?? '', room: o.room ?? '', homeR: o.homeR ?? 6, y: this.heightAt(x, z) });
    const b = createBrain(def);
    this.brains.set(a.id, b);
    this.actors.push(a);
    b.init(a, this);
    return a;
  }

  /** Player damages an actor (respects invulnerable / hidden). */
  hit(a: Actor, dmg: number, force: number, ambush = false): boolean {
    if (!a.alive || a.invulnerable || a.hidden) return false;
    a.hp -= dmg * (1 - a.def.armor);
    if (a.hp <= 0) {
      a.hp = 0;
      a.alive = false;
      return true;
    }
    this.brains.get(a.id)!.onHit(a, this, { damage: dmg, fromX: this.player.x, fromZ: this.player.z, force, ambush });
    return true;
  }

  step(dt = DT): void {
    this.time += dt;
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      if (!a.alive) continue;
      this.brains.get(a.id)!.update(a, this, dt);
      // the presentation's half: move, collide, turn
      const nx = a.x + a.vx * dt;
      const nz = a.z + a.vz * dt;
      if (!this.blocked(nx, nz)) {
        a.x = nx;
        a.z = nz;
      } else if (!this.blocked(nx, a.z)) a.x = nx;
      else if (!this.blocked(a.x, nz)) a.z = nz;
      a.y = this.heightAt(a.x, a.z) + a.lift;
      a.yaw += clamp(angleDelta(a.yaw, a.faceYaw), -a.turnRate * dt, a.turnRate * dt);
      this.observe(a);
    }
  }

  private observe(a: Actor): void {
    const prev = this.obs.get(a.id);
    const p = a.pose;
    if (p === 'windup' || p === 'aim') {
      if (!prev || (prev.pose !== 'windup' && prev.pose !== 'aim') || a.poseT < prev.t || a.poseT === 0) this.windupStart.set(a.id, this.time);
      this.chain.set(a.id, false);
    } else if (p === 'strike' || p === 'charge' || p === 'leap') {
      if (prev && (prev.pose === 'windup' || prev.pose === 'aim')) {
        this.chain.set(a.id, this.time - (this.windupStart.get(a.id) ?? this.time) >= WINDUP_MIN);
      }
    } else this.chain.set(a.id, false);
    if (prev) {
      prev.pose = p;
      prev.t = a.poseT;
    } else this.obs.set(a.id, { pose: p, t: a.poseT });
  }

  /** Move the player toward a point at a speed (scripted input). */
  movePlayer(tx: number, tz: number, speed: number, dt = DT): void {
    const p = this.player;
    const dx = tx - p.x;
    const dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    const v = d > 1e-6 ? Math.min(speed, d / dt) : 0;
    p.vx = d > 1e-6 ? (dx / d) * v : 0;
    p.vz = d > 1e-6 ? (dz / d) * v : 0;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.y = this.heightAt(p.x, p.z);
    p.speed = v;
    if (v > 0.1) p.yaw = Math.atan2(p.vx, p.vz);
  }

  living(): Actor[] {
    return this.actors.filter((a) => a.alive);
  }
}

// ------------------------------------------------------------ invariants

const NUM_FIELDS = ['x', 'y', 'z', 'yaw', 'hp', 'maxHp', 'homeX', 'homeZ', 'homeR', 'vx', 'vz', 'faceYaw', 'turnRate', 'lift', 'poseT', 'poseDur', 'phase'] as const;

function checkFinite(sim: Sim): void {
  for (const a of sim.actors) {
    if (!a.alive) continue;
    for (const k of NUM_FIELDS) {
      const v = a[k];
      if (!Number.isFinite(v)) assert.ok(false, `${a.def.id}#${a.id} ${k} = ${v} at t=${sim.time.toFixed(2)} pose=${a.pose}`);
    }
    for (const k in a.mem) if (!Number.isFinite(a.mem[k])) assert.ok(false, `${a.def.id}#${a.id} mem.${k} = ${a.mem[k]} at t=${sim.time.toFixed(2)}`);
    assert.ok(a.lift >= 0 && a.lift < 4, `${a.def.id} lift ${a.lift}`);
    assert.ok(Math.hypot(a.vx, a.vz) < 40, `${a.def.id} absurd speed ${Math.hypot(a.vx, a.vz)}`);
  }
}

/** Group etiquette: attackers per group <= 2 on foot, 3 mounted. */
function checkGroups(sim: Sim, limit: number): number {
  const count = new Map<string, number>();
  let worst = 0;
  for (const a of sim.actors) {
    if (!a.alive || a.def.tier === 'boss' || !isAttackPose(a.pose) || a.attack === '') continue;
    const c = (count.get(a.group) ?? 0) + 1;
    count.set(a.group, c);
    if (c > worst) worst = c;
    if (c > limit) assert.ok(false, `group '${a.group}' has ${c} attackers (limit ${limit}) at t=${sim.time.toFixed(2)}`);
  }
  return worst;
}

function checkRooms(sim: Sim): void {
  for (const a of sim.actors) {
    if (!a.alive || a.room === '') continue;
    const r = Math.max(a.homeR, a.def.archetype === 'guardian' ? 11 : a.def.archetype === 'khan' ? 12 : 0);
    const d = Math.hypot(a.x - a.homeX, a.z - a.homeZ);
    if (d > r + 0.6) assert.ok(false, `${a.def.id} left its room: ${d.toFixed(2)} > ${r} from home`);
  }
}

function noViolations(sim: Sim, label: string): void {
  if (sim.violations.length) assert.ok(false, `${label}: ${sim.violations.length} violations, e.g.\n  ${sim.violations.slice(0, 5).join('\n  ')}`);
}

// ------------------------------------------------------------ 1. soak: every archetype, long run, scripted player

{
  const archStrikes = new Map<string, number>();
  const clusters: Array<{ label: string; phase: TimePhase; spawn: (s: Sim) => void; room?: string; mountedBias: number }> = [
    {
      label: 'beasts',
      phase: 'day',
      mountedBias: 0.3,
      spawn: (s) => {
        for (let i = 0; i < 4; i++) s.spawn('wolf', -6 + i * 3, 10, { group: 'soak_wolves', homeR: 12 });
        s.spawn('grey_mother', 0, 14, { group: 'soak_wolves', homeR: 4 });
        s.spawn('wolf_rare', 10, -10, { group: 'soak_kok', homeR: 6 });
        s.spawn('leopard', -12, -12, { group: 'soak_leo', homeR: 10 });
        s.spawn('leopard_snow', -14, -8, { group: 'soak_leo', homeR: 10 });
        s.spawn('ak_bars', 14, 14, { group: 'soak_ak', homeR: 4 });
        s.spawn('boar', 18, 0, { group: 'soak_boar', homeR: 10 });
        s.spawn('boar_tusker', 16, 6, { group: 'soak_boar', homeR: 10 });
        s.spawn('boar_rare', -18, 4, { group: 'soak_kaban', homeR: 8 });
      },
    },
    {
      label: 'stones+riders (dusk/night)',
      phase: 'dusk',
      mountedBias: 0.5,
      spawn: (s) => {
        for (let i = 0; i < 3; i++) s.spawn('stone', -8 + i * 6, 8, { group: 'soak_stones', homeR: 12 });
        s.spawn('stone_rare', 10, 10, { group: 'soak_moss', homeR: 8 });
        s.spawn('stone_captain', 0, -12, { group: 'soak_captain', homeR: 3 });
        for (let i = 0; i < 3; i++) s.spawn('raider_rider', -20 + i * 5, -20, { group: 'soak_raiders', homeR: 14 });
        s.spawn('raider_bek', 22, -18, { group: 'soak_bek', homeR: 6 });
        for (let i = 0; i < 3; i++) s.spawn('ghost', 25, 20 + i * 4, { group: 'soak_ghosts', homeR: 20 });
        s.spawn('ghost_bek', 30, 30, { group: 'soak_gbek', homeR: 6 });
      },
    },
    {
      label: 'barrow',
      phase: 'night',
      room: 'hall_forty',
      mountedBias: 0,
      spawn: (s) => {
        for (let i = 0; i < 3; i++) s.spawn('wight', -4 + i * 4, 6, { group: 'soak_hall', room: 'hall_forty', homeR: 10 });
        s.spawn('wight_rare', 0, -6, { group: 'soak_tola', room: 'hall_forty', homeR: 4 });
        for (let i = 0; i < 2; i++) s.spawn('wight_archer', -6 + i * 12, -8, { group: 'soak_bows', room: 'hall_forty', homeR: 10 });
        s.spawn('wight_archer_rare', 0, 9, { group: 'soak_zhebe', room: 'hall_forty', homeR: 4 });
      },
    },
  ];
  let steps = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const c = clusters[ci];
    const sim = new Sim(100 + ci);
    sim.phase = c.phase;
    sim.player.room = c.room ?? '';
    c.spawn(sim);
    const rnd = makeRng(9 + ci);
    let mountT = -10;
    const T = 180;
    const phases: TimePhase[] = ['dusk', 'night', 'night', 'dawn', 'day', 'dusk'];
    for (let k = 0; k < T * 60; k++) {
      const t = sim.time;
      // scripted player: wander a figure-of-eight through the fight, sprinting and slowing
      const speed = 2 + 5 * (0.5 + 0.5 * Math.sin(t * 0.21)) + (sim.player.mounted ? 5 : 0);
      sim.movePlayer(Math.sin(t * 0.13) * 22, Math.sin(t * 0.26) * 14, speed);
      if (k % 1200 === 0 && c.mountedBias > 0) {
        const m = rnd() < c.mountedBias;
        if (m !== sim.player.mounted) mountT = t;
        sim.player.mounted = m;
      }
      sim.player.concealed = Math.sin(t * 0.05) > 0.8;
      if (c.label !== 'barrow' && k % 1800 === 0 && k > 0) sim.phase = phases[(k / 1800) % phases.length];
      // the player swings at the nearest enemy now and then
      if (k % 25 === 0) {
        let best: Actor | null = null;
        let bd = 4;
        for (const a of sim.actors) {
          if (!a.alive) continue;
          const d = Math.hypot(a.x - sim.player.x, a.z - sim.player.z);
          if (d < bd) {
            bd = d;
            best = a;
          }
        }
        if (best) sim.hit(best, 6, rnd() < 0.2 ? 0.8 : 0.3, rnd() < 0.05);
      }
      sim.step();
      checkFinite(sim);
      checkGroups(sim, sim.player.mounted || t - mountT < 4 ? 3 : 2);
      checkRooms(sim);
      steps++;
    }
    noViolations(sim, c.label);
    for (const s of sim.strikes) archStrikes.set(s.a.def.archetype, (archStrikes.get(s.a.def.archetype) ?? 0) + 1);
    for (const s of sim.shots) archStrikes.set(s.a.def.archetype, (archStrikes.get(s.a.def.archetype) ?? 0) + 1);
    assert.ok(sim.playerHits > 0, `${c.label}: the enemies landed something`);
  }
  for (const arch of ['wolf', 'leopard', 'boar', 'stone', 'raider', 'ghostRider', 'wight', 'wightArcher']) {
    assert.ok((archStrikes.get(arch) ?? 0) > 0, `${arch} attacked during the soak`);
  }
  results.push(`soak: ${steps} steps, ${[...archStrikes].map(([k, v]) => `${k} ${v}`).join(', ')} attacks; no NaN, all telegraphed`);
}

// ------------------------------------------------------------ 2. leash: disengage, run home invulnerable, heal

{
  const sim = new Sim(3);
  const wolves = [0, 1, 2].map((i) => sim.spawn('wolf', i * 2, 0, { group: 'leash_pack', homeR: 8 }));
  sim.player.x = 12;
  sim.player.z = 0;
  for (let k = 0; k < 240; k++) sim.step();
  assert.ok(wolves.every((w) => w.aggro), 'pack engaged');
  sim.hit(wolves[0], 20, 0.3);
  const hurt = wolves[0].hp;
  assert.ok(hurt < wolves[0].maxHp);
  let sawReturn = false;
  let returnInvuln = true;
  for (let k = 0; k < 60 * 40; k++) {
    sim.movePlayer(400, 0, 13);
    sim.step();
    for (const w of wolves) {
      if (w.mem.mode === 3) {
        sawReturn = true;
        if (!w.invulnerable) returnInvuln = false;
      }
      assert.ok(Math.hypot(w.x - w.homeX, w.z - w.homeZ) < w.def.leash + 10, 'never runs far beyond its leash');
    }
    checkFinite(sim);
  }
  assert.ok(sawReturn && returnInvuln, 'leashed wolves return home invulnerable');
  for (const w of wolves) {
    assert.ok(Math.hypot(w.x - w.homeX, w.z - w.homeZ) < 6, `wolf home (${Math.hypot(w.x - w.homeX, w.z - w.homeZ).toFixed(1)} m)`);
    assert.equal(w.hp, w.maxHp, 'healed on arrival');
    assert.ok(!w.invulnerable && !w.aggro, 'reset');
  }
  noViolations(sim, 'leash');
  results.push('leash: pack chased to its leash, ran home invulnerable, healed to full');
}

// ------------------------------------------------------------ 2b. a quarry that gets clean away is given up

{
  const sim = new Sim(31);
  const bars = sim.spawn('ak_bars', 0, 0, { group: 'ledge', homeR: 4 });
  sim.player.x = 6;
  sim.player.z = 0;
  for (let k = 0; k < 180; k++) sim.step();
  assert.ok(bars.aggro, 'the White Leopard engaged');
  // the rider goes over the edge and is a long way off at once; the leopard is well inside its leash
  sim.player.x = 20;
  for (let k = 0; k < 120; k++) sim.step();
  sim.player.x = 160;
  sim.player.z = 90;
  for (let k = 0; k < 60 * 26; k++) {
    sim.step();
    checkFinite(sim);
  }
  assert.ok(Math.hypot(bars.x - bars.homeX, bars.z - bars.homeZ) < 6, `home again (${Math.hypot(bars.x - bars.homeX, bars.z - bars.homeZ).toFixed(1)} m)`);
  assert.ok(!bars.aggro && !bars.invulnerable, 'and no longer hunting');
  results.push('given up: a named beast whose quarry got clean away went home instead of waiting where the chase broke off');
}

// ------------------------------------------------------------ 3. pack etiquette

for (const mounted of [false, true]) {
  const sim = new Sim(mounted ? 5 : 4);
  for (let i = 0; i < 6; i++) sim.spawn('wolf', Math.sin(i) * 9, Math.cos(i) * 9, { group: 'big_pack', homeR: 12 });
  sim.player.mounted = mounted;
  let worst = 0;
  for (let k = 0; k < 60 * 60; k++) {
    const t = sim.time;
    sim.movePlayer(Math.sin(t * 0.4) * 2, Math.cos(t * 0.4) * 2, mounted ? 3 : 1.5);
    sim.step();
    worst = Math.max(worst, checkGroups(sim, mounted ? 3 : 2));
    checkFinite(sim);
  }
  const bites = sim.strikes.length;
  assert.ok(bites > 20, `the pack attacks (${bites})`);
  assert.ok(sim.cues.howl >= 1, 'pack howled');
  assert.equal(worst, mounted ? 3 : 2, 'the limit is reached but never exceeded');
  noViolations(sim, 'pack');
  results.push(`pack of 6 vs ${mounted ? 'rider' : 'walker'}: max ${worst} attacking at once, ${bites} strikes`);
}
{
  // raiders vs a mounted player riding a big loop
  const sim = new Sim(6);
  for (let i = 0; i < 4; i++) sim.spawn('raider', i * 6, 0, { group: 'band', homeR: 14 });
  sim.player.mounted = true;
  sim.player.x = 20;
  let worst = 0;
  let maxTurn = 0;
  const lastHd = new Map<number, number>();
  for (let k = 0; k < 60 * 90; k++) {
    const t = sim.time;
    sim.movePlayer(Math.sin(t * 0.15) * 40, Math.cos(t * 0.15) * 40, 4 + 6 * (0.5 + 0.5 * Math.sin(t * 0.3)));
    sim.step();
    worst = Math.max(worst, checkGroups(sim, 3));
    for (const a of sim.actors) {
      const prev = lastHd.get(a.id);
      const spd = Math.hypot(a.vx, a.vz);
      if (prev !== undefined && spd > 9.5 && a.pose !== 'stagger') maxTurn = Math.max(maxTurn, Math.abs(angleDelta(prev, a.mem.hd)) / DT);
      lastHd.set(a.id, a.mem.hd);
    }
  }
  assert.ok(sim.attacksSeen.get('raider')?.has('lance'), 'lance passes');
  assert.ok(sim.attacksSeen.get('raider')?.has('arrow') || sim.attacksSeen.get('raider')?.has('slash'), 'arrows or sabre');
  assert.ok(maxTurn <= 1.25, `riders turn like horses at a gallop (${maxTurn.toFixed(2)} rad/s)`);
  noViolations(sim, 'raiders');
  results.push(`raiders x4 vs rider: max ${worst} attacking, gallop turn <= ${maxTurn.toFixed(2)} rad/s, moves ${[...(sim.attacksSeen.get('raider') ?? [])].join('/')}`);
}

// ------------------------------------------------------------ 4. reactions: flinch, interrupt, anti-stun-lock

{
  const sim = new Sim(7);
  const w = sim.spawn('wolf', 0, 0, { group: 'r1' });
  w.mem.mode = 2;
  sim.hit(w, 1, 0.3);
  assert.equal(w.pose, 'stagger');
  assert.ok(w.poseDur >= 0.25 && w.poseDur <= 0.5, `light flinch ${w.poseDur}`);
  for (let k = 0; k < 40; k++) sim.step();
  w.pose = 'stalk'; // make sure the second blow lands outside an attack
  w.attack = '';
  sim.hit(w, 1, 0.3);
  assert.equal(w.pose, 'stagger');
  assert.ok(w.superArmor, 'two staggers in 3 s grant super armour');
  for (let k = 0; k < 20; k++) sim.step();
  sim.hit(w, 1, 0.3);
  assert.ok(w.pose !== 'stagger' || w.poseT > 0, 'no third flinch while armoured');
  for (let k = 0; k < 60 * 5; k++) sim.step();
  assert.ok(!w.superArmor, 'armour wears off');

  // a heavy blow interrupts a normal's windup and knocks a small one down
  const w2 = sim.spawn('wolf', 30, 30, { group: 'r2' });
  w2.mem.mode = 2;
  w2.pose = 'windup';
  w2.attack = 'bite';
  w2.poseT = 0.1;
  w2.poseDur = 0.45;
  sim.hit(w2, 1, 0.3);
  assert.equal(w2.pose, 'windup', 'light hits do not break a windup');
  sim.hit(w2, 1, 0.8);
  assert.equal(w2.pose, 'down', 'heavy hit knocks a wolf down');
  // ... but not an elite's
  const gm = sim.spawn('grey_mother', -30, 30, { group: 'r3' });
  gm.mem.mode = 2;
  gm.pose = 'windup';
  gm.attack = 'combo';
  gm.poseT = 0.1;
  gm.poseDur = 0.5;
  sim.hit(gm, 1, 1);
  assert.equal(gm.pose, 'windup', 'elite windups are not interruptible');
  // concealment: wolves see a crouching player only up close
  const sim2 = new Sim(8);
  const w3 = sim2.spawn('wolf', 0, 0, { group: 'r4' });
  sim2.phase = 'night';
  sim2.player.concealed = true;
  sim2.player.x = 8;
  for (let k = 0; k < 120; k++) sim2.step();
  assert.ok(!w3.aggro, 'concealed at 8 m: unseen');
  sim2.player.x = 4;
  for (let k = 0; k < 60; k++) sim2.step();
  assert.ok(w3.aggro, 'concealed at 4 m: seen');
  // a rider breaking a horse or racing cannot answer a blow: nobody starts a fight with him, and a fight in hand is dropped
  const sim3 = new Sim(9);
  const w4 = sim3.spawn('wolf', 0, 0, { group: 'r5' });
  sim3.phase = 'night';
  sim3.player.away = true;
  sim3.player.x = 4;
  for (let k = 0; k < 120; k++) sim3.step();
  assert.ok(!w4.aggro, 'a rider in a minigame is left alone');
  sim3.player.away = false;
  for (let k = 0; k < 60; k++) sim3.step();
  assert.ok(w4.aggro, 'and fought once he is his own man again');
  sim3.player.away = true;
  for (let k = 0; k < 240; k++) sim3.step();
  assert.ok(!w4.aggro, 'a fight in hand is dropped when the minigame takes him');
  results.push('reactions: flinch 0.25-0.5 s, anti-stun-lock armour, heavy interrupts normals only, grass hides');
}

// ------------------------------------------------------------ 4b. boar charge, harness self-check, determinism

{
  const sim = new Sim(17);
  const b = sim.spawn('boar', 0, 0, { group: 'bc' });
  sim.player.x = 7.5; // inside its notice range (0.7 x aggro)
  const seq: string[] = [];
  let recoverLen = 0;
  for (let k = 0; k < 60 * 10; k++) {
    sim.step();
    const tag = `${b.pose}:${b.attack}`;
    if (seq[seq.length - 1] !== tag) seq.push(tag);
    if (b.pose === 'recover' && b.attack === 'charge') recoverLen = Math.max(recoverLen, b.poseDur);
  }
  const s = seq.join(' ');
  assert.ok(s.includes('windup:charge charge:charge recover:charge'), `paw, charge, skid (${s})`);
  assert.ok(recoverLen >= 1.2, 'skid recover >= 1.2 s');
  assert.ok(sim.teles > 0, 'charge line telegraphed');
  noViolations(sim, 'boar');

  // the windup detector really catches an untelegraphed blow
  const bad = new Sim(18);
  const dummy = bad.spawn('wolf', 0, 0, {});
  dummy.pose = 'idle';
  bad.strike(dummy, { kind: 'bite', range: 2, arc: 1, power: 1, knock: 1 });
  assert.equal(bad.violations.length, 1, 'harness flags a strike without windup');

  // same seed, same fight
  const run = (): string => {
    const r = new Sim(42);
    for (let i = 0; i < 4; i++) r.spawn('wolf', i * 3, 8, { group: 'det' });
    r.spawn('raider', -10, -10, { group: 'det_r', homeR: 10 });
    for (let k = 0; k < 60 * 30; k++) {
      r.movePlayer(Math.sin(r.time * 0.5) * 6, Math.cos(r.time * 0.3) * 6, 4);
      r.step();
    }
    return r.actors.map((a) => `${a.x.toFixed(4)},${a.z.toFixed(4)},${a.pose}`).join('|') + `#${r.strikes.length}`;
  };
  assert.equal(run(), run(), 'deterministic through w.rand()');
  results.push('boar: paw (line telegraph) -> charge -> 1.2 s skid; harness self-check; deterministic');
}

// ------------------------------------------------------------ 5. day/night: stone warriors, wights, ghost riders

{
  const sim = new Sim(9);
  const st = sim.spawn('stone', 0, 0, { group: 'st' });
  sim.player.x = 6;
  for (let k = 0; k < 120; k++) sim.step();
  assert.ok(st.pose === 'sleep' && st.invulnerable && !st.aggro, 'a statue by day');
  sim.phase = 'dusk';
  sim.step();
  sim.step();
  assert.ok((st.pose as Pose) === 'special' && st.attack === 'wake' && st.invulnerable && sim.cues.wake === 1, 'wakes at dusk');
  for (let k = 0; k < 60 * 20; k++) {
    sim.movePlayer(6 + Math.sin(sim.time) * 3, Math.cos(sim.time) * 3, 3);
    sim.step();
  }
  assert.ok(st.aggro && !st.invulnerable, 'awake and fighting at dusk');
  assert.ok(sim.strikes.some((s) => s.attack === 'slam' || s.attack === 'sweep'), 'slams / sweeps');
  sim.phase = 'dawn';
  sim.player.x = 60;
  for (let k = 0; k < 60 * 30; k++) sim.step();
  assert.ok(st.pose === 'sleep' && st.invulnerable && Math.hypot(st.x, st.z) < 1.5 && sim.cues.petrify === 1, 'home and stone again at dawn');
  noViolations(sim, 'stone');

  // wights only fight a player in their own room
  const sim2 = new Sim(10);
  const wi = sim2.spawn('wight', 0, 0, { group: 'ante', room: 'antechamber', homeR: 6 });
  sim2.player.room = 'hall_forty';
  sim2.player.x = 2;
  for (let k = 0; k < 120; k++) sim2.step();
  assert.ok(wi.hidden && wi.pose === 'sleep', 'another room: stays in the ground');
  sim2.player.room = 'antechamber';
  sim2.step();
  sim2.step();
  assert.ok((wi.pose as Pose) === 'special' && wi.attack === 'rise' && wi.invulnerable && !wi.hidden, 'rises');
  for (let k = 0; k < 60 * 20; k++) {
    sim2.movePlayer(Math.sin(sim2.time * 0.7) * 9, Math.cos(sim2.time * 0.7) * 9, 4);
    sim2.step();
    checkRooms(sim2);
  }
  assert.ok(sim2.strikes.length > 0, 'wight attacks');
  noViolations(sim2, 'wight');

  // ghost riders: procession on the ridge at night, dissolve at dawn
  const sim3 = new Sim(11, true);
  sim3.phase = 'night';
  sim3.player.x = 0;
  sim3.player.z = 100;
  const host = [0, 1, 2].map((i) => sim3.spawn('ghost', -150 + i * 3, -62, { group: 'ridge_host', homeR: 24 }));
  for (let k = 0; k < 60 * 40; k++) sim3.step();
  for (const g of host) {
    const d = distToPolyline(g.x, g.z, GHOST_PATHS[0]).d;
    assert.ok(d < 12, `ghost rides the ridge line (${d.toFixed(1)} m off)`);
    assert.ok(!g.aggro && Math.hypot(g.vx, g.vz) > 2, 'in procession');
  }
  sim3.phase = 'dawn';
  for (let k = 0; k < 60 * 3; k++) sim3.step();
  assert.ok(host.every((g) => g.mem.despawn === 1 && g.hidden), 'dissolved at dawn (mem.despawn = 1)');
  // the standard-bearer's duel: the line rides on, only his escorts join
  for (const withBek of [false, true]) {
    const sim4 = new Sim(12, true);
    sim4.phase = 'night';
    sim4.player.x = -150;
    sim4.player.z = -48;
    const line = [0, 1, 2].map((i) => sim4.spawn('ghost', -150 + i * 3, -62, { group: 'ridge_host', homeR: 24 }));
    const bek = withBek ? sim4.spawn('ghost_bek', -150, -66, { group: 'ridge_bek', homeR: 6 }) : null;
    let fought = false;
    for (let k = 0; k < 60 * 25; k++) {
      sim4.step();
      if (k > 60 * 3 && line.some((g) => g.aggro)) fought = true;
    }
    if (bek) {
      assert.ok(bek.aggro, 'Kara Bek rides out');
      assert.ok(!fought, 'the line keeps out of his duel');
      assert.equal(sim4.actors.filter((a) => a.group === 'ridge_bek+' && a.aggro).length, 2, 'his two escorts ride with him');
    } else assert.ok(fought, 'without him the line fights');
  }
  // a ghost that gives up the chase fades home: it is never ridden beside, untouchable
  {
    const sim5 = new Sim(13, true);
    sim5.phase = 'night';
    sim5.player.x = -150;
    sim5.player.z = -50;
    const g = sim5.spawn('ghost', -150, -62, { group: 'ridge_host', homeR: 24 });
    for (let k = 0; k < 60 * 4; k++) sim5.step();
    assert.ok(g.aggro, 'the ghost fights');
    sim5.player.x = 120;
    sim5.player.z = 120;
    let faded = false;
    let seenUntouchable = 0;
    for (let k = 0; k < 60 * 24; k++) {
      sim5.step();
      if (g.hidden) faded = true;
      else if (g.invulnerable) seenUntouchable++;
    }
    assert.ok(faded, 'it faded when the rider left');
    assert.ok(seenUntouchable < 30, `seen and untouchable for no more than a moment (${seenUntouchable} steps)`);
    assert.ok(!g.hidden && !g.invulnerable && !g.aggro && g.hp === g.maxHp, 'back on its line, whole and in the open');
  }
  results.push('day/night: balbals wake at dusk and petrify at dawn; wights rise in their own room only; the host rides its ridge and dissolves at dawn');
}

// ------------------------------------------------------------ 6. bosses

/** Steady damage, every `every` seconds, if the boss can take it. */
function dps(sim: Sim, a: Actor, perSec: number, k: number): void {
  if (k % 30 === 0) sim.hit(a, perSec * 0.5, 0.4);
}

{
  // the Storm Walker, fought from the saddle
  const sim = new Sim(12);
  const g = sim.spawn('storm_walker', 0, 0, { group: 'storm' });
  sim.player.mounted = true;
  sim.player.x = 40;
  const phases = new Set<number>();
  let downs = 0;
  let exposedSeen = false;
  let lastPose = '';
  let ang = 0;
  let k = 0;
  for (; k < 60 * 400 && g.alive; k++) {
    ang += DT * 0.35;
    const rad = 15 + 7 * Math.sin(sim.time * 0.23); // in under it and out again
    sim.movePlayer(g.x + Math.sin(ang) * rad, g.z + Math.cos(ang) * rad, 12);
    dps(sim, g, 70, k);
    sim.step();
    checkFinite(sim);
    phases.add(g.phase);
    if (g.pose === 'down' && lastPose !== 'down') downs++;
    if (g.pose === 'down' && g.mem.exposed === 1) exposedSeen = true;
    lastPose = g.pose;
  }
  assert.ok(!g.alive, 'the Storm Walker falls');
  assert.deepEqual([...phases].sort(), [1, 2, 3]);
  assert.equal(downs, 2, 'kneels twice (66%, 33%)');
  assert.ok(exposedSeen, 'mem.exposed while kneeling');
  const moves = sim.attacksSeen.get('giant') ?? new Set();
  for (const m of ['stomp', 'sweep', 'lightning']) assert.ok(moves.has(m), `giant uses ${m}`);
  assert.ok((sim.cues.lightning ?? 0) >= 6 && (sim.cues.stomp ?? 0) >= 1, `lightning and stomp cues ${JSON.stringify(sim.cues)} ${(k / 60).toFixed(0)} s`);
  noViolations(sim, 'storm walker');
  results.push(`Storm Walker: phases 1-2-3, 2 kneels, moves ${[...moves].join('/')} in ${(k / 60).toFixed(0)} s`);
}

{
  // the Guardian of the Vault
  const sim = new Sim(13);
  const g = sim.spawn('tomb_guardian', 0, 0, { group: 'b_guardian', room: 'guardian_vault', homeR: 3 });
  sim.player.room = 'guardian_vault';
  sim.player.x = 9;
  const phases = new Set<number>();
  let k = 0;
  for (; k < 60 * 300 && g.alive; k++) {
    const t = sim.time;
    sim.movePlayer(Math.sin(t * 0.5) * 6, Math.cos(t * 0.5) * 6, 4);
    dps(sim, g, 66, k); // 7000 hp: a ~105 s fight, long enough to see every move
    sim.step();
    checkFinite(sim);
    checkRooms(sim);
    phases.add(g.phase);
  }
  assert.ok(!g.alive, 'the Guardian falls');
  assert.deepEqual([...phases].sort(), [1, 2]);
  assert.equal(sim.summons.filter((s) => s === 'wight').length, 2, 'summons 2 wights once');
  assert.ok(sim.actors.filter((a) => a.def.id === 'wight').every((a) => a.room === 'guardian_vault'), 'adds join the vault');
  const moves = sim.attacksSeen.get('guardian') ?? new Set();
  // two kinds (order 8.3): the shield and the blade, then the charger's gore; he whirls only on one who hugs him
  // in phase 2, which this circling player never does (tests/chapter15.test.ts sees it)
  for (const m of ['shield_bash', 'cleave', 'pillar', 'gore']) assert.ok(moves.has(m), `guardian uses ${m}`);
  noViolations(sim, 'guardian');
  results.push(`Guardian: phases 1-2, 2 wights, moves ${[...moves].join('/')} in ${(k / 60).toFixed(0)} s`);
}

{
  // Altyn Khan: chamber, steppe on horseback, the gallop duel
  const sim = new Sim(14, true);
  const kh = sim.spawn('altyn_khan', GREAT_MOUND.x, GREAT_MOUND.z, { group: 'b_khan', room: 'gold_chamber', homeR: 3 });
  sim.player.room = 'gold_chamber';
  sim.player.x = GREAT_MOUND.x + 8;
  sim.player.z = GREAT_MOUND.z;
  // the chamber is underground: flat floor for phase 1
  sim.real = false;
  let burstSeen = false;
  sim.onFlag = (name) => {
    if (name === 'khan:phase2') {
      // the presentation breaks the mound and moves him outside
      kh.x = kh.homeX = 222;
      kh.z = kh.homeZ = 70;
      kh.room = '';
      sim.player.room = '';
      sim.player.x = 230;
      sim.player.z = 50;
      sim.player.mounted = true;
      sim.real = true;
    }
  };
  const phases = new Set<number>();
  const perPhase = new Map<number, Set<string>>();
  let k = 0;
  let ang = 0;
  let awakenSeen = false;
  for (; k < 60 * 600 && kh.alive; k++) {
    const t = sim.time;
    if (kh.phase === 1) {
      const rad = 3 + 7 * (0.5 + 0.5 * Math.sin(t * 0.4)); // close in, back off
      sim.movePlayer(kh.homeX + Math.sin(t * 0.6) * rad, kh.homeZ + Math.cos(t * 0.6) * rad, 5);
    }
    else if (kh.phase === 2) {
      ang += DT * 0.5;
      sim.movePlayer(kh.x + Math.sin(ang) * 14, kh.z + Math.cos(ang) * 14, 12);
    } else {
      // ride alongside him, then drop back and chase
      const hd = kh.mem.hd;
      const back = Math.sin(t * 0.25) > 0 ? 0 : 16;
      sim.movePlayer(kh.x + Math.cos(hd) * 3.5 - Math.sin(hd) * back, kh.z - Math.sin(hd) * 3.5 - Math.cos(hd) * back, 15);
    }
    if (kh.attack === 'awaken') awakenSeen = true;
    if (kh.attack === 'burst') {
      burstSeen = true;
      assert.ok(kh.invulnerable, 'invulnerable while bursting out');
    }
    dps(sim, kh, kh.phase === 3 ? 60 : 110, k);
    sim.step();
    checkFinite(sim);
    if (kh.phase === 1) checkRooms(sim);
    phases.add(kh.phase);
    let s = perPhase.get(kh.phase);
    if (!s) perPhase.set(kh.phase, (s = new Set()));
    if (kh.attack) s.add(kh.attack);
  }
  assert.ok(!kh.alive, 'the Khan falls');
  assert.ok(awakenSeen && burstSeen, 'awaken and burst specials');
  assert.deepEqual([...phases].sort(), [1, 2, 3]);
  assert.ok(sim.flags.has('khan:phase2') && sim.flags.has('khan:phase3'), 'phase flags set');
  assert.ok(sim.cues.phase3 === 1, 'phase3 cue');
  assert.equal(sim.summons.filter((s) => s === 'wight_gilded').length, 2, 'two wight guards');
  assert.equal(sim.summons.filter((s) => s === 'ghost').length, 2, 'two ghost riders');
  assert.ok(sim.actors.filter((a) => a.def.id === 'ghost').every((a) => a.mem.despawn !== 1), 'bound ghosts do not dissolve by day');
  const want: Record<number, string[]> = { 1: ['combo', 'leap_slam', 'gold_wave'], 2: ['lance', 'volley'], 3: ['parthian'] };
  for (const ph of [1, 2, 3]) for (const m of want[ph]) assert.ok(perPhase.get(ph)?.has(m), `khan phase ${ph} uses ${m} (saw ${[...(perPhase.get(ph) ?? [])]})`);
  noViolations(sim, 'khan');
  results.push(`Altyn Khan: phases 1-2-3 with flags, moves ${[1, 2, 3].map((p) => `${p}:${[...(perPhase.get(p) ?? [])].join('/')}`).join(' ')} in ${(k / 60).toFixed(0)} s`);
}

// ------------------------------------------------------------ 7. the gallop-duel route

{
  // static: the authored loop is rideable
  const surf = newSurface();
  let len = 0;
  let maxSlope = 0;
  for (let i = 0; i < KHAN_ROUTE.length; i++) {
    const a = KHAN_ROUTE[i];
    const b = KHAN_ROUTE[(i + 1) % KHAN_ROUTE.length];
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    len += L;
    const nx = -(b.z - a.z) / L;
    const nz = (b.x - a.x) / L;
    for (let t = 0; t <= L; t += 1) {
      for (const off of [-3, 0, 3]) {
        const x = a.x + ((b.x - a.x) * t) / L + nx * off;
        const z = a.z + ((b.z - a.z) * t) / L + nz * off;
        const s = (zone.slopeAt(x, z) * 180) / Math.PI;
        maxSlope = Math.max(maxSlope, s);
        assert.ok(s < 22, `route slope ${s.toFixed(1)} deg at ${x.toFixed(0)},${z.toFixed(0)}`);
        assert.equal(zone.waterDepthAt(x, z), 0, `route dry at ${x.toFixed(0)},${z.toFixed(0)}`);
        zone.surfaceAt(x, z, surf);
        assert.ok(surf.forest < 0.4, `route clear of forest at ${x.toFixed(0)},${z.toFixed(0)}`);
        assert.ok(Math.abs(x) < HALF - 5 && Math.abs(z) < HALF - 5, 'inside the zone');
      }
    }
  }
  assert.ok(len >= 600, `route lap ${len.toFixed(0)} m`);

  // dynamic: the khan rides it with a rider alongside, on the real ground
  const sim = new Sim(15, true);
  const kh = sim.spawn('altyn_khan', 214, 92, { group: 'duel' });
  kh.phase = 2;
  kh.mounted = true;
  kh.mem.awake = 1;
  kh.mem.sumG = 1;
  kh.invulnerable = false;
  kh.pose = 'idle';
  kh.hp = kh.maxHp * 0.27;
  sim.player.mounted = true;
  sim.player.x = 214;
  sim.player.z = 96;
  let trajSlope = 0;
  const seen = new Set<number>();
  for (let k = 0; k < 60 * 150 && kh.mem.laps < 1; k++) {
    const hd = kh.mem.hd;
    sim.movePlayer(kh.x + Math.cos(hd) * 3.5 + Math.sin(hd) * 1, kh.z - Math.sin(hd) * 3.5 + Math.cos(hd) * 1, 15);
    sim.step();
    checkFinite(sim);
    if (kh.phase === 3) {
      seen.add(kh.mem.wp);
      trajSlope = Math.max(trajSlope, (zone.slopeAt(kh.x, kh.z) * 180) / Math.PI);
    }
  }
  assert.equal(kh.phase, 3, 'entered phase 3');
  assert.ok(kh.mem.laps >= 1, `completed a lap (waypoints seen ${seen.size}/${KHAN_ROUTE.length})`);
  assert.equal(seen.size, KHAN_ROUTE.length, 'every waypoint visited');
  assert.ok(trajSlope < 22, `ridden line stays under 22 deg (max ${trajSlope.toFixed(1)})`);
  assert.ok((sim.attacksSeen.get('khan') ?? new Set()).has('side_slash'), 'side slashes at the rider alongside');
  // rubber-banding: a rider left behind slows him below a canter (0.56 of 13 m/s), overtaking speeds him up
  for (let k = 0; k < 60 * 12; k++) {
    sim.player.vx = 0;
    sim.player.vz = 0;
    sim.player.speed = 0;
    sim.step();
  }
  assert.ok(Math.abs(kh.mem.band - 0.56) < 0.03, `waits for a straggler (band ${kh.mem.band.toFixed(2)})`);
  assert.ok(kh.def.speed * kh.mem.band < 8.6, 'a straggler at a canter (8.6 m/s) closes on him');
  for (let k = 0; k < 60 * 6; k++) {
    const hd = kh.mem.hd;
    sim.movePlayer(kh.x + Math.sin(hd) * 8, kh.z + Math.cos(hd) * 8, 40);
    sim.step();
  }
  assert.ok(kh.mem.band > 1.05, `pushes when overtaken (band ${kh.mem.band.toFixed(2)})`);
  noViolations(sim, 'duel');
  results.push(`khan route: ${KHAN_ROUTE.length} waypoints, ${len.toFixed(0)} m, authored max slope ${maxSlope.toFixed(1)} deg, ridden max ${trajSlope.toFixed(1)} deg; rubber band 0.56..1.1`);
}

// ------------------------------------------------------------ 8. brain cost

{
  const sim = new Sim(16);
  for (let i = 0; i < 40; i++) {
    const ids = ['wolf', 'raider', 'stone', 'leopard', 'boar'];
    sim.spawn(ids[i % ids.length], Math.sin(i) * 25, Math.cos(i) * 25, { group: `g${i % 8}`, homeR: 10 });
  }
  sim.phase = 'night';
  for (let k = 0; k < 600; k++) {
    sim.movePlayer(Math.sin(sim.time * 0.3) * 15, 0, 5);
    sim.step();
  }
  const t0 = performance.now();
  const N = 1200;
  for (let k = 0; k < N; k++) {
    sim.movePlayer(Math.sin(sim.time * 0.3) * 15, 0, 5);
    sim.step();
  }
  const ms = (performance.now() - t0) / N;
  assert.ok(ms < 1.5, `40 brains step in ${ms.toFixed(3)} ms`);
  results.push(`40 mixed brains (incl. fake world): ${ms.toFixed(3)} ms per step`);
}

console.log('ai brains:');
for (const r of results) console.log('  ok  ' + r);

// the herd and critters
await import('./ai-herd.test.ts');
