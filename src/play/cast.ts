// The cast of order 2.9: the new bodies the game draws (the sheep, the wolf,
// and the people), each a member with a place, a heading and what its body
// must show. A member is moved by its mind: a function run inside the game's
// frame before the body is posed. The minds of the corner's job are order
// 2.3's; a mind here is a script (the turntable's, a clip's) or the little
// each body needs to be seen doing what it can do.
//
// Nothing is made until it is asked for: the game holds an empty cast, and a
// body's file is fetched when its first member is added.

import type { Engine } from '../core/engine.ts';
import type { BodyCoat } from '../actors/body-material.ts';
import type { BeastBody } from '../actors/beast-body.ts';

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
  look: { x: number; y: number; z: number } | null;
  visible: boolean;
  /** run inside the game's frame, before the body is posed */
  mind: ((m: BeastMember, dt: number) => void) | null;
}

export type Member = BeastMember;

export class Cast {
  readonly members: Member[] = [];
  private engine: Engine;
  private ground: (x: number, z: number) => number;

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

  remove(m: Member): void {
    const i = this.members.indexOf(m);
    if (i >= 0) this.members.splice(i, 1);
    m.body.dispose();
  }

  update(dt: number): void {
    if (dt <= 0) return;
    for (const m of this.members) {
      m.mind?.(m, dt);
      m.body.root.visible = m.visible;
      m.body.pose({ dt, x: m.x, y: this.ground(m.x, m.z), z: m.z, yaw: m.yaw, ground: this.ground, graze: m.graze, alert: m.alert, lie: m.lie, crouch: m.crouch, look: m.look });
    }
  }
}
