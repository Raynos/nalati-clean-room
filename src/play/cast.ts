// The cast of order 2.9: the new bodies the game draws (the sheep, the wolf,
// the people, and the horses the people sit on), each a member with a place,
// a heading and what its body must show. A member is moved by its mind: a
// function run inside the game's frame before the body is posed. The minds of
// the corner's job are order 2.3's; a mind here is a script (the turntable's,
// a clip's) or the little each body needs to be seen doing what it can do.
//
// Nothing is made until it is asked for: the game holds an empty cast, and a
// body's file is fetched when its first member is added.
//
// A frame, in order: each horse is stepped and posed (the rider's own steed
// is the game's, and has been already), then turns his ears and his head to
// what he heeds; the sheep and the wolf; each person, on foot or placed on
// his horse's saddle; last the reins, from each headstall to the hands.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import type { BodyCoat } from '../actors/body-material.ts';
import type { BeastBody } from '../actors/beast-body.ts';
import type { Figure } from '../actors/figure.ts';
import type { Gait } from '../actors/gait.ts';
import type { HorseBody, HorseCoat } from '../actors/horse-body.ts';
import type { Human } from '../actors/humanoid.ts';
import type { Steed } from '../actors/steed.ts';
import type { Tack } from '../actors/tack.ts';
import type { Corner, CornerGame, CornerOpts } from './corner-cast.ts';

export interface Place {
  x: number;
  y: number;
  z: number;
}

export interface BeastMember {
  kind: 'sheep' | 'wolf';
  body: BeastBody;
  x: number;
  z: number;
  yaw: number;
  /** what the body shows, 0..1 each (beast-body.ts) */
  graze: number;
  alert: number;
  lie: number;
  crouch: number;
  /** a place the head and ears turn to */
  look: Place | null;
  visible: boolean;
  /** run inside the game's frame, before the body is posed */
  mind: ((m: BeastMember, dt: number) => void) | null;
}

export interface HorseMember {
  kind: 'horse';
  /** the game's steed when this is the horse the player rides: the game moves and poses him, the cast adds what is below */
  steed: Steed | null;
  body: HorseBody;
  gait: Gait | null;
  tack: Tack | null;
  x: number;
  z: number;
  yaw: number;
  /** signed ground speed along the heading, m/s (a horse of the cast's own) */
  speed: number;
  /** what he heeds: his ears go to it at once, his head after, 0..1 by `heed` */
  attend: Place | null;
  heed: number;
  /** his ears as they are: each one's turn about its own length, rad (left, right), and how far forward they are pricked */
  ears: [number, number];
  prick: number;
  rider: PersonMember | null;
  visible: boolean;
  mind: ((m: HorseMember, dt: number) => void) | null;
  /** when an ear next flicks back to the rider, s */
  flickIn: number;
  flick: number;
  flickEar: number;
}

export interface PersonMember {
  kind: 'person';
  name: 'rider' | 'marat' | 'far-rider';
  body: Figure;
  x: number;
  z: number;
  yaw: number;
  on: HorseMember | null;
  /** 0 seated .. 1 standing in the stirrups */
  stand: number;
  look: Place | null;
  talk: number;
  visible: boolean;
  mind: ((m: PersonMember, dt: number) => void) | null;
}

export type Member = BeastMember | HorseMember | PersonMember;

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const _hands: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

export class Cast {
  readonly members: Member[] = [];
  private engine: Engine;
  private ground: (x: number, z: number) => number;
  private time = 0;

  constructor(engine: Engine, ground: (x: number, z: number) => number) {
    this.engine = engine;
    this.ground = ground;
  }

  /** A sheep or a wolf, standing at a place. */
  async beast(kind: 'sheep' | 'wolf', at: { x: number; z: number; yaw?: number }, coat?: BodyCoat, seed = this.members.length * 0.137): Promise<BeastMember> {
    const { loadBeast } = await import('../actors/beast-body.ts');
    const body = await loadBeast(kind, this.engine, coat, seed);
    this.engine.scene.add(body.root);
    const m: BeastMember = { kind, body, x: at.x, z: at.z, yaw: at.yaw ?? 0, graze: 0, alert: 0, lie: 0, crouch: 0, look: null, visible: true, mind: null };
    this.members.push(m);
    return m;
  }

  private horseMember(body: HorseBody, steed: Steed | null, gait: Gait | null, tack: Tack | null, at: { x: number; z: number; yaw?: number }): HorseMember {
    const m: HorseMember = {
      kind: 'horse', steed, body, gait, tack, x: at.x, z: at.z, yaw: at.yaw ?? 0, speed: 0, attend: null, heed: 0, ears: [0.5, -0.5], prick: 0,
      rider: null, visible: true, mind: null, flickIn: 2 + this.members.length * 0.7, flick: 0, flickEar: 0,
    };
    this.members.push(m);
    return m;
  }

  /** The game's steed, wearing a body of order 2.7, joins the cast: he is tacked up, and his ears and head heed what he is given. */
  async tackUp(steed: Steed, tacked = true): Promise<HorseMember> {
    if (!steed.body) throw new Error('the steed wears no body (Steed.wearBody)');
    const { Tack: T } = await import('../actors/tack.ts');
    return this.horseMember(steed.body, steed, null, tacked ? new T(steed.body, this.engine) : null, { x: steed.x, z: steed.z, yaw: steed.yaw });
  }

  /** A horse of the cast's own (the far-bank rider's), on a body of order 2.7, stepped by the gait model. */
  async horse(name: string, at: { x: number; z: number; yaw?: number }, coat?: HorseCoat, tacked = true): Promise<HorseMember> {
    const [{ loadHorseBody }, { Gait: G }, { Tack: T }] = await Promise.all([import('../actors/horse-body.ts'), import('../actors/gait.ts'), import('../actors/tack.ts')]);
    const body = await loadHorseBody(name, this.engine, coat);
    this.engine.scene.add(body.root);
    return this.horseMember(body, null, new G(body.rig), tacked ? new T(body, this.engine) : null, at);
  }

  /**
   * A person: on foot at a place, or on a horse of the cast (`on`). `follow`: be the body of a V1 figure the game
   * already moves (the player's), whose own mesh is then hidden.
   */
  async person(name: 'rider' | 'marat' | 'far-rider', at: { x: number; z: number; yaw?: number }, o: { on?: HorseMember | null; follow?: Human | null; coat?: BodyCoat; seed?: number } = {}): Promise<PersonMember> {
    const { loadFigure } = await import('../actors/figure.ts');
    const body = await loadFigure(name, this.engine, o.coat, o.seed ?? this.members.length * 0.213);
    this.engine.scene.add(body.root);
    if (o.follow) body.follow(o.follow);
    const m: PersonMember = { kind: 'person', name, body, x: at.x, z: at.z, yaw: at.yaw ?? 0, on: o.on ?? null, stand: 0, look: null, talk: 0, visible: true, mind: null };
    if (m.on) m.on.rider = m;
    this.members.push(m);
    return m;
  }

  /** The corner's cast, staged (corner-cast.ts): the rider's new body on the tacked mare, Marat, the flock, the wolf, the far-bank rider. */
  corner: Corner | null = null;
  async stageCorner(game: CornerGame, o?: CornerOpts): Promise<Corner> {
    const { stageCorner } = await import('./corner-cast.ts');
    this.corner = await stageCorner(game, this, o);
    return this.corner;
  }

  remove(m: Member): void {
    const i = this.members.indexOf(m);
    if (i >= 0) this.members.splice(i, 1);
    if (m.kind === 'horse') {
      m.tack?.dispose();
      if (!m.steed) m.body.dispose(this.engine);
      if (m.rider) m.rider.on = null;
    } else {
      if (m.kind === 'person' && m.on) m.on.rider = null;
      m.body.dispose();
    }
  }

  /** His ears and his head: to what he heeds, the ears at once and the head after; an ear back to the rider now and then. */
  private heed(h: HorseMember, dt: number): void {
    const body = h.body, B = body.bones;
    const yaw = h.steed ? h.steed.yaw : h.yaw;
    let bearing = 0, up = 0;
    if (h.attend) {
      body.bonePos('head', _a);
      const dx = h.attend.x - _a.x, dz = h.attend.z - _a.z;
      const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw), lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      bearing = Math.atan2(lx, lz);
      up = 1;
    }
    h.heed += (up - h.heed) * Math.min(1, dt * (up ? 1.6 : 2.5));
    const headTurn = clamp(bearing, -1.1, 1.1) * 0.85 * h.heed * h.heed;
    // an ear flicks back to listen to the rider when nothing holds him
    h.flickIn -= dt;
    if (h.flickIn < 0) {
      h.flickEar = h.flickEar ? 0 : 1;
      h.flick = 0.55;
      h.flickIn = 2.6 + ((this.time * 7.3) % 3);
    }
    h.flick = Math.max(0, h.flick - dt);
    h.prick += ((h.attend ? 1 : 0) - h.prick) * Math.min(1, dt * 9);
    const E = ['ear_L', 'ear_R'];
    for (let i = 0; i < 2; i++) {
      const sg = i === 0 ? 1 : -1;
      // at rest an ear is open to its own side; heeding, both turn to the thing (less the head's own turn toward it)
      let want = sg * 0.55;
      if (h.attend) want = clamp(bearing - headTurn, -2.3, 2.3);
      else if (h.flick > 0 && h.flickEar === i) want = sg * 2.5;
      h.ears[i] += (want - h.ears[i]) * Math.min(1, dt * 11);
      const bone = B.find((b) => b.name === E[i]);
      if (bone) bone.rotation.set(-0.1 + h.prick * 0.42, h.ears[i], -sg * 0.16 * (1 - h.prick), 'YXZ');
    }
    if (h.heed > 0.002) {
      const share = [0.2, 0.25, 0.25, 0.3];
      ['neck1', 'neck2', 'neck3', 'neck4'].forEach((n, i) => {
        const bone = B.find((b) => b.name === n);
        if (!bone) return;
        bone.rotation.y += headTurn * share[i];
        bone.rotation.x -= h.heed * 0.07 * share[i] * 4 * 0.5;
      });
    }
    body.root.updateMatrixWorld(true);
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.time += dt;
    // ---- the horses
    for (const m of this.members) {
      if (m.kind !== 'horse') continue;
      m.mind?.(m, dt);
      if (m.steed) {
        m.x = m.steed.x;
        m.z = m.steed.z;
        m.yaw = m.steed.yaw;
        m.speed = m.steed.speed;
      } else if (m.gait) {
        const y = this.ground(m.x, m.z);
        m.gait.step({ dt, x: m.x, y, z: m.z, yaw: m.yaw, speed: m.speed, dist: Math.abs(m.speed) * dt, turn: 0, ground: this.ground, pitch: 0, lean: 0, rear: 0, air: false, time: this.time });
        m.body.root.visible = m.visible;
        m.body.pose(m.gait, { dt, x: m.x, y, z: m.z, yaw: m.yaw, pitch: 0, head: 0.35 + m.heed * 0.4, lean: 0, rear: 0, time: this.time });
      }
      this.heed(m, dt);
      if (m.tack) {
        const g = m.steed ? m.steed.stride : m.gait!;
        m.tack.gait = g.number;
        m.tack.phase = g.ridePhase;
        m.tack.lean = m.steed ? m.steed.anim.turn : 0;
        m.tack.stand = m.rider ? m.rider.stand : 0;
      }
    }
    // ---- the sheep and the wolf
    for (const m of this.members) {
      if (m.kind !== 'sheep' && m.kind !== 'wolf') continue;
      m.mind?.(m, dt);
      m.body.root.visible = m.visible;
      m.body.pose({ dt, x: m.x, y: this.ground(m.x, m.z), z: m.z, yaw: m.yaw, ground: this.ground, graze: m.graze, alert: m.alert, lie: m.lie, crouch: m.crouch, look: m.look });
    }
    // ---- the people
    for (const m of this.members) {
      if (m.kind !== 'person') continue;
      m.mind?.(m, dt);
      const h = m.on;
      m.body.root.visible = m.visible && (!h || h.body.root.visible);
      m.body.pose({ dt, x: m.x, y: this.ground(m.x, m.z), z: m.z, yaw: m.yaw, mount: h ? h.tack : null, stand: m.stand, look: m.look, talk: m.talk });
      if (h) {
        m.x = h.x;
        m.z = h.z;
        m.yaw = h.yaw;
      }
    }
    // ---- the reins
    for (const m of this.members) {
      if (m.kind !== 'horse' || !m.tack) continue;
      const r = m.rider;
      if (r && r.body.root.visible) {
        const g = 0.075 * r.body.scale;
        r.body.bone('handL').getWorldPosition(_hands[0]).add(_a.set(0, -g, 0.012).applyQuaternion(r.body.bone('handL').getWorldQuaternion(_q)));
        r.body.bone('handR').getWorldPosition(_hands[1]).add(_b.set(0, -g, 0.012).applyQuaternion(r.body.bone('handR').getWorldQuaternion(_q)));
        m.tack.update(_hands);
      } else m.tack.update(null);
    }
  }
}
const _q = new THREE.Quaternion();
