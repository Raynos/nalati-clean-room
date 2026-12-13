// Shared machinery for the enemy brains: pose bookkeeping, steering, the
// per-group attack-token blackboard, hit reactions, and reusable spec objects
// so a step allocates nothing.
//
// Spec objects handed to AiWorld (strike / shoot / telegraph) are REUSED
// scratch objects: the presentation must copy any field it wants to keep.

import { angleDelta, clamp, wrapAngle } from '../../core/math.ts';
import type { Actor, AiWorld, HitEvent, Pose, ShotSpec, StrikeSpec, TelegraphSpec } from './types.ts';
import { FIGHT_BODY, TELL_MIN, staggerSecs } from '../fight-body.ts';

export const TAU = Math.PI * 2;

// ------------------------------------------------------------ modes

/** a.mem.mode values shared by every brain. */
export const MODE = {
  idle: 0, // dormant, grazing, wandering, patrolling
  alert: 1, // noticed the player, about to engage
  combat: 2,
  ret: 3, // leashed: running home, invulnerable
  flee: 4, // broke and ran (wolves at low hp)
} as const;

/** Poses that count as "attacking the player" for the group etiquette. */
export function isAttackPose(p: Pose): boolean {
  return p === 'windup' || p === 'strike' || p === 'charge' || p === 'leap' || p === 'aim';
}

/** Poses run by an action handler rather than the decision logic. */
export function isBusy(p: Pose): boolean {
  return (
    p === 'windup' || p === 'strike' || p === 'recover' || p === 'charge' || p === 'leap' || p === 'aim' ||
    p === 'special' || p === 'howl' || p === 'alert' || p === 'block' || p === 'stagger' || p === 'down'
  );
}

// ------------------------------------------------------------ small helpers

export const rr = (w: AiWorld, a: number, b: number): number => a + (b - a) * w.rand();
/** Stable 0..1 per actor (slot angles, file order). */
export const idHash = (a: Actor, salt = 0): number => {
  const v = Math.sin((a.id + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Set an action pose (resets the clock). */
export function setPose(a: Actor, p: Pose, dur = 0, attack = ''): void {
  a.pose = p;
  a.poseT = 0;
  a.poseDur = dur;
  a.attack = attack;
  // the wrapper turns this into prevT = -1 on the next step, so at(0) fires
  // exactly once, on the pose's first full step
  a.mem.fresh = 1;
}

/** Set a looping locomotion pose without restarting its clock. */
export function loco(a: Actor, p: Pose): void {
  if (a.pose !== p || a.attack !== '') setPose(a, p, 0, '');
}

/** True on the frame the pose clock crosses t (t = 0 fires on the first frame). */
export function at(a: Actor, t: number): boolean {
  return a.mem.prevT < t && a.poseT >= t;
}

export const poseDone = (a: Actor): boolean => a.poseDur > 0 && a.poseT >= a.poseDur;

/** Scratch result of rel(). */
export const R = { dx: 0, dz: 0, d: 0, yaw: 0 };
/** Vector from the actor to a point. */
export function rel(a: Actor, x: number, z: number): number {
  R.dx = x - a.x;
  R.dz = z - a.z;
  R.d = Math.hypot(R.dx, R.dz);
  R.yaw = Math.atan2(R.dx, R.dz);
  return R.d;
}
export const distTo = (a: Actor, x: number, z: number): number => Math.hypot(x - a.x, z - a.z);
export const yawTo = (a: Actor, x: number, z: number): number => Math.atan2(x - a.x, z - a.z);
export const homeDist = (a: Actor): number => Math.hypot(a.x - a.homeX, a.z - a.homeZ);
export const pDist = (a: Actor, w: AiWorld): number => Math.hypot(w.player.x - a.x, w.player.z - a.z);
export const pYaw = (a: Actor, w: AiWorld): number => Math.atan2(w.player.x - a.x, w.player.z - a.z);

/** Face the player (or a point). */
export function face(a: Actor, yaw: number, rate?: number): void {
  a.faceYaw = wrapAngle(yaw);
  if (rate !== undefined) a.turnRate = rate;
}

export function stop(a: Actor): void {
  a.vx = 0;
  a.vz = 0;
}

/** Can the actor engage the player at all (alive, same room)? */
export function canEngage(a: Actor, w: AiWorld): boolean {
  return w.player.alive && !w.player.away && w.player.room === a.room;
}

/** Notice the player within `range`; inside tall grass only within `concealed`. */
export function senses(a: Actor, w: AiWorld, range: number, concealed = 5): boolean {
  if (!canEngage(a, w)) return false;
  const r = w.player.concealed ? Math.min(range, concealed) : range;
  return pDist(a, w) < r;
}

/** Predicted player position `t` seconds ahead, into P. */
export const P = { x: 0, z: 0 };
export function predict(w: AiWorld, t: number): void {
  P.x = w.player.x + w.player.vx * t;
  P.z = w.player.z + w.player.vz * t;
}

// ------------------------------------------------------------ steering

const PROBE_OFFS = [0.45, 0.9, 1.35, 1.8, 2.4];

/** Walk/run along `yaw` at `speed`, sliding round blocked ground. */
export function steer(a: Actor, w: AiWorld, yaw: number, speed: number, faceMove = true): void {
  let y = yaw;
  if (speed > 0.05) {
    const probe = clamp(speed * 0.45, 1.2, 4);
    if (w.blocked(a.x + Math.sin(y) * probe, a.z + Math.cos(y) * probe)) {
      const side = a.mem.side || 1;
      let found = false;
      for (let i = 0; i < PROBE_OFFS.length && !found; i++) {
        for (let k = 0; k < 2; k++) {
          const s = k === 0 ? side : -side;
          const y2 = yaw + PROBE_OFFS[i] * s;
          if (!w.blocked(a.x + Math.sin(y2) * probe, a.z + Math.cos(y2) * probe)) {
            y = y2;
            a.mem.side = s;
            found = true;
            break;
          }
        }
      }
      if (!found) speed = 0;
    }
  }
  a.vx = Math.sin(y) * speed;
  a.vz = Math.cos(y) * speed;
  if (faceMove && speed > 0.05) a.faceYaw = wrapAngle(y);
}

/** Walk/run toward a point; returns the remaining distance. */
export function goTo(a: Actor, w: AiWorld, x: number, z: number, speed: number, faceMove = true): number {
  const d = rel(a, x, z);
  if (d < 0.05) {
    stop(a);
    return d;
  }
  steer(a, w, R.yaw, Math.min(speed, d * 2.5), faceMove);
  return d;
}

/**
 * How far out a fight on the surface rides, m (the zone runs to 246 and its edge is a wall: Kara Bek and the rider
 * were pressed together against it at -243, 0.91 m through each other, QA B). A rider's marks are held inside it.
 */
export const FIGHT_EDGE = 238;

/** Horse turn rate at a speed: ~2.2 rad/s at a walk down to ~0.9 at a gallop. */
export function horseTurn(speed: number): number {
  return 2.2 - 1.3 * clamp((speed - 2) / 9, 0, 1);
}

/**
 * Ride toward a point by turning, never strafing. Keeps its own heading in
 * mem.hd and speed in mem.spd (accelerates ~5 m/s^2).
 */
export function ride(a: Actor, w: AiWorld, x: number, z: number, speed: number, dt: number, accel = 5): void {
  const m = a.mem;
  // a mark past the fight's edge is taken at the edge (a ring or a wheel round a rider near it)
  // (not a boss: the Khan's gold horse takes his own line across the zone)
  if (a.room === '' && a.def.tier !== 'boss') {
    x = clamp(x, -FIGHT_EDGE, FIGHT_EDGE);
    z = clamp(z, -FIGHT_EDGE, FIGHT_EDGE);
  }
  const spd = m.spd + clamp(speed - m.spd, -accel * 1.6 * dt, accel * dt);
  m.spd = spd;
  const rate = horseTurn(spd);
  const to = Math.atan2(x - a.x, z - a.z);
  let want = to;
  const probe = clamp(spd * 0.7, 2, 9);
  const open = (yaw: number): boolean =>
    !w.blocked(a.x + Math.sin(yaw) * probe, a.z + Math.cos(yaw) * probe) && !w.blocked(a.x + Math.sin(yaw) * probe * 0.5, a.z + Math.cos(yaw) * probe * 0.5);
  // The way to the mark is shut: go round. Pick the side with the nearer opening and keep to it until the
  // straight line has been clear for a second, taking the first open heading on that side. (Turning away from
  // a bank and straight back at the mark the moment the nose was clear held a rider against a 20 m bank for good.)
  if (!open(to)) m.roundT = w.time + 1;
  if (w.time < (m.roundT || 0)) {
    if (!m.roundS) {
      let l = 9;
      let r = 9;
      for (let k = 1; k <= 8; k++) {
        if (r === 9 && open(to + k * 0.35)) r = k;
        if (l === 9 && open(to - k * 0.35)) l = k;
      }
      m.roundS = l < r ? -1 : r < l ? 1 : m.side || 1;
    }
    let found = false;
    for (let k = 0; k <= 8 && !found; k++) {
      const yaw = to + m.roundS * k * 0.35;
      if (open(yaw)) {
        want = yaw;
        found = true;
      }
    }
    if (!found) {
      // shut in on this side: try the other way round
      m.roundS = -m.roundS;
      want = m.hd + 1.5 * m.roundS;
    }
  } else m.roundS = 0;
  // and never ride the nose into a bank while coming about
  if (w.blocked(a.x + Math.sin(m.hd) * probe, a.z + Math.cos(m.hd) * probe) && Math.abs(angleDelta(m.hd, want)) < 0.2) {
    want = m.hd + 1.5 * (m.roundS || m.side || 1);
  }
  const turn = clamp(angleDelta(m.hd, want), -rate * dt, rate * dt);
  m.hd = wrapAngle(m.hd + turn);
  a.vx = Math.sin(m.hd) * spd;
  a.vz = Math.cos(m.hd) * spd;
  a.faceYaw = m.hd;
  a.turnRate = rate * 1.6;
}

/** Keep going along the current heading (riders mid-move). */
export function rideOn(a: Actor, speed: number, dt: number, turnToward?: number): void {
  const m = a.mem;
  m.spd += clamp(speed - m.spd, -8 * dt, 5 * dt);
  // run on past the fight's edge, heading out: he comes about for the middle (a pass carried on at a gallop)
  if (turnToward === undefined && a.room === '' && a.def.tier !== 'boss' && (Math.abs(a.x) > FIGHT_EDGE || Math.abs(a.z) > FIGHT_EDGE) && Math.sin(m.hd) * a.x + Math.cos(m.hd) * a.z > 0) {
    turnToward = Math.atan2(-a.x, -a.z);
  }
  if (turnToward !== undefined) {
    const rate = horseTurn(m.spd);
    m.hd = wrapAngle(m.hd + clamp(angleDelta(m.hd, turnToward), -rate * dt, rate * dt));
  }
  a.vx = Math.sin(m.hd) * m.spd;
  a.vz = Math.cos(m.hd) * m.spd;
  a.faceYaw = m.hd;
  a.turnRate = horseTurn(m.spd) * 1.6;
}

/** Keep an actor inside radius `r` of home (rooms, arenas). */
export function confine(a: Actor, r: number): void {
  const dx = a.x - a.homeX;
  const dz = a.z - a.homeZ;
  const d = Math.hypot(dx, dz);
  if (d < r - 1.2 || d < 1e-6) return;
  const nx = dx / d;
  const nz = dz / d;
  const out = a.vx * nx + a.vz * nz;
  // fade the outward component to zero at the wall, push back beyond it
  const k = clamp((d - (r - 1.2)) / 1.2, 0, 1);
  if (out > 0) {
    a.vx -= nx * out * k;
    a.vz -= nz * out * k;
  }
  if (d > r - 0.3) {
    const push = (d - (r - 0.3)) * 4 + 0.5;
    a.vx -= nx * push;
    a.vz -= nz * push;
  }
}

/** Separation from nearby allies (circling packs). */
const nearBuf: Actor[] = [];
export function separate(a: Actor, w: AiWorld, radius: number, gain: number): void {
  const n = w.near(a, radius, nearBuf);
  for (let i = 0; i < n; i++) {
    const o = nearBuf[i];
    if (o === a) continue;
    const dx = a.x - o.x;
    const dz = a.z - o.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-3 || d >= radius) continue;
    const k = ((radius - d) / radius) * gain;
    a.vx += (dx / d) * k;
    a.vz += (dz / d) * k;
  }
  for (let i = 0; i < n; i++) nearBuf[i] = undefined as unknown as Actor;
}

/** Visit same-group allies within radius (wake the pack). */
export function eachAlly(a: Actor, w: AiWorld, radius: number, fn: (o: Actor, w: AiWorld, src: Actor) => void): void {
  const n = w.near(a, radius, nearBuf);
  for (let i = 0; i < n; i++) {
    const o = nearBuf[i];
    if (o !== a && o.group === a.group) fn(o, w, a);
  }
  for (let i = 0; i < n; i++) nearBuf[i] = undefined as unknown as Actor;
}

// ------------------------------------------------------------ the group blackboard

const SLOTS = 8;
export interface Board {
  ids: Int32Array;
  stamps: Float64Array;
  /** Last time the pack howled / was alarmed. */
  howlT: number;
  alarmT: number;
  alarmX: number;
  alarmZ: number;
  lastCombatT: number;
  /** Grey Mother's rally: faster cadence until this time. */
  buffUntil: number;
  /** Actor id currently fleeing (one per pack), -1 none. */
  fleeing: number;
  /** Next file slot for processions. */
  slotN: number;
}
const boards = new Map<string, Board>();

export function board(group: string): Board {
  let b = boards.get(group);
  if (!b) {
    b = {
      ids: new Int32Array(SLOTS).fill(-1),
      stamps: new Float64Array(SLOTS),
      howlT: -1e9,
      alarmT: -1e9,
      alarmX: 0,
      alarmZ: 0,
      lastCombatT: -1e9,
      buffUntil: -1e9,
      fleeing: -1,
      slotN: 0,
    };
    boards.set(group, b);
  }
  return b;
}

// ------------------------------------------------------------ attack turns

/**
 * Attack turns (order 3.3, V2-PLAN 5 "Fair first"): one set of turns shared by every group near the player, not one
 * a group, so a wolf pack and a yearling band beside it cannot both be at him at once. A turn is held from the windup
 * to the blow, and while a shot is in the air. Bosses (mem.solo) take no turn.
 */
const turns = { ids: new Int32Array(SLOTS).fill(-1), stamps: new Float64Array(SLOTS) };

/** Forget every blackboard and every turn (zone reload, tests). */
export function resetBoards(): void {
  boards.clear();
  turns.ids.fill(-1);
}

/** The level below which one enemy attacks at a time. */
export const FAIR_LEVEL = 4;
/** The shortest windup below FAIR_LEVEL, s (wolves wound up for 0.4 to 0.6 s: V2-PLAN Appendix A2). */
export const FAIR_WINDUP = 0.7;

/** How many enemies, of every group, may attack the player at once: one below level 4, else 3 mounted and 2 on foot. */
export const attackLimit = (w: AiWorld): number => ((w.player.level ?? FAIR_LEVEL) < FAIR_LEVEL ? 1 : w.player.mounted ? 3 : 2);

export function holdsToken(a: Actor): boolean {
  for (let i = 0; i < SLOTS; i++) if (turns.ids[i] === a.id) return true;
  return false;
}

/** Ask for an attack turn. Holders keep theirs (call again freely). */
export function takeToken(a: Actor, w: AiWorld): boolean {
  const b = turns;
  let count = 0;
  let free = -1;
  for (let i = 0; i < SLOTS; i++) {
    if (b.ids[i] === a.id) {
      b.stamps[i] = w.time;
      return true;
    }
    if (b.ids[i] >= 0 && w.time - b.stamps[i] > 0.3) b.ids[i] = -1; // stale: dead or despawned
    if (b.ids[i] >= 0) count++;
    else if (free < 0) free = i;
  }
  if (count >= attackLimit(w) || free < 0) return false;
  b.ids[free] = a.id;
  b.stamps[free] = w.time;
  return true;
}

export function refreshToken(a: Actor, w: AiWorld): void {
  for (let i = 0; i < SLOTS; i++) if (turns.ids[i] === a.id) turns.stamps[i] = w.time;
}

export function dropToken(a: Actor): void {
  for (let i = 0; i < SLOTS; i++) if (turns.ids[i] === a.id) turns.ids[i] = -1;
}

/**
 * Start an attack pose (windup / aim / charge) after taking the group token.
 * Bosses (mem.solo) skip tokens. Returns false when the group is busy.
 */
export function begin(a: Actor, w: AiWorld, p: Pose, dur: number, attack: string): boolean {
  if (!a.mem.solo && !takeToken(a, w)) return false;
  setPose(a, p, p === 'windup' ? tellSecs(a, w, dur) : dur, attack);
  return true;
}

/**
 * A windup's length as the foe shows it (orders 4.9, 4.9a): no foe but a boss winds up for less than TELL_MIN, and
 * below level 4 (fair first) none for less than FAIR_WINDUP, so every blow is seen over the grass and can be answered.
 */
export function tellSecs(a: Actor, w: AiWorld, dur: number): number {
  if (a.def.tier === 'boss') return dur;
  if (!a.mem.solo && (w.player.level ?? FAIR_LEVEL) < FAIR_LEVEL) return Math.max(dur, FAIR_WINDUP);
  return Math.max(dur, TELL_MIN);
}

/** Into a windup that is not a fresh turn (a run-in ending in a bite, a combo's next blow): its tell as begin()'s. */
export function windup(a: Actor, w: AiWorld, dur: number, attack: string): void {
  setPose(a, 'windup', tellSecs(a, w, dur), attack);
}

// ------------------------------------------------------------ attacks

const SK: StrikeSpec = { kind: 'bite', range: 0, arc: 0, power: 0, knock: 0 };
/** Melee arc in front of the actor. */
export function strike(
  a: Actor, w: AiWorld, kind: StrikeSpec['kind'], range: number, arc: number, power: number, knock: number, unhorse = false,
): boolean {
  SK.kind = kind;
  SK.range = range;
  SK.arc = arc;
  SK.power = power;
  SK.knock = knock;
  SK.atX = undefined;
  SK.atZ = undefined;
  SK.radius = undefined;
  SK.unhorse = unhorse;
  return w.strike(a, SK);
}

/** Circle hit at a world point. */
export function strikeAt(
  a: Actor, w: AiWorld, kind: StrikeSpec['kind'], x: number, z: number, radius: number, power: number, knock: number, unhorse = false,
): boolean {
  SK.kind = kind;
  SK.range = radius;
  SK.arc = TAU;
  SK.power = power;
  SK.knock = knock;
  SK.atX = x;
  SK.atZ = z;
  SK.radius = radius;
  SK.unhorse = unhorse;
  return w.strike(a, SK);
}

/**
 * A line hit (gold wave) as up to `n` circles of radius width/2 along it.
 * Stops at the first hit, so it lands at most once.
 */
export function strikeLine(
  a: Actor, w: AiWorld, kind: StrikeSpec['kind'], x0: number, z0: number, yaw: number, len: number, width: number,
  power: number, knock: number, from = 0, to = 1, unhorse = false,
): boolean {
  const r = width * 0.5 + 0.2;
  const n = Math.max(1, Math.ceil(len / (r * 1.6)));
  const sx = Math.sin(yaw);
  const sz = Math.cos(yaw);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    if (t < from || t >= to) continue;
    if (strikeAt(a, w, kind, x0 + sx * len * t, z0 + sz * len * t, r, power, knock, unhorse)) return true;
  }
  return false;
}

const SH: ShotSpec = { kind: 'arrow', speed: 30, power: 1, fromY: 1.5, aimX: 0, aimY: 0, aimZ: 0, gravity: 0 };
export function shoot(
  a: Actor, w: AiWorld, kind: ShotSpec['kind'], speed: number, power: number, fromY: number,
  x: number, y: number, z: number, gravity: number, radius = 0,
): void {
  SH.kind = kind;
  SH.speed = speed;
  SH.power = power;
  SH.fromY = fromY;
  SH.aimX = x;
  SH.aimY = y;
  SH.aimZ = z;
  SH.gravity = gravity;
  SH.radius = radius;
  w.shoot(a, SH);
  // the turn is kept while the shot is in the air (encounters.ts stamps it each step it flies; brains.ts post)
  a.mem.shotT = w.time;
}

/** Shoot at the player, leading by `lead` (0..1) of the flight time, with spread in metres. */
export function shootAtPlayer(
  a: Actor, w: AiWorld, kind: ShotSpec['kind'], speed: number, power: number, fromY: number, gravity: number,
  lead: number, spread: number, radius = 0,
): void {
  const p = w.player;
  const t = pDist(a, w) / speed;
  const x = p.x + p.vx * t * lead + (w.rand() - 0.5) * 2 * spread;
  const z = p.z + p.vz * t * lead + (w.rand() - 0.5) * 2 * spread;
  shoot(a, w, kind, speed, power, fromY, x, p.y + 1.1, z, gravity, radius);
}

const TG: TelegraphSpec = { shape: 'circle', x: 0, z: 0, yaw: 0, size: 1, width: 1, dur: 1 };
export function telegraph(
  a: Actor, w: AiWorld, shape: TelegraphSpec['shape'], x: number, z: number, yaw: number, size: number, width: number,
  dur: number, follow = false,
): void {
  TG.shape = shape;
  TG.x = x;
  TG.z = z;
  TG.yaw = yaw;
  TG.size = size;
  TG.width = width;
  TG.dur = dur;
  TG.follow = follow;
  w.telegraph(a, TG);
}

// ------------------------------------------------------------ hit reactions

/** Small enough to be knocked flat by a heavy blow. */
export function isSmall(a: Actor): boolean {
  const t = a.def.archetype;
  return (t === 'wolf' || t === 'leopard' || t === 'wight' || t === 'wightArcher') && a.def.tier !== 'elite' && a.def.tier !== 'boss';
}

/**
 * The common reaction to a hit: flinch, interrupt, knock down, with the
 * anti-stun-lock rule (two staggers in 3 s grant ~2 s of super armour).
 */
export function react(a: Actor, w: AiWorld, h: HitEvent): void {
  const m = a.mem;
  m.provoked = 1;
  m.hitT = w.time;
  if (a.invulnerable || a.superArmor || a.def.tier === 'boss') return;
  const p = a.pose;
  if (p === 'block' && h.force < 0.7) return; // the shield / blade takes it (presentation reduces damage)
  const strongOk = a.def.tier !== 'elite';
  // a heavy cut breaks a small beast's bite already begun: the wolf's lunge goes down before its teeth meet, its snap mid-bite
  const bite = (p === 'strike' || p === 'leap') && h.force >= FIGHT_BODY.heavy && strongOk && isSmall(a);
  if (!bite && (p === 'stagger' || p === 'down' || p === 'strike' || p === 'charge' || p === 'leap' || p === 'special' || p === 'howl')) return;
  if (p === 'windup' || p === 'aim') {
    if (!(h.force >= 0.7 && strongOk)) return; // light hits never break a telegraphed move
  }
  const heavy = h.force >= FIGHT_BODY.heavy;
  // the fighting body's one stagger and knock-down (src/game/fight-body.ts, 7.10): the player's are the same
  const flat = heavy && isSmall(a) && !a.mounted;
  dropToken(a);
  setPose(a, flat ? 'down' : 'stagger', flat ? FIGHT_BODY.downSecs : staggerSecs(h.force, h.ambush), a.attack);
  // knock-back direction, stored for the stagger slide
  const d = Math.hypot(a.x - h.fromX, a.z - h.fromZ) || 1;
  m.kbx = ((a.x - h.fromX) / d) * (heavy ? 4 : 2);
  m.kbz = ((a.z - h.fromZ) / d) * (heavy ? 4 : 2);
  m.stg2 = m.stg1;
  m.stg1 = w.time;
  if (m.stg1 - m.stg2 < 3) {
    m.armorUntil = w.time + a.poseDur + 2;
    a.superArmor = true;
  }
}

// ------------------------------------------------------------ archetype plumbing

/** One archetype's behaviour. The wrapper in brains.ts does the shared work. */
export interface Arch {
  /** Base super armour (stone warriors, bosses). */
  armor: boolean;
  /** Default turn rate, rad/s. */
  turn: number;
  /** Bosses: no leash, no tokens, never stagger. */
  boss: boolean;
  /** Radius the actor may use around home inside a room / arena (0 = homeR). */
  arena: number;
  /** Handles the 'down' pose itself (the Storm Walker's kneel). */
  ownsDown?: boolean;
  init(a: Actor, w: AiWorld): void;
  think(a: Actor, w: AiWorld, dt: number): void;
  /** Extra reaction after the common one. */
  hit?(a: Actor, w: AiWorld, h: HitEvent): void;
}

/** Set a mem key only if it is missing (init must not clobber summon setup). */
/**
 * The named mend a quarter of what was cut from them when the fight breaks off, once: mem.mended stays set until
 * they are struck again, so a fall, a walk home and a respawn do not each close another quarter (a Guardian left
 * at 3,042 came back at 4,774, not 4,032).
 */
export function mend(a: Actor): void {
  if (a.mem.mended === 1) return;
  a.hp += (a.maxHp - a.hp) * 0.25;
  a.mem.mended = 1;
}

export function fill(m: Record<string, number>, key: string, v: number): void {
  if (m[key] === undefined || Number.isNaN(m[key])) m[key] = v;
}

/** Bring in an add that joins `group` and engages at once. */
export function summonAdd(a: Actor, w: AiWorld, id: string, x: number, z: number, group: string, bound = 0): Actor | null {
  const s = w.summon(id, x, z);
  if (!s) return null;
  s.group = group;
  s.room = a.room;
  s.mem.provoked = 1;
  s.mem.bound = bound;
  return s;
}
