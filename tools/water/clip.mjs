#!/usr/bin/env node
// Deep water, falls and slopes in the running game (order 2.2a, V2-BUILD
// 7.17): a ten-second clip on a phone held upright, the hand's default look
// (P), of the rider wading into the Lake of the Sleeping Sky until he swims,
// his horse swimming it with him up, a test drop of 4.6 m that ends in a roll,
// and a slide down ground too steep to stand on. Then, not filmed, a drop of
// 9.2 m: the game's own fall wakes him by the fire.
//
//   node tools/water/clip.mjs --url http://localhost:26450/ [--out docs/look/water]
//        [--session nalati-sound-6] [--dry]
//   node tools/water/clip.mjs --dist <built game> [--port 26453] ...
//
// It builds nothing (the gate owns dist/): give it a served build or a built
// folder. The page is opened under the media kit's ?media mode (seeded random,
// fixed 60 Hz clock); tools/water/page.js moves him by the game's own stick
// and the camera is the game's own. The clock is stepped two frames a picture.
//
// Writes <out>/water.mp4 (H.264, 30 fps, muted, 402 by 874), <out>/water.jpg
// (a sheet of eight of its frames) and <out>/water.json (what was seen when).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { openPage } from '../fixtures/fixture.mjs';
import { serveDist } from '../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('water-clip: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
const W = 402, Hh = 874, FPS = 30;
const session = opt('session', 'nalati-sound-6');
/** the cuts: frames run in unfilmed, then frames filmed (60 Hz) */
const CUTS = [
  { name: 'wade', label: 'wading in until he swims', pre: 20, shot: 210 },
  { name: 'swim', label: 'the horse swims with him up', pre: 190, shot: 150 },
  { name: 'fall', label: 'a test drop of 4.6 m, and the roll', pre: 0, shot: 120 },
  { name: 'slide', label: 'a slide down ground too steep to stand on', pre: 10, shot: 120 },
];

if (!opt('url') && !opt('dist')) { say('give --url <served build> or --dist <built folder>'); process.exit(2); }
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = opt('url') ? null : await serveDist(resolve(opt('dist')), Number(opt('port', 26453)));
const base = opt('url') || server.url;
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server?.stop(); process.exit(130); });

let code = 1;
try {
  const out = flag('dry') ? mkdtempSync(join(tmpdir(), 'water-clip-')) : resolve(opt('out', join(ROOT, 'docs/look/water')));
  const frames = join(out, '.water-frames');
  mkdirSync(out, { recursive: true });
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const page = await openPage(base, session, 'fresh&hour=11');
  try {
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    const first = await page.P.eval('WATER.setup()');
    const name = (i) => join(frames, String(i).padStart(5, '0') + '.jpg');
    const track = [], parts = [];
    let n = 0;
    for (const c of CUTS) {
      parts.push({ label: c.label, fromS: +(n / FPS).toFixed(2) });
      let s = await page.ev(`WATER.cut(${JSON.stringify(c.name)}, ${c.pre})`, 120000);
      for (let i = 0; i < c.shot / 2; i++) {
        writeFileSync(name(n++), await page.P.shot(W, Hh, 1, 90));
        track.push({ cut: c.name, ...s });
        s = await page.ev('WATER.step(2)', 60000);
      }
    }
    const wake = await page.ev('WATER.wake()', 180000);
    const of = (cut) => track.filter((t) => t.cut === cut);
    const seen = {
      wade: { bands: [...new Set(of('wade').map((t) => t.band))], deepest: Math.max(...of('wade').map((t) => t.depth)), swamFrom: of('wade').find((t) => t.swimming)?.depth ?? null },
      swim: { mounted: of('swim').every((t) => t.mounted), swimming: of('swim').every((t) => t.swimming), paddle: Math.min(...of('swim').map((t) => t.horseSwim)), speed: of('swim').at(-1).speed, depth: of('swim').at(-1).depth },
      fall: { fall: of('fall').find((t) => t.fall)?.fall ?? null, rolled: of('fall').some((t) => t.rolling), hp: of('fall').at(-1).hp, alive: of('fall').at(-1).alive },
      slide: { slid: of('slide').some((t) => t.sliding), down: +(of('slide')[0].y - of('slide').at(-1).y).toFixed(2) },
      // where the water is over his chest (1.3 m), how far his feet are over the bed: never on it
      onBed: track.filter((t) => t.depth > 1.35 && t.overBed < 0.03).length,
      wake: { fell: wake.fell.fall, aliveAfter: wake.alive, at: [wake.after.x, wake.after.z], banner: wake.banner },
    };
    const ok = first.horse && seen.wade.bands.includes('chest') && seen.wade.bands.includes('swim') && seen.swim.mounted && seen.swim.swimming && seen.swim.paddle > 0.9
      && seen.fall.fall && seen.fall.fall.drop > 3 && !seen.fall.fall.wake && seen.fall.rolled && seen.fall.alive && seen.slide.slid && seen.slide.down > 0.5 && seen.onBed === 0
      && seen.wake.fell && seen.wake.fell.wake && seen.wake.aliveAfter && /fire/i.test(seen.wake.banner) && !page.errors.length;
    const text = `wading: ${seen.wade.bands.join(', ')}, swimming from ${seen.wade.swamFrom} m; the horse swims ${seen.swim.speed} m/s in ${seen.swim.depth} m, his paddle at least ${seen.swim.paddle}; `
      + `the drop ${seen.fall.fall ? seen.fall.fall.drop.toFixed(2) + ' m cost ' + seen.fall.fall.cost : 'none'}, rolled ${seen.fall.rolled}; the slide ${seen.slide.down} m down; on the bed over the chest ${seen.onBed} pictures; `
      + `a ${seen.wake.fell ? seen.wake.fell.drop.toFixed(2) : '?'} m drop: "${seen.wake.banner}", up at (${seen.wake.at.join(', ')})` + (page.errors.length ? '; page error: ' + page.errors[0] : '');
    const picks = [20, 90, 115, 150, 185, 215, 245, 285].map((k) => Math.min(n - 1, k));
    const sheet = join(out, 'water.jpg');
    ffmpeg([...picks.flatMap((p) => ['-i', name(p)]), '-filter_complex', picks.map((_, i) => `[${i}:v]`).join('') + 'hstack=inputs=' + picks.length, '-q:v', '3', sheet]);
    if (flag('dry')) say(`${ok ? 'pass' : 'FAIL'} (dry) ${text}; sheet ${sheet}`);
    else {
      const file = join(out, 'water.mp4');
      ffmpeg(['-framerate', String(FPS), '-i', join(frames, '%05d.jpg'), '-vf', `scale=${W}:${Hh},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS), '-an', '-movflags', '+faststart', file]);
      writeFileSync(join(out, 'water.json'), JSON.stringify({
        made: 'node tools/water/clip.mjs', build: rev, query: '?media&fresh&hour=11', look: 'the hand, P (the default)', fps: FPS, size: [W, Hh], secs: +(n / FPS).toFixed(2),
        parts, sheet: picks.map((p) => +(p / FPS).toFixed(2)), seen, track: track.filter((_, i) => i % 5 === 0), pageErrors: page.errors.slice(0, 5),
      }, null, 1) + '\n');
      rmSync(frames, { recursive: true, force: true });
      say(`${ok ? 'PASS' : 'FAIL'} ${relative(ROOT, file)}: ${(n / FPS).toFixed(1)} s: ${text}; build ${rev}`);
    }
    code = ok ? 0 : 1;
  } finally {
    await page.close();
  }
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  await closeSession(session).catch(() => {});
  server?.stop();
}
process.exit(code);
