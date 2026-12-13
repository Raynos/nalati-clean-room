#!/usr/bin/env node
// The board of the ten riders (order 5.1): can they be told apart at 20 m? Shot in the game, on a built folder,
// by the media kit (tools/media: fixed clock, fresh save, clear weather), at 10:30.
//
//   node tools/riders/board.mjs --dist <built folder> --port <p> --session <name> [--out docs/look/riders] [--day]
//
// --day: instead, their day as the clock gives it, nothing held: at the board at dawn, the morning's race
// leaving the line, at work by the corral, and at the fire in the evening (day-<what>.jpg and day.jpg).
//
// The frames: the ten abreast facing the lens from 20 m, and turned three-quarters; then each alone, side on,
// from 20 m. Each is in his built body (the board waits until all ten wear theirs, and says so if one does not).
// Into <out>/: board.jpg (the two rows over the ten tiles), row.jpg, row-34.jpg, and <id>.jpg for each.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const MEDIA = join(ROOT, 'tools/media');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const DAY = args.includes('--day');
const DIST = opt('dist', ''), PORT = Number(opt('port', '0')), SESSION = opt('session', ''), OUT = resolve(opt('out', join(ROOT, 'docs/look/riders')));
if (!DIST || !PORT || !SESSION) {
  console.error('usage: node tools/riders/board.mjs --dist <built folder> --port <p> --session <name> [--out <dir>]');
  process.exit(2);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 1600, H = 900;
const HOUR = 10.5;
/** where they stand: open, level grass on the valley floor east of the River Road */
const AT = [34, 40];
const IDS = ['erzhan', 'baurzhan', 'serik', 'nurbol', 'talgat', 'asqar', 'mukhtar', 'daulet', 'qairat', 'ermek'];

const src = (f) => readFileSync(join(MEDIA, f), 'utf8');
const INIT = 'window.__MEDIA_OPTS = ' + JSON.stringify({ touch: false }) + ';\n' + src('init.js');
const KIT = '(() => {' + src('runner.js') + '\n})();\n' + src('adapter.js');

/** their day: the hour, and a camera (its height over the ground under it) */
function dayTakes() {
  return [
    { name: 'day-board', hour: 6.55, cam: { pos: [8, 2.2, 80], at: [20, 1.2, 90] } },
    { name: 'day-race', hour: 11.02, cam: { pos: [10, 3, 44], at: [-8, 1.2, 52] } },
    { name: 'day-work', hour: 9.3, cam: { pos: [62, 2.6, 132], at: [72, 1.2, 114] } },
    { name: 'day-fire', hour: 20.6, cam: { pos: [44, 2.4, 108], at: [38, 0.8, 100] } },
    // at the fire, the player greets with a tap of G, then holds it for the raised whip: they answer
    { name: 'day-greet', hour: 20.7, player: [38, 106.5, Math.PI], hold: 0, cam: { pos: [39.5, 2.6, 110.5], at: [38, 1.1, 101] } },
    { name: 'day-whip', hour: 20.7, player: [38, 106.5, Math.PI], hold: 2.05, cam: { pos: [39.5, 2.6, 110.5], at: [38, 1.1, 101] } },
  ];
}

/** a take: who stands where (the rest far off), and the camera */
function takes() {
  const [x, z] = AT;
  const row = (yaw) => IDS.map((_, i) => ({ i, x: x + (i - 4.5) * 2.6, z, yaw }));
  const out = [
    { name: 'row', pins: row(0), cam: { pos: [x, 1.7, z + 20], at: [x, 1.5, z] } },
    { name: 'row-34', pins: row(Math.PI / 4), cam: { pos: [x, 1.7, z + 20], at: [x, 1.5, z] } },
  ];
  IDS.forEach((id, i) => out.push({ name: id, pins: [{ i, x, z, yaw: Math.PI / 2 }], cam: { pos: [x, 1.7, z + 20], at: [x, 1.4, z] } }));
  return out;
}

const ITEMS = `(() => {
  const hide = (A) => { const g = A.g; g.player.human.root.visible = false; g.steed.visible = false; const ui = document.getElementById('ui'); if (ui) ui.style.opacity = '0'; };
  const t = window.__RIDER_TAKE;
  MEDIA.shots = [{
    id: t.name, hour: t.hour ?? ${HOUR}, weather: 'clear', hud: t.hold !== undefined, seed: 7,
    async setup(M, A) {
      A.clear();
      const g = A.g, R = g.riders, gy = (x, z) => g.world.ground(x, z);
      if (!t.pins) {
        // their day: the rider kept out of it (or among them, for a gesture), the camera where it is asked
        if (t.player) A.place(t.player[0], t.player[1], t.player[2]);
        else A.place(t.cam.pos[0] - 30, t.cam.pos[2] + 30, 0);
        if (!t.player) hide(A);
        M.cam({ pos: [t.cam.pos[0], gy(t.cam.pos[0], t.cam.pos[2]) + t.cam.pos[1], t.cam.pos[2]], at: [t.cam.at[0], gy(t.cam.at[0], t.cam.at[2]) + t.cam.at[1], t.cam.at[2]], fov: 46 });
        A.g.engine.resize();
        await M.secs(3);
        for (let k = 0; k < 60 && R.sim.now.some((n, i) => n.present && Math.hypot(n.x - t.cam.pos[0], n.z - t.cam.pos[2]) < 40 && !R.built(i)); k++) await M.secs(0.5);
        window.__RIDER_BUILT = R.sim.now.filter((n) => n.present && Math.hypot(n.x - t.cam.pos[0], n.z - t.cam.pos[2]) < 40).map((n) => R.built(R.sim.now.indexOf(n)));
        window.__RIDER_SEEN = R.sim.now.filter((n) => n.present).map((n) => n.def.id + ' ' + n.doing + ' ' + Math.round(Math.hypot(n.x - t.cam.pos[0], n.z - t.cam.pos[2])) + 'm').join(', ');
        A.g.engine.resize();
        if (t.hold !== undefined) {
          // the player's gesture, by the button: a tap, or held while the four go round
          const ui = document.getElementById('ui');
          if (ui) { ui.style.opacity = '1'; ui.style.visibility = 'visible'; }
          if (t.hold > 0) {
            g.input.press('gesture');
            await M.secs(t.hold);
            g.input.release('gesture');
          } else g.input.tap('gesture');
          await M.secs(0.7);
          const a = R.sim.now.find((n) => n.answer);
          window.__RIDER_SEEN = a ? a.def.name + ' answers ' + a.answer.kind + ': ' + a.answer.line : 'no one answered';
          return;
        }
        hide(A);
        return;
      }
      A.place(${AT[0]}, ${AT[1]} - 60, 0);
      hide(A);
      for (let i = 0; i < ${IDS.length}; i++) R.sim.pin(i, { x: 400 + i * 5, z: 400, yaw: 0, mounted: true });
      for (const p of t.pins) R.sim.pin(p.i, { x: p.x, z: p.z, yaw: p.yaw, mounted: true });
      const y0 = gy(${AT[0]}, ${AT[1]});
      M.cam({ pos: [t.cam.pos[0], y0 + t.cam.pos[1], t.cam.pos[2]], at: [t.cam.at[0], y0 + t.cam.at[1], t.cam.at[2]], fov: 40 });
      A.g.engine.resize();
      // each in his built body: they are fetched one at a time
      for (let k = 0; k < 120 && !t.pins.every((p) => R.built(p.i)); k++) await M.secs(0.5);
      window.__RIDER_BUILT = t.pins.map((p) => R.built(p.i));
      await M.secs(1.5);
      A.g.engine.resize();
      hide(A);
    },
    each(M, A) { if (!t.player) hide(A); },
  }];
})();`;

let server, P, opened = false, ping;
let code = 0;
try {
  server = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', resolve(DIST), '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  const base = `http://127.0.0.1:${PORT}/`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(base, { method: 'HEAD' })).ok) break; } catch { /* not up yet */ }
    if (i > 150) throw new Error('vite preview did not answer at ' + base);
    await sleep(100);
  }
  opened = true;
  P = await connect(await browserUrlAsync(SESSION));
  ping = setInterval(() => { ab(SESSION, 'get', 'cdp-url').catch(() => {}); }, 60000);
  await P.initScript(INIT);
  mkdirSync(OUT, { recursive: true });
  for (const t of DAY ? dayTakes() : takes()) {
    await P.viewport(W, H, 1);
    await P.open(base + '?media&q=high&shots');
    await P.eval('window.__RIDER_TAKE = ' + JSON.stringify(t) + ';\n' + KIT + '\n' + ITEMS);
    const st = await P.eval(`MEDIA.start(${JSON.stringify(t.name)}, 'd', { same: false, fast: true, real: 3 }), MEDIA.done`, 300000).catch((e) => String(e).slice(0, 160));
    if (st !== 'done') {
      console.error(`${t.name}: ${st} ${await P.eval('MEDIA.error').catch(() => '')}`);
      code = 1;
      continue;
    }
    const built = await P.eval('window.__RIDER_BUILT');
    const shot = await P.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
    writeFileSync(join(OUT, t.name + '.jpg'), Buffer.from(shot.data, 'base64'));
    const bare = built.filter((b) => !b).length;
    console.log(`${t.name}: ${bare ? bare + ' not in his built body' : 'all in their built bodies'}`);
    if (DAY) console.log('  ' + (await P.eval('window.__RIDER_SEEN')));
    if (bare) code = 1;
  }
  if (DAY) {
    const ns = dayTakes().map((t) => join(OUT, t.name + '.jpg'));
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...ns.flatMap((n) => ['-i', n]), '-filter_complex', '[0][1]hstack[a];[2][3]hstack[b];[4][5]hstack[c];[a][b][c]vstack=inputs=3', '-q:v', '3', join(OUT, 'day.jpg')]);
    console.log('day: ' + join(OUT, 'day.jpg'));
  } else {
    // the board: the two rows, then the ten, each the middle of his frame, five to a row
    const f = (n) => join(OUT, n + '.jpg');
    const ff = (a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);
    const tile = IDS.map((id, i) => `[${i + 2}:v]crop=400:400:600:240,scale=480:480[t${i}]`).join(';');
    ff([...['row', 'row-34', ...IDS].flatMap((n) => ['-i', f(n)]), '-filter_complex',
      `[0:v]scale=2400:-2[a];[1:v]scale=2400:-2[b];${tile};[t0][t1][t2][t3][t4]hstack=inputs=5[r1];[t5][t6][t7][t8][t9]hstack=inputs=5[r2];[a][b][r1][r2]vstack=inputs=4`,
    '-frames:v', '1', '-q:v', '3', f('board')]);
    console.log('board: ' + f('board'));
  }
} catch (e) {
  console.error('riders board: ' + ((e && e.stack) || e));
  code = 1;
} finally {
  clearInterval(ping);
  try { P?.close(); } catch { /* gone */ }
  if (opened) await closeSession(SESSION);
  server?.kill();
}
process.exit(code);
