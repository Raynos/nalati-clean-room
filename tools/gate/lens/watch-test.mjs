// The lens watch's own test (tools/gate/lens/watch.js): that it can fail, and
// that under ground it holds the lens to the room and not to the land over it.
// On a build, the game paused, the camera is put by hand and the watch asked
// once (probe), each in one evaluation so no frame moves it between:
//
//   a rock      the lens at a vertex of the biggest drawn rock or cliff near
//               the rider: caught, by the thing's owner and name
//   a body      the lens at a person's head: caught as "a body (head)"
//   the land    the lens 1 m under the land: caught, about 1 m deep
//   clear       the lens 2 m over open land: nothing
//   the barrow  the rider put in the antechamber, the steppe put away: the
//               lens in the room's middle, 6 m and more under the land, is
//               clear (no land), its mode is "barrow ...", and the lens at
//               one of the room's own solids is caught as "room solid"
//   the report  a frame let run with the lens under the land: worstBy, cells
//               and modes are filled in
//
// Animals are left out of the watch by design (the lens assert,
// tools/gate/lens/assert.js, catches them: the gate's lens check). Not part of
// the gate: about a minute, one browser.
//
//   node tools/gate/lens/watch-test.mjs --url http://127.0.0.1:PORT/
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, sessionName } from '../probes/page.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);
const url = args[args.indexOf('--url') + 1];
if (!url || !args.includes('--url')) {
  console.error('usage: node tools/gate/lens/watch-test.mjs --url <a served build>');
  process.exit(2);
}

const PAGE = `(async () => {
  const G = window.__game, W = window.__lensWatch;
  W.install();
  // the rider's own body is dressed over the first frames (src/play/cast.ts wear)
  for (let i = 0; i < 150 && !(G.cast && G.cast.worn); i++) await new Promise((ok) => setTimeout(ok, 100));
  G.paused = true;
  const cam = G.engine.camera;
  const at = (x, y, z) => { cam.position.set(x, y, z); cam.updateMatrixWorld(true); return W.probe(); };
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const out = {};
  const p = G.player.pos;
  // a rock: the biggest drawn rock or cliff near the rider, the lens at one of its vertices
  W.near(p.x, p.y, p.z, 1);
  let rock = null;
  for (const it of W.drawn) {
    if (!/cliff|rock|stone|outcrop/i.test(it.owner + ' ' + it.name) || it.mesh.isInstancedMesh) continue;
    const g = it.mesh.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const c = g.boundingSphere.center.clone().applyMatrix4(it.mesh.matrixWorld);
    const R = g.boundingSphere.radius;
    if (R < 1) continue;
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    if (!rock || d < rock.d) rock = { it, d };
  }
  if (rock) {
    const g = rock.it.mesh.geometry, a = g.attributes.position;
    const v = { x: a.getX(0), y: a.getY(0), z: a.getZ(0) };
    const e = rock.it.mesh.matrixWorld.elements;
    const wx = e[0] * v.x + e[4] * v.y + e[8] * v.z + e[12], wy = e[1] * v.x + e[5] * v.y + e[9] * v.z + e[13], wz = e[2] * v.x + e[6] * v.y + e[10] * v.z + e[14];
    out.rock = { owner: rock.it.owner, name: rock.it.name, probe: at(wx, wy, wz) };
  }
  // a body: a person's head (not the rider's own)
  const heads = W.humans.filter((h) => !h.own && shown(h.mesh));
  if (heads.length) {
    const h0 = heads.find((h) => h.fades) || heads[0];
    const b = h0.mesh.skeleton.bones[5].matrixWorld.elements;
    const mat = Array.isArray(h0.mesh.material) ? h0.mesh.material[0] : h0.mesh.material;
    const nf = mat.uniforms && mat.uniforms.uNearFade;
    const was = nf ? nf.value : null;
    // as in a staged shot or first person: the body drawn whole at the lens
    if (nf) nf.value = 0;
    out.body = { owner: h0.owner, fades: h0.fades, probe: at(b[12], b[13] + 0.1, b[14]) };
    // as in the riding camera: the body dissolved round the lens by its own shader
    if (nf) { nf.value = 1; out.bodyFaded = at(b[12], b[13] + 0.1, b[14]); nf.value = was; }
  }
  // the rider's own body (the cast's, built in Blender) is the rider, not "a body"
  const mine = W.humans.find((h) => h.tag === 'rider');
  out.mine = mine ? { own: mine.own } : null;
  // a tree: its shader draws no leaf within 1.2 m of the lens and no wood within 0.35 m
  let tree = null;
  for (const it of W.drawn) {
    if (!it.holed || !shown(it.mesh)) continue;
    const g = it.mesh.geometry;
    if (!it.mesh.isInstancedMesh || !it.mesh.count) continue;
    const I = it.mesh.instanceMatrix.array, e = it.mesh.matrixWorld.elements;
    const a = g.attributes.position;
    // the instance's first vertex, in the world
    const lx = a.getX(0), ly = a.getY(0), lz = a.getZ(0);
    const ix = I[0] * lx + I[4] * ly + I[8] * lz + I[12], iy = I[1] * lx + I[5] * ly + I[9] * lz + I[13], iz = I[2] * lx + I[6] * ly + I[10] * lz + I[14];
    tree = { owner: it.owner, name: it.name, at: [e[0] * ix + e[4] * iy + e[8] * iz + e[12], e[1] * ix + e[5] * iy + e[9] * iz + e[13], e[2] * ix + e[6] * iy + e[10] * iz + e[14]] };
    break;
  }
  if (tree) out.tree = { ...tree, probe: at(tree.at[0], tree.at[1], tree.at[2]) };
  // the land, and clear over it
  const h = G.physics.terrainHeightAt(p.x + 3, p.z + 3);
  out.land = at(p.x + 3, h - 1, p.z + 3);
  out.clear = at(p.x + 3, h + 2, p.z + 3);
  // the barrow: the rider in the antechamber, the steppe put away
  const was = { room: G.player.room, x: p.x, y: p.y, z: p.z };
  G.player.room = 'antechamber';
  G.world.setSurface(false);
  if (G.barrow) G.barrow.group.visible = true;
  const ry = -6 + 1.6;
  out.barrowLand = G.physics.terrainHeightAt(112, 46);
  out.barrowMiddle = at(112, ry, 46);
  let solid = null;
  G.physics.world.colliders.forEach((c) => {
    const e = G.physics.entries.get(c.handle);
    if (!e || !(e.group & 16)) return;
    const t = c.translation();
    const d = Math.hypot(t.x - 112, t.z - 46);
    if (!solid || d < solid.d) solid = { x: t.x, y: t.y, z: t.z, d };
  });
  if (solid) out.barrowSolid = at(solid.x, solid.y, solid.z);
  G.player.room = was.room;
  G.world.setSurface(true);
  if (G.barrow) G.barrow.group.visible = was.room !== '';
  // the report: three frames' checks, as the frame runs them, with the lens under the land and at the body
  W.reset();
  at(p.x + 3, h - 1, p.z + 3); W.frames++; W.checkNow();
  at(p.x + 3, h - 2, p.z + 3); W.frames++; W.checkNow();
  if (out.body) { const b = heads[0].mesh.skeleton.bones[5].matrixWorld.elements; at(b[12], b[13] + 0.1, b[14]); W.frames++; W.checkNow(); }
  out.report = W.report();
  W.reset();
  G.paused = false;
  return out;
})()`;

const page = await openGame(url, { session: sessionName('lens-watch'), media: true, query: 'fresh', pre: readFileSync(join(root, 'tools/gate/lens/watch.js'), 'utf8') });
let fails = 0;
const ok = (good, what, got) => {
  if (!good) fails++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${what}: ${JSON.stringify(got).slice(0, 400)}`);
};
try {
  const o = await page.ev(PAGE, 60000);
  const has = (pr, re) => !!(pr && pr.hits.some((x) => re.test(x.what)));
  ok(o.rock && has(o.rock.probe, /cliff|rock|stone|props|scene/) && o.rock.probe.hits.every((x) => x.name), `a lens at a rock (${o.rock && o.rock.owner} ${o.rock && o.rock.name}) is caught, with its name`, o.rock && o.rock.probe.hits.slice(0, 2));
  ok(o.body && has(o.body.probe, /^a body \(head\)/), `a lens at a person's head (of ${o.body && o.body.owner}), drawn whole there, is caught, with who it is`, o.body && o.body.probe.hits.slice(0, 2));
  ok(o.body && o.body.fades && o.bodyFaded && !has(o.bodyFaded, /^a body/), "the same head, dissolved round the lens by its own shader (uNearFade 1), is not", o.bodyFaded && o.bodyFaded.hits.slice(0, 2));
  ok(o.mine && o.mine.own, "the rider's own body, the cast's, is known as his", o.mine);
  ok(o.tree && !has(o.tree.probe, new RegExp('^' + o.tree.owner + '$')), `a lens at a tree's vertex (${o.tree && o.tree.owner} ${o.tree && o.tree.name}), where its shader draws nothing, is not in it`, o.tree && o.tree.probe.hits.slice(0, 3));
  const land = o.land.hits.find((x) => x.what === 'land');
  ok(land && land.depth > 0.8 && land.depth < 1.5, 'a lens 1 m under the land is caught about 1 m deep', land);
  ok(o.clear.hits.length === 0 && o.clear.mode, `a lens 2 m over open land is clear (mode ${o.clear.mode})`, o.clear.hits);
  ok(o.barrowMiddle.below && o.barrowMiddle.hits.every((x) => x.what !== 'land' && x.what !== 'trunk') && /^barrow /.test(o.barrowMiddle.mode),
    `in the barrow, a lens ${(o.barrowLand - (-6 + 1.6)).toFixed(1)} m under the land is not in the land (mode ${o.barrowMiddle.mode})`, o.barrowMiddle.hits);
  ok(o.barrowSolid && has(o.barrowSolid, /^room solid$/), "in the barrow, a lens at one of the room's own solids is caught", o.barrowSolid && o.barrowSolid.hits.slice(0, 2));
  const r = o.report;
  const lw = r && r.worstBy.land;
  ok(r && r.bad >= 2 && lw && lw.length === 2 && lw[0].depth > lw[1].depth && lw[0].mode && lw[0].lens && lw[0].rider && r.cells.land && r.cells.land[0].n === 2 && Object.keys(r.modes).length,
    `the report keeps each kind's worst frames deepest first, with mode, lens and rider, and counts them by cell and mode (${r && r.bad}/${r && r.frames} frames)`, r && { modes: r.modes, worstBy: r.worstBy, cells: r.cells });
} catch (e) {
  fails++;
  console.log('FAIL the test threw: ' + String(e && e.message || e).split('\n')[0]);
} finally {
  await page.close();
}
console.log(`lens watch test: ${fails ? fails + ' failed' : 'all passed'}`);
process.exit(fails ? 1 : 0);
