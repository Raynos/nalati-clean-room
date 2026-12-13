// The stretch watch (QA A1, 2026-12-13): each frame, no skinned body's bones
// spread or shrink. A page script with no imports, like the lens assert
// (tools/gate/lens/assert.js): it reaches the game only through window.__game
// and adds nothing to it but a wrapper round game.frame, so the same file goes
// into the gate's scenarios (tools/gate/stretch.mjs), the bot's runs
// (tools/bot/run.mjs) and so the swarm's.
//
//   window.__stretch.install()   wrap __game.frame; every frame after it is checked
//   window.__stretch.reset()     forget what was seen
//   window.__stretch.report()    { frames, bad, worst, things: {label: frames}, first: [...] }
//
// What it measures: each bone's head against its parent's, as a share of the
// same length at rest, over the whole skeleton's median share (so a body drawn
// bigger or smaller, by its mesh or its root bone, is not a stretch). A bone
// over LIMIT times, or under 1 / LIMIT, is a stretched body: a skinned mesh
// exploding (a scale, a NaN, a pose carried from another body) draws its
// triangles across the field, and this is that. A NaN is always caught.
//   - every SkinnedMesh drawn (people, beasts with bodies, the player's horse):
//     rest from its skeleton's boneInverses, posed from its bones' world places
//     taken into the mesh's bind space.
//   - the herds' horses solved near the lens (src/actors/horse-herd.ts), which
//     are instanced and drawn from a texture, not SkinnedMesh: the herd calls
//     window.__stretchHorse(body, slot) with each one's posed skeleton, and
//     that is measured the same way, from the body's own rest heads.
// Left out: bones under MIN m at rest (a finger's knuckle, a helper on its
// joint), the joints made to slide (a horse's shoulder blade glides on his
// ribs, scapula_*; a beast's blade and the fore leg's top joint below it
// slide fore and aft with its foot, blade_* and upper_f_*), and the bones hung from the skeleton's top bone (a
// person's hips, which come down to the ground as he sits).
(() => {
  if (window.__stretch) return;

  const LIMIT = 1.3;
  const MIN = 0.03;
  const GLIDE = /^(scapula|blade|upper_f)_/i;
  const FIRST = 30;
  const RESCAN = 30;

  const S = {
    on: false,
    installed: false,
    frames: 0,
    bad: 0,
    worst: 1,
    worstAt: null,
    things: {},
    first: [],
    meshes: [],
    scanAt: -1,
    /** this frame's offenders, from the herd's hook and the meshes */
    now: [],
    error: '',
    /** herd horses measured through the hook */
    herd: 0,
  };
  window.__stretch = S;

  const r2 = (v) => Math.round(v * 100) / 100;

  /** the inverse of an affine 4x4 (column-major elements), applied to the origin: where the bone's head was at rest */
  function restHead(e) {
    const a = e[0], b = e[4], c = e[8], d = e[1], f = e[5], g = e[9], h = e[2], i = e[6], k = e[10];
    const A = f * k - g * i, B = -(d * k - g * h), C = d * i - f * h;
    const det = a * A + b * B + c * C;
    if (!det) return [0, 0, 0];
    const inv = [
      A / det, -(b * k - c * i) / det, (b * g - c * f) / det,
      B / det, (a * k - c * h) / det, -(a * g - c * d) / det,
      C / det, -(a * i - b * h) / det, (a * f - b * d) / det,
    ];
    const tx = e[12], ty = e[13], tz = e[14];
    return [
      -(inv[0] * tx + inv[1] * ty + inv[2] * tz),
      -(inv[3] * tx + inv[4] * ty + inv[5] * tz),
      -(inv[6] * tx + inv[7] * ty + inv[8] * tz),
    ];
  }

  /** the pairs (bone, parent, rest length) of a skeleton worth measuring */
  function pairsOf(bones, rest) {
    const at = new Map(bones.map((b, i) => [b, i]));
    const pairs = [];
    for (let i = 0; i < bones.length; i++) {
      const p = at.get(bones[i].parent);
      // (a bone hung from the skeleton's top bone is placed, not grown: a person's hips come down to the ground as he
      // sits or lies, by moving off the root)
      if (p === undefined || !bones[p].parent || !bones[p].parent.isBone || GLIDE.test(bones[i].name || '')) continue;
      const len = Math.hypot(rest[i][0] - rest[p][0], rest[i][1] - rest[p][1], rest[i][2] - rest[p][2]);
      if (len >= MIN) pairs.push([i, p, len]);
    }
    return pairs;
  }

  const median = (xs) => {
    const s = xs.slice().sort((a, b) => a - b);
    return s.length ? s[s.length >> 1] : 1;
  };

  /**
   * One skeleton's worst bone: heads[i] = [x, y, z] posed, in any frame that only moves, turns and scales the whole.
   * Pushes an offender into S.now. Returns its worst share (as a stretch: over 1, or 1 / the share under 1).
   */
  function measure(label, bones, heads, pairs) {
    const ratio = new Array(pairs.length);
    let nan = -1;
    for (let j = 0; j < pairs.length; j++) {
      const [i, p, len] = pairs[j];
      const a = heads[i], b = heads[p];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / len;
      if (!Number.isFinite(d)) { nan = j; ratio[j] = 1; } else ratio[j] = d;
    }
    const m = median(ratio) || 1;
    let worst = 1, wj = -1;
    for (let j = 0; j < pairs.length; j++) {
      const r = ratio[j] / m, s = r >= 1 ? r : 1 / Math.max(r, 1e-6);
      if (s > worst) { worst = s; wj = j; }
    }
    if (nan >= 0) { worst = Infinity; wj = nan; }
    if (worst > LIMIT) {
      const [i, p] = pairs[wj];
      S.now.push({ what: label, bone: bones[i].name || String(i), from: bones[p].name || String(p), share: nan >= 0 ? 'NaN' : r2(ratio[wj] / m), scale: r2(m) });
    }
    return worst;
  }

  // ------------------------------------------------------------ skinned meshes

  function labelOf(o) {
    for (let p = o; p; p = p.parent) if (p.name) return p.name;
    return 'skinned';
  }

  function shown(o) {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  function rescan(g) {
    const meshes = [];
    const old = new Map(S.meshes.map((m) => [m.mesh, m]));
    g.engine.scene.traverse((o) => {
      if (!o.isSkinnedMesh || !o.skeleton) return;
      const had = old.get(o);
      if (had && had.skeleton === o.skeleton) { meshes.push(had); return; }
      const bones = o.skeleton.bones;
      const rest = o.skeleton.boneInverses.map((m) => restHead(m.elements));
      meshes.push({ mesh: o, skeleton: o.skeleton, bones, pairs: pairsOf(bones, rest), label: labelOf(o) });
    });
    S.meshes = meshes;
  }

  /** a skinned mesh: its bones' world places into its bind space (the skinning's own frame) */
  function checkMesh(m) {
    const o = m.mesh;
    if (!o.parent || !shown(o) || !m.pairs.length) return 1;
    const B = o.bindMatrixInverse.elements;
    const heads = m.bones.map((b) => {
      const e = b.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
      return [B[0] * x + B[4] * y + B[8] * z + B[12], B[1] * x + B[5] * y + B[9] * z + B[13], B[2] * x + B[6] * y + B[10] * z + B[14]];
    });
    return measure(m.label, m.bones, heads, m.pairs);
  }

  // ------------------------------------------------------------ the herds' solved horses

  const horsePairs = new WeakMap();
  /** called by src/actors/horse-herd.ts for each horse it solves near the lens, his skeleton just posed */
  window.__stretchHorse = (body, slot) => {
    if (!S.on) return;
    try {
      let pairs = horsePairs.get(body);
      if (!pairs) {
        pairs = pairsOf(body.bones, body.rest.map((v) => [v.x, v.y, v.z]));
        horsePairs.set(body, pairs);
      }
      const heads = body.bones.map((b) => { const e = b.matrixWorld.elements; return [e[12], e[13], e[14]]; });
      S.herd++;
      const w = measure('herd horse ' + slot, body.bones, heads, pairs);
      if (w > S.frameWorst) S.frameWorst = w;
    } catch (e) {
      S.error = S.error || String(e && e.stack || e);
    }
  };

  // ------------------------------------------------------------ each frame

  S.frameWorst = 1;
  function check(g) {
    if (S.scanAt < 0 || S.frames - S.scanAt >= RESCAN) { rescan(g); S.scanAt = S.frames; }
    let worst = S.frameWorst;
    for (const m of S.meshes) {
      const w = checkMesh(m);
      if (w > worst) worst = w;
    }
    S.frames++;
    if (worst > S.worst) { S.worst = worst; S.worstAt = { frame: S.frames, now: S.now.slice(0, 4) }; }
    if (S.now.length) {
      S.bad++;
      const seen = new Set();
      for (const n of S.now) {
        if (seen.has(n.what)) continue;
        seen.add(n.what);
        S.things[n.what] = (S.things[n.what] || 0) + 1;
      }
      if (S.first.length < FIRST) S.first.push({ frame: S.frames, t: window.__media ? window.__media.frame : undefined, now: S.now.slice(0, 4) });
    }
    S.now = [];
    S.frameWorst = 1;
  }

  S.install = () => {
    const g = window.__game;
    if (!g || !g.engine) return false;
    if (S.installed) { S.on = true; return true; }
    const frame = g.frame;
    g.frame = function stretchFrame(dt) {
      const r = frame.call(this, dt);
      if (S.on) {
        try { check(g); } catch (e) { S.error = S.error || String(e && e.stack || e); }
      }
      return r;
    };
    S.installed = true;
    S.on = true;
    return true;
  };

  S.reset = () => {
    S.frames = 0; S.bad = 0; S.worst = 1; S.worstAt = null; S.things = {}; S.first = []; S.now = []; S.frameWorst = 1; S.scanAt = -1; S.error = ''; S.herd = 0;
  };

  S.report = () => ({
    frames: S.frames, bad: S.bad, worst: S.worst === Infinity ? 'NaN' : r2(S.worst), limit: LIMIT,
    worstAt: S.worstAt, things: S.things, first: S.first.slice(0, 10), meshes: S.meshes.length, herd: S.herd, error: S.error,
  });
})();
