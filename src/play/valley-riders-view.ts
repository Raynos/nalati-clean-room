// What the ten riders look like (order 5.1): each the one human in his own coat on the one horse in his own coat
// and marks, by the day src/play/valley-riders.ts gives him. Within about 40 m he wears his built body (the
// rider lane's people base, in a cloth of his own: docs/look/people/README.md); farther off he is V1's figure in
// his colours. His name is over him near by, and his answer to a gesture shows under it.
//
// The player's four gestures: G (the pad's Right, or a rider's name tapped) tapped is a greeting; held, the four
// are put up and go round one after the other until it is let go, and the one lit is made.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { clamp, damp, wrapAngle } from '../core/math.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human, type HumanLook } from '../actors/humanoid.ts';
import { FarRiders } from './far-riders.ts';
import { HumanAnimator } from '../actors/animator.ts';
import { newAnim, type QuadAnim } from '../actors/quadruped.ts';
import type { Figure } from '../actors/figure.ts';
import type { TagInfo } from '../ui/floaters.ts';
import { type GestureKind, GESTURES, RIDERS } from '../game/data/riders.ts';
import { CALL_LINE, type OpenAt, type RiderNow, ValleyRiders } from './valley-riders.ts';

/** He wears his built body within this of the lens (fetched a little before), and lets it go past the last. */
const BUILT = { fetch: 62, keep: 40, letGo: 95 };
/** Beyond this he is not drawn; beyond the second his figure is not moved. */
const DRAWN = 320, POSED = 160;
/**
 * Past `far` m a rider is his far figure, in the saddle or on his feet (far-riders.ts: all ten one draw of some two
 * thousand triangles), not his V1 figure (15.6k triangles and two draws each) or his built one; and on the phone his
 * horse's near level is drawn inside `near` m. The phone's budget for all ten is 50k triangles and ten draws.
 */
const FAR = { desktop: { far: 160, near: 25 }, phone: { far: 40, near: 12 } };
/** The clip each gesture is made with, by him and by the player, and how long it takes. */
export const GESTURE_CLIP: Record<GestureKind, [clip: string, seconds: number]> = {
  greet: ['wave', 1.4], thanks: ['thank', 1.5], point: ['point', 1.5], whip: ['whip', 1.6],
};
const WORD: Record<GestureKind, string> = { greet: 'Greet', thanks: 'Thanks', point: 'Point', whip: 'Raise the whip' };
/** Held, the four go round this fast (seconds each). */
const PICK_S = 0.65;

const _seat = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qg = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);

interface Body {
  human: Human;
  anim: HumanAnimator;
  /** his built body, while worn; `asked`: being fetched */
  figure: Figure | null;
  asked: boolean;
  stride: Gait;
  an: QuadAnim;
  /** 1 in the saddle .. 0 on his feet: he gets down and up over a moment, never in a frame */
  ride: number;
  /** his horse last frame, for the ground covered and the turn */
  px: number;
  pz: number;
  pyaw: number;
  /** his facing on foot (he turns to the one he answers) */
  yaw: number;
  /** the slot his horse is drawn in (-1 none) */
  slot: number;
  /** the answer playing: its clip and how far through */
  act: string;
  actT: number;
  actDur: number;
  answered: object | null;
}

const CSS = `
.vr-pick { position: absolute; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 168px); transform: translateX(-50%); display: none; gap: 6px; pointer-events: none;
  font: 600 13px/1 "Avenir Next", "Segoe UI", system-ui, sans-serif; color: #f6efe0; }
.vr-pick.on { display: flex; }
.vr-pick span { padding: 7px 11px; border-radius: 14px; background: rgba(17, 15, 24, 0.62); border: 1px solid rgba(255, 240, 206, 0.28); opacity: 0.7; }
.vr-pick span.lit { opacity: 1; color: #2a1c08; background: #f0d488; border-color: #fff3d0; }
`;

export class ValleyRidersView {
  readonly group = new THREE.Group();
  readonly sim = new ValleyRiders();
  /** Riders not drawn here: the corner's cast (?cast=corner) draws the far-bank rider itself. */
  readonly hidden = new Set<string>();
  /** Their name tags this frame (with the people's, for the floaters). */
  readonly tags: TagInfo[] = [];
  private engine: Engine;
  private ground: (x: number, z: number) => number;
  private open: OpenAt | null;
  private horses: HorseHerd;
  private bodies: Body[] = [];
  private fetching = false;
  private laidAll = false;
  private tagPool: TagInfo[] = [];
  private merged: TagInfo[] = [];
  private pickEl: HTMLDivElement;
  private pickT = -1;
  private cam = new THREE.Vector3();
  private far: FarRiders;
  /** a rider's answer said aloud: his name and his line (the HUD's chat, order 4.7) */
  onSay: ((who: string, text: string) => void) | null = null;

  constructor(engine: Engine, ground: (x: number, z: number) => number, ui: HTMLElement, open: OpenAt | null = null) {
    this.engine = engine;
    this.ground = ground;
    this.open = open;
    this.horses = new HorseHerd(RIDERS.length, engine, { tack: true });
    this.horses.count = 0;
    this.group.add(this.horses.mesh);
    this.far = new FarRiders(RIDERS.map((r) => ({ skin: 0xc68a5e, trousers: 0x3a2e28, boots: 0x3a2418, ...r.look })));
    this.group.add(this.far.mesh);
    RIDERS.forEach((r, i) => {
      const look: HumanLook = { skin: 0xc68a5e, hair: 0x1a1210, trousers: 0x3a2e28, boots: 0x3a2418, ...r.look };
      const human = new Human(look, engine);
      human.root.visible = false;
      this.group.add(human.root);
      this.bodies.push({
        human, anim: new HumanAnimator(human), figure: null, asked: false, stride: new Gait(horseRig(), { phase: (i * 0.37) % 1 }), an: newAnim(),
        ride: 1, px: 0, pz: 0, pyaw: 0, yaw: 0, slot: -1, act: '', actT: 0, actDur: 1, answered: null,
      });
    });
    if (!document.getElementById('vr-css')) {
      const st = document.createElement('style');
      st.id = 'vr-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.pickEl = document.createElement('div');
    this.pickEl.className = 'vr-pick';
    this.pickEl.innerHTML = GESTURES.map((g) => `<span data-g="${g}">${WORD[g]}</span>`).join('');
    ui.appendChild(this.pickEl);
  }

  // ---------------------------------------------------------------- gestures

  /** The gesture button is held: the four go up, and go round from thanks (a tap is the greeting). */
  holding(dt: number): void {
    if (this.pickT < 0) this.pickT = 0;
    else this.pickT += dt;
    this.pickEl.classList.add('on');
    const lit = this.picked();
    this.pickEl.querySelectorAll('span').forEach((e) => e.classList.toggle('lit', e.dataset.g === lit));
  }

  /** The one lit while the button was held (it comes up), else the greeting; the four come down. */
  letGo(): GestureKind {
    const k = this.pickT >= 0 ? this.picked() : 'greet';
    this.pickT = -1;
    this.pickEl.classList.remove('on');
    return k;
  }

  private picked(): GestureKind {
    return GESTURES[(1 + Math.floor(Math.max(0, this.pickT) / PICK_S)) % GESTURES.length];
  }

  /** The player makes a gesture: to the rider tapped, or the one nearest in front. Who answers, or null. */
  gesture(kind: GestureKind, px: number, pz: number, pyaw: number, id?: string, dry = false): RiderNow | null {
    return this.sim.gesture(kind, px, pz, pyaw, id, dry);
  }

  /** The riders gather round a call at (x, z) while `on()` says it runs (the Storm Walker's, order 8.7). Returns who. */
  gather(id: string, x: number, z: number, on: () => boolean): string[] {
    return this.sim.gather(id, x, z, on);
  }

  /**
   * A call goes up at (x, z) (a happening, by its quest id): the nearest rider within reach takes the flank the
   * player is not on, for as long as `on()` says it runs. Returns who.
   */
  call(id: string, x: number, z: number, on: () => boolean, line?: () => [number, number] | null): string | null {
    const [ax, az] = CALL_LINE[id] ?? [1, 0];
    const f = { x, z, ax, az };
    return this.sim.call(id, () => {
      if (!on()) return null;
      const l = line?.();
      if (l && Math.hypot(l[0], l[1]) > 0.5) {
        f.ax = l[0];
        f.az = l[1];
      }
      return f;
    });
  }

  /** The people's tags and theirs, as one list for the floaters. */
  tagsWith(people: readonly TagInfo[]): readonly TagInfo[] {
    if (!this.tags.length) return people;
    this.merged.length = 0;
    for (const t of people) this.merged.push(t);
    for (const t of this.tags) this.merged.push(t);
    return this.merged;
  }

  /** The rider whose tag this is ('rider:<id>'), if it is one. */
  static tagged(key: string): string | undefined {
    return key.startsWith('rider:') ? key.slice(6) : undefined;
  }

  // ---------------------------------------------------------------- each frame

  update(dt: number, hour: number, px: number, py: number, pz: number, cam: THREE.Vector3): void {
    this.cam.copy(cam);
    const S = this.sim;
    if (!this.laidAll && this.open) {
      // their ways laid over open ground a few milliseconds a frame (the first load holds nothing up)
      this.laidAll = S.lay(this.open, 3, (i) => Math.hypot(S.now[i].hx - cam.x, S.now[i].hz - cam.z) > 90);
    }
    S.update(dt, hour, px, pz);
    for (const t of this.tags) this.tagPool.push(t);
    this.tags.length = 0;
    let slots = 0;
    for (let i = 0; i < S.now.length; i++) {
      const n = S.now[i], b = this.bodies[i];
      const dc = Math.hypot(n.hx - cam.x, n.hz - cam.z);
      const F = FAR[this.engine.quality.tier];
      const drawn = n.present && dc < DRAWN && !this.hidden.has(n.def.id);
      this.horses.near = F.near;
      // far off, in the saddle or on his feet (not between): his far figure, placed below
      const farOff = drawn && (b.ride >= 1 || b.ride <= 0) && Math.hypot(n.x - cam.x, n.z - cam.z) > F.far;
      b.human.root.visible = drawn && !farOff;
      if (b.figure) b.figure.root.visible = drawn && !farOff;
      if (!farOff) this.far.hide(i);
      // his built body: near, always (fetched one at a time, from a little farther than it must be on)
      if (drawn && !b.asked && !this.fetching && dc < BUILT.fetch) void this.dress(i);
      else if (b.figure && (!drawn || dc > BUILT.letGo)) this.undress(i);
      if (!drawn) {
        b.slot = -1;
        b.ride = n.mounted ? 1 : 0;
        b.px = n.hx;
        b.pz = n.hz;
        b.pyaw = n.hyaw;
        continue;
      }
      // ---- his horse
      const k = slots++;
      if (b.slot !== k) {
        b.slot = k;
        const h = n.def.horse;
        this.horses.setCoat(k, { coat: h.coat, points: h.points, white: h.white }, h.seed);
        b.px = n.hx;
        b.pz = n.hz;
        b.pyaw = n.hyaw;
      }
      const an = b.an, st = b.stride;
      const moved = Math.hypot(n.hx - b.px, n.hz - b.pz);
      const sp = n.mounted ? n.speed : 0;
      const yawRate = wrapAngle(n.hyaw - b.pyaw) / Math.max(dt, 1e-3);
      an.turn = damp(an.turn, clamp(yawRate * 0.5, -1, 1), 6, dt);
      // ridden he carries his head; standing with no one up he grazes, and at the water he drinks
      const head = n.pose === 'drink' ? -1 : !n.mounted ? -0.7 + 0.3 * Math.sin(i * 1.7 + hour * 40) : sp > 8 ? 0.15 : 0.35;
      an.head = damp(an.head, head, 2, dt);
      b.px = n.hx;
      b.pz = n.hz;
      b.pyaw = n.hyaw;
      const y = this.ground(n.hx, n.hz);
      const fx = Math.sin(n.hyaw), fz = Math.cos(n.hyaw);
      const pitch = clamp(Math.atan2(this.ground(n.hx + fx, n.hz + fz) - this.ground(n.hx - fx, n.hz - fz), 2), -0.45, 0.45);
      st.step({ dt, x: n.hx, y, z: n.hz, yaw: n.hyaw, speed: sp, dist: moved, turn: yawRate, ground: this.ground, pitch, lean: an.turn });
      an.gait = st.number;
      an.phase = st.ridePhase;
      this.horses.place(k, n.hx, y, n.hz, n.hyaw, 1, pitch);
      this.horses.setStride(k, st, an, sp);

      // ---- him: in the saddle, or on his feet, and between the two over a moment
      b.ride = damp(b.ride, n.mounted ? 1 : 0, 5, dt);
      if (Math.abs(b.ride - (n.mounted ? 1 : 0)) < 0.01) b.ride = n.mounted ? 1 : 0;
      const h = b.human;
      const gy = this.ground(n.x, n.z);
      // on foot he faces his way, or the one he answers
      const ans = n.answer;
      const dx = px - n.x, dz = pz - n.z, dp = Math.hypot(dx, dz);
      const toPlayer = Math.atan2(dx, dz);
      const faceTo = !n.mounted && ans && n.pose !== 'sit' && n.speed < 0.2 ? toPlayer : n.yaw;
      b.yaw += wrapAngle(faceTo - b.yaw) * Math.min(1, dt * (n.speed > 0.2 ? 10 : 4));
      _qg.setFromAxisAngle(_up, b.yaw);
      this.horses.seat(k, _seat, _q);
      if (farOff && b.ride >= 1) this.far.place(i, _seat, _q);
      if (b.ride >= 1) {
        h.root.position.copy(_seat);
        h.root.quaternion.copy(_q);
      } else if (b.ride <= 0) {
        h.root.position.set(n.x, gy, n.z);
        h.root.quaternion.copy(_qg);
        if (farOff) this.far.place(i, h.root.position, _qg, true);
      } else {
        h.root.position.set(n.x, gy, n.z).lerp(_seat, b.ride);
        h.root.quaternion.copy(_qg).slerp(_q, b.ride);
      }
      const s = b.anim.s;
      s.ride = b.ride;
      s.rideGait = an.gait;
      s.ridePhase = an.phase;
      s.lean = an.turn;
      s.speed = n.mounted ? 0 : n.speed;
      s.moveYaw = 0;
      s.loop = n.pose === 'sit' ? 'sit' : 'idle';
      s.sitWay = [0, 3, 1][n.def.name.length % 3];
      // his answer: the clip, and his eyes on the player
      if (ans && ans !== b.answered) {
        b.answered = ans;
        if (ans.line) this.onSay?.(n.def.name, ans.line);
        const [clip, dur] = GESTURE_CLIP[ans.kind];
        b.act = clip;
        b.actT = 0;
        b.actDur = dur;
      }
      if (!ans) b.answered = null;
      if (b.act) {
        b.actT += dt / b.actDur;
        if (b.actT >= 1) b.act = '';
      }
      s.act = b.act;
      s.actT = b.actT;
      const rel = wrapAngle(toPlayer - (b.ride > 0.5 ? n.hyaw : b.yaw));
      s.lookYaw = damp(s.lookYaw, (ans || dp < 8) && Math.abs(rel) < 1.6 ? clamp(rel, -1.1, 1.1) * 0.8 : 0, 5, dt);
      const dcr = Math.hypot(n.x - cam.x, n.z - cam.z);
      if (dcr < POSED && !farOff) b.anim.update(dt);
      if (b.figure && dcr < POSED && !farOff) b.figure.pose({ dt, talk: ans && ans.t < 1.6 ? 1 : 0, mood: ans ? 'warm' : 'calm' });

      // ---- his name, and his answer under it
      if (dcr < 42) {
        const t = this.tagPool.pop() ?? { key: '', name: '', title: '', mark: '', x: 0, y: 0, z: 0, near: false };
        t.key = 'rider:' + n.def.id;
        t.name = n.def.name;
        t.title = ans ? ans.line : n.def.title;
        t.mark = '';
        t.x = h.root.position.x;
        t.y = h.root.position.y + (b.ride > 0.5 ? 1.25 : n.pose === 'sit' ? 1.4 : 1.95) + 0.2;
        t.z = h.root.position.z;
        t.near = dp < 9 || !!ans;
        if (t.near) this.tags.push(t);
        else this.tagPool.push(t);
      }
    }
    this.far.flush();
    this.horses.count = slots;
    if (slots) this.horses.commit();
  }

  /** Put his built body on him, in his own cloth. */
  private async dress(i: number): Promise<void> {
    const b = this.bodies[i], r = RIDERS[i];
    b.asked = true;
    this.fetching = true;
    try {
      const { dress } = await import('../actors/figure.ts');
      b.figure = await dress(b.human, r.body.file, this.engine, this.group, { seed: (i * 0.213) % 1, look: r.body.cloth, alive: () => b.asked });
    } finally {
      this.fetching = false;
    }
  }

  /** Let it go: he is V1's figure again, far off. Its file leaves the card once no one wears it. */
  private undress(i: number): void {
    const b = this.bodies[i];
    const f = b.figure;
    b.figure = null;
    b.asked = false;
    if (!f) return;
    f.dispose();
    const file = RIDERS[i].body.file;
    if (this.bodies.some((o, j) => j !== i && RIDERS[j].body.file === file && (o.figure || o.asked))) return;
    void import('../actors/skin-body.ts').then(({ releaseBodyFile }) => releaseBodyFile(file));
  }

  /** For the board and the tests: is rider i wearing his built body now? */
  built(i: number): boolean {
    return !!this.bodies[i].figure;
  }

  /** How near he must be to wear his built body (the lead: every rider within about 40 m). */
  static get builtWithin(): number {
    return BUILT.keep;
  }
}
