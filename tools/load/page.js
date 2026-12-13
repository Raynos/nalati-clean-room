// The page side of tools/load/run.mjs (order 3.1, the load test). Loaded into
// a game booted with the ?run=N probe (src/play/game.ts) on the real clock (no
// ?media). It reaches the game only through window.__game, as the bot does, and
// rides by the game's own stick (input.script).
//
// The rider: he rides at the wild herd until it runs, then sits on its flank,
// on the side that turns it back toward the Running Ground, so it runs in a
// great turn and never leaves it. When the run dies down (under a third of the
// herd running for 8 s) he rides at it again; if it will not go in 20 s, the
// game's own stampede is called from where he is (a whip cracked).
//
// The record: every requestAnimationFrame's time while on, and once a second
// the game's draw calls and triangles, the horses running, and how many are
// drawn at each level of the herd's body.
(() => {
  if (window.LOAD) return;
  const g = () => window.__game;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /** the Running Ground's open grass (src/world/layout.ts: no forest within 46 m of (172, -138)) */
  const HOME = { x: 172, z: -138, r: 40 };
  let on = false, t0 = 0, last = 0, endAt = Infinity, secT = 0, quietT = 0, pressT = 0;
  const frames = [];
  const secs = [];
  const log = [];
  let spooks = 0, rescues = 0, remounts = 0, downT = 0, lastAt = null, mode = 'press';
  /** 7.4: the storm held over the rider for the whole run (the game's own forced storm, renewed every 20 s) */
  let storm = false, stormT = 0;

  function brain(dt) {
    const G = g(), p = G.player, s = G.steed, h = G.riding.herd;
    if (storm && (stormT -= dt) <= 0) {
      stormT = 20;
      G.weather.force('storm', { x: p.pos.x, z: p.pos.z, r: 160 }, 40);
    }
    // thrown or fallen off: up again after two seconds where he stands (the game's own placeRider), counted
    if (!p.mounted) {
      downT += dt;
      if (downT > 2) { downT = 0; remounts++; G.riding.host.placeRider(p.pos.x, p.pos.z, s.yaw); }
      return;
    }
    downT = 0;
    const r = { x: p.pos.x, z: p.pos.z };
    const n = h.n - 1;
    const running = h.runners >= n * 0.33;
    quietT = running ? 0 : quietT + dt;
    if (running) { mode = 'flank'; pressT = 0; }
    else if (quietT > 8) mode = 'press';
    let tx, tz;
    if (mode === 'press') {
      tx = h.cx; tz = h.cz;
      pressT += dt;
      if (pressT > 20) {
        G.riding.stampede(r.x, r.z, 0.8);
        spooks++;
        log.push({ t: +((performance.now() - t0) / 1000).toFixed(1), e: 'stampede called' });
        pressT = 0;
      }
    } else {
      // the flank that pushes the herd back toward home: the herd runs away from him
      const fx = h.fleeX, fz = h.fleeZ;
      const hx = HOME.x - h.cx, hz = HOME.z - h.cz;
      // left of the run is (fz, -fx); sit on the side away from home
      const side = (fz * hx - fx * hz) > 0 ? -1 : 1;
      const off = h.spread * 1.1 + 12;
      tx = h.cx + fz * side * off - fx * 6;
      tz = h.cz - fx * side * off - fz * 6;
    }
    // never ride him off the high meadow
    const dh = Math.hypot(tx - HOME.x, tz - HOME.z), lim = HOME.r;
    if (dh > lim) { tx = HOME.x + ((tx - HOME.x) / dh) * lim; tz = HOME.z + ((tz - HOME.z) / dh) * lim; }
    const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz);
    let mx = 0, my = 0;
    if (d > 2) {
      const hx = dx / d, hz = dz / d, cy = G.rig.yaw;
      // the stick that asks for that heading from this camera (player.ts: forward is (-sin, -cos), right (cos, -sin))
      mx = Math.cos(cy) * hx - Math.sin(cy) * hz;
      my = -(Math.sin(cy) * hx + Math.cos(cy) * hz);
    }
    G.input.script = { moveX: mx, moveY: my };
    s.holding = d > 12;
    // the camera behind him and looking at the herd, so the herd is in the picture (the run's shot), turned slowly as a
    // thumb turns it; pitch and boom are the game's own riding camera's (rig yaw = the way the lens faces + PI)
    const back = wrap(Math.atan2(h.cx - r.x, h.cz - r.z) + Math.PI);
    G.rig.yaw = wrap(G.rig.yaw + Math.max(-1.6 * dt, Math.min(1.6 * dt, wrap(back - G.rig.yaw))));
    // a rescue (the unstuck watch) moves him further in a frame than he can ride: counted
    if (lastAt && Math.hypot(r.x - lastAt.x, r.z - lastAt.z) > 8) rescues++;
    lastAt = r;
  }

  function tick(t) {
    requestAnimationFrame(tick);
    if (!on) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60;
    last = t;
    frames.push(t);
    try { brain(dt); } catch (e) { log.push({ t: +((t - t0) / 1000).toFixed(1), e: 'brain: ' + String(e) }); }
    if (t - secT >= 1000) {
      secT = t;
      const G = g(), h = G.riding.herd, E = G.engine;
      const lv = G.rideViews.herd ? G.rideViews.herd.levelCounts() : [];
      const p = G.player.pos;
      secs.push([+((t - t0) / 1000).toFixed(2), E.drawCalls, E.triangles, h.runners, lv[0] || 0, lv[1] || 0, lv[2] || 0,
        +Math.hypot(p.x - h.cx, p.z - h.cz).toFixed(0), +G.steed.speed.toFixed(1), +(G.rig.open || 0).toFixed(2),
        work.n ? +(work.frame / work.n).toFixed(2) : 0, work.n ? +(work.herd / work.n).toFixed(2) : 0]);
      work.frame = 0; work.herd = 0; work.n = 0;
    }
    if (t - t0 > endAt) { on = false; G0().input.script = null; }
  }
  const G0 = g;
  requestAnimationFrame(tick);

  // the work a frame costs the main thread: the game's whole frame, and in it the herd's sim and its bodies and dust
  const work = { frame: 0, herd: 0, n: 0 };
  let wrapped = false;
  function wrap1(obj, name, key) {
    const f = obj[name];
    obj[name] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { if (on) work[key] += performance.now() - t; } };
  }
  function wrapAll() {
    if (wrapped) return;
    wrapped = true;
    const G = g();
    wrap1(G, 'frame', 'frame');
    wrap1(G.riding, 'update', 'herd');
    wrap1(G.rideViews, 'update', 'herd');
    if (G.runDust) wrap1(G, 'runDust', 'herd');
    const f = G.frame;
    G.frame = function (...a) { work.n++; return f.apply(this, a); };
  }

  window.LOAD = {
    /** start the run: { secs } of recording; the rider rides from now */
    begin(o) {
      frames.length = 0; secs.length = 0; log.length = 0; spooks = 0; rescues = 0; remounts = 0; downT = 0; lastAt = null; quietT = 0; pressT = 0; mode = 'press';
      wrapAll();
      t0 = performance.now(); last = 0; secT = 0;
      endAt = (o.secs ?? 600) * 1000;
      storm = !!o.storm;
      stormT = 0;
      on = true;
      return true;
    },
    running() { return on; },
    progress() {
      const h = g().riding.herd, p = g().player;
      return { t: +((performance.now() - t0) / 1000).toFixed(0), frames: frames.length, runners: h.runners, n: h.n - 1, mode, spooks, rescues, remounts,
        rider: [+p.pos.x.toFixed(0), +p.pos.z.toFixed(0)], mounted: p.mounted, herd: [+h.cx.toFixed(0), +h.cz.toFixed(0)], weather: g().weather.kind };
    },
    /** the record: frame times relative to the start, the per-second samples, the log */
    result() {
      return { frames: frames.map((t) => +(t - t0).toFixed(1)), secs: secs.slice(), log: log.slice(), spooks, rescues, remounts };
    },
  };
})();
