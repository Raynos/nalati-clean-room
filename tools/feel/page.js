// The feel machines' page side (order 0.8). Loaded into untouched V1 (the
// control) after it boots under ?media, beside the media adapter. It reaches
// the game only through window.__game, as the bot does, and puts in from
// outside what it needs: the horse unlocked through the game's own
// logic.debugStep(), a clear sky, no enemies, the rider placed and mounted
// at an open flat spot. Every figure is read off the game's own state, frame
// by frame, on the media kit's fixed 60 Hz clock.
//
// Input comes from outside two ways, both the ways a player's input reaches
// V1: the stick through input.script (the bot's way; a tilt is a magnitude,
// 0..1, after V1's own dead zone and curve), and real key events sent by the
// node side over the DevTools protocol (FEEL.keys hands them over).
(() => {
  const DT = 1 / 60;
  const TAU = Math.PI * 2;
  const g = () => window.__game;
  const H = () => window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ------------------------------------------------ the frame driver
  // A task is a generator. Before each game frame (the media clock's pre hook)
  // it is stepped once: it reads the state the last frame left and sets this
  // frame's input. It yields once per frame.
  let task = null;
  let done = null;
  let fail = null;
  function pre() {
    if (!task) return;
    try {
      const r = task.next();
      if (r.done) { const d = done; task = null; d(r.value); }
    } catch (e) { const f = fail; task = null; f(e); }
  }
  function run(gen) {
    return new Promise((ok, bad) => {
      task = gen; done = ok; fail = bad;
      const old = H().pre;
      if (!old || !old.__feel) {
        const hook = (f) => { if (old) old(f); pre(); };
        hook.__feel = true;
        H().pre = hook;
      }
    });
  }

  // ------------------------------------------------ the gaits as V1 has them
  // V1 has no gait selector: the stick's tilt sets a target speed, tilt times
  // the canter (8.6 m/s, steed.ts GAITS) or, with sprint held and the tilt
  // past 0.6, times the gallop (14.8 m/s; player.ts moveMounted). A phone
  // stick pushed to the rim presses sprint (input.ts update). So each gait is
  // the tilt that asks for its speed.
  const GAITS = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };
  const ASK = {
    walk: { mag: GAITS.walk / GAITS.canter, sprint: false },
    trot: { mag: GAITS.trot / GAITS.canter, sprint: false },
    canter: { mag: 1, sprint: false },
    gallop: { mag: 1, sprint: true },
  };

  /** the stick for this frame: forward tilt my, sideways mx, sprint held or not */
  function stick(my, mx = 0, sprint = false) {
    const inp = g().input;
    inp.script = { moveX: mx, moveY: my };
    if (sprint) inp.press('sprint'); else if (inp.held('sprint')) inp.release('sprint');
  }
  function letGo() {
    const inp = g().input;
    inp.script = null;
    if (inp.held('sprint')) inp.release('sprint');
  }
  /** keep the camera straight behind the horse, so a sideways stick is a sideways rein */
  function camBehind() {
    const G = g();
    G.rig.yaw = wrap(G.steed.yaw + Math.PI);
  }

  // ------------------------------------------------ setup
  function settleWorld() {
    const G = g();
    const ad = A();
    ad.quiet();
    ad.hideClutter();
    G.menus.close();
    G.rig.cine = null;
    ad.hour(10.5);
    ad.weather('clear');
    ad.clear();
    G.rig.trauma = 0;
  }

  /** unlock the horse the honest way (the game's own debugStep), keep what it gives */
  function unlockHorse() {
    const L = g().logic;
    for (let i = 0; i < 200 && !L.hasFlag('unlock:horse'); i++) L.debugStep();
    if (!L.hasFlag('unlock:horse')) throw new Error('the horse never unlocked');
    A().name('Aqboz');
  }

  // ------------------------------------------------ the ground
  // Two places on V1's surface, found by a search of the whole zone (a 5 m
  // grid: no water, no solid within 1.6 m of the horse's body):
  //   the lane: 120 m due east from (100, 0) on the valley floor, 8 m wide,
  //     1.1 m of height over its length, the flattest straight that long;
  //   the disc: 30 m round (185, -180) on the Sky Meadow, 0.3 m of height,
  //     the flattest open ground that wide. The turning circles are ridden
  //     here, since a gallop's circle is wider than any open straight.
  // check() proves both are still open and flat before anything is ridden.
  const LANE = { x: 100, z: 0, yaw: Math.PI / 2, len: 120, half: 4 };
  const DISC = { x: 185, z: -180, r: 30 };
  const SOLIDS = 2 | 64 | 128 | 16; // STATIC | TRUNK | EDGE | DUNGEON (src/core/physics.ts GROUP)
  function blocked(x, z) {
    const G = g();
    const y = G.world.ground(x, z);
    if (!Number.isFinite(y)) return 'no ground';
    if (G.player.env.water(x, z) > 0.05) return 'water';
    if (G.physics.overlapsCapsule(x, y + 0.2, z, 1.6, 2.4, SOLIDS)) return 'solid';
    return '';
  }
  function check() {
    const w = g().world;
    let lo = Infinity, hi = -Infinity;
    const fx = Math.sin(LANE.yaw), fz = Math.cos(LANE.yaw);
    for (let t = 0; t <= LANE.len; t += 2) {
      for (const s of [-LANE.half, 0, LANE.half]) {
        const x = LANE.x + fx * t + fz * s, z = LANE.z + fz * t - fx * s;
        const b = blocked(x, z);
        if (b) throw new Error(`the lane is not open: ${b} at ${x.toFixed(0)}, ${z.toFixed(0)}`);
        const y = w.ground(x, z);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
    }
    const lane = hi - lo;
    lo = Infinity; hi = -Infinity;
    for (let r = 0; r <= DISC.r; r += 2) {
      const n = Math.max(1, Math.ceil((TAU * r) / 2));
      for (let i = 0; i < n; i++) {
        const x = DISC.x + Math.cos((i / n) * TAU) * r, z = DISC.z + Math.sin((i / n) * TAU) * r;
        const b = blocked(x, z);
        if (b) throw new Error(`the disc is not open: ${b} at ${x.toFixed(0)}, ${z.toFixed(0)}`);
        const y = w.ground(x, z);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
    }
    return { lane: +lane.toFixed(2), disc: +(hi - lo).toFixed(2) };
  }

  function* frames(n) { for (let i = 0; i < n; i++) yield; }
  const xz = () => { const p = g().player.pos; return { x: p.x, z: p.z }; };
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /** mounted and standing still at (x, z) facing yaw, the camera behind, wind full, nothing held */
  function* mountAt(x, z, yaw) {
    const G = g();
    letGo();
    settleWorld();
    A().ride(x, z, yaw);
    G.steed.stamina = G.steed.maxStamina;
    G.steed.winded = false;
    G.rig.yaw = wrap(yaw + Math.PI);
    G.rig.pitch = -0.1;
    yield* frames(45);
    if (!G.player.mounted) throw new Error('not mounted at ' + x + ', ' + z);
    if (Math.abs(G.steed.speed) > 0) throw new Error('the horse is moving after mounting');
  }

  /** ride the lane at a gait until the speed holds still for 30 frames; the camera held on the lane, or free */
  function* reachGait(gait, { freeCam = false, limit = 1200 } = {}) {
    const G = g();
    const ask = ASK[gait];
    const camYaw = wrap(LANE.yaw + Math.PI);
    let last = NaN, still = 0;
    for (let f = 0; f < limit; f++) {
      if (!freeCam) G.rig.yaw = camYaw;
      stick(ask.mag, 0, ask.sprint);
      yield;
      const v = G.steed.speed;
      still = v === last && v > 0 ? still + 1 : 0;
      last = v;
      if (still >= 30) return v;
    }
    throw new Error(`${gait}: the speed never held still in ${limit} frames`);
  }
  /** keep riding the lane at a gait for n frames, calling each() after every one */
  function* holdGait(gait, n, each, { freeCam = false } = {}) {
    const G = g();
    const ask = ASK[gait];
    const camYaw = wrap(LANE.yaw + Math.PI);
    for (let f = 0; f < n; f++) {
      if (!freeCam) G.rig.yaw = camYaw;
      stick(ask.mag, 0, ask.sprint);
      yield;
      each(f);
    }
  }
  /** the ground made over the last frame, against what the horse's speed asked: a horse checked by something shows here */
  function onLane() {
    const p = g().player.pos;
    const t = (p.x - LANE.x) * Math.sin(LANE.yaw) + (p.z - LANE.z) * Math.cos(LANE.yaw);
    const s = (p.x - LANE.x) * Math.cos(LANE.yaw) - (p.z - LANE.z) * Math.sin(LANE.yaw);
    if (t > LANE.len || Math.abs(s) > LANE.half) throw new Error(`off the lane at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    return t;
  }

  // ------------------------------------------------ the measures
  // Each is a generator for one gait (or none), run from a fresh mount.

  /** speed and stride: steady on the lane, then 2 s of ground and of leg cycles (anim.phase, one a stride) */
  function* gaitMeasure(gait) {
    const G = g();
    yield* mountAt(LANE.x + 2, LANE.z, LANE.yaw);
    yield* reachGait(gait);
    const N = 120;
    const p0 = xz();
    const ph0 = G.steed.anim.phase;
    let prev = xz(), worst = 1;
    yield* holdGait(gait, N, () => {
      onLane();
      const p = xz();
      const want = Math.abs(G.steed.speed) * DT;
      worst = Math.min(worst, far(p, prev) / want);
      prev = p;
    });
    const secs = N * DT;
    const dist = far(xz(), p0);
    const cycles = G.steed.anim.phase - ph0;
    if (worst < 0.98) throw new Error(`${gait}: the horse was checked (made ${(worst * 100).toFixed(0)}% of his speed in a frame)`);
    return {
      gait, speed: dist / secs, gameSpeed: G.steed.speed, stride: dist / cycles, cycleHz: cycles / secs,
      gaitValue: G.steed.gait, animGait: G.steed.anim.gait,
    };
  }

  /** stopping: steady on the lane, then the stick let go; ground and time until he stands */
  function* stopMeasure(gait) {
    const G = g();
    yield* mountAt(LANE.x + 2, LANE.z, LANE.yaw);
    const v0 = yield* reachGait(gait);
    const p0 = xz();
    const camYaw = wrap(LANE.yaw + Math.PI);
    let f = 0;
    for (; f < 600; f++) {
      G.rig.yaw = camYaw;
      letGo();
      yield;
      onLane();
      if (G.steed.speed === 0) break;
    }
    if (G.steed.speed !== 0) throw new Error(gait + ': never stopped');
    const at = xz();
    // standing: no ground made on the next frame
    yield* frames(1);
    const drift = far(xz(), at);
    return { gait, from: v0, dist: far(at, p0), secs: (f + 1) * DT, drift };
  }

  /** the time to each gait's speed from a stand, asked by a keyboard (KeyW and ShiftLeft pressed on one frame by the node side) */
  function* gallopMeasure() {
    const G = g();
    const camYaw = wrap(LANE.yaw + Math.PI);
    const p0 = xz();
    const top = GAITS.gallop * G.steed.speedMul;
    const marks = { walk: GAITS.walk, trot: GAITS.trot, canter: GAITS.canter, gallop: top };
    const out = {};
    for (let f = 1; f <= 900; f++) {
      G.rig.yaw = camYaw;
      yield;
      onLane();
      const v = G.steed.speed;
      for (const [k, m] of Object.entries(marks)) if (!out[k] && v >= m - 1e-9) out[k] = { secs: f * DT, dist: far(xz(), p0) };
      if (out.gallop) break;
    }
    if (!out.gallop) throw new Error('never reached the gallop speed');
    return out;
  }

  /** the turning circle at a gait: on the disc, the stick held square to the side (the camera held behind him, so it is a full rein) */
  function* turnMeasure(gait) {
    const G = g();
    const ask = ASK[gait];
    // he circles to his right (+z when heading east): start that far north of the middle
    const R0 = { walk: 1, trot: 2, canter: 5, gallop: 14 }[gait];
    yield* mountAt(DISC.x - 4, DISC.z - R0, Math.PI / 2);
    let last = NaN, lastRate = NaN, still = 0, maxOut = 0;
    const steer = () => {
      G.rig.yaw = wrap(G.steed.yaw + Math.PI);
      stick(0, ask.mag, ask.sprint);
    };
    const watch = () => {
      const p = xz();
      maxOut = Math.max(maxOut, far(p, DISC));
      if (maxOut > DISC.r - 1) throw new Error(`${gait}: the circle left the disc (${maxOut.toFixed(1)} m out)`);
    };
    for (let f = 0; f < 1800 && still < 60; f++) {
      steer();
      yield;
      watch();
      const v = G.steed.speed, w = G.steed.yawRate;
      still = v === last && Math.abs(w - lastRate) < 1e-9 && v > 0 ? still + 1 : 0;
      last = v; lastRate = w;
    }
    if (still < 60) throw new Error(gait + ': the turn never settled');
    // one whole turn of heading, sampled every frame
    const pts = [];
    let turned = 0, yaw = G.steed.yaw, f = 0;
    while (Math.abs(turned) < TAU) {
      steer();
      yield;
      watch();
      const p = xz();
      pts.push([p.x, p.z]);
      turned += wrap(G.steed.yaw - yaw);
      yaw = G.steed.yaw;
      if (++f > 3600) throw new Error(gait + ': no whole turn in 60 s');
    }
    const fit = circleFit(pts);
    return { gait, speed: G.steed.speed, radius: fit.r, diameter: 2 * fit.r, fitRms: fit.rms, yawRate: G.steed.yawRate, secsPerTurn: pts.length * DT, side: Math.sign(turned) > 0 ? 'left' : 'right', maxOut };
  }
  /** least-squares circle through points (Kasa), and the rms distance of the points from it */
  function circleFit(pts) {
    let sx = 0, sz = 0;
    for (const [x, z] of pts) { sx += x; sz += z; }
    const mx = sx / pts.length, mz = sz / pts.length;
    let Suu = 0, Svv = 0, Suv = 0, Suuu = 0, Svvv = 0, Suvv = 0, Svuu = 0;
    for (const [x, z] of pts) {
      const u = x - mx, v = z - mz;
      Suu += u * u; Svv += v * v; Suv += u * v;
      Suuu += u * u * u; Svvv += v * v * v; Suvv += u * v * v; Svuu += v * u * u;
    }
    const b1 = (Suuu + Suvv) / 2, b2 = (Svvv + Svuu) / 2;
    const det = Suu * Svv - Suv * Suv;
    const uc = (b1 * Svv - b2 * Suv) / det, vc = (Suu * b2 - Suv * b1) / det;
    const r = Math.sqrt(uc * uc + vc * vc + (Suu + Svv) / pts.length);
    let e = 0;
    for (const [x, z] of pts) { const d = Math.hypot(x - mx - uc, z - mz - vc) - r; e += d * d; }
    return { r, rms: Math.sqrt(e / pts.length), cx: mx + uc, cz: mz + vc };
  }

  /** the camera at a gait: steady on the lane with the camera left to itself (no look input), 1 s of it */
  function* cameraMeasure(gait) {
    const G = g();
    yield* mountAt(LANE.x + 2, LANE.z, LANE.yaw);
    if (gait !== 'stand') yield* reachGait(gait, { freeCam: true });
    const N = 60;
    const acc = { boom: 0, dist: 0, back: 0, up: 0, fov: 0 };
    const sample = () => {
      const c = G.rig.cam.position, p = G.player.pos;
      acc.boom += G.rig.dist;
      acc.dist += Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z);
      acc.back += Math.hypot(c.x - p.x, c.z - p.z);
      acc.up += c.y - p.y;
      acc.fov += G.rig.cam.fov;
    };
    if (gait === 'stand') {
      for (let f = 0; f < N; f++) { letGo(); yield; sample(); }
    } else {
      yield* holdGait(gait, N, () => { onLane(); sample(); }, { freeCam: true });
    }
    const o = { gait, speed: Math.abs(G.steed.speed), aspect: G.rig.cam.aspect };
    for (const k of Object.keys(acc)) o[k] = acc[k] / N;
    return o;
  }

  /** from a stand: frames from an input (already given while the clock was held) to the first ground made */
  function* latencyMeasure() {
    const G = g();
    const p0 = xz();
    const cam0 = G.rig.cam.position.clone();
    const ph0 = G.steed.anim.phase;
    const out = {};
    for (let f = 1; f <= 60; f++) {
      G.rig.yaw = wrap(LANE.yaw + Math.PI);
      yield;
      if (!out.speed && G.steed.speed > 0) out.speed = f;
      if (!out.ground && far(xz(), p0) > 0) out.ground = f;
      if (!out.legs && G.steed.anim.phase !== ph0) out.legs = f;
      if (!out.camera && G.rig.cam.position.distanceTo(cam0) > 1e-6) out.camera = f;
      if (out.speed && out.ground && out.legs && out.camera && f >= 6) break;
    }
    return out;
  }

  const FEEL = {
    GAITS, ASK, LANE, DISC,
    info() {
      const G = g();
      return {
        canRide: G.player.canRide, mounted: G.player.mounted, speedMul: G.steed.speedMul, maxStamina: G.steed.maxStamina,
        frozen: G.frozen, front: G.front.open, blocked: G.input.blocked, menus: G.menus.open, name: G.steed.name,
        level: G.logic.level, frame: H().frame, aspect: G.rig.cam.aspect, w: innerWidth, h: innerHeight,
      };
    },
    async setup() {
      // the display-paced fixed clock, not the kit's fast pump: under the fast
      // pump V1's frames stalled for good right after boot (frame 15, a frame
      // queued, not frozen), and each frame is the same game time either way
      H().fast = false;
      unlockHorse();
      settleWorld();
      await run(frames(20));
      // the horse's naming panel, answered as the bot answers it
      if (G().menus.open === 'name') {
        document.querySelector('.mn .pn [data-a="sugg"]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        document.querySelector('.mn .pn [data-a="named"]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      }
      settleWorld();
      await run(frames(20));
      const info = this.info();
      if (info.menus || info.blocked || info.frozen || !info.canRide) throw new Error('the game is not ready to ride: ' + JSON.stringify(info));
      return { ground: check(), info };
    },
    gait: (k) => run(gaitMeasure(k)),
    stop: (k) => run(stopMeasure(k)),
    turn: (k) => run(turnMeasure(k)),
    camera: (k) => run(cameraMeasure(k)),
    /** mounted at the lane's start, standing, and the clock held: the node side then gives the input */
    async ready() {
      await run(mountAt(LANE.x + 2, LANE.z, LANE.yaw));
      H().freeze();
      return H().frame;
    },
    /** the stick tilted while the clock is held (the bot's way in) */
    stickNow(my, sprint = false) { stick(my, 0, sprint); },
    /** let the clock go and run a measure that started with the input already given */
    go(name) {
      const p = run(name === 'gallop' ? gallopMeasure() : latencyMeasure());
      H().thaw();
      return p;
    },
    letGo, run, frames,
  };
  const G = g;
  window.FEEL = FEEL;
})();
