// Types for tools/job/herder.js, for the test that runs it under node.
export interface HerderGeo {
  gate: { x: number; z: number; fx: number; fz: number };
  ford: { x: number; half: number; north: number; south: number };
  water(x: number, z: number): number;
  /** a body of radius r will not fit at a place */
  solid(x: number, z: number, r: number): boolean;
  /** the bridge's deck is under a place */
  deck(x: number, z: number): boolean;
}
export interface HerderOpts {
  keep?: number;
  ahead?: number;
  via?: Array<{ x: number; z: number }>;
}
export interface HerderView {
  dt?: number;
  rider: { x: number; z: number };
  sheep: Array<{ id: number; x: number; z: number; through: boolean; out: boolean; panic: number }>;
}
export interface HerderCmd {
  x: number;
  z: number;
  speed: number;
  mode: string;
  done: boolean;
}
export function createHerder(geo: HerderGeo, opt?: HerderOpts): { readonly mode: string; left(p: { x: number; z: number }): number; tick(o: HerderView): HerderCmd };
