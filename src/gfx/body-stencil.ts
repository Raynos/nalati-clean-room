// The bodies mark where they stand in the frame, so a warning on the ground is not laid over them (Gate 4, B8:
// a charge lane or a slam's ring tinted the rider's and the horse's legs, and striped the charging wolf itself).
// A warning is depth-tested up to 2.4 m nearer than it lies, so tall grass does not bury it (src/gfx/fx.ts,
// TEL_VERT), and that same reach put it over anything standing in it. Every body that is drawn (rider, horse,
// people, beasts) writes 1 to the scene's stencil where it is seen; a warning draws only where the stencil is not 1.
// The scene's target carries the stencil and clears it each frame (src/core/engine.ts).

import * as THREE from 'three';

/** Spread into a body's material: where it is seen, the stencil is 1. */
export const BODY_STENCIL = {
  stencilWrite: true,
  stencilRef: 1,
  stencilFunc: THREE.AlwaysStencilFunc,
  stencilFail: THREE.KeepStencilOp,
  stencilZFail: THREE.KeepStencilOp,
  stencilZPass: THREE.ReplaceStencilOp,
} as const;

/** Spread into a warning's material: it is drawn only where no body is seen. It writes nothing. */
export const OFF_BODIES = {
  stencilWrite: true,
  stencilWriteMask: 0,
  stencilRef: 1,
  stencilFunc: THREE.NotEqualStencilFunc,
  stencilFail: THREE.KeepStencilOp,
  stencilZFail: THREE.KeepStencilOp,
  stencilZPass: THREE.KeepStencilOp,
} as const;
