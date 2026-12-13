#!/usr/bin/env node
// The horse off the gait (order 2.8a): clips of him by his own mind in the running game.
//
//   node tools/horse/mind/clip.mjs --dist <built game> --scene <scene> --out <file.mp4>
//        [--port 26500] [--session nalati-horse-1] [--every 2]
//
// Scenes (each with its place, lens and length below):
//   stand  thirty seconds of him standing loose (7.2's check: beside film of a standing horse): his weight
//          shifting, a hind leg rested, his ears and tail alive; side-on, the whole horse, landscape
//   graze  grazing, a step now and then to the next bite
//   drink  he goes from the bank to the water and drinks
//   shy    lightning strikes 22 m off his left: his ears go to it, then he shies, bolts and stands to watch it
//   pat    the rider at his neck pats him, twice
//   jump   ridden at a trot straight at a rail 0.8 m high: he takes it by himself
//   call   whistled from 150 m off with rock and banks between: he answers, and comes from where he is by a way a
//          horse takes, heard before he is seen; the game's own camera on the rider (portrait)
//
// The game is not built here: build it into a folder of your own first. The page runs under the media kit's
// ?media mode (seeded random, fixed 60 Hz clock). Writes <out> (H.264, 30 fps, muted) and <out>.json: what he
// did at each picture (act, place, speed, how far his ears and head were on what he heeds).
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
const say = (s) => console.log('mind-clip: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });

const DIST = opt('dist'), OUT = opt('out'), SCENE = opt('scene', 'stand');
const session = opt('session', 'nalati-horse-1');
const FPS = 30, EVERY = Number(opt('every', 2));
const side = { lens: 'still', dist: 5, eye: 1.15, at: 1.0, fov: 30, bearing: 0, ahead: 0 };
/** each scene: where, the lens, how long, and what passes */
const SCENES = {
  stand: { x: 182, z: -190, yaw: Math.PI / 2, secs: 30, ...side, pass: (tr) => tr.every((t) => t.speed < 0.05) && tr.some((t) => Math.abs(t.rest) > 0.8) },
  graze: { x: 182, z: -190, yaw: Math.PI / 2, secs: 15, ...side, dist: 5.5, pass: (tr) => tr.every((t) => t.act === 'graze') && tr.some((t) => t.head < -0.8) },
  drink: { x: -118, z: -176, yaw: -Math.PI / 2, secs: 20, ...side, lens: 'follow', dist: 6, pass: (tr) => tr.some((t) => t.act === 'drink') },
  shy: { x: 182, z: -190, yaw: Math.PI / 2, secs: 10, ...side, lens: 'follow', dist: 9, fov: 40, pass: (tr) => tr.some((t) => t.act === 'shy') && tr.some((t) => t.act === 'bolt') },
  pat: { x: 182, z: -190, yaw: Math.PI / 2, secs: 10, ...side, dist: -5, bearing: 0.4, pass: (tr) => tr.some((t) => t.act === 'patted') },
  jump: { x: 182, z: -190, yaw: Math.PI / 2, secs: 6, ...side, lens: 'follow', dist: 8, fov: 38, lead: 30, pass: (tr) => tr.some((t) => t.x > 182 + 16) },
  call: { x: 59.1, z: -128.6, yaw: 0, rx: 38.8, rz: 22.9, ryaw: Math.atan2(59.1 - 38.8, -128.6 - 22.9), secs: 40, lens: 'game', pass: (tr) => Math.hypot(tr[tr.length - 1].x - 38.8, tr[tr.length - 1].z - 22.9) < 4.2 },
};
const S = SCENES[SCENE];
if (!DIST || !OUT || !S) throw new Error('--dist <dir> --scene ' + Object.keys(SCENES).join('|') + ' --out <file.mp4>');
const [W, Hh] = S.lens === 'game' ? [402, 874] : [874, 402];
const opts = { ...S, scene: SCENE, hour: 10.5, lead: S.lead ?? 60, pass: undefined };

const server = await serveDist(resolve(DIST), Number(opt('port', 26500)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });
let code = 1;
try {
  const out = resolve(OUT);
  const frames = out + '.frames';
  mkdirSync(dirname(out), { recursive: true });
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const page = await openPage(server.url, session, 'fresh');
  try {
    if (S.lens !== 'game') await page.P.viewport(W, Hh, 2);
    await page.P.eval(readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(ROOT, 'tools/gate/lens/assert.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(ROOT, 'tools/camera/page.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    const track = [];
    let w = await page.ev(`MINDCLIP.start(${JSON.stringify(opts)})`, 180000);
    const n = Math.round(S.secs * FPS);
    for (let i = 0; i < n; i++) {
      writeFileSync(join(frames, String(i).padStart(5, '0') + '.jpg'), await page.P.shot(W, Hh, 1, 92));
      track.push(w);
      w = await page.ev(`MINDCLIP.step(${EVERY})`, 60000);
    }
    ffmpeg(['-framerate', String(FPS), '-i', join(frames, '%05d.jpg'), '-vf', `scale=${W}:${Hh},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS), '-an', '-movflags', '+faststart', out]);
    const ok = S.pass(track) && !page.errors.length;
    const r3 = (v) => (typeof v === 'number' ? +v.toFixed(3) : v);
    writeFileSync(out + '.json', JSON.stringify({
      made: 'node tools/horse/mind/clip.mjs', scene: SCENE, fps: FPS, every: EVERY, size: [W, Hh], secs: S.secs, opts, ok,
      pageErrors: page.errors.slice(0, 5), track: track.map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, r3(v)]))),
    }) + '\n');
    rmSync(frames, { recursive: true, force: true });
    const acts = [...new Set(track.map((t) => t.act))].join(' > ');
    say(`${ok ? 'ok' : 'FAIL'} ${out}: ${SCENE}, ${S.secs} s, ${acts}` + (page.errors.length ? '; page error: ' + page.errors[0] : ''));
    code = ok ? 0 : 1;
  } finally {
    await page.close();
  }
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  await closeSession(session).catch(() => {});
  server.stop();
}
process.exit(code);
