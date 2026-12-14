// Types for tools/move/drover.js, for the test that runs it under node.
export interface DroverRoute {
  length: number;
  at(s: number): { x: number; z: number; dx: number; dz: number };
  find(x: number, z: number): { s: number; off: number };
}
export interface DroverOpts {
  keep?: number;
  /** loads he leaves unroped */
  skip?: string[];
}
export interface DroverView {
  dt?: number;
  rider: { x: number; z: number };
  phase: 'load' | 'road' | 'done';
  loads: Array<{ id: string; x: number; z: number; roped: boolean; taken: boolean }>;
  herd: Array<{ id: string; x: number; z: number; s: number; off: number; panic: number }>;
  brink?: [number, number];
  river?: [number, number];
}
export interface DroverCmd {
  x: number;
  z: number;
  speed: number;
  mode: string;
}
export function createDrover(route: DroverRoute, opt?: DroverOpts): { tick(v: DroverView): DroverCmd };
