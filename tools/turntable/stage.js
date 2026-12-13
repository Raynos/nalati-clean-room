// The stage for the turntable and the motion boards (order 1.6), page side.
// Loaded into the game after the media kit's adapter and tools/feel/page.js
// (whose FEEL.setup unlocks the horse the honest way, clears the sky and the
// enemies and pins the hour at 10.5, and whose FEEL.run steps a generator once
// before each frame of the fixed 60 Hz clock), then a body file from
// tools/turntable/bodies/. It reaches the game only through window.__game, so
// it runs on untouched V1 (the control) and on our build alike.
//
// A body (window.NALATI_BODIES[name]) is anything the game can draw that the
// stage can move and whose feet it can find. It gives:
//   name, label, gaits { walk, trot, canter, gallop } in m/s,
//   size { height, length, centre } in m (for framing),
//   setup()          put it in the scene; returns facts for the log
//   frame()          called every frame (keep others out of the shot)
//   move(o)          scripted motion { mode: stand | path | turn | slide, x, z,
//                    yaw, speed, omega, dx, dz, secs }, run inside the game's
//                    own frame so its gait and pose are the game's
//   pos()            { x, y, z, yaw, speed, gait, phase } (phase in strides)
//   feet()           [{ foot, p: [x, y, z], down? }] world sole points as drawn
//                    this frame; down is the body's own claim, if it has one
// A later body (a GLB with bones, a body built in code) is a new file there
// that gives the same; for a skinned mesh feet() reads its foot bones' world
// positions. Nothing here knows which body it has.
//
// Shooting: the node side starts a shot (STAGE.start(kind, opts)) and polls
// STAGE.poll(). On a frame to be captured the shot freezes the media clock
// before that frame is drawn (it is drawn, then the pump stops), and sets
// cap; the node side screenshots, then calls STAGE.ack(), which thaws. So
// every capture is one exact frame of the fixed clock.
(() => {
  const DT = 1 / 60;
  const g = () => window.__game;
  const H = () => window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const SOLIDS = 2 | 64 | 128 | 16; // STATIC | TRUNK | EDGE | DUNGEON (src/core/physics.ts GROUP), as tools/feel/page.js

  let body = null;
  const S = {
    cap: null, done: false, err: '', result: null, rule: null, spotInfo: null,
    eye: 1.6, fov: 50,

    async setup(name, rule, variant) {
      body = (window.NALATI_BODIES || {})[name];
      if (!body) throw new Error('no body ' + name + ' (tools/turntable/bodies/' + name + '.js)');
      S.rule = rule || null;
      const feel = await window.FEEL.setup();
      // no enemy comes back once cleared (the media adapter's freshStart does the same): an enemy
      // stalking the unseen rider at the lens is hidden, but its ground warnings would still be drawn
      const enc = g().combat.enc;
      if (!enc.__mediaScan) { enc.__mediaScan = enc.scan.bind(enc); enc.scan = () => {}; }
      A().clear();
      // a body may come in variants (horse-body: bare, sole) and may need to load before it stands
      const facts = await body.setup(variant);
      A().trailer.hud(false);
      facts.hiddenOthers = S.hideOthers();
      return { feel, body: { name: body.name, label: body.label, gaits: body.gaits }, facts, sun: S.sun() };
    },

    /** the sun's direction (towards the sun), from the game's own uniform */
    sun() {
      const m = body.mesh ? body.mesh().material : null;
      const u = m && m.uniforms && m.uniforms.uSunDir ? m.uniforms.uSunDir.value : null;
      return u ? [u.x, u.y, u.z] : null;
    },

    // ------------------------------------------------------ the ground
    blocked(x, z, r = 1.6) {
      const G = g();
      const y = G.world.ground(x, z);
      if (!Number.isFinite(y)) return 'no ground';
      if (G.player.env.water(x, z) > 0.05) return 'water';
      if (G.physics.overlapsCapsule(x, y + 0.2, z, r, 2.4, SOLIDS)) return 'solid';
      return '';
    },
    /** a clear line from the eye at (cx, cy, cz) to (tx, ty, tz): above the ground and through no solid */
    clearLine(cx, cy, cz, tx, ty, tz) {
      const G = g();
      const n = Math.max(2, Math.ceil(Math.hypot(tx - cx, tz - cz) / 0.5));
      for (let i = 1; i < n; i++) {
        const k = i / n;
        const x = cx + (tx - cx) * k, y = cy + (ty - cy) * k, z = cz + (tz - cz) * k;
        if (G.world.ground(x, z) > y - 0.05) return false;
        // a trunk within 2.5 m of the line: its crown may hang across it
        if (G.physics.overlapsCapsule(x, G.world.ground(x, z) + 0.2, z, 2.5, 2.4, SOLIDS)) return false;
      }
      return true;
    },
    /**
     * Where to stand him and where the lens goes: of a few flat open places
     * (the feel machines' disc and lane), the first with one bearing from
     * which the lens sees his hooves and his back clearly at every distance,
     * over the whole walk-past, with the sun behind the lens as far as
     * possible (so the side he shows is the lit one).
     */
    spot({ dists = [2, 20, 80], gait = 'walk', secs = 8, lead = 1.5 } = {}) {
      const G = g(), w = G.world;
      const F = window.FEEL;
      const centres = [[F.DISC.x, F.DISC.z], [F.LANE.x + 60, F.LANE.z], [F.LANE.x + 30, F.LANE.z], [F.LANE.x + 90, F.LANE.z]];
      const sun = S.sun() || [0.4, 0.5, 0.75];
      const sl = Math.hypot(sun[0], sun[2]) || 1;
      const half = body.gaits[gait] * (secs / 2 + lead);
      const tried = [];
      for (const [cx, cz] of centres) {
        if (S.blocked(cx, cz)) { tried.push(`${cx},${cz}: ${S.blocked(cx, cz)}`); continue; }
        const cy = w.ground(cx, cz);
        const cands = [];
        for (let i = 0; i < 72; i++) {
          const b = (i / 72) * Math.PI * 2;
          const bx = Math.sin(b), bz = Math.cos(b);
          // path square to the bearing
          const px = bz, pz = -bx;
          let ok = true;
          for (let t = -half; t <= half && ok; t += 2) if (S.blocked(cx + px * t, cz + pz * t)) ok = false;
          if (!ok) continue;
          for (const d of dists) {
            const ex = cx + bx * d, ez = cz + bz * d;
            // the lens clear of any trunk by 4 m (a crown overhead is not in the colliders)
            if (S.blocked(ex, ez, d > 3 ? 4 : 0.5)) { ok = false; break; }
            const ey = w.ground(ex, ez) + S.eye;
            // the hooves and the back, at the middle and both ends of the walk-past
            for (const t of [0, -half, half]) {
              const hx = cx + px * t, hz = cz + pz * t, hy = w.ground(hx, hz);
              if (d > 3 && (!S.clearLine(ex, ey, ez, hx, hy + 0.1, hz) || !S.clearLine(ex, ey, ez, hx, hy + 1.4, hz))) { ok = false; break; }
            }
            if (!ok) break;
          }
          if (!ok) continue;
          cands.push({ b, score: (bx * sun[0] + bz * sun[2]) / sl });
        }
        if (cands.length) {
          cands.sort((a, b) => b.score - a.score);
          const c = cands[0];
          S.spotInfo = { x: cx, z: cz, y: cy, bearing: c.b, sunScore: +c.score.toFixed(3), clearBearings: cands.length, half };
          return S.spotInfo;
        }
        tried.push(`${cx},${cz}: no clear bearing`);
      }
      throw new Error('no spot: ' + tried.join('; '));
    },

    // ------------------------------------------------------ the frame driver
    hold: null,
    /** the lens this frame: pos, at, fov (through the media adapter's fixed cinematic lens) */
    lens(pos, at, fov = S.fov) {
      S.hold = { pos, at, fov };
      A().camera(S.hold, true);
      S.square();
    },
    /**
     * Keep the picture's proportions true. The game's lens shift (src/core/camera.ts) calls setViewOffset(1, 1, ...),
     * and three.js sets the camera's aspect to 1 with it; under a staged lens the shift is cleared but the aspect is
     * not put back (the gate's `aspect` check is about this), so a wide frame would be drawn stretched sideways.
     * Returns the aspect it found, for the log.
     */
    square() {
      const cam = g().rig.cam, want = innerWidth / innerHeight, was = cam.aspect;
      if (Math.abs(was - want) > 1e-4) { cam.aspect = want; cam.updateProjectionMatrix(); }
      return was;
    },
    /** the rider stands, unseen, where the lens is (what the game draws near the player is drawn near the lens) */
    viewer(x, z) {
      const G = g();
      A().clear();
      G.player.teleport(x, G.world.ground(x, z) + 0.1, z, 0);
      G.player.vel.set(0, 0, 0);
    },
    /**
     * Neutral ground: every other animal and person is taken out of the
     * picture (any mesh drawn by the four-legged shader but the body's own,
     * and every skinned body), and so is every marker of the game's tasks
     * drawn as added light (the beams over pickups and race gates), by
     * pinning its visible flag off from outside. The ground, the sky, the
     * grass, the trees, the fog and the sun stay the game's.
     */
    hidden: 0,
    hideOthers() {
      const keep = new Set(body.keep ? body.keep() : []);
      g().engine.scene.traverse((o) => {
        if (o.__stageHidden || keep.has(o)) return;
        const vs = o.material && o.material.vertexShader;
        // V1's beasts (and its horses), and from order 2.7 the herds of the horse's own body
        const quad = o.isInstancedMesh && ((typeof vs === 'string' && vs.includes('quadAnimate(')) || !!o.userData.horseParts);
        // light added on top (blending 2, additive): the beams over pickups and race gates, lightning
        const marker = o.isMesh && o.material && o.material.blending === 2;
        if (!quad && !o.isSkinnedMesh && !marker) return;
        Object.defineProperty(o, 'visible', { configurable: true, get: () => false, set: () => {} });
        o.__stageHidden = true;
        S.hidden++;
      });
      return S.hidden;
    },
    _tick: 0,
    *frames(n) {
      for (let i = 0; i < n; i++) {
        if (S._tick++ % 30 === 0) S.hideOthers();
        body.frame();
        if (S.hold) { A().camera(S.hold, true); S.square(); }
        yield;
      }
    },
    /** freeze on this frame (it is drawn, then the clock stops) and wait for the node side's ack */
    *capture(info) {
      S.cap = info;
      H().freeze();
      yield;
    },

    start(kind, opts = {}) {
      S.cap = null; S.done = false; S.err = ''; S.result = null;
      const gen = SHOTS[kind];
      if (!gen) throw new Error('no shot ' + kind);
      window.FEEL.run(gen(opts)).then((r) => { S.result = r; S.done = true; }, (e) => { S.err = String((e && e.stack) || e); S.done = true; });
      return 'started';
    },
    poll() { return { cap: S.cap, done: S.done, err: S.err, frame: H().frame, frozen: H().frozen }; },
    ack() { S.cap = null; H().thaw(); return H().frame; },
    take() { const r = S.result; S.result = null; return r; },

    // ------------------------------------------------------ feet
    /** one sample of every foot: sole point, height above the ground under it, the body's own claim */
    sample() {
      const w = g().world;
      const p = body.pos();
      return { body: [p.x, p.z], speed: p.speed, phase: p.phase, gait: p.gait, feet: body.feet().map((f) => ({ foot: f.foot, p: f.p, ground: w.ground(f.p[0], f.p[2]), down: f.down })) };
    },
    _last: null,
    /** dots on the soles, drawn over the frame just drawn: filled when the contact rule calls the foot planted */
    overlay(label) {
      const G = g(), cam = G.rig.cam;
      let cv = document.getElementById('stage-overlay');
      if (!cv) {
        cv = document.createElement('canvas');
        cv.id = 'stage-overlay';
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647';
        document.body.appendChild(cv);
      }
      const W = innerWidth, Hh = innerHeight, dpr = devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = Hh * dpr;
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, Hh);
      const now = S.sample();
      const prev = S._last;
      const V = cam.position.constructor;
      const R = S.rule || { height: 0.03, speedFloor: 0.25, speedShare: 0.8 };
      const bodyV = prev ? Math.hypot(now.body[0] - prev.body[0], now.body[1] - prev.body[1]) / DT : 0;
      const COL = { LF: '#ff3b30', RF: '#ffcc00', LH: '#34c7ff', RH: '#5cff5c' };
      now.feet.forEach((f, i) => {
        const v = new V(f.p[0], f.p[1], f.p[2]).project(cam);
        if (v.z > 1) return;
        const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * Hh;
        const h = f.p[1] - f.ground;
        const sp = prev ? Math.hypot(f.p[0] - prev.feet[i].p[0], f.p[2] - prev.feet[i].p[2]) / DT : 0;
        const planted = h < R.height && sp < Math.max(R.speedFloor, R.speedShare * bodyV);
        c.lineWidth = 2;
        c.strokeStyle = COL[f.foot] || '#fff';
        c.fillStyle = COL[f.foot] || '#fff';
        c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2);
        if (planted) c.fill(); else c.stroke();
        c.font = '10px monospace';
        c.fillText(f.foot, x + 7, y + (i % 2 ? 12 : -4));
      });
      if (label) {
        c.font = '12px monospace';
        c.fillStyle = 'rgba(0,0,0,0.55)';
        c.fillRect(0, 0, W, 18);
        c.fillStyle = '#fff';
        c.fillText(label.replace('{phase}', (now.phase % 1).toFixed(2)), 6, 13);
      }
      return now;
    },
    clearOverlay() { const cv = document.getElementById('stage-overlay'); if (cv) cv.remove(); },
  };

  // ------------------------------------------------------ the shots
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const SHOTS = {
    /**
     * The turn: he stands at the spot and turns once on the spot (a
     * turntable: his heading is turned, he does not walk round), the lens
     * still at distance d on the spot's bearing, at a standing person's eye.
     */
    *turn({ d, secs = 8, fps = 30, lead = 1 }) {
      const sp = S.spotInfo, w = g().world;
      const bx = Math.sin(sp.bearing), bz = Math.cos(sp.bearing);
      const ex = sp.x + bx * d, ez = sp.z + bz * d;
      const ey = w.ground(ex, ez) + S.eye;
      // side-on first, his right side to the lens: heading square to the bearing (his left, +x of the body, points away)
      const yaw0 = wrap(sp.bearing + Math.PI / 2);
      S.viewer(ex, ez);
      body.move({ mode: 'stand', x: sp.x, z: sp.z, yaw: yaw0 });
      S.lens([ex, ey, ez], [sp.x, sp.y + body.size.centre, sp.z]);
      yield* S.frames(Math.round(lead * 60));
      const every = Math.round(60 / fps), n = Math.round(secs * fps);
      body.move({ mode: 'turn', x: sp.x, z: sp.z, yaw: yaw0, omega: (Math.PI * 2) / (n * every * DT) });
      const caps = [];
      for (let i = 0; i < n; i++) {
        yield* S.frames(every - 1);
        body.frame();
        A().camera(S.hold, true); S.square();
        const p = body.pos();
        caps.push({ i, yaw: p.yaw });
        yield* S.capture({ i, n, yawDeg: +((wrap(p.yaw - yaw0) * 180) / Math.PI).toFixed(1) });
      }
      return { kind: 'turn', d, secs, fps, lens: [ex, ey, ez], at: S.hold.at, fov: S.fov, n };
    },
    /**
     * The walk-past: he walks a straight line square to the bearing at a
     * gait, past the spot, the lens at distance d from the line's middle,
     * turning to keep him in the middle of the frame (a person watching him go by).
     */
    *walk({ d, gait = 'walk', secs = 8, fps = 30, lead = 1.5 }) {
      const sp = S.spotInfo, w = g().world;
      const v = body.gaits[gait];
      if (!v) throw new Error('no gait ' + gait);
      const bx = Math.sin(sp.bearing), bz = Math.cos(sp.bearing);
      const px = bz, pz = -bx; // his way: square to the bearing
      const ex = sp.x + bx * d, ez = sp.z + bz * d;
      const ey = w.ground(ex, ez) + S.eye;
      const half = v * secs / 2;
      const sx = sp.x - px * (half + v * lead), sz = sp.z - pz * (half + v * lead);
      S.viewer(ex, ez);
      body.move({ mode: 'path', x: sx, z: sz, yaw: Math.atan2(px, pz), speed: v });
      const aim = () => { const p = body.pos(); const nx = p.x + Math.sin(p.yaw) * p.speed * DT, nz = p.z + Math.cos(p.yaw) * p.speed * DT; return [nx, w.ground(nx, nz) + body.size.centre, nz]; };
      S.lens([ex, ey, ez], aim());
      for (let f = 0; f < Math.round(lead * 60); f++) { S.hold.at = aim(); yield* S.frames(1); }
      const every = Math.round(60 / fps), n = Math.round(secs * fps);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < every - 1; k++) { S.hold.at = aim(); yield* S.frames(1); }
        S.hold.at = aim();
        body.frame();
        A().camera(S.hold, true); S.square();
        yield* S.capture({ i, n });
      }
      return { kind: 'walk', d, gait, speed: v, secs, fps, lens: [ex, ey, ez], fov: S.fov, n, path: [[sx, sz], [sp.x + px * half, sp.z + pz * half]] };
    },

    /** the lane of the feel machines: 120 m due east from (100, 0), flat to 1.1 m */
    *_lane(gait, lead) {
      const F = window.FEEL, L = F.LANE;
      const v = body.gaits[gait];
      if (!v) throw new Error('no gait ' + gait);
      S.viewer(L.x, L.z + 6);
      body.move({ mode: 'path', x: L.x + 2, z: L.z, yaw: L.yaw, speed: v, phase: 0 });
      yield* S.frames(Math.round(lead * 60));
      return v;
    },
    /**
     * The board: side-on, the lens 5 m off his right side at 0.9 m, moving
     * with him; n frames cut evenly through one stride by his own stride
     * phase, each with the feet marked.
     */
    *board({ gait, n = 12, dist = 5, height = 0.9, lead = 2 }) {
      const w = g().world;
      const v = yield* SHOTS._lane(gait, lead);
      const lensAt = () => {
        const p = body.pos();
        const nx = p.x + Math.sin(p.yaw) * p.speed * DT, nz = p.z + Math.cos(p.yaw) * p.speed * DT;
        // his right: +x of the body is his left (the body faces +z), so right is (-cos yaw, sin yaw);
        // on the lane (heading east) that puts the sun behind the lens, so the side seen is the lit one
        const lx = -Math.cos(p.yaw), lz = Math.sin(p.yaw);
        const gy = w.ground(nx, nz);
        return { pos: [nx + lx * dist, gy + height, nz + lz * dist], at: [nx, gy + 0.75, nz] };
      };
      let L = lensAt(); S.lens(L.pos, L.at);
      // to the start of a stride
      const s0 = Math.floor(body.pos().phase);
      for (let guard = 0; Math.floor(body.pos().phase) === s0 && guard < 600; guard++) {
        L = lensAt(); S.hold.pos = L.pos; S.hold.at = L.at;
        S._last = S.sample();
        yield* S.frames(1);
      }
      const start = Math.floor(body.pos().phase);
      const caps = [];
      for (let k = 0; k < n; k++) {
        // step until the next frame would pass k/n of the stride
        for (let f = 0; f < 600; f++) {
          L = lensAt(); S.hold.pos = L.pos; S.hold.at = L.at;
          const ph = body.pos().phase - start;
          if (ph >= k / n) break;
          S._last = S.sample();
          yield* S.frames(1);
        }
        // this frame is drawn and frozen; S._last is the frame before it, for the dots' speeds
        L = lensAt(); S.hold.pos = L.pos; S.hold.at = L.at;
        S._last = S.sample();
        body.frame();
        A().camera(S.hold, true); S.square();
        yield* S.capture({ k, n, gait });
        caps.push(k);
      }
      return { kind: 'board', gait, speed: v, n, dist, height };
    },
    /** the track: steady at a gait on the lane, every foot sampled every frame for some strides */
    *track({ gait, strides = 10, lead = 2 }) {
      yield* SHOTS._lane(gait, lead);
      const frames = [];
      const start = body.pos().phase;
      let f = 0;
      while (body.pos().phase - start < strides && f++ < 60 * 120) {
        yield* S.frames(1);
        const s = S.sample();
        s.t = f * DT;
        frames.push(s);
      }
      return { gait, speed: body.gaits[gait], strides, dt: DT, feet: body.feetNames, frames };
    },
    /**
     * The self-test made on purpose: he stands (every foot planted), then the
     * whole horse is moved 6 cm along his heading over half a second and held.
     * Every foot slides 6 cm; the board must say so.
     */
    *slide({ cm = 6, secs = 0.5 }) {
      const F = window.FEEL, L = F.LANE;
      S.viewer(L.x, L.z + 6);
      const x = L.x + 4, z = L.z;
      body.move({ mode: 'stand', x, z, yaw: L.yaw, phase: 0 });
      yield* S.frames(60);
      const frames = [];
      const rec = (n) => function* () { for (let i = 0; i < n; i++) { yield* S.frames(1); const s = S.sample(); s.t = frames.length * DT; frames.push(s); } };
      yield* rec(15)();
      body.move({ mode: 'slide', x, z, yaw: L.yaw, dx: Math.sin(L.yaw) * cm / 100, dz: Math.cos(L.yaw) * cm / 100, secs });
      yield* rec(Math.round(secs * 60) + 30)();
      return { gait: 'stand', speed: 0, dt: DT, feet: body.feetNames, frames, slidCm: cm };
    },
  };

  window.STAGE = S;
})();
