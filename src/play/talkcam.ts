// Where a conversation's camera stands, and where it looks (appendix A item 6). V1 put it over the
// rider's shoulder, 3.3 m from the speaker, with no look at the world: with the rider's back to a
// yurt it stood inside the wall. Now each shot is swept from the speaker's face outward against
// the solid world and drawn in where it meets something, so the camera keeps the line it had and
// only comes closer. The shoulder shot is tried first, then the other shoulder, then angles swung
// round the rider; the first that stays behind the rider, clear of every body, and (on the first
// pass) with a clear line from where the camera is now, since the move there is a straight blend,
// is taken. A clear shoulder shot is the shot V1 had, unchanged. A shot drawn in or swung can put
// the rider further off the speaker than the screen holds, so the look turns toward him until his
// shoulder is back at the frame's edge, the speaker's face staying near the middle.
import { GROUP, type Physics } from '../core/physics.ts';

type V3 = { x: number; y: number; z: number };

/** what a camera may not stand inside: props, buildings, rocks, the barrow and trunks */
const SOLID = GROUP.STATIC | GROUP.DUNGEON | GROUP.TRUNK;
/** room kept round the camera: the lens's near-plane ball (0.15 m on a phone) and a margin */
const ROOM = 0.45;
/** the swings tried round the rider past the two shoulders, in radians, each both ways */
const SWINGS = [0.45, 0.9, 1.35, 1.8, 2.25];
/** how far behind the rider the camera must stay, along the shot's own way out, as a share of the full shot's reach: closer, he fills the frame */
const BEHIND = 0.75;
/** how near the line from the camera to the speaker's face may pass the rider's middle, m: V1's shot passes 0.41 m off */
const SIGHT = 0.38;
/** a person's body, and the horse's, as an upright column this wide (m) */
const PERSON = 0.55;
const HORSE = 1.5;
/** the rider's head may sit this far toward the frame's edge before the look turns (share of half the width) */
const EDGE = 0.85;
/** and the look turns at most this far (share of half the width), so the speaker's face stays near the middle */
const TURN = 0.6;

export interface TalkCamAsk {
  physics: Physics;
  ground: (x: number, z: number) => number;
  /** the rider's feet, and the unit way from the speaker to the rider */
  px: number;
  pz: number;
  bx: number;
  bz: number;
  /** the rider's distance from the speaker */
  bl: number;
  /** which shoulder: +1 or -1 */
  side: number;
  speaker: V3;
  /** the speaker's face height over the feet: where the camera looks */
  faceY: number;
  /** the talk's vertical field of view (degrees) and the screen's aspect */
  fov: number;
  aspect: number;
  /** the camera's position now, where the blend starts */
  from: V3;
  /** bodies to keep out of: the rider, the speaker and everyone else drawn */
  people: ReadonlyArray<{ x: number; z: number }>;
  /** the horse when he stands apart from the rider */
  horse: { x: number; z: number } | null;
}

const NONE: ReadonlySet<number> = new Set();
const yawOf = (x: number, z: number): number => Math.atan2(x, z);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The talk camera's position and look, written into `pos` and `look`. */
export function placeTalkCam(a: TalkCamAsk, pos: V3, look: V3): void {
  const { physics, px, pz, bx, bz, side, speaker } = a;
  const back = Math.max(0.6, 3.3 - a.bl);
  const lat = 0.85;
  // the shoulder shot as an angle and reach round the rider (V1's numbers)
  const reach = Math.hypot(back, lat);
  const ang0 = Math.atan2(lat, back);
  const face = { x: speaker.x, y: speaker.y + a.faceY, z: speaker.z };
  const far = { x: 0, y: 0, z: 0 };
  const at = { x: 0, y: 0, z: 0 };

  /** the shot at angle `ang` (from straight back, toward the shoulder side), at full reach, into `far` */
  const shot = (ang: number): void => {
    const c = Math.cos(ang), s = Math.sin(ang) * side;
    far.x = px + (bx * c - bz * s) * reach;
    far.z = pz + (bz * c + bx * s) * reach;
    far.y = Math.max(a.ground(far.x, far.z) + 0.7, speaker.y + 1.6);
  };
  /** the shot swept out from the face and drawn in where it meets the world, into `at`; false when that spoils it */
  const sweep = (path: boolean): boolean => {
    const dx = far.x - face.x, dy = far.y - face.y, dz = far.z - face.z;
    const L = Math.hypot(dx, dy, dz) || 1;
    const hit = physics.sphereCast(face.x, face.y, face.z, dx, dy, dz, ROOM, L, SOLID);
    const t = hit >= L ? L : hit - 0.05;
    at.x = face.x + (dx / L) * t;
    at.y = face.y + (dy / L) * t;
    at.z = face.z + (dz / L) * t;
    // still behind the rider, on the shot's own side of him
    const ox = far.x - px, oz = far.z - pz, ol = Math.hypot(ox, oz) || 1;
    if (((at.x - px) * ox + (at.z - pz) * oz) / ol < BEHIND * reach) return false;
    if (at.y < a.ground(at.x, at.z) + 0.5) return false;
    // the rider's head and quiver not over the speaker's face
    const sx = face.x - at.x, sz = face.z - at.z, s2 = sx * sx + sz * sz || 1;
    const k = Math.min(1, Math.max(0, ((px - at.x) * sx + (pz - at.z) * sz) / s2));
    if (Math.hypot(at.x + sx * k - px, at.z + sz * k - pz) < SIGHT) return false;
    for (const p of a.people) if (Math.hypot(p.x - at.x, p.z - at.z) < PERSON) return false;
    if (a.horse && Math.hypot(a.horse.x - at.x, a.horse.z - at.z) < HORSE) return false;
    if (physics.overlapsBall(at.x, at.y, at.z, ROOM, SOLID)) return false;
    return !path || physics.lineClear(a.from, at, SOLID, NONE);
  };

  const angs = [ang0, -ang0];
  for (const sw of SWINGS) angs.push(ang0 + sw, ang0 - sw);
  let found = false;
  for (const path of [true, false]) {
    for (const ang of angs) {
      shot(ang);
      if (sweep(path)) { found = true; break; }
    }
    if (found) break;
  }
  if (!found) {
    // nothing clear round the rider: the shoulder shot drawn in toward the face as far as it must
    shot(ang0);
    const dx = far.x - face.x, dy = far.y - face.y, dz = far.z - face.z;
    const L = Math.hypot(dx, dy, dz) || 1;
    const hit = physics.sphereCast(face.x, face.y, face.z, dx, dy, dz, ROOM, L, SOLID);
    const t = hit >= L ? L : Math.max(0.5, hit - 0.05);
    at.x = face.x + (dx / L) * t;
    at.y = face.y + (dy / L) * t;
    at.z = face.z + (dz / L) * t;
  }
  pos.x = at.x;
  pos.y = at.y;
  pos.z = at.z;

  // the look: at the speaker's face, turned toward the rider when he would fall off the frame
  const spread = (cx: number, cz: number): number => wrap(yawOf(px - cx, pz - cz) - yawOf(face.x - cx, face.z - cz));
  const halfW = Math.atan(Math.tan((a.fov * Math.PI) / 360) * a.aspect);
  shot(ang0);
  const allowed = Math.max(Math.abs(spread(far.x, far.z)), EDGE * halfW);
  const s = spread(at.x, at.z);
  let vx = face.x - at.x, vz = face.z - at.z;
  if (Math.abs(s) > allowed) {
    const d = Math.sign(s) * Math.min(Math.abs(s) - allowed, TURN * halfW);
    const c = Math.cos(d), sn = Math.sin(d);
    const rx = vx * c + vz * sn, rz = -vx * sn + vz * c;
    vx = rx;
    vz = rz;
  }
  look.x = at.x + vx;
  look.y = face.y;
  look.z = at.z + vz;
}
