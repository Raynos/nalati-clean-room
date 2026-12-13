// The noticing recorder's page side (order 1.5). Put into the page after the
// media kit's init.js and the replay's page.js (tools/replay/page.js), with
// `window.__NOTICE_OPTS = { sights, markers }` in front. It reaches the game
// only through window.__game, so it runs on the control as on the build.
//
// While a recorded ride plays, it writes down each thing a rider could notice
// the first time it comes into view, with the time. The rule (docs/FEEL.md,
// "Noticing on the River Road", says it in words):
//
//   What counts, read off the game's own lists each check:
//     find      a pickup the game is showing (director.pickups, shown and not
//               taken): hoard (V1's cache), ribbon, petroglyph, lamb, feather,
//               snow lotus
//     view      a vista point (director.interactables of kind 'vista'), and a
//               sight: a named landmark, camp, arena, den or barrow from the
//               layout's POIs (opts.sights) of radius 20 m or less, or the camp
//     creature  a person (people.list, shown); an enemy band (combat.enc.actors,
//               alive, not hidden, on the surface, one entry a spawn group);
//               an animal group (wildlife.groups: sheep, deer, ibex, marmots);
//               the wild herd (riding.herd, active horses); a flock of small
//               birds in the air (birds, flock state flying or landing); the
//               marsh herons
//     call      a sound from the world that a rider would turn his head for
//               (a howl, a far whinny, a bleat, a bark, a whistle, a roar, a
//               horn, a wail, thunder), from within its hearing range; and a
//               happening starting (happenings.last)
//   In view: every check (every 5 frames) each thing is tested at its foot
//   (each member of a group; up to 16 members, spread through it). A thing is
//   in view when, for at least one member:
//     - its middle is on screen: inside 95% of the frame, in front of the lens
//     - it is within its kind's range (KINDS below) of the lens
//     - it stands at least 4 CSS pixels tall on the screen
//     - it is not under cover: a thing lower than 1.5 m standing in tall grass
//       (the surface's tall weight over 0.5) is hidden, as 7.6 has it
//     - it is unoccluded enough: of three rays from the lens to its foot,
//       middle and top, at least two reach it without striking the ground, a
//       building, a rock or a trunk (the physics world's terrain, static and
//       trunk colliders)
//   Noticed: in view on every check for half a second; it is logged at the
//   first check of that run. Each thing is logged once a ride. A call is
//   logged when it sounds, once a kind of call in any 20 seconds.
//
// Test markers (opts.markers) are put in from outside at the start: a post
// (a red pole the game never had, 3 m tall), a sheep (a flock of one added to
// the wildlife sim, and its group), a hoard (one of V1's caches moved to the
// spot, its mesh with it). Each is listed with test: true.
(() => {
  if (window.__notice) return;
  const H = window.__media;
  const O = Object.assign({ every: 5, dwell: 0.5, minPx: 4, sights: [], markers: [] }, window.__NOTICE_OPTS || {});

  /** how far off each kind is picked out, and how tall it stands (metres) */
  const KINDS = {
    hoard: { cls: 'find', range: 60, h: 1.0 },
    ribbon: { cls: 'find', range: 40, h: 0.8 },
    petroglyph: { cls: 'find', range: 50, h: 1.0 },
    lamb: { cls: 'find', range: 40, h: 0.7 },
    feather: { cls: 'find', range: 25, h: 0.4 },
    snow_lotus: { cls: 'find', range: 25, h: 0.4 },
    // order 5.9's two new kinds: a thing for the yurt's wall (a bridle, a pot, a horn cup in the grass), and a tune:
    // a herder's flute heard from a stone he sits on, picked out as far as he is
    wall: { cls: 'find', range: 50, h: 0.6 },
    tune: { cls: 'find', range: 80, h: 1.5 },
    vista: { cls: 'view', range: 220, h: 4 },
    sight: { cls: 'view', range: 250, h: 4 },
    person: { cls: 'creature', range: 80, h: 1.75 },
    enemy: { cls: 'creature', range: 100, h: 1.4 },
    sheep: { cls: 'creature', range: 100, h: 1.0 },
    deer: { cls: 'creature', range: 110, h: 1.4 },
    ibex: { cls: 'creature', range: 120, h: 1.1 },
    marmot: { cls: 'creature', range: 40, h: 0.4 },
    herd: { cls: 'creature', range: 300, h: 1.6 },
    birds: { cls: 'creature', range: 60, h: 1.0 },
    heron: { cls: 'creature', range: 120, h: 1.0 },
    post: { cls: 'view', range: 120, h: 3 },
  };
  /** the world's calls, and how far each is heard (metres) */
  const CALLS = {
    wolf_howl: 250, whinny_far: 200, sheep_bleat: 60, deer_bark: 120, marmot_whistle: 80, leopard_roar: 250,
    leopard_snarl: 60, boar_squeal: 80, wolf_growl: 40, horn_start: 300, ghost_wail: 250, ghost_gallop_far: 300,
    wight_moan: 80, giant_roar: 300, khan_laugh: 300, khan_roar: 300, thunder_far: 1000, lightning_crack: 1000,
    crowd_cheer: 200, eagle_cry: 200,
  };
  const CALL_REPEAT = 20;
  const CRITTER_NAMES = ['sheep', 'deer', 'ibex', 'marmot'];
  const MASK = 1 | 2 | 64; // TERRAIN | STATIC | TRUNK (src/core/physics.ts GROUP)
  const MAX_MEMBERS = 16;

  const N = (window.__notice = {
    started: false, f0: 0, log: [], tests: [], errors: [], checks: 0, why: {},
    result() {
      const end = window.__replay ? window.__replay.frames : H.frame;
      return { why: N.why, f0: N.f0, frames: end - N.f0, seconds: (end - N.f0) / 60, log: N.log, tests: N.tests, errors: N.errors, checks: N.checks, rule: { every: O.every, dwell: O.dwell, minPx: O.minPx, kinds: KINDS, calls: CALLS, callRepeat: CALL_REPEAT } };
    },
  });

  const g = () => window.__game;
  const r1 = (v) => Math.round(v * 10) / 10;
  const t = () => Math.round(((H.frame - N.f0) / 60) * 100) / 100;
  const seen = new Set();
  const run = new Map(); // id -> { since, frame, dist }
  const testIds = new Set();
  const extras = []; // things put in from outside: { id, kind, label, at }
  let v3 = null;

  // ------------------------------------------------------------ the lists

  function* things(G) {
    const D = G.director;
    for (const p of D?.pickups || []) {
      if (!p.shown || p.taken) continue;
      const kind = p.kind === 'cache' ? 'hoard' : p.kind;
      if (KINDS[kind]) yield { id: 'find:' + p.id, kind, label: p.id, at: [[p.x, p.y, p.z]] };
    }
    for (const it of D?.interactables || []) {
      if (it.kind === 'vista' && !it.room) yield { id: 'vista:' + it.ref, kind: 'vista', label: it.ref, at: [[it.x, it.y, it.z]] };
    }
    for (const s of O.sights) yield { id: 'sight:' + s.id, kind: 'sight', label: s.name, at: [[s.x, G.world.ground(s.x, s.z), s.z]] };
    for (const p of G.people?.list || []) {
      if (p.shown === false) continue;
      yield { id: 'person:' + p.id, kind: 'person', label: p.name || p.id, at: [[p.x, p.y, p.z]] };
    }
    const bands = new Map();
    for (const a of G.combat?.enc?.actors || []) {
      if (!a.alive || a.hidden || a.room) continue;
      const k = a.group || 'one' + a.id;
      if (!bands.has(k)) bands.set(k, { id: 'enemy:' + k, kind: 'enemy', label: (a.def?.name || a.def?.id || 'enemy'), n: 0, at: [] });
      const b = bands.get(k);
      b.n++;
      if (b.at.length < MAX_MEMBERS) b.at.push([a.x, a.y, a.z]);
    }
    for (const b of bands.values()) { if (b.n > 1) b.label += ' x' + b.n; yield b; }
    const W = G.wildlife;
    if (W) {
      const C = W.critters;
      for (let gi = 0; gi < W.groups.length; gi++) {
        const gr = W.groups[gi];
        const kind = CRITTER_NAMES[gr.kind] || 'sheep';
        const at = [];
        const step = Math.max(1, Math.ceil(gr.count / MAX_MEMBERS));
        for (let i = gr.first; i < gr.first + gr.count && i < C.n; i += step) {
          if (C.state[i] === 4) continue; // a marmot in its burrow
          at.push([C.x[i], W.y[i], C.z[i]]);
        }
        if (at.length) yield { id: 'animal:' + gi, kind, label: kind + (gr.count > 1 ? ' x' + gr.count : ''), at };
      }
    }
    const Hd = G.riding?.herd;
    if (Hd) {
      const at = [];
      let n = 0;
      for (let i = 0; i < Hd.n; i++) if (Hd.active[i]) n++;
      const step = Math.max(1, Math.ceil(n / MAX_MEMBERS));
      for (let i = 0, k = 0; i < Hd.n; i++) {
        if (!Hd.active[i]) continue;
        if (k++ % step === 0) at.push([Hd.x[i], G.world.ground(Hd.x[i], Hd.z[i]), Hd.z[i]]);
      }
      if (at.length) yield { id: 'herd:wild', kind: 'herd', label: 'the wild herd x' + n, at };
    }
    const B = G.birds;
    if (B) {
      for (let f = 0; f < B.nFlocks; f++) {
        if (B.flockState[f] === 0) continue; // sitting in the grass
        const at = [];
        for (let i = 0; i < B.n && at.length < 4; i++) if (B.flock[i] === f) at.push([B.x[i], B.y[i] - 0.5, B.z[i]]);
        if (at.length) yield { id: 'birds:' + f, kind: 'birds', label: 'a flock of birds', at };
      }
    }
    const hb = G.herons?.birds;
    if (hb && hb.length) yield { id: 'herons', kind: 'heron', label: 'herons x' + hb.length, at: hb.slice(0, MAX_MEMBERS).map((b) => [b.x, b.y, b.z]) };
    for (const e of extras) yield e;
  }

  // ------------------------------------------------------------ in view

  function clearRay(G, cx, cy, cz, x, y, z) {
    const dx = x - cx, dy = y - cy, dz = z - cz;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1) return true;
    return !G.physics.raycast(cx, cy, cz, dx, dy, dz, len - 0.6, MASK);
  }

  /** the nearest member in view, as { dist }, or null */
  function inView(G, th, cam, pxPerM) {
    const spec = KINDS[th.kind];
    const cp = cam.position;
    let best = null;
    // a test thing keeps why it was not in view, nearest first, so a miss can be explained
    const why = testIds.has(th.id) ? (r, d) => { const w = N.why[th.id] || (N.why[th.id] = {}); if (!w[r] || d < w[r].dist) w[r] = { dist: r1(d), t: t() }; } : null;
    for (const [x, y, z] of th.at) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
      const h = spec.h;
      const my = y + h / 2;
      const dist = Math.hypot(x - cp.x, my - cp.y, z - cp.z);
      if (dist > spec.range || (best && dist >= best.dist)) continue;
      v3.set(x, my, z).project(cam);
      if (!(v3.z > -1 && v3.z < 1) || Math.abs(v3.x) > 0.95 || Math.abs(v3.y) > 0.95) { why?.('off screen', dist); continue; }
      if ((h * pxPerM) / Math.max(dist, 0.1) < O.minPx) { why?.('too small', dist); continue; }
      if (h < 1.5 && th.kind !== 'birds') {
        const s = G.world.surface(x, z);
        if (s && s.tall > 0.5) { why?.('in tall grass', dist); continue; }
      }
      let clear = 0;
      for (const fr of [0.15, 0.5, 0.95]) if (clearRay(G, cp.x, cp.y, cp.z, x, y + fr * h, z)) clear++;
      if (clear < 2) { why?.('occluded', dist); continue; }
      best = { dist };
    }
    return best;
  }

  function check() {
    const G = g();
    const cam = G.engine.camera;
    if (!v3) v3 = new cam.position.constructor();
    const canvasH = (G.engine.renderer?.domElement || document.querySelector('canvas'))?.clientHeight || innerHeight;
    const pxPerM = canvasH / 2 / Math.tan(((cam.fov || 60) * Math.PI) / 360);
    const need = Math.ceil((O.dwell * 60) / O.every);
    N.checks++;
    const live = new Set();
    for (const th of things(G)) {
      if (seen.has(th.id)) continue;
      const hit = inView(G, th, cam, pxPerM);
      if (!hit) continue;
      live.add(th.id);
      let r = run.get(th.id);
      if (!r) { r = { t: t(), f: H.frame, dist: hit.dist, n: 0, th }; run.set(th.id, r); }
      r.n++;
      if (r.n > need) {
        seen.add(th.id);
        run.delete(th.id);
        const p = G.player.pos;
        N.log.push({
          t: r.t, f: r.f - N.f0, cls: KINDS[th.kind].cls, kind: th.kind, id: th.id, label: th.label, dist: r1(r.dist),
          at: [r1(th.at[0][0]), r1(th.at[0][2])], rider: [r1(p.x), r1(p.z)], ...(testIds.has(th.id) ? { test: true } : {}),
        });
      }
    }
    for (const id of [...run.keys()]) if (!live.has(id)) run.delete(id);
    // a happening starting is a call the whole valley hears
    const last = G.happenings?.last || '';
    if (last && last !== N._happening) {
      N._happening = last;
      N.log.push({ t: t(), f: H.frame - N.f0, cls: 'call', kind: 'happening', id: 'happening:' + last, label: last });
    }
  }

  // ------------------------------------------------------------ calls

  const lastCall = new Map();
  function hookCalls(G) {
    const A = G.audio;
    const play = A.play.bind(A);
    A.play = (id, opts) => {
      try {
        if (N.started && CALLS[id] && opts && opts.x !== undefined) {
          const p = G.player.pos;
          const d = Math.hypot(opts.x - p.x, opts.z - p.z);
          const was = lastCall.get(id);
          if (d <= CALLS[id] && (was === undefined || t() - was >= CALL_REPEAT)) {
            lastCall.set(id, t());
            N.log.push({ t: t(), f: H.frame - N.f0, cls: 'call', kind: id, id: 'call:' + id + ':' + t(), label: id.replace(/_/g, ' '), dist: r1(d), at: [r1(opts.x), r1(opts.z)], rider: [r1(p.x), r1(p.z)] });
          }
        }
      } catch (e) { N.errors.push('call: ' + String(e)); }
      return play(id, opts);
    };
  }

  // ------------------------------------------------------------ test markers

  /** a THREE class the game already holds, found by type in the scene */
  function findType(scene, test) {
    let out = null;
    scene.traverse((o) => { if (!out && test(o)) out = o; });
    return out;
  }
  function placePost(G, m) {
    const scene = G.engine.scene;
    const mesh0 = findType(scene, (o) => o.type === 'Mesh' && o.geometry && o.geometry.attributes?.position);
    // every material the game draws with is a ShaderMaterial; the post gets a flat red one of its own
    const matOf = findType(scene, (o) => o.type === 'Mesh' && o.material && o.material.type === 'ShaderMaterial');
    const Geo = mesh0.geometry.constructor.name === 'BufferGeometry' ? mesh0.geometry.constructor : Object.getPrototypeOf(mesh0.geometry.constructor);
    const Attr = mesh0.geometry.attributes.position.constructor;
    const w = 0.18, h = KINDS.post.h;
    const c = [[-w, 0, -w], [w, 0, -w], [w, 0, w], [-w, 0, w], [-w, h, -w], [w, h, -w], [w, h, w], [-w, h, w]];
    const faces = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
    const pos = [];
    for (const [a, b, cc, d] of faces) for (const k of [a, b, cc, a, cc, d]) pos.push(...c[k]);
    const geo = new Geo();
    geo.setAttribute('position', new Attr(new Float32Array(pos), 3));
    geo.computeVertexNormals();
    const mat = new matOf.material.constructor({
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'void main() { gl_FragColor = vec4(0.9, 0.08, 0.06, 1.0); }',
    });
    const mesh = new mesh0.constructor(geo, mat);
    const y = G.world.ground(m.x, m.z);
    mesh.position.set(m.x, y, m.z);
    scene.add(mesh);
    const id = 'test:post:' + m.name;
    extras.push({ id, kind: 'post', label: 'test post ' + m.name, at: [[m.x, y, m.z]] });
    return id;
  }
  function placeSheep(G, m) {
    const W = G.wildlife;
    const first = W.critters.addFlock(1, m.x, m.z, 1.5);
    W.y[first] = G.world.ground(m.x, m.z);
    W.groups.push({ kind: 0, biome: 'sheep', x: m.x, z: m.z, count: 1, first });
    return 'animal:' + (W.groups.length - 1);
  }
  function placeHoard(G, m) {
    const p = G.director.pickups.find((q) => q.id === m.from);
    if (!p) throw new Error('no pickup ' + m.from);
    p.x = m.x; p.z = m.z; p.y = G.world.ground(m.x, m.z);
    p.taken = false; p.shown = true;
    const it = (G.worldViews.items || []).find((i) => i.p === p);
    if (it && it.mesh) it.mesh.position.set(p.x, p.y, p.z);
    const pi = G.director.interactables.find((q) => q.id === p.id);
    if (pi) { pi.x = p.x; pi.z = p.z; pi.y = p.y; }
    return 'find:' + p.id;
  }

  // ------------------------------------------------------------ the start

  function start(G) {
    N.f0 = H.frame;
    hookCalls(G);
    for (const m of O.markers) {
      try {
        const id = m.type === 'post' ? placePost(G, m) : m.type === 'sheep' ? placeSheep(G, m) : m.type === 'hoard' ? placeHoard(G, m) : null;
        if (!id) throw new Error('unknown marker ' + m.type);
        testIds.add(id);
        N.tests.push({ ...m, id });
      } catch (e) { N.errors.push('marker ' + m.name + ': ' + String(e)); N.tests.push({ ...m, id: null }); }
    }
    N.started = true;
    const post = H.post;
    H.post = (f) => {
      if (post) post(f);
      if ((f - N.f0) % O.every === 0) {
        try { check(); } catch (e) { if (N.errors.length < 20) N.errors.push('check: ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); }
      }
    };
  }
  (window.__replayStart = window.__replayStart || []).push(start);
})();
