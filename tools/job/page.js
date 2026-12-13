// The page side of tools/job/job.mjs (order 2.3): the bot that does the
// corner's job in the running game. Loaded after the door fixture
// `corner-job` has been set (tools/fixtures/page.js) and after
// tools/job/herder.js (as window.createHerder). It reaches the game through
// window.__game and the media kit's frame hooks, and rides by the game's own
// stick (input.script): the mare is steered and paced as a thumb steers her.
//
// Each frame it asks the herder where the rider should be and how fast he
// should go, tilts the stick that way that far, and holds the camera behind
// the mare as a player holds it. Nothing of the job is scripted: the sheep,
// the wolf and the mare do what src/play/corner-job.ts has them do.
(() => {
  const g = () => window.__game;
  const H = window.__media;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /** STATIC | TRUNK | EDGE | DUNGEON (src/play/safe-ground.ts SURFACE_SOLIDS) */
  const SOLIDS = 2 | 64 | 128 | 16;
  /** the two approaches: from the beat's start; and from the fold, over the bridge and back over the ford to come up behind them */
  const VIA = {
    south: [],
    fold: [{ x: 1, z: 212 }, { x: 0, z: 192 }, { x: 0, z: 168 }, { x: -2, z: 154 }, { x: -7, z: 148 }, { x: -13, z: 157 }, { x: -18, z: 166 }, { x: -18, z: 186 }, { x: -19, z: 200 }],
  };
  let herd = null, on = false, f0 = 0, stopAt = -1, done = null, cam = null, last = null, limit = 0, finished = null;
  const marks = { heed: -1, show: -1, ford: -1, firstThrough: -1 };
  /** the most the flock has opened the riding camera's boom, m (src/core/camera.ts, order 2.6) */
  let opened = 0;
  const path = [];

  const sheepNow = () => {
    const J = g().job.job, G0 = J.field.gates[0];
    return J.sheep.map((a) => ({ id: a.id, x: a.x, z: a.z, through: G0.through.has(a.id), out: a.out, panic: a.panic }));
  };

  /** each frame before the game's own: the stick and the camera */
  function pre() {
    const G = g(), J = G.job.job, p = G.player, s = G.steed;
    const r = { x: p.pos.x, z: p.pos.z };
    const cmd = (last = herd.tick({ dt: 1 / 60, rider: r, sheep: sheepNow() }));
    const dx = cmd.x - r.x, dz = cmd.z - r.z, d = Math.hypot(dx, dz);
    // the camera behind her and a little above, as a thumb holds it; turned slowly, so the picture is steady
    const back = wrap(s.yaw + Math.PI + cam.turn);
    G.rig.yaw = wrap(G.rig.yaw + Math.max(-1.6 / 60, Math.min(1.6 / 60, wrap(back - G.rig.yaw))));
    // (cam.own: the pitch and the boom are left to the game's own riding camera)
    if (!cam.own) {
      G.rig.pitch = cam.pitch;
      G.rig.zoom = cam.zoom;
    }
    G.rig.trauma = 0;
    opened = Math.max(opened, G.rig.open || 0);
    let t = 0, mx = 0, my = 0;
    if (d > 0.3 && cmd.speed > 0.02) {
      const top = 8.6 * (s.speedMul || 1);
      let speed = cmd.speed;
      // she is checked to come round when the way is behind her
      const off = Math.abs(wrap(Math.atan2(dx, dz) - s.yaw));
      if (off > 1.2) speed = Math.min(speed, 1.5);
      t = Math.min(1, speed / top);
      const hx = dx / d, hz = dz / d, cy = G.rig.yaw;
      // the stick that asks for that heading from this camera (player.ts: forward is (-sin, -cos), right (cos, -sin))
      mx = (Math.cos(cy) * hx - Math.sin(cy) * hz) * t;
      my = -(Math.sin(cy) * hx + Math.cos(cy) * hz) * t;
    }
    G.input.script = { moveX: mx, moveY: my };
    const k = H.frame - f0;
    if (marks.heed < 0 && J.mareAttends(s)) marks.heed = k;
    if (marks.show < 0 && J.wolfState !== 'lie') marks.show = k;
    const res = J.result();
    if (marks.firstThrough < 0 && res.through > 0) marks.firstThrough = k;
    if (marks.ford < 0) {
      const f = J.flock().flock, P = J.places.ford;
      if (f.length && f.reduce((m, a) => m + a.z, 0) / f.length < (P.north + P.south) / 2) marks.ford = k;
    }
    if (k % 30 === 0) path.push({ k, x: +r.x.toFixed(1), z: +r.z.toFixed(1), mode: cmd.mode, through: res.through });
    if (res.out === 0 || res.state === 'failed' || k >= limit) finished = finished ?? k;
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
    const G = g(), J = G.job.job, res = J.result();
    return {
      frames: H.frame - f0, finished: finished !== null, ...res,
      breaks: J.broke.map((b) => ({ id: b.id, at: +b.at.toFixed(1), back: +b.back.toFixed(1), by: b.by })),
      marks: { ...marks }, opened: +opened.toFixed(1), mounted: G.player.mounted, lent: !G.logic.hasFlag('unlock:horse'), horseName: G.hud && G.hud.state ? G.hud.state.horseName : undefined,
      rider: { x: +G.player.pos.x.toFixed(1), z: +G.player.pos.z.toFixed(1) }, path,
    };
  }

  window.JOBBOT = {
    /** begin on the frozen first frame of the fixture: { approach, seed, keep, secs, cam: { turn, pitch, zoom, own }, hud } */
    begin(o) {
      const G = g(), J = G.job.job, W = G.world;
      const geo = {
        gate: J.places.gate,
        ford: J.places.ford,
        water: (x, z) => W.wade(x, z),
        deck: (x, z) => W.props.deckAt(x, z) !== undefined,
        solid: (x, z, r) => G.physics.overlapsCapsule(x, W.ground(x, z) + 0.2, z, r, 1.6, SOLIDS),
      };
      if (!VIA[o.approach]) throw new Error('no approach "' + o.approach + '"');
      herd = window.createHerder(geo, { keep: o.keep ?? 5.2 + (o.seed % 4) * 0.3, via: VIA[o.approach] });
      cam = { turn: 0, pitch: -0.3, zoom: 1.5, ...(o.cam || {}) };
      limit = Math.round((o.secs ?? J.drive.def.limit) * 60);
      if (o.hud === false) window.MEDIA_ADAPTER.trailer.hud(false);
      f0 = H.frame;
      finished = null;
      on = true;
      return { f0, start: { x: G.player.pos.x, z: G.player.pos.z }, mounted: G.player.mounted, sheep: J.sheep.length, wolf: J.wolfState };
    },
    /** run to the end of the job (every ewe through, the drive failed, or the time up) */
    run() {
      return new Promise((ok) => {
        done = () => ok(report());
        stopAt = -1;
        H.thaw();
      });
    },
    /** run n frames and freeze (a clip is shot between these) */
    step(n) {
      return new Promise((ok) => {
        done = () => ok({ k: H.frame - f0, finished: finished !== null });
        stopAt = H.frame + n;
        H.thaw();
      });
    },
    report,
    /** what can be seen this frame, in numbers */
    where() {
      const G = g(), J = G.job.job, res = J.result(), f = J.flock();
      return { k: H.frame - f0, mode: last ? last.mode : '', through: res.through, state: res.state, wolf: J.wolfState, flock: f.flock.length, strays: f.strays.length, broke: J.broke.length, back: J.broke.filter((b) => b.back >= 0).length, finished: finished !== null };
    },
  };
})();
