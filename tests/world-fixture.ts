// The real solid world, built headlessly the way game.ts builds it (play/solids.ts + the barrow), for
// the save and unstuck tests. Flora and props only need a quality tier and a place to put meshes.

import { Physics } from '../src/core/physics.ts';
import { type Quality, QUALITIES } from '../src/core/engine.ts';
import type { Engine } from '../src/core/engine.ts';
import { Barrow } from '../src/world/barrow.ts';
import { Flora } from '../src/world/flora.ts';
import { getZone, type Zone } from '../src/world/layout.ts';
import { Props } from '../src/world/props.ts';
import { addSolids } from '../src/play/solids.ts';
import { type Ground, barrowGround, surfaceGround } from '../src/play/safe-ground.ts';

export interface TestWorld {
  zone: Zone;
  flora: Flora;
  props: Props;
  physics: Physics;
  barrow: Barrow;
  ground(x: number, z: number): number;
  water(x: number, z: number): number;
  surface: Ground;
  room(room: string): Ground;
}

export async function buildWorld(tier: Quality['name'] = 'high'): Promise<TestWorld> {
  const zone = getZone();
  const engine = { quality: QUALITIES[tier], castShadow() {}, scene: { add() {} } } as unknown as Engine;
  const flora = new Flora(zone, engine);
  const props = new Props(zone, engine);
  const physics = await Physics.create();
  const ground = (x: number, z: number): number => {
    const h = zone.heightAt(x, z);
    const d = props.deckAt(x, z);
    return d !== undefined && d > h ? d : h;
  };
  const water = (x: number, z: number): number => (props.deckAt(x, z) !== undefined ? 0 : zone.waterDepthAt(x, z));
  addSolids(physics, { zone, placed: flora.placed, props: props.colliders, ground });
  const barrow = new Barrow(physics);
  return { zone, flora, props, physics, barrow, ground, water, surface: surfaceGround(physics, ground, water), room: (r) => barrowGround(physics, r) };
}

export class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

let passed = 0;
export function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
export function done(): void {
  console.log(`# ${passed} passed`);
}

/** A spot in water at least `min` deep (the river, the lake, the tarn), scanning the map. */
export function deepWater(w: TestWorld, min: number): { x: number; z: number } {
  for (let x = -240; x < 240; x += 2) for (let z = -240; z < 240; z += 2) if (w.water(x, z) > min) return { x, z };
  throw new Error(`no water deeper than ${min} m`);
}
