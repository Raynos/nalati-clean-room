#!/usr/bin/env node
// The horse in the game, on one board: ridden at a walk, a trot and a canter down the lane the gait clips use
// (tools/horse/motion/clip.mjs: the same page side, the same stick, the fixed clock), four pictures a stride
// from a lens off his right side, and one picture a gait from three quarters ahead.
//
//   node tools/horse/room/ingame.mjs --dist <built game> [--out docs/look/horse/in-game.jpg]
//        [--port 26521] [--session nalati-horse-room-3] [--gaits walk,trot,canter] [--left]
//        [--hour 12] [--coat 7a4526,15100d,0.45]
//   node tools/horse/room/ingame.mjs --dist <built game> --herd [--out docs/look/horse/herd.jpg]
//   node tools/horse/room/ingame.mjs --dist <built game> --herd --window --out <file>    (the rider's window: a herd
//       horse stood between the game's own lens and the rider, and the same horse beside that line)
//   node tools/horse/room/ingame.mjs --dist <built game> --herd --against --out <file>   (the lens 0.9 m and 2.6 m
//       from a herd horse's middle: what the lens is pressed against dissolves, and nothing further off does)
//
// --herd: two pictures of the wild herd in play instead (the herd's own drawing: horse-herd.ts): the rider is put
// down beside it, and the lens is set 5 m from the horse nearest him, then 22 m from the middle of the fourteen nearest.
// --left: the lens off his left side (the side his mane falls). --hour: the hour of the day (12: the look's noon
// key). --coat: a trial coat for him, as coat, points (hex) and white; without it he wears the game's own.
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

const HERD = args.includes('--herd');
const DIST = opt('dist'), OUT = resolve(opt('out', join(ROOT, HERD ? 'docs/look/horse/herd.jpg' : 'docs/look/horse/in-game.jpg')));
if (!DIST) throw new Error('--dist <dir>');
const session = opt('session', 'nalati-horse-room-3');
const GAITS = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };
const WANT = HERD ? ['herd'] : opt('gaits', 'walk,trot,canter').split(',');
const [W, H] = [800, 500];
const COLS = 4;
const COAT = opt('coat') ? ((c) => ({ coat: parseInt(c[0], 16), points: parseInt(c[1], 16), white: Number(c[2] ?? 0.9) }))(opt('coat').split(',')) : null;
const shot = (gait, bearing) => ({
  x: 160, z: 0, yaw: Math.PI / 2, tilt: gait === 'gallop' ? 1 : gait === 'walk' ? 0.22 : GAITS[gait] / GAITS.canter, rim: gait === 'gallop', hour: Number(opt('hour', 12)), lead: 240, plan: null,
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
      if (HERD) await page.P.eval(readFileSync(join(HERE, 'herd-page.js'), 'utf8') + '\n;0');
      const label = (text) => page.P.eval(`(() => { let d = document.getElementById('horse-board-label'); if (!d) { d = document.createElement('div'); d.id = 'horse-board-label'; d.style.cssText = 'position:fixed;left:14px;top:10px;font:600 20px system-ui;color:#fff;text-shadow:0 1px 3px #000;z-index:999'; document.body.appendChild(d); } d.style.opacity = '1'; d.textContent = ${JSON.stringify(text)}; })();0`);
      if (HERD) {
        // beside the herd: 16 m south of the horse nearest the herd's middle, standing; then the clock runs so the
        // nearest horses are given bodies, and the lens is set on them (near, then further off) where no horse
        // stands against it; the clock runs most of a second more before each picture, so no horse is caught
        // changing level under the moved lens
        const at = await page.ev('HERDSHOT.say()', 60000);
        const mid = await page.ev(`HERDSHOT.near(${at.cx}, ${at.cz})[0]`, 60000);
        await page.ev(`WALKCLIP.start('side', ${JSON.stringify({ ...shot('walk', 0), x: mid.x, z: mid.z + 16, yaw: Math.PI, tilt: 0, lead: 90 })})`, 180000);
        await page.ev('(window.__game.steed.wild = false, 0)', 60000);
        if (args.includes('--window')) {
          // the rider's window, by the game's own lens: a herd horse stood between the lens and him, then beside the line
          for (const [name, aside] of [['a herd horse covers the rider', 0], ['the same horse beside the line to him', 1.7]]) {
            const seen = await page.ev(`(WALKCLIP.aim = () => HERDSHOT.cover(0.5, ${aside}), WALKCLIP.step(150).then(() => HERDSHOT.cover(0.5, ${aside})))`, 60000);
            await label(`${name}: the game's lens ${seen.lens} m from him, the horse ${seen.horse} m`);
            writeFileSync(join(frames, String(k++).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 93));
          }
          errors.push(...page.errors.slice(0, 5));
          continue;
        }
        for (const [count, dist, eye, fov, name] of args.includes('--against') ? [[1, 0.9, 1.3, 60, 'against the lens'], [1, 2.6, 1.3, 60, 'a length off']] : [[1, 5, 1.5, 38, 'near'], [14, 22, 3.2, 36, 'far']]) {
          const seen = await page.ev(`(WALKCLIP.aim = () => HERDSHOT.aim('${name}', ${count}, ${dist}, ${eye}, ${fov}), WALKCLIP.aim(), WALKCLIP.step(40).then(() => (HERDSHOT.aim('${name}', ${count}, ${dist}, ${eye}, ${fov}, true), WALKCLIP.step(10))).then(() => HERDSHOT.aim('${name}', ${count}, ${dist}, ${eye}, ${fov})))`, 60000);
          await label(`the wild herd, ${name}: ${at.n} horses in the world, the nearest ${seen.near.slice(0, 3).join(', ')} m from the rider`);
          writeFileSync(join(frames, String(k++).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 93));
        }
        errors.push(...page.errors.slice(0, 5));
        continue;
      }
      // the page side steps the story past the taming without its last beat, which leaves him marked wild, and a wild
      // horse is drawn bare: he is the rider's own here, so he wears his tack (as game.ts has him once tamed)
      let w = await page.ev(`(window.__game.steed.wild = false, WALKCLIP.start('side', ${JSON.stringify(shot(gait, 0))}))`, 180000);
      if (COAT) await page.ev(`(window.__game.steed.setCoat(${JSON.stringify(COAT)}), 0)`, 60000);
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
  ffmpeg(['-framerate', '1', '-i', join(frames, '%03d.jpg'), '-vf', `tile=${HERD ? 2 : COLS}x${WANT.length}:padding=4:color=0x101010`, '-frames:v', '1', '-q:v', '3', OUT]);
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
