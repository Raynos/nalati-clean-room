// The stolen mares as seen (order 3.6, rough): a working placeholder of V1's bodies until the graphics lane draws the
// chapter (scratchpad notes-for-fable: the men in red on their horses, the picket line, the tents). The twelve mares
// and the raiders' three horses are V1's herd horse, each striding by the gait model the cheap way, as the wild herd's
// are (ridingviews.ts). Nothing is drawn while the chapter is idle or done.

import type * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { HORSE_COATS, newAnim } from '../actors/quadruped.ts';
import type { Mares } from './mares.ts';

export class MaresView {
  readonly group: THREE.Object3D;
  private readonly herd: HorseHerd;
  private readonly strides: Gait[] = [];
  private readonly anim = newAnim();
  private readonly heightAt: (x: number, z: number) => number;
  private coated = false;

  constructor(engine: Engine, heightAt: (x: number, z: number) => number) {
    this.heightAt = heightAt;
    this.herd = new HorseHerd(15, engine, { tack: true });
    this.group = this.herd.mesh;
    for (let i = 0; i < 15; i++) this.strides.push(new Gait(horseRig(), { plant: false, phase: (i * 0.618) % 1 }));
  }

  update(dt: number, m: Mares): void {
    const on = m.beat !== 'idle' && m.beat !== 'night' && m.beat !== 'done';
    this.group.visible = on;
    if (!on) return;
    if (!this.coated) {
      this.coated = true;
      for (let i = 0; i < 15; i++) this.herd.setCoat(i, HORSE_COATS[(i * 5) % HORSE_COATS.length], (i * 0.37) % 1);
    }
    let k = 0;
    const put = (x: number, z: number, yaw: number, speed: number): void => {
      const y = this.heightAt(x, z);
      const s = this.strides[k];
      s.step({ dt, x, y, z, yaw, speed, dist: speed * dt, turn: 0, scale: 1 });
      const an = this.anim;
      an.phase = s.ridePhase;
      an.gait = s.number;
      an.turn = 0;
      an.head = speed < 0.5 ? -0.5 : 0.3;
      an.rear = 0;
      this.herd.place(k, x, y, z, yaw, 0.97);
      this.herd.setStride(k, s, an, speed);
      k++;
    };
    for (const a of m.mares) put(a.x, a.z, a.yaw, a.speed);
    for (const r of m.raiders) put(r.x, r.z, r.yaw, r.speed);
    this.herd.count = k;
    this.herd.commit();
  }
}
