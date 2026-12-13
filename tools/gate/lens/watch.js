// The lens watch (clip QA C, 2026-12-13): each frame, the camera's near plane
// is in no hillside and no tree's trunk. A page script with no imports, like the
// bodies watch (tools/gate/bodies/watch.js): it reaches the game only through
// window.__game and adds nothing to it but a wrapper round game.frame, so the
// same file goes into the bot's runs (tools/bot/run.mjs) and the swarm's.
//
//   window.__lensWatch.install()   wrap __game.frame; every frame after it is checked
//   window.__lensWatch.reset()     forget what was seen
//   window.__lensWatch.report()    { frames, bad, worst, things: {what: frames}, first: [...] }
//
// The lens is the camera's position with its near plane: a ball round it that
// reaches the near plane's corners (as tools/gate/lens/assert.js has it). It is
// in a thing when that ball overlaps it:
//   - the land: the terrain heightfield (physics group TERRAIN), or the lens
//     under it outright (a ball wholly under the ground touches no triangle);
//   - a tree's trunk (group TRUNK).
// The lens assert (order 1.3) keeps rock, buildings, animals and bodies; this
// is the rest of what the clip review saw. Below ground (the barrow) the land
// is over the lens by design and is left out; trunks are not.
(() => {
  if (window.__lensWatch) return;

  const TERRAIN = 1;
  const TRUNK = 64;
  const EXCLUDE_SENSORS = 8;
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
  const FIRST = 30;

  const W = { on: false, installed: false, frames: 0, bad: 0, worst: 0, worstAt: null, things: {}, first: [], error: '', r: 0 };
  window.__lensWatch = W;
  const r2 = (v) => Math.round(v * 100) / 100;

  /** the lens: the camera's world position and the ball that reaches its near plane's corners */
  function lens(cam) {
    const e = cam.matrixWorld.elements;
    const t = Math.tan((cam.fov * Math.PI) / 360) / (cam.zoom || 1);
    let shift = 0;
    if (cam.view && cam.view.enabled) shift = Math.abs(cam.view.offsetY) / (cam.view.fullHeight || 1) + Math.abs(cam.view.offsetX) / (cam.view.fullWidth || 1);
    const hh = t * (1 + 2 * shift);
    const hw = t * cam.aspect * (1 + 2 * shift);
    return { x: e[12], y: e[13], z: e[14], r: cam.near * Math.sqrt(1 + hh * hh + hw * hw) };
  }

  function check() {
    const G = window.__game;
    const ph = G && G.physics;
    const cam = G && G.engine && G.engine.camera;
    if (!ph || !ph.world || !ph.ball || !cam) return;
    const c = lens(cam);
    W.r = c.r;
    const below = !!(G.player && (G.player.room || '') !== '');
    const hits = [];
    // under the land outright: by how much the ball's bottom is below the heightfield under it
    if (!below && typeof ph.terrainHeightAt === 'function') {
      const h = ph.terrainHeightAt(c.x, c.z);
      if (Number.isFinite(h) && c.y - c.r < h) hits.push({ what: 'land', depth: r2(h - (c.y - c.r)) });
    }
    ph.flush();
    ph.ball.radius = c.r;
    const groups = ((0xffff << 16) | (below ? TRUNK : TRUNK | TERRAIN)) >>> 0;
    ph.world.intersectionsWithShape({ x: c.x, y: c.y, z: c.z }, IDENTITY, ph.ball, (col) => {
      const e = ph.entries && ph.entries.get(col.handle);
      const group = e ? e.group : 0;
      if (group & TRUNK) {
        const t = col.translation();
        hits.push({ what: 'trunk', at: [r2(t.x), r2(t.z)] });
      } else if (group & TERRAIN && !hits.some((h) => h.what === 'land')) hits.push({ what: 'land', depth: 0 });
      return true;
    }, EXCLUDE_SENSORS, groups);
    if (!hits.length) return;
    W.bad++;
    for (const h of hits) {
      W.things[h.what] = (W.things[h.what] || 0) + 1;
      if ((h.depth || 0) > W.worst) {
        W.worst = h.depth;
        W.worstAt = { frame: W.frames, lens: [r2(c.x), r2(c.y), r2(c.z)] };
      }
    }
    if (W.first.length < FIRST) {
      const rig = G.rig;
      const p = G.player && G.player.pos;
      W.first.push({
        frame: W.frames, t: r2(performance.now() / 1000), lens: [r2(c.x), r2(c.y), r2(c.z)], r: r2(c.r),
        rider: p ? [r2(p.x), r2(p.y), r2(p.z)] : null, yaw: rig ? r2(rig.yaw || 0) : 0, pitch: rig ? r2(rig.pitch || 0) : 0,
        mounted: !!(G.player && G.player.mounted), fp: rig ? r2(rig.fp || 0) : 0, cine: rig ? r2(rig.cineW || 0) : 0, inside: hits,
      });
    }
  }

  W.install = () => {
    const G = window.__game;
    if (!G) return 'no game';
    if (W.installed) return 'already';
    const frame = G.frame.bind(G);
    G.frame = (dt) => {
      const out = frame(dt);
      if (!W.on) return out;
      W.frames++;
      try {
        check();
      } catch (e) {
        if (!W.error) W.error = String((e && e.stack) || e);
      }
      return out;
    };
    W.installed = true;
    W.on = true;
    return 'installed';
  };
  W.reset = () => {
    W.frames = 0; W.bad = 0; W.worst = 0; W.worstAt = null; W.things = {}; W.first = []; W.error = '';
  };
  W.report = () => ({ frames: W.frames, bad: W.bad, worst: W.worst, worstAt: W.worstAt, things: W.things, first: W.first, error: W.error, r: r2(W.r) });
})();
