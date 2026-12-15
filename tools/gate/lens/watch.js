// The lens watch (clip QA C, 2026-12-13; Gate 4's B26, 2026-12-14): each frame,
// the camera's near plane is in nothing drawn. A page script with no imports,
// like the bodies watch (tools/gate/bodies/watch.js): it reaches the game only
// through window.__game and adds nothing to it but a wrapper round game.frame,
// so the same file goes into the bot's runs (tools/bot/run.mjs) and the swarm's.
//
//   window.__lensWatch.install()   wrap __game.frame; every frame after it is checked
//   window.__lensWatch.reset()     forget what was seen
//   window.__lensWatch.report()    { frames, bad, worst, worstAt, things: {what: frames}, first: [...],
//                                    modes, worstBy, cells } (below)
//   window.__lensWatch.probe()     one check now, outside the frame: { lens, below, mode, hits }
//
// Where and why, for each bad frame (2026-12-14):
//   mode     what the lens was doing: follow, fp, aim, wheel, puzzle, photo, a
//            staged shot by name (talk, vista, eagle, title, fall, else cine);
//            "barrow " before it in a room under ground. On every frame in
//            `first` and `worstBy`; `modes` counts the bad frames by it.
//   worstBy  per kind (a key of `things`): its 5 worst frames, deepest first,
//            each { frame, t (page s), gt (game s), depth (m the near plane's
//            ball reaches past the thing; for land, how far under it; null
//            where not measured), name (the drawn thing's or a body's own
//            name, else the kind), mode, lens, rider, mounted, at }.
//   cells    per kind: the 20 10 m cells with the most bad frames, as
//            { x, z, n }, the cell from x to x+10 and z to z+10.
//   worst    the deepest under the land only, as before.
//
// The lens is the camera's position with its near plane: a ball round it that
// reaches the near plane's corners (as tools/gate/lens/assert.js has it). It is
// in a thing when that ball overlaps it:
//   - the land: the terrain heightfield (physics group TERRAIN), or the lens
//     under it outright (a ball wholly under the ground touches no triangle);
//   - a tree's trunk (group TRUNK).
// and it is against a thing drawn when a triangle of it comes within CLEAR of
// that ball, which is a third of a phone's picture filled by one surface:
//   - anything built and drawn that holds still: a flag, a banner and its pole,
//     an awning, a tent, a yurt, a standing stone, a tree's crown, the barrow's
//     pillars and walls (Gate 4 B26 met each of these, none of which has a
//     collider of its own or one as big as it is drawn), tested by its triangles
//     where they are drawn at rest;
//   - a body: the rider's own head and shoulders, another rider's, a person's,
//     by the bones (the torso, the neck and a ball over the head, as the lens
//     assert has them; the rider's own body is left out in first person).
// Left out as no fault of the lens: the sky, the grass, bushes, water, the
// land's own mesh (the heightfield is tested instead), anything see-through
// (smoke, light, a ring on the ground), animals (the lens assert keeps them),
// and a drawn thing smaller than SMALL (a flower, a tuft, a pebble). And what
// the thing's own shader does not draw where the lens is (2026-12-14): a
// tree's leaves within 1.2 m and its wood within 0.35 m, dissolved to 0.8 m
// (src/world/trees.ts treeHole), so nothing of a tree within HOLE_WOOD; and a
// body while uNearFade is up (the riding camera: not first person, not a
// staged shot), which dissolves it within 0.5 m (1.15 m for the V1 figure).
// The rider's own body is the cast's, built in Blender (src/play/cast.ts
// worn), and is named the rider and left out in first person.
// Below ground (the barrow: the rider in a room, or the steppe put away) the
// land, the steppe's trunks and everything the world draws on it are over the
// lens by design and are left out: there the lens is tested against the
// room's own solids (physics GROUP.DUNGEON, `room solid`), what the barrow
// draws, and bodies.
(() => {
  if (window.__lensWatch) return;

  const TERRAIN = 1;
  const TRUNK = 64;
  const EXCLUDE_SENSORS = 8;
  const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
  const FIRST = 30;
  /** m past the near plane's ball within which a drawn surface counts as against the lens */
  const CLEAR = 0.2;
  /** a drawn thing whose ball is smaller than this (m) is ground cover, not something the lens can be in */
  const SMALL = 0.6;
  /** m from the lens inside which a tree's shader leaves its wood (and its leaves, to 1.2 m) undrawn or dissolved */
  const HOLE_WOOD = 0.8;
  /** frames between walks of the scene for what is drawn */
  const RESCAN = 60;
  /** the barrow's own colliders (physics GROUP.DUNGEON) */
  const DUNGEON = 16;
  /** per kind of thing: the worst frames kept, and the cells (CELL m square) counted, the most reported */
  const WORST = 5;
  const CELL = 10;
  const CELLS = 20;
  /** the game's staged lenses, by the field that holds each (src/play/game.ts), and what each is called here */
  const CINES = [['talkCam', 'talk'], ['vistaCam', 'vista'], ['eagleCam', 'eagle'], ['titleCam', 'title'], ['fallCam', 'fall']];

  const W = { on: false, installed: false, frames: 0, bad: 0, worst: 0, worstAt: null, things: {}, first: [], error: '', r: 0, CLEAR, scanAt: -1, drawn: [], humans: [], surface: new Set(), worstBy: {}, cells: {}, modes: {} };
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
    return { x: e[12], y: e[13], z: e[14], r: cam.near * Math.sqrt(1 + hh * hh + hw * hw), f: [-e[8], -e[9], -e[10]] };
  }

  function shown(o) {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  // ------------------------------------------------------------ what is drawn

  /** the owners of the scene's parts, by name: the world's (world.props) and the game's (game.view) */
  function owners(g) {
    const out = new Map();
    const put = (o, name) => { if (o && o.isObject3D && !out.has(o)) out.set(o, name); };
    for (const [k, v] of Object.entries(g.world || {})) if (v && typeof v === 'object') { put(v.group, k); put(v.mesh, k); put(v.backdrop, k); put(v.root, k); W.surface.add(k); }
    for (const [k, v] of Object.entries(g)) if (v && typeof v === 'object' && !v.isObject3D && k !== 'world' && k !== 'engine') { put(v.group, k); put(v.root, k); put(v.mesh, k); }
    return out;
  }
  const NOT_THINGS = new Set(['sky', 'terrain', 'grass', 'water', 'bushes']);
  /** a drawn thing's own name: its own, or its nearest named parent's ('' if none is named) */
  function nameOf(o) {
    for (let p = o; p && !p.isScene; p = p.parent) if (p.name) return p.name;
    return '';
  }
  /** who a body is: the rider, a person of the camp by id, the fight's nearest enemy by kind, else what owns it */
  function whoIs(G, h, x, z) {
    if (h.own) return 'rider';
    if (h.tag) return h.tag;
    const ps = G.people && G.people.list;
    if (ps) for (const p of ps) if (p.human && p.human.mesh === h.mesh) return 'person ' + p.id;
    const as = G.combat && G.combat.enc && G.combat.enc.actors;
    let best = null, bd = 1.5;
    if (as) for (const a of as) { const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; best = a; } }
    if (best) return 'enemy ' + ((best.def && (best.def.id || best.def.kind)) || best.id);
    return h.owner;
  }

  function rescan(g) {
    const own = owners(g);
    const drawn = [];
    const humans = [];
    // the bodies the cast dresses (src/play/cast.ts): the rider's own, built in Blender, which follows the game's V1
    // figure and is drawn in its place, and each member's, by name
    const cast = new Map();
    const C = g.cast;
    if (C && C.worn && C.worn.body && C.worn.body.root) C.worn.body.root.traverse((o) => cast.set(o, 'rider'));
    if (C && Array.isArray(C.members)) for (const m of C.members) if (m && m.body && m.body.root) m.body.root.traverse((o) => { if (!cast.has(o)) cast.set(o, `${m.kind || 'cast'} ${m.name || ''}`.trim()); });
    const walk = (o, owner) => {
      const name = own.get(o) || owner;
      if (NOT_THINGS.has(name)) return;
      if (o.isSkinnedMesh) {
        const tag = cast.get(o) || '';
        // a body's own shader dissolves it near the lens while uNearFade is up (not in first person, not in a staged
        // shot): within 0.5 m (figure-material.ts, body-material.ts) or 1.15 m (the V1 figure's NEARFADE) it is gone
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        const fs = mat && typeof mat.fragmentShader === 'string' ? mat.fragmentShader : '';
        const fades = !!(mat && mat.uniforms && mat.uniforms.uNearFade && fs.includes('uNearFade') && (!fs.includes('#ifdef NEARFADE') || (mat.defines && mat.defines.NEARFADE)));
        if (o.skeleton && o.skeleton.bones.length >= 18 && !o.userData.horse) humans.push({ mesh: o, own: tag === 'rider' || !!(g.player && g.player.human && g.player.human.mesh === o), tag, owner: name || 'scene', fades });
      } else if (o.isMesh && o.geometry && o.geometry.attributes.position) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const clear = mats.every((m) => !m || m.transparent || m.visible === false || m.depthWrite === false || m.colorWrite === false);
        const beast = o.userData.horseParts || mats.some((m) => m && m.uniforms && m.uniforms.uNeckBase);
        if (!clear && !beast) {
          const geo = o.geometry;
          if (!geo.boundingSphere) geo.computeBoundingSphere();
          // a tree's own shader (src/world/trees.ts treeHole) does not draw its leaves within 1.2 m of the lens
          // (a spruce's 1.6) nor its wood within 0.35 m, and dissolves the wood to 0.8 m
          const holed = mats.some((m) => m && typeof m.fragmentShader === 'string' && m.fragmentShader.includes('treeHole('));
          drawn.push({ mesh: o, owner: name || 'scene', name: nameOf(o) || name || 'scene', holed });
        }
      }
      for (const c of o.children) walk(c, name);
    };
    walk(g.engine.scene, '');
    W.drawn = drawn;
    W.humans = humans;
  }

  const _m = new Float64Array(16);
  /** out = a * b (column-major 4x4) */
  function mul(a, b, out) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return out;
  }

  /** distance from p to the triangle abc (Ericson's closest point) */
  function triDist(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
    const apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    let qx, qy, qz;
    if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; } else {
      const bpx = px - bx, bpy = py - by, bpz = pz - bz;
      const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; } else {
        const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qy = ay + aby * v; qz = az + abz * v; } else {
          const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
          const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
          if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; } else {
            const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qy = ay + acy * w; qz = az + acz * w; } else {
              const va = d3 * d6 - d5 * d4;
              if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); qx = bx + (cx - bx) * w; qy = by + (cy - by) * w; qz = bz + (cz - bz) * w; } else {
                const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
                qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w;
              }
            }
          }
        }
      }
    }
    _q[0] = qx; _q[1] = qy; _q[2] = qz;
    return Math.hypot(px - qx, py - qy, pz - qz);
  }
  /** the closest point triDist found */
  const _q = [0, 0, 0];

  /** the closest point of what nearTri found nearest */
  const _near = [0, 0, 0];
  /**
   * The nearest triangle of a geometry under matrix M to the lens p, if any is within reach (else Infinity). Past
   * the near plane's ball only what lies ahead of the lens counts (p.f, its forward): a surface behind it is not seen.
   */
  function nearTri(geo, M, p, reach) {
    const pos = geo.attributes.position;
    const a = pos.array, st = pos.isInterleavedBufferAttribute ? pos.data.stride : 3, off = pos.isInterleavedBufferAttribute ? pos.offset : 0;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : pos.count;
    const s = (geo.drawRange && geo.drawRange.start) || 0;
    const e = Math.min(n, s + ((geo.drawRange && Number.isFinite(geo.drawRange.count)) ? geo.drawRange.count : n));
    // the lens into the geometry's frame is a matrix inverse; the triangles out of it are three products each, and a
    // box round the lens in world space throws out nearly all of them before any distance is taken
    const lo0 = p.x - reach, hi0 = p.x + reach, lo1 = p.y - reach, hi1 = p.y + reach, lo2 = p.z - reach, hi2 = p.z + reach;
    const v = new Float64Array(9);
    let best = Infinity;
    for (let i = s; i + 2 < e; i += 3) {
      for (let k = 0; k < 3; k++) {
        const j = (idx ? idx[i + k] : i + k) * st + off;
        const x = a[j], y = a[j + 1], z = a[j + 2];
        v[k * 3] = M[0] * x + M[4] * y + M[8] * z + M[12];
        v[k * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13];
        v[k * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      }
      if (Math.max(v[0], v[3], v[6]) < lo0 || Math.min(v[0], v[3], v[6]) > hi0) continue;
      if (Math.max(v[1], v[4], v[7]) < lo1 || Math.min(v[1], v[4], v[7]) > hi1) continue;
      if (Math.max(v[2], v[5], v[8]) < lo2 || Math.min(v[2], v[5], v[8]) > hi2) continue;
      const d = triDist(p.x, p.y, p.z, v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8]);
      if (d >= best) continue;
      if (d > p.r && p.f && (_q[0] - p.x) * p.f[0] + (_q[1] - p.y) * p.f[1] + (_q[2] - p.z) * p.f[2] < 0) continue;
      best = d;
      _near[0] = _q[0]; _near[1] = _q[1]; _near[2] = _q[2];
    }
    return best;
  }

  /** the drawn things within reach of the lens: [{ what, name, d, depth, at }]; under ground, the surface's are left out */
  function checkDrawn(c, hits, under = false) {
    const reach = c.r + CLEAR;
    for (const it of W.drawn) {
      const m = it.mesh;
      if (under && W.surface.has(it.owner)) continue;
      if (!shown(m)) continue;
      const geo = m.geometry;
      const bs = geo.boundingSphere;
      if (!bs) continue;
      const w = m.matrixWorld.elements;
      const ws = Math.max(Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6]), Math.hypot(w[8], w[9], w[10]));
      const one = (M, s) => {
        const cx = M[0] * bs.center.x + M[4] * bs.center.y + M[8] * bs.center.z + M[12];
        const cy = M[1] * bs.center.x + M[5] * bs.center.y + M[9] * bs.center.z + M[13];
        const cz = M[2] * bs.center.x + M[6] * bs.center.y + M[10] * bs.center.z + M[14];
        const R = bs.radius * s;
        if (R < SMALL) return;
        if (Math.hypot(cx - c.x, cy - c.y, cz - c.z) > R + reach) return;
        const d = nearTri(geo, M, c, reach);
        // what a tree's shader does not draw there is nothing the lens is in
        if (d < reach && !(it.holed && d < HOLE_WOOD)) hits.push({ what: it.owner, name: it.name, d: r2(d - c.r), depth: r2(c.r - d), at: _near.map(r2), tris: ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) | 0 });
      };
      if (m.isInstancedMesh) {
        const arr = m.instanceMatrix.array;
        for (let i = 0; i < m.count; i++) {
          const I = arr.subarray(i * 16, i * 16 + 16);
          const si = Math.max(Math.hypot(I[0], I[1], I[2]), Math.hypot(I[4], I[5], I[6]), Math.hypot(I[8], I[9], I[10]));
          // a cheap reject on the instance's middle before the product of the two matrices
          const tx = w[0] * I[12] + w[4] * I[13] + w[8] * I[14] + w[12], ty = w[1] * I[12] + w[5] * I[13] + w[9] * I[14] + w[13], tz = w[2] * I[12] + w[6] * I[13] + w[10] * I[14] + w[14];
          const R = (bs.radius + Math.hypot(bs.center.x, bs.center.y, bs.center.z)) * si * ws;
          if (Math.hypot(tx - c.x, ty - c.y, tz - c.z) > R + reach) continue;
          one(mul(w, I, _m), si * ws);
        }
      } else one(w, ws);
    }
  }

  // bones (src/actors/humanoid.ts BONE): hips 1, chest 3, neck 4, head 5
  const HUMAN = [[1, 3, 0.15, 'torso'], [3, 4, 0.13, 'shoulders'], [4, 5, 0.06, 'neck']];
  function checkHumans(g, c, hits) {
    const fp = g.rig ? g.rig.fp || 0 : 0;
    for (const h of W.humans) {
      const m = h.mesh;
      if ((h.own && fp > 0.5) || !shown(m)) continue;
      // dissolved where the lens is, by its own shader: more of it not drawn there than drawn
      if (h.fades) { const u = (Array.isArray(m.material) ? m.material[0] : m.material).uniforms.uNearFade; if (u && u.value >= 0.5) continue; }
      const bones = m.skeleton.bones;
      const re = bones[0].matrixWorld.elements;
      if (Math.hypot(re[12] - c.x, re[13] + 1 - c.y, re[14] - c.z) > 2.6 + c.r + CLEAR) continue;
      const s = Math.hypot(re[0], re[1], re[2]) || 1;
      const name = h.own ? 'the rider' : 'a body';
      const P = (i) => bones[i].matrixWorld.elements;
      const H = P(5);
      // the head: a ball over the head bone, as big as the hat
      const dh = Math.hypot(H[12] - c.x, H[13] + 0.1 * s - c.y, H[14] - c.z);
      if (dh < 0.16 * s + c.r + CLEAR) { hits.push({ what: name + ' (head)', name: whoIs(g, h, re[12], re[14]), depth: r2(0.16 * s + c.r - dh), at: [r2(H[12]), r2(H[13]), r2(H[14])] }); continue; }
      for (const [a, b, r, what] of HUMAN) {
        const A = P(a), B = P(b);
        const dx = B[12] - A[12], dy = B[13] - A[13], dz = B[14] - A[14];
        const L2 = dx * dx + dy * dy + dz * dz;
        let t = L2 > 1e-12 ? ((c.x - A[12]) * dx + (c.y - A[13]) * dy + (c.z - A[14]) * dz) / L2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(A[12] + dx * t - c.x, A[13] + dy * t - c.y, A[14] + dz * t - c.z);
        if (d < r * s + c.r + CLEAR) { hits.push({ what: `${name} (${what})`, name: whoIs(g, h, re[12], re[14]), depth: r2(r * s + c.r - d), at: [r2(A[12]), r2(A[13]), r2(A[14])] }); break; }
      }
    }
  }

  // ------------------------------------------------------------ each frame

  function look(G) {
    const ph = G && G.physics;
    const cam = G && G.engine && G.engine.camera;
    if (!ph || !ph.world || !ph.ball || !cam) return null;
    const c = lens(cam);
    W.r = c.r;
    const below = under(G);
    const hits = [];
    // under the land outright: by how much the ball's bottom is below the heightfield under it
    if (!below && typeof ph.terrainHeightAt === 'function') {
      const h = ph.terrainHeightAt(c.x, c.z);
      if (Number.isFinite(h) && c.y - c.r < h) hits.push({ what: 'land', name: 'land', depth: r2(h - (c.y - c.r)) });
    }
    ph.flush();
    ph.ball.radius = c.r;
    // above ground the land and the trunks; in a room under it only the room's own solids (the land and the
    // steppe's trunks are over it by design)
    const groups = ((0xffff << 16) | (below ? DUNGEON : TRUNK | TERRAIN)) >>> 0;
    ph.world.intersectionsWithShape({ x: c.x, y: c.y, z: c.z }, IDENTITY, ph.ball, (col) => {
      const e = ph.entries && ph.entries.get(col.handle);
      const group = e ? e.group : 0;
      const t = col.translation();
      if (group & TRUNK) {
        const R = col.shape && col.shape.radius;
        hits.push({ what: 'trunk', name: 'trunk', depth: R ? r2(R + c.r - Math.hypot(t.x - c.x, t.z - c.z)) : null, at: [r2(t.x), r2(t.z)] });
      } else if (group & DUNGEON) hits.push({ what: 'room solid', name: G.player.room || 'room', at: [r2(t.x), r2(t.y), r2(t.z)] });
      else if (group & TERRAIN && !hits.some((h) => h.what === 'land')) hits.push({ what: 'land', name: 'land', depth: 0 });
      return true;
    }, EXCLUDE_SENSORS, groups);
    // a staged shot (a talk, a cut) that puts the lens where it wants is still a lens: it is held to the same
    if (W.scanAt < 0 || W.frames - W.scanAt >= RESCAN) { rescan(G); W.scanAt = W.frames; }
    checkDrawn(c, hits, below);
    checkHumans(G, c, hits);
    return { c, hits, below };
  }

  /** in a room under the land (the barrow): the rider is in one, or the steppe is put away */
  function under(G) {
    return !!((G.player && (G.player.room || '') !== '') || (G.world && G.world.surfaceOn === false));
  }

  /**
   * What the lens is doing: wheel (the weapon wheel open), a staged shot by name (talk, vista, eagle, title, fall,
   * else cine), puzzle (at a puzzle's part), fp (first person), aim (over the shoulder), else follow; `barrow ` before
   * it under ground.
   */
  function modeOf(G, below) {
    const rig = G.rig || {};
    let m = 'follow';
    if (typeof G.wheelT === 'number' && G.wheelT >= 0) m = 'wheel';
    else if (rig.cine && (rig.cineW || 0) > 0.5) {
      m = 'cine';
      for (const [k, n] of CINES) if (G[k] && G[k] === rig.cine) m = n;
    } else if (G.photo && G.photo.active) m = 'photo';
    else if (G.puzzles && typeof G.puzzles.near === 'function' && G.puzzles.near()) m = 'puzzle';
    else if ((rig.fp || 0) > 0.5) m = 'fp';
    else if ((rig.shoulder || 0) > 0.5) m = 'aim';
    return below ? 'barrow ' + m : m;
  }

  function check() {
    const G = window.__game;
    const got = look(G);
    if (!got || !got.hits.length) return;
    const { c, hits, below } = got;
    W.bad++;
    const rig = G.rig;
    const p = G.player && G.player.pos;
    const mode = modeOf(G, below);
    W.modes[mode] = (W.modes[mode] || 0) + 1;
    const lensAt = [r2(c.x), r2(c.y), r2(c.z)];
    const rider = p ? [r2(p.x), r2(p.y), r2(p.z)] : null;
    const t = r2(performance.now() / 1000);
    const gt = typeof G.time === 'number' ? r2(G.time) : null;
    const cell = Math.floor(c.x / CELL) * CELL + ',' + Math.floor(c.z / CELL) * CELL;
    const seen = new Set();
    for (const h of hits) {
      if ((h.what === 'land') && (h.depth || 0) > W.worst) {
        W.worst = h.depth;
        W.worstAt = { frame: W.frames, lens: lensAt, mode };
      }
      if (seen.has(h.what)) continue;
      seen.add(h.what);
      W.things[h.what] = (W.things[h.what] || 0) + 1;
      // the kind's worst frames, deepest first (one record a frame: its deepest hit of that kind)
      const deep = hits.filter((x) => x.what === h.what).reduce((a, x) => ((x.depth ?? -1) > (a.depth ?? -1) ? x : a));
      const list = (W.worstBy[h.what] = W.worstBy[h.what] || []);
      const dv = deep.depth ?? -1;
      if (list.length < WORST || dv > (list[list.length - 1].depth ?? -1)) {
        list.push({ frame: W.frames, t, gt, depth: deep.depth ?? null, name: deep.name || h.what, mode, lens: lensAt, rider, mounted: !!(G.player && G.player.mounted), at: deep.at || null });
        list.sort((a, b) => (b.depth ?? -1) - (a.depth ?? -1));
        if (list.length > WORST) list.length = WORST;
      }
      const cells = (W.cells[h.what] = W.cells[h.what] || new Map());
      cells.set(cell, (cells.get(cell) || 0) + 1);
    }
    if (W.first.length < FIRST) {
      W.first.push({
        frame: W.frames, t, gt, mode, lens: lensAt, r: r2(c.r),
        rider, yaw: rig ? r2(rig.yaw || 0) : 0, pitch: rig ? r2(rig.pitch || 0) : 0,
        mounted: !!(G.player && G.player.mounted), fp: rig ? r2(rig.fp || 0) : 0, cine: rig ? r2(rig.cineW || 0) : 0, inside: hits.slice(0, 4),
      });
    }
  }

  /** per kind, the CELLS cells (CELL m squares, named by their least x and z) with the most frames */
  function topCells() {
    const out = {};
    for (const [k, m] of Object.entries(W.cells)) {
      out[k] = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, CELLS).map(([key, n]) => { const [x, z] = key.split(',').map(Number); return { x, z, n }; });
    }
    return out;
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
    W.frames = 0; W.bad = 0; W.worst = 0; W.worstAt = null; W.things = {}; W.first = []; W.error = ''; W.scanAt = -1;
    W.worstBy = {}; W.cells = {}; W.modes = {};
  };
  W.report = () => ({
    frames: W.frames, bad: W.bad, worst: W.worst, worstAt: W.worstAt, things: W.things, first: W.first, error: W.error, r: r2(W.r),
    modes: W.modes, worstBy: W.worstBy, cells: topCells(),
  });
  W.probe = () => {
    W.scanAt = -1;
    const G = window.__game;
    const got = look(G);
    return got ? { lens: [r2(got.c.x), r2(got.c.y), r2(got.c.z), r2(got.c.r)], below: got.below, mode: modeOf(G, got.below), hits: got.hits } : null;
  };
  /** one frame's check now, as the frame runs it (its test, tools/gate/lens/watch-test.mjs) */
  W.checkNow = () => check();
  /** what is drawn within `reach` m of a point (finding a thing the watch named) */
  W.near = (x, y, z, reach) => { rescan(window.__game); const hits = []; checkDrawn({ x, y, z, r: reach - CLEAR }, hits); return hits; };
})();
