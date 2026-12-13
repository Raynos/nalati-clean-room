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

/** The sides the lens may stand to, m to the rider's right (negative: his left), the first clear one taken. */
const SIDES = [1.4, -1.4, 3.5, -3.5, 6, -6, 0];

/** How near to the line of the shot a tree's crown comes, m, over the lens to the rider and on 30 m out. */
function blocked(x0: number, z0: number, x1: number, z1: number, trees: ReadonlyArray<{ x: number; z: number; r: number; h: number }>): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const ll = dx * dx + dz * dz || 1;
  for (const t of trees) {
    const u = Math.min(1, Math.max(0, ((t.x - x0) * dx + (t.z - z0) * dz) / ll));
    const crown = Math.max(1.6, t.r * 3, t.h * 0.18);
    if (Math.hypot(x0 + dx * u - t.x, z0 + dz * u - t.z) < crown) return true;
  }
  return false;
}

/**
 * The side of the rider the lens stands for a vista: the first of SIDES from which no tree's crown stands
 * between the lens and the rider, or across the first 30 m of the land it looks over.
 */
export function vistaSide(rx: number, rz: number, lx: number, lz: number, trees: ReadonlyArray<{ x: number; z: number; r: number; h: number }>): number {
  const S = VISTA_SHOT;
  let ux = lx - rx;
  let uz = lz - rz;
  const l = Math.hypot(ux, uz) || 1;
  ux /= l;
  uz /= l;
  const near = trees.filter((t) => Math.hypot(t.x - rx, t.z - rz) < 45);
  for (const side of SIDES) {
    const cx = rx - ux * S.back - uz * side;
    const cz = rz - uz * S.back + ux * side;
    if (!blocked(cx, cz, rx, rz, near) && !blocked(cx, cz, cx + ux * 30, cz + uz * 30, near)) return side;
  }
  return S.side;
}

/**
 * The lens for a vista shot `t` seconds in: (rx, ry, rz) the rider's feet, (lx, lz) where the vista looks.
 * Writes pos and look; returns the fov (portrait wider).
 */
export function vistaShot(t: number, rx: number, ry: number, rz: number, lx: number, lz: number, ground: (x: number, z: number) => number, portrait: boolean, pos: V3, look: V3, side: number = VISTA_SHOT.side): number {
  const S = VISTA_SHOT;
  let ux = lx - rx;
  let uz = lz - rz;
  const l = Math.hypot(ux, uz) || 1;
  ux /= l;
  uz /= l;
  const u = Math.min(1, Math.max(0, t / S.secs));
  const ease = u * u * (3 - 2 * u);
  // the lens stands a fixed height over the rider; where the slope behind him rises past that, it comes in closer
  const eye = ry + S.up + 1.2;
  let back = S.back - S.push * ease;
  for (; back > 1.5; back -= 0.5) {
    if (ground(rx - ux * back - uz * side, rz - uz * back + ux * side) + 0.8 <= eye) break;
  }
  // to one side of the rider (vistaSide: one clear of the trees), so he stands off the middle and the land is open;
  // nearer him, and in a narrow upright frame, less far to the side, so he stays in it
  const off = side * (back / S.back) * (portrait ? 0.6 : 1);
  pos.x = rx - ux * back - uz * off;
  pos.z = rz - uz * back + ux * off;
  pos.y = Math.max(eye, ground(pos.x, pos.z) + 0.8);
  // out over what is below: far, and down toward it (no lower than the ground there)
  const out = Math.min(S.out, l);
  look.x = rx + ux * out;
  look.z = rz + uz * out;
  look.y = Math.max(ground(look.x, look.z) + 2, ry + 1.6 - out * S.drop);
  // and low enough that the rider stands in the foot of the frame
  const fov = portrait ? S.fov[1] : S.fov[0];
  const h = Math.hypot(look.x - pos.x, look.z - pos.z);
  const toRider = Math.atan2(ry + 0.3 - pos.y, Math.hypot(rx - pos.x, rz - pos.z) || 1);
  const most = toRider + ((fov * Math.PI) / 180) * 0.5 * 0.8;
  if (Math.atan2(look.y - pos.y, h) > most) look.y = pos.y + Math.tan(most) * h;
  return fov;
}
