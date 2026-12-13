// Climbing in the game (V2-BUILD 6.1): the climb (src/game/climb.ts) on the rider's body, its marks on the rock,
// its camera, and each route as a step (7.14). The player hook (Player.climb) hands it the body each frame on foot:
// in the air it takes a marked hold in reach; on the wall it reads the stick against the wall (up is up the face,
// sideways is along the lip), the jump (leap to the hold the stick points at, or pull up over a lip with ground on
// top) and crouch or dodge (let go).
//
// The marks are working stand-ins until the graphics lane draws them (scratchpad notes-for-fable.md, "the climb"):
// a pale worn lip along every ledge, chalk-pale, with a knot of blue rag at each end, the hunters' sign. The pose
// on the wall is a stand-in too: arms up to the lip, legs hanging.

import * as THREE from 'three';
import type { Input } from '../core/input.ts';
import type { CameraRig } from '../core/camera.ts';
import { GROUP, type Physics } from '../core/physics.ts';
import { clamp, dampAngle, lerp } from '../core/math.ts';
import { BONE } from '../actors/humanoid.ts';
import type { ClimbHook, Player } from '../actors/player.ts';
import { CLIMB, ClimbStep, Climber, type ClimbRoute, type Intent, climbFrame, ledgeLength, leapTarget, lipAt, lipNear, takeable, type Hold } from '../game/climb.ts';
import { paintMaterial } from '../gfx/materials.ts';

/** What the climb needs of the game. */
export interface ClimbGame {
  /** a story flag: set it (the step's pay), and whether it is set (a save that holds it) */
  setFlag(flag: string): void;
  hasFlag(flag: string): boolean;
  /** a word on the screen */
  banner(title: string, sub: string): void;
}

/** What a retry puts back: the rider standing where he stood before he took the first hold, as he was. */
interface ClimbSnap {
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  stamina: number;
}

/** A mark on a ledge: from s0 to s1 along it (the whole lip). The test holds every ledge to one. */
export interface LedgeMark {
  route: string;
  ledge: string;
  s0: number;
  s1: number;
}

const PALE = new THREE.Color(0xd9d0b8);
const RAG = new THREE.Color(0x3d6fb0);

export class Climbing implements ClimbHook {
  readonly routes: ClimbRoute[];
  readonly climber = new Climber();
  readonly steps = new Map<string, ClimbStep>();
  readonly marks: LedgeMark[] = [];
  readonly group = new THREE.Group();
  /** the climb's lens while he is on the wall (the rig's staged pose) */
  readonly cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 55, blend: 1 };
  private player: Player;
  private physics: Physics | null;
  private game: ClimbGame;
  /** where he last stood, and as he was: what a retry puts back */
  private stood: ClimbSnap = { x: 0, y: 0, z: 0, yaw: 0, hp: 100, stamina: 100 };
  private failT = 0;
  private camOn = false;
  private poseT = 0;

  constructor(player: Player, routes: ClimbRoute[], game: ClimbGame, physics: Physics | null = null, scene: THREE.Object3D | null = null) {
    this.player = player;
    this.routes = routes;
    this.game = game;
    this.physics = physics;
    for (const r of routes) {
      const step = new ClimbStep(r, {
        save: () => ({ ...this.stood }),
        load: (snap) => this.putBack(snap as ClimbSnap),
        pay: () => this.game.setFlag(r.flag),
      });
      if (game.hasFlag(r.flag)) step.done();
      this.steps.set(r.id, step);
    }
    this.buildMarks();
    if (scene) scene.add(this.group);
  }

  // ------------------------------------------------------------------ the hook

  move(dt: number, input: Input, rig: CameraRig, live: boolean): boolean {
    const P = this.player;
    const c = this.climber;
    c.event = '';
    if (!c.on) {
      c.noGrab = Math.max(0, c.noGrab - dt);
      if (P.body.grounded) {
        this.stood = { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw, hp: P.hp, stamina: P.stamina };
        // the prompt pressed under a marked lip: up to it in one spring
        const u = live && !P.busy && input.hit('interact') ? this.under() : null;
        if (!u) return false;
        c.springTo(u, P.pos.x, P.pos.y, P.pos.z, P.yaw);
        this.steps.get(u.route.id)?.begin();
        return this.place();
      }
      if (!live || P.mounted || P.swimming || P.room !== '' || P.busy) return false;
      if (!c.tryGrab(this.routes, P.pos.x, P.pos.y, P.pos.z, P.yaw)) return false;
      this.steps.get(c.hold!.route.id)?.begin();
      return this.place();
    }
    const o = c.step(dt, live ? this.intent(input, rig) : { side: 0, up: 0, jump: false, drop: false });
    if (o.kind === 'drop') {
      P.body.teleport(c.x, c.y, c.z);
      P.letGo(o.vx, o.vy, o.vz);
      P.crouching = false;
      return false;
    }
    if (o.kind === 'top') {
      P.teleport(c.x, c.y + 0.05, c.z, c.yaw);
      return false;
    }
    return this.place();
  }

  /** The body where the climb has it. */
  private place(): boolean {
    const P = this.player;
    const c = this.climber;
    P.body.teleport(c.x, c.y, c.z);
    P.yaw = c.yaw;
    P.vel.set(0, 0, 0);
    P.anim.s.speed = 0;
    P.anim.s.moveYaw = 0;
    return true;
  }

  /** The stick against the wall: up the face, and along the lip (screen right is +s when the lens faces the wall). */
  private intent(input: Input, rig: CameraRig): Intent {
    const h = this.climber.hold;
    let side = 0;
    if (h) {
      const p = lipAt(h.ledge, h.s);
      const along = Math.cos(rig.yaw) * p.tx - Math.sin(rig.yaw) * p.tz;
      side = input.moveX * (along < 0 ? -1 : 1);
    }
    return { side, up: input.moveY, jump: input.hit('jump') || input.hit('interact'), drop: input.hit('crouch') || input.hit('dodge') };
  }

  /** The stand-in pose: the hands up at the lip, the legs hanging; through a pull up the arms come down. */
  pose(): void {
    const c = this.climber;
    const b = this.player.human.bones;
    const up = c.mode === 'pull' ? 1 - clamp((c.t - 0.35) / 0.65, 0, 1) : 1;
    const a = lerp(0, Math.PI - 0.28, up);
    b[BONE.armL].rotation.set(-a, 0, 0.12 * up);
    b[BONE.armR].rotation.set(-a, 0, -0.12 * up);
    b[BONE.foreL].rotation.set(-0.25 * up, 0, 0);
    b[BONE.foreR].rotation.set(-0.25 * up, 0, 0);
    // the legs hang and sway a little, the feet finding the rock
    const sw = Math.sin((this.poseT += 1 / 60) * 2.1) * 0.08;
    b[BONE.thighL].rotation.set(-0.18 + sw, 0, 0);
    b[BONE.thighR].rotation.set(-0.1 - sw, 0, 0);
    b[BONE.shinL].rotation.set(0.35, 0, 0);
    b[BONE.shinR].rotation.set(0.25, 0, 0);
    this.player.human.root.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------------ each frame, after the rider's

  update(dt: number, rig: CameraRig): void {
    const P = this.player;
    const c = this.climber;
    for (const [id, step] of this.steps) {
      if (step.state !== 'passed' && this.game.hasFlag(step.route.flag)) step.done();
      step.update({ x: P.pos.x, y: P.pos.y, z: P.pos.z, grounded: P.body.grounded, climbing: P.climbing && c.hold?.route.id === id });
      if (step.state === 'failed') {
        if (this.failT === 0) this.game.banner('You fell', 'Begin the climb again');
        this.failT += dt;
        if (this.failT > 2.5) {
          this.failT = 0;
          step.retry();
        }
      }
    }
    // the lens: square to the wall, the climber and the next hold in a portrait frame
    if (c.on && c.hold && P.alive) {
      const p = lipAt(c.hold.ledge, c.hold.s);
      const f = climbFrame(c, c.next(), p.nx, p.nz, this.cam.fov, rig.cam.aspect);
      this.cam.look.set(f.look.x, f.look.y, f.look.z);
      this.cam.pos.set(f.pos.x, f.pos.y, f.pos.z);
      // nothing between the lens and the wall: the rock it stands in front of, the ground under it
      if (this.physics) {
        const dx = f.pos.x - f.look.x;
        const dy = f.pos.y - f.look.y;
        const dz = f.pos.z - f.look.z;
        const len = Math.hypot(dx, dy, dz);
        const hit = this.physics.sphereCast(f.look.x + p.nx * 0.6, f.look.y, f.look.z + p.nz * 0.6, dx / len, dy / len, dz / len, 0.25, len, GROUP.TERRAIN | GROUP.STATIC);
        if (hit < len - 0.6) this.cam.pos.set(f.look.x + p.nx * 0.6 + (dx / len) * Math.max(0.8, hit), f.look.y + (dy / len) * Math.max(0.8, hit), f.look.z + p.nz * 0.6 + (dz / len) * Math.max(0.8, hit));
      }
      rig.cine = this.cam;
      this.camOn = true;
      // the stick reads against the wall: the rig's yaw comes round to face it
      rig.yaw = dampAngle(rig.yaw, Math.atan2(p.nx, p.nz), 5, dt);
    } else if (this.camOn) {
      this.camOn = false;
      if (rig.cine === this.cam) rig.cine = null;
    }
  }

  /**
   * The prompt (V2-BUILD 7.16: the one prompt names what the world offers, "climb" among it): on the wall, what the
   * jump does there; standing under a marked lip in reach of a jump, 'Climb'. '' for nothing.
   */
  prompt(): string {
    const P = this.player;
    const c = this.climber;
    if (c.on) {
      if (c.mode !== 'hang' || !c.hold) return '';
      if (c.hold.ledge.top) return 'Pull up';
      return leapTarget(c.hold.route, c.hold.ledge, c.hold.s, 0, 1) ? 'Climb' : '';
    }
    return this.under() ? 'Climb' : '';
  }

  /** Standing under a marked lip in reach of a jump, facing it or not: the hold over him. */
  private under(): Hold | null {
    const P = this.player;
    if (P.mounted || !P.body.grounded || !P.alive || P.room !== '') return null;
    for (const r of this.routes) {
      for (const L of r.ledges) {
        const rise = L.y - P.pos.y;
        if (rise < CLIMB.reach - 0.2 || rise > CLIMB.reach + 1.6 || !takeable(L)) continue;
        const n = lipNear(L, P.pos.x, P.pos.z);
        if (n.over < 0.2 && n.out > 0 && n.out < 1.6) return { route: r, ledge: L, s: clamp(n.s, CLIMB.endIn, ledgeLength(L) - CLIMB.endIn) };
      }
    }
    return null;
  }

  /** A retry: the rider put back where he stood before the first hold, as he was then. */
  private putBack(s: ClimbSnap): void {
    const P = this.player;
    if (this.climber.on) this.climber.release();
    P.teleport(s.x, s.y + 0.05, s.z, s.yaw);
    P.hp = Math.max(P.hp, s.hp);
    P.stamina = s.stamina;
    P.climbing = false;
  }

  // ------------------------------------------------------------------ the marks

  /** Every ledge drawn with its mark: a pale lip along its whole length and a blue rag at each end. */
  private buildMarks(): void {
    const pos: number[] = [];
    const nrm: number[] = [];
    const col: number[] = [];
    const quad = (a: number[], b: number[], cc: number[], d: number[], n: number[], k: THREE.Color): void => {
      for (const v of [a, b, cc, a, cc, d]) {
        pos.push(v[0], v[1], v[2]);
        nrm.push(n[0], n[1], n[2]);
        col.push(k.r, k.g, k.b);
      }
    };
    for (const r of this.routes) {
      for (const L of r.ledges) {
        const len = ledgeLength(L);
        const n = Math.max(1, Math.ceil(len / 0.3));
        for (let i = 0; i < n; i++) {
          const p0 = lipAt(L, (i / n) * len);
          const p1 = lipAt(L, ((i + 1) / n) * len);
          // the lip's top, 0.16 deep out from the rock, and its face, 0.08 down
          const o = 0.16;
          const top0 = [p0.x, L.y, p0.z];
          const top1 = [p1.x, L.y, p1.z];
          const out0 = [p0.x + p0.nx * o, L.y, p0.z + p0.nz * o];
          const out1 = [p1.x + p1.nx * o, L.y, p1.z + p1.nz * o];
          const low0 = [out0[0], L.y - 0.08, out0[2]];
          const low1 = [out1[0], L.y - 0.08, out1[2]];
          quad(top0, top1, out1, out0, [0, 1, 0], PALE);
          quad(out0, out1, low1, low0, [p0.nx, 0, p0.nz], PALE);
        }
        // a knot of blue rag at each end, hanging below the lip
        for (const s of [0.05, len - 0.05]) {
          const p = lipAt(L, s);
          const x = p.x + p.nx * 0.1;
          const z = p.z + p.nz * 0.1;
          const w = 0.07;
          quad([x - p.tx * w, L.y - 0.02, z - p.tz * w], [x + p.tx * w, L.y - 0.02, z + p.tz * w], [x + p.tx * w * 0.6, L.y - 0.34, z + p.tz * w * 0.6], [x - p.tx * w * 0.6, L.y - 0.34, z - p.tz * w * 0.6], [p.nx, 0, p.nz], RAG);
        }
        this.marks.push({ route: r.id, ledge: L.id, s0: 0, s1: len });
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aData', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    const mesh = new THREE.Mesh(geo, paintMaterial({ wrap: 0.4, brush: 0.05, doubleSide: true }));
    mesh.name = 'ledge-marks';
    mesh.frustumCulled = false;
    this.group.add(mesh);
  }
}

/** The climb's own numbers, for the bot and the board. */
export { CLIMB };
