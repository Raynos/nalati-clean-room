// The staging kit's shots (order 4.1a; V2-BUILD section 4, rule 5): where the lens stands for a beat where people
// speak, and where it looks. Four shots, each set round the pair, the rider and the one he speaks with:
//
//   two       both side by side, seen from across the line between them (a little behind the rider's side, so the
//             speaker, who faces him, is seen three-quarters on)
//   shoulder  over the rider's shoulder onto the speaker: his head and shoulder in the near corner
//   reverse   over the speaker's shoulder onto the rider: for the rider's own lines
//   wide      the pair small in their place: the start of a beat, and the shot of last resort
//
// A shot is good only when, from where it stands:
//   - both faces are in the frame, above the talk card (which covers the bottom of the screen);
//   - the lens is in nothing: not the land, not anything standing (props, walls, trunks, the lens's own solids,
//     play/lens-solids.ts), not a person's body, not the horse (Gate 4 B26: "the lens is inside nothing, ever");
//   - nothing solid stands between it and either face, and neither face is behind the horse's head or neck or
//     another head (Gate 4 B3: from the saddle the lens sat behind the horse's head and the rider was not in frame).
// Each shot is tried at its own angle and reach first, then swung round the pair and drawn in or out, always on the
// side of the line the beat is played from (the line is never crossed in a beat). One that fails every swing gives
// way to the two-shot, then the wide; `ok` false says nothing clear was found and the caller keeps its own lens.
// No three.js: the lens is a position, a point looked at and a vertical field of view.

import { GROUP, type Physics } from '../core/physics.ts';

export type ShotKind = 'two' | 'shoulder' | 'reverse' | 'wide';

export interface V3 {
  x: number;
  y: number;
  z: number;
}

/** A person in the shot: feet, and the face's height over the feet. */
export interface Figure {
  x: number;
  y: number;
  z: number;
  face: number;
}

/** A horse, standing: feet under his middle, and his heading (0 faces +z). */
export interface HorseAt {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface ShotAsk {
  physics: Pick<Physics, 'overlapsBall' | 'lineClear'>;
  ground(x: number, z: number): number;
  rider: Figure;
  speaker: Figure;
  /** the horse he sits (mounted) or stands beside; null when none is near */
  horse: HorseAt | null;
  /** every other body drawn near: kept out of, and not looked through */
  others: ReadonlyArray<{ x: number; y: number; z: number }>;
  /** which side of the line from the rider to the speaker the beat is played from, +1 or -1 (sideOf) */
  side: number;
  /** the screen's width over its height */
  aspect: number;
  /** the share of the screen's height, from the bottom, the talk card covers (the faces stay above it) */
  card: number;
  /** where the lens is now: a shot it can reach in a straight line is taken first */
  from: V3;
}

export interface Shot {
  pos: V3;
  look: V3;
  /** vertical field of view, degrees */
  fov: number;
  /** the shot taken (the one asked for, or what it gave way to) */
  kind: ShotKind;
  /** false: nothing clear was found */
  ok: boolean;
}

/** What the lens keeps out of: the land, rock and walls, the barrow, trunks, and the lens's own solids. */
const LENS = ((GROUP as Record<string, number>).LENS ?? 0) | ((GROUP as Record<string, number>).LEAVES ?? 0);
export const SHOT_SOLID = GROUP.TERRAIN | GROUP.STATIC | GROUP.DUNGEON | GROUP.TRUNK | LENS;
const THING = SHOT_SOLID & ~GROUP.TERRAIN;
/** room round the lens: its near plane's ball (0.13 m on a phone) and the lens watch's clearance, and a margin */
export const SHOT_ROOM = 0.45;
/** m: a two-shot's or a wide's lens keeps this clear of anything standing, a little below it too */
const CROWD = 1.3;
/** a person as the lens keeps off them: a column this wide, to this far over the face */
const PERSON = 0.32;
const OVER_HEAD = 0.3;
/** a sight line passes no nearer a head than this (m) */
const HEAD = 0.27;
/** the horse: his trunk as a line from the croup to the withers, his neck from the withers to the poll, and their width */
const HORSE = { croup: -0.95, withers: 0.55, poll: 1.35, back: 1.35, wither: 1.55, pollY: 1.95, r: 0.5, neck: 0.3 };
const NONE: ReadonlySet<number> = new Set();

/** Each shot: the lens's field of view (tall screen, wide screen), the angle it is set at, how far, and how high. */
export const SHOTS: Record<ShotKind, { fov: [number, number]; angle: number; reach: number; lift: number }> = {
  // angle: 0 straight behind the rider (or the speaker, for the reverse) on the line between them, PI/2 square across
  // it; reach: for two and wide a share over the reach that fits both faces, for the shoulders metres off the head
  two: { fov: [50, 34], angle: 1.2, reach: 1.0, lift: 0.05 },
  shoulder: { fov: [52, 32], angle: 0.42, reach: 1.9, lift: 0.18 },
  reverse: { fov: [52, 32], angle: 0.42, reach: 1.9, lift: 0.12 },
  wide: { fov: [56, 40], angle: 0.95, reach: 2.2, lift: 1.4 },
};
/** swings tried past each shot's own angle, both ways (rad), and the reaches (share of its own) */
const SWINGS = [0, 0.2, -0.2, 0.42, -0.42, 0.7, -0.7, 1.0];
const REACHES = [1, 0.82, 1.22, 0.66, 1.5];
/** the faces are kept this far inside the frame's edges (share of the half-frame) */
const EDGE_X = 0.86;
const EDGE_TOP = 0.88;
/** over a shoulder, the near head's middle may stand this far out (past 1, half of it is cut by the edge) */
const NEAR_X = 1.08;

/** Where a point lands on the screen from a lens at `pos` looking at `look` (x, y from -1 to 1; z the depth, m). */
export function onScreen(pos: V3, look: V3, fov: number, aspect: number, p: V3, out: V3): V3 {
  let fx = look.x - pos.x, fy = look.y - pos.y, fz = look.z - pos.z;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl; fy /= fl; fz /= fl;
  // right = forward x up, up' = right x forward
  let rx = -fz, rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const dx = p.x - pos.x, dy = p.y - pos.y, dz = p.z - pos.z;
  const depth = dx * fx + dy * fy + dz * fz;
  const t = Math.tan((fov * Math.PI) / 360);
  out.z = depth;
  if (depth <= 0.05) {
    out.x = 9;
    out.y = 9;
    return out;
  }
  out.x = (dx * rx + dz * rz) / (depth * t * aspect);
  out.y = (dx * ux + dy * uy + dz * uz) / (depth * t);
  return out;
}

const segDist = (p: V3, a: V3, b: V3): number => {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const l2 = abx * abx + aby * aby + abz * abz || 1;
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / l2));
  return Math.hypot(a.x + abx * k - p.x, a.y + aby * k - p.y, a.z + abz * k - p.z);
};
/** the nearest two segments come (sampled: short segments, a few cm is enough) */
const segSeg = (a: V3, b: V3, c: V3, d: V3): number => {
  let best = Infinity;
  const q = { x: 0, y: 0, z: 0 };
  for (let i = 0; i <= 16; i++) {
    const k = i / 16;
    q.x = a.x + (b.x - a.x) * k;
    q.y = a.y + (b.y - a.y) * k;
    q.z = a.z + (b.z - a.z) * k;
    best = Math.min(best, segDist(q, c, d));
  }
  return best;
};

/** The horse's trunk and neck as two segments, world space. */
function horseBones(h: HorseAt): [V3, V3, V3] {
  const s = Math.sin(h.yaw), c = Math.cos(h.yaw);
  const at = (along: number, up: number): V3 => ({ x: h.x + s * along, y: h.y + up, z: h.z + c * along });
  return [at(HORSE.croup, HORSE.back), at(HORSE.withers, HORSE.wither), at(HORSE.poll, HORSE.pollY)];
}

/** Why a lens at `pos` looking at `look` would not do ('' it does). */
export function shotFault(a: ShotAsk, pos: V3, look: V3, fov: number, kind: ShotKind = 'two'): string {
  const { physics, rider, speaker } = a;
  const rf = { x: rider.x, y: rider.y + rider.face, z: rider.z };
  const sf = { x: speaker.x, y: speaker.y + speaker.face, z: speaker.z };
  // the land and anything standing
  if (pos.y - SHOT_ROOM < a.ground(pos.x, pos.z)) return 'land';
  if (physics.overlapsBall(pos.x, pos.y, pos.z, SHOT_ROOM, THING)) return 'thing';
  if (physics.overlapsBall(pos.x, pos.y, pos.z, SHOT_ROOM * 0.5, GROUP.TERRAIN)) return 'land';
  // a two-shot or a wide with a post or a wall filling its near corner is not a shot of them
  if ((kind === 'two' || kind === 'wide') && physics.overlapsBall(pos.x, pos.y - 0.6, pos.z, CROWD, THING)) return 'crowded';
  // a body
  const bodies = [rider, speaker, ...a.others.map((o) => ({ ...o, face: 1.55 }))];
  for (const b of bodies) {
    const top = b.y + b.face + OVER_HEAD;
    if (pos.y < top + SHOT_ROOM && Math.hypot(pos.x - b.x, pos.z - b.z) < PERSON + SHOT_ROOM) return 'body';
  }
  let bones: [V3, V3, V3] | null = null;
  if (a.horse) {
    bones = horseBones(a.horse);
    if (segDist(pos, bones[0], bones[1]) < HORSE.r + SHOT_ROOM || segDist(pos, bones[1], bones[2]) < HORSE.neck + SHOT_ROOM) return 'horse';
  }
  // both faces in the frame, above the card
  const sp = { x: 0, y: 0, z: 0 };
  const floor = -1 + 2 * a.card + 0.06;
  for (const f of [rf, sf]) {
    onScreen(pos, look, fov, a.aspect, f, sp);
    // (over a shoulder the near head is at the frame's edge, half out of it: it is the shoulder)
    const near = (kind === 'shoulder' && f === rf) || (kind === 'reverse' && f === sf);
    if (Math.abs(sp.x) > (near ? NEAR_X : EDGE_X) || sp.y > EDGE_TOP || sp.y < floor) return 'frame';
  }
  // a clear sight of each face: nothing solid, no horse's head or neck, no other head
  for (const f of [rf, sf]) {
    if (!physics.lineClear(pos, f, SHOT_SOLID, NONE)) return 'blocked';
    if (bones && (segSeg(pos, f, bones[1], bones[2]) < HORSE.neck + 0.12 || segSeg(pos, f, bones[0], bones[1]) < HORSE.r * 0.8)) return 'horse-in-sight';
    for (const b of bodies) {
      const head = { x: b.x, y: b.y + b.face, z: b.z };
      if (Math.hypot(head.x - f.x, head.y - f.y, head.z - f.z) < 0.05) continue;
      // (the rider's own head in the near corner of his shoulder shot is the shot)
      if (segDist(head, pos, f) < HEAD && Math.hypot(head.x - pos.x, head.z - pos.z) > 2.2) return 'head-in-sight';
    }
  }
  return '';
}

/** Every try's fault, for a probe (null: none kept). */
let shotTrace: ((s: string) => void) | null = null;
export function traceShots(fn: ((s: string) => void) | null): void {
  shotTrace = fn;
}

/** The look for a lens at `pos`: the faces centred across the frame and set above the card. */
function aim(pos: V3, rf: V3, sf: V3, fov: number, card: number, kind: ShotKind, out: V3): void {
  // across: the middle of the two faces' bearings (the shoulder shots favour the one spoken to)
  const ya = Math.atan2(rf.x - pos.x, rf.z - pos.z);
  const yb = Math.atan2(sf.x - pos.x, sf.z - pos.z);
  let d = yb - ya;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const w = kind === 'shoulder' ? 0.62 : kind === 'reverse' ? 0.38 : 0.5;
  const yaw = ya + d * w;
  // up: the faces' middle height put at a height on the screen half way between the card's top and the frame's top
  const mx = (rf.x + sf.x) / 2 - pos.x, my = (rf.y + sf.y) / 2 - pos.y, mz = (rf.z + sf.z) / 2 - pos.z;
  const t = Math.tan((fov * Math.PI) / 360);
  const want = (-1 + 2 * card + 0.8) / 2;
  const pitch = Math.atan2(my, Math.hypot(mx, mz)) - Math.atan(want * t);
  const cp = Math.cos(pitch);
  out.x = pos.x + Math.sin(yaw) * cp * 4;
  out.y = pos.y + Math.sin(pitch) * 4;
  out.z = pos.z + Math.cos(yaw) * cp * 4;
}

/** The reach at which two faces `sep` apart across the view fit the frame's width (m). */
function fitReach(sep: number, fov: number, aspect: number): number {
  const half = Math.tan((fov * Math.PI) / 360) * aspect * 0.74;
  return Math.max(2.4, sep / 2 / half);
}

/** One shot of `kind`, swung and drawn in or out until clear; `path`: only where the lens can go in a straight line. */
function tryShot(a: ShotAsk, kind: ShotKind, path: boolean, out: Shot): boolean {
  const S = SHOTS[kind];
  const tall = a.aspect < 1;
  const fov = tall ? S.fov[0] : S.fov[1];
  const { rider, speaker } = a;
  const rf = { x: rider.x, y: rider.y + rider.face, z: rider.z };
  const sf = { x: speaker.x, y: speaker.y + speaker.face, z: speaker.z };
  // the line from the rider to the speaker, on the ground
  let ux = sf.x - rf.x, uz = sf.z - rf.z;
  const ul = Math.hypot(ux, uz) || 1;
  ux /= ul;
  uz /= ul;
  const pos = { x: 0, y: 0, z: 0 };
  const look = { x: 0, y: 0, z: 0 };
  for (const sw of SWINGS) {
    // never across the line: the swing stays on the beat's side
    const ang = Math.min(Math.PI - 0.15, Math.max(0.12, S.angle + sw));
    if (sw !== 0 && ang === S.angle) continue;
    // the way out from the anchor: from straight back (behind the rider, or the speaker), round toward the side
    const backX = kind === 'reverse' ? ux : -ux, backZ = kind === 'reverse' ? uz : -uz;
    // (from behind the speaker the same side of the line is the other way round)
    const c = Math.cos(ang), s = Math.sin(ang) * a.side * (kind === 'reverse' ? -1 : 1);
    const ox = backX * c - backZ * s, oz = backZ * c + backX * s;
    for (const rk of REACHES) {
      let ax: number, ay: number, az: number, reach: number;
      if (kind === 'shoulder' || kind === 'reverse') {
        const f = kind === 'shoulder' ? rf : sf;
        ax = f.x; ay = f.y; az = f.z;
        reach = S.reach * rk;
      } else {
        ax = (rf.x + sf.x) / 2; ay = (rf.y + sf.y) / 2; az = (rf.z + sf.z) / 2;
        // the faces' spread as seen from this way out: the line's part square to it
        const across = Math.abs(ux * oz - uz * ox) * ul;
        reach = fitReach(across, fov, a.aspect) * S.reach * rk;
        if (kind === 'wide') reach = Math.max(reach, 7.5 * rk);
      }
      pos.x = ax + ox * reach;
      pos.z = az + oz * reach;
      // over the shoulder of the higher of the two (a rider in the saddle) the lens rises with him, over the horse's head
      const rise = kind === 'shoulder' ? Math.max(0, rf.y - sf.y) * 0.6 : 0;
      pos.y = Math.max(ay + S.lift + rise, a.ground(pos.x, pos.z) + SHOT_ROOM + 0.35);
      aim(pos, rf, sf, fov, a.card, kind, look);
      const why = shotFault(a, pos, look, fov, kind);
      if (shotTrace) shotTrace(`${kind} ang ${ang.toFixed(2)} reach ${reach.toFixed(2)}: ${why || 'ok'}`);
      if (why) continue;
      if (path && !a.physics.lineClear(a.from, pos, SHOT_SOLID, NONE)) continue;
      out.pos.x = pos.x; out.pos.y = pos.y; out.pos.z = pos.z;
      out.look.x = look.x; out.look.y = look.y; out.look.z = look.z;
      out.fov = fov;
      out.kind = kind;
      out.ok = true;
      return true;
    }
  }
  return false;
}

/** The shot of `kind` for the pair, or what it gives way to (the two-shot, then the wide); `ok` false when none. */
export function placeShot(a: ShotAsk, kind: ShotKind, out?: Shot): Shot {
  const o = out ?? { pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 }, fov: 40, kind, ok: false };
  o.ok = false;
  const order: ShotKind[] = [kind];
  if (kind !== 'two') order.push('two');
  if (kind !== 'wide') order.push('wide');
  for (const path of [true, false]) for (const k of order) if (tryShot(a, k, path, o)) return o;
  o.kind = kind;
  return o;
}

/** Which side of the line from the rider to the speaker a lens at `at` stands: +1 or -1 (the beat keeps it). */
export function sideOf(rider: { x: number; z: number }, speaker: { x: number; z: number }, at: { x: number; z: number }): number {
  const ux = speaker.x - rider.x, uz = speaker.z - rider.z;
  return (at.x - rider.x) * uz - (at.z - rider.z) * ux >= 0 ? 1 : -1;
}
