// Page side of a beast's board (tools/beasts/room/ingame.mjs): a beast of the game's own drawing (ActorViews: the
// same body, coat and light a player meets) is stood on the grass by itself, away from the rider, and shown doing one
// thing at a time, with the lens set on it from a named distance. It is no enemy of the game's: it has no mind, so it
// holds what it is told to show.
window.BEASTSHOT = {
  a: null,
  n: 0,
  speed: 0,
  /** have the beasts' own bodies come? (the names of those that have) */
  ready() {
    // (the game fetches a body when it first draws a beast of its kind: the board asks for them all)
    window.__game.combat.views.fetchBodies();
    const B = window.__game.combat.views.bodies;
    return [...B.keys()].filter((k) => B.get(k));
  },
  /** a beast of `def` at (x, z), heading `yaw`; the one before it leaves */
  put(def, x, z, yaw) {
    const G = window.__game, V = G.combat.views;
    if (this.a) V.remove(this.a);
    this.a = {
      id: 900000 + this.n++, def: { name: 'beast', tier: 'normal', level: 1, ...def }, x, y: G.world.ground(x, z), z, yaw,
      pose: 'idle', poseT: 0, poseDur: 0, alive: true, hidden: false, mounted: false,
    };
    this.speed = 0;
    V.add(this.a);
    return this.drawn();
  },
  /** what it shows from now: a pose of the game's, how far through it (0..1), how fast it goes over the ground, m/s */
  show(pose, through, speed, alive) {
    const a = this.a;
    a.pose = pose;
    a.poseDur = 1;
    a.poseT = through;
    a.alive = alive !== false;
    this.speed = speed || 0;
  },
  /** each frame: it goes on over the ground */
  tick() {
    const a = this.a, G = window.__game;
    if (!a) return;
    a.x += Math.sin(a.yaw) * this.speed / 60;
    a.z += Math.cos(a.yaw) * this.speed / 60;
    a.y = G.world.ground(a.x, a.z);
  },
  /** the lens `dist` m from its middle, `eye` m over the ground, `bearing` rad round from its nose (to its right) */
  aim(dist, eye, bearing, fov, at) {
    const a = this.a, G = window.__game;
    if (!a) return null;
    // (bearing 'sun': the lens looks into the sun over it, a little off the line, so its coat is lit from behind)
    let t = a.yaw + bearing;
    if (bearing === 'sun') {
      const sun = G.combat.views.views.get(a.id)?.body?.material.uniforms.uSunDir.value;
      t = sun ? Math.atan2(-sun.x, -sun.z) + 0.35 : a.yaw;
    }
    const px = a.x + Math.sin(t) * dist, pz = a.z + Math.cos(t) * dist;
    window.MEDIA_ADAPTER.camera({ pos: [px, Math.max(G.world.ground(px, pz) + 0.25, a.y + eye), pz], at: [a.x, a.y + at, a.z], fov }, true);
    const cam = G.rig.cam, want = innerWidth / innerHeight;
    if (Math.abs(cam.aspect - want) > 1e-4) { cam.aspect = want; cam.updateProjectionMatrix(); }
    return this.drawn();
  },
  /** how it is drawn: by its own body (and which level, of how many triangles) or as V1 drew it */
  drawn() {
    const v = window.__game.combat.views.views.get(this.a.id);
    if (!v) return { by: 'nothing' };
    if (v.body) return { by: 'body', level: v.body.level, triangles: v.body.counts[v.body.level] ?? v.body.triangles, scale: v.scale };
    return { by: 'V1', scale: v.scale };
  },
};
