// The page side of tools/move/move.mjs (order 7.5): the bot that brings the move down in the running game. Loaded
// after the door fixture `move-down` (or `move-down-ford`) has been set (tools/fixtures/page.js) and after
// tools/move/drover.js (as window.createDrover). It reaches the game through window.__game and the media kit's
// frame hooks, and rides by the game's own stick (input.script): the horse is steered and paced as a thumb
// steers him. Nothing of the move is scripted: the herd, the string and the camp's riders do what
// src/game/move.ts has them do.
(() => {
  const g = () => window.__game;
  const H = window.__media;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let drover = null, on = false, f0 = 0, stopAt = -1, done = null, limit = 0, finished = null, last = null;
  const path = [];

  function view(M) {
    const J = M.job;
    const taken = new Set(J.riders.map((q) => q.load));
    return {
      dt: 1 / 60, phase: J.phase,
      loads: J.loads.map((l, i) => ({ id: l.id, x: l.x, z: l.z, roped: l.roped, taken: taken.has(i) })),
      herd: J.moving.map((h) => { const f = J.along(h.animal); return { id: h.id, x: h.animal.x, z: h.animal.z, s: f.s, off: f.off, panic: h.animal.panic }; }),
      brink: J.route.brink, river: J.route.river,
    };
  }

  /** each frame before the game's own: the stick and the camera */
  function pre() {
    const G = g(), M = G.move, p = G.player, s = G.steed;
    if (!p.mounted && p.canRide && Math.hypot(s.x - p.pos.x, s.z - p.pos.z) < 3) p.mount();
    const r = { x: p.pos.x, z: p.pos.z };
    const v = view(M);
    v.rider = r;
    const cmd = (last = drover.tick(v));
    const dx = cmd.x - r.x, dz = cmd.z - r.z, d = Math.hypot(dx, dz);
    const yaw = p.mounted ? s.yaw : p.yaw;
    const back = wrap(yaw + Math.PI);
    G.rig.yaw = wrap(G.rig.yaw + Math.max(-1.6 / 60, Math.min(1.6 / 60, wrap(back - G.rig.yaw))));
    G.rig.pitch = -0.32;
    G.rig.trauma = 0;
    let mx = 0, my = 0;
    if (d > 0.3 && cmd.speed > 0.02) {
      const top = 8.6 * (s.speedMul || 1);
      let speed = cmd.speed;
      const off = Math.abs(wrap(Math.atan2(dx, dz) - yaw));
      if (off > 1.2) speed = Math.min(speed, 1.5);
      const t = Math.min(1, speed / top);
      const hx = dx / d, hz = dz / d, cy = G.rig.yaw;
      mx = (Math.cos(cy) * hx - Math.sin(cy) * hz) * t;
      my = -(Math.sin(cy) * hx + Math.cos(cy) * hz) * t;
    }
    G.input.script = { moveX: mx, moveY: my };
    const k = H.frame - f0;
    if (k % 60 === 0) path.push({ k, x: +r.x.toFixed(1), z: +r.z.toFixed(1), mode: cmd.mode, lead: +M.job.lead.toFixed(0), herd: v.herd.length });
    if (M.job.phase === 'done' || k >= limit) finished = finished ?? k;
  }

  const oldPre = H.pre;
  H.pre = (f) => {
    if (oldPre) oldPre(f);
    if (on) pre();
  };
  const oldPost = H.post;
  H.post = (f) => {
    if (oldPost) oldPost(f);
    if (on && ((stopAt >= 0 && f >= stopAt) || (finished !== null && stopAt < 0))) {
      stopAt = -1;
      H.freeze();
      const d = done;
      done = null;
      if (d) d(f);
    }
  };

  function report() {
    const G = g(), J = G.move.job, res = J.result();
    G.logic.save();
    return {
      frames: H.frame - f0, finished: finished !== null, ...res, mares: J.save().mares,
      events: J.events.filter((e) => e.type !== 'thunder' && e.type !== 'arrived').slice(0, 40),
      strokes: J.events.filter((e) => e.type === 'thunder').length,
      mounted: G.player.mounted, rider: { x: +G.player.pos.x.toFixed(1), z: +G.player.pos.z.toFixed(1) }, path,
      storm: { kind: G.weather.kind, cell: G.weather.source },
    };
  }

  window.MOVEBOT = {
    /** begin on the frozen first frame of the fixture: { secs, skip } */
    begin(o) {
      const G = g(), M = G.move;
      if (!M) throw new Error('no move has been begun');
      drover = window.createDrover(M.job.route, { skip: o.skip });
      limit = Math.round((o.secs ?? 1500) * 60);
      f0 = H.frame;
      finished = null;
      // (a ride's own path: the summer rides one each day in the same page)
      path.length = 0;
      on = true;
      return { f0, via: M.job.route.via, phase: M.job.phase, herd: M.job.herd.length, loads: M.job.loads.length, storm: G.weather.source };
    },
    run() {
      return new Promise((ok) => {
        done = () => ok(report());
        stopAt = -1;
        H.thaw();
      });
    },
    step(n) {
      return new Promise((ok) => {
        done = () => ok({ k: H.frame - f0, finished: finished !== null, mode: last && last.mode, lead: g().move.job.lead });
        stopAt = H.frame + n;
        H.thaw();
      });
    },
    report,
    /** let the game go on after a ride: the stick back to the player, and no freeze at each frame (tools/summer) */
    end() {
      on = false;
      finished = null;
      stopAt = -1;
      done = null;
      g().input.script = null;
    },
  };
})();
