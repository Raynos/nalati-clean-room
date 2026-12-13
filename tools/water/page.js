// The page side of tools/water/clip.mjs (order 2.2a): the rider wading into
// the Lake of the Sleeping Sky, his horse swimming it with him up, a test drop
// that ends in a roll and a slide down ground too steep to stand on, each on
// the game's own stick and its own camera under the media kit's fixed clock;
// and, not filmed, a drop of nine metres that wakes him by the fire.
(() => {
  const H = window.__media;
  const g = () => window.__game;

  const THREE_V = () => { const c = g().engine.camera.position; return { v: () => c.clone() }; };
  let follow = false;
  /** the staged camera beside the swimming horse: to his left, ahead of his shoulder, 1.5 m over the water */
  function besideHorse() {
    const G = g(), s = G.steed, rig = G.rig;
    const lx = Math.cos(s.yaw), lz = -Math.sin(s.yaw), fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    const top = s.y + G.world.wade(s.x, s.z);
    if (!rig.cine) rig.cine = { pos: THREE_V().v(), look: THREE_V().v(), fov: 50, blend: 1 };
    rig.cine.pos.set(s.x + lx * 5.2 + fx * 3.2, Math.max(top, s.y + 1.3) + 1.5, s.z + lz * 5.2 + fz * 3.2);
    rig.cine.look.set(s.x + fx * 0.6, s.y + 1.7, s.z + fz * 0.6);
  }
  const oldPost = H.post;
  let left = 0, done = null;
  H.post = (f) => {
    if (oldPost) oldPost(f);
    if (follow) besideHorse();
    if (left <= 0) return;
    if (--left <= 0) {
      H.freeze();
      const d = done;
      done = null;
      if (d) d(f);
    }
  };
  /** n frames of the fixed clock, then the pump is held */
  const frames = (n) => new Promise((ok) => { left = n; done = ok; H.thaw(); });
  /** the stick, read against the frame the game reads it in (the camera's): straight on, `tilt` far. The cuts that
   * walk or ride somewhere start with the camera straight behind him, so straight on is his way */
  const stick = (tilt, t = 0) => { g().input.script = tilt ? { moveX: Math.sin(t) * tilt, moveY: Math.cos(t) * tilt } : null; };

  function state() {
    const G = g(), p = G.player, s = G.steed, w = G.world;
    const bed = w.zone.heightAt(p.pos.x, p.pos.z);
    return {
      x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), depth: +w.wade(p.pos.x, p.pos.z).toFixed(2), overBed: +(p.pos.y - bed).toFixed(2),
      band: p.band, swimming: p.swimming, mounted: p.mounted, horseSwim: +s.swim.toFixed(2), hp: Math.round(p.hp), alive: p.alive,
      rolling: p.rolling, sliding: p.sliding, fall: p.lastFall, speed: +p.speed.toFixed(2),
    };
  }

  /** put him at (x, z) facing `yaw`, `up` m over the ground, mounted or not; the camera behind him, turned `turn` */
  function put(x, z, yaw, mounted, up = 0.1, turn = 0, pitch = -0.12) {
    const G = g(), p = G.player, s = G.steed;
    G.input.script = null;
    if (p.mounted) p.dismount();
    const y = G.world.ground(x, z);
    p.teleport(x, y + up, z, yaw);
    p.yaw = yaw;
    p.hp = p.maxHp;
    p.lastFall = null;
    G.unstuck.reset();
    Object.assign(s, { x, y, z, yaw, speed: 0, yawRate: 0, visible: true });
    if (mounted) p.mount();
    else {
      // on foot, his horse waits out of the picture, on open ground behind him
      const hx = x - Math.sin(yaw) * 14 + Math.cos(yaw) * 6, hz = z - Math.cos(yaw) * 14 - Math.sin(yaw) * 6;
      const at = G.world.wade(hx, hz) > 0 ? { x: x + 30, z } : { x: hx, z: hz };
      Object.assign(s, { x: at.x, z: at.z, y: G.world.ground(at.x, at.z) });
    }
    G.rig.yaw = yaw + Math.PI + turn;
    G.rig.pitch = pitch;
  }

  window.WATER = {
    setup() {
      H.freeze();
      const G = g(), L = G.logic;
      for (let i = 0; i < 300 && !(L.questState('mq_horse') === 'done' && L.hasFlag('unlock:horse')); i++) L.debugStep();
      G.steed.name = 'Aqboz';
      L.setBlob('horse.name', 'Aqboz');
      const d = G.director;
      d.queue.length = 0;
      if (d.session || d.dialogue) d.close();
      d.queue.length = 0;
      G.menus.close();
      G.combat.enc.clear();
      G.combat.enc.scan = () => {};
      const h = G.hud;
      if (h.banners) h.banners.length = 0;
      if ('bannerT' in h) h.bannerT = 0;
      if (window.MEDIA_ADAPTER) window.MEDIA_ADAPTER.hideClutter();
      // the places he is put discover the valley as he goes: their banners and experience are no part of the clip
      window.WATER.banner = G.hud.banner.bind(G.hud);
      G.hud.banner = () => {};
      const number = G.combat.floaters.number.bind(G.combat.floaters);
      G.combat.floaters.number = (text, ...rest) => (/XP/.test(String(text)) ? undefined : number(text, ...rest));
      // the open grass beside the feel machines' lane, and the face tests/deep-water.test.ts slides down
      window.WATER.meadow = { x: 100, z: 8 };
      const sx = 168.25, sz = -83.03, hit = G.physics.raycast(sx, G.world.ground(sx, sz) + 1, sz, 0, -1, 0, 3, 1);
      const l = hit ? Math.hypot(hit.nx, hit.nz) : 1;
      window.WATER.steep = { x: sx, z: sz, nx: hit ? hit.nx / l : 1, nz: hit ? hit.nz / l : 0 };
      return { horse: L.hasFlag('unlock:horse'), steep: window.WATER.steep };
    },

    /** set a cut up and run it in, unfilmed, `pre` frames */
    async cut(name, pre) {
      const W = -Math.PI / 2; // facing west (-x)
      if (name === 'wade') { put(-143, -194, W, false, 0.1, 0, -0.14); stick(0.7); }
      if (name === 'swim') { put(-139, -194, W, true, 0.1, 0, -0.16); stick(1); }
      if (name === 'fall') { put(window.WATER.meadow.x, window.WATER.meadow.z, 0, false, 4.6, 1.2, -0.05); stick(0.35); }
      if (name === 'slide') {
        const S = window.WATER.steep;
        put(S.x, S.z, Math.atan2(-S.nx, -S.nz), false, 0.1, 1.4, -0.2);
        stick(0.6);
      }
      // the swim is seen from beside the horse, a little ahead of him and low over the water (the game's own staged
      // camera, rig.cine, carried with him every frame); every other cut by the riding camera itself
      follow = name === 'swim';
      const rig = g().rig;
      if (!follow && rig.cine) { rig.cine = null; rig.cineW = 0; }
      if (pre) await frames(pre);
      return state();
    },

    /** n more frames of the cut, and where he is */
    async step(n) {
      await frames(n);
      return state();
    },

    /** not filmed: dropped nine metres, the game's own fall takes him to the fire */
    async wake() {
      const M = window.WATER.meadow, G = g();
      // every banner the game raises meanwhile, as it raises it
      const said = [];
      const banner = window.WATER.banner;
      G.hud.banner = (kind, text, sub, big) => { said.push([kind, text, sub].filter(Boolean).join(' / ')); return banner(kind, text, sub, big); };
      put(M.x, M.z, 0, false, 9.2);
      stick(0);
      await frames(90);
      const fell = state();
      for (let i = 0; i < 60 && !(g().player.alive && said.some((t) => /fire/i.test(t))); i++) await frames(10);
      G.hud.banner = banner;
      return { fell, after: state(), banner: said.find((t) => /fire/i.test(t)) || said.join(' | '), alive: g().player.alive };
    },
  };
})();
