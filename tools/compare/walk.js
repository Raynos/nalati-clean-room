// The walk scene for the comparison pages (order 0.3). Page side: items for
// the media kit's runner (tools/media/runner.js), staged through the room's
// adapter (tools/media/adapter.js), put into the page from outside by
// tools/compare/capture.mjs. Nothing in the game is changed: the same run works
// on untouched V1 (.control/dist).
//
// V1's horse, loose and bare (the body he wears before he is yours, as the
// film's horses are loose and bare), walks a straight line over open grass,
// driven by V1's own free-walk code (Steed.roam at V1's walk pace), with V1's
// own gait rig. A lens tracks him at a fixed offset, `dist` metres off and
// `height` metres up, turned `angle` degrees from side-on toward his head
// (0 side-on, 45 three-quarter ahead, 90 head-on, -45 three-quarter behind,
// 180 side-on from the other side). `cam` names two: side (0), three-quarter (45).
//
// window.COMPARE_WALK = { cam, angle, dist, fov, height, fault, lead, hour } is set by the
// capture tool before MEDIA.start. `hour` freezes the clock there (default 10:30). `fault` is one known thing wrong, set from
// outside through window.__game (tools/compare/faults.js), or '' for clean.
//
// Coordinates are game metres (x east, z south); body yaw 0 faces south.
window.COMPARE_SCENES = (() => {
  // the Kings Road east of the crossroads, where it runs straight and nearly
  // level over open grass: bare earth under the hooves, so a hoof's contact
  // and its shadow can be seen. Heading along the road, a little north of east;
  // a side-on lens stands in the grass on its south side.
  const START = [50, 3.4];
  const HEADING = 1.768;
  let x0, z0, fx, fz, rx, rz;
  // V1's walk pace (GAITS.walk in src/actors/steed.ts): gait 1.0, a full walk
  const WALK = 1.9;

  const walk = {
    id: 'compare/walk', name: 'the horse at a walk', hour: 10.5, weather: 'clear',
    async setup(M, A) {
      const o = Object.assign({ cam: 'side', dist: 10, fov: 40, height: 1.4, fault: '', lead: 2 }, window.COMPARE_WALK || {});
      const g = A.g, s = g.steed;
      A.progress('mq_stones');
      A.clear();
      if (o.hour !== undefined) { A.hour(o.hour); A.fastWeather(); }
      const head = o.heading ?? HEADING;
      [x0, z0] = o.start || START;
      fx = Math.sin(head); fz = Math.cos(head);
      // (rx, rz) is square to the heading, on its left; the lens stands on the other side
      rx = Math.cos(head); rz = -Math.sin(head);
      // the lens's bearing from the horse: side-on turned toward his head
      const deg = o.angle ?? (o.cam === 'three-quarter' ? 45 : 0);
      const side = deg === 45 ? Math.SQRT1_2 : Math.cos((deg * Math.PI) / 180);
      const ahead = deg === 45 ? Math.SQRT1_2 : Math.sin((deg * Math.PI) / 180);
      // the rider stands behind the lens, out of the picture, so the shadow box
      // (centred on the rider) and the grass ring stay round the horse
      const mid = WALK * (o.lead + 3);
      A.place(x0 + fx * (mid + ahead * (o.dist + 6)) - rx * side * (o.dist + 6), z0 + fz * (mid + ahead * (o.dist + 6)) - rz * side * (o.dist + 6), head + Math.PI);
      // the horse: loose, bare, at the start of his line, already at a walk
      s.wild = true;
      s.visible = true;
      s.x = x0; s.z = z0; s.y = g.world.ground(x0, z0); s.yaw = head; s.speed = WALK; s.yawRate = 0;
      s.anim.gait = 1; s.anim.phase = 0;
      // from order 2.4 the build's stride is the gait model's: start it at the same phase
      s.stride?.setPhase(0);
      // V1's own free walk, toward a point far along the line, at V1's walk pace
      const roam = Object.getPrototypeOf(s).roam;
      s.roam = function (dt) { return roam.call(this, dt, this.x + fx * 60, this.z + fz * 60, WALK, 0.5); };
      // the lens: the same offset from the horse every frame, its height damped
      let camY = null;
      const off = () => {
        const d = o.dist;
        return deg === 45 ? [(-rx + fx) * Math.SQRT1_2 * d, (-rz + fz) * Math.SQRT1_2 * d] : [(-rx * side + fx * ahead) * d, (-rz * side + fz * ahead) * d];
      };
      M.cam({
        pos: () => {
          const [ox, oz] = off();
          const cx = s.x + ox, cz = s.z + oz;
          const want = Math.max(g.world.ground(cx, cz), s.y) + o.height;
          camY = camY === null ? want : camY + (want - camY) * 0.05;
          return [cx, camY, cz];
        },
        at: () => [s.x, (camY ?? s.y + o.height) - o.height + 0.9, s.z],
        fov: o.fov,
      });
      // the game's two clocks to fixed values. V1's first frame takes its length
      // from the wall clock (Game.start reads performance.now()), so each load
      // starts the shader clock and the game clock a little apart, and all they
      // drive (wind in the grass, mane and tail, dust, the grain) would differ
      // between two takes of the same scene
      s.quad.material.uniforms.uTime.value = 0;
      g.time = 0;
      if (o.fault) window.COMPARE_FAULTS.plant(o.fault, g);
      // the herd and the stallion: wherever they roam, not through this meadow
      // (they keep to their own grounds; the scene is checked by eye)
      A.trailer.hud(false);
      // walk in to the clip's first frame
      await M.secs(o.lead);
    },
    each(M, A) {
      const s = A.g.steed;
      s.wild = true;
      s.visible = true;
    },
  };
  return [walk];
})();
