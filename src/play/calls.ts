// The five calls (order 5.4; V2-PLAN 6, "Calls"). V1's happenings become calls for riders: each puts up a sign seen
// or heard from three hundred metres, asks its own thing of the rider, and leaves a result the valley keeps for a
// day of the clock (logic.keep, under `call:<quest id>`). No three.js and no page: the views read `sign` and the
// call's own things (the stampede's front, the caravan, the foals, the column) and draw them; the game asks
// Happenings when a call goes up and gives it here (start), then steps it each frame (update).
//
//   Wolves at the Flock       stay between the wolves and the sheep: a wolf in the flock with no rider by it
//                             takes a lamb (one each). Drive the four off. Kept: 'whole', or 'short:<lambs>'.
//   Stampede                  turn the wild herd before the escarpment: ride at its front on the brink's side,
//                             at a canter or more, and it turns. Kept: 'turned', or 'over' (horses lost).
//   Ambush on the Kings Road  keep the camels moving and meet the raiders: the caravan walks only with a rider by
//                             it and no raider at its head, and a raider who reaches it unmet robs it.
//                             Kept: 'through', or 'robbed'.
//   Storm Front               bring the foals in ahead of the weather: a foal follows a rider in the saddle who
//                             comes near, and is in at the Horse-Master's yurt. Kept: 'in', or 'out:<foals>'.
//   Procession of the Dead    shadow the host by night, unseen: keep within sight of its head, never in its eyes.
//                             Kept: 'followed', or 'seen', or 'lost' (it was not followed).
//   The Storm Walker          the sixth (order 8.7), after the Khan: he walks again on Tengri's Table at 20, in his
//                             weather, and the valley's riders gather round him; bring him down in passes (his kill
//                             finishes the quest, as the wolves'). Kept: 'felled', or 'walked' (he walked off).
//
// A call answered well sets its quest's flag (`call:<id>:won`), which finishes the quest; the wolves' quest is
// finished by its kills. A call that runs out of time, or is failed, keeps its bad result and its quest goes.

import { angleDelta, clamp, wrapAngle } from '../core/math.ts';
import type { Logic } from '../game/logic.ts';
import { ARCADE } from '../game/pressure.ts';
import { getPoi } from '../world/layout.ts';

/** A sign is seen or heard this far (5.4: three hundred metres). */
export const SIGN_RANGE = 300;

export type SignKind = 'horn' | 'dust' | 'smoke' | 'birds';
/** What the views draw and the sound plays: where, what, how tall it stands (m), and how far it carries. */
export interface CallSign {
  id: string;
  kind: SignKind;
  x: number;
  z: number;
  /** its top over the ground, m: tall enough to stand over the land between at SIGN_RANGE */
  top: number;
  range: number;
}

export interface CallRider {
  x: number;
  z: number;
  /** m/s */
  speed: number;
  mounted: boolean;
}

export interface CallsHost {
  /** The live enemies of a spawn group, where they are. */
  foes(group: string): ReadonlyArray<{ x: number; z: number }>;
  /** A call's end, for the screen and the sound: its id, whether it was answered well, and what is kept. */
  ended?(id: string, won: boolean, kept: string): void;
}

interface P { x: number; z: number }
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const poi = (id: string): P => {
  const p = getPoi(id);
  return { x: p.x, z: p.z };
};

/** Each call's sign and numbers. */
export const CALL = {
  wolves: { sign: 'horn' as SignKind, top: 0, flockR: 7, guardR: 12, lambEvery: 8 },
  stampede: {
    sign: 'dust' as SignKind, top: 24,
    /** the herd's front starts here and runs for the brink of the escarpment */
    from: { x: 206, z: -196 }, brink: { x: 186, z: -84 },
    /** it quickens from a nervous trot to a run over `ramp` seconds */
    slow: 3, fast: 8, ramp: 40,
    /** a rider this near its front, not behind it, in the saddle at this pace or more, turns it this fast */
    turnR: 16, turnSpeed: 6, turnRate: (40 * Math.PI) / 180,
    /** over the brink within this; turned when headed away from the brink this long */
    overR: 12, turnedFor: 3,
  },
  caravan: {
    sign: 'smoke' as SignKind, top: 40,
    road: [{ x: 92, z: -5 }, { x: 142, z: 4 }, { x: 198, z: -3 }] as P[],
    pace: 1.6, escortR: 30, blockR: 18, robR: 6, meetR: 20,
  },
  storm: {
    sign: 'horn' as SignKind, top: 0, foals: 5, scatter: 34, followR: 10, followGap: 4, followMax: 9, inR: 12,
  },
  /** the sixth (order 8.7): the Storm Walker on the Table; the horn gathers the riders, and he stands in his weather */
  walker: { sign: 'horn' as SignKind, top: 0 },
  procession: {
    sign: 'birds' as SignKind, top: 30,
    path: [{ x: 150, z: -102 }, { x: 176, z: -92 }, { x: 198, z: -3 }, { x: 142, z: 4 }, { x: 122, z: 52 }, { x: 132, z: 80 }] as P[],
    pace: 2.5, members: 6, gap: 4,
    /** following: within this of the head. Seen: within `nearR` of any of them, or ahead of the head inside its gaze */
    followR: 70, nearR: 15, gazeR: 40, gaze: (35 * Math.PI) / 180, need: 0.6,
  },
};

/**
 * The riding calls as arcade games (Jake's play, 2026-12-15: "its mostly all the horse riding based quests that need
 * to be arcadey"), on with ARCADE.on (pressure.ts). Judged by bad riders in tests/arcade-calls.test.ts.
 *  - The stampede baulks at the escarpment: its front slows to a stand `baulk` m short of going over, and goes over
 *    only when the call's time is out. A rider in the saddle within `turnR` m of its front, from any side, at any
 *    pace over a walk, turns it at `turnRate`; turned once headed away `turnedFor` s.
 *  - The caravan walks at `pace` with a rider within `escortR` m, through raiders (none stops it); a raider robs it
 *    only with no rider within `meetR` m.
 *  - The storm's foals: one a rider in the saddle comes within `followR` m of is turned for home, and runs in to the
 *    Horse-Master's yurt by himself at `run` m/s; one within `callR` m of him comes to him at `come` m/s.
 *  - The procession sees a rider only in its eyes (within its gaze ahead of its head, and not once it is at the
 *    mounds), and only after `seenSecs` s there (the time drains as fast when he is out of them); followed is
 *    within `followR` m of its head for `need` of the time. It walks at `pace` (it was 2.5 m/s: its walk to the
 *    mounds was 111 s of the call's 180).
 */
export const CALLS_ARCADE = {
  stampede: { baulk: 6, turnR: 30, turnSpeed: 2, turnRate: Math.PI / 2, turnedFor: 1 },
  caravan: { pace: 3.5, escortR: 90, meetR: 90 },
  storm: { followR: 22, run: 7, callR: 40, come: 4 },
  procession: { seenSecs: 2, followR: 100, need: 0.5, pace: 3.5 },
};

type Kind = 'wolves' | 'stampede' | 'caravan' | 'storm' | 'procession' | 'walker';
const KIND: Record<string, Kind> = {
  hap_wolf_raid: 'wolves', hap_stampede: 'stampede', hap_caravan: 'caravan', hap_storm_front: 'storm', hap_ghost_procession: 'procession',
  hap_storm_walker: 'walker',
};
/** The calls finished by their kills (the quest's own objective), not by a flag set here. */
const BY_KILL: ReadonlySet<Kind> = new Set<Kind>(['wolves', 'walker']);

/** A way along points: total length and the place a distance along it. */
function along(pts: P[], s: number, out: P): P {
  for (let i = 1; i < pts.length; i++) {
    const L = dist(pts[i - 1], pts[i]);
    if (s <= L || i === pts.length - 1) {
      const t = clamp(s / L, 0, 1);
      out.x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t;
      out.z = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * t;
      return out;
    }
    s -= L;
  }
  return out;
}
const length = (pts: P[]): number => pts.reduce((sum, p, i) => sum + (i ? dist(pts[i - 1], p) : 0), 0);

/** The call running now: what each kind keeps track of (the views read these). */
export interface CallState {
  id: string;
  kind: Kind;
  t: number;
  done: boolean;
  /** wolves: lambs taken */
  lambs: number;
  /** stampede: the herd's front, its heading (radians, x east, z south: atan2(dz, dx)) and pace */
  front: P & { heading: number; speed: number };
  /** stampede: seconds headed away from the brink */
  away: number;
  /** caravan: the head of the camels and how far along the road */
  caravan: P & { s: number; moving: boolean };
  /** storm: the foals, and whether each is in (and with the assist, turned for home) */
  foals: Array<P & { in: boolean; led?: boolean }>;
  /** procession: its members (head first), how far along its path, the share of time followed, and whether seen */
  column: P[];
  s: number;
  followed: number;
  watched: number;
  seen: boolean;
  /** procession, with the assist: seconds he has been in its eyes (draining when he is out of them) */
  eyes?: number;
}

export class Calls {
  /** The sign of the call that is up (null: none). */
  sign: CallSign | null = null;
  /** The call running now (null: none). */
  on: CallState | null = null;
  private readonly logic: Logic;
  private readonly host: CallsHost;
  private wolfClock = new Map<number, number>();

  constructor(logic: Logic, host: CallsHost) {
    this.logic = logic;
    this.host = host;
  }

  /** The kind of a happening's call, or null for one that is not a call. */
  static kind(id: string): Kind | null {
    return KIND[id] ?? null;
  }

  /** The flag a call answered well sets: its quest's objective. */
  static flag(id: string): string {
    return `call:${id}:won`;
  }

  /** A call has gone up (Happenings started its quest): its sign, and its things where they start. */
  start(id: string, seed = 1): void {
    const kind = KIND[id];
    if (!kind) return;
    this.logic.clearFlag(Calls.flag(id));
    const c: CallState = {
      id, kind, t: 0, done: false, lambs: 0, front: { x: 0, z: 0, heading: 0, speed: 0 }, away: 0,
      caravan: { x: 0, z: 0, s: 0, moving: false }, foals: [], column: [], s: 0, followed: 0, watched: 0, seen: false,
    };
    let at: P;
    if (kind === 'wolves') at = poi('corral');
    else if (kind === 'stampede') {
      const S = CALL.stampede;
      c.front = { ...S.from, heading: Math.atan2(S.brink.z - S.from.z, S.brink.x - S.from.x), speed: S.slow };
      at = c.front;
    } else if (kind === 'caravan') {
      along(CALL.caravan.road, 0, c.caravan);
      at = c.caravan;
    } else if (kind === 'storm') {
      const home = poi('herd_range');
      for (let i = 0; i < CALL.storm.foals; i++) {
        const a = ((i + 0.5) / CALL.storm.foals) * Math.PI * 2 + seed, r = CALL.storm.scatter * (0.55 + 0.45 * ((i * 0.618 + seed * 0.3) % 1));
        c.foals.push({ x: home.x + Math.cos(a) * r, z: home.z + Math.sin(a) * r, in: false });
      }
      at = poi('herd_yurt');
    } else if (kind === 'walker') at = poi('storm_ground');
    else {
      for (let i = 0; i < CALL.procession.members; i++) c.column.push(along(CALL.procession.path, 0, { x: 0, z: 0 }));
      at = c.column[0];
    }
    this.wolfClock.clear();
    this.on = c;
    const def = CALL[kind];
    this.sign = { id, kind: def.sign, x: at.x, z: at.z, top: def.top, range: SIGN_RANGE };
  }

  /** Step the call. Its quest's clock is the logic's (happeningLeft): when that runs out, the call is lost. */
  update(dt: number, rider: CallRider): void {
    const c = this.on;
    if (!c || c.done || !(dt > 0)) return;
    if (this.logic.happeningLeft(c.id) === undefined) {
      // out of time, or dropped (a call answered well has ended before its quest went)
      this.end(false);
      return;
    }
    c.t += dt;
    if (c.kind === 'wolves') this.wolves(c, dt, rider);
    else if (c.kind === 'stampede') this.stampede(c, dt, rider);
    else if (c.kind === 'caravan') this.caravan(c, dt, rider);
    else if (c.kind === 'storm') this.storm(c, dt, rider);
    else if (c.kind === 'procession') this.procession(c, dt, rider);
    // (the walker: brought down in the fight, encounters.ts; his kill finishes the quest, noteDone)
  }

  // ---------------------------------------------------------------- the five asks

  private wolves(c: CallState, dt: number, r: CallRider): void {
    const flock = poi('corral');
    const guarded = Math.hypot(r.x - flock.x, r.z - flock.z) < CALL.wolves.guardR;
    this.host.foes(c.id).forEach((w, i) => {
      if (dist(w, flock) > CALL.wolves.flockR || guarded) {
        if ((this.wolfClock.get(i) ?? 0) > 0) this.wolfClock.set(i, 0);
        return;
      }
      // a wolf in the flock with no rider by it takes a lamb, then another while he is left there
      // (a wolf takes one lamb and is done with the flock: his clock stops at -1)
      const was = this.wolfClock.get(i) ?? 0;
      if (was < 0) return;
      const t = was + dt;
      if (t >= CALL.wolves.lambEvery) {
        c.lambs++;
        this.wolfClock.set(i, -1);
      } else this.wolfClock.set(i, t);
    });
  }

  private stampede(c: CallState, dt: number, r: CallRider): void {
    const S = CALL.stampede, f = c.front, A = ARCADE.on ? CALLS_ARCADE.stampede : null;
    f.speed = S.slow + (S.fast - S.slow) * clamp(c.t / S.ramp, 0, 1);
    const toBrink = Math.atan2(S.brink.z - f.z, S.brink.x - f.x);
    // (the assist: it baulks at the edge, slowing to a stand short of it; it goes over only when the time is out)
    if (A) f.speed *= clamp((dist(f, S.brink) - S.overR - A.baulk) / 30, 0, 1);
    // a rider at its front on the brink's side, not behind it, at a canter or more, turns it away from the brink
    // (the assist: from any side, at any pace over a walk, from farther, faster)
    const dx = r.x - f.x, dz = r.z - f.z, d = Math.hypot(dx, dz);
    const ahead = dx * Math.cos(f.heading) + dz * Math.sin(f.heading);
    if (r.mounted && r.speed >= (A ? A.turnSpeed : S.turnSpeed) && d < (A ? A.turnR : S.turnR) && (A || ahead > -4)) {
      // it turns from the side he is on
      const side = Math.sign(-Math.sin(f.heading) * dx + Math.cos(f.heading) * dz) || 1;
      f.heading = wrapAngle(f.heading - side * (A ? A.turnRate : S.turnRate) * dt);
    } else {
      // left alone it bends back toward the brink, slowly
      f.heading = wrapAngle(f.heading + clamp(angleDelta(f.heading, toBrink), -0.15 * dt, 0.15 * dt));
    }
    f.x += Math.cos(f.heading) * f.speed * dt;
    f.z += Math.sin(f.heading) * f.speed * dt;
    c.away = Math.abs(angleDelta(f.heading, toBrink)) > Math.PI * 0.6 ? c.away + dt : 0;
    if (dist(f, S.brink) < S.overR) this.end(false);
    else if (c.away >= (A ? A.turnedFor : S.turnedFor)) this.end(true);
  }

  private caravan(c: CallState, dt: number, r: CallRider): void {
    const K = CALL.caravan, cv = c.caravan, A = ARCADE.on ? CALLS_ARCADE.caravan : null;
    const foes = this.host.foes(c.id);
    const near = dist(r, cv) < (A ? A.escortR : K.escortR);
    let blocked = false;
    for (const f of foes) {
      const d = dist(f, cv);
      // (the assist: raiders do not stop the camels; they walk on through)
      if (d < K.blockR && !A) blocked = true;
      // a raider at the camels with no rider near to meet him robs them
      if (d < K.robR && dist(r, cv) > (A ? A.meetR : K.meetR)) {
        this.end(false);
        return;
      }
    }
    cv.moving = near && !blocked;
    if (cv.moving) {
      cv.s += (A ? A.pace : K.pace) * dt;
      along(K.road, cv.s, cv);
    }
    if (cv.s >= length(K.road)) this.end(true);
  }

  private storm(c: CallState, dt: number, r: CallRider): void {
    const K = CALL.storm, home = poi('herd_yurt'), A = ARCADE.on ? CALLS_ARCADE.storm : null;
    for (const f of c.foals) {
      if (f.in) continue;
      const d = dist(f, r);
      // (the assist: a foal he comes near is turned for home, and runs in by himself)
      if (A && r.mounted && d < A.followR) f.led = true;
      if (A && (f.led || (r.mounted && d < A.callR))) {
        // turned, he runs in; within call of the rider, he comes to him
        const to = f.led ? home : r, dh = dist(f, to), step = Math.min(dh, (f.led ? A.run : A.come) * dt);
        if (dh > 1e-6) {
          f.x += ((to.x - f.x) / dh) * step;
          f.z += ((to.z - f.z) / dh) * step;
        }
      } else if (r.mounted && d < K.followR && d > K.followGap) {
        // he follows the rider in the saddle, up to a foal's run
        const step = Math.min(d - K.followGap, Math.min(K.followMax, Math.max(2, r.speed + 1)) * dt);
        f.x += ((r.x - f.x) / d) * step;
        f.z += ((r.z - f.z) / d) * step;
      }
      if (dist(f, home) < K.inR) f.in = true;
    }
    if (c.foals.every((f) => f.in)) this.end(true);
  }

  private procession(c: CallState, dt: number, r: CallRider): void {
    const K = CALL.procession, A = ARCADE.on ? CALLS_ARCADE.procession : null;
    c.s += (A ? A.pace : K.pace) * dt;
    c.column.forEach((m, i) => along(K.path, Math.max(0, c.s - i * K.gap), m));
    const head = c.column[0], next = along(K.path, c.s + 1, { x: 0, z: 0 });
    const gazeAt = Math.atan2(next.z - head.z, next.x - head.x);
    const dh = dist(r, head);
    // (at the mounds, going under, the dead look nowhere)
    const inEyes = dh < K.gazeR && Math.abs(angleDelta(gazeAt, Math.atan2(r.z - head.z, r.x - head.x))) < K.gaze && !(A && c.s >= length(K.path));
    // (the assist: only its eyes see, and only a rider who stays in them)
    if (A) c.eyes = Math.max(0, (c.eyes ?? 0) + (inEyes ? dt : -dt));
    const seen = A ? (c.eyes ?? 0) >= A.seenSecs : c.column.some((m) => dist(r, m) < K.nearR) || inEyes;
    if (seen) {
      c.seen = true;
      this.end(false, 'seen');
      return;
    }
    // followed: the share of the time since he first had it in sight that he kept it so
    const followR = A ? A.followR : K.followR;
    if (c.watched > 0 || dh < followR) {
      c.watched += dt;
      if (dh < followR) c.followed += dt;
    }
    if (c.s - (K.members - 1) * K.gap >= length(K.path)) {
      const ok = c.watched > 0 && c.followed / c.watched >= (A ? A.need : K.need);
      this.end(ok, ok ? 'followed' : 'lost');
    }
  }

  // ---------------------------------------------------------------- the end

  /** What a call keeps, answered well or not. */
  private result(c: CallState, won: boolean): string {
    switch (c.kind) {
      case 'wolves': return c.lambs === 0 && won ? 'whole' : `short:${Math.max(1, c.lambs)}`;
      case 'stampede': return won ? 'turned' : 'over';
      case 'caravan': return won ? 'through' : 'robbed';
      case 'storm': return won ? 'in' : `out:${c.foals.filter((f) => !f.in).length}`;
      case 'walker': return won ? 'felled' : 'walked';
      default: return won ? 'followed' : c.seen ? 'seen' : 'lost';
    }
  }

  private end(won: boolean, why?: string): void {
    const c = this.on;
    if (!c || c.done) return;
    c.done = true;
    const kept = why ?? this.result(c, won);
    this.logic.keep(`call:${c.id}`, kept, 1);
    if (won && !BY_KILL.has(c.kind)) {
      // the quest's objective: set, which finishes it, then cleared for the next time the call goes up
      this.logic.setFlag(Calls.flag(c.id));
      this.logic.clearFlag(Calls.flag(c.id));
    } else if (!won && this.logic.happeningLeft(c.id) !== undefined) this.logic.abandon(c.id);
    this.sign = null;
    this.host.ended?.(c.id, won && (c.kind !== 'wolves' || kept === 'whole'), kept);
  }

  /** A quest was finished (the bus's quest:done): the wolves' call ends with its kills, and the walker's with his. */
  noteDone(id: string): void {
    if (this.on && this.on.id === id && BY_KILL.has(this.on.kind)) this.end(true);
  }
}
