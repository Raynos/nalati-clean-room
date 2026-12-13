// The page side of tools/horse/motion/clip.mjs (order 2.8, the bake-off's
// walks). Loaded after tools/camera/page.js (RIDECAM: the story stepped to
// where he has his own horse, the enemies taken out, the rider put in the
// saddle) and the media kit's adapter. The rider walks him straight down the
// lane by the game's own stick, on the fixed 60 Hz clock, and after each frame
// this writes down his stride: its phase and which feet are down.
//
// Two views, the same for every candidate:
//   side   a lens off his right side (the side Muybridge's plates show),
//          level with his middle, moving with him, as the plates' camera
//          bank does: landscape;
//   three  the game's own riding camera, as the game sets it each frame,
//          carried round him to stand ahead of him at three quarters on
//          his right: portrait.
(() => {
  const H = window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const g = () => window.__game;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let each = null, left = 0, done = null;
  const oldPost = H.post;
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
  const frames = (n, fn = null) => new Promise((ok) => { each = fn; left = n; done = ok; H.thaw(); });

  const W = {
    view: 'side',
    opts: null,
    /** the lens for this frame, from where he is now */
    aim() {
      const G = g(), s = G.steed, o = W.opts;
      if (W.view === 'side') {
        // his right hand is (-cos yaw, sin yaw); the lens stands off it, level, and looks square across at his middle
        // (turned `bearing` rad from square toward his nose: a three-quarter view of the same lens)
        const b = o.bearing || 0, c = Math.cos(b), si = Math.sin(b);
        const rx = -Math.cos(s.yaw) * c + Math.sin(s.yaw) * si, rz = Math.sin(s.yaw) * c + Math.cos(s.yaw) * si;
        const y = G.world.ground(s.x, s.z);
        A().camera({ pos: [s.x + rx * o.dist, y + o.eye, s.z + rz * o.dist], at: [s.x, y + (o.at ?? 0.9), s.z], fov: o.fov }, true);
        const cam = G.rig.cam, want = innerWidth / innerHeight;
        if (Math.abs(cam.aspect - want) > 1e-4) { cam.aspect = want; cam.updateProjectionMatrix(); }
      }
    },
    /** nothing over the picture: every page element but the game's canvas is hidden */
    bare() {
      for (const el of document.body.children) if (el.id !== 'game' && el.tagName !== 'SCRIPT') el.style.opacity = '0';
    },
    now() {
      const s = g().steed, st = s.stride;
      return { phase: st.phase, gait: st.gait, down: st.feet.map((F) => (F.down ? 1 : 0)), x: s.x, z: s.z, speed: Math.abs(s.speed), yaw: s.yaw };
    },
    /** in the saddle at (x, z), body yaw `yaw`, at rest, the camera behind him (as tools/camera/page.js puts him) */
    put(x, z, yaw) {
      const G = g(), p = G.player, s = G.steed, y = G.world.ground(x, z);
      G.input.script = null;
      for (const b of ['sprint', 'fire', 'attack', 'aim', 'burst', 'ease']) G.input.release(b);
      if (p.mounted) p.dismount();
      p.teleport(x, y + 0.1, z, yaw);
      p.yaw = yaw;
      G.rig.yaw = yaw + Math.PI;
      G.rig.pitch = -0.03;
      G.rig.zoom = 1;
      Object.assign(s, { x, y, z, yaw, speed: 0, yawRate: 0, visible: true, stamina: s.maxStamina });
      p.mount();
      G.combat.enc.clear();
    },
    /** in the saddle on the lane, walking, the lens set; `lead` frames before the first picture */
    async start(view, opts) {
      W.view = view;
      W.opts = opts;
      const G = g();
      if (view === 'three' && !G.rig.__walkTurn) {
        // the riding camera as the game sets it each frame (behind him at a walk, its bob, its lean), then carried round
        // him about the upright through his middle by `aim` radians, to his right and ahead: the same lens, at three quarters
        const rig = G.rig, own = rig.update.bind(rig);
        rig.__walkTurn = true;
        rig.update = (...a) => {
          own(...a);
          const s = G.steed, cam = rig.cam, t = W.opts.aim;
          const dx = cam.position.x - s.x, dz = cam.position.z - s.z, c = Math.cos(t), si = Math.sin(t);
          cam.position.x = s.x + dx * c + dz * si;
          cam.position.z = s.z - dx * si + dz * c;
          cam.quaternion.premultiply(new cam.quaternion.constructor().setFromAxisAngle(new cam.up.constructor(0, 1, 0), t));
          cam.updateMatrixWorld();
        };
      }
      A().hour(opts.hour);
      A().weather('clear');
      window.RIDECAM.setup();
      W.bare();
      // the lane of the ride clip (tools/camera/page.js put): east along it from (x, z)
      W.put(opts.x, opts.z, opts.yaw);
      await frames(20);
      W.t = 0;
      await frames(opts.lead, () => { W.drive(); W.aim(); });
      return W.now();
    },
    /** frames since he set off */
    t: 0,
    /**
     * the rider's thumb this frame: the tilt (and, for a gallop, the stick's edge pressed for its first frames, which
     * asks for it once), or the `plan`'s stage: [{ until: frame, moveX, moveY }], the last stage held
     */
    drive() {
      const o = W.opts, t = W.t++;
      let mx = 0, my = o.tilt;
      if (o.plan) {
        const st = o.plan.find((p) => t < p.until) ?? o.plan[o.plan.length - 1];
        mx = st.moveX; my = st.moveY;
      }
      g().input.script = { moveX: mx, moveY: my, hold: o.rim && t < 10 ? ['sprint'] : [] };
    },
    async step(n) {
      W.bare();
      await frames(n, () => { W.drive(); W.aim(); });
      return W.now();
    },
  };
  window.WALKCLIP = W;
})();
