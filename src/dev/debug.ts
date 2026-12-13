import * as THREE from 'three';
import { Engine, pickQuality } from '../core/engine.ts';
import { G } from '../gfx/globals.ts';
import { getZone } from '../world/layout.ts';
import { bakeMaps, buildTerrain } from '../world/terrain.ts';
import { Sky } from '../world/sky.ts';
import { Grass } from '../world/grass.ts';
import { buildWater } from '../world/water.ts';
import { Flora } from '../world/flora.ts';
import { GAIT_TABLE, Gait } from '../actors/gait.ts';
import { BEAST_COATS, BOAR, HORSE_COATS, LEOPARD, QuadMesh, WOLF, newAnim, strideLength, type QuadSpec } from '../actors/quadruped.ts';
import { horseRig, loadHorseFiles } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human } from '../actors/humanoid.ts';
import { HumanAnimator } from '../actors/animator.ts';

export async function bootDebug(): Promise<void> {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const params = new URLSearchParams(location.search);
  const engine = new Engine(canvas, pickQuality());
  const zone = getZone();
  for (const _ of bakeMaps(zone)) await new Promise((r) => setTimeout(r, 0));

  const sky = new Sky();
  engine.scene.add(sky.mesh);
  const terrain = buildTerrain(zone, engine.quality.grassRange);
  engine.scene.add(terrain.backdrop, terrain.mesh);
  const grass = new Grass(zone, engine.quality);
  engine.scene.add(grass.group);
  const water = buildWater(zone);
  engine.scene.add(water.group);
  const flora = new Flora(zone, engine);
  engine.scene.add(flora.group);

  // --- temporary: a line of horses to judge the rig
  await loadHorseFiles();
  const horses = new HorseHerd(16, engine);
  engine.scene.add(horses.mesh);
  const anims = Array.from({ length: 8 }, () => newAnim());
  // they stride on the spot, so the cheap way: the pose is looked up in the herd's table, no foot is planted
  const strides = Array.from({ length: 8 }, () => new Gait(horseRig(), { plant: false }));
  horses.count = 8;
  for (let i = 0; i < 8; i++) horses.setCoat(i, HORSE_COATS[i % HORSE_COATS.length], i * 0.137 + 0.1);
  const hdbg = { gaits: [0, 0, 1, 2, 3, 4, 4, 0], rear: [0, 0, 0, 0, 0, 0, 0, 1], head: [0, -1, 0, 0, 0, 0, 0, 0], yaw: [1.2, -0.9, 1.57, 1.57, 1.57, 1.57, 0.6, 1.0], phase: -1, dphase: 0, x: 1.5, z: 224, sp: 2.6 };
  const model = params.has('model');
  if (model) {
    grass.group.visible = false;
    Object.assign(hdbg, { gaits: [0, 0, 0, 0, 0, 0, 0, 0], rear: [0, 0, 0, 0, 0, 0, 0, 0], head: [0, 0, 0, 0, 0, 0, 0, 0], yaw: [1.57, 0.55, 2.6, -1.57, 0, 3.14, 1.57, 1.57], x: -74, z: 108, sp: 3.3 });
  }

  // --- temporary: a row of people to judge the rig
  const people: HumanAnimator[] = [];
  const pdbg = { looks: (params.get('looks') ?? 'coat_blue,coat_white,elder,healer,raider_scar,wight_bone,stone_grey,khan_gold').split(','), act: '', t0: 0, dt: 0.125, speed: 0, stance: 'none', hold: 'none', draw: 0, ride: 0, yaw: [0, 0, 0, 0, 0, 0, 0, 0] as number[], crouch: 0, loop: 'idle', live: false };
  if (params.get('model') === 'human') {
    horses.mesh.visible = false;
    pdbg.looks.forEach((lk, i) => {
      const h = new Human(lk, engine);
      h.setGear({ melee: { cls: i % 3 === 1 ? 'spear' : i % 3 === 2 ? 'axe' : 'sabre' }, ranged: { cls: 'bow' } });
      const hx = -74 + (i - 3.5) * 1.5;
      h.root.position.set(hx, zone.heightAt(hx, 108), 108);
      engine.scene.add(h.root);
      people.push(new HumanAnimator(h, i * 0.13));
    });
  }

  // --- temporary: beasts
  const beasts: Array<{ q: QuadMesh; spec: QuadSpec; a: ReturnType<typeof newAnim>[] }> = [];
  const bdbg = { gaits: [0, 2, 4, 0], act: [0, 0, 0, 1], dead: [0, 0, 0, 0], yaw: [1.57, 1.57, 1.57, 0.6], phase: -1, sp: 2.2, scale: 1, only: -1 };
  if (params.get('model') === 'beasts') {
    horses.mesh.visible = false;
    [WOLF, LEOPARD, BOAR].forEach((spec, k) => {
      const q = new QuadMesh(spec, 4, engine);
      q.count = 4;
      const keys = Object.keys(BEAST_COATS).filter((n) => n.startsWith(spec.name));
      for (let i = 0; i < 4; i++) q.setCoat(i, BEAST_COATS[keys[i % keys.length]], i * 0.21 + k * 0.07);
      engine.scene.add(q.mesh);
      beasts.push({ q, spec, a: Array.from({ length: 4 }, () => newAnim()) });
    });
  }

  if (params.has('hour')) sky.hour = Number(params.get('hour'));
  if (params.has('freeze')) sky.rate = 0;

  const cam = engine.camera;
  const view = { x: 1.5, y: 0, z: 232, yaw: 0, pitch: -0.02, h: 1.7 };
  const c = params.get('cam');
  if (c) {
    const [x, z, yaw, pitch, h] = c.split(',').map(Number);
    Object.assign(view, { x, z, yaw: yaw ?? 0, pitch: pitch ?? 0, h: h ?? 1.7 });
  }
  const dbg = { engine, sky, zone, view, G, THREE, flora, hdbg, pdbg, bdbg };
  (window as unknown as { __dbg: typeof dbg }).__dbg = dbg;

  let last = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    G.uTime.value += dt;
    sky.update(dt);
    engine.fx.exposure = sky.exposure;
    view.y = zone.heightAt(view.x, view.z) + view.h;
    cam.position.set(view.x, view.y, view.z);
    cam.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
    engine.shadowFocus.copy(cam.position);
    for (let i = 0; i < 8; i++) {
      const a = anims[i];
      const stride = strides[i];
      a.rear = hdbg.rear[i];
      a.head = hdbg.head[i];
      // each at its gait's own speed from the table; a set phase holds them still at that point of the stride
      const gi = Math.round(hdbg.gaits[i]);
      const sp = gi > 0 ? GAIT_TABLE[gi - 1].speed : 0;
      if (hdbg.phase >= 0) stride.setPhase(hdbg.phase + i * hdbg.dphase);
      const hx = hdbg.x + (i - 3.5) * hdbg.sp;
      const hz = hdbg.z + (model ? 0 : (i % 2) * 1.5);
      const hy = zone.heightAt(hx, hz);
      stride.step({ dt, x: hx, y: hy, z: hz, yaw: hdbg.yaw[i], speed: sp, dist: hdbg.phase >= 0 ? 0 : sp * dt, turn: 0, rear: a.rear, time: G.uTime.value });
      a.gait = stride.number;
      a.phase = stride.ridePhase;
      horses.place(i, hx, hy, hz, hdbg.yaw[i]);
      horses.setStride(i, stride, a, sp);
    }
    horses.commit();
    beasts.forEach((b, k) => {
      for (let i = 0; i < 4; i++) {
        const an = b.a[i];
        an.gait = bdbg.gaits[i];
        an.act = bdbg.act[i];
        an.dead = bdbg.dead[i];
        if (bdbg.phase >= 0) an.phase = bdbg.phase + i * 0.13;
        else an.phase += (dt * [0, 1.4, 3, 6, 9][Math.round(an.gait)]) / strideLength(b.spec, an.gait);
        const bx = -74 + (i - 1.5) * bdbg.sp;
        const bz = bdbg.only < 0 ? 108 - k * 2.2 : k === bdbg.only ? 108 : 60;
        b.q.place(i, bx, zone.heightAt(bx, bz), bz, bdbg.yaw[i], bdbg.scale);
        b.q.setAnim(i, an);
      }
      b.q.commit();
    });
    people.forEach((a, i) => {
      const st = a.s;
      st.act = pdbg.act;
      st.actT = pdbg.live ? (G.uTime.value * 1.2 + i * 0.1) % 1 : pdbg.t0 + i * pdbg.dt;
      st.speed = pdbg.speed;
      st.stance = pdbg.stance as typeof st.stance;
      st.draw = pdbg.draw;
      st.ride = pdbg.ride;
      st.crouch = pdbg.crouch;
      st.loop = pdbg.loop as typeof st.loop;
      a.h.hold(pdbg.hold as 'none');
      a.h.root.rotation.y = pdbg.yaw[i] ?? 0;
      if (!pdbg.live && pdbg.speed > 0) a.phase = i * 0.125;
      a.update(pdbg.live ? dt : 1);
    });
    grass.update(cam);
    flora.update(cam.position);
    engine.render(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

