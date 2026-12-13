// The page side of tools/horse/mind/clip.mjs (order 2.8a): the horse off the gait in the running game, by his
// own mind (src/play/horse-mind.ts), each scene set up as the game would come to it. Loaded after the media kit's
// adapter and tools/camera/page.js (RIDECAM.setup: the story stepped to where he is the rider's own).
(() => {
  const H = window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const g = () => window.__game;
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
  const mind = () => g().horseSense.mind;

  const M = {
    o: null,
    t: 0,
    /** the lens: off his right side by `dist` (turned `bearing` toward his nose), or the game's own camera ('game'), or fixed where it was set ('still') */
    aim() {
      const G = g(), s = G.steed, o = M.o;
      if (o.lens === 'game') return;
      if (o.lens === 'still' && M.fixed) {
        A().camera(M.fixed, true);
      } else {
        const b = o.bearing || 0, c = Math.cos(b), si = Math.sin(b);
        const rx = -Math.cos(s.yaw) * c + Math.sin(s.yaw) * si, rz = Math.sin(s.yaw) * c + Math.cos(s.yaw) * si;
        const y = G.world.ground(s.x, s.z);
        const shot = { pos: [s.x + rx * o.dist, y + o.eye, s.z + rz * o.dist], at: [s.x + Math.sin(s.yaw) * (o.ahead || 0), y + o.at, s.z + Math.cos(s.yaw) * (o.ahead || 0)], fov: o.fov };
        if (o.lens === 'still') M.fixed = shot;
        A().camera(shot, true);
      }
      const cam = G.rig.cam, want = innerWidth / innerHeight;
      if (Math.abs(cam.aspect - want) > 1e-4) { cam.aspect = want; cam.updateProjectionMatrix(); }
    },
    bare() {
      for (const el of document.body.children) if (el.id !== 'game' && el.tagName !== 'SCRIPT') el.style.opacity = '0';
    },
    now() {
      const G = g(), s = G.steed, m = mind(), p = G.player;
      return { act: m.act, x: s.x, z: s.z, yaw: s.yaw, speed: Math.abs(s.speed), heed: s.body.heed, prick: s.body.prick, rest: m.idle.rest, head: s.anim.head, px: p.pos.x, pz: p.pos.z, cx: G.rig.cam.position.x, cz: G.rig.cam.position.z, mounted: p.mounted };
    },
    /** the rider on foot at (rx, rz) facing ryaw, the horse loose at (x, z) facing yaw, standing */
    loose(x, z, yaw, rx, rz, ryaw) {
      const G = g(), p = G.player, s = G.steed;
      G.input.script = null;
      if (p.mounted) p.dismount();
      p.teleport(rx, G.world.ground(rx, rz) + 0.1, rz, ryaw);
      p.yaw = ryaw;
      G.rig.yaw = ryaw + Math.PI;
      Object.assign(s, { x, y: G.world.ground(x, z), z, yaw, speed: 0, yawRate: 0, visible: true });
    },
    /** a rail across the way, `h` m high and `w` wide, at (x, z) square to `yaw`: a box the horse meets and a dark pole drawn */
    rail(x, z, yaw, h, w) {
      const G = g(), y = G.world.ground(x, z);
      G.physics.addStaticBox(x, y + h / 2, z, w / 2, h / 2, 0.08, yaw, 2);
      // drawn with the classes of a mesh already in the scene (the reins): a box of two posts and a bar
      const proto = G.steed.body.reins, Geo = proto.geometry.constructor, Attr = proto.geometry.attributes.position.constructor;
      let mat = null;
      G.engine.scene.traverse((o) => { if (!mat && o.isMesh && o.material && o.material.isMeshStandardMaterial) mat = o.material; });
      const box = (cx, cy, cz, hx, hy, hz) => {
        const c = Math.cos(yaw), s = Math.sin(yaw), P = [], I = [];
        const corner = (sx, sy, sz) => { const lx = sx * hx, lz = sz * hz; P.push(cx + lx * c + lz * s, cy + sy * hy, cz - lx * s + lz * c); };
        for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (const sx of [-1, 1]) corner(sx, sy, sz);
        const quads = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
        for (const [a, b, d, e] of quads) I.push(a, b, d, a, d, e);
        const geo = new Geo();
        geo.setAttribute('position', new Attr(new Float32Array(P), 3));
        geo.setIndex(I);
        geo.computeVertexNormals();
        const m = new proto.constructor(geo, mat ? mat.clone() : proto.material);
        if (m.material.color) m.material.color.setRGB(0.32, 0.22, 0.14);
        G.engine.scene.add(m);
      };
      box(x, y + h - 0.06, z, w / 2, 0.06, 0.06);
      for (const sd of [-1, 1]) box(x + Math.cos(yaw) * sd * w / 2, y + h / 2, z - Math.sin(yaw) * sd * w / 2, 0.07, h / 2 + 0.05, 0.07);
    },
    async start(o) {
      M.o = o;
      M.fixed = null;
      const G = g();
      A().hour(o.hour);
      A().weather('clear');
      window.RIDECAM.setup();
      M.bare();
      const m = mind();
      if (o.scene === 'jump') {
        // in the saddle, at a trot, straight at a rail 0.8 m high
        M.loose(o.x, o.z, o.yaw, o.x, o.z, o.yaw);
        G.player.mount();
        M.rail(o.x + Math.sin(o.yaw) * 14, o.z + Math.cos(o.yaw) * 14, o.yaw, 0.8, 5);
      } else if (o.scene === 'call') {
        M.loose(o.x, o.z, o.yaw, o.rx, o.rz, o.ryaw);
        G.rig.pitch = -0.08;
      } else {
        // loose and standing, the rider off out of the picture behind the lens
        M.loose(o.x, o.z, o.yaw, o.x - Math.sin(o.yaw) * 30, o.z - Math.cos(o.yaw) * 30, o.yaw);
      }
      await frames(20);
      // the act he is put in
      const put = (act, secs) => { m.act = act; m.actT = 0; m.actFor = secs; };
      if (o.scene === 'stand' || o.scene === 'shy') put('stand', 999);
      if (o.scene === 'graze') put('graze', 999);
      if (o.scene === 'drink') { m.thirst = -1; put('stand', 0.01); }
      if (o.scene === 'pat') {
        put('stand', 999);
        // the rider at his near side, by his neck, facing it
        const s = G.steed, nx = s.x + Math.sin(s.yaw) * 0.9 + Math.cos(s.yaw) * 1.1, nz = s.z + Math.cos(s.yaw) * 0.9 - Math.sin(s.yaw) * 1.1;
        G.player.teleport(nx, G.world.ground(nx, nz) + 0.1, nz, s.yaw - Math.PI / 2);
        G.player.yaw = s.yaw - Math.PI / 2;
      }
      M.t = 0;
      await frames(o.lead, () => { M.drive(); M.aim(); });
      return M.now();
    },
    /** what happens on each frame of the scene, by its own clock */
    drive() {
      const G = g(), o = M.o, t = M.t++, s = G.steed;
      if (o.scene === 'jump') G.input.script = { moveX: 0, moveY: 0.52, hold: [] };
      if (o.scene === 'shy' && t === o.lead + 90) {
        // lightning strikes 22 m off his left: he hears it, his ears go to it, and he shies
        const bx = s.x + Math.cos(s.yaw) * 22, bz = s.z - Math.sin(s.yaw) * 22, by = G.world.ground(bx, bz);
        G.horseSense.sound(bx, bz, 400, true);
        G.combat.fx.shock(bx, by + 0.2, bz, 5, 0.7, 0.85, 1.4, 0.5);
        G.combat.fx.dust(bx, by + 0.3, bz, 6, 0.3, 0.28, 0.3, 2);
      }
      if (o.scene === 'pat' && (t === o.lead + 60 || t === o.lead + 360)) G.input.press('gesture');
      if (o.scene === 'pat' && (t === o.lead + 63 || t === o.lead + 363)) G.input.release('gesture');
      if (o.scene === 'call' && t === o.lead + 30) G.input.press('whistle');
      if (o.scene === 'call' && t === o.lead + 33) G.input.release('whistle');
    },
    async step(n) {
      M.bare();
      await frames(n, () => { M.drive(); M.aim(); });
      return M.now();
    },
  };
  window.MINDCLIP = M;
})();
