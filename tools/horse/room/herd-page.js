// Page side of the herd picture (tools/horse/room/ingame.mjs --herd): the rider is put down beside the wild herd,
// the clock runs a while so the nearest horses get bodies, and the lens is set on the middle of the nearest few.
window.HERDSHOT = {
  /** the herd's horses that are in the world, nearest to (x, z) first */
  near(x, z) {
    const H = window.__game.riding.herd, out = [];
    for (let i = 0; i < H.n; i++) if (H.active[i]) out.push({ i, x: H.x[i], z: H.z[i], d: Math.hypot(H.x[i] - x, H.z[i] - z) });
    return out.sort((a, b) => a.d - b.d);
  },
  say() {
    const G = window.__game, H = G.riding.herd;
    let n = 0, cx = 0, cz = 0;
    for (let i = 0; i < H.n; i++) if (H.active[i]) { n++; cx += H.x[i]; cz += H.z[i]; }
    return { n, of: H.n, cx: n ? cx / n : 0, cz: n ? cz / n : 0, player: [G.player.pos.x, G.player.pos.z] };
  },
  turn: {},
  /**
   * The lens `dist` m from the middle of the `count` horses nearest the rider and `eye` m over the ground. It stands
   * where the ground is highest of twelve places round them (so it looks down the slope at them, not into it) with
   * no horse within 3 m of it or of its line to the rider; the place is chosen once a picture (`key`) and kept.
   */
  aim(key, count, dist, eye, fov) {
    const G = window.__game, p = G.player.pos;
    const all = this.near(p.x, p.z), near = all.slice(0, count);
    if (!near.length) return null;
    let cx = 0, cz = 0;
    for (const h of near) { cx += h.x; cz += h.z; }
    cx /= near.length; cz /= near.length;
    if (this.turn[key] === undefined) {
      let best = -1e9;
      for (let k = 0; k < 12; k++) {
        const t = (k / 12) * Math.PI * 2, x = cx + Math.sin(t) * dist, z = cz + Math.cos(t) * dist;
        let clear = 1e9;
        for (const h of all) clear = Math.min(clear, Math.hypot(h.x - x, h.z - z));
        clear = Math.min(clear, Math.hypot(p.x - x, p.z - z));
        // a horse between the lens and the rider is opened up by the game (horseHole): not from here
        let between = 1e9;
        const sx = p.x - x, sz = p.z - z, sl = sx * sx + sz * sz || 1;
        for (const h of all) {
          const u = Math.max(0, Math.min(1, ((h.x - x) * sx + (h.z - z) * sz) / sl));
          between = Math.min(between, Math.hypot(h.x - x - sx * u, h.z - z - sz * u));
        }
        const score = G.world.ground(x, z) - (clear < 3 ? 100 : 0) - (between < 3 ? 50 : 0);
        if (score > best) { best = score; this.turn[key] = t; }
      }
    }
    const t = this.turn[key], px = cx + Math.sin(t) * dist, pz = cz + Math.cos(t) * dist;
    window.MEDIA_ADAPTER.camera({ pos: [px, G.world.ground(px, pz) + eye, pz], at: [cx, G.world.ground(cx, cz) + 0.9, cz], fov }, true);
    return { cx, cz, near: near.map((h) => +h.d.toFixed(1)) };
  },
};
