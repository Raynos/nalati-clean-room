// What the four-legged bodies share (order 2.9): a hull lofted from stations
// as the horse's is (tools/horse/code/build.mjs), and a leg cut level from
// the top of the shoulder or the haunch to the foot.
import { TAU, blendWeights, smoothRows, superPoint } from './kit.mjs';

/**
 * One ring of a hull. s: top [y, z], bottom [y, z], half width, where it is
 * widest (share of the way up), squareness above and below. m points, from
 * the top round by the left. `swell(t, k)` scales the ring about its middle.
 */
export function hullRing(s, m, swell) {
  const [ty, tz, by, bz, w, q, et, eb] = s;
  const len = Math.hypot(ty - by, tz - bz);
  const uy = (ty - by) / len, uz = (tz - bz) / len;
  const cy = by + (ty - by) * q, cz = bz + (tz - bz) * q;
  const ht = len * (1 - q), hb = len * q;
  const pts = [];
  for (let k = 0; k < m; k++) {
    const t = (k / m) * TAU;
    const up = Math.cos(t) >= 0;
    let [side, along] = superPoint(Math.PI / 2 - t, w, up ? ht : hb, up ? et : eb);
    if (swell) { const f = swell(t, k); side *= f; along *= f; }
    pts.push([side, cy + uy * along, cz + uz * along]);
  }
  return pts;
}

/**
 * A hull from a table of stations (each: the eight numbers of hullRing, then weights).
 * color(st, k, cos) and weights(st, k, cos, blended) are asked a vertex; st is the station (a real number).
 */
export function buildHull(B, table, { m = 16, per = 2, color, weights, swell, capStart = true, capEnd = true }) {
  const perOf = typeof per === 'function' ? per : () => per;
  const rows = smoothRows(table.map((s) => s.slice(0, 8)), perOf);
  const wts = blendWeights(table.map((s) => s[8]), perOf);
  const at = [];
  table.forEach((_, i) => { if (i + 1 < table.length) for (let s = 0; s < perOf(i); s++) at.push(i + s / perOf(i)); });
  at.push(table.length - 1);
  const rings = rows.map((s, i) => {
    const st = at[i];
    return {
      pts: hullRing(s, m, swell ? (t, k) => swell(st, t, k) : null),
      color: (k) => color(st, k, Math.cos((k / m) * TAU)),
      weights: weights ? (k) => weights(st, k, Math.cos((k / m) * TAU), wts[i]) : wts[i],
    };
  });
  B.loft(rings, { capStart, capEnd });
  return { rows, at, m };
}

/**
 * A leg. table rows: y, front z, back z, middle x, half width, squareness, weights (bone names without the side).
 * side 1 the left, -1 the right. color(y, k, cos) is asked a vertex; trunk bones (names that start with `spine`) keep their names.
 */
export function buildLeg(B, table, side, { m = 10, per = 2, color, capEnd = true, swell }) {
  const sfx = side > 0 ? '_L' : '_R';
  const named = (set) => set.map(([b, w]) => [b.startsWith('spine') ? b : b + sfx, w]);
  const perOf = typeof per === 'function' ? per : () => per;
  const rows = smoothRows(table.map((s) => s.slice(0, 6)), perOf);
  const wts = blendWeights(table.map((s) => named(s[6])), perOf);
  const rings = rows.map(([y, zf, zb, xc, wx, e], i) => {
    const zc = (zf + zb) / 2, rz = (zf - zb) / 2;
    const pts = [];
    for (let k = 0; k < m; k++) {
      const t = (k / m) * TAU; // 0 the front, round by the left
      let [dz, dx] = superPoint(t, rz, wx, e);
      if (swell) { const f = swell(y, t, k); dz *= f; dx *= f; }
      pts.push([side * (xc + dx), y, zc + dz]);
    }
    return { pts, color: (k) => color(y, k, Math.cos((k / m) * TAU)), weights: wts[i] };
  });
  B.loft(rings, { flip: side < 0, capStart: true, capEnd });
  return rows;
}
