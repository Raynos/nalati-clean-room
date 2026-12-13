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
// A frame, in order: each horse is told what he heeds, and one of the cast's
// own is stepped and posed (the rider's own steed is the game's, and has been
// already); the sheep and the wolf; each person, on foot or placed on his
// horse's saddle; last the reins, from each bit to the hands.
//
// A horse's tack is his body's own (horse-body.ts, order 2.7): its saddle is
// what a person is seated on, its irons take his boots, and its reins are
// run to his fists. His ears and head go to what he heeds by his body's own
// pose (HorseBody.attend); the cast only says what that is.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import type { BodyCoat } from '../actors/body-material.ts';
import type { BeastBody } from '../actors/beast-body.ts';
import type { Figure, Mood } from '../actors/figure.ts';
import type { Gait } from '../actors/gait.ts';
import type { HorseBody, HorseCoat } from '../actors/horse-body.ts';
import type { Human } from '../actors/humanoid.ts';
import type { Steed } from '../actors/steed.ts';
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
  x: number;
  z: number;
  yaw: number;
  /** signed ground speed along the heading, m/s (a horse of the cast's own) */
  speed: number;
  /** what he heeds: his ears go to it at once, his head after (the body's own: HorseBody.attend, heed, prick, ears) */
  attend: Place | null;
  rider: PersonMember | null;
  visible: boolean;
  mind: ((m: HorseMember, dt: number) => void) | null;
}

export interface PersonMember {
  kind: 'person';
  /** whose body: public/bodies/<name>.glb */
  name: string;
  body: Figure;
  x: number;
  z: number;
  yaw: number;
  on: HorseMember | null;
  /** 0 seated .. 1 standing in the stirrups */
  stand: number;
  look: Place | null;
  talk: number;
  /** what his face says (figure.ts: Mood) */
  mood: Mood;
  /** 0..1 his lids held shut */
  shut: number;
  visible: boolean;
  mind: ((m: PersonMember, dt: number) => void) | null;
}

export type Member = BeastMember | HorseMember | PersonMember;

const _a = new THREE.Vector3(), _b = new THREE.Vector3();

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

  private horseMember(body: HorseBody, steed: Steed | null, gait: Gait | null, at: { x: number; z: number; yaw?: number }): HorseMember {
    const m: HorseMember = { kind: 'horse', steed, body, gait, x: at.x, z: at.z, yaw: at.yaw ?? 0, speed: 0, attend: null, rider: null, visible: true, mind: null };
    this.members.push(m);
    return m;
  }

  /** The game's steed joins the cast: he heeds what he is given, and a person can be put on his saddle. The steed keeps his own tack (bare while he is wild). */
  join(steed: Steed): HorseMember {
    return this.horseMember(steed.body, steed, null, { x: steed.x, z: steed.z, yaw: steed.yaw });
  }

  /** A horse of the cast's own (the far-bank rider's), in the horse's body, stepped by the gait model. */
  async horse(at: { x: number; z: number; yaw?: number }, coat?: HorseCoat, tacked = true): Promise<HorseMember> {
    const [{ loadHorseBody }, { Gait: G }] = await Promise.all([import('../actors/horse-body.ts'), import('../actors/gait.ts')]);
    const body = await loadHorseBody(this.engine, coat);
    body.setTack(tacked);
    this.engine.scene.add(body.root);
    return this.horseMember(body, null, new G(body.rig), at);
  }

  /**
   * A person: on foot at a place, or on a horse of the cast (`on`). `follow`: be the body of a V1 figure the game
   * already moves (the player's), whose own mesh is then hidden.
   */
  async person(name: string, at: { x: number; z: number; yaw?: number }, o: { on?: HorseMember | null; follow?: Human | null; coat?: BodyCoat; seed?: number } = {}): Promise<PersonMember> {
    const { loadFigure, warm } = await import('../actors/figure.ts');
    // the player's own body, when he already wears it, is the one the cast is given: he has no second
    const mine = name === 'rider' && o.follow ? await this.wearing : null;
    const body = mine && mine.human === o.follow ? mine.body : await loadFigure(name, this.engine, o.coat, o.seed ?? this.members.length * 0.213);
    // its maps up a frame apiece and its shaders compiled before it is first drawn (a body cast mid-play)
    if (body !== mine?.body) await warm(body.root, this.engine);
    this.engine.scene.add(body.root);
    if (o.follow) body.follow(o.follow);
    const m: PersonMember = { kind: 'person', name, body, x: at.x, z: at.z, yaw: at.yaw ?? 0, on: o.on ?? null, stand: 0, look: null, talk: 0, mood: 'calm', shut: 0, visible: true, mind: null };
    if (m.on) m.on.rider = m;
    this.members.push(m);
    return m;
  }

  /**
   * The player's own body, every day: the rider built in Blender (public/bodies/rider.glb) wears the game's figure
   * joint for joint, on foot and in the saddle of the game's steed, where his seat, his boots and his fists are
   * on the horse's own saddle, irons and reins. The game's V1 figure is drawn until his file is read, and stays
   * if it cannot be. While a member of the cast holds this body (the corner's rider), the member moves it.
   */
  worn: { body: Figure; human: Human; player: { mounted: boolean; human: Human }; steed: Steed; coat: () => string | undefined } | null = null;
  private wearing: Promise<Cast['worn']> | null = null;
  /** The coat the player has on is being fetched for his body (a check that reads the body waits on this). */
  dressing = false;
  wear(game: { player: { mounted: boolean; human: Human }; steed: Steed; logic?: { equipped(slot: 'coat'): { look?: string } | undefined } }): Promise<Cast['worn']> {
    if (this.wearing) return this.wearing;
    this.dressing = true;
    this.wearing = (async () => {
      try {
        const { loadFigure, warm } = await import('../actors/figure.ts');
        const body = await loadFigure('rider', this.engine, undefined, 0.3);
        // the coat he has on when the game opens is on him before he is first drawn
        const coat = (): string | undefined => game.logic?.equipped('coat')?.look;
        const look = coat();
        if (look) await body.wear(look).catch(() => false);
        // his maps up a frame apiece and his shaders compiled before he is first drawn: all at once they held the
        // phone 650 ms just after the title (the gate's first-load-bytes, 2026-12-13)
        await warm(body.root, this.engine);
        this.engine.scene.add(body.root);
        body.follow(game.player.human);
        this.worn = { body, human: game.player.human, player: game.player, steed: game.steed, coat };
      } catch (e) {
        console.warn("the rider's body could not be read: the game's own figure stays", e);
      }
      this.dressing = false;
      return this.worn;
    })();
    return this.wearing;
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
      m.body.attend = null;
      if (!m.steed) m.body.dispose(this.engine);
      if (m.rider) m.rider.on = null;
    } else {
      if (m.kind === 'person' && m.on) m.on.rider = null;
      // (the player's own body is his still when the cast lets it go)
      if (m.body !== this.worn?.body) m.body.dispose();
    }
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.time += dt;
    // ---- the horses
    for (const m of this.members) {
      if (m.kind !== 'horse') continue;
      m.mind?.(m, dt);
      m.body.attend = m.attend;
      if (m.steed) {
        m.x = m.steed.x;
        m.z = m.steed.z;
        m.yaw = m.steed.yaw;
        m.speed = m.steed.speed;
      } else if (m.gait) {
        const y = this.ground(m.x, m.z);
        m.gait.step({ dt, x: m.x, y, z: m.z, yaw: m.yaw, speed: m.speed, dist: Math.abs(m.speed) * dt, turn: 0, ground: this.ground, pitch: 0, lean: 0, rear: 0, air: false, time: this.time });
        m.body.root.visible = m.visible;
        m.body.pose(m.gait, { dt, x: m.x, y, z: m.z, yaw: m.yaw, pitch: 0, head: 0.35 + m.body.heed * 0.4, lean: 0, rear: 0, time: this.time });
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
      m.body.pose({ dt, x: m.x, y: this.ground(m.x, m.z), z: m.z, yaw: m.yaw, mount: h ? h.body : null, stand: m.stand, look: m.look, talk: m.talk, mood: m.mood, shut: m.shut });
      if (h) {
        m.x = h.x;
        m.z = h.z;
        m.yaw = h.yaw;
      }
    }
    // ---- the player's own body, when no member holds it: on the steed's saddle while he rides
    const w = this.worn;
    if (w) {
      // a coat bought and put on is on his body (the cloth's own map for it: SkinBody.wear)
      const look = w.coat();
      if (look && look !== w.body.coat && !this.dressing) {
        this.dressing = true;
        void w.body.wear(look).catch(() => false).then((on) => {
          // (a coat his file has no map for is not asked for again every frame)
          if (!on) w.coat = () => undefined;
          this.dressing = false;
        });
      }
    }
    if (w && !this.members.some((m) => m.kind === 'person' && m.body === w.body)) {
      const mount = w.player.mounted ? w.steed.body : null;
      w.body.pose({ dt, mount });
      if (mount && w.body.root.visible) {
        const both = !w.steed.heldBy || w.steed.heldBy.both;
        w.body.grip(0, _a);
        mount.reinsTo(_a, both ? w.body.grip(1, _b) : _a);
      }
    }
    // ---- the reins: from the bit to the fists that hold them, or to the pommel
    for (const m of this.members) {
      if (m.kind !== 'horse') continue;
      const r = m.rider;
      if (r && r.body.root.visible) {
        // a rider whose right hand is armed holds both reins in his left (the game says so of its own rider)
        const both = !m.steed?.heldBy || m.steed.heldBy.both;
        r.body.grip(0, _a);
        m.body.reinsTo(_a, both ? r.body.grip(1, _b) : _a);
      }
    }
  }
}
