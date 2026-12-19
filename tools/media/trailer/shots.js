// The trailer's shots, as data, recorded in landscape and portrait. Runs in the
// page after runner.js, the adapter and trailer/capture.js. Each shot is staged
// in setup (not recorded), then action runs while dur seconds are recorded.
// HUD off throughout. All staging is the same as the stills (tools/media/shots.js):
// spawned foes, the rider kept alive, held cameras.
(() => {
  const T = window.TRAILER;
  const gr = (A, x, z) => A.g.world.ground(x, z);
  /** a held lens: pos and at are [x, y above the ground there, z]; pos may move from p0 to p1 over secs */
  const lens = (M, A, p0, p1, at, secs, fov) => {
    const a = [p0[0], gr(A, p0[0], p0[2]) + p0[1], p0[2]];
    const b = [p1[0], gr(A, p1[0], p1[2]) + p1[1], p1[2]];
    const t = [at[0], gr(A, at[0], at[2]) + at[1], at[2]];
    const n = Math.max(1, Math.round(secs * 60));
    let f = 0;
    M.cam({ pos: () => { const k = Math.min(1, f++ / n); const e = k * k * (3 - 2 * k); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; }, at: t, fov });
  };
  const swing = async (M, A, n) => { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(18); } };
  const foes = (A, list, room = '') => list.map(([k, x, z]) => A.spawn(k, x, z, { room }));

  T.shots.push(
    { name: 'valley', hour: 6.2, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.ride(10, 220, Math.PI);
      lens(M, A, [8, 18, 262], [8, 26, 244], [20, 2, 120], 4.5, T.pick(46, 64));
      await M.secs(0.3);
    } },
    { name: 'gallop', hour: 18.4, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.ride(-20, -2, -Math.PI / 2);
      M.cam({ yaw: Math.PI / 2 + 0.5, pitch: -0.06, zoom: T.pick(1.15, 1.5) });
      A.stick({ moveY: 1, hold: ['sprint'] });
      await M.secs(1.5);
    } },
    { name: 'herd', hour: 16, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.ride(176, -112, Math.PI * 0.85);
      A.stick({ moveY: 1, hold: ['sprint'] });
      await M.secs(1.5);
      M.cam({ yaw: A.g.player.yaw + Math.PI + 0.9, pitch: -0.08, zoom: T.pick(1.5, 1.8) });
    } },
    { name: 'kokpar', hour: 12, dur: 4, async setup(M, A) {
      A.progress('mq_storm');
      A.clear();
      A.g.riding.start('kokpar');
      await M.secs(4.5);
      A.stick({ moveY: 1, hold: ['sprint'] });
      await M.secs(0.5);
    } },
    { name: 'wolves', hour: 11, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.god(true);
      A.clear();
      A.place(-130, 70, -Math.PI / 2);
      foes(A, [['wolf', -135, 68.5], ['wolf', -135, 71.5], ['wolf_yearling', -137, 70]]);
      M.cam({ yaw: Math.PI / 2 + 0.25, pitch: -0.3, zoom: T.pick(1.35, 1.6) });
      await M.secs(1);
    }, async action(M, A) { await swing(M, A, 3); await A.tap('skill1', M); await M.secs(1.2); } },
    { name: 'archer', hour: 11, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.god(true);
      A.clear();
      A.ride(-60, -2, -Math.PI / 2);
      foes(A, [['raider_rider', -100, -6], ['raider_rider', -96, -2]]);
      M.cam({ yaw: Math.PI / 2, pitch: 0, zoom: 1 });
      await M.frames(10);
      A.drawRanged();
      A.stick({ moveY: 1, hold: ['sprint'] });
      await M.secs(1.2);
    }, async action(M, A) { for (let i = 0; i < 2; i++) { A.stick({ moveY: 1, hold: ['sprint', 'fire'] }); await M.secs(1); A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(0.8); } } },
    { name: 'stones', hour: 19.6, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.god(true);
      A.clear();
      A.place(124, 48, Math.atan2(6, 6));
      const f = foes(A, [['stone', 130, 54], ['stone_spear', 132, 56], ['stone', 128, 57]]);
      await M.secs(1.5);
      const p = A.g.player.pos;
      M.cam({ yaw: Math.atan2(-(f[0].x - p.x), -(f[0].z - p.z)) + 0.35, pitch: -0.1, zoom: T.pick(1.3, 1.6) });
      await M.secs(0.3);
    }, async action(M, A) { await swing(M, A, 4); } },
    { name: 'ghosts', hour: 22.5, dur: 4, async setup(M, A) {
      A.progress('mq_stones');
      A.god(true);
      A.clear();
      A.ride(-140, -52, Math.atan2(-12, -14));
      const f = foes(A, [['ghost', -152, -66], ['ghost_lancer', -148, -68], ['ghost', -156, -69]]);
      await M.secs(1.2);
      const p = A.g.player.pos;
      M.cam({ yaw: Math.atan2(-(f[0].x - p.x), -(f[0].z - p.z)) + 0.3, pitch: -0.06, zoom: T.pick(1.4, 1.7) });
    }, async action(M, A) { await M.secs(1.6); await swing(M, A, 3); } },
    { name: 'walker', hour: 15, dur: 4, async setup(M, A) {
      A.progress('mq_storm');
      A.god(true);
      A.clear();
      A.ride(160, -150, 0);
      const w = A.spawn('storm_walker', 196, -186);
      await M.secs(2.5);
      const ux = -0.62, uz = 0.78, rx = w.x + ux * 66, rz = w.z + uz * 66;
      A.ride(rx, rz, Math.atan2(w.x - rx, w.z - rz));
      await M.frames(4);
      const y = A.g.player.pos.y;
      const p0 = [rx + ux * 14 + uz * 3, y + 2.4, rz + uz * 14 - ux * 3], p1 = [rx + ux * 10 + uz * 2, y + 3.4, rz + uz * 10 - ux * 2];
      let f = 0;
      M.cam({ pos: () => { const k = Math.min(1, f++ / 260); return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k]; }, at: [w.x, y + 16, w.z], fov: T.pick(52, 70) });
      await M.secs(0.2);
    } },
    { name: 'barrow', hour: 11, dur: 4, async setup(M, A) {
      A.progress('mq_barrow');
      A.god(true);
      A.clear();
      A.room('hall_forty', 124, 46, Math.PI / 2);
      foes(A, [['wight', 134, 44], ['wight_gilded', 136, 46], ['wight_archer', 140, 41]], 'hall_forty');
      M.cam({ yaw: -Math.PI / 2 + 0.3, pitch: -0.1, zoom: T.pick(1.3, 1.6) });
      await M.secs(1.4);
    }, async action(M, A) { await swing(M, A, 3); await A.tap('dodge', M); await M.secs(0.5); } },
    { name: 'khan', hour: 11, dur: 4, async setup(M, A) {
      A.progress('mq_khan');
      const g = A.g;
      while (g.logic.level < 15 && g.logic.xpToNext > 0) g.logic.addXp(g.logic.xpToNext);
      A.god(true);
      A.clear();
      A.room('gold_chamber', 168, 82, Math.PI);
      const f = foes(A, [['altyn_khan', 168, 90]], 'gold_chamber');
      await M.secs(5);
      const p = g.player.pos;
      M.cam({ yaw: Math.atan2(-(f[0].x - p.x), -(f[0].z - p.z)) + 0.3, pitch: 0.06, zoom: T.pick(1.4, 1.7) });
      await M.secs(0.3);
    }, async action(M, A) { await swing(M, A, 3); } },
  );
})();

// =====================================================================
// The polished 30 s trailer of 2026-12-18 (cuts.json `trailer-30`;
// docs/media/trailer/TRAILER-30.md has the storyboard). Every name starts
// `t30-`. What these shots keep to, that the older ones above did not:
//   - the hero, when the subject, is seen from the front or three-quarter
//     (heroCam's `az` is the lens's bearing from the hero's own facing: 0 is
//     dead ahead of him); gallops lead or flank, never chase;
//   - the world's HUD is off (A.clean: no ground warnings, beacons, stray
//     bolts or full-frame flashes; the plates and numbers are page markup,
//     never in a canvas frame);
//   - every lens moves, on a glide that is already under way at any cut.
(() => {
  const T = window.TRAILER, H = window.__media;
  const ang = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const lerp3 = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  /** half linear, half smoothstep: moving at any frame a cut takes, settling only at the very ends */
  const glide = (k) => 0.55 * k + 0.45 * k * k * (3 - 2 * k);
  const k01 = (f0, secs) => Math.max(0, Math.min(1, (H.frame - f0) / Math.max(1, secs * 60)));
  const val = (x, e) => (Array.isArray(x) ? x[0] + (x[1] - x[0]) * e : x);
  const gr = (A, x, z) => A.g.world.ground(x, z);

  /** run fn every frame of the shot (staging and recording) */
  const every = (fn) => { const prev = T.pre; T.pre = () => { if (prev) prev(); fn(); }; };

  /** a fixed lens moving from p0 to p1, looking from a0 to a1, over secs; [x, y, z] absolute, or y as +h over the ground with o.rel */
  const move = (M, A, p0, p1, a0, a1, secs, fov, rel = false) => {
    const up = (p) => (rel ? [p[0], gr(A, p[0], p[2]) + p[1], p[2]] : p);
    const P0 = up(p0), P1 = up(p1), T0 = up(a0), T1 = up(a1), f0 = H.frame;
    M.cam({ pos: () => lerp3(P0, P1, glide(k01(f0, secs))), at: () => lerp3(T0, T1, glide(k01(f0, secs))), fov });
  };

  /**
   * A lens set by the hero (B7). `az` is the lens's bearing from the facing (0 dead ahead, so the lens sees the
   * face; +PI/2 his right; PI behind), `d` metres out, `h` up from the feet; it looks at a point `ahead` metres along
   * the facing, `side` to the right, `lookUp` up. az, d, h, ahead, side and lookUp may be [from, to], glided over
   * `secs`. The heading is o.yaw, or the hero's facing at the call; o.followYaw turns with him (or o.ofYaw()).
   * o.follow rides along with him (or with o.of(), the horse), smoothed by o.k; else the lens stays where he stood.
   */
  const heroCam = (M, A, o = {}) => {
    const P = A.g.player, f0 = H.frame, secs = o.secs ?? 4;
    const src = () => (o.of ? o.of() : P.pos);
    const s0 = src(), fixed = [s0.x, s0.y, s0.z];
    let yaw = o.yaw ?? P.yaw, base = null, last = -1, pos = null, at = null;
    const tick = () => {
      if (H.frame === last) return;
      last = H.frame;
      const e = glide(k01(f0, secs)), s = src();
      if (o.followYaw) { const want = o.ofYaw ? o.ofYaw() : P.yaw; yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (o.ky ?? 0.08); }
      const q = o.follow ? [s.x, s.y, s.z] : fixed;
      base = base && o.follow ? lerp3(base, q, o.k ?? 0.25) : q;
      const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
      const az = val(o.az ?? 0.6, e), d = val(o.d ?? 6, e), h = val(o.h ?? 1.6, e), ah = val(o.ahead ?? 0, e), lu = val(o.lookUp ?? 1.1, e), sd = val(o.side ?? 0, e);
      const dx = fx * Math.cos(az) + rx * Math.sin(az), dz = fz * Math.cos(az) + rz * Math.sin(az);
      pos = [base[0] + dx * d, base[1] + h, base[2] + dz * d];
      if (o.minUp !== undefined) pos[1] = Math.max(pos[1], gr(A, pos[0], pos[2]) + o.minUp);
      at = [base[0] + fx * ah + rx * sd, base[1] + lu, base[2] + fz * ah + rz * sd];
    };
    M.cam({ pos: () => { tick(); return pos; }, at: () => { tick(); return at; }, fov: o.fov ?? 50 });
  };
  /** hold the hero's facing at yaw (a standing pose that reads; the game turns him only when he acts) */
  const face = (A, yaw) => { const P = A.g.player; P.yaw = yaw; every(() => { P.yaw = yaw; }); };
  /**
   * ride (or run) the hero along heading yaw: the stick forward, the gallop held, and the stick's frame (the rig's
   * yaw and moveYaw: camera-relative, forward is the rig's yaw + PI) on the heading every frame, so a fixed lens
   * anywhere leaves his line alone
   */
  const run = (A, yaw, stick = { moveY: 1, hold: ['sprint'] }) => {
    const rig = A.g.rig, cy = yaw + Math.PI;
    const set = () => { rig.yaw = cy; rig.view = cy; rig.moveYaw = cy; };
    set(); every(set);
    A.stick(stick);
  };
  const swing = async (M, A, n, gap = 16) => { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(gap); } };
  /** staged foes last the shot: hit, flinching and fighting back, but never dead before the cut */
  const tough = (foes, k = 8) => { for (const e of foes) if (e) { e.maxHp *= k; e.hp = e.maxHp; } };
  /** the level and the kit for a scene */
  const level = (A, n) => { const g = A.g; while (g.logic.level < n && g.logic.xpToNext > 0) g.logic.addXp(g.logic.xpToNext); A.hideClutter(); };
  const equip = (A, ...ids) => { for (const id of ids) { A.g.logic.add(id); A.g.logic.equip(id); } };
  /** the hero at (x, z) facing (tx, tz), invulnerable, foes [kind, ahead, side] in his frame; the horse kept off */
  const fight = (A, x, z, tx, tz, foes, o = {}) => {
    A.god(true); A.clear();
    const yaw = ang(x, z, tx, tz), dx = Math.sin(yaw), dz = Math.cos(yaw);
    if (o.room) A.room(o.room, x, z, yaw);
    else if (o.ride) A.ride(x, z, yaw);
    else { A.place(x, z, yaw); A.horse(x - dx * 18 + dz * 10, z - dz * 18 - dx * 10, yaw); }
    const out = foes.map(([kind, ahead, side]) => A.spawn(kind, x + dx * ahead - dz * side, z + dz * ahead + dx * side, { room: o.room || '' }));
    return { yaw, foes: out };
  };
  /** the weapon in his hand: the fist and the point (the vertex farthest from the fist), in the world */
  const blade = (A) => {
    const m = A.g.player.human.meleeMesh;
    if (!m) return null;
    if (!m.__tip) {
      const q = m.geometry.attributes.position; let best = -1, k = 0;
      for (let i = 0; i < q.count; i++) { const d = q.getX(i) ** 2 + q.getY(i) ** 2 + q.getZ(i) ** 2; if (d > best) { best = d; k = i; } }
      m.__tip = [q.getX(k), q.getY(k), q.getZ(k)];
    }
    m.updateWorldMatrix(true, false);
    const e = m.matrixWorld.elements, [x, y, z] = m.__tip;
    return { fist: [e[12], e[13], e[14]], tip: [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]] };
  };
  /**
   * The blow lands when the weapon does: the game strikes at a fixed point of the swing and from metres away, so the
   * strike is held back until the blade itself is within `r` of foe e's body (lo to hi metres up), and the flash, the
   * flinch and the sound all fall on the frame the two meet. A swing that never meets him strikes nothing. `stop`: frames the
   * weapon then rests where it bit.
   */
  const contact = (A, e, { r = 0.35, lo = 0.6, hi = 1.7, stop = 0 } = {}) => {
    const P = A.g.player; let t = 9, hit = false, rest = 0;
    every(() => {
      if (!P.act || !P.swingInfo) { t = 9; return; }
      if (rest > 0) { rest--; P.actT = t; return; }
      if (P.actT < t) hit = false;
      t = P.actT;
      if (hit) return;
      const b = blade(A); let near = 9;
      for (let i = 0; b && i <= 6; i++) {
        const q = lerp3(b.fist, b.tip, i / 6), up = q[1] - e.y;
        near = Math.min(near, Math.hypot(q[0] - e.x, q[2] - e.z, up < lo ? lo - up : up > hi ? up - hi : 0));
      }
      if (near < r) { hit = true; rest = stop; P.struck = false; } else P.struck = true;
    });
  };
  /** nobody's blow lands on him: a staged exchange shows the one hit it was staged for */
  const untouched = (A) => { const P = A.g.player; every(() => { P.iframes = 0.2; }); };
  /** the flash of a hit on foe e drawn at his body, not at the wider ring he is fought by */
  const skin = (A, e, d) => { const enc = A.g.combat.enc, body = enc.body.bind(enc); enc.body = (a) => { const b = body(a); if (a === e) b.radius = d; return b; }; };
  /** no swing arcs: seen edge on from in front they are a bar of light across the frame */
  const noArcs = (A) => { A.g.combat.fx.arc = () => {}; };
  /** the eagle kept out of a shot it would crowd */
  const noEagle = (A) => { for (const m of A.g.skyViews.bird.meshes) m.visible = false; };
  /** every t30 shot: the world's HUD off first */
  const S = (o) => ({ ...o, async setup(M, A, T2, c) { A.clean(true); await o.setup(M, A, T2, c); A.hideClutter(); } });

  T.shots.push(
    // ------------------------------------------------------------- act 1: the world
    S({ name: 't30-valley', hour: 8.2, dur: 3.5, async setup(M, A) {
      // the whole valley from over the Künes in low morning light: the river, the road, Aq Bulaq and the snow range, a glide in
      A.progress('mq_stones'); A.clear(); A.ride(2, 205, Math.PI);
      move(M, A, [12, 30, 262], [8, 20, 240], [14, 8, 70], [14, 6, 62], 4, 52, true);
      await M.secs(0.2);
    } }),
    S({ name: 't30-falls', hour: 11, dur: 3.5, async setup(M, A) {
      // Veil of the Snow Maiden: a push in up the stream to the fall
      A.progress('mq_stones'); A.clear(); A.place(-122, -134, ang(-122, -134, -138, -152));
      move(M, A, [-119, 15, -126], [-123, 11, -131], [-138, 10, -152], [-138, 9, -152], 4, 55, true);
      await M.secs(0.2);
    } }),
    S({ name: 't30-kings', hour: 19.1, dur: 3.5, async setup(M, A) {
      A.progress('mq_stones'); A.clear(); A.ride(112, 22, ang(112, 22, 168, 90));
      move(M, A, [92, 16, -4], [102, 10, 10], [168, 16, 90], [168, 10, 90], 4, 46, true);
      await M.secs(0.2);
    } }),
    S({ name: 't30-camp', hour: 19.5, dur: 3.5, async setup(M, A) {
      // Aq Bulaq at dusk: the cook fire under its tripod, the camp people round it, the ribbon pole; the rider by the fire facing us
      A.progress('mq_stones'); A.clear(); A.place(41, 103, 0.35);
      move(M, A, [44, 4.5, 117], [42, 3.4, 111], [37, 1.6, 97], [37, 1.4, 97], 4, 50, true);
      await M.secs(0.2);
    } }),
    // ------------------------------------------------------------- act 2: the play
    S({ name: 't30-race', hour: 17.6, dur: 3.5, async setup(M, A) {
      // the Valley Sprint: the rider breaks with the rivals alongside; the lens leads them, three-quarter front
      A.progress('mq_courier'); A.clear();
      A.g.riding.start('race_valley');
      await M.secs(4.2);
      A.stick({ moveY: 1, hold: ['sprint'] });
      await M.secs(1.2);
      const st = A.g.steed;
      heroCam(M, A, { follow: true, followYaw: true, ofYaw: () => st.yaw, ky: 0.06, az: [0.5, 0.4], d: [9, 8], h: 2.2, ahead: -2, lookUp: 1.6, secs: 3.6, fov: 50, k: 0.4 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } }),
    S({ name: 't30-herd', hour: 16, dur: 3.5, async setup(M, A) {
      A.progress('mq_stones'); A.clear();
      const yaw = Math.PI * 0.85;
      // (started 5 m further back so the boulder on the lens side passes after the cut)
      A.ride(173.7, -107.5, yaw); run(A, yaw); await M.secs(1.0);
      heroCam(M, A, { follow: true, yaw, az: [1.2, 1.05], d: 8, h: 1.5, lookUp: 1.4, secs: 3.6, fov: 55, k: 0.4 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } }),
    S({ name: 't30-tame', hour: 15.5, dur: 4.8, async setup(M, A) {
      // breaking the stallion: on his back as he bucks in the herd, the rider leaning against each buck
      A.progress('mq_horse', 2); await M.secs(0.5);
      const r = A.g.riding, t = r.taming;
      for (let i = 0; i < 40 && !r.canLeap; i++) { A.place(t.x - Math.sin(t.yaw) * 2.5, t.z - Math.cos(t.yaw) * 2.5, t.yaw); await M.frames(1); }
      r.leap();
      every(() => { const b = t.balance + t.bv * 0.25; A.g.input.script = { moveX: Math.max(-1, Math.min(1, -b * 3)) }; });
      await M.secs(0.8);
      heroCam(M, A, { follow: true, followYaw: true, ofYaw: () => t.yaw, ky: 0.1, az: [0.7, 0.5], d: [6.5, 5.5], h: 1.2, lookUp: 1.7, secs: 3.6, fov: 50, k: 0.3 });
      await M.secs(0.1);
    } }),
    S({ name: 't30-sabre', hour: 16.5, dur: 3.5, async setup(M, A) {
      // Steppe Whirlwind in a wolf pack: the lens at his right front, the wolves beyond him on the left
      A.progress('mq_stones'); level(A, 8);
      const f = fight(A, 20, 30, 20, 20, [['wolf', 2.2, -1.2], ['wolf', 2.6, 0.6], ['wolf_hunter', 3.2, -2.2], ['wolf', 4.2, -0.4], ['wolf', 5, 1.4]]);
      tough(f.foes);
      heroCam(M, A, { yaw: f.yaw, follow: true, k: 0.06, az: [1.0, 0.85], d: [5.6, 5], h: 1.3, ahead: 1.8, side: -0.6, lookUp: 1, secs: 3.6, fov: 52 });
      await M.secs(0.3);
    }, async action(M, A) { await M.secs(0.15); await A.tap('skill1', M); await M.secs(0.5); await swing(M, A, 5, 12); } }),
    S({ name: 't30-archer', hour: 12, dur: 3.5, async setup(M, A) {
      // horse archery: at the gallop on the Wolf Road, loosing at a raider riding at him; a wide flank holds both
      A.progress('mq_stones'); level(A, 8);
      const yaw = -Math.PI / 2;
      const f = fight(A, -50, -2, -100, -2, [['raider_rider', 34, 1.5]], { ride: true });
      tough(f.foes, 4);
      noEagle(A); await M.frames(10); A.drawRanged();
      run(A, yaw, { moveY: 1, hold: ['sprint'] }); await M.secs(0.5);
      heroCam(M, A, { follow: true, yaw, az: [1.3, 1.2], d: 8.5, h: 1.8, ahead: 4, lookUp: 1.6, secs: 3.6, fov: 50, k: 0.5 });
      await M.secs(0.1);
    }, async action(M, A) { for (let i = 0; i < 3; i++) { A.stick({ moveY: 1, hold: ['sprint', 'fire'] }); await M.secs(0.8); A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(0.3); } },
    async after(M, A) { A.stick(null); } }),
    S({ name: 't30-kokpar', hour: 12.5, dur: 5.5, async setup(M, A) {
      // kokpar: the riders crowd the goat on the field; the lens low by the melee, drifting with it
      A.progress('mq_storm'); A.clear(); noEagle(A);
      const r = A.g.riding, st = A.g.steed;
      r.start('kokpar'); await M.secs(4.5);
      every(() => {
        const k = r.kokpar;
        if (!k) return;
        const t = k.carrier === 'player' ? k.goal : k.carcass;
        const near = k.carrier !== 'player' && Math.hypot(t.x - st.x, t.z - st.z) < 12;
        const cy = Math.atan2(-(t.x - st.x), -(t.z - st.z));
        A.g.rig.yaw = cy; A.g.rig.moveYaw = cy;
        A.g.input.script = { moveY: near ? 0.6 : 1, hold: near ? [] : ['sprint'] };
        if (k.canGrab) r.interact();
      });
      await M.secs(3);
      const k = r.kokpar, c = k ? k.carcass : st;
      let b = null;
      const mid = () => { const q = [(c.x + st.x) / 2, gr(A, (c.x + st.x) / 2, (c.z + st.z) / 2), (c.z + st.z) / 2]; b = b ? lerp3(b, q, 0.05) : q; return b; };
      const f0 = H.frame;
      M.cam({ pos: () => { const q = mid(), e = glide(k01(f0, 4)); return [q[0] + 9 - e * 2, q[1] + 2.2, q[2] + 9 - e]; }, at: () => { const q = b || mid(); return [q[0], q[1] + 1.4, q[2]]; }, fov: 55 });
      await M.secs(0.1);
    } }),
    S({ name: 't30-lance', hour: 10, dur: 3.2, async setup(M, A) {
      // the spear a lance: couched from the first frame and held level at the canter, a Grave Robber on the lens's side of the
      // line squaring up to it; he is struck and thrown on the frame the point meets his chest
      A.progress('mq_stones'); level(A, 8); equip(A, 'spear_courier');
      const yaw = ang(-26, -38, -20, -62), P = A.g.player;
      const f = fight(A, -26, -38, -20, -62, [['raider_robber', 22, 0.6]], { ride: true });
      const e = f.foes[0], X = e.x, Z = e.z;
      e.mounted = false; e.hp = 1;
      P.human.hold('melee'); P.hand = 'melee'; untouched(A);
      let hit = false;
      every(() => {
        if (hit) return;
        e.x = X; e.z = Z; e.yaw = yaw + Math.PI;
        const q = blade(A).tip;
        if (Math.hypot(q[0] - X, q[2] - Z) > 0.5) return;
        hit = true;
        P.onMelee({ cls: 'spear', step: 1, power: 3, range: 3.4, arc: 0.9, mounted: true, gallop: 1, couched: true, final: true });
      });
      run(A, yaw, { moveY: 1 }); await M.secs(0.8);
      heroCam(M, A, { follow: true, yaw, az: [1.2, 1.45], d: 6.5, h: 1.4, ahead: 1.5, lookUp: 1.4, secs: 3.4, fov: 50, k: 0.5 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } }),
    // ------------------------------------------------------------- act 3: the spectacle
    S({ name: 't30-walker-storm', hour: 15, dur: 3.5, async setup(M, A) {
      // the Storm Walker striding over Tengri's Table inside his own storm, rain and a bolt down, the rider galloping across his feet
      A.progress('mq_storm'); A.god(true); A.clear(); level(A, 12);
      A.ride(160, -150, 0);
      const w = A.spawn('storm_walker', 196, -186);
      A.stormAt(186, -170, 70);
      await M.secs(2.5);
      const ux = -0.62, uz = 0.78, px = uz, pz = -ux;
      const rx = w.x + ux * 40 - px * 10, rz = w.z + uz * 40 - pz * 10;
      const yaw = Math.atan2(px, pz);
      A.ride(rx, rz, yaw); run(A, yaw); await M.secs(0.5);
      const P = A.g.player, f0 = H.frame;
      let b = null;
      const tick = () => { const q = [P.pos.x, P.pos.y, P.pos.z]; b = b ? lerp3(b, q, 0.3) : q; return b; };
      M.cam({ pos: () => { const q = tick(), e = glide(k01(f0, 4)); return [q[0] + ux * 13 - px * (3 - e * 2), q[1] + 1.2 + e * 0.6, q[2] + uz * 13 - pz * (3 - e * 2)]; },
        at: () => { const q = b || tick(); return [q[0] * 0.55 + w.x * 0.45, q[1] + 13, q[2] * 0.55 + w.z * 0.45]; }, fov: 62 });
      await M.secs(0.1);
    }, async after(M, A) { A.stick(null); } }),
    S({ name: 't30-wights', hour: 11, dur: 3.5, async setup(M, A) {
      // torchlit, in the Hall of the Forty: the sabre among barrow wights; the lens at his right front
      A.progress('mq_barrow'); level(A, 13);
      const f = fight(A, 128, 45, 136, 44, [['wight', 2.4, 1.2], ['wight', 3.2, -0.4], ['wight_gilded', 4, 2.4]], { room: 'hall_forty' });
      tough(f.foes);
      heroCam(M, A, { yaw: f.yaw, follow: true, k: 0.06, az: [-1.05, -0.9], d: [4.6, 4.1], h: 1.3, ahead: 1.6, side: 0.8, lookUp: 1.2, secs: 3.6, fov: 56 });
      await M.secs(0.6); await swing(M, A, 1);
    }, async action(M, A) { await swing(M, A, 2); await A.tap('skill1', M); await M.secs(1); await swing(M, A, 2); } }),
    S({ name: 't30-khan', hour: 11, dur: 3.5, async setup(M, A) {
      // Altyn Khan risen in his gold chamber, the rider's sabre at him under the sun disc; the lens low at the side
      A.progress('mq_khan'); level(A, 15);
      const f = fight(A, 168, 84.5, 168, 90, [['altyn_khan', 5.5, 0]], { room: 'gold_chamber' });
      tough(f.foes, 4);
      await M.secs(4);
      move(M, A, [173.5, -9.2, 84], [172.6, -9, 85.4], [167.2, -7.2, 88], [167.4, -7, 88.4], 4, 55);
      await swing(M, A, 1);
    }, async action(M, A) { await swing(M, A, 4); } }),
    S({ name: 't30-burst', hour: 6.05, dur: 3.5, async setup(M, A, T2, c) {
      // the Golden Mound bursts at sunrise: earth and gold thrown at the sky as Altyn Khan tears out onto the steppe
      A.progress('mq_khan'); A.clear(); A.god(true); level(A, 15);
      A.place(140, 64, ang(140, 64, 161.6, 83.2));
      move(M, A, [150, 6, 70], [151.5, 6.5, 72], [161.6, 3, 83.2], [161.6, 5, 83.2], 4, 42, true);
      // in the saddle and settled before the shot, unseen until the light is over him
      const k = c.khan = A.spawn('altyn_khan', 161.6, 83.2), yaw = Math.atan2(-16, -12);
      if (k) { k.room = ''; k.yaw = yaw; k.phase = 2; k.mounted = true; k.invulnerable = false; k.mem.awake = 1; every(() => { k.x = 161.6; k.z = 83.2; k.yaw = yaw; }); await M.secs(0.7); k.hidden = true; }
      await M.secs(0.3);
    }, async action(M, A, T2, c) {
      await M.secs(0.3);
      const g = A.g;
      g.director.host.onKhanBurst({ x: 161.6, y: g.world.ground(161.6, 83.2), z: 83.2, yaw: Math.atan2(-16, -12), room: null });
      await M.secs(0.85); if (c.khan) c.khan.hidden = false;
    } }),
    ...[['a', { az: [0.05, 0.2], d: [6.4, 5.6], h: 1.9, lookUp: 1.7, fov: 48 }], ['b', { az: [-0.95, -0.75], d: [7.5, 7], h: 1.5, lookUp: 1.7, fov: 50 }]].map(([v, c]) => S({ name: 't30-duel-' + v, hour: 6.6, dur: 3, async setup(M, A) {
      // the last ride: Altyn Khan in gold knee to knee with the rider down the west of the Field of Kings, held at his right
      // hand. b: the two of them at the gallop, both whole in the frame; a: from in front, the sabre coming round through him
      A.progress('mq_khan'); A.god(true); A.clear(); level(A, 15); noEagle(A); noArcs(A); untouched(A);
      const k = A.spawn('altyn_khan', 63, 34);
      k.room = ''; k.phase = 2; k.mounted = true; k.invulnerable = false; k.mem.awake = 1; k.maxHp *= 4; k.hp = k.maxHp * 0.27;
      A.ride(58, 30, 0); run(A, 0);
      const P = A.g.player.pos, st = A.g.steed, lead = v === 'a' ? -0.15 : 0.7;
      every(() => { const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw); k.x = P.x - fz * 1.5 + fx * lead; k.z = P.z + fx * 1.5 + fz * lead; k.yaw = st.yaw; });
      skin(A, k, 0.5);
      contact(A, k, { r: 0.6, lo: 1.4, hi: 2.5, stop: 4 });
      await M.secs(1.5);
      heroCam(M, A, { follow: true, of: () => ({ x: (P.x + k.x) / 2, y: P.y, z: (P.z + k.z) / 2 }), followYaw: true, ofYaw: () => st.yaw, ky: 0.06, az: c.az, d: c.d, h: c.h, lookUp: c.lookUp, secs: 3, fov: c.fov, k: 0.35 });
      await M.secs(0.1);
    }, async action(M, A) { if (v === 'b') return; await M.secs(0.4); A.g.player.combo = 0; await swing(M, A, 2, 21); },
    async after(M, A) { A.stick(null); } })),
  );
})();
