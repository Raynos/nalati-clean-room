// The camera rig: third-person action camera on foot and in the saddle, and a
// first-person view whenever a ranged weapon is in hand on foot. The switch
// between the two is one smooth, deliberate move, never a cut.
//
// In the saddle it is the riding camera (V2-PLAN 4, "The camera rides with
// him"; order 2.6; RIDE below): low behind at a walk, further back and wider
// with speed, carried to the outside of a turn, the horse's middle held at one
// height of the frame, and with a bow or a javelin in hand a close view over
// the shoulder in place of first person.

import * as THREE from 'three';
import type { Input } from './input.ts';
import type { Physics } from './physics.ts';
import { GROUP } from './physics.ts';
import { clamp, damp, lerp, smoothstep, wrapAngle } from './math.ts';

export interface CameraTarget {
  /** Feet. */
  pos: THREE.Vector3;
  /** Eyes, world space (first person). */
  eye: THREE.Vector3;
  mounted: boolean;
  /** Heading the body is travelling, as a camera yaw. */
  travelYaw: number;
  /** Ground speed m/s. */
  speed: number;
  /** 0..1 of top speed, for the gallop FOV kick. */
  rush: number;
  /** Underground: tighter camera. */
  indoors: boolean;
  /** In the saddle: how fast his heading turns, rad/s, as a camera yaw (positive to the left). */
  turn: number;
  /** A body of animals near him that the riding camera opens to: its middle and how far out it reaches (m). r 0: none. */
  herd: { x: number; z: number; r: number };
  /** On foot, what he is fighting (order 3.3): kept in the picture. r 0 or unset: none. */
  foe?: { x: number; y: number; z: number; r: number };
}

/**
 * The riding camera (V2-PLAN 4, order 2.6). Lengths in metres, angles in radians, lenses in degrees; `tall` is a
 * portrait screen and `wide` any other. docs/FEEL.md has what these come to at each gait.
 */
export const RIDE = {
  /** the speeds the boom runs between: a walk and the gallop (a burst runs past the far end) */
  slow: 1.9,
  fast: 14.8,
  tall: { near: 5.3, far: 8.4, fov: [66, 77], frame: 0.73, pitch: -0.02, side: 0.42 },
  wide: { near: 5.2, far: 7.8, fov: [50, 61], frame: 0.73, pitch: -0.08, side: 0.8 },
  /** the horse's middle over his feet (the middle of his trunk, measured on his body): the height the frame is set by */
  mid: 1.0,
  /** the pivot the boom swings on, over his feet (V1's) */
  pivot: 2.25,
  /** how soon the boom and the lens follow his speed, 1/s */
  ease: 2.2,
  /** the look thumb at rest this long, and he moving this fast, before the picture is carried (V1's wait and speed) */
  wait: 0.9,
  moving: 1.2,
  /** how fast the picture is taken up once it is, 1/s, and how fast the lens settles to its pitch */
  take: 1.1,
  settle: 1.4,
  /** the picture is carried ahead of his heading by this many seconds of his turning, to this much at most */
  lead: 0.55,
  leadMax: 0.45,
  leadEase: 2.6,
  /** a herd in front opens the boom by up to this share of itself, and tips the lens down by up to this */
  herdOpen: 0.6,
  herdPitch: -0.11,
  herdNear: 30,
  herdFar: 45,
  /** within `reach` of the horse the lens keeps above `over` (the rider's head); from `reach` out, above `floor` (his croup) */
  reach: 2.6,
  over: 3.1,
  floor: 1.95,
  /** over the shoulder, from his eye: back along the aim, to his right, up; and its lens at rest and steadied */
  shoulder: {
    tall: { back: 3.4, side: 0.55, up: 0.55, fov: [70, 58] },
    wide: { back: 3.2, side: 0.75, up: 0.3, fov: [54, 48] },
  },
} as const;

/**
 * The camera on foot in a fight (order 3.3): what he fights is kept inside the middle `keep` of the picture's width,
 * turned to at `turn` a second once the look thumb has rested `wait` s; a foe beyond `far` m is let go. Which foe it
 * is stays put a while (play/combat.ts markFoe), so a pack circling him does not swing the picture from one to the next.
 */
export const FIGHT = { keep: 0.55, turn: 3, wait: 0.35, far: 16 } as const;


const _d = new THREE.Vector3();
const _r = new THREE.Vector3();
const _p = new THREE.Vector3();
const _tp = new THREE.Vector3();
const _o = new THREE.Vector3();
const _s = new THREE.Vector3();
const _hp = new THREE.Vector3();
const _hi = new THREE.Vector3();
/** m: a pivot in something (a fence, a pole over his head) gives way to one this much higher before his eye (keepOut) */
const PIVOT_UP = 0.9;
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
/**
 * What the lens keeps out of (clip QA C; Gate 4 B26): the land, rock and walls, the barrow, a tree's trunk, and the
 * lens's own solids (play/lens-solids.ts): whatever else is drawn and holds still, a banner, an awning, a crown.
 */
const LENS_MASK = GROUP.TERRAIN | GROUP.STATIC | GROUP.DUNGEON | GROUP.TRUNK | GROUP.LENS;
/** The same without the land, which the lens may come nearer (its near plane's ball and no more). */
const THING_MASK = LENS_MASK & ~GROUP.TERRAIN;
/** m kept between the near plane's ball and the land. */
const LENS_SLACK = 0.04;
/**
 * m kept between the near plane's ball and anything standing (Gate 4 B26): a surface nearer than this fills a third of
 * a phone's picture (tools/gate/lens/watch.js holds the lens to CLEAR = 0.2 of it).
 */
const LENS_CLEAR = 0.24;
/** The ball the boom is swept with: the lens stops this far off what it meets, its near plane's ball and the clearance. */
const BOOM_BALL = 0.4;
/**
 * The lens's follow of his height (followY): his climb eased at `climb` 1/s, the rest at `ease` 1/s, kept within `most`
 * m of him; a change of more than `cut` m in a frame is a cut (a teleport), taken at once.
 */
const FOOT = { climb: 8, ease: 10, most: 0.5, cut: 3 } as const;
/** 1/s: how fast the boom is drawn in when the land alone is across it (a crest behind him); anything else, at once. */
const LAND_IN = 8;
/** In the saddle, how far ahead (seconds of his travel) a solid (a trunk, a post) is looked for across the boom, to draw it in early. */
const TRUNK_AHEAD = 0.6;
/** ... and how far to the side of the boom (the ball's radius, m), where he stands now. */
const BOOM_FAT = 1.2;
/** m/s: the most the riding boom is drawn in (see `lagging`). */
const RIDE_IN = 28;
/** A body (ACTOR) the lens would be in: it is lifted over it, this far at a time, to this much at most. */
const BODY_STEP = 0.25;
const BODY_LIFT = 2.5;
/** s a body stands on the boom on foot before the boom is drawn in to it */
const BODY_HOLD = 0.35;
/** m over the pivot the boom is swept for bodies from: a wolf, a dog or a sheep is under it, a man is not */
const BODY_OVER = 0.6;
/**
 * On foot, a lens drawn in nearer him than this (m, in the plane) goes over his head, not into it: all the way over
 * from HEAD_REACH * HEAD_IN in (Gate 4 B6 rerun, c1-02: at 0.4 to 0.75 m, half lifted, it stood in his back).
 */
const HEAD_REACH = 1.1;
const HEAD_IN = 0.55;
const HEAD_OVER = 2.3;
/**
 * m over his feet: drawn in all the way (his back to a wall), the lens goes up this high over him, out of the near
 * fade (the 1.6 m round the lens in which a body is dithered away), and looks down at him and past him. At HEAD_OVER
 * it stood 0.6 m over his hat and he was gone from the picture (Gate 4 B26: the vault's corner at 156,68 and the
 * Khan's fight at 164,75, his back to the gold chamber's wall, the lens in the Khan's sleeve).
 */
const HEAD_CRANE = 3.4;
/**
 * On foot, standing, out of a fight, the look thumb at rest `wait` s and the boom held under `short` m (his back to a
 * wall, a corner): the picture comes round, at `turn` a second, to the nearest side with SIDE_ROOM behind him (Gate 4
 * B26: in the vault's corner the wall and a pillar filled the picture and he could not see a way out).
 */
const WALL = { wait: 1.2, short: 1.4, turn: 1.6, every: 0.25 } as const;
/**
 * m: a tree's crown shortens the boom no further than this, and the lens then goes into its leaves, not into him (the
 * leaves within a metre or so of the lens are not drawn, world/trees.ts). Stopped at a crown he rode under the edge of,
 * the boom came down to nothing and the lens stood in his head (the swarm, r001 and r002: 1167 and 4096 frames, the
 * first at the road camp).
 */
const LEAF_KEEP = 2.6;
/** m: the room behind him a cut looks for before it puts the lens there (clearSide) */
const SIDE_ROOM = 3;
/**
 * The lens over the grass (Gate 4 B6 rerun, c3-07: blades across the lens for 2 s in a pack fight): over the blades
 * there (grassAt) times `over`, and `clear` more, which the grass does not lie down for unless the lens is right over it.
 */
const GRASS = { over: 1.15, clear: 0.15 } as const;
/** rad: on foot in a fight the lens looks up no further than this (B6 rerun c1-08: dragged up from under him into the sky, no wolf in view) */
const FIGHT_UP = 0.35;
/** No hand on anything: what the rig reads when it is put with him at once (snap). */
const STILL = { lookX: 0, lookY: 0, moveX: 0, moveY: 0, wheel: 0, lookScale: 1 } as unknown as Input;

export class CameraRig {
  readonly cam: THREE.PerspectiveCamera;
  /**
   * Camera yaw: 0 looks north (-z); positive turns left. The stick is read against this, and it is the aim. The
   * picture is drawn at `view`, which is this yaw except in the saddle with the look thumb at rest.
   */
  yaw = 0;
  pitch = -0.1;
  /**
   * The yaw the stick is read against: the camera's yaw, but held where it was while the stick, drawn back on foot,
   * walks him toward the picture and the picture comes round behind him (Gate 4, ctl-1).
   */
  moveYaw = 0;
  private turnBack = false;
  /** On foot with a foe held in the picture (play/combat.ts markFoe): the stick drawn back backs him off, facing it. */
  fighting = false;
  /** The yaw the picture is drawn at. In the saddle, the look thumb at rest, it is carried behind his heading and ahead of it into a turn. */
  view = 0;
  /** 0 third person .. 1 first person (eased). On foot only: in the saddle a ranged weapon is `shoulder`. */
  fp = 0;
  /** 0 the riding camera .. 1 the view over his shoulder, a ranged weapon in hand in the saddle (eased). */
  shoulder = 0;
  /** The look thumb's share of its speed: under 1 with the crosshair on a beast, on a phone (play/bow.ts). */
  aimSlow = 1;
  /** What the game wants: true while a ranged weapon is in hand. */
  wantFirst = false;
  /** 0..1 aim-down zoom. */
  aim = 0;
  wantAim = false;
  /** User zoom on the third-person distance. */
  zoom = 1;
  /** Trauma 0..1; shake is trauma squared. */
  trauma = 0;
  /** Extra pitch from recoil, radians; springs back. */
  recoil = 0;
  /**
   * Cinematic override: when set, the rig eases to this pose. Kept out of the land and what stands as the boom is,
   * unless `raw`: a pose put exactly where it says (the gate's lens self-tests, which put the lens in a rock on purpose).
   */
  cine: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; blend: number; raw?: boolean } | null = null;
  private cineW = 0;
  private cineLast: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; blend: number; raw?: boolean } | null = null;
  private dist = 5;
  private idle = 0;
  private fpRaw = 0;
  private shRaw = 0;
  /** 0 the picture is at `yaw` .. 1 it is carried by the ride. */
  private carry = 0;
  /** how far ahead of his heading the picture is carried now, rad */
  private lead = 0;
  /** 0 on foot .. 1 in the saddle (eased), and 0 a walk .. 1 the gallop (eased; a burst runs past 1) */
  private ride = 0;
  private pace = 0;
  /** metres a herd in front has opened the boom by */
  private open = 0;
  private eyeS = new THREE.Vector3();
  private eyeInit = false;
  private pivotY = 1.5;
  private lensShift = 0;
  /** m the lens is lifted over a body it would be in (eased down once it has passed) */
  private lift = 0;
  /** rad the picture is tipped down to keep him in it when the lens is drawn in close over him */
  private tilt = 0;
  /** rad: how far up the lens may look now (FIGHT_UP in a fight on foot, eased to) */
  private upCap = 0.95;
  private t = 0;
  private fovKick = 0;
  /** his sprint's rush on foot, eased (the lens a little wider as he sprints) */
  private footRush = 0;
  /** Seconds the transition takes. */
  switchTime = 0.34;
  groundAt: (x: number, z: number) => number = () => -1e9;
  /** m: how tall the grass grows there, 0 where none grows (set by the game, as world/grass.ts grows it). */
  grassAt: (x: number, z: number) => number = () => 0;

  constructor(cam: THREE.PerspectiveCamera) {
    this.cam = cam;
  }

  /** Unit forward of the picture on the ground plane. */
  forward(out: THREE.Vector3): THREE.Vector3 {
    return out.set(-Math.sin(this.view), 0, -Math.cos(this.view));
  }
  /** Full aim direction. */
  aimDir(out: THREE.Vector3): THREE.Vector3 {
    const cp = Math.cos(this.pitch + this.recoil);
    return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch + this.recoil), -Math.cos(this.yaw) * cp);
  }
  /** Yaw for a body (model faces +z) to face where the camera looks. */
  get bodyYaw(): number {
    return this.yaw + Math.PI;
  }
  /** The settings' shake (order 4.7a): off, a blow and a fall move the lens not at all. */
  shakeOn = true;
  shake(amount: number): void {
    if (!this.shakeOn) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }
  kick(pitch: number): void {
    this.recoil += pitch;
  }
  punchFov(deg: number): void {
    this.fovKick += deg;
  }

  /** true for the one pose snap() takes: whatever eases is put where it is going */
  private snapping = false;
  /**
   * The picture cut with him (a teleport, a room changed, a rescue): what was easing toward the old place (the
   * boom's length, the pivot, the lift over a body, the tilt down at him, a staged shot letting go) is dropped and the
   * lens is put where it belongs now, at once, before another frame is drawn. The swarm (r001, r002) found the lens
   * 30 m under the Golden Mound, still in the gold chamber, after "He has broken out of the mound" had moved him out.
   */
  snap(tg: CameraTarget, physics: Physics | null): void {
    this.dist = Infinity;
    this.pivotY = tg.mounted ? RIDE.pivot : 1.5;
    this.ride = tg.mounted ? 1 : 0;
    this.lift = 0;
    this.tilt = 0;
    this.open = 0;
    this.lead = 0;
    this.turnBack = false;
    this.eyeInit = false;
    this.footInit = false;
    if (!this.cine) {
      this.cineW = 0;
      this.cineLast = null;
    }
    if (physics && !this.fp) this.clearSide(tg, physics);
    this.snapping = true;
    try {
      this.update(0, STILL, tg, physics);
    } finally {
      this.snapping = false;
    }
  }

  /**
   * Put somewhere he did not choose the lens's side of (a waking, a rescue, a travel), the lens is turned to the
   * nearest side with room behind him for the boom: woken at a herders' fire with his back to a pine, the lens stood
   * over his head in its boughs (Gate 4, boss-kara-bek at -131,-94).
   */
  private clearSide(tg: CameraTarget, physics: Physics): void {
    const yaw = this.roomYaw(tg, physics);
    if (yaw !== null) this.yaw = this.view = this.moveYaw = yaw;
  }

  /** The yaw nearest the lens's own with SIDE_ROOM behind him for the boom (its own if it has it); null if none has. */
  private roomYaw(tg: CameraTarget, physics: Physics): number | null {
    const y = tg.pos.y + (tg.mounted ? RIDE.pivot : 1.5);
    const room = (yaw: number): number => physics.sphereCast(tg.pos.x, y, tg.pos.z, Math.sin(yaw), 0, Math.cos(yaw), 0.25, SIDE_ROOM, LENS_MASK);
    if (room(this.yaw) >= SIDE_ROOM) return this.yaw;
    for (let k = 1; k <= 8; k++) {
      for (const s of [1, -1]) {
        const yaw = wrapAngle(this.yaw + s * k * (Math.PI / 8));
        if (room(yaw) >= SIDE_ROOM) return yaw;
      }
    }
    return null;
  }

  /** s the boom has been held short with him standing, out of a fight (WALL), and where the picture is coming round to */
  private wallT = 0;
  private wallAt = 0;
  private wallYaw: number | null = null;
  /** 0..1: how far up over him overHead put the lens this frame (HEAD_OVER .. HEAD_CRANE) */
  private crane = 0;
  /** s a body has stood on the boom (BODY_HOLD) */
  private bodyT = 0;
  /** his feet's height as the lens follows it (followY), its climb in m/s, and the height a frame ago */
  private footY = 0;
  private footV = 0;
  private footLast = 0;
  private footInit = false;
  /** where he stood last frame across the ground (the trunk look-ahead's travel) */
  private lastX = NaN;
  private lastZ = NaN;
  /** the riding boom still being drawn in to where it may stand: the lens is let pass through what is across it */
  private lagging = false;

  /**
   * The lens follows his height smoothed (FOOT): the body's feet step a few millimetres to a few centimetres from one
   * frame to the next over the land's facets at a gallop, and the lens took every step, so the whole picture shook
   * under a steady horse (Jake 2026-12-15, "when running the screen shakes"). His climb is carried on (a slope is
   * followed with no lag); what is left is eased, and never more than FOOT.most off him.
   */
  private followY(y: number, dt: number): void {
    if (!this.footInit || this.snapping || Math.abs(y - this.footY) > FOOT.cut) {
      this.footY = this.footLast = y;
      this.footV = 0;
      this.footInit = true;
      return;
    }
    if (dt <= 0) return;
    this.footV = damp(this.footV, (y - this.footLast) / dt, FOOT.climb, dt);
    this.footLast = y;
    this.footY = clamp(damp(this.footY + this.footV * dt, y, FOOT.ease, dt), y - FOOT.most, y + FOOT.most);
  }

  update(dt: number, input: Input, tg: CameraTarget, physics: Physics | null): void {
    this.t += dt;
    const cam = this.cam;
    const portrait = cam.aspect < 1;

    // ---- look
    // (an aim a thumb can hold: slowed on a beast, play/bow.ts AIM_HOLD)
    const lx = input.lookX * this.aimSlow;
    const ly = input.lookY * this.aimSlow;
    const lay = portrait ? RIDE.tall : RIDE.wide;
    // a look by hand, a weapon raised to aim, a foot on the ground: the picture as it stands is the frame from here on
    if (this.carry > 0 && (lx !== 0 || ly !== 0 || this.wantFirst || !tg.mounted)) {
      this.yaw = this.view;
      this.carry = 0;
    }
    this.yaw -= lx;
    this.pitch += ly;
    if (lx !== 0 || ly !== 0) this.idle = 0;
    else this.idle += dt;
    const first = this.fp > 0.5 || this.shoulder > 0.5;
    // (on foot in a fight the lens looks up only so far, eased down to it as the fight starts: it stays over the
    // ground and on the foe, not under him looking at the sky)
    const upTo = tg.foe && tg.foe.r > 0 && !tg.mounted && !first && !this.wantFirst ? FIGHT_UP : 0.95;
    this.upCap = this.snapping ? upTo : upTo < this.upCap ? damp(this.upCap, upTo, 5, dt) : upTo;
    this.pitch = clamp(this.pitch, first ? -1.25 : -1.05, first ? 1.25 : this.upCap);
    if (input.wheel) this.zoom = clamp(this.zoom + input.wheel * 0.08, 0.55, 1.7);
    // a herd in front of the picture opens the boom until its shape is inside the frame, and tips the lens down on it
    const base = lerp(lay.near, lay.far, this.pace);
    let open = 0;
    if (tg.mounted && tg.herd.r > 0 && !this.wantFirst) {
      const hx = tg.herd.x - tg.pos.x;
      const hz = tg.herd.z - tg.pos.z;
      const along = -Math.sin(this.view) * hx - Math.cos(this.view) * hz;
      const across = Math.abs(Math.cos(this.view) * hx - Math.sin(this.view) * hz);
      const half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
      if (along > -tg.herd.r) open = clamp((tg.herd.r * 1.15 + across) / half - along - base, 0, base * RIDE.herdOpen) * smoothstep(RIDE.herdFar, RIDE.herdNear, Math.hypot(hx, hz));
    }
    this.open = damp(this.open, open, 1.2, dt);
    const ridePitch = lay.pitch + RIDE.herdPitch * clamp(this.open / (base * RIDE.herdOpen), 0, 1);
    // the stick's frame (Gate 4, ctl-1: S walked him at the camera and he swung at the viewer). On foot, out of a
    // fight, the stick drawn back takes its frame from where the picture is when it goes down and keeps it while it
    // is held, so he walks on the same way while the picture comes round behind him; a look by hand, the stick let go
    // or a fight gives the frame back to the picture
    const sm = Math.hypot(input.moveX, input.moveY);
    const fighting = !!(tg.foe && tg.foe.r > 0);
    this.fighting = fighting && !tg.mounted;
    const back = !tg.mounted && !fighting && !first && !this.wantFirst && sm > 0.3 && input.moveY < -0.5 * sm;
    if (lx !== 0 || ly !== 0 || sm < 0.15 || tg.mounted || fighting || first || this.wantFirst) this.turnBack = false;
    else if (back && !this.turnBack) {
      this.turnBack = true;
      this.moveYaw = this.yaw;
    }
    // drift behind the direction of travel when the look thumb rests (walking back, at once and briskly)
    const resting = !first && !this.wantFirst && this.idle > (tg.mounted ? RIDE.wait : this.turnBack ? 0.15 : 1.6);
    let dy = wrapAngle(tg.travelYaw - this.yaw);
    if (resting && tg.speed > (this.turnBack ? 0.5 : RIDE.moving)) {
      const rate = this.turnBack ? 2.4 : (tg.mounted ? 1.5 : 0.7) * smoothstep(1.2, 5, tg.speed) * (Math.abs(dy) > 2.6 ? 0 : 1);
      this.yaw += dy * (1 - Math.exp(-dt * rate));
      dy = wrapAngle(tg.travelYaw - this.yaw);
    }
    // in the saddle the picture is carried further than the frame: right behind his heading, and ahead of it into a
    // turn, which is the outside of the turn. Once taken up it is kept, through a halt, until a look by hand
    this.lead = damp(this.lead, tg.mounted ? clamp(tg.turn * RIDE.lead, -RIDE.leadMax, RIDE.leadMax) * smoothstep(0.5, 2.5, tg.speed) : 0, RIDE.leadEase, dt);
    if (tg.mounted && resting && (this.carry > 0 || (tg.speed > RIDE.moving && Math.abs(dy) <= 2.6))) {
      this.carry = Math.min(1, this.carry + dt * RIDE.take);
      this.pitch = damp(this.pitch, ridePitch, RIDE.settle, dt);
      // the thumb giving no line, nothing is being read against the frame: it comes round to the picture
      if (Math.hypot(input.moveX, input.moveY) < 0.15) this.yaw += wrapAngle(this.view - this.yaw) * (1 - Math.exp(-dt * 8));
    }
    // on foot in a fight: the foe is kept in the picture, beside him (the look thumb overrides it while it moves)
    const foe = tg.foe;
    if (!tg.mounted && foe && foe.r > 0 && !first && !this.wantFirst && this.idle > FIGHT.wait) {
      const fx = foe.x - tg.pos.x;
      const fz = foe.z - tg.pos.z;
      const fd = Math.hypot(fx, fz);
      if (fd > 0.5 && fd < FIGHT.far) {
        const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
        const keep = half * FIGHT.keep;
        const off = wrapAngle(Math.atan2(-fx, -fz) - this.yaw);
        if (Math.abs(off) > keep) this.yaw += (off - Math.sign(off) * keep) * (1 - Math.exp(-dt * FIGHT.turn));
      }
    }
    // on foot, standing, out of a fight, his back to a wall: the picture comes round to the nearest side with room
    // (once it has begun it comes all the way round, unless he moves, looks, fights or aims)
    const still = !!physics && !tg.mounted && !fighting && !first && !this.wantFirst && !this.cine && tg.speed < 0.5 && sm < 0.15 && this.idle >= WALL.wait;
    this.wallT = still && this.dist < WALL.short ? this.wallT + dt : 0;
    if (!still) this.wallYaw = null;
    else if (this.wallT > 0.4 || this.wallYaw !== null) {
      if (this.wallT > 0.4 && (this.wallYaw === null || this.t - this.wallAt > WALL.every)) {
        this.wallAt = this.t;
        this.wallYaw = this.roomYaw(tg, physics as Physics);
      }
      if (this.wallYaw !== null) {
        const off = wrapAngle(this.wallYaw - this.yaw);
        this.yaw += off * (1 - Math.exp(-dt * WALL.turn));
        if (Math.abs(off) < 0.02) this.wallYaw = null;
      }
    }
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    if (!this.turnBack) this.moveYaw = this.yaw;
    const carried = this.carry * this.carry * (3 - 2 * this.carry);
    this.view = carried > 0 ? wrapAngle(this.yaw + carried * wrapAngle(tg.travelYaw + this.lead - this.yaw)) : this.yaw;
    this.recoil = damp(this.recoil, 0, 9, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    this.fovKick = damp(this.fovKick, 0, 7, dt);

    // ---- first/third blend: first person on foot, over the shoulder in the saddle
    this.fpRaw = clamp(this.fpRaw + ((this.wantFirst && !tg.mounted ? 1 : -1) * dt) / this.switchTime, 0, 1);
    this.fp = this.fpRaw * this.fpRaw * (3 - 2 * this.fpRaw);
    this.shRaw = clamp(this.shRaw + ((this.wantFirst && tg.mounted ? 1 : -1) * dt) / this.switchTime, 0, 1);
    this.shoulder = this.shRaw * this.shRaw * (3 - 2 * this.shRaw);
    this.aim = damp(this.aim, this.wantAim && this.wantFirst ? 1 : 0, 14, dt);
    this.ride = damp(this.ride, tg.mounted ? 1 : 0, 6, dt);
    this.pace = damp(this.pace, tg.mounted ? clamp((tg.speed - RIDE.slow) / (RIDE.fast - RIDE.slow), 0, 1.25) : 0, RIDE.ease, dt);

    // ---- third-person pose
    const pitch = this.pitch + this.recoil;
    const cp = Math.cos(pitch);
    _d.set(-Math.sin(this.view) * cp, Math.sin(pitch), -Math.cos(this.view) * cp);
    _r.set(Math.cos(this.view), 0, -Math.sin(this.view));
    const targetPivot = tg.mounted ? RIDE.pivot : 1.5;
    this.pivotY = damp(this.pivotY, targetPivot, 6, dt);
    this.followY(tg.pos.y, dt);
    _p.set(tg.pos.x, this.footY + this.pivotY, tg.pos.z);
    // the riding boom: near at a walk, further back with his speed, and opened by a herd
    // ---- THE GALLOP'S LOOK (the graphics lane's one hunk, V2-FINISH 8): past a canter the lens stops backing off and
    // comes in behind him, he rides a little higher in the picture (`frame` less 0.05), which brings the lens down
    // (3.2 m over his feet at 7.8 m back becomes 2.3 m at 5.2), and the lens opens further: the ground goes by close
    // and fast, and he is larger in the picture at a gallop, not smaller. A burst brings it in and opens it a little
    // more. `gal` 0 a canter .. 1 the gallop; `surge` 0 the gallop .. 1 the top of a burst. Metres in: 2.6 and 1.1;
    // degrees: wide 5 and 4, tall 3 and 2.
    const gal = smoothstep(0.55, 1, this.pace), surge = clamp((this.pace - 1) * 4.4, 0, 1);
    const rideFrame = lay.frame - gal * 0.05;
    const rideWant = lerp(lay.near, lay.far, this.pace) - gal * 2.6 - surge * 1.1 + this.open;
    let want = lerp(4.5 * (portrait ? 1.22 : 1), rideWant, this.ride) * this.zoom * (tg.indoors ? 0.72 : 1);
    // looking up from below pulls in so the ground does not swallow the camera
    want *= lerp(1, 0.62, smoothstep(0.1, 0.9, pitch));
    // the riding lens: wider with his speed
    const rideFov = lerp(lay.fov[0], lay.fov[1], this.pace ** 1.5) + gal * (portrait ? 3 : 5) + surge * (portrait ? 2 : 4);
    // ---- (the gallop's look ends)
    // to the right of him; in a turn to the right, to his left: the outside
    const turned = this.lead / RIDE.leadMax;
    const side = lerp(portrait ? 0.32 : 0.62, lay.side * (turned < 0 ? Math.max(-1, 1 + 2 * turned) : 1), this.ride);
    // the rise that puts the horse's middle `frame` of the way down the picture when the lens is at the riding pitch
    const drop = Math.atan((2 * rideFrame - 1) * Math.tan((rideFov * Math.PI) / 360)) - ridePitch;
    const rideRise = RIDE.mid - RIDE.pivot + want * (Math.sin(ridePitch) + Math.cos(ridePitch) * Math.tan(drop));
    const rise = lerp(portrait ? 0.95 : 0.42, rideRise, this.ride);
    // the boom, from the pivot to where the lens would be; rock, a wall or the ground on it shortens it
    _o.copy(_d).multiplyScalar(-want).addScaledVector(_r, side);
    _o.y += rise * Math.cos(pitch);
    const reach = _o.length();
    let allowed = reach;
    if (physics) {
      // inside nothing (order 3.3; Gate 4 B26): rock, walls, the ground, a tree's trunk, and whatever else is drawn and
      // holds still (a banner and its pole, an awning, a crown), with room for the near plane and a little over; and on
      // foot a body standing behind him (drawn in close, the lens goes over his head: overHead; a body that comes at
      // the lens from the side has it lifted over: overBodies)
      const ux = _o.x / reach, uy = _o.y / reach, uz = _o.z / reach;
      let hit = physics.sphereCast(_p.x, _p.y, _p.z, ux, uy, uz, BOOM_BALL, reach + 0.3, LENS_MASK);
      // (a body shortens it only if it stands as tall as he does, swept from BODY_OVER over the pivot, and once it has
      // stood on the boom BODY_HOLD s: a wolf behind him drew the lens from 5.5 m to 2.7, and one springing at him
      // snatched it in onto his back, the pack gone from the picture; B6 rerun 2, faults 3 and 7)
      const body = tg.mounted ? Infinity : physics.sphereCast(_p.x, _p.y + BODY_OVER, _p.z, ux, uy, uz, BOOM_BALL, reach + 0.3, GROUP.ACTOR);
      this.bodyT = body < reach + 0.3 ? this.bodyT + dt : 0;
      if (this.bodyT > BODY_HOLD || this.snapping) hit = Math.min(hit, body);
      // a crown shortens it only so far (LEAF_KEEP): past that the lens goes into the leaves, not into him
      const leaf = physics.sphereCast(_p.x, _p.y, _p.z, ux, uy, uz, BOOM_BALL, reach + 0.3, GROUP.LEAVES);
      allowed = Math.min(reach, Math.max(0.5, hit - 0.12), Math.max(LEAF_KEEP, leaf - 0.12));
      // (the land alone across the boom, the crest he has just ridden over: drawn in at LAND_IN, not in one frame. At
      // a gallop over a rise the lens jumped 2 to 4 m nearer from one frame to the next; keepOut below keeps it out of
      // the ground meanwhile)
      if (allowed < this.dist && !this.snapping && allowed >= hit - 0.13) {
        const thing = physics.sphereCast(_p.x, _p.y, _p.z, ux, uy, uz, BOOM_BALL, reach + 0.3, THING_MASK);
        if (thing > hit + 0.01 && (this.bodyT <= BODY_HOLD || body > hit + 0.01)) allowed = Math.max(allowed, damp(this.dist, allowed, LAND_IN, dt));
      }
      // (in the saddle, a tree's trunk that will be across the boom TRUNK_AHEAD s on draws it in now, at LAND_IN: one
      // galloped past came across it and drew the lens in 2.3 m in one frame. Easing it once there cannot work, the
      // eased lens would stand in the trunk)
      if (this.ride > 0.5 && !this.snapping && dt > 0 && this.lastX === this.lastX) {
        const ax = ((tg.pos.x - this.lastX) / dt) * TRUNK_AHEAD, az = ((tg.pos.z - this.lastZ) / dt) * TRUNK_AHEAD;
        const a2 = ax * ax + az * az;
        // (from a walk up; not across a place he was put at once)
        if (a2 > 1 && a2 < (30 * TRUNK_AHEAD) ** 2) {
          // (at four points along the way: a cast that starts inside a trunk does not see it)
          let ahead = Infinity;
          // (and with a fat ball, here and on: a trunk or a post that comes at the boom from the side, as the horse turns
          // along what it meets or the lens swings, is drawn in for before it is on it; at the close gallop lens these
          // still jumped 1.5 to 5 m in a frame through the woods)
          for (let k = 0; k <= 4; k++) ahead = Math.min(ahead, physics.sphereCast(_p.x + (ax * k) / 4, _p.y, _p.z + (az * k) / 4, ux, uy, uz, k ? BOOM_BALL : BOOM_FAT, reach + 0.3, THING_MASK));
          const there = Math.max(0.5, ahead - 0.12);
          if (there < this.dist) allowed = Math.min(allowed, damp(this.dist, there, LAND_IN, dt));
        }
      }
    }
    this.lastX = tg.pos.x;
    this.lastZ = tg.pos.z;
    // (in the saddle never faster than RIDE_IN: 0.47 m a frame at 60, 0.23 at 120; what came across the boom too
    // fast to be drawn in for is passed through for those frames, not snapped to)
    if (allowed < this.dist) this.dist = this.ride > 0.5 && !this.snapping ? Math.max(allowed, this.dist - RIDE_IN * dt) : allowed;
    else this.dist = Math.min(allowed, this.dist + dt * 7);
    this.lagging = this.dist > allowed + 0.01;
    _tp.copy(_p).addScaledVector(_o, clamp(this.dist / reach, 0, 1));
    // over the land, and over the grass there (GRASS); a look up that would take the lens down into the grass is let
    // go of until it is over it, so the lens stays on its boom, back from him, not pushed up into his back
    const g0 = this.groundAt(_tp.x, _tp.z);
    const g = g0 + Math.max(0.3, this.grassAt(_tp.x, _tp.z) * GRASS.over + GRASS.clear);
    if (!tg.indoors && _tp.y < g) {
      const inGrass = g - Math.max(_tp.y, g0 + 0.3);
      if (inGrass > 0.02 && pitch > 0 && !this.snapping) this.pitch = Math.max(0, this.pitch - inGrass / Math.max(1, this.dist * 0.8));
      _tp.y = g;
    }
    // squeezed in on the horse, the lens goes over the rider's head, not into his back; on foot the same, nearer him
    this.crane = 0;
    if (this.ride > 0.5) this.clear(_tp, tg);
    else this.overHead(_tp, tg);

    // ---- first-person pose: a steadied head
    if (!this.eyeInit) {
      this.eyeS.copy(tg.eye);
      this.eyeInit = true;
    }
    // the eye rides the head exactly in the plane; only the bob is steadied
    this.eyeS.x = tg.eye.x;
    this.eyeS.z = tg.eye.z;
    this.eyeS.y += (tg.eye.y - this.eyeS.y) * (1 - Math.exp(-dt * 26));

    // ---- over his shoulder in the saddle: behind his eye along the aim, to his right and above, clear of the horse
    if (this.shoulder > 0.001) {
      const S = portrait ? RIDE.shoulder.tall : RIDE.shoulder.wide;
      const back = S.back * lerp(1, 0.6, smoothstep(0.1, 0.9, pitch));
      _o.copy(_d).multiplyScalar(-back).addScaledVector(_r, S.side);
      _o.y += S.up;
      const len = _o.length();
      let ok = len;
      if (physics) {
        const hit = physics.sphereCast(this.eyeS.x, this.eyeS.y, this.eyeS.z, _o.x / len, _o.y / len, _o.z / len, 0.26, len + 0.3, LENS_MASK);
        ok = Math.min(len, Math.max(0.3, hit - 0.12));
      }
      _s.copy(this.eyeS).addScaledVector(_o, ok / len);
      const gs = this.groundAt(_s.x, _s.z) + 0.3;
      if (!tg.indoors && _s.y < gs) _s.y = gs;
      this.clear(_s, tg);
      _tp.lerp(_s, this.shoulder);
    }

    cam.position.lerpVectors(_tp, this.eyeS, this.fp);
    // ---- the lens in nothing solid (clip QA C): the boom's cast is a ball from the pivot, which a pivot already
    // against a trunk, a bank under the lens or the lift over the rider's head can leave in the hillside or a bole.
    // The near plane's ball is tested where the lens ends up, and if it is in anything it is drawn in toward the
    // pivot (over the shoulder: the eye) until it is clear
    // (in the saddle the line in runs to a point over his head, so a lens drawn in comes down on his hat, not into it)
    if (physics && this.fp < 0.5) {
      this.overBodies(cam.position, physics, dt);
      // (on foot the same: drawn in toward his chest the lens came to rest in his head)
      // (drawn in over him on foot, the line in is from as high as the lens went: it is drawn in off a wall, not down)
      const pivot = this.shoulder > 0.5 ? this.eyeS : _hp.set(_p.x, Math.max(_p.y, this.footY + (this.ride > 0.5 ? RIDE.over : lerp(HEAD_OVER, HEAD_CRANE, this.crane))), _p.z);
      if (!this.lagging) this.keepOut(cam.position, pivot, this.eyeS, physics, tg.indoors);
    }
    // ---- him in the picture: a lens drawn in close over him (a tent, a wall behind him) looks down at him, as far as
    // keeps his middle in the lower part of the picture, not out over his head past him (Gate 4 B26, after-frames)
    let tiltTo = 0;
    if (this.fp < 0.5 && this.shoulder < 0.5 && this.cineW < 0.5) {
      const flat = Math.max(0.3, Math.hypot(cam.position.x - tg.pos.x, cam.position.z - tg.pos.z));
      const down = Math.atan2(cam.position.y - (this.footY + (tg.mounted ? 1.9 : 1.1)), flat);
      // (right over him, lower in it: the picture is of what is in front of him, the foe he faces from a wall)
      tiltTo = Math.max(0, down - ((cam.fov * Math.PI) / 180) * lerp(0.3, 0.36, this.crane) + pitch);
    }
    this.tilt = this.snapping ? tiltTo : tiltTo > this.tilt ? damp(this.tilt, tiltTo, 10, dt) : damp(this.tilt, tiltTo, 3, dt);
    const look = pitch - this.tilt;

    // ---- shake
    const sh = this.trauma * this.trauma;
    const t = this.t * 31;
    const sy = sh * 0.035 * (Math.sin(t * 1.3) + Math.sin(t * 2.7 + 1.1) * 0.5);
    const sx = sh * 0.03 * (Math.sin(t * 1.7 + 4.0) + Math.sin(t * 3.1) * 0.5);
    const sz = sh * 0.03 * Math.sin(t * 2.1 + 2.0);
    _e.set(look + sx, this.view + sy, sz);
    cam.quaternion.setFromEuler(_e);

    // ---- field of view
    const sfov = (portrait ? RIDE.shoulder.tall : RIDE.shoulder.wide).fov;
    // (his sprint's rush eased in and out, never a step: a sprint going on and off widened and narrowed the lens by
    // 2.4 degrees from one frame to the next, and the screen shook as he ran, Jake 2026-12-15)
    const rushTo = tg.mounted ? 0 : tg.rush;
    this.footRush = this.snapping ? rushTo : damp(this.footRush, rushTo, 3, dt);
    const tpFov = lerp(lerp((portrait ? 66 : 50) + this.footRush * 4, rideFov, this.ride), lerp(sfov[0], sfov[1], this.aim), this.shoulder);
    const fpFov = lerp(portrait ? 74 : 60, portrait ? 52 : 40, this.aim);
    let fov = lerp(tpFov, fpFov, this.fp) + this.fovKick;

    // ---- cinematic override
    if (this.cine) this.cineLast = this.cine;
    const c = this.cineLast;
    const cw = this.cine ? this.cine.blend : 0;
    this.cineW = damp(this.cineW, cw, 4.5, dt);
    // ease, so the move starts and lands softly
    if (c && this.cineW > 0.001) {
      cam.position.lerp(c.pos, this.cineW);
      // a staged shot, and the way to it, is kept out of the land and what stands as the boom is, on the line in from
      // what it looks at (the swarm, r002: a talk's shot stood 4.65 m in the hill behind the speaker)
      if (physics && !c.raw) this.keepOut(cam.position, c.look, this.eyeS, physics, tg.indoors);
      const q = cam.quaternion.clone();
      cam.lookAt(c.look);
      cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), this.cineW);
      fov = lerp(fov, c.fov, this.cineW);
    }
    // on a wide screen the hotbar sits under the rider: shift the lens so the whole figure, boots and
    // hooves included, stands clear above it (not in first person, where the centre is the aim, nor in staged shots)
    const shift = portrait ? 0 : 0.085 * (1 - this.fp) * (1 - this.shoulder) * (1 - this.cineW);
    if (Math.abs(shift - this.lensShift) > 0.0004 || (shift === 0 && this.lensShift !== 0)) {
      this.lensShift = shift;
      // setViewOffset sets aspect = fullWidth / fullHeight, so the full view is given the window's shape;
      // only the ratios of the view to the full view reach the projection, so a later resize keeps it true
      if (shift > 0) cam.setViewOffset(cam.aspect, 1, 0, shift, cam.aspect, 1);
      else cam.clearViewOffset();
    }
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
    input.lookScale = lerp(1, lerp(0.8, 0.42, this.aim), Math.max(this.fp, this.shoulder));
  }

  /** The ball round the lens that reaches its near plane's corners, and a little over (tools/gate/lens/watch.js measures the same). */
  private lensR(): number {
    const cam = this.cam;
    const t = Math.tan((cam.fov * Math.PI) / 360) / (cam.zoom || 1);
    let shift = 0;
    if (cam.view && cam.view.enabled) shift = Math.abs(cam.view.offsetY) / (cam.view.fullHeight || 1) + Math.abs(cam.view.offsetX) / (cam.view.fullWidth || 1);
    const hh = t * (1 + 2 * shift);
    const hw = t * cam.aspect * (1 + 2 * shift);
    return cam.near * Math.sqrt(1 + hh * hh + hw * hw) + LENS_SLACK;
  }

  private lensIn(x: number, y: number, z: number, r: number, physics: Physics, indoors: boolean): boolean {
    // what stands is kept a clearance off; the land only its near plane's ball
    if (physics.overlapsBall(x, y, z, r + LENS_CLEAR, THING_MASK)) return true;
    if (physics.overlapsBall(x, y, z, r, GROUP.TERRAIN)) return true;
    // (a ball wholly under the land touches none of its triangles)
    if (indoors) return false;
    const h = physics.terrainHeightAt(x, z);
    return Number.isFinite(h) && y - r < h;
  }

  /** Draw the lens at `at` in along the line from `from` until its near plane is in nothing solid. */
  private keepOut(at: THREE.Vector3, pivot: THREE.Vector3, eye: THREE.Vector3, physics: Physics, indoors: boolean): void {
    const r = this.lensR();
    if (!this.lensIn(at.x, at.y, at.z, r, physics, indoors)) return;
    let lo = 0;
    let hi = 1;
    // the line in is from the pivot; a pivot in it (it stands out to his side, and he rides past a bole) takes the
    // line from his eye instead, which no trunk or bank can be in
    // (first a point higher over his head: a line in from his eye ends in his head)
    let from = pivot;
    if (this.lensIn(pivot.x, pivot.y, pivot.z, r, physics, indoors)) {
      from = _hi.set(pivot.x, pivot.y + PIVOT_UP, pivot.z);
      if (pivot === eye || this.lensIn(from.x, from.y, from.z, r, physics, indoors)) from = eye;
    }
    if (this.lensIn(from.x, from.y, from.z, r, physics, indoors)) {
      // the pivot itself is in it (pressed to a bole, under a bank): the farthest clear place on the line, else up
      // from where the lens is, until clear
      for (let k = 9; k >= 1; k--) {
        const m = k / 10;
        const x = from.x + (at.x - from.x) * m;
        const y = from.y + (at.y - from.y) * m;
        const z = from.z + (at.z - from.z) * m;
        if (!this.lensIn(x, y, z, r, physics, indoors)) {
          at.set(x, y, z);
          return;
        }
      }
      // (beside a bole, lifted over his head: a step aside, round a ring a quarter of a metre at a time)
      for (let s = 0.25; s <= 1; s += 0.25) {
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const x = at.x + Math.sin(a) * s, z = at.z + Math.cos(a) * s;
          if (!this.lensIn(x, at.y, z, r, physics, indoors)) {
            at.x = x;
            at.z = z;
            return;
          }
        }
      }
      for (let k = 1; k <= 8; k++) {
        if (!this.lensIn(at.x, at.y + k * 0.25, at.z, r, physics, indoors)) {
          at.y += k * 0.25;
          return;
        }
      }
      return;
    }
    for (let k = 0; k < 8; k++) {
      const m = (lo + hi) / 2;
      if (this.lensIn(from.x + (at.x - from.x) * m, from.y + (at.y - from.y) * m, from.z + (at.z - from.z) * m, r, physics, indoors)) hi = m;
      else lo = m;
    }
    at.set(from.x + (at.x - from.x) * lo, from.y + (at.y - from.y) * lo, from.z + (at.z - from.z) * lo);
  }

  /**
   * On foot, a lens drawn in close to him (a wall, a pillar, a stone behind him) goes up over his head and looks down
   * past it, instead of into the back of his head or his face (Gate 4 B26: a3s-c3-1, kb-b10-1, bg-h).
   */
  private overHead(at: THREE.Vector3, tg: CameraTarget): void {
    const d = Math.hypot(at.x - tg.pos.x, at.z - tg.pos.z);
    if (d >= HEAD_REACH) return;
    // (nearer in, higher and drawn in over him, off the wall behind: out of the near fade; keepOut brings it down
    // under a low roof)
    const out = smoothstep(HEAD_REACH * HEAD_IN, HEAD_REACH, d);
    const low = Math.max(this.footY, tg.pos.y) + lerp(HEAD_CRANE, HEAD_OVER, out);
    if (at.y >= low) return;
    at.y = lerp(low, at.y, out);
    this.crane = 1 - out;
    const k = 1 - 0.8 * (1 - out);
    at.x = tg.pos.x + (at.x - tg.pos.x) * k;
    at.z = tg.pos.z + (at.z - tg.pos.z) * k;
  }

  /** A lens in a body (a beast, a man, the horse: their capsules) is lifted over it, a step at a time. */
  private overBodies(at: THREE.Vector3, physics: Physics, dt: number): void {
    const r = this.lensR() + LENS_CLEAR;
    let want = 0;
    if (physics.overlapsBall(at.x, at.y, at.z, r, GROUP.ACTOR)) {
      want = BODY_LIFT;
      for (let k = 1; k * BODY_STEP <= BODY_LIFT; k++) {
        if (!physics.overlapsBall(at.x, at.y + k * BODY_STEP, at.z, r, GROUP.ACTOR)) {
          want = k * BODY_STEP;
          break;
        }
      }
    }
    // up at once, down softly once the body has gone by
    this.lift = Math.max(want, damp(this.lift, want, 3, dt));
    at.y += this.lift;
  }

  /** In the saddle the lens stays out of the horse and the man on him: near them it keeps above the rider's head. */
  private clear(at: THREE.Vector3, tg: CameraTarget): void {
    const d = Math.hypot(at.x - tg.pos.x, at.z - tg.pos.z);
    // (a floor over his head: from the higher of his feet and the lens's follow of them)
    const low = Math.max(this.footY, tg.pos.y) + lerp(RIDE.over, RIDE.floor, smoothstep(RIDE.reach * 0.55, RIDE.reach, d));
    if (at.y < low) at.y = low;
  }
}
