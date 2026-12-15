#!/usr/bin/env node
// The look loop's fixed cameras (order 0.6; docs/V2-PLAN.md section 8, "The
// look loop"; the graphics bible, 11.9). It reads a camera file and a build,
// and writes one frame per camera and hour. It can also pin the file: work
// out each camera's position from its anchors on the build's own ground.
//
//   node tools/look/shoot-cameras.mjs <cameras.json> (--url <build> | --dist <dir>) [options]
//
//   --url <address>  a served build (any query is kept, ours is added)
//   --dist <dir>     serve this built folder with `vite preview` on the first
//                    free port above 26184, and stop it at the end
//   --pin            write the file's `cameras` from its `anchors` and `rig`,
//                    measuring the ground (terrain or bridge deck) in the build,
//                    then stop (shoot with a second run)
//   --out <dir>      where the frames go (default docs/look/<place>/shots)
//   --only <ids>     cameras or anchors, comma separated (A1,B,C5)
//   --format png|jpg frame format (default png; jpg is quality 92)
//   --no-phone       skip the phone frames
//   --sheet          also write <out>/contact.jpg, every frame with its name
//   --cost           also say what each frame costs and write <out>/cost.json:
//                    the engine's draw calls and triangles (the shadow pass and
//                    the scene), the same with the flora hidden, and the
//                    flora's largest draws in view
//   --sheet-only     only write <out>/contact.jpg from the frames there (no build)
//   --session <name> the agent-browser session (default nalati-media-<pid>)
//
// A camera file (docs/look/cameras/corner.json) holds the spec (anchors: x, z,
// faces; rig: eye height, top height, diagonal reach, the game's on-foot lens
// per view; hours) and, once pinned, `cameras`: id, anchor, index, kind, pos,
// at, yaw and pitch (degrees, informative), fov per view, hours, phone. The
// nine at each anchor: 1 to 4 at the eye looking the way the anchor faces,
// then right, back and left; 5 straight down from above; 6 to 9 from the four
// diagonals (front-right, back-right, back-left, front-left), raised, looking
// back at the anchor's eye.
//
// Frames: <out>/<id>-<hhmm>.<ext> at the desktop frame, and
// <out>/<id>-<hhmm>-p.<ext> at the phone frame for cameras marked phone, drawn
// on the phone's tier: the file's `queryPhone` (else tier=phone&shots), where
// the desktop frames load its `query`. Each frame's line names the tier it
// was drawn on, and a frame on another tier than its query names is retaken.
// Each take is a fresh load in the media kit's ?media mode (tools/media:
// fixed 60 Hz clock, seeded random, fresh save), staged by the kit's runner
// and the room's adapter: the clock frozen at the hour, clear weather,
// enemies cleared, the rider stood at the anchor and hidden with his horse,
// the camera held through the rig's cinematic override, the trees' see-through
// tube to the (hidden) rider held off, the HUD hidden.
// Nothing is added to the build. The browser is closed however the run ends.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const MEDIA = join(ROOT, 'tools/media');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (n) => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const URL0 = opt('url', '');
const DIST = opt('dist', '');
const OUT0 = opt('out', '');
const ONLY = opt('only', '').split(',').filter(Boolean);
const FORMAT = opt('format', 'png');
const SESSION = opt('session', 'nalati-media-' + process.pid);
const PIN = flag('pin');
const PHONE = !flag('no-phone');
const SHEET_ONLY = flag('sheet-only');
const SHEET = flag('sheet');
const COST = flag('cost');
const FILE = args[0] ? resolve(args[0]) : '';
if (!FILE || !existsSync(FILE) || (!URL0 && !DIST && !SHEET_ONLY) || !['png', 'jpg'].includes(FORMAT)) {
  console.error('usage: node tools/look/shoot-cameras.mjs <cameras.json> (--url <build> | --dist <dir>) [--pin] [--out <dir>] [--only A1,B] [--format png|jpg] [--no-phone] [--sheet]');
  process.exit(2);
}
const SPEC = JSON.parse(readFileSync(FILE, 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const deg = (r) => +(r * 180 / Math.PI).toFixed(2);
const r3 = (v) => v.map((n) => +n.toFixed(3));
const hhmm = (h) => String(Math.floor(h)).padStart(2, '0') + String(Math.round((h % 1) * 60)).padStart(2, '0');

// What a staged frame costs (--cost), read in the page after its picture is taken: the engine's counts as drawn,
// the same with the flora hidden (its shadow casters go with it), and the flora's draws in view by size. A draw
// is in view by its bounding sphere against the lens's six planes, as the renderer culls it.
const COST_PAGE = `(() => {
  const g = window.__game, e = g.engine, f = g.world.flora.group, cam = e.camera;
  e.render(0);
  const full = { calls: e.drawCalls, tris: e.triangles };
  f.visible = false; e.render(0);
  const bare = { calls: e.drawCalls, tris: e.triangles };
  f.visible = true; e.render(0);
  const m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements;
  const row = (i) => [m[i], m[i + 4], m[i + 8], m[i + 12]];
  const w = row(3);
  const planes = [];
  for (const i of [0, 1, 2]) for (const s of [1, -1]) { const r = row(i); const p = w.map((v, k) => v + s * r[k]); const n = Math.hypot(p[0], p[1], p[2]); planes.push(p.map((v) => v / n)); }
  const top = [];
  f.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry) return;
    const n = o.isInstancedMesh ? o.count : 1;
    const per = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    if (!n || !per) return;
    if (o.frustumCulled) {
      if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere();
      if (!o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const b = (o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld);
      if (planes.some((p) => p[0] * b.center.x + p[1] * b.center.y + p[2] * b.center.z + p[3] < -b.radius)) return;
    }
    top.push({ n, per, tris: n * per, scatter: (g.world.flora.scatters || []).findIndex((sc) => sc.group === o.parent), shade: !!e.proxies?.some((q) => q.src === o) });
  });
  top.sort((a, b) => b.tris - a.tris);
  return { ...full, bare, floraDraws: top.length, floraInView: top.reduce((s, t) => s + t.tris, 0), top };
})()`;
const costs = [];

/** the first port above 26184 (26183 and 26184 are the game's) that nothing holds */
async function freePort(from = 26185) {
  for (let p = from; p < from + 200; p++) {
    const ok = await new Promise((r) => {
      const s = createServer().once('error', () => r(false)).once('listening', () => s.close(() => r(true)));
      s.listen(p, '127.0.0.1');
    });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}

// ------------------------------------------------------------ the rig, pinned
const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
/** a quarter turn clockwise seen from above (x east, z south): N to E */
const cw = ([x, z]) => [-z, x];
const compass = ([x, z]) => {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const a = Math.atan2(x, -z); // 0 north, clockwise
  return names[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
};

/** the nine cameras' plan positions for each anchor (y from the ground, filled in the page) */
function plan(spec) {
  const R = spec.rig;
  const out = [];
  for (const a of spec.anchors) {
    const f = DIRS[a.faces];
    if (!f) throw new Error(`anchor ${a.id}: faces must be N, E, S or W`);
    const r = cw(f), b = cw(r), l = cw(b);
    const eye = [f, r, b, l];
    eye.forEach((d, i) => out.push({ anchor: a.id, index: i + 1, kind: 'eye', look: compass(d), d, xz: [a.x, a.z] }));
    out.push({ anchor: a.id, index: 5, kind: 'top', look: 'down', d: f, xz: [a.x, a.z] });
    const n = Math.SQRT1_2;
    const diag = [[f[0] + r[0], f[1] + r[1]], [b[0] + r[0], b[1] + r[1]], [b[0] + l[0], b[1] + l[1]], [f[0] + l[0], f[1] + l[1]]].map(([x, z]) => [x * n, z * n]);
    diag.forEach((d, i) => out.push({ anchor: a.id, index: 6 + i, kind: 'diag', look: 'from ' + compass(d), d, xz: [a.x + d[0] * R.diag.out, a.z + d[1] * R.diag.out], at: [a.x, a.z] }));
  }
  return out;
}

function pinned(spec, plans, grounds) {
  const R = spec.rig;
  const anchors = Object.fromEntries(spec.anchors.map((a) => [a.id, a]));
  const p = Math.tan((R.eyePitchDeg * Math.PI) / 180);
  return plans.map((c, i) => {
    const a = anchors[c.anchor];
    const ga = grounds[spec.anchors.indexOf(a)];
    const gc = grounds[spec.anchors.length + i];
    let pos, at;
    if (c.kind === 'eye') {
      pos = [a.x, ga + R.eye, a.z];
      at = [a.x + c.d[0] * 10, ga + R.eye + p * 10, a.z + c.d[1] * 10];
    } else if (c.kind === 'top') {
      // straight down; the hair of lean puts the anchor's facing at the frame's top
      pos = [a.x, ga + R.top, a.z];
      at = [a.x + c.d[0] * 0.01, ga, a.z + c.d[1] * 0.01];
    } else {
      pos = [c.xz[0], Math.max(ga + R.diag.up, gc + R.diag.clear), c.xz[1]];
      at = [a.x, ga + R.eye, a.z];
    }
    const dx = at[0] - pos[0], dy = at[1] - pos[1], dz = at[2] - pos[2];
    const first = c.index === 1;
    return {
      id: c.anchor + c.index, anchor: c.anchor, index: c.index, kind: c.kind, look: c.look,
      pos: r3(pos), at: r3(at),
      yawDeg: deg(Math.atan2(-dx, -dz)), pitchDeg: deg(Math.atan2(dy, Math.hypot(dx, dz))),
      fov: { ...R.fov },
      hours: first ? spec.hours.first : spec.hours.all,
      phone: first,
    };
  });
}

/** the file again, one camera to a line */
function write(spec) {
  const { cameras, ...rest } = spec;
  const head = JSON.stringify(rest, null, 2).replace(/\n}$/, '')
    // short lists of numbers (frames, hours) on one line
    .replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, xs) => '[' + xs.split(/,\s*/).join(', ') + ']');
  const body = cameras.map((c) => '    ' + JSON.stringify(c)).join(',\n');
  writeFileSync(FILE, head + ',\n  "cameras": [\n' + body + '\n  ]\n}\n');
}

// ------------------------------------------------------------------- the page
const src = (f) => readFileSync(join(MEDIA, f), 'utf8');
const INIT = 'window.__MEDIA_OPTS = ' + JSON.stringify({ touch: false }) + ';\n' + src('init.js');
const KIT = '(() => {' + src('runner.js') + '\n})();\n' + src('adapter.js');

/** the takes, as media items for the kit's runner (run in the page) */
const ITEMS = `(() => {
  // (the kit's hud(false) hides #ui by visibility, and the quiet HUD's readouts set their own visibility back on
  // (src/ui/screen/css.ts): a frame of the look is the canvas alone, so the whole layer is made clear here)
  // (a camera's stage may keep the rider and his horse in the frame: stage.show)
  const hide = (A, show) => { const g = A.g; if (!show) { g.player.human.root.visible = false; g.steed.visible = false; } const ui = document.getElementById('ui'); if (ui) ui.style.opacity = '0'; };
  // the see-through tube the game cuts through trees from the lens to the rider (uFocus.w, src/gfx/materials.ts
  // SEETHRU) would cut it to the hidden rider at the anchor: held off. The dissolve of boughs within a few metres
  // of the lens is the lens's own and stays.
  const noTube = (A) => {
    let u = null;
    A.g.world.flora.group.traverse((o) => { if (!u && o.material && o.material.uniforms && o.material.uniforms.uFocus) u = o.material.uniforms.uFocus; });
    if (!u || u.value.__look) return;
    const v = u.value, set = v.set.bind(v);
    v.set = (x, y, z, w) => set(x, y, z, 0);
    v.__look = true;
    v.w = 0;
  };
  MEDIA.shots = (window.__LOOK_TAKES || []).map((t) => ({
    id: t.name, hour: t.hour, weather: t.weather, hud: false, seed: 7,
    async setup(M, A) {
      A.clear();
      noTube(A);
      // (a camera with beasts in it keeps the hidden rider somewhere else, out of their sight: its rider)
      const r = t.rider || t.anchor;
      A.place(r[0], r[1], 0);
      const spawned = (t.spawn || []).map((b) => A.spawn(b.kind, b.x, b.z, { yaw: b.yaw }));
      // (a take may show a blow, 4.9a: its blow throws its first spawned rider from the saddle (kind 'throw'; 'lay'
      // lays him as well, as the Host's are), or cuts its first beast down in its spring, once they stand, and
      // blow.after seconds later the frame is taken)
      t._blow = t.blow && spawned[0] ? spawned[0] : null;
      // (a camera's stage, for what is yours, 5.8 and 5.11: stage.wear is item ids put on, stage.yurt is where your
      // yurt stands, {x, z, yaw}, and stage.show keeps the rider and his horse in the frame)
      const st = t.stage || {};
      // (stage.hold: what is spawned stands where it is put, awake and still, for a line-up of kinds: the dead risen
      // out of the ground, and no one goes anywhere or minds anyone)
      if (st.hold) for (const a of spawned) if (a) { a.mem.risen = 1; a.hidden = false; a.invulnerable = true; a.def = { ...a.def, speed: 0, aggro: 0 }; }
      // (stage.pin: the spawned are nailed where they are put, facing their yaw and shown, whatever their brain says:
      // a rider of the Host keeps riding his line with no speed of his own, and was 30 m off by the frame)
      if (st.pin) spawned.forEach((a, i) => {
        if (!a) return;
        const b = t.spawn[i];
        for (const [k, v] of [['x', b.x], ['z', b.z], ['vx', 0], ['vz', 0], ['yaw', b.yaw || 0], ['hidden', false]]) Object.defineProperty(a, k, { get: () => v, set() {}, configurable: true });
      });
      // (stage.pose, [pose, attack]: the spawned held in that pose for as long as the frame takes, and in a fight (mode
      // 2, so the grass parts round it): a beast's windup, gathered to spring at the rider)
      if (st.pose) for (const a of spawned) if (a) { a.mem.provoked = 1; if (st.pose[1]) a.mem.mode = 2; a.pose = st.pose[0]; a.attack = st.pose[1] || ''; a.poseDur = 1e6; a.poseT = 0.9e6; }
      for (const id of st.wear || []) { A.g.logic.add(id); A.g.logic.equip(id); }
      if (st.yurt) A.g.logic.setBlob('yurt', { raised: true, at: st.yurt, chest: {}, rack: [], wall: [], ...(st.home || {}) });
      // (stage.ride, a yaw: he sits his horse at the camera's rider place, facing that way)
      if (typeof st.ride === 'number') {
        // (a new save has no horse yet: the stage's rider has his)
        A.g.logic.setFlag('unlock:horse');
        A.g.player.canRide = true;
        A.g.steed.wild = false;
        await M.secs(0.2);
        A.ride(r[0], r[1], st.ride);
      }
      // (stage.coat: his horse's coat, {coat, points, white})
      if (st.coat) A.g.steed.setCoat(st.coat);
      // (stage.mark: what the eagle has found is held lit at [x, z], as seen from stage.markDist metres, 6.3)
      if (st.mark) A.g.goalMark.held = { x: st.mark[0], z: st.mark[1], dist: st.markDist || 60 };
      // (stage.front: a storm seen from far off held in the sky, Gate 4 B10: [x, z, how far built 0..1]; the weather
      // writes the same three numbers every frame, so they are held against it)
      if (st.front) for (const [key, v] of [['x', st.front[0]], ['z', st.front[1]], ['k', st.front[2]]]) Object.defineProperty(A.g.weather.front, key, { get: () => v, set() {}, configurable: true });
      // (stage.moveUp: the move up begun, 6.6: the save is read as if chapter 8's stones were done, and the flock, the
      // string and the two riders stand gathered on the road out of the river camp)
      if (st.moveUp) {
        const L = A.g.logic, c = L.completions.bind(L);
        L.completions = (id) => (id === 'mq_stones' ? 1 : c(id));
        await M.secs(st.moveUpWait || 6);
      }
      // (stage.feast: the feast held at a beat, 7.1: 'feast', 'bout' or 'council' has the guests at the ring)
      if (st.feast) {
        A.g.feast.update = () => {};
        A.g.feast.beat = st.feast;
        await M.secs(st.feastWait || 5);
      }
      // (stage.move: the move down staged at the high camp, 7.5: the loads on their beasts by the houses, the herd at its bed)
      if (st.move) {
        await A.g.startJob('move', { via: st.move === 'ford' ? 'ford' : 'bridge' });
        await M.secs(st.moveWait || 4);
      }
      // (stage.js: a camera's own staging, for what has no stage here: the text of a function (A, M, t), awaited; A.g is
      // the game, M.secs waits. The summer camps' site and a move's phase are set this way.)
      if (st.js) await (0, eval)('(' + st.js + ')')(A, M, t);
      // (stage.gold: chapter 13 held at a beat, 8.1: 'carry' has Sarybai and Karabas mounted on the rider's flanks
      // with the gold; 'door' has the lights lit on the ridge, 'ridge' has them going out)
      if (st.gold) {
        const g = A.g.endgame.gold, p = A.g.player.pos;
        g.sync = () => {};
        g.beat = st.gold;
        for (const [c, s] of [[g.sarybai, -1], [g.karabas, 1]]) Object.assign(c, { x: p.x + s * 3.2, z: p.z + 1.5, yaw: 0, shown: true, mounted: true });
        await M.secs(st.goldWait || 7);
      }
      // (stage.meadow: chapter 14's drive begun at the Running Ground, 8.2: the herd, the Host's four behind it and
      // the riders on the flanks, run for stage.meadowWait seconds)
      if (st.meadow) {
        const m = A.g.endgame.meadow;
        m.sync = () => {};
        m.beat = 'drive';
        m.setDrive();
        await M.secs(st.meadowWait || 3);
      }
      // (stage.room: the rider taken into a room under the ground, 8.3: {room, x, y, z, yaw}; the camera's heights
      // are then the room's own, so leave stage.ground off. stage.barrowOpen: the ossuary's puzzle solved)
      if (st.room) {
        A.g.travel({ x: st.room.x, y: st.room.y, z: st.room.z, yaw: st.room.yaw || 0, room: st.room.room });
        if (st.barrowOpen !== undefined) A.g.puzzles.all.barrow.solved = !!st.barrowOpen;
        await M.secs(st.roomWait || 3);
      }
      // (stage.bow: the first-person hands held up for the frame, 4.5: {cls: 'bow' | 'javelin', draw: 0..1, held: s})
      if (st.bow) {
        const v = A.g.view, u = v.update.bind(v), t0 = performance.now();
        v.update = (dt, cam, s) => u(dt, cam, { ...s, show: 1, cls: st.bow.cls || 'bow', draw: st.bow.draw ?? 1, aim: 1, throwT: st.bow.throwT ?? s.throwT, time: st.bow.held != null ? st.bow.held + (performance.now() - t0) / 1000 : s.time });
        await M.secs(1.2);
      }
      // (stage.rivals: riders of the races and of kokpar stood for the frame, each {look, x, z, yaw, speed}: the riding
      // views are shown them in place of a race's own rivals)
      if (st.rivals) {
        const V = A.g.rideViews, R0 = V.riding;
        const list = st.rivals.map((r, i) => ({ name: 'r' + i, y: 0, has: false, done: false, ...r }));
        V.riding = new Proxy(R0, { get: (t, k) => { if (k === 'race') return { state: 'done' }; if (k === 'kokpar' || k === 'ghost') return null; if (k === 'rivals') return list; const v = Reflect.get(t, k); return typeof v === 'function' ? v.bind(t) : v; } });
        await M.secs(st.rivalsWait || 4);
      }
      // (stage.mares: the stolen mares held in their drive, 3.6: {x, z, yaw}, nine mares in a bunch going that way at
      // a trot and the three raiders riding behind them. The chapter's own stepping is held off for the frame.)
      if (st.mares) {
        const m = A.g.mares, q = st.mares, fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
        m.update = () => {};
        m.horn = () => {};
        m.beat = 'drive';
        m.mares.forEach((a, i) => { const c = (i % 4) - 1.5, r = Math.floor(i / 4); a.x = q.x + fz * c * 2.6 - fx * r * 3.4 + ((i * 7) % 3) * 0.5; a.z = q.z - fx * c * 2.6 - fz * r * 3.4; a.yaw = q.yaw + ((i * 5) % 3 - 1) * 0.12; a.speed = 3.2; });
        m.raiders.length = 0;
        for (let i = 0; i < 3; i++) m.raiders.push({ x: q.x + fz * (i - 1) * 4.5 - fx * 13, z: q.z - fx * (i - 1) * 4.5 - fz * 13, yaw: q.yaw + (1 - i) * 0.1, speed: 3.2 });
        await M.secs(st.maresWait || 3);
      }
      // (the grazing flocks' bodies are asked for at the first take, not when the first sheep comes near the lens,
      // so a frame with a flock in it does not race their files: skyviews.ts)
      A.g.skyViews?.fetchEwes?.();
      // and the frame waits for them: a sheep near the lens is not drawn while her body is on its way
      for (let i = 0; i < 100 && A.g.skyViews && A.g.skyViews.ewesReady === false; i++) await M.secs(0.1);
      hide(A, st.show);
      // (stage.ground: the camera's heights are over the ground there, not over the sea)
      if (st.ground && !t._grounded) {
        t.pos = [t.pos[0], t.pos[1] + A.g.world.ground(t.pos[0], t.pos[2]), t.pos[2]];
        t.at = [t.at[0], t.at[1] + A.g.world.ground(t.at[0], t.at[2]), t.at[2]];
        t._grounded = true;
      }
      M.cam({ pos: t.pos, at: t.at, fov: t.fov });
      // the first load in a new browser can keep a square lens on a wide canvas: size the frame again
      A.g.engine.resize();
      await M.secs(1.5);
      A.g.engine.resize();
      hide(A, st.show);
      if (t._blow) {
        const a = t._blow;
        if (t.blow.kind === 'throw' || t.blow.kind === 'lay') {
          a.mounted = false; a.mem.thrown = 1; a.mem.spd = 0; a.mem.kbx = 0; a.mem.kbz = 0;
          // (kind 'lay', 7.2: a rider of the Host is laid by the blow that throws him)
          if (t.blow.kind === 'lay') { a.hp = 0; a.alive = false; }
        } else {
          a.pose = 'leap'; a.poseT = 0; a.poseDur = 0.5;
          await M.secs(0.12);
        }
        a.pose = 'down'; a.poseT = 0; a.poseDur = 1.8;
        await M.secs(t.blow.after || 0.2);
      }
      // (stage.forty: a hoard's gold put back in the mound the rider stands at, 8.5, and the frame taken
      // stage.forty.after seconds into what is seen there: every hoard is read as found)
      if (st.forty) {
        const L = A.g.logic, E = A.g.endgame, p = A.g.player.pos, V = E.fortyView;
        L.pickedUp = () => true;
        // (a take before this one may have put this mound's gold back already)
        if (!L.__forty) { const hf = L.hasFlag.bind(L); L.hasFlag = (f) => (String(f).startsWith('forty:') ? false : hf(f)); L.__forty = true; }
        if (V && !V.made) { V.make(); for (let i = 0; i < 40 && !V.figure; i++) await M.secs(0.1); }
        E.mounted = !!A.g.player.mounted;
        E.lastAt = { x: p.x, z: p.z };
        E.forty.press({ x: p.x, z: p.z });
        await M.secs(st.forty.after || 1);
      }
      // (stage.check: his horse ridden at the camera's first spawned stone, 6.7, at stage.check.speed m/s: the stone
      // is awake and stands square ahead, so he checks, and rears from a canter; the frame is taken
      // stage.check.after seconds on. Needs stage.ride.)
      if (st.check && spawned[0]) {
        const a = spawned[0], s = A.g.steed;
        // (a stone is a statue by day and wakes at dusk: this one is awake, so give the camera an hour from 19)
        a.mem.awake = 1; a.invulnerable = false; a.pose = 'idle';
        a.yaw = s.yaw + Math.PI;
        s.speed = st.check.speed || 9;
        await M.secs(st.check.after || 0.15);
      }
      // (stage.inside: the "Your Yurt" panel opened, so the lens is the room's own, src/play/yurt-inside.ts, and the
      // camera file's pos and at are not used; stage.inside.bare hides the panel's sheet; stage.inside.after seconds
      // of the room's own clock pass first. Needs stage.yurt.)
      if (st.inside) {
        A.g.menus.show('yurt');
        for (let i = 0; i < 100 && !A.g.yurtInside.shown; i++) await M.secs(0.1);
        if (st.inside.bare) A.g.menus.pn.style.visibility = 'hidden';
        await M.secs(st.inside.after || 1);
      }
    },
    each(M, A) { hide(A, t.stage && t.stage.show); },
  }));
})();`;

/** <out>/contact.jpg: every frame in <out>, named; 13:00 by anchor and index, then the other hours, then the phones */
function sheet(out) {
  const names = readdirSync(out).filter((n) => /^[A-Z]\d+-\d{4}(-p)?\.(png|jpg)$/.test(n));
  const order = (n) => (n.includes('-p.') ? '2' : n.includes('-1300') ? '0' : '1') + n;
  names.sort((x, y) => order(x).localeCompare(order(y)));
  const font = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc'].find(existsSync);
  execFileSync('magick', ['montage', ...(font ? ['-font', font] : []), ...names.flatMap((n) => ['-label', n.replace(/\.\w+$/, ''), join(out, n)]),
    '-tile', '9x', '-geometry', '320x180+4+4', '-pointsize', '14', '-background', '#222', '-fill', '#eee', '-quality', '85', join(out, 'contact.jpg')]);
  return names.length;
}

let server, P, opened = false, ping;
const errors = [];

// (a phone frame is drawn on the phone's tier, the camera file's queryPhone: the desktop's query at the phone's size
// drew and cost what the desktop's high tier does, not what a phone does)
const query = (view) => (view === 'p' ? SPEC.queryPhone || 'tier=phone&shots' : SPEC.query || 'q=high&shots');

async function open(base, view) {
  const [w, h, dpr] = SPEC.frame[view];
  await P.viewport(w, h, dpr);
  const q = ['media', query(view)].join('&');
  await P.open(base + (base.includes('?') ? '&' : '?') + q);
}

async function main() {
  if (SHEET_ONLY) {
    const out = resolve(OUT0 || join(ROOT, 'docs/look', SPEC.place, 'shots'));
    return `contact sheet of ${sheet(out)} frames at ${join(out, 'contact.jpg')}`;
  }
  let base = URL0;
  let rev = 'unknown';
  if (DIST) {
    const port = await freePort();
    server = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', resolve(DIST), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
    base = `http://127.0.0.1:${port}/`;
    for (let i = 0; ; i++) {
      try { if ((await fetch(base, { method: 'HEAD' })).ok) break; } catch { /* not up yet */ }
      if (i > 150) throw new Error('vite preview did not answer at ' + base);
      await sleep(100);
    }
    if (existsSync(join(DIST, 'REV'))) rev = readFileSync(join(DIST, 'REV'), 'utf8').trim();
  }
  try {
    const html = await (await fetch(base)).text();
    const m = html.match(/name="build-commit" content="([^"]+)"/);
    if (m) rev = m[1];
  } catch { /* the REV file's, or unknown */ }

  opened = true;
  P = await connect(await browserUrlAsync(SESSION));
  // agent-browser closes a session idle on its CLI for five minutes (tools/media/README.md, Gotchas)
  ping = setInterval(() => { ab(SESSION, 'get', 'cdp-url').catch(() => {}); }, 60000);
  P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
  await P.initScript(INIT);

  if (PIN) {
    const plans = plan(SPEC);
    await open(base, 'd');
    await P.eval(`new Promise((ok, bad) => { const t0 = Date.now(); (function wait() { const g = window.__game; if (g && g.world && g.hud && g.hud.mapImage) ok(); else if (Date.now() - t0 > 120000) bad(new Error('the game never booted')); else setTimeout(wait, 100); })(); })`, 130000);
    const pts = [...SPEC.anchors.map((a) => [a.x, a.z]), ...plans.map((c) => c.xz)];
    const grounds = await P.eval(`(${JSON.stringify(pts)}).map(([x, z]) => window.__game.world.ground(x, z))`);
    SPEC.cameras = pinned(SPEC, plans, grounds);
    SPEC.pinned = { build: rev, on: new Date().toISOString().slice(0, 10), grounds: Object.fromEntries(SPEC.anchors.map((a, i) => [a.id, +grounds[i].toFixed(3)])) };
    write(SPEC);
    return `pinned ${SPEC.cameras.length} cameras at ${SPEC.anchors.length} anchors on build ${rev} into ${FILE}`;
  }

  if (!SPEC.cameras?.length) throw new Error('the camera file has no cameras: pin it first (--pin)');
  const pick = SPEC.cameras.filter((c) => !ONLY.length || ONLY.includes(c.id) || ONLY.includes(c.anchor));
  const anchors = Object.fromEntries(SPEC.anchors.map((a) => [a.id, a]));
  const takes = [];
  for (const c of pick) {
    for (const h of c.hours) takes.push({ c, h, view: 'd', name: `${c.id}-${hhmm(h)}` });
    if (PHONE && c.phone) takes.push({ c, h: c.hours[0], view: 'p', name: `${c.id}-${hhmm(c.hours[0])}-p` });
  }
  const OUT = resolve(OUT0 || join(ROOT, 'docs/look', SPEC.place, 'shots'));
  mkdirSync(OUT, { recursive: true });
  const t0 = Date.now();
  const files = [];
  let failed = 0;
  for (const t of takes) {
    const ts = Date.now();
    const a = anchors[t.c.anchor];
    const take = { name: t.name, hour: t.h, weather: SPEC.weather || 'clear', anchor: [a.x, a.z], pos: t.c.pos, at: t.c.at, fov: t.c.fov[t.view], rider: t.c.rider, spawn: t.c.spawn, blow: t.c.blow, stage: t.c.stage };
    const before = errors.length;
    const [w, h] = SPEC.frame[t.view];
    let st = '', tier = '';
    for (let attempt = 1; attempt <= 2 && st !== 'done'; attempt++) {
      await open(base, t.view);
      await P.eval('window.__LOOK_TAKES = ' + JSON.stringify([take]) + ';\n' + KIT + '\n' + ITEMS);
      st = await P.eval(`MEDIA.start(${JSON.stringify(t.name)}, ${JSON.stringify(t.view)}, { same: false, fast: true, real: 3 }), MEDIA.done`, 300000).catch((e) => String(e).slice(0, 160));
      if (st === 'done') {
        // the frame says what it is: the lens the game drew with, against the camera file's
        const lens = await P.eval(`(() => { const c = window.__game.engine.camera, cv = window.__game.engine.renderer.domElement; return { fov: c.fov, aspect: c.aspect, pos: c.position.toArray(), w: cv.width, h: cv.height, tier: window.__game.engine.quality.tier }; })()`);
        // (a staged camera whose heights are over the ground is held to its place on the map only)
        const off = Math.hypot(...lens.pos.map((v, i) => (take.stage && take.stage.ground && i === 1 ? 0 : v - take.pos[i])));
        // (stage.inside: the lens is the room's own, so only the frame's shape is held)
        const own = !!(take.stage && take.stage.inside);
        if ((!own && (Math.abs(lens.fov - take.fov) > 0.05 || off > 0.01)) || Math.abs(lens.aspect - w / h) > 0.01) st = `drawn with fov ${lens.fov.toFixed(2)}, aspect ${lens.aspect.toFixed(3)}, ${off.toFixed(3)} m off the camera (canvas ${lens.w}x${lens.h})`;
        // (and on the tier its query names)
        const want = /(^|&)tier=phone(&|$)/.test(query(t.view)) ? 'phone' : /(^|&)(tier=desktop|q=)/.test(query(t.view)) ? 'desktop' : '';
        if (want && lens.tier !== want) st = `drawn on the ${lens.tier} tier, not the ${want} tier its query ${query(t.view)} names`;
        tier = lens.tier;
      }
      if (st !== 'done') console.error(`  ${t.name}: attempt ${attempt} ended '${st}' ${await P.eval('MEDIA.error').catch(() => '')}`);
    }
    if (st !== 'done') { failed++; continue; }
    const shot = await P.send('Page.captureScreenshot', { format: FORMAT === 'jpg' ? 'jpeg' : 'png', ...(FORMAT === 'jpg' ? { quality: 92 } : {}), clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: false });
    const file = join(OUT, `${t.name}.${FORMAT}`);
    writeFileSync(file, Buffer.from(shot.data, 'base64'));
    files.push(file);
    const kb = Math.round(statSync(file).size / 1024);
    const err = errors.length > before ? `  page error: ${errors[before]}` : '';
    console.log(`${t.name}  ${t.view}  ${tier} tier  ${kb} KB  ${((Date.now() - ts) / 1000).toFixed(1)} s${err}`);
    if (COST) {
      const c = await P.eval(COST_PAGE);
      costs.push({ name: t.name, view: t.view, tier, ...c });
      const k = (n) => (n / 1000).toFixed(0) + 'k';
      console.log(`  cost: ${c.calls} draws, ${k(c.tris)} triangles; the flora ${c.calls - c.bare.calls} draws, ${k(c.tris - c.bare.tris)} triangles; its largest in view: ${c.top.slice(0, 8).map((m) => `${m.n} x ${m.per} = ${k(m.tris)}`).join(', ')}`);
    }
  }
  if (SHEET && files.length) sheet(OUT);
  if (COST) writeFileSync(join(OUT, 'cost.json'), JSON.stringify(costs, null, 1) + '\n');
  const total = files.reduce((s, f) => s + statSync(f).size, 0);
  return [failed === 0, `${files.length} of ${takes.length} frames from ${pick.length} cameras on build ${rev} into ${OUT}, ${(total / 1048576).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s${failed ? `, ${failed} failed` : ''}${errors.length ? `, ${errors.length} page errors` : ''}`];
}

let ok = false, msg;
try {
  const r = await main();
  [ok, msg] = Array.isArray(r) ? r : [true, r];
} catch (e) {
  msg = String(e?.stack || e).split('\n').slice(0, 3).join(' | ');
} finally {
  clearInterval(ping);
  try { P?.close(); } catch { /* gone */ }
  if (opened) await closeSession(SESSION);
  server?.kill();
}
console.log(`shoot-cameras: ${ok ? 'OK' : 'FAIL'} ${msg}`);
process.exit(ok ? 0 : 1);
