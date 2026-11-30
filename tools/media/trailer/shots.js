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
      await A.tap('swap', M);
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
