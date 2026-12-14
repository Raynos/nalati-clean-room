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
  G.paused = true;
  const cam = G.engine.camera;
  const at = (x, y, z) => { cam.position.set(x, y, z); cam.updateMatrixWorld(true); return W.probe(); };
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
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const heads = W.humans.filter((h) => !h.own && shown(h.mesh));
  if (heads.length) {
    const b = heads[0].mesh.skeleton.bones[5].matrixWorld.elements;
    out.body = { owner: heads[0].owner, probe: at(b[12], b[13] + 0.1, b[14]) };
  }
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
  ok(o.body && has(o.body.probe, /^a body \(head\)/), `a lens at a person's head (of ${o.body && o.body.owner}) is caught, with who it is`, o.body && o.body.probe.hits.slice(0, 2));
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
