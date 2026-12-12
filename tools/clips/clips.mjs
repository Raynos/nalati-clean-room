#!/usr/bin/env node
// The clips (order 1.9): a ten-second portrait clip of each set piece, shot
// from its door fixture while listening for the event that proves it.
//
//   node tools/clips/clips.mjs [--control] [--only <id>[,<id>...]]
//
// Options: --dist <dir> (the built game; default dist/, or the main
// checkout's .control/dist with --control), --url <address> (a served build
// instead), --port <n>, --session <name> (default nalati-media-61),
// --list <clips.json> (another list; default tools/clips/clips.json),
// --out <dir> (default tools/clips/out, which git ignores).
//
// For each clip of the list: the page is opened under the media kit's ?media
// mode (seeded Math.random, fixed 60 Hz clock) and its door fixture is set
// from outside by tools/fixtures (fixture.mjs setDoor, page.js FIX.apply), at
// the phone's 402 by 874. The fixture's first frame is the clip's first
// frame. Then tools/clips/page.js runs the clip's drive by the game's own
// input, and the clock is stepped two frames a video frame, 600 frames of
// 60 Hz to 300 video frames at 30 fps, each one a screenshot of the frozen
// page. The game's events are logged with their frame all along (FIX.log).
//
// Writes <out>/<id>.mp4 (H.264, 402x874, 30 fps, muted), <out>/report.json and
// <out>/contact.jpg (a row a clip: five frames across the ten seconds and the
// frame its event fired). Prints a line a clip: the frame the event fired
// (60 Hz frames from the clip's first frame, and seconds) and the clip's
// length by ffprobe. Exits 0 when every clip is ten seconds long and its
// event fired while it was shot; an event that fired before the first frame
// (during the fixture's set-up) does not count. Every browser session and
// server is closed.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { doorQuery, fixtures, openPage, setDoor } from '../fixtures/fixture.mjs';
import { contactSheet } from './sheet.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const SIM = 60;

/** does a logged event ({ f, e, d }) match the clip's event ({ event, match }) */
export const matches = (ev, want) => ev.e === want.event && Object.entries(want.match || {}).every(([k, v]) => ev.d?.[k] === v);

/** the clip's length and frame count by ffprobe */
export function probe(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,nb_read_frames,r_frame_rate:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(out);
  const s = j.streams[0];
  const [a, b] = s.r_frame_rate.split('/').map(Number);
  return { duration: Number(j.format.duration), frames: Number(s.nb_read_frames), fps: a / b, width: s.width, height: s.height };
}

/** shoot one clip in its own page; the result line's facts */
async function shootOne(base, list, clip, session, out, say) {
  const fx = fixtures().doors.find((f) => f.id === clip.fixture);
  if (!fx) throw new Error('no door fixture ' + clip.fixture);
  const [w, h] = list.size;
  const fps = list.fps;
  const per = SIM / fps;
  const shots = Math.round(list.secs * fps);
  // the fixture as the clip sets it: the clip's own hour and set-up, where it names them, in place of the fixture's
  const set = { ...fx, hour: clip.hour ?? fx.hour, setup: clip.setup ?? fx.setup ?? [] };
  const frames = join(out, clip.id + '-frames');
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const t0 = Date.now();
  const page = await openPage(base, session, doorQuery(set));
  let first, last, f0, log, done;
  const track = [];
  try {
    first = await setDoor(page, set);
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    f0 = await page.P.eval(`CLIP.begin(${JSON.stringify(clip.drive || [])})`);
    for (let i = 0; i < shots; i++) {
      if (i % fps === 0) track.push(await page.P.eval(`CLIP.track(${JSON.stringify(clip.track || null)})`));
      writeFileSync(join(frames, String(i).padStart(4, '0') + '.jpg'), await page.P.shot(w, h, 0.5, 90));
      await page.P.eval(`CLIP.step(${per})`, 60000);
    }
    last = await page.P.eval('CLIP.where()');
    log = await page.P.eval('CLIP.log()');
    done = await page.P.eval('CLIP.done');
  } finally {
    await page.close();
  }
  const file = join(out, clip.id + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(frames, '%04d.jpg'),
    '-vf', `scale=${w}:${h},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(fps),
    '-an', '-movflags', '+faststart', file]);
  const pr = probe(file);
  // the clip covers frames f0 .. f0 + secs * 60: the first frame and the 600 stepped after it
  const end = f0 + shots * per;
  const hits = log.filter((ev) => matches(ev, clip.event));
  const inside = hits.filter((ev) => ev.f > f0 && ev.f <= end);
  const before = hits.filter((ev) => ev.f <= f0);
  const fired = inside[0] ? { frame: inside[0].f - f0, secs: +((inside[0].f - f0) / SIM).toFixed(3), video: Math.ceil((inside[0].f - f0) / per), gameFrame: inside[0].f, d: inside[0].d, count: inside.length } : null;
  const faults = [];
  if (!fired) faults.push(`its event (${clip.event.event} ${JSON.stringify(clip.event.match)}) did not fire in the clip's ${list.secs} s` + (before.length ? `; it fired before the first frame, at game frame ${before[0].f} (the clip began at ${f0})` : ''));
  if (Math.abs(pr.duration - list.secs) > 0.5 / fps) faults.push(`${pr.duration.toFixed(3)} s long, not ${list.secs} s`);
  if (pr.width !== w || pr.height !== h) faults.push(`${pr.width}x${pr.height}, not ${w}x${h}`);
  const r = {
    id: clip.id, fixture: clip.fixture, title: clip.title, event: clip.event, ok: faults.length === 0, faults, fired,
    beforeClip: before.map((ev) => ev.f - f0), probe: pr, file: relative(ROOT, file), frames,
    start: { frame: f0, step: first.step, hour: +first.hour.toFixed(2), player: first.player, actors: first.actors.map((a) => a.got) },
    end: last, track, drive: done, pageErrors: page.errors.slice(0, 3), secs: Math.round((Date.now() - t0) / 1000),
    events: log.filter((ev) => ev.f > f0 && ev.f <= end).map((ev) => ({ k: ev.f - f0, e: ev.e, d: ev.d })).slice(0, 60),
  };
  say(`${r.ok ? 'pass' : 'FAIL'} ${clip.id}: ${fired ? `${clip.event.event} ${Object.values(clip.event.match || {}).join(" ")} fired at frame ${fired.frame} of 600 (${fired.secs.toFixed(2)} s, video frame ${fired.video})${fired.count > 1 ? `, ${fired.count} times` : ''}` : 'event not fired'}; `
    + `ffprobe ${pr.duration.toFixed(3)} s, ${pr.frames} frames at ${pr.fps} fps, ${pr.width}x${pr.height}; from ${fx.id} at ${first.step}, ${first.hour.toFixed(2)} h; ${r.secs} s`
    + (r.ok ? '' : ' -- ' + faults.join('; ')));
  if (page.errors.length) say(`  page error in ${clip.id}: ${page.errors[0]}`);
  return r;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const flag = (n) => args.includes('--' + n);
  const control = flag('control');
  const mainRoot = resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim(), '..');
  const dist = resolve(opt('dist', control ? join(mainRoot, '.control/dist') : join(ROOT, 'dist')));
  const listFile = resolve(opt('list', join(HERE, 'clips.json')));
  const list = JSON.parse(readFileSync(listFile, 'utf8'));
  const out = resolve(opt('out', join(HERE, 'out')));
  const session = opt('session', 'nalati-media-61');
  const where = control ? 'the control' : opt('url') ? 'the build at ' + opt('url') : relative(ROOT, dist) || dist;
  const say = (s) => console.log('clips: ' + s);
  let clips = list.clips;
  if (opt('only')) {
    const want = opt('only').split(',');
    clips = clips.filter((c) => want.includes(c.id));
    if (clips.length !== want.length) { say('FAIL no clip ' + want.filter((id) => !clips.some((c) => c.id === id)).join(', ') + ' in ' + relative(ROOT, listFile)); process.exit(2); }
  }
  if (!opt('url') && !existsSync(join(dist, 'index.html'))) { say('FAIL no built game at ' + dist); process.exit(2); }
  mkdirSync(out, { recursive: true });
  let server = null;
  let code = 1;
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server?.stop(); process.exit(130); });
  const results = [];
  try {
    let base = opt('url');
    if (!base) { server = await serveDist(dist, Number(opt('port', 0))); base = server.url; }
    for (const clip of clips) {
      let r;
      try { r = await shootOne(base, list, clip, session, out, say); } catch (e) {
        r = { id: clip.id, fixture: clip.fixture, title: clip.title, event: clip.event, ok: false, faults: [String(e?.message || e).split('\n')[0]] };
        say(`FAIL ${clip.id}: ${r.faults[0]}`);
      }
      results.push(r);
    }
    const sheet = join(out, 'contact.jpg');
    await contactSheet(sheet, `Nalati set pieces, ${where}, ${new Date().toISOString().slice(0, 10)}: ${list.secs} s at ${list.fps} fps, ${list.size.join('x')}`, results, list);
    for (const r of results) if (r.frames) rmSync(r.frames, { recursive: true, force: true });
    writeFileSync(join(out, 'report.json'), JSON.stringify({ where, list: relative(ROOT, listFile), at: new Date().toISOString(), clips: results.map(({ frames, ...r }) => r) }, null, 1) + '\n');
    const passed = results.filter((r) => r.ok).length;
    say(`${passed === results.length ? 'PASS' : 'FAIL'} ${passed} of ${results.length} clip${results.length === 1 ? '' : 's'} on ${where}: each ${list.secs} s long and its event fired while it was shot; `
      + `clips, report.json and contact.jpg in ${relative(ROOT, out).startsWith("..") ? out : relative(ROOT, out)}`);
    code = passed === results.length ? 0 : 1;
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    await closeSession(session);
    server?.stop();
  }
  process.exit(code);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
