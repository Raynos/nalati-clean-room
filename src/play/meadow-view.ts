// Chapter 14 as seen (order 8.2): a working placeholder until the graphics lane draws it (scratchpad notes-for-fable:
// the Host's bone horses, the wild herd at a run, the riders on the flanks). The herd, the Host's four and every rider
// on a flank are the herd horse, each striding by the gait model the cheap way, as the stolen mares are (mares-view.ts):
// the Host's in the darkest coat. Nothing is drawn while the chapter is idle, waiting for the night, or done.

import type * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { HORSE_COATS, newAnim } from '../actors/quadruped.ts';
import type { Meadow } from './meadow.ts';

const N = 32;

/** One body to place: a horse of the herd (with its kind and state) or a rider's. */
export interface Placed { x: number; z: number; yaw: number; speed: number; kind?: string; state?: string }

export class MeadowView {
  readonly group: THREE.Object3D;
  private readonly herd: HorseHerd;
  private readonly strides: Gait[] = [];
  private readonly anim = newAnim();
  private readonly heightAt: (x: number, z: number) => number;
  /** the coat each slot was given last, so a slot is coated only when what stands in it changes */
  private readonly coats: number[] = [];

  constructor(engine: Engine, heightAt: (x: number, z: number) => number) {
    this.heightAt = heightAt;
    this.herd = new HorseHerd(N, engine, { tack: true });
    this.group = this.herd.mesh;
    for (let i = 0; i < N; i++) this.strides.push(new Gait(horseRig(), { plant: false, phase: (i * 0.618) % 1 }));
  }

  update(dt: number, m: Meadow): void {
    this.show(dt, m.beat === 'up' || m.beat === 'drive' || m.beat === 'door', m.herd, m.host, m.flanks);
  }

  /** Any herd and its riders (chapter 16's freed herd and the horn's riders use it too, order 8.4). */
  show(dt: number, on: boolean, herd: readonly Placed[], host: readonly Placed[], flanks: readonly Placed[]): void {
    this.group.visible = on;
    if (!on) return;
    let k = 0;
    const put = (x: number, z: number, yaw: number, speed: number, scale: number, coat: number): void => {
      if (k >= N) return;
      const c = coat % HORSE_COATS.length;
      if (this.coats[k] !== c) {
        this.coats[k] = c;
        this.herd.setCoat(k, HORSE_COATS[c], (k * 0.37) % 1);
      }
      const y = this.heightAt(x, z);
      const s = this.strides[k];
      s.step({ dt, x, y, z, yaw, speed, dist: speed * dt, turn: 0, scale });
      const an = this.anim;
      an.phase = s.ridePhase;
      an.gait = s.number;
      an.turn = 0;
      an.head = speed < 0.5 ? -0.5 : 0.3;
      an.rear = 0;
      this.herd.place(k, x, y, z, yaw, scale);
      this.herd.setStride(k, s, an, speed);
      k++;
    };
    for (const h of herd) if (h.state !== 'gone') put(h.x, h.z, h.yaw, h.speed, h.kind === 'foal' ? 0.7 : h.kind === 'stallion' ? 1.04 : 0.97, h.kind === 'stallion' ? 3 : k * 5);
    for (const r of host) put(r.x, r.z, r.yaw, r.speed, 1, 0);
    for (const r of flanks) put(r.x, r.z, r.yaw, r.speed, 0.97, 2 + k);
    this.herd.count = k;
    this.herd.commit();
  }
}
