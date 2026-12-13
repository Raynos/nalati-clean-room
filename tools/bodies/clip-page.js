// The page side of tools/bodies/clip.mjs (order 2.9): stage the wolf and the
// mare in tall grass and ride the mare toward him by the game's own input.
// It reaches the game through window.__game, the media adapter and the feel
// page (FEEL.setup: the horse unlocked, a clear sky at 10:30, no enemies).
(() => {
  const g = () => window.__game;
  const H = window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let stopAt = -1, done = null, f0 = 0, plan = null, hold = null, corner = null;

  const oldPost = H.post;
  H.post = (f) => {
    if (oldPost) oldPost(f);
    if (stopAt >= 0 && f >= stopAt) {
      stopAt = -1;
      H.freeze();
      const d = done;
      done = null;
      if (d) d(f);
    }
  };
  const oldPre = H.pre;
  H.pre = (f) => {
    if (oldPre) oldPre(f);
    if (plan || hold) drive();
  };

  /** each frame: the stick, and the camera as a thumb would hold it (behind the mare, turned a little to the wolf's side) */
  function drive() {
    const G = g(), p = plan || hold;
    // she is walked on until he shows; then the rider sits still and looks
    const riding = !!plan && corner.wolfState === 'lie';
    // the camera stands behind her and to her off side, so her head and the grass ahead are both in the picture;
    // the stick is tilted along her line, which from there is a little across the screen
    G.rig.yaw = wrap(p.yaw + Math.PI + p.camTurn);
    G.rig.pitch = p.camPitch;
    G.rig.zoom = p.zoom;
    G.rig.trauma = 0;
    const t = riding ? p.tilt : 0;
    G.input.script = { moveX: t * Math.sin(p.camTurn) * p.stickSign, moveY: t * Math.cos(p.camTurn) };
    // the meadow's own wolves (V1's) are kept out of it
    A().clear();
  }

  /** open ground with tall grass for him to lie in and a straight run-up for her: searched, not assumed */
  function find() {
    const G = g(), w = G.world, env = G.player.env;
    const SOLIDS = 2 | 64 | 128 | 16;
    let best = null;
    for (let x = -66; x <= -30; x += 3) {
      for (let z = 30; z <= 150; z += 3) {
        const tall = env.tall(x, z);
        if (tall < 0.75) continue;
        for (let i = 0; i < 8; i++) {
          const yaw = (i / 8) * Math.PI * 2;
          const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
          // he lies twelve metres ahead of where she starts and five to her left
          const sx = x - fx * 12.5 - lx * 5.2, sz = z - fz * 12.5 - lz * 5.2;
          let ok = true, lo = Infinity, hi = -Infinity, grass = 0;
          for (let t = -8; t <= 22 && ok; t += 2) {
            const px = sx + fx * t, pz = sz + fz * t, y = w.ground(px, pz);
            if (!Number.isFinite(y) || env.water(px, pz) > 0.02 || G.physics.overlapsCapsule(px, y + 0.2, pz, 2.2, 2.4, SOLIDS)) ok = false;
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
            grass += env.tall(px, pz);
          }
          if (!ok) continue;
          const yw = w.ground(x, z);
          const score = (hi - lo) + Math.abs(yw - w.ground(sx, sz)) - tall * 0.5 + grass * 0.01;
          if (!best || score < best.score) best = { score, wolf: { x, z, yaw: yaw - Math.PI * 0.6 }, start: { x: sx, z: sz, yaw }, rise: +(hi - lo).toFixed(2), tall: +tall.toFixed(2) };
        }
      }
    }
    if (!best) throw new Error('no open tall grass for the wolf and the mare');
    return best;
  }

  const step = (n) => new Promise((ok) => {
    done = ok;
    stopAt = H.frame + n;
    H.thaw();
  });

  window.CORNERCLIP = {
    /** stage it: returns where, and the frame the clip starts on (the clock is frozen there) */
    async begin(o) {
      const G = g();
      const spot = o.spot || find();
      const p = { tilt: 1.9 / 8.6, camTurn: o.camTurn, camPitch: o.camPitch, zoom: o.zoom, yaw: spot.start.yaw, stickSign: o.stickSign };
      if (o.hud === false) A().trailer.hud(false);
      A().ride(spot.start.x, spot.start.z, spot.start.yaw);
      corner = await G.cast.stageCorner(G, { only: 'wolf', wolf: spot.wolf, heedAt: o.heedAt, showAt: o.showAt });
      G.steed.stamina = G.steed.maxStamina;
      // let her settle under her rider, the camera behind, before the first frame
      hold = p;
      await step(60);
      A().hideClutter();
      hold = null;
      plan = p;
      f0 = H.frame;
      return { spot, f0, mounted: G.player.mounted, body: !!G.steed.body, triangles: { wolf: corner.wolf.body.triangles, rider: corner.rider.body.triangles } };
    },
    step,
    /** what can be seen this frame, in numbers */
    where() {
      const G = g(), m = corner.mare.body;
      return {
        k: H.frame - f0, wolf: corner.wolfState, lie: +corner.wolf.lie.toFixed(2), heed: +m.heed.toFixed(2), ears: m.ears.map((e) => +e.toFixed(2)), prick: +m.prick.toFixed(2),
        d: +Math.hypot(G.steed.x - corner.wolf.x, G.steed.z - corner.wolf.z).toFixed(1), yaw: +G.steed.yaw.toFixed(2), speed: +G.steed.speed.toFixed(2), mounted: G.player.mounted,
      };
    },
  };
})();
