// Types for tools/job/herder.js, for the test that runs it under node.
export interface HerderGeo {
  gate: { x: number; z: number; fx: number; fz: number };
  ford: { x: number; half: number; north: number; south: number } | null;
  water(x: number, z: number): number;
  /** a body of radius r will not fit at a place */
  solid(x: number, z: number, r: number): boolean;
  /** the bridge's deck is under a place */
  deck(x: number, z: number): boolean;
  /** the grids' ground, 1.5 m cells (default: the corner's) */
  box?: { x0: number; z0: number; nx: number; nz: number };
}
export interface HerderOpts {
  keep?: number;
  ahead?: number;
  via?: Array<{ x: number; z: number }>;
}
export interface HerderView {
  dt?: number;
  rider: { x: number; z: number };
  /** reach: the animal's own reach of a rider, m (default a ewe's, 9) */
  sheep: Array<{ id: number; x: number; z: number; through: boolean; out: boolean; panic: number; reach?: number }>;
  /** a wolf, and whether he is coming in at them */
  wolf?: { x: number; z: number; vx: number; vz: number; attack: boolean };
}
export interface HerderCmd {
  x: number;
  z: number;
  speed: number;
  mode: string;
  done: boolean;
  /** strike now: the wolf is within reach of the pass */
  strike?: boolean;
}
export function createHerder(geo: HerderGeo, opt?: HerderOpts): { readonly mode: string; left(p: { x: number; z: number }): number; tick(o: HerderView): HerderCmd };
