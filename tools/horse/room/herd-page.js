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
   * The rider on foot with the game's own lens behind him (no staged shot: a staged shot opens no window), and the
   * herd horse that was nearest him stood broadside `share` of the way from him to the lens and `aside` m off that line: at 0 it
   * covers him. Called every frame, since the herd walks.
   */
  cover(share, aside) {
    const G = window.__game, H = G.riding.herd, p = G.player.pos, cam = G.rig.cam.position;
    G.rig.cine = null;
    // on foot: from the saddle the lens looks over a herd horse's back, and it covers no more of him than his own horse's legs
    if (G.player.mounted) G.player.dismount();
    // and the lens brought down level with his chest, as a player does to look across the herd
    G.rig.pitch = 0.22;
    if (this.pin === undefined) this.pin = this.near(p.x, p.z)[0].i;
    const i = this.pin, dx = cam.x - p.x, dz = cam.z - p.z, l = Math.hypot(dx, dz) || 1;
    H.x[i] = H.tx[i] = p.x + dx * share - (dz / l) * aside;
    H.z[i] = H.tz[i] = p.z + dz * share + (dx / l) * aside;
    H.yaw[i] = Math.atan2(-dz, dx);
    H.speed[i] = 0;
    return { lens: +l.toFixed(1), horse: +(l * share).toFixed(1) };
  },
  /**
   * The lens `dist` m from the middle of the `count` horses nearest the rider and `eye` m over the ground. Of
   * twenty-four places round them it stands where the nearest horse is furthest from it (up to 3.5 m: past that the
   * higher ground wins, so it looks down the slope at them, not into it), with no horse within 3 m of its line to
   * the rider; the place is chosen once a picture (`key`) and kept, until `again` asks for it to be chosen anew
   * (the herd walks: a place clear when the clock started may have a horse's face in it a minute on).
   */
  aim(key, count, dist, eye, fov, again) {
    const G = window.__game, p = G.player.pos;
    const all = this.near(p.x, p.z), near = all.slice(0, count);
    if (!near.length) return null;
    let cx = 0, cz = 0;
    for (const h of near) { cx += h.x; cz += h.z; }
    cx /= near.length; cz /= near.length;
    if (again) delete this.turn[key];
    if (this.turn[key] === undefined) {
      let best = -1e9;
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2, x = cx + Math.sin(t) * dist, z = cz + Math.cos(t) * dist;
        let clear = 1e9;
        for (const h of all) clear = Math.min(clear, Math.hypot(h.x - x, h.z - z));
        clear = Math.min(clear, Math.hypot(p.x - x, p.z - z));
        // a horse between the lens and the rider hides him: not from here
        let between = 1e9;
        const sx = p.x - x, sz = p.z - z, sl = sx * sx + sz * sz || 1;
        for (const h of all) {
          const u = Math.max(0, Math.min(1, ((h.x - x) * sx + (h.z - z) * sz) / sl));
          between = Math.min(between, Math.hypot(h.x - x - sx * u, h.z - z - sz * u));
        }
        const score = G.world.ground(x, z) + Math.min(clear, 3.5) * 30 - (between < 3 ? 50 : 0);
        if (score > best) { best = score; this.turn[key] = t; }
      }
    }
    const t = this.turn[key], px = cx + Math.sin(t) * dist, pz = cz + Math.cos(t) * dist;
    window.MEDIA_ADAPTER.camera({ pos: [px, G.world.ground(px, pz) + eye, pz], at: [cx, G.world.ground(cx, cz) + 0.9, cz], fov }, true);
    return { cx, cz, near: near.map((h) => +h.d.toFixed(1)) };
  },
};
