#!/usr/bin/env node
// Your own view, played (order 0.3: the approach a reviewer chooses). Opens
// untouched V1 (.control/dist) at 402 by 874 as a phone, under the media
// kit's ?media mode (fresh save, seeded Math.random, the 60 Hz clock), puts
// the rider in the saddle on the same stretch of the Kings Road as the
// comparison's walk, at the same hour, and hands the game over: from then on
// it runs in real time and only your input moves it.
//
//   node tools/compare/ride.mjs [--dist <dir> | --url <addr>] [--session <name>]
//     [--at <x,z,yaw>] [--hour <h>]
//   (default: untouched V1, the main checkout's .control/dist; in the saddle
//   at (50, 3.4) on the Kings Road facing 1.768, at 10:30)
//
// It prints the session's name and serves until you type `quit`. Lines on
// its standard input are input, sent to the page as a phone or a keyboard
// sends it (Chrome DevTools Input events, not game calls):
//
//   walk <secs> [px]     the left thumb on the stick, pushed up px (default 16)
//                        for secs, then lifted: V1's walk is a half-tilt of the
//                        stick (8 to 16 px of its 56; past ~17 px he trots)
//   steer <secs> <dx> <dy>  the stick held at (dx, dy) px from where it landed
//   look <dx> <dy>       a right-thumb drag of (dx, dy) px: turns the camera
//   tap <x> <y>          one touch at (x, y) CSS px: a HUD button
//   key <code> <secs>    a key held for secs (KeyW rides on at a canter:
//                        V1 has no walk on the keyboard; ShiftLeft gallops)
//   shot <file.png>      a screenshot
//   quit                 close the browser and stop serving
//
// Or drive the session yourself with agent-browser (--session <name>).
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { serveDist } from '../gate/lens.mjs';
import { controlDist } from './capture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 402, H = 874;
const [AX, AZ, AYAW] = (opt('at', '50,3.4,1.768')).split(',').map(Number);
const HOUR = Number(opt('hour', 10.5));

const session = opt('session', 'nalati-media-ride-' + process.pid);
let server = null;
let url = opt('url');
if (!url) {
  server = await serveDist(opt('dist') ? resolve(opt('dist')) : controlDist());
  url = server.url;
}
const adapter = new Function('window', src('tools/media/adapter.js') + '\n;return window.MEDIA_ADAPTER;')({});
const init = 'window.__MEDIA_OPTS = ' + JSON.stringify({ ...(adapter.init || {}), touch: true }) + ';\n' + src('tools/media/init.js');
const stage = `window.COMPARE_RIDE = [{
  id: 'compare/ride', name: 'in the saddle', hour: ${HOUR}, weather: 'clear',
  async setup(M, A) {
    A.progress('mq_stones');
    A.clear();
    A.ride(${AX}, ${AZ}, ${AYAW});
    A.g.rig.yaw = ${AYAW} + Math.PI;
    await M.secs(0.5);
  },
}];
MEDIA.shots = window.COMPARE_RIDE; true;`;
const inject = ['(() => {' + src('tools/media/runner.js') + '\n})();', src('tools/media/adapter.js'), stage].join('\n');

const P = await connect(await browserUrlAsync(session));
const stop = async () => { try { P.close(); } catch { /* gone */ } await closeSession(session); server?.stop(); };
process.on('SIGINT', async () => { await stop(); process.exit(0); });
await P.viewport(W, H, 2);
await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await P.initScript(init);
const page = url + (url.includes('?') ? '&' : '?') + 'media&' + adapter.query({}, 'p');
await P.open(page);
await P.eval(inject);
const st = await P.eval(`MEDIA.start('compare/ride', 'p', { fast: true, real: 3 }), MEDIA.done`, 300000);
if (st !== 'done') { console.log('ride: FAIL the stage did not run: ' + (await P.eval('MEDIA.error'))); await stop(); process.exit(1); }
// hand the game over: no camera hold, no staging hooks, frames at the
// display's pace, and the wall clock's time in them, so the game plays at the
// speed it would on a phone however many frames the browser draws (the 60 Hz
// clock would run it slow in a browser capped below 60)
await P.eval('MEDIA.camFree(); MEDIA.playCss(); const H = window.__media; H.pre = null; H.post = null; H.fast = false; H.now = () => performance.now(); H.thaw(); true');
console.log(`ride: in the saddle at (${AX}, ${AZ}), ${HOUR}:00 by the game's clock, at 402x874 (touch), on ${page}`);
console.log(`ride: session ${session}; type walk <secs> [px], steer <secs> <dx> <dy>, look <dx> <dy>, tap <x> <y>, key <code> <secs>, shot <file.png>, quit`);

const touch = (type, pts) => P.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
async function hold(secs, dx, dy) {
  const x = W * 0.25, y = H * 0.8;
  await touch('touchStart', [[x, y]]);
  // a thumb moves out over a few frames, not in one jump
  for (let i = 1; i <= 4; i++) { await touch('touchMove', [[x + (dx * i) / 4, y + (dy * i) / 4]]); await sleep(16); }
  const end = Date.now() + secs * 1000;
  while (Date.now() < end) { await touch('touchMove', [[x + dx, y + dy]]); await sleep(100); }
  await touch('touchEnd', []);
}
const KEYS = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ShiftLeft: 'Shift', Space: ' ' };
const ping = setInterval(() => { browserUrlAsync(session).catch(() => {}); }, 60000);
const rl = createInterface({ input: process.stdin });
for await (const line of rl) {
  const [cmd, ...a] = line.trim().split(/\s+/);
  try {
    if (cmd === 'walk') await hold(Number(a[0] || 3), 0, -Number(a[1] || 16));
    else if (cmd === 'steer') await hold(Number(a[0] || 2), Number(a[1] || 0), Number(a[2] || 0));
    else if (cmd === 'look') {
      const x = W * 0.75, y = H * 0.5, dx = Number(a[0] || 0), dy = Number(a[1] || 0);
      await touch('touchStart', [[x, y]]);
      for (let i = 1; i <= 10; i++) { await touch('touchMove', [[x + (dx * i) / 10, y + (dy * i) / 10]]); await sleep(16); }
      await touch('touchEnd', []);
    } else if (cmd === 'tap') {
      const x = Number(a[0] || 0), y = Number(a[1] || 0);
      await touch('touchStart', [[x, y]]); await sleep(60); await touch('touchEnd', []);
    } else if (cmd === 'key') {
      const code = a[0], key = KEYS[code] || code;
      await P.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
      await sleep(Number(a[1] || 1) * 1000);
      await P.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
    } else if (cmd === 'shot') {
      writeFileSync(resolve(a[0] || 'ride.png'), Buffer.from((await P.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    } else if (cmd === 'quit') break;
    else if (cmd) { console.log('ride: no such command: ' + cmd); continue; }
    if (cmd) console.log('ride: ok ' + line.trim());
  } catch (e) { console.log('ride: ' + cmd + ' failed: ' + String(e.message || e).split('\n')[0]); }
}
clearInterval(ping);
await stop();
process.exit(0);
