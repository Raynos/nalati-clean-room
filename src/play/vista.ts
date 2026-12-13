// The framed view (order 4.4; appendix A item 7). V1 met a vista with a banner and nothing else: one reviewer
// came to the Rim of the Sky at night on a blank frame. Now a vista holds the camera for a few seconds on what
// the place is for: behind the rider and a little above him, looking out and down over what lies below, with a
// slow push toward it. The rider stands at the foot of the frame and the land fills it.
//
// Pure: the game hands in the rider and the ground and gets back where the lens stands and where it looks.

/** Where each vista looks: the middle of what it is for (the valley floor, the field, the lake), x and z. */
export const VISTA_LOOK: Record<string, readonly [number, number]> = {
  // the whole valley below, the camp a scatter of white stones, and the grass beyond
  sky_rim: [20, 40],
  mound_crown: [120, 30],
  eagle_rock: [170, -10],
  glacier_lake: [-152, -190],
  ridge_cairn: [-120, -20],
};

/** The shot's numbers: how long it holds, s; how far behind and above the rider it starts, m; how far it pushes. */
export const VISTA_SHOT = { secs: 6.5, back: 5.5, up: 2.4, side: 1.4, push: 1.8, fov: [52, 62] as const, out: 90, drop: 0.16 };

type V3 = { x: number; y: number; z: number };

/**
 * The lens for a vista shot `t` seconds in: (rx, ry, rz) the rider's feet, (lx, lz) where the vista looks.
 * Writes pos and look; returns the fov (portrait wider).
 */
export function vistaShot(t: number, rx: number, ry: number, rz: number, lx: number, lz: number, ground: (x: number, z: number) => number, portrait: boolean, pos: V3, look: V3): number {
  const S = VISTA_SHOT;
  let ux = lx - rx;
  let uz = lz - rz;
  const l = Math.hypot(ux, uz) || 1;
  ux /= l;
  uz /= l;
  const u = Math.min(1, Math.max(0, t / S.secs));
  const ease = u * u * (3 - 2 * u);
  const back = S.back - S.push * ease;
  // to the rider's right, so he stands off the middle and the land is open
  pos.x = rx - ux * back - uz * S.side;
  pos.z = rz - uz * back + ux * S.side;
  pos.y = Math.max(ry, ground(pos.x, pos.z)) + S.up + 1.2;
  // out over what is below: far, and down toward it (no lower than the ground there)
  const out = Math.min(S.out, l);
  look.x = rx + ux * out;
  look.z = rz + uz * out;
  look.y = Math.max(ground(look.x, look.z) + 2, ry + 1.6 - out * S.drop);
  return portrait ? S.fov[1] : S.fov[0];
}
