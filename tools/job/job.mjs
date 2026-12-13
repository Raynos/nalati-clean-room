#!/usr/bin/env node
// The corner's job, done by a seeded bot in the running game (order 2.3).
//
//   node tools/job/job.mjs [--approach south,fold] [--seed 2,5] [--no-build]
//       [--port 26420] [--session nalati-media-92] [--secs 480] [--lens]
//   node tools/job/job.mjs --clip [--approach south] [--seed 2] [--out docs/look/job]
//       [--cam-turn 0] [--cam-pitch -0.3] [--zoom 1.5] [--keep]
//
// The game is built from this checkout into dist/ and served; each run opens
// a fresh page under the media kit's ?media mode (seeded Math.random, fixed
// 60 Hz clock) and sets the door fixture `corner-job` (tools/fixtures), which
// is how the job is reached until order 4.2: Game.startJob stages the
// corner's cast, lends the rider Marat's mare and begins the drive. Then
// tools/job/page.js rides the mare by the game's own stick, steered by
// tools/job/herder.js (the same herding tests/corner-job.test.ts runs under
// node), until every ewe is through the gate, the drive fails or the time is
// up.
//
// The approaches: `south`, from the beat's start on the south bank; `fold`,
// the rider first crosses the bridge to the fold's gate and comes back over
// the ford to come up behind the flock.
//
// Prints one line a run and a last line; exits 0 when every run has nine or
// more through the gate, one having broken away and been brought back, on
// the lent mare, with no page error.
//
// --lens puts the lens assert (tools/gate/lens/assert.js, order 1.3) over each
// ride: every frame of it, the lens is inside no rock, building, animal or
// body. The picture is then the game's own riding camera (the bot holds only
// the frame its stick is read in, not the pitch or the boom), and a run
// passes only if no frame is caught.
//
// --clip rides one run with the clock stepped two frames a picture, each a
// screenshot of the frozen page, and cuts about fifteen seconds from it: the
// flock in the ford, the one that breaks away, her return, and the gate.
// Writes <out>/drive.mp4 (H.264, 30 fps, muted, 402 by 874), <out>/drive.jpg
// (a sheet of its frames) and <out>/drive.json (what was seen when).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { doorQuery, fixtures, openPage, setDoor } from '../fixtures/fixture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('job: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
const W = 402, Hh = 874, FPS = 30;

const approaches = String(opt('approach', flag('clip') ? 'south' : 'south,fold')).split(',');
const seeds = String(opt('seed', flag('clip') ? '2' : '2,5')).split(',').map(Number);
const session = opt('session', 'nalati-media-92');
const secs = Number(opt('secs', 480));

/** the herder as the page takes it: the same file, its one export hung on window */
const herderSrc = readFileSync(join(HERE, 'herder.js'), 'utf8').replace('export function createHerder', 'window.createHerder = function createHerder');

async function open(base, sess, seed) {
  const fx = structuredClone(fixtures().doors.find((f) => f.id === 'corner-job'));
  fx.before[0].seed = seed;
  const page = await openPage(base, sess, doorQuery(fx));
  try {
    const first = await setDoor(page, fx);
    await page.P.eval(herderSrc + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    return { page, first };
  } catch (e) {
    await page.close();
    throw e;
  }
}

const secsOf = (k) => (k < 0 ? 'never' : (k / 60).toFixed(1) + ' s');

function line(approach, seed, r, errors) {
  const brought = r.breaks.filter((b) => b.back >= 0);
  const ok = r.state === 'passed' && r.through >= 9 && r.breaks.length >= 1 && brought.length >= 1 && r.mounted && r.lent && !errors.length;
  const b = r.breaks.map((q) => `at ${q.at.toFixed(0)} s, back ${q.back < 0 ? 'never' : `at ${q.back.toFixed(0)} s (${q.by === 'gate' ? 'through the gate' : 'in the flock'})`}`).join('; ');
  return {
    ok,
    text: `${ok ? 'pass' : 'FAIL'} ${approach}, seed ${seed}: ${r.state}, ${r.through} of 12 through the gate (${r.calm} calm, ${r.panicked} panicked), ${r.lost} lost; `
      + `${r.breaks.length} broke away (${b || 'none'}); passed at ${r.passedAt.toFixed(0)} s of ${r.secs.toFixed(0)} s ridden; `
      + `the mare's ears went to the wolf at ${secsOf(r.marks.heed)}, he showed at ${secsOf(r.marks.show)}; on the lent mare (no horse owned: ${r.lent}); `
      + (errors.length ? 'page error: ' + errors[0] : 'no page error'),
  };
}

if (!flag('no-build')) {
  say('building this checkout into dist/ ...');
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(join(ROOT, 'dist'), Number(opt('port', 26420)));
const sessions = new Set();
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { for (const s of sessions) await closeSession(s); server.stop(); process.exit(130); });
let code = 1;
try {
  if (!flag('clip')) {
    let passed = 0;
    for (let i = 0; i < approaches.length; i++) {
      const approach = approaches[i], seed = seeds[i] ?? seeds[seeds.length - 1], sess = session + '-' + (i + 1);
      sessions.add(sess);
      let res;
      try {
        const { page } = await open(server.url, sess, seed);
        try {
          if (flag('lens')) await page.P.eval(readFileSync(join(ROOT, 'tools/gate/lens/assert.js'), 'utf8') + '\n;0');
          await page.P.eval(`JOBBOT.begin(${JSON.stringify(flag('lens') ? { approach, seed, secs, cam: { own: true } } : { approach, seed, secs })})`);
          if (flag('lens')) await page.P.eval('window.__lens.install(); window.__lens.reset(); 0');
          const r = await page.ev('JOBBOT.run()', 1500000);
          res = line(approach, seed, r, page.errors);
          if (flag('lens')) {
            const L = await page.P.eval('window.__lens.report()');
            const things = Object.entries(L.things).sort((a, b) => b[1] - a[1]);
            const clean = L.frames > 0 && L.bad === 0 && L.mounted > 0;
            res.ok = res.ok && clean;
            res.text = (res.ok ? 'pass' : 'FAIL') + res.text.replace(/^(pass|FAIL)/, '') + `; the flock opened the riding camera's boom by up to ${r.opened} m; the lens assert over the ride: ${L.frames} frames (${L.mounted} mounted), `
              + (L.bad ? `${L.bad} with the lens inside ${things.map(([k, n]) => `${k} (${n})`).join(', ')}; first ${JSON.stringify(L.first[0])}` : 'the lens inside nothing');
          }
        } finally {
          await page.close();
        }
      } catch (e) {
        res = { ok: false, text: `FAIL ${approach}, seed ${seed}: ${String(e?.message || e).split('\n')[0]}` };
      }
      say(res.text);
      if (res.ok) passed++;
    }
    say(`${passed === approaches.length ? 'PASS' : 'FAIL'} ${passed} of ${approaches.length} approaches on build ${rev}: nine or more through the gate, one broken away and brought back${flag('lens') ? ', and the lens inside nothing on any frame of the ride' : ''}`);
    code = passed === approaches.length ? 0 : 1;
  } else {
    const approach = approaches[0], seed = seeds[0];
    const out = resolve(opt('out', join(ROOT, 'docs/look/job')));
    const frames = join(out, '.drive-frames');
    mkdirSync(out, { recursive: true });
    rmSync(frames, { recursive: true, force: true });
    mkdirSync(frames, { recursive: true });
    sessions.add(session);
    const { page } = await open(server.url, session, seed);
    try {
      const cam = { turn: Number(opt('cam-turn', 0)), pitch: Number(opt('cam-pitch', -0.3)), zoom: Number(opt('zoom', 1.5)) };
      await page.P.eval(`JOBBOT.begin(${JSON.stringify({ approach, seed, secs, cam })})`);
      const name = (i) => join(frames, String(i).padStart(5, '0') + '.jpg');
      const track = [];
      let n = 0;
      for (;; n++) {
        writeFileSync(name(n), await page.P.shot(W, Hh, 1, 90));
        const w = await page.P.eval('JOBBOT.where()');
        track.push(w);
        if (w.finished || n > secs * FPS) break;
        await page.ev('JOBBOT.step(2)', 60000);
        if (n % 300 === 0) say(`${(w.k / 60).toFixed(0)} s: ${w.mode}, flock ${w.flock}, strays ${w.strays}, through ${w.through}, wolf ${w.wolf}`);
      }
      const r = await page.P.eval('JOBBOT.report()');
      const res = line(approach, seed, r, page.errors);
      say(res.text);
      // the cuts, in pictures (two frames of the clock each): the ford, the breakaway, her return, the gate
      const pic = (k) => Math.max(0, Math.min(n, Math.round(k / 2)));
      const b = r.breaks.find((q) => q.back >= 0) ?? r.breaks[0];
      const cuts = [];
      const cut = (label, fromS, toS) => cuts.push({ label, from: pic(fromS * 60), to: pic(toS * 60) });
      cut('the flock in the ford', r.marks.ford / 60 - 2.5, r.marks.ford / 60 + 1);
      if (b) {
        cut('one breaks away from the wolf', b.at - 1, b.at + 3.5);
        if (b.back >= 0) cut('she is brought back', b.back - 3.5, b.back + 0.5);
      }
      cut('through the gate', r.marks.firstThrough / 60 - 1, r.marks.firstThrough / 60 + 3);
      const list = cuts.flatMap((c) => Array.from({ length: c.to - c.from }, (_, i) => c.from + i));
      const pick = join(out, '.drive-pick');
      rmSync(pick, { recursive: true, force: true });
      mkdirSync(pick, { recursive: true });
      list.forEach((p, i) => writeFileSync(join(pick, String(i).padStart(5, '0') + '.jpg'), readFileSync(name(p))));
      const file = join(out, 'drive.mp4');
      ffmpeg(['-framerate', String(FPS), '-i', join(pick, '%05d.jpg'), '-vf', `scale=${W}:${Hh},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS), '-an', '-movflags', '+faststart', file]);
      // a sheet: three frames of each cut
      const sheet = cuts.flatMap((c) => [0.15, 0.5, 0.9].map((t) => Math.min(n, c.from + Math.round((c.to - c.from) * t))));
      ffmpeg([...sheet.flatMap((p) => ['-i', name(p)]), '-filter_complex', sheet.map((_, i) => `[${i}:v]`).join('') + 'hstack=inputs=' + sheet.length, '-q:v', '3', join(out, 'drive.jpg')]);
      writeFileSync(join(out, 'drive.json'), JSON.stringify({
        made: 'node tools/job/job.mjs --clip', build: rev, approach, seed, fps: FPS, size: [W, Hh], cam, secs: +(list.length / FPS).toFixed(2),
        cuts: cuts.map((c) => ({ label: c.label, fromS: +(c.from / FPS).toFixed(2), toS: +(c.to / FPS).toFixed(2) })), result: { ...r, path: undefined }, track: track.filter((_, i) => i % 15 === 0), pageErrors: page.errors.slice(0, 3),
      }, null, 1) + '\n');
      rmSync(pick, { recursive: true, force: true });
      if (!flag('keep')) rmSync(frames, { recursive: true, force: true });
      say(`${res.ok ? 'PASS' : 'FAIL'} ${relative(ROOT, file)}: ${(list.length / FPS).toFixed(1)} s in ${cuts.length} cuts (${cuts.map((c) => c.label).join('; ')}) from a ride of ${r.secs.toFixed(0)} s, build ${rev}`);
      code = res.ok ? 0 : 1;
    } finally {
      await page.close();
    }
  }
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  for (const s of sessions) await closeSession(s).catch(() => {});
  server.stop();
}
process.exit(code);
