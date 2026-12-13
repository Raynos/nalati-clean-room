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
    if (this.m) G.cast.remove(this.m);
    this.m = null;
    if (this.a && !this.a.cast) V.remove(this.a);
    if (def.cast) {
      // no enemy but one of the cast's animals (the flock's sheep): the cast draws it, by the body its job wears
      const a = this.a = { id: 900000 + this.n++, cast: true, def: { scale: 1, ...def }, x, y: G.world.ground(x, z), z, yaw, pose: 'idle' };
      this.speed = 0;
      // (the cast poses its sheep and its wolf: a beast of another kind stood here for its picture is posed as they
      // are, by its own body and its own kind's gaits)
      void G.cast.beast(def.cast, { x, z, yaw }, def.look, 0.5).then((m) => { m.kind = 'sheep'; if (this.a === a) this.m = m; else G.cast.remove(m); });
      return { by: 'nothing' };
    }
    this.a = {
      id: 900000 + this.n++, def: { name: 'beast', tier: 'normal', level: 1, ...def }, x, y: G.world.ground(x, z), z, yaw,
      pose: 'idle', poseT: 0, poseDur: 0, alive: true, hidden: false, mounted: false,
    };
    this.speed = 0;
    V.add(this.a);
    return this.drawn();
  },
  /**
   * A flock: `n` of the cast's sheep in a loose group round (x, z), each in the fleece its own number gives it (as the
   * job's flock is made: flock-job.ts), most with their heads down. The lens is set on their middle by aim().
   */
  flock(n, x, z, yaw) {
    const G = window.__game;
    this.put({ cast: 'sheep', look: undefined, scale: 1 }, x, z, yaw);
    this.others = [];
    let r = 7;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 1; i < n; i++) {
      const t = rnd() * Math.PI * 2, d = 1.2 + Math.sqrt(rnd()) * 4.2;
      const at = { x: x + Math.sin(t) * d, z: z + Math.cos(t) * d * 0.7, yaw: yaw + (rnd() - 0.5) * 2.4 };
      const graze = rnd() < 0.7 ? 1 : 0;
      void G.cast.beast('sheep', at, undefined, i * 0.31 + 0.5).then((m) => { m.graze = graze; m.alert = graze ? 0 : 0.6; this.others.push(m); });
    }
    return n;
  },
  /**
   * `n` hinds by a stag stood for his picture, as the valley's bands have them (skyviews.ts): the stag's body drawn
   * bare-headed. They stand behind him and off his far flank from the lens, one with her head down.
   */
  hinds(n, x, z, yaw) {
    const G = window.__game;
    this.others = this.others || [];
    const places = [[2.9, 3.4, 0.5, 1], [4.4, 5.0, -0.8, 0], [3.6, 7.5, 0.2, 1]];
    for (let i = 0; i < n; i++) {
      const [t, d, turn, graze] = places[i % places.length];
      const at = { x: x + Math.sin(yaw + t) * d, z: z + Math.cos(yaw + t) * d, yaw: yaw + turn };
      void G.cast.beast('deer', at, i % 2 ? 'grey' : 'tawny', i * 0.31 + 0.2).then((m) => { m.kind = 'sheep'; m.body.setCrown(false); m.graze = graze; m.alert = graze ? 0 : 0.5; this.others.push(m); });
    }
    return n;
  },
  /**
   * A grazing flock of the valley's own (skyviews.ts), or with `kind` 1 a band of its deer: the bodies are asked for,
   * and the lens is set by aim() on the one with the most of its kind round it. Says how many of the kind are in the
   * world, how many within 80 m of that one, and how many of the sky views' bodies are drawn.
   */
  wild(kind = 0, band = 0, whole = false) {
    const G = window.__game, C = G.wildlife.critters, V = G.skyViews;
    V.fetchEwes();
    // what the sky views' step costs, a frame, since this was last asked
    if (!V.cost) {
      const step = V.update.bind(V);
      V.cost = { ms: 0, n: 0 };
      // (the page's clock is the boards' own: a mark is stamped by the real one)
      const real = () => { const t = performance.mark('ewes').startTime; performance.clearMarks('ewes'); return t; };
      V.update = (...a) => { const t = real(); step(...a); V.cost.ms += real() - t; V.cost.n++; };
    }
    const ms = V.cost.n ? Math.round((V.cost.ms / V.cost.n) * 1000) / 1000 : 0;
    V.cost.ms = V.cost.n = 0;
    const sheep = [];
    for (let i = 0; i < C.n; i++) if (C.kind[i] === kind && C.state[i] !== 4) sheep.push(i);
    if (!sheep.length) return { sheep: 0 };
    const near = (i, r) => sheep.filter((j) => Math.hypot(C.x[j] - C.x[i], C.z[j] - C.z[i]) < r).length;
    // (the nearest good flock to the rider: a flock far from him is not kept up by the valley's life)
    const p = G.player.pos;
    // (`band`: not the best of them but the next, or the one after: a band of deer in a wood cannot be seen. Of the
    // deer it is a stag that is looked at (one in three: skyviews.ts), and the one chosen is kept: they wander)
    const key = kind + ':' + band;
    if (this.picked !== key || C.state[this.pick] === 4) {
      const ranked = sheep.filter((i) => kind !== 1 || i % 3 === 0).map((i) => [near(i, 12) * 30 - Math.hypot(C.x[i] - p.x, C.z[i] - p.z), i]).sort((a, b) => b[0] - a[0]);
      let best = ranked[0][1];
      for (let k = 0, left = band; k < ranked.length && left > 0; k++) {
        // the next one that is not of the last band
        if (Math.hypot(C.x[ranked[k][1]] - C.x[best], C.z[ranked[k][1]] - C.z[best]) > 40) { best = ranked[k][1]; left--; }
      }
      this.pick = best;
      this.picked = key;
    }
    const best = this.pick;
    if (this.m) G.cast.remove(this.m);
    this.m = null;
    this.speed = 0;
    this.a = { id: -1, cast: true, def: { scale: 1 }, x: C.x[best], y: G.world.ground(C.x[best], C.z[best]), z: C.z[best], yaw: C.yaw[best], pose: 'idle' };
    if (whole) {
      // the whole band: the lens looks at the middle of those within 40 m of the one chosen
      const of = sheep.filter((j) => Math.hypot(C.x[j] - C.x[best], C.z[j] - C.z[best]) < 40);
      this.a.x = of.reduce((t, j) => t + C.x[j], 0) / of.length;
      this.a.z = of.reduce((t, j) => t + C.z[j], 0) / of.length;
      this.a.y = G.world.ground(this.a.x, this.a.z);
      this.a.yaw = 0;
    }
    return { sheep: sheep.length, round: near(best, 80), from: Math.round(Math.hypot(C.x[best] - p.x, C.z[best] - p.z)), bodies: V.worn[kind].bodies.filter((b) => b.root.visible).length, levels: V.worn[kind].bodies.filter((b) => b.root.visible).map((b) => b.level).join(''), state: Array.from(C.state.slice(best, best + 1)), at: [Math.round(C.x[best]), Math.round(C.z[best])], home: [Math.round(C.homeX[best]), Math.round(C.homeZ[best])], band: sheep.filter((j) => Math.hypot(C.homeX[j] - C.homeX[best], C.homeZ[j] - C.homeZ[best]) < 5).map((j) => [Math.round(C.x[j]), Math.round(C.z[j])]), lens: G.rig.cam.position.toArray().map((v) => Math.round(v * 10) / 10), ms };
  },
  /** what it shows from now: a pose of the game's, how far through it (0..1), how fast it goes over the ground, m/s */
  show(pose, through, speed, alive) {
    const a = this.a;
    if (a.cast) {
      a.pose = pose;
      this.speed = speed || 0;
      return;
    }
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
    if (this.m) {
      const m = this.m, to = (v, t) => v + (t - v) * 0.08;
      m.x = a.x; m.z = a.z; m.yaw = a.yaw;
      m.graze = to(m.graze, a.pose === 'graze' ? 1 : 0);
      m.alert = to(m.alert, a.pose === 'alert' ? 1 : 0);
      m.lie = to(m.lie, a.pose === 'sleep' ? 1 : 0);
    }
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
    if (this.a.cast) {
      const b = this.m && this.m.body;
      return b ? { by: 'body', level: b.level, triangles: b.counts[b.level] ?? b.triangles, scale: 1 } : { by: 'nothing' };
    }
    const v = window.__game.combat.views.views.get(this.a.id);
    if (!v) return { by: 'nothing' };
    if (v.body) return { by: 'body', level: v.body.level, triangles: v.body.counts[v.body.level] ?? v.body.triangles, scale: v.scale };
    return { by: 'V1', scale: v.scale };
  },
};
