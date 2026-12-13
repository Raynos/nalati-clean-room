#!/usr/bin/env node
// The frame's cost under the hand (docs/look/hand-slice/README.md; the graphics bible, 1.8d: render() plus
// gl.finish(), uncapped, with draws and triangles). For each of the game (the hand) and ?hand=plain (the look
// before it, kept for this measure alone: src/gfx/hand.ts), on the phone view and the
// look cameras' desktop: stage camera A1 at 13:00 through the media kit (fixed clock, frozen), then draw the frame 200
// times back to back and time each draw to the GPU's end (finish, and a one-pixel read). The order of the two turns
// each round, so no flag is always first; the figure is the median of the rounds' medians.
//
//   node tools/look/hand-bench.mjs <base url of a served build> [session] [rounds]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [base, SESSION = 'nalati-media-44', roundsS = '3'] = process.argv.slice(2);
const ROUNDS = Number(roundsS);
const SPEC = JSON.parse(readFileSync(join(ROOT, 'docs/look/cameras/corner.json'), 'utf8'));
const cam = SPEC.cameras.find((c) => c.id === 'A1');
const anchor = SPEC.anchors.find((a) => a.id === 'A');
const MEDIA = join(ROOT, 'tools/media');
const src = (f) => readFileSync(join(MEDIA, f), 'utf8');
const KIT = '(() => {' + src('runner.js') + '\n})();\n' + src('adapter.js');
const ITEMS = `(() => {
  const hide = (A) => { const g = A.g; g.player.human.root.visible = false; g.steed.visible = false; };
  MEDIA.shots = (window.__LOOK_TAKES || []).map((t) => ({
    id: t.name, hour: t.hour, weather: t.weather, hud: false, seed: 7,
    async setup(M, A) {
      A.clear(); A.place(t.anchor[0], t.anchor[1], 0); hide(A);
      M.cam({ pos: t.pos, at: t.at, fov: t.fov });
      A.g.engine.resize(); await M.secs(1.5); A.g.engine.resize(); hide(A);
    },
    each(M, A) { hide(A); },
  }));
})();`;
const TIME = `(async () => {
  const e = window.__game.engine, gl = e.renderer.getContext();
  const px = new Uint8Array(4);
  const one = () => { const t0 = performance.now(); e.render(1 / 60); gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t0; };
  for (let i = 0; i < 30; i++) one();
  const ms = [];
  for (let i = 0; i < 200; i++) { ms.push(one()); if (i % 40 === 39) await new Promise((r) => setTimeout(r, 0)); }
  ms.sort((a, b) => a - b);
  return { p50: ms[100], p10: ms[20], p90: ms[180], draws: e.drawCalls, tris: e.triangles, w: e.renderer.domElement.width, h: e.renderer.domElement.height, q: e.quality.name };
})()`;
// the views: the phone as V1 serves it (the kit's phone view, 402 x 874 at 2, q=medium) and the look cameras' desktop
const VIEWS = { p: { size: [402, 874, 2], q: 'q=medium&shots', touch: true }, d: { size: [2560, 1440, 1], q: 'q=high&shots', touch: false } };
const FLAGS = ['hand=plain', ''];
const NAME = { 'hand=plain': 'plain', '': 'hand' };
const rows = [];
let P;
try {
  P = await connect(await browserUrlAsync(SESSION));
  const errors = [];
  P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0]); });
  for (let r = 0; r < ROUNDS; r++) {
    for (const [v, V] of Object.entries(VIEWS)) {
      for (const f of FLAGS.map((_, i) => FLAGS[(i + r) % FLAGS.length])) { // the order turns each round, so no flag is always first
        await P.initScript('window.__MEDIA_OPTS = ' + JSON.stringify({ touch: V.touch }) + ';\n' + src('init.js'));
        await P.viewport(...V.size);
        await P.open(base + '?' + [f, 'media', V.q].filter(Boolean).join('&'));
        const take = { name: 'bench', hour: 13, weather: 'clear', anchor: [anchor.x, anchor.z], pos: cam.pos, at: cam.at, fov: cam.fov[v] };
        await P.eval('window.__LOOK_TAKES = ' + JSON.stringify([take]) + ';\n' + KIT + '\n' + ITEMS);
        const st = await P.eval(`MEDIA.start("bench", ${JSON.stringify(v)}, { same: false, fast: true, real: 3 }), MEDIA.done`, 300000);
        if (st !== 'done') throw new Error('not staged: ' + st);
        const t = await P.eval(TIME, 300000);
        rows.push({ round: r, view: v, flag: NAME[f], ...t });
        console.log(JSON.stringify(rows[rows.length - 1]));
      }
    }
  }
  if (errors.length) console.log('page errors: ' + errors.join(' | '));
} catch (e) {
  console.log('FAIL ' + String(e?.stack || e).split('\n').slice(0, 3).join(' | '));
} finally {
  try { P?.close(); } catch { /* gone */ }
  await closeSession(SESSION);
}
// the median of the rounds' medians, and the cost against plain
const med = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const v of Object.keys(VIEWS)) {
  const base0 = med(rows.filter((x) => x.view === v && x.flag === 'plain').map((x) => x.p50));
  for (const f of FLAGS.map((x) => NAME[x])) {
    const rs = rows.filter((x) => x.view === v && x.flag === f);
    if (!rs.length) continue;
    const m = med(rs.map((x) => x.p50));
    console.log(`${v} ${f.padEnd(7)} ${rs[0].w}x${rs[0].h} ${rs[0].q.padEnd(6)} ${m.toFixed(2)} ms (${(m - base0 >= 0 ? '+' : '') + (m - base0).toFixed(2)})  draws ${rs[0].draws}  triangles ${rs[0].tris}  rounds ${rs.map((x) => x.p50.toFixed(2)).join(' ')}`);
  }
}
