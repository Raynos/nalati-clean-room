// The lens assert (docs/V2-BUILD.md order 1.3, appendix A item 6): each
// frame, the lens is inside no rock, animal, building or body. A page script
// with no imports, so the same file is put into untouched V1 from outside and
// into our build: it reaches the game only through window.__game, as the bot
// does, and adds nothing to it but a wrapper round game.frame.
//
//   window.__lens.install()   wrap __game.frame; every frame after it is checked
//   window.__lens.reset()     forget what was seen (a scenario starts)
//   window.__lens.report()    { frames, bad, things: {label: frames}, first: [...] }
//
// The lens is the camera's position with its near plane: a ball round the
// camera that reaches the near plane's corners (about 0.15 m on a phone).
// It is inside a thing when that ball overlaps it. What counts:
//   - rocks, props and buildings: the solid colliders the game itself builds
//     (physics groups STATIC and DUNGEON: boulders, yurts, carts, walls, the
//     barrow's rooms). Trees (TRUNK), the map's unseen edge walls (EDGE) and
//     the ground (TERRAIN) are not on the order's list and are left out.
//   - animals: every quadruped drawn, from its own spec's rings (spine, neck,
//     head) as tapered capsules, placed by its instance matrix. Legs, tails,
//     ears and the shader's animation (a grazing head lowered) are not
//     modelled: the rest pose's trunk, neck and head are what is tested.
//   - bodies: every human drawn, from its skeleton's bones (torso, head, arms,
//     legs) as capsules. In first person (the rig's blend past half, where the
//     game itself stops drawing the body near the eye) the rider's own body is
//     left out; the horse under him never is.
// Hidden things (an object or an ancestor not visible, a quadruped instance
// past the mesh's count) are left out.
(() => {
  if (window.__lens) return;

  const GROUP = { TERRAIN: 1, STATIC: 2, PLAYER: 4, ACTOR: 8, DUNGEON: 16, TRIGGER: 32, TRUNK: 64, EDGE: 128 };
  const SOLID = GROUP.STATIC | GROUP.DUNGEON;
  const EXCLUDE_SENSORS = 8;
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
  const SHAPE = ['ball', 'box', 'capsule', 'segment', 'polyline', 'triangle', 'trimesh', 'heightfield', 'compound', 'hull', 'cylinder', 'cone'];
  const FIRST = 40;

  const L = {
    on: false,
    installed: false,
    frames: 0,
    bad: 0,
    /** frames in first person, mounted, in a talk: what the scenario really played */
    fpFrames: 0,
    mountFrames: 0,
    talkFrames: 0,
    things: {},
    first: [],
    /** the scene's bodies, found again every RESCAN frames */
    humans: [],
    quads: [],
    scanAt: -1,
    RESCAN: 30,
    lastR: 0,
  };
  window.__lens = L;

  const r3 = (v) => Math.round(v * 100) / 100;

  // ------------------------------------------------------------ geometry

  /** squared distance from p to segment a-b, and the parameter t along it */
  function segDist(px, py, pz, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len2 = dx * dx + dy * dy + dz * dz;
    let t = len2 > 1e-12 ? ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + dx * t - px, qy = ay + dy * t - py, qz = az + dz * t - pz;
    return [Math.sqrt(qx * qx + qy * qy + qz * qz), t];
  }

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

  function shown(o) {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  // ------------------------------------------------------------ the scene's bodies

  /** QuadMesh objects reachable from the game's own subsystems, so each drawn quadruped has its spec and its name */
  function quadMeshes(g) {
    const out = new Map();
    const seen = new Set();
    const walk = (o, depth) => {
      if (!o || typeof o !== 'object' || seen.has(o) || depth > 4) return;
      seen.add(o);
      if (o.spec && o.mesh && o.mesh.isInstancedMesh && Array.isArray(o.spec.spine)) { out.set(o.mesh, o.spec); return; }
      if (o.isObject3D || ArrayBuffer.isView(o)) return;
      if (o instanceof Map) { for (const v of o.values()) walk(v, depth + 1); return; }
      const vals = Array.isArray(o) ? o : Object.values(o);
      if (vals.length > 400) return;
      for (const v of vals) walk(v, depth + 1);
    };
    for (const k of Object.keys(g)) {
      if (k === 'physics' || k === 'engine' || k === 'logic' || k === 'world' || k === 'bus') continue;
      walk(g[k], 0);
    }
    return out;
  }

  /** local tapered capsules (a, b, ra, rb) of a quadruped spec: its spine, neck and head rings */
  function quadParts(spec) {
    const parts = [];
    for (const chain of [spec.spine, spec.neck, spec.head]) {
      if (!chain) continue;
      for (let i = 0; i + 1 < chain.length; i++) {
        const a = chain[i], b = chain[i + 1];
        parts.push([0, a.y, a.z, 0, b.y, b.z, Math.min(a.rx, a.ry), Math.min(b.rx, b.ry)]);
      }
    }
    return parts;
  }

  /** the same from the material's rig uniforms when no spec was found: a trunk and a neck */
  function quadPartsFromUniforms(mesh) {
    const u = mesh.material.uniforms;
    const g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    const r = Math.max(0.05, (bb.max.x - bb.min.x) * 0.35);
    const y = u.uBodyY ? u.uBodyY.value : (bb.max.y + bb.min.y) / 2;
    const nb = u.uNeckBase.value, hp = u.uHeadPivot.value;
    return [
      [0, y, u.uTailBase ? u.uTailBase.value.z : bb.min.z + r, 0, y, nb.z, r, r],
      [0, nb.y, nb.z, 0, hp.y, hp.z, r * 0.6, r * 0.4],
    ];
  }

  function rescan(g) {
    const specs = quadMeshes(g);
    const names = new Map();
    if (g.player && g.player.human) names.set(g.player.human.mesh, 'the rider');
    for (const p of (g.people && g.people.list) || []) {
      if (p.human) names.set(p.human.mesh, 'person ' + (p.name || p.id));
      // a person who wears a built body (src/play/people.ts dress, actors/figure.ts) is drawn by its meshes, which
      // follow the figure wherever the person's day has taken them
      if (p.body && p.body.root) p.body.root.traverse((o) => { if (o.isSkinnedMesh) names.set(o, 'person ' + (p.name || p.id)); });
    }
    const humans = [];
    const quads = [];
    const horses = [];
    g.engine.scene.traverse((o) => {
      if (o.isSkinnedMesh && o.userData.horse) {
        // the horse's own body (src/actors/horse-body.ts), at whichever level is drawn: its trunk and neck by its bones
        horses.push({ mesh: o, name: 'the horse' });
      } else if (o.isInstancedMesh && o.userData.horseParts) {
        // a herd of that body (src/actors/horse-herd.ts): the same trunk and neck, at rest, an instance
        quads.push({ mesh: o, name: 'a horse', parts: o.userData.horseParts });
      } else if (o.isSkinnedMesh && o.skeleton && o.skeleton.bones.length >= 18) {
        humans.push({ mesh: o, name: names.get(o) || 'human', own: g.player && g.player.human && o === g.player.human.mesh });
      } else if (o.isInstancedMesh && o.material && o.material.uniforms && o.material.uniforms.uNeckBase) {
        const spec = specs.get(o);
        const steed = g.steed && ((g.steed.quad && g.steed.quad.mesh === o) || (g.steed.bare && g.steed.bare.mesh === o));
        quads.push({ mesh: o, name: steed ? 'the horse' : spec ? spec.name : 'animal', parts: spec ? quadParts(spec) : quadPartsFromUniforms(o) });
      }
    });
    L.humans = humans;
    L.quads = quads;
    L.horses = horses;
  }

  // bones (src/actors/humanoid.ts BONE): root 0, hips 1, spine 2, chest 3, neck 4, head 5,
  // armL 6, foreL 7, handL 8, armR 9, foreR 10, handR 11, thighL 12, shinL 13, footL 14, thighR 15, shinR 16, footR 17
  const HUMAN = [
    // [from bone, to bone, radius at scale 1, what]
    [1, 3, 0.15, 'torso'], [3, 4, 0.13, 'torso'], [4, 5, 0.06, 'neck'],
    [6, 7, 0.06, 'arm'], [7, 8, 0.05, 'arm'], [9, 10, 0.06, 'arm'], [10, 11, 0.05, 'arm'],
    [12, 13, 0.08, 'leg'], [13, 14, 0.06, 'leg'], [15, 16, 0.08, 'leg'], [16, 17, 0.06, 'leg'],
  ];

  function checkHumans(g, c, fp, hits) {
    for (const h of L.humans) {
      const m = h.mesh;
      if (h.own && fp > 0.5) continue;
      if (!shown(m)) continue;
      const bones = m.skeleton.bones;
      const re = bones[0].matrixWorld.elements;
      // a quick reject: every part is within 2.2 m of the root bone at any scale this game uses
      if (Math.hypot(re[12] - c.x, re[13] + 1 - c.y, re[14] - c.z) > 2.6 + c.r) continue;
      const s = Math.hypot(re[0], re[1], re[2]) || 1;
      const P = (i) => bones[i].matrixWorld.elements;
      for (const [a, b, r, what] of HUMAN) {
        const A = P(a), B = P(b);
        const [d] = segDist(c.x, c.y, c.z, A[12], A[13], A[14], B[12], B[13], B[14]);
        if (d < r * s + c.r) { hits.push({ kind: 'body', label: `${h.name} (${what})`, at: [A[12], A[13], A[14]] }); break; }
      }
      // the head: a ball over the head bone
      const H = P(5);
      const up = 0.1 * s;
      if (Math.hypot(H[12] - c.x, H[13] + up - c.y, H[14] - c.z) < 0.12 * s + c.r && !hits.some((x) => x.label.startsWith(h.name))) {
        hits.push({ kind: 'body', label: `${h.name} (head)`, at: [H[12], H[13] + up, H[14]] });
      }
    }
  }

  // the horse's body, by bone name: [from, to, radius at the first, at the second]
  const HORSE = [['spine1', 'spine3', 0.27, 0.29], ['spine3', 'spine5', 0.29, 0.24], ['neck1', 'neck3', 0.17, 0.13], ['neck3', 'head', 0.13, 0.11]];
  function checkHorses(c, hits) {
    for (const h of L.horses || []) {
      const m = h.mesh;
      if (!shown(m)) continue;
      const bones = m.skeleton.bones;
      const at = (name) => { const b = bones.find((x) => x.name === name); return b ? b.matrixWorld.elements : null; };
      const re = at('spine3');
      if (!re || Math.hypot(re[12] - c.x, re[13] - c.y, re[14] - c.z) > 3.5 + c.r) continue;
      const s = Math.hypot(re[0], re[1], re[2]) || 1;
      for (const [a, b, ra, rb] of HORSE) {
        const A = at(a), B = at(b);
        if (!A || !B) continue;
        // the spine's joints run along his back: the trunk's middle is a quarter of a metre under them
        const drop = a.startsWith('spine') ? 0.25 * s : 0.08 * s;
        const [d, t] = segDist(c.x, c.y, c.z, A[12], A[13] - drop, A[14], B[12], B[13] - drop, B[14]);
        if (d < (ra + (rb - ra) * t) * s + c.r) { hits.push({ kind: 'animal', label: h.name, at: [re[12], re[13], re[14]] }); break; }
      }
    }
  }

  function checkQuads(c, hits) {
    for (const q of L.quads) {
      const m = q.mesh;
      if (!m.count || !shown(m)) continue;
      const arr = m.instanceMatrix.array;
      const w = m.matrixWorld.elements;
      const wid = w[0] === 1 && w[5] === 1 && w[10] === 1 && w[12] === 0 && w[13] === 0 && w[14] === 0;
      for (let i = 0; i < m.count; i++) {
        const o = i * 16;
        const tx = arr[o + 12], ty = arr[o + 13], tz = arr[o + 14];
        let x = tx, y = ty, z = tz;
        if (!wid) {
          x = w[0] * tx + w[4] * ty + w[8] * tz + w[12];
          y = w[1] * tx + w[5] * ty + w[9] * tz + w[13];
          z = w[2] * tx + w[6] * ty + w[10] * tz + w[14];
        }
        if (Math.hypot(x - c.x, y + 1 - c.y, z - c.z) > 3.5 + c.r) continue;
        // the instance's matrix, then the mesh's world matrix
        const M = arr.slice(o, o + 16);
        const tf = (lx, ly, lz) => {
          const ax = M[0] * lx + M[4] * ly + M[8] * lz + M[12];
          const ay = M[1] * lx + M[5] * ly + M[9] * lz + M[13];
          const az = M[2] * lx + M[6] * ly + M[10] * lz + M[14];
          if (wid) return [ax, ay, az];
          return [w[0] * ax + w[4] * ay + w[8] * az + w[12], w[1] * ax + w[5] * ay + w[9] * az + w[13], w[2] * ax + w[6] * ay + w[10] * az + w[14]];
        };
        const s = Math.hypot(M[0], M[1], M[2]) * (wid ? 1 : Math.hypot(w[0], w[1], w[2]));
        for (const [ax, ay, az, bx, by, bz, ra, rb] of q.parts) {
          const A = tf(ax, ay, az), B = tf(bx, by, bz);
          const [d, t] = segDist(c.x, c.y, c.z, A[0], A[1], A[2], B[0], B[1], B[2]);
          if (d < (ra + (rb - ra) * t) * s + c.r) { hits.push({ kind: 'animal', label: q.name, at: [x, y, z] }); break; }
        }
      }
    }
  }

  function checkSolids(g, c, hits) {
    const ph = g.physics;
    if (!ph || !ph.world || !ph.ball) return;
    ph.flush();
    ph.ball.radius = c.r;
    const groups = ((0xffff << 16) | SOLID) >>> 0;
    ph.world.intersectionsWithShape({ x: c.x, y: c.y, z: c.z }, IDENTITY, ph.ball, (col) => {
      const e = ph.entries && ph.entries.get(col.handle);
      const group = e ? e.group : 0;
      if (!(group & SOLID)) return true;
      const user = e ? e.ref.user : undefined;
      const shape = SHAPE[col.shape.type] || 'shape';
      const t = col.translation();
      const kind = user === 'flora' ? 'rock' : group & GROUP.DUNGEON ? 'barrow' : 'building';
      const label = user === 'flora' ? 'rock' : group & GROUP.DUNGEON ? `barrow ${shape}` : `prop ${shape}`;
      hits.push({ kind, label, at: [t.x, t.y, t.z] });
      return true;
    }, EXCLUDE_SENSORS, groups);
  }

  // ------------------------------------------------------------ each frame

  function check(g) {
    const cam = g.engine.camera;
    const c = lens(cam);
    L.lastR = c.r;
    if (L.scanAt < 0 || L.frames - L.scanAt >= L.RESCAN) { rescan(g); L.scanAt = L.frames; }
    const fp = g.rig ? g.rig.fp : 0;
    const hits = [];
    checkSolids(g, c, hits);
    checkQuads(c, hits);
    checkHorses(c, hits);
    checkHumans(g, c, fp, hits);
    L.frames++;
    if (fp > 0.5) L.fpFrames++;
    if (g.player && g.player.mounted) L.mountFrames++;
    if (g.director && g.director.dialogue) L.talkFrames++;
    if (!hits.length) return;
    L.bad++;
    for (const h of hits) L.things[h.label] = (L.things[h.label] || 0) + 1;
    if (L.first.length < FIRST) {
      const p = g.player;
      L.first.push({
        frame: window.__media ? window.__media.frame : L.frames,
        t: r3(g.time || 0),
        lens: [r3(c.x), r3(c.y), r3(c.z)],
        r: r3(c.r),
        fp: r3(fp),
        mounted: !!(p && p.mounted),
        talk: !!(g.director && g.director.dialogue),
        inside: hits.map((h) => ({ kind: h.kind, what: h.label, at: h.at.map(r3) })),
      });
    }
  }

  L.install = () => {
    const g = window.__game;
    if (!g) throw new Error('lens: no window.__game');
    if (L.installed) return true;
    const frame = g.frame;
    g.frame = function lensFrame(dt) {
      const out = frame.call(this, dt);
      if (L.on) {
        try { check(g); } catch (e) { L.error = String((e && e.stack) || e); L.on = false; }
      }
      return out;
    };
    L.installed = true;
    L.on = true;
    return true;
  };
  L.reset = () => {
    L.frames = 0; L.bad = 0; L.fpFrames = 0; L.mountFrames = 0; L.talkFrames = 0; L.things = {}; L.first = []; L.scanAt = -1; L.error = '';
    return true;
  };
  L.report = () => ({ frames: L.frames, bad: L.bad, fp: L.fpFrames, mounted: L.mountFrames, talk: L.talkFrames, things: L.things, first: L.first, r: r3(L.lastR), error: L.error || '' });
  /** one check now, outside the frame (the tests use it) */
  L.probe = () => { const hits = []; const g = window.__game; const c = lens(g.engine.camera); rescan(g); checkSolids(g, c, hits); checkQuads(c, hits); checkHorses(c, hits); checkHumans(g, c, g.rig ? g.rig.fp : 0, hits); return { lens: [c.x, c.y, c.z, c.r], hits }; };
})();
