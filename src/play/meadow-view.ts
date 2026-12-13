// Chapter 14 as seen (order 8.2, pass 1): the wild herd at a run, the Host's four behind it and the riders on the
// flanks. Every horse is the herd horse, striding by the gait model the cheap way, as the stolen mares are
// (mares-view.ts). The Host's four are pale horses of the dead (the herd's spirit light) with pale riders up; each
// rider on a flank sits his horse in his own colours, the riders in red in theirs. The riders are far figures
// (far-riders.ts: all of them one draw), since a flank is 26 m off the way and the Host presses from behind.
// Nothing is drawn while the chapter is idle, waiting for the night, or done.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { HORSE_COATS, newAnim } from '../actors/quadruped.ts';
import { RIDERS } from '../game/data/riders.ts';
import { FarRiders, type FarLook } from './far-riders.ts';
import type { Meadow } from './meadow.ts';

const N = 32, HOST = 4;
/** The pale light the Host's horses are drawn in (as the ghost riders' horses are: actorviews.ts). */
const SPIRIT = new THREE.Vector4(0.45, 0.8, 1.25, 0.72);
const PALE = { coat: 0xb9b6b0, points: 0x8a8c90, white: 0 };

const BASE = { skin: 0xc68a5e, trousers: 0x3a2e28, boots: 0x3a2418 };
/** A rider of the Host: bone-pale from hat to boot. */
const DEAD: FarLook = { skin: 0xd4dde0, coat: 0xa8b8c4, sash: 0x7c8c9c, trousers: 0x8c9aa6, boots: 0x6c7a86, hat: 'fur', hatColor: 0x94a4b0, hatTrim: 0xc8d4dc };
/** A rider in red: Karabas and his two (chapter 13's end, red:valley). */
const RED: FarLook = { ...BASE, coat: 0x8e2a22, sash: 0x1c1a1b, hat: 'fur', hatColor: 0x1c1a1b, hatTrim: 0x3a2a20 };
/** The far figures in order: the Host's four, the ten riders, the three in red. */
const RED_IDS = ['karabas', 'red_1', 'red_2'];
const LOOKS: FarLook[] = [
  ...Array.from({ length: HOST }, () => DEAD),
  ...RIDERS.map((r) => ({ ...BASE, coat: r.look.coat, sash: r.look.sash, hat: r.look.hat, hatColor: r.look.hatColor, hatTrim: r.look.hatTrim })),
  ...RED_IDS.map(() => RED),
];

/** One body to place: a horse of the herd (with its kind and state) or a rider's (with who he is). */
export interface Placed { x: number; z: number; yaw: number; speed: number; kind?: string; state?: string; id?: string }

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();

export class MeadowView {
  readonly group = new THREE.Group();
  private readonly herd: HorseHerd;
  private readonly pale: HorseHerd;
  private readonly far: FarRiders;
  private readonly strides: Gait[] = [];
  private readonly anim = newAnim();
  private readonly heightAt: (x: number, z: number) => number;
  /** the coat each slot was given last, so a slot is coated only when what stands in it changes */
  private readonly coats: number[] = [];
  /** which far figure rides each slot of the herd this frame (-1: none) */
  private readonly rides: number[] = [];

  constructor(engine: Engine, heightAt: (x: number, z: number) => number) {
    this.heightAt = heightAt;
    this.herd = new HorseHerd(N, engine, { tack: true });
    this.pale = new HorseHerd(HOST, engine, { tack: true, spirit: SPIRIT });
    for (let i = 0; i < HOST; i++) this.pale.setCoat(i, PALE, (i * 0.37) % 1);
    this.far = new FarRiders(LOOKS);
    this.group.add(this.herd.mesh, this.pale.mesh, this.far.mesh);
    for (let i = 0; i < N + HOST; i++) this.strides.push(new Gait(horseRig(), { plant: false, phase: (i * 0.618) % 1 }));
  }

  update(dt: number, m: Meadow): void {
    this.show(dt, m.beat === 'up' || m.beat === 'drive' || m.beat === 'door', m.herd, m.host, m.flanks);
  }

  /** The far figure of the rider `id`, the i-th on the flanks: his own if he is one of the ten or in red. */
  private figure(id: string | undefined, i: number): number {
    const r = id ? RIDERS.findIndex((d) => d.id === id) : -1;
    if (r >= 0) return HOST + r;
    const red = id ? RED_IDS.indexOf(id) : -1;
    return red >= 0 ? HOST + RIDERS.length + red : HOST + (i % RIDERS.length);
  }

  /** Any herd and its riders (chapter 16's freed herd and the horn's riders use it too, order 8.4). */
  show(dt: number, on: boolean, herd: readonly Placed[], host: readonly Placed[], flanks: readonly Placed[]): void {
    this.group.visible = on;
    if (!on) return;
    const stride = (H: HorseHerd, slot: number, s: Gait, x: number, z: number, yaw: number, speed: number, scale: number, head: number): void => {
      const y = this.heightAt(x, z);
      s.step({ dt, x, y, z, yaw, speed, dist: speed * dt, turn: 0, scale });
      const an = this.anim;
      an.phase = s.ridePhase;
      an.gait = s.number;
      an.turn = 0;
      an.head = head;
      an.rear = 0;
      H.place(slot, x, y, z, yaw, scale);
      H.setStride(slot, s, an, speed);
    };
    let k = 0;
    const put = (x: number, z: number, yaw: number, speed: number, scale: number, coat: number, rider: number, head = speed < 0.5 ? -0.5 : 0.3): void => {
      if (k >= N) return;
      const c = coat % HORSE_COATS.length;
      if (this.coats[k] !== c) {
        this.coats[k] = c;
        this.herd.setCoat(k, HORSE_COATS[c], (k * 0.37) % 1);
      }
      stride(this.herd, k, this.strides[k], x, z, yaw, speed, scale, head);
      this.rides[k] = rider;
      k++;
    };
    // (a mare turned is ours again: she carries her head up and easy)
    for (const h of herd) if (h.state !== 'gone') put(h.x, h.z, h.yaw, h.speed, h.kind === 'foal' ? 0.7 : h.kind === 'stallion' ? 1.04 : 0.97, h.kind === 'stallion' ? 3 : k * 5, -1, h.state === 'turned' ? -0.25 : undefined);
    flanks.forEach((r, i) => put(r.x, r.z, r.yaw, r.speed, 0.97, 2 + k, this.figure(r.id, i)));
    this.herd.count = k;
    this.herd.commit();
    const nh = Math.min(HOST, host.length);
    for (let i = 0; i < nh; i++) stride(this.pale, i, this.strides[N + i], host[i].x, host[i].z, host[i].yaw, host[i].speed, 1.04, 0.15);
    this.pale.count = nh;
    this.pale.commit();
    // the riders, each in his seat
    for (let i = 0; i < LOOKS.length; i++) this.far.hide(i);
    for (let i = 0; i < nh; i++) {
      this.pale.seat(i, _p, _q);
      this.far.place(i, _p, _q);
    }
    for (let i = 0; i < k; i++) {
      if (this.rides[i] < 0) continue;
      this.herd.seat(i, _p, _q);
      this.far.place(this.rides[i], _p, _q);
    }
    this.far.flush();
  }
}
