// The stolen mares as seen (order 3.6, rough): a working placeholder of V1's bodies until the graphics lane draws the
// chapter (scratchpad notes-for-fable: the men in red on their horses, the picket line, the tents). The twelve mares
// and the raiders' three horses are V1's herd horse, each striding by the gait model the cheap way, as the wild herd's
// are (ridingviews.ts). Nothing is drawn while the chapter is idle or done.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human } from '../actors/humanoid.ts';
import type { Figure } from '../actors/figure.ts';
import { HumanAnimator } from '../actors/animator.ts';
import { HORSE_COATS, newAnim } from '../actors/quadruped.ts';
import type { Mares } from './mares.ts';

/** The mares' coats: bays and chestnuts, and Ak Bie, Marat's old mare, grey (HORSE_COATS by index). */
const MARE_COATS = [0, 1, 2, 8, 0, 1, 8, 2, 0, 1, 2, 8];
const GREY = 6;
/** The raiders' horses are dark; the men on them wear the red camp's red (the body public/bodies/raider, its red cloth). */
const RAIDER_COATS = [3, 2, 3];
/** On the phone a raider wears his built body only inside this, m (the load lane's budget sweep, 2026-12-13). */
const BUILT_NEAR = 25;

interface Rider { human: Human; anim: HumanAnimator; figure: Figure | null }

export class MaresView {
  readonly group = new THREE.Group();
  /** the twelve go bare, in the herd's body without its tack; the raiders' three are saddled and ridden */
  private readonly herd: HorseHerd;
  private readonly ridden: HorseHerd;
  private readonly strides: Gait[] = [];
  private readonly anim = newAnim();
  private readonly heightAt: (x: number, z: number) => number;
  private readonly engine: Engine;
  private readonly riders: Rider[] = [];
  private coated = false;
  private readonly phone: boolean;

  constructor(engine: Engine, heightAt: (x: number, z: number) => number) {
    this.heightAt = heightAt;
    this.engine = engine;
    this.phone = engine.quality.tier === 'phone';
    this.herd = new HorseHerd(12, engine);
    this.ridden = new HorseHerd(3, engine, { tack: true });
    this.group.add(this.herd.mesh, this.ridden.mesh);
    for (let i = 0; i < 15; i++) this.strides.push(new Gait(horseRig(), { plant: false, phase: (i * 0.618) % 1 }));
  }

  /** A raider's man, made when the chapter first shows him: V1's figure until his built body is read. */
  private rider(i: number): Rider {
    let r = this.riders[i];
    if (r) return r;
    const human = new Human('raider_red', this.engine);
    r = this.riders[i] = { human, anim: new HumanAnimator(human), figure: null };
    this.group.add(human.root);
    const mine = r;
    void import('../actors/figure.ts').then(({ dress }) => dress(human, 'raider', this.engine, this.group, { seed: 40 + i, look: 'raider_red', alive: () => this.riders[i] === mine })).then((f) => (mine.figure = f));
    return r;
  }

  update(dt: number, m: Mares): void {
    const on = m.beat !== 'idle' && m.beat !== 'night' && m.beat !== 'done';
    this.group.visible = on;
    if (!on) return;
    if (!this.coated) {
      this.coated = true;
      m.mares.forEach((a, i) => { if (i < 12) this.herd.setCoat(i, HORSE_COATS[a.id === 'ak_bie' ? GREY : MARE_COATS[i % 12]], (i * 0.37) % 1); });
      for (let i = 0; i < 3; i++) this.ridden.setCoat(i, HORSE_COATS[RAIDER_COATS[i]], (i * 0.29) % 1);
    }
    let k = 0;
    const put = (herd: HorseHerd, slot: number, x: number, z: number, yaw: number, speed: number): void => {
      const y = this.heightAt(x, z);
      const s = this.strides[k++];
      s.step({ dt, x, y, z, yaw, speed, dist: speed * dt, turn: 0, scale: 1 });
      const an = this.anim;
      an.phase = s.ridePhase;
      an.gait = s.number;
      an.turn = 0;
      an.head = speed < 0.5 ? -0.5 : 0.3;
      an.rear = 0;
      herd.place(slot, x, y, z, yaw, 0.97);
      herd.setStride(slot, s, an, speed);
    };
    const nm = Math.min(12, m.mares.length);
    for (let i = 0; i < nm; i++) put(this.herd, i, m.mares[i].x, m.mares[i].z, m.mares[i].yaw, m.mares[i].speed);
    this.herd.count = nm;
    this.herd.commit();
    const nr = Math.min(3, m.raiders.length);
    for (let i = 0; i < nr; i++) {
      const r = m.raiders[i];
      put(this.ridden, i, r.x, r.z, r.yaw, r.speed);
      // he sits where his horse's back is, and rides its stride
      const b = this.rider(i);
      const h = b.human;
      h.root.visible = true;
      this.ridden.seat(i, h.root.position, h.root.quaternion);
      const s = b.anim.s;
      s.ride = 1;
      s.rideGait = this.anim.gait;
      s.ridePhase = this.anim.phase;
      s.speed = 0;
      s.lean = 0;
      b.anim.update(dt);
      // the phone's budget: past BUILT_NEAR m he is V1's figure, not his built body (some 14k triangles a man)
      const cam = this.engine.camera.position;
      const built = !this.phone || Math.hypot(r.x - cam.x, r.z - cam.z) < BUILT_NEAR;
      if (b.figure) {
        b.figure.root.visible = built;
        h.mesh.visible = !built;
        if (built) b.figure.pose({ dt });
      }
    }
    for (let i = nr; i < this.riders.length; i++) if (this.riders[i]) this.riders[i].human.root.visible = false;
    this.ridden.count = nr;
    this.ridden.commit();
  }
}
