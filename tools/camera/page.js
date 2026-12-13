// The page side of tools/camera/ride.mjs (order 2.6): rides the test horse by
// the game's own stick and buttons (input.script, input.press) under the
// media kit's fixed clock, and after each frame writes down where the riding
// camera is and what is in its picture. It reaches the game through
// window.__game, as the bot does; the lens assert (tools/gate/lens/assert.js,
// put in beside it) says each frame whether the lens is inside a thing.
(() => {
  const H = window.__media;
  const g = () => window.__game;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let each = null;

  const oldPost = H.post;
  let left = 0, done = null;
  H.post = (f) => {
    if (oldPost) oldPost(f);
    if (left <= 0) return;
    if (each) each(f);
    if (--left <= 0) {
      H.freeze();
      const d = done;
      done = null;
      if (d) d(f);
    }
  };
  /** n frames of the fixed clock, `fn` after each, then the pump is held */
  const frames = (n, fn = null) => new Promise((ok) => {
    each = fn;
    left = n;
    done = ok;
    H.thaw();
  });

  /** the horse's own drawn body, and a bone of it in the world */
  const horseMesh = () => {
    let m = null;
    g().engine.scene.traverse((o) => {
      if (!o.isSkinnedMesh || !o.userData.horse) return;
      let v = true;
      for (let p = o; p; p = p.parent) if (!p.visible) v = false;
      if (v) m = o;
    });
    return m;
  };
  const bone = (mesh, name) => {
    const b = mesh.skeleton.bones.find((x) => x.name === name);
    const e = b.matrixWorld.elements;
    return { x: e[12], y: e[13], z: e[14], s: Math.hypot(e[0], e[1], e[2]) || 1 };
  };
  /** where a point of the world is in the picture: x and y from 0 (left, top) to 1 (right, bottom) */
  const project = (cam, x, y, z) => {
    const v = cam.position.clone().set(x, y, z).project(cam);
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, ahead: v.z < 1 };
  };

  /** one frame: the camera, the horse's middle in the picture, the lens */
  function look() {
    const G = g(), cam = G.engine.camera, s = G.steed, p = G.player, rig = G.rig;
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const mesh = horseMesh();
    const sp = bone(mesh, 'spine3');
    // the middle of his trunk: a quarter of a metre under the joint of his back (as the lens assert takes his trunk)
    const mid = { x: sp.x, y: sp.y - 0.25 * sp.s, z: sp.z };
    const m = project(cam, mid.x, mid.y, mid.z);
    const back = project(cam, sp.x, sp.y, sp.z);
    const head = (() => { const e = p.human.bones[5].matrixWorld.elements; return { x: e[12], y: e[13] + 0.1, z: e[14] }; })();
    const hd = project(cam, head.x, head.y, head.z);
    const dx = cam.position.x - s.x, dz = cam.position.z - s.z;
    // his heading is (sin yaw, cos yaw); his right hand is (-cos yaw, sin yaw); turning left is yawRate > 0
    const right = dx * -Math.cos(s.yaw) + dz * Math.sin(s.yaw);
    const behind = -(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw));
    const turn = s.yawRate;
    const tan = Math.tan((cam.fov * Math.PI) / 360);
    const hits = window.__lens.probe().hits;
    // the camera from his head, in the frame of the aim: behind along it, to its right, above
    const ax = -Math.sin(rig.yaw), az = -Math.cos(rig.yaw);
    const ex = cam.position.x - head.x, ez = cam.position.z - head.z;
    return {
      speed: Math.abs(s.speed), turn, midY: m.y, midX: m.x, midAhead: m.ahead, backY: back.y, headX: hd.x, headY: hd.y, headAhead: hd.ahead,
      // the level line of the lens: above it the picture looks over the horizon of flat ground
      level: 0.5 + (0.5 * Math.tan(rig.pitch)) / tan,
      right, behind, up: cam.position.y - s.y, out: turn === 0 ? 0 : Math.sign(turn) * right, into: Math.sign(turn) * wrap(rig.view - (s.yaw + Math.PI)),
      fov: cam.fov, pitch: rig.pitch, fp: rig.fp, shoulder: rig.shoulder, draw: p.draw, hand: p.hand,
      frameOff: wrap(rig.view - rig.yaw),
      sBack: -(ex * ax + ez * az), sRight: ex * Math.cos(rig.yaw) + ez * -Math.sin(rig.yaw), sUp: cam.position.y - head.y,
      midH: mid.y - s.y, headH: head.y - s.y, hits: hits.map((h) => h.label),
    };
  }

  /** many frames in one line of numbers: the least and the most of each */
  function fold(rows) {
    const out = { n: rows.length, inside: [] };
    for (const k of Object.keys(rows[0])) {
      if (typeof rows[0][k] !== 'number') continue;
      let lo = Infinity, hi = -Infinity, sum = 0;
      for (const r of rows) { lo = Math.min(lo, r[k]); hi = Math.max(hi, r[k]); sum += r[k]; }
      out[k] = [lo, hi, sum / rows.length];
    }
    for (const r of rows) for (const h of r.hits) if (!out.inside.includes(h)) out.inside.push(h);
    out.bad = rows.filter((r) => r.hits.length).length;
    return out;
  }

  /** in the saddle at (x, z), body yaw `yaw`, at rest, the camera behind him and the reins taken up afresh */
  function put(x, z, yaw) {
    const G = g(), p = G.player, s = G.steed, y = G.world.ground(x, z);
    G.input.script = null;
    for (const b of ['sprint', 'fire', 'attack', 'aim', 'burst', 'ease']) G.input.release(b);
    if (p.hand === 'ranged') { p.hand = 'melee'; p.human.hold('melee'); }
    if (p.mounted) p.dismount();
    p.teleport(x, y + 0.1, z, yaw);
    p.yaw = yaw;
    G.rig.yaw = yaw + Math.PI;
    G.rig.pitch = -0.03;
    G.rig.zoom = 1;
    Object.assign(s, { x, y, z, yaw, speed: 0, yawRate: 0, visible: true, stamina: s.maxStamina });
    p.mount();
    G.combat.enc.clear();
  }
  /** the stick, read against the frame the game reads it in: `lean` radians to the left of straight on, `tilt` far */
  const stick = (tilt, lean = 0, hold = []) => { g().input.script = { moveX: -Math.sin(lean) * tilt, moveY: Math.cos(lean) * tilt, hold }; };
  const tap = async (b) => { g().input.press(b); await frames(3); g().input.release(b); await frames(1); };

  window.RIDECAM = {
    /** a horse that gallops and a rider with a bow: the story up to where he holds both */
    setup() {
      H.freeze();
      const G = g(), L = G.logic;
      for (let i = 0; i < 300 && !(L.questState('mq_horse') === 'done' && L.hasFlag('unlock:horse') && L.hasFlag('unlock:bow')); i++) L.debugStep();
      G.steed.name = 'Aqboz';
      L.setBlob('horse.name', 'Aqboz');
      const d = G.director;
      d.queue.length = 0;
      if (d.session || d.dialogue) d.close();
      d.queue.length = 0;
      G.menus.close();
      // nothing of the valley's fights belongs in these rides (a blow would loose a drawn bow or turn the horse):
      // every enemy is taken out of the world and none is brought back
      G.combat.enc.clear();
      G.combat.enc.scan = () => {};
      // and the story's banners, raised by stepping it this far, are taken down
      const h = G.hud;
      if (h.banners) h.banners.length = 0;
      if ('bannerT' in h) h.bannerT = 0;
      if (h.el && h.el.banner) h.el.banner.className = 'h-banner';
      if (h.el && h.el.feed) h.el.feed.innerHTML = '';
      window.__lens.install();
      const cam = G.engine.camera;
      return { horse: L.hasFlag('unlock:horse'), bow: L.hasFlag('unlock:bow'), view: [window.innerWidth, window.innerHeight], aspect: cam.aspect };
    },

    /** straight down the lane at one gait: `settle` s to come to it, then `secs` s watched */
    async gait(name, settle, secs) {
      put(100, 0, Math.PI / 2);
      await frames(30);
      const G = g(), s = G.steed;
      const tilt = { stand: 0, walk: 0.22, trot: 0.51, canter: 1, gallop: 1, burst: 1 }[name];
      if (name === 'gallop' || name === 'burst') {
        stick(1, 0, ['sprint']);
        await frames(20);
        G.input.release('sprint');
        // the thumb relaxed: he keeps the gallop
        stick(0.6);
      } else stick(tilt);
      await frames(Math.round(settle * 60));
      if (name === 'burst') await tap('burst');
      const rows = [];
      await frames(Math.round(secs * 60), () => rows.push(look()));
      const r = fold(rows);
      r.gallops = s.gallops;
      r.holding = s.holding;
      r.x = s.x;
      stick(0);
      G.input.script = null;
      return r;
    },

    /** a steady turn on the meadow at one gait, to one hand: `settle` s into it, then `secs` s watched */
    async turn(name, hand, lean, settle, secs) {
      // round the meadow's middle (44, 0): he starts on its east or west side heading north, the middle on his inside hand
      const R = name === 'gallop' ? 27 : name === 'canter' ? 16 : 6;
      const left = hand === 'left';
      put(44 + (left ? R : -R), 6, Math.PI);
      await frames(20);
      const G = g(), s = G.steed;
      if (name === 'gallop') {
        stick(1, 0, ['sprint']);
        await frames(20);
        G.input.release('sprint');
        stick(0.6);
        await frames(150);
      } else {
        stick(name === 'walk' ? 0.22 : 1);
        await frames(90);
      }
      const tilt = name === 'gallop' ? 0.6 : name === 'walk' ? 0.22 : 1;
      stick(tilt, left ? lean : -lean);
      // at a walk the frame hardly follows him (V1's drift waits on his speed), so a thumb held still turns him once
      // and he goes straight: the thumb is brought round steadily instead, `lean` radians a second
      let a = 0;
      const round = name === 'walk' ? () => { a += lean / 60; stick(tilt, left ? a : -a); } : null;
      await frames(Math.round(settle * 60), round);
      const rows = [];
      await frames(Math.round(secs * 60), () => { if (round) round(); rows.push(look()); });
      const r = fold(rows);
      r.at = [s.x, s.z];
      G.input.script = null;
      return r;
    },

    /**
     * the bow in hand in the saddle and drawn: standing, or at a canter with the aim `aim` radians to the left of
     * his heading, and `pitch` up (down at the ground when it is under 0)
     */
    async bow(canter, aim, pitch = -0.02) {
      put(canter ? 20 : 44, 0, Math.PI / 2);
      await frames(30);
      const G = g(), p = G.player, s = G.steed;
      if (canter) { stick(1); await frames(150); }
      const before = look();
      await tap('swap');
      // the aim is the rig's yaw: turned by hand as the look thumb turns it
      G.rig.yaw = wrap(s.yaw + Math.PI + aim);
      if (canter) G.input.script = { moveX: 0, moveY: 1, hold: ['fire'] };
      else G.input.script = { hold: ['fire'] };
      const rows = [];
      await frames(75, () => { G.rig.yaw = wrap(s.yaw + Math.PI + aim); G.rig.pitch = pitch; rows.push(look()); });
      const drawn = rows.slice(-15);
      const r = fold(drawn);
      r.whole = fold(rows);
      r.hand = p.hand;
      r.before = { fp: before.fp, shoulder: before.shoulder };
      // loose: where the arrow goes against where the mark in the middle of the picture points
      const cam = G.engine.camera;
      const dir = G.rig.aimDir(cam.position.clone());
      const from = cam.position.clone();
      G.input.script = canter ? { moveX: 0, moveY: 1 } : null;
      G.input.release('fire');
      let shot = null;
      await frames(6, () => {
        if (shot) return;
        const a = G.combat.enc.projectiles.find((q) => q.kind === 'player_arrow');
        if (a) shot = { x: a.px ?? a.x, y: a.py ?? a.y, z: a.pz ?? a.z, vx: a.vx, vy: a.vy, vz: a.vz };
      });
      if (shot) {
        const head = p.human.bones[5].matrixWorld.elements;
        const sp = Math.hypot(shot.vx, shot.vy, shot.vz);
        // what the mark is on: the ground or a thing within forty metres down the lens's line, or else the point
        // forty metres along it; and how far to the side the arrow's first line passes from it
        const hit = G.physics.raycast(from.x, from.y, from.z, dir.x, dir.y, dir.z, 40, 1 | 2 | 16 | 64);
        const far = hit ? hit.dist : 40;
        const mx = from.x + dir.x * far, mz = from.z + dir.z * far;
        const t = ((mx - shot.x) * shot.vx + (mz - shot.z) * shot.vz) / (shot.vx * shot.vx + shot.vz * shot.vz);
        r.shot = { far, fromHead: Math.hypot(shot.x - head[12], shot.y - head[13], shot.z - head[14]), fromLens: Math.hypot(shot.x - from.x, shot.y - from.y, shot.z - from.z), speed: sp, miss: Math.hypot(shot.x + shot.vx * t - mx, shot.z + shot.vz * t - mz) };
      }
      await frames(20);
      await tap('swap');
      const rows2 = [];
      await frames(40, () => rows2.push(look()));
      r.after = { fp: rows2[rows2.length - 1].fp, shoulder: rows2[rows2.length - 1].shoulder, bad: rows2.filter((q) => q.hits.length).length };
      G.input.script = null;
      return r;
    },

    /** a wall close behind the standing horse: the boom has no room, and the lens must not go into him or the man on him */
    async squeeze() {
      put(44, 0, Math.PI / 2);
      const G = g(), s = G.steed;
      // the wall across his line, its face 1.6 m behind his middle (his croup is about a metre behind it)
      const wall = G.physics.addStaticBox(s.x - 1.9, s.y + 2.5, s.z, 0.3, 3, 4);
      const rows = [];
      await frames(60, () => rows.push(look()));
      // the bow drawn with the wall behind
      await tap('swap');
      G.input.script = { hold: ['fire'] };
      await frames(60, () => rows.push(look()));
      G.input.script = null;
      G.input.release('fire');
      await frames(10);
      await tap('swap');
      await frames(40, () => rows.push(look()));
      wall.remove();
      const r = fold(rows);
      r.wallBehind = 1.6;
      return r;
    },

    /** after a turn and a halt with the thumb lifted, the frame the stick is read in is the picture */
    async frame() {
      put(60, 6, Math.PI);
      await frames(20);
      stick(1);
      await frames(90);
      stick(1, 0.5);
      const rows = [];
      await frames(180, () => rows.push(look()));
      const turning = fold(rows.slice(-30));
      g().input.script = null;
      const rest = [];
      await frames(150, () => rest.push(look()));
      return { turning: turning.frameOff, halted: fold(rest.slice(-10)).frameOff, speed: fold(rest.slice(-10)).speed };
    },

    /**
     * The ride of the clip (tools/camera/clip.mjs), the stick set a frame at a time: a walk, a canter, the gallop
     * asked for and the thumb relaxed, a turn, and a burst out of it. `plan` is frames of each and the turn's lean.
     */
    clip: {
      plan: null,
      k: 0,
      apply() {
        const P = this.plan, f = this.k, G = g();
        const c = P.walk, ga = c + P.canter, t = ga + P.gallop, b = t + P.turn;
        if (f < c) stick(0.22);
        else if (f < ga) stick(1);
        else if (f < t) stick(f < ga + 20 ? 1 : 0.6);
        else if (f < b) stick(0.6, P.lean);
        else stick(0.6, P.lean * P.after);
        // the gallop is asked for once, and the burst once: a press of three frames each
        for (const at of [ga, b]) {
          if (f === at) G.input.press('burst');
          if (f === at + 3) G.input.release('burst');
        }
      },
      async start(plan) {
        this.plan = plan;
        put(plan.x, plan.z, plan.yaw);
        await frames(20);
        stick(0.22);
        // he is walking, and the camera has taken up the ride, before the first picture
        await frames(plan.lead);
        this.k = 0;
        this.apply();
        return this.now();
      },
      async step(n) {
        await frames(n, () => { this.k++; this.apply(); });
        return this.now();
      },
      now() {
        const G = g(), s = G.steed, r = look();
        return {
          k: this.k, x: s.x, z: s.z, speed: r.speed, turn: r.turn, holding: s.holding, burst: s.burstT > 0, wind: s.stamina, midY: r.midY, out: r.out, into: r.into,
          behind: r.behind, up: r.up, fov: r.fov, inside: r.hits, layout: document.documentElement.dataset.layout || new URLSearchParams(location.search).get('layout'),
        };
      },
    },

    look,
  };
})();
