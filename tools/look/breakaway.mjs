#!/usr/bin/env node
// The corner's breakaway, shot a frame a picture (order 2.10's one comparison: the same breakaway replayed in the
// look as it is and with its busiest layer held down, so reviewers can mark the first frame in which the ewe that
// leaves the flock can be picked out).
//
//   node tools/look/breakaway.mjs --dist <built folder> --out <folder> [--query <a flag of the build's>]
//       [--port 26461] [--session nalati-look-3] [--seed 2] [--approach south] [--before 1.5] [--after 4]
//
// It serves the built folder it is given (never dist/, which is the gate's), opens the door fixture `corner-job`
// under the media kit's ?media mode (seeded Math.random, a fixed 60 Hz clock) and rides it with the job's own bot
// (tools/job/page.js, tools/job/herder.js), exactly as tools/job/job.mjs does. The ride is the same ride whatever
// the look, so a second run with another --query shows the same ewe leaving at the same frame.
//
// Two passes. The first rides with no pictures until one ewe has broken away, and reads when. The second, on a
// fresh page, rides to --before seconds ahead of that, then takes a picture every frame of the clock (402 by 874
// at 2, the phone's frame, HUD hidden) until --after seconds past it. Writes <out>/000.jpg ..., <out>/clip.mp4 (30 fps: half
// speed, every frame shown) and <out>/breakaway.json (each picture's frame of the ride, and what the job says).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { doorQuery, fixtures, openPage, setDoor } from '../fixtures/fixture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const say = (s) => console.log('breakaway: ' + s);
const dist = opt('dist');
const out = opt('out');
if (!dist || !out) { say('give --dist <built folder> and --out <folder>'); process.exit(2); }
const query = opt('query', '');
const seed = Number(opt('seed', 2));
const approach = opt('approach', 'south');
const before = Number(opt('before', 1.5));
const after = Number(opt('after', 4));
const session = opt('session', 'nalati-look-3');
const W = 402, H = 874;

const herderSrc = readFileSync(join(ROOT, 'tools/job/herder.js'), 'utf8').replace('export function createHerder', 'window.createHerder = function createHerder');

async function open(base) {
  const fx = structuredClone(fixtures().doors.find((f) => f.id === 'corner-job'));
  fx.before[0].seed = seed;
  const page = await openPage(base, session, doorQuery(fx) + (query ? '&' + query : ''));
  try {
    await setDoor(page, fx);
    await page.P.eval(herderSrc + '\n;0');
    await page.P.eval(readFileSync(join(ROOT, 'tools/job/page.js'), 'utf8') + '\n;0');
    await page.P.eval(`JOBBOT.begin(${JSON.stringify({ approach, seed, secs: 480, cam: { turn: 0, pitch: -0.3, zoom: 1.5 } })})`);
    return page;
  } catch (e) {
    await page.close();
    throw e;
  }
}

const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(resolve(dist), Number(opt('port', 26461)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session).catch(() => {}); server.stop(); process.exit(130); });
let code = 1;
try {
  // pass 1: when does she go
  let page = await open(server.url);
  let at = -1, who = -1;
  try {
    for (let k = 0; k < 480 * 60; k += 30) {
      const s = await page.ev('JOBBOT.step(30)', 60000);
      const w = await page.P.eval('JOBBOT.where()');
      if (w.broke > 0) { const b = (await page.P.eval('JOBBOT.report()')).breaks[0]; at = b.at; who = b.id; break; }
      if (s.finished) break;
    }
  } finally {
    await page.close();
  }
  if (at < 0) throw new Error('no ewe broke away on seed ' + seed);
  say(`ewe ${who} breaks away at ${at.toFixed(1)} s of the ride (seed ${seed}, ${approach})`);
  // pass 2: the pictures
  rmSync(resolve(out), { recursive: true, force: true });
  mkdirSync(resolve(out), { recursive: true });
  page = await open(server.url);
  try {
    const k0 = Math.max(0, Math.round((at - before) * 60));
    const k1 = Math.round((at + after) * 60);
    await page.ev(`JOBBOT.step(${k0})`, 600000);
    // the HUD is off in the pictures: it marks a stray with a badge, and the question is when the land's own look
    // lets her be picked out (the kit's way: tools/look/shoot-cameras.mjs)
    await page.P.eval(`(() => { const ui = document.getElementById('ui'); if (ui) ui.style.opacity = '0'; return 0; })()`);
    const frames = [];
    for (let n = 0; k0 + n <= k1; n++) {
      writeFileSync(join(resolve(out), String(n).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 92));
      const w = await page.P.eval('JOBBOT.where()');
      frames.push({ n, k: w.k, broke: w.broke, wolf: w.wolf, strays: w.strays });
      await page.ev('JOBBOT.step(1)', 60000);
    }
    const r = await page.P.eval('JOBBOT.report()');
    const b = r.breaks[0];
    const first = frames.find((f) => f.broke > 0);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '30', '-i', join(resolve(out), '%03d.jpg'), '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-an', '-movflags', '+faststart', join(resolve(out), 'clip.mp4')], { stdio: ['ignore', 'ignore', 'inherit'] });
    writeFileSync(join(resolve(out), 'breakaway.json'), JSON.stringify({
      made: 'node tools/look/breakaway.mjs', build: rev, query, seed, approach, size: [W * 2, H * 2], clock: 60,
      ewe: b ? b.id : null, brokeAtS: b ? b.at : null, jobSaysBrokenFromPicture: first ? first.n : null, pictures: frames.length, frames,
      pageErrors: page.errors.slice(0, 3),
    }, null, 1) + '\n');
    const same = b && b.id === who && Math.abs(b.at - at) < 0.05;
    say(`${same && !page.errors.length ? 'OK' : 'FAIL'} ${frames.length} pictures into ${out}: frames ${k0} to ${k1} of the ride, the job counts her broken from picture ${first ? first.n : 'none'}`
      + `${same ? '' : '; the second pass did not break as the first did'}${page.errors.length ? '; page error: ' + page.errors[0] : ''}; build ${rev}${query ? ', ?' + query : ''}`);
    code = same && !page.errors.length ? 0 : 1;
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
