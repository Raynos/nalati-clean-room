import * as THREE from 'three';
import { Engine, pickQuality } from './core/engine.ts';
import { G } from './gfx/globals.ts';
import { getZone } from './world/layout.ts';
import { bakeMaps, buildTerrain } from './world/terrain.ts';
import { Sky } from './world/sky.ts';
import { Grass } from './world/grass.ts';
import { buildWater } from './world/water.ts';
import { Flora } from './world/flora.ts';

async function boot(): Promise<void> {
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

  if (params.has('hour')) sky.hour = Number(params.get('hour'));
  if (params.has('freeze')) sky.rate = 0;

  const cam = engine.camera;
  const view = { x: 1.5, y: 0, z: 232, yaw: 0, pitch: -0.02, h: 1.7 };
  const c = params.get('cam');
  if (c) {
    const [x, z, yaw, pitch, h] = c.split(',').map(Number);
    Object.assign(view, { x, z, yaw: yaw ?? 0, pitch: pitch ?? 0, h: h ?? 1.7 });
  }
  const dbg = { engine, sky, zone, view, G, THREE, flora };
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
    grass.update(cam);
    flora.update(cam.position);
    engine.render(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:0;color:#fff;padding:20px;white-space:pre-wrap">${String(e?.stack ?? e)}</pre>`);
});
