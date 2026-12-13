#!/usr/bin/env node
// The horse in the game, on one board: ridden at a walk, a trot and a canter down the lane the gait clips use
// (tools/horse/motion/clip.mjs: the same page side, the same stick, the fixed clock), four pictures a stride
// from a lens off his right side, and one picture a gait from three quarters ahead.
//
//   node tools/horse/room/ingame.mjs --dist <built game> [--out docs/look/horse/in-game.jpg]
//        [--port 26521] [--session nalati-horse-room-3] [--gaits walk,trot,canter] [--left]
//
// --left: the lens off his left side (the side his mane falls).
//
// The game is not built here: build it into a folder of your own first (pnpm exec vite build --outDir <dir>).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../../media/cdp.mjs';
import { openPage } from '../../fixtures/fixture.mjs';
import { serveDist } from '../../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const say = (s) => console.log('horse-board: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });

const DIST = opt('dist'), OUT = resolve(opt('out', join(ROOT, 'docs/look/horse/in-game.jpg')));
if (!DIST) throw new Error('--dist <dir>');
const session = opt('session', 'nalati-horse-room-3');
const GAITS = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };
const WANT = opt('gaits', 'walk,trot,canter').split(',');
const [W, H] = [800, 500];
const COLS = 4;
const shot = (gait, bearing) => ({
  x: 160, z: 0, yaw: Math.PI / 2, tilt: gait === 'gallop' ? 1 : gait === 'walk' ? 0.22 : GAITS[gait] / GAITS.canter, rim: gait === 'gallop', hour: 10.5, lead: 240, plan: null,
  dist: 5.6 * (args.includes('--left') ? -1 : 1), eye: 1.15, fov: 28, at: 1.12, bearing: (bearing * Math.PI) / 180, aim: (3 * Math.PI) / 4,
});

const server = await serveDist(resolve(DIST), Number(opt('port', 26521)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });
let code = 1;
const frames = OUT + '.frames';
try {
  mkdirSync(dirname(OUT), { recursive: true });
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const errors = [];
  let k = 0;
  for (const gait of WANT) {
    const page = await openPage(server.url, session, 'fresh');
    try {
      await page.P.viewport(W, H, 1.5);
      for (const f of ['tools/media/adapter.js', 'tools/gate/lens/assert.js', 'tools/camera/page.js', 'tools/horse/motion/page.js']) await page.P.eval(readFileSync(join(ROOT, f), 'utf8') + '\n;0');
      const label = (text) => page.P.eval(`(() => { let d = document.getElementById('horse-board-label'); if (!d) { d = document.createElement('div'); d.id = 'horse-board-label'; d.style.cssText = 'position:fixed;left:14px;top:10px;font:600 20px system-ui;color:#fff;text-shadow:0 1px 3px #000;z-index:999'; document.body.appendChild(d); } d.style.opacity = '1'; d.textContent = ${JSON.stringify(text)}; })();0`);
      // the page side steps the story past the taming without its last beat, which leaves him marked wild, and a wild
      // horse is drawn bare: he is the rider's own here, so he wears his tack (as game.ts has him once tamed)
      let w = await page.ev(`(window.__game.steed.wild = false, WALKCLIP.start('side', ${JSON.stringify(shot(gait, 0))}))`, 180000);
      await page.ev('(window.__game.steed.wild = false, WALKCLIP.step(2))', 60000);
      // one stride in pictures: step the clock until the stride's phase has gone a quarter on, three times
      for (let c = 0; c < COLS; c++) {
        const view = c === COLS - 1 ? 'three quarters' : 'side';
        // the lens is set after a frame is drawn, for the next: two frames on, the picture is from the new place
        if (c === COLS - 1) w = await page.ev(`(WALKCLIP.opts.bearing = ${(42 * Math.PI) / 180}, WALKCLIP.step(2))`, 60000);
        await label(`${gait}, ${view}, stride ${(w.phase % 1).toFixed(2)}, ${w.speed.toFixed(1)} m/s`);
        writeFileSync(join(frames, String(k++).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 93));
        const from = w.phase;
        for (let i = 0; i < 240 && w.phase - from < 0.27; i++) w = await page.ev('WALKCLIP.step(1)', 60000);
      }
      if (w.gait !== Object.keys(GAITS).indexOf(gait) + 1) errors.push(`${gait}: he is at gait ${w.gait}`);
      errors.push(...page.errors.slice(0, 5));
    } finally {
      await page.close();
    }
  }
  ffmpeg(['-framerate', '1', '-i', join(frames, '%03d.jpg'), '-vf', `tile=${COLS}x${WANT.length}:padding=4:color=0x101010`, '-frames:v', '1', '-q:v', '3', OUT]);
  say(`${errors.length ? 'FAIL ' + errors.join('; ') : 'ok'} ${OUT}: ${WANT.join(', ')}, ${COLS} pictures each`);
  code = errors.length ? 1 : 0;
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  rmSync(frames, { recursive: true, force: true });
  await closeSession(session).catch(() => {});
  server.stop();
}
process.exit(code);
