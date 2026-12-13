#!/usr/bin/env node
// The sound of the corner, heard in the running game (order 2.11).
//
//   node tools/sound/sound.mjs [--approach fold] [--seed 2] [--dist <dir>] [--no-build]
//       [--port 26451] [--session nalati-sound-2] [--secs 480]
//   node tools/sound/sound.mjs --clip [--out docs/look/sound] [--keep]
//   node tools/sound/sound.mjs --clip --reuse   (cut and hear again the last --keep run's ride)
//
// The game is built from this checkout into its own folder (never dist/) and
// served. The seeded bot of tools/job (its herder and page.js) does the
// corner's job on the lent mare, by default by the fold approach: over the
// bridge to the fold's gate and back over the ford behind the flock. A
// recorder outside the game (tools/sound/page.js) logs every call the game
// makes on its audio engine, every footfall of the gait model, every warning
// sounded and whether its mark is on screen in that frame. Then it checks:
//
//  - each hoof is heard within one frame of its footfall, where that foot
//    came down, and the grounds and gaits it was heard on;
//  - the score took a beat from his feet (the dombra played by riding);
//  - each of the job's three warnings (the mare's snort, the wolf's growl,
//    the ewe's cry) was sounded, and its mark was on screen in the frame it
//    sounded; the mare's ears went to the wolf before her mark;
//  - no page error.
//
// Prints one line a check and a last line; exits 0 when all pass.
//
// --clip also takes a picture every two frames of the clock (the frozen page,
// 402 by 874), cuts about fifteen seconds from the ride (the bridge's boards,
// the flock in the ford, the warnings, the gate), renders each cut's logged calls offline
// by the game's own engine on the listening page (src/audio/ride.ts, with a
// run-in of four seconds so the loops and the score are going), and joins
// sound to pictures, brought up as one to a peak of -3 dBFS: <out>/corner.mp4 (H.264 and AAC, 30 fps), corner.jpg (a
// sheet), corner.json (what is heard when). It also measures the page memory
// the corner's sounds take on a phone (every variant of each, at 48 kHz).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { doorQuery, fixtures, openPage, setDoor } from '../fixtures/fixture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('sound: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 402, Hh = 874, FPS = 30, RUNIN = 4;

const approach = opt('approach', 'fold');
const seed = Number(opt('seed', 2));
const session = opt('session', 'nalati-sound-2');
const secs = Number(opt('secs', 480));
const clip = flag('clip');
/** the corner's own sound effects: the hooves on its five grounds, the three warnings, the flock wading */
const CORNER_IDS = ['hoof_grass', 'hoof_gravel', 'hoof_dirt', 'hoof_water', 'hoof_wood', 'snort', 'wolf_growl', 'sheep_bleat', 'step_water'];
const GROUND = { hoof_grass: 'grass', hoof_gravel: 'gravel', hoof_dirt: 'road', hoof_water: 'water', hoof_wood: 'wood', hoof_stone: 'stone' };
const GAIT = ['stand', 'walk', 'trot', 'canter', 'gallop'];
const WARN = { mare: 'snort', wolf: 'wolf_growl', ewe: 'sheep_bleat' };

const herderSrc = readFileSync(join(ROOT, 'tools/job/herder.js'), 'utf8').replace('export function createHerder', 'window.createHerder = function createHerder');

async function openJob(base, sess) {
  const fx = structuredClone(fixtures().doors.find((f) => f.id === 'corner-job'));
  fx.before[0].seed = seed;
  const page = await openPage(base, sess, doorQuery(fx));
  try {
    await setDoor(page, fx);
    await page.P.eval(herderSrc + '\n;0');
    await page.P.eval(readFileSync(join(ROOT, 'tools/job/page.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    return page;
  } catch (e) {
    await page.close();
    throw e;
  }
}

/** the checks over the recorder's summary: [ok, line] each */
function checks(s, r, errors) {
  const out = [];
  // ---- each hoof within one frame of its footfall, at that foot
  const left = s.hooves.map((h) => ({ ...h, used: false }));
  let worst = 0, missed = 0;
  const pairs = {};
  for (const f of s.feet) {
    const h = left.find((q) => !q.used && Math.abs(q.k - f.k) <= 1 && Math.hypot(q.x - f.x, q.z - f.z) < 0.01);
    if (!h) { missed++; continue; }
    h.used = true;
    worst = Math.max(worst, Math.abs(h.k - f.k));
    const key = GAIT[f.gait] + ' on ' + (GROUND[h.id] ?? h.id);
    pairs[key] = (pairs[key] ?? 0) + 1;
  }
  const others = left.filter((q) => !q.used).length;
  const heardOn = [...new Set(Object.keys(pairs).map((p) => p.split(' on ')[1]))];
  out.push([s.feet.length > 0 && missed === 0, `each hoof heard within one frame of its footfall, at that foot: ${s.feet.length} footfalls, ${s.feet.length - missed} heard (${missed} unheard), ${worst} frame${worst === 1 ? '' : 's'} apart at worst; ${others} hoof sounds of other horses`]);
  out.push([heardOn.includes('wood') && heardOn.includes('water') && heardOn.includes('grass'), `the grounds under his feet on this ride: ${heardOn.join(', ')} (${Object.entries(pairs).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')})`]);
  // ---- the score's beat from his feet
  const beats = s.beats.reduce((a, b) => a + b, 0);
  out.push([beats > 0, `the score took ${beats} beats from his footfalls over ${(s.frames / 60).toFixed(0)} s (the dombra played by riding, the gallop's tune held to his first foot)`]);
  // ---- the warnings and their marks
  const firsts = {};
  for (const kind of Object.keys(WARN)) {
    const w = s.warns.find((q) => q.kind === kind);
    const m = w && s.shown.find((q) => q.kind === kind && q.k === w.k);
    firsts[kind] = w ? w.k : -1;
    const ok = !!(w && w.id === WARN[kind] && m && m.on);
    out.push([ok, w ? `${kind}'s warning (${w.id}) sounded at ${(w.k / 60).toFixed(2)} s, frame ${w.k}; its mark ${m ? (m.on ? `on screen in that frame at (${m.x}, ${m.y})` : `not seen in that frame (${m.why || 'opacity ' + m.opacity})`) : 'never put up in that frame'}` : `${kind}'s warning never sounded`]);
  }
  const allSeen = s.warns.every((w) => s.shown.some((q) => q.kind === w.kind && q.k === w.k && q.on));
  out.push([allSeen, `every warning sounded had its mark on screen in the same frame: ${s.warns.length} sounded, ${s.warns.filter((w) => s.shown.some((q) => q.kind === w.kind && q.k === w.k && q.on)).length} seen`]);
  out.push([s.heed >= 0 && firsts.mare > s.heed, `the mare's ears went to the wolf at frame ${s.heed}, her mark came at frame ${firsts.mare} (${firsts.mare >= 0 && s.heed >= 0 ? ((firsts.mare - s.heed) / 60).toFixed(2) + ' s after' : 'not both seen'})`]);
  out.push([r.state === 'passed' && !errors.length, `the job: ${r.state}, ${r.through} of 12 through the gate, ${r.breaks.length} broke away; ${errors.length ? 'page error: ' + errors[0] : 'no page error'}`]);
  return { out, firsts };
}

function wav(file, chans, sr) {
  const n = chans[0].length, ch = chans.length;
  const b = Buffer.alloc(44 + n * ch * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * ch * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * ch * 2, 28); b.writeUInt16LE(ch * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * ch * 2, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) b.writeInt16LE(chans[c][i], 44 + (i * ch + c) * 2);
  writeFileSync(file, b);
}
const pcm = (s) => { const u = Buffer.from(s, 'base64'); return new Int16Array(u.buffer, u.byteOffset, u.length / 2); };

let dist = opt('dist');
if (!flag('no-build') || !dist) {
  dist = dist ? resolve(dist) : mkdtempSync(join(tmpdir(), 'sound-dist-'));
  say(`building this checkout into ${dist} ...`);
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn', '--outDir', dist, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(dist, Number(opt('port', 26451)));
const sessions = new Set([session]);
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { for (const s of sessions) await closeSession(s); server.stop(); process.exit(130); });
let code = 1;
let page = null;
try {
  const out = resolve(opt('out', join(ROOT, 'docs/look/sound')));
  const frames = join(out, '.corner-frames');
  const name = (i) => join(frames, String(i).padStart(5, '0') + '.jpg');
  let summary, r, n = 0, errors, ride;
  if (flag('reuse')) {
    // the last --clip --keep run's ride, its pictures and its log, cut and heard again
    ({ summary, r, n, errors, ride } = JSON.parse(readFileSync(join(frames, 'ride.json'), 'utf8')));
  } else {
    page = await openJob(server.url, session);
    const cam = { turn: 0, pitch: -0.3, zoom: 1.5 };
    await page.P.eval(`JOBBOT.begin(${JSON.stringify({ approach, seed, secs, cam })})`);
    await page.P.eval('SOUNDREC.start()');
    if (!clip) {
      r = await page.ev('JOBBOT.run()', 1500000);
    } else {
      mkdirSync(out, { recursive: true });
      rmSync(frames, { recursive: true, force: true });
      mkdirSync(frames, { recursive: true });
      for (;; n++) {
        writeFileSync(name(n), await page.P.shot(W, Hh, 1, 90));
        const w = await page.P.eval('JOBBOT.where()');
        if (w.finished || n > secs * FPS) break;
        await page.ev('JOBBOT.step(2)', 60000);
        if (n % 600 === 0) say(`${(w.k / 60).toFixed(0)} s: ${w.mode}, flock ${w.flock}, through ${w.through}, wolf ${w.wolf}`);
      }
      r = await page.P.eval('JOBBOT.report()');
    }
    await page.P.eval('SOUNDREC.stop()');
    summary = await page.P.eval('SOUNDREC.summary()');
    errors = page.errors.slice();
    if (clip) {
      ride = await page.P.eval('SOUNDREC.log()', 120000);
      writeFileSync(join(frames, 'ride.json'), JSON.stringify({ summary, r, n, errors, ride }));
    }
    await page.close();
    page = null;
  }
  {
    const { out: lines, firsts } = checks(summary, r, errors);
    for (const [ok, t] of lines) say(`${ok ? 'pass' : 'FAIL'} ${t}`);
    const passed = lines.every(([ok]) => ok);

    if (!clip) {
      say(`${passed ? 'PASS' : 'FAIL'} ${lines.filter(([ok]) => ok).length} of ${lines.length} checks, ${approach} approach, seed ${seed}, build ${rev}`);
      code = passed ? 0 : 1;
    } else {
      // ---- the cuts, in seconds of the ride: the bridge, the ford, the warnings, the gate
      const s = summary;
      const firstHoof = (id, after = 0) => { const h = s.hooves.find((q) => q.id === id && q.k >= after); return h ? h.k / 60 : -1; };
      const want = [];
      const wood = firstHoof('hoof_wood');
      if (wood >= 0) want.push({ label: 'over the bridge\'s boards', at: wood, before: 0.5, after: 2.6 });
      // the flock wading the ford with him behind it: their splashes and his hooves in the water
      if (r.marks.ford >= 0) want.push({ label: 'the flock wades the ford', at: r.marks.ford / 60, before: 1.6, after: 1.6 });
      for (const kind of ['mare', 'wolf', 'ewe']) if (firsts[kind] >= 0) want.push({ label: { mare: 'the mare blows at the wolf', wolf: 'the wolf growls as he stands', ewe: 'a ewe cries as she breaks away' }[kind], at: firsts[kind] / 60, before: 1.0, after: 2.0 });
      want.sort((a, b) => a.at - b.at);
      // overlapping cuts are one
      const cuts = [];
      for (const c of want) {
        const from = c.at - c.before, to = c.at + c.after;
        const last = cuts[cuts.length - 1];
        if (last && from <= last.to + 0.3) { last.to = Math.max(last.to, to); last.label += '; ' + c.label; } else cuts.push({ label: c.label, from, to });
      }
      const used = cuts.reduce((a, c) => a + c.to - c.from, 0);
      if (r.marks.firstThrough >= 0) { const t = r.marks.firstThrough / 60; cuts.push({ label: 'through the gate', from: t - 0.5, to: t - 0.5 + Math.max(1.5, 15 - used) }); }
      // in pictures: picture p shows the ride after 2p frames, and its sound is the ride's at 2p/60 s
      const pic = (t) => Math.max(0, Math.min(n, Math.round(t * FPS)));
      for (const c of cuts) { c.p0 = pic(c.from); c.p1 = pic(c.to); }

      // ---- each cut's sound, rendered offline by the game's engine on the listening page
      const lsess = session + '-listen';
      sessions.add(lsess);
      const L = await connect(await browserUrlAsync(lsess));
      const sr = 48000;
      const chans = [[], []]; // Int16Array parts, joined at the end
      const sizes = new Map();
      let peakDb = -120;
      let cost = [];
      try {
        await L.viewport(800, 600, 1);
        await L.open(server.url + 'listen.html');
        for (let i = 0; i < 100 && !(await L.eval('!!window.__renderRide', 5000)); i++) await sleep(100);
        for (const c of cuts) {
          const f1 = c.p1 * 2, f0 = Math.max(0, c.p0 * 2 - RUNIN * 60);
          const log = { fps: ride.fps, frames: ride.frames.slice(f0, f1) };
          const res = await L.eval(`window.__renderRide(${JSON.stringify(log)}, 0, ${log.frames.length}, ${sr})`, 600000);
          peakDb = Math.max(peakDb, res.peakDb);
          for (const [k, b] of res.sizes) sizes.set(k, b);
          const keep = Math.round(((c.p1 - c.p0) / FPS) * sr);
          const fade = Math.round(0.012 * sr);
          for (const [ci, side] of [[0, 'left'], [1, 'right']]) {
            const a = pcm(res[side]);
            const part = new Int16Array(keep);
            part.set(a.subarray(Math.max(0, a.length - keep)), Math.max(0, keep - a.length));
            for (let i = 0; i < fade; i++) { part[i] = Math.round(part[i] * (i / fade)); part[keep - 1 - i] = Math.round(part[keep - 1 - i] * (i / fade)); }
            chans[ci].push(part);
          }
          c.peakDb = +res.peakDb.toFixed(1);
        }
        // ---- what the corner's sounds cost on a phone
        cost = await L.eval(`window.__soundCost(${JSON.stringify(CORNER_IDS)})`, 120000);
      } finally {
        try { L.close(); } catch { /* gone */ }
        await closeSession(lsess);
        sessions.delete(lsess);
      }

      const list = cuts.flatMap((c) => Array.from({ length: c.p1 - c.p0 }, (_, i) => c.p0 + i));
      const pick = join(out, '.corner-pick');
      rmSync(pick, { recursive: true, force: true });
      mkdirSync(pick, { recursive: true });
      list.forEach((p, i) => writeFileSync(join(pick, String(i).padStart(5, '0') + '.jpg'), readFileSync(name(p))));
      const audio = join(pick, 'sound.wav');
      const join16 = (parts) => { const o = new Int16Array(parts.reduce((a, q) => a + q.length, 0)); let i = 0; for (const q of parts) { o.set(q, i); i += q.length; } return o; };
      // the clip is brought up to a peak of -3 dBFS, the one gain over all of it: the game's mix within is untouched
      const joined = chans.map(join16);
      let top = 1;
      for (const c of joined) for (let i = 0; i < c.length; i++) top = Math.max(top, Math.abs(c[i]));
      const gain = Math.min(10, (32767 * 10 ** (-3 / 20)) / top);
      for (const c of joined) for (let i = 0; i < c.length; i++) c[i] = Math.round(c[i] * gain);
      wav(audio, joined, sr);
      const file = join(out, 'corner.mp4');
      ffmpeg(['-framerate', String(FPS), '-i', join(pick, '%05d.jpg'), '-i', audio, '-vf', `scale=${W}:${Hh},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS), '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', file]);
      const sheet = cuts.flatMap((c) => [0.2, 0.7].map((t) => Math.min(n, c.p0 + Math.round((c.p1 - c.p0) * t))));
      ffmpeg([...sheet.flatMap((p) => ['-i', name(p)]), '-filter_complex', sheet.map((_, i) => `[${i}:v]`).join('') + 'hstack=inputs=' + sheet.length, '-q:v', '3', join(out, 'corner.jpg')]);

      const mine = cost.reduce((a, [, b]) => a + b, 0);
      const byId = {};
      for (const [k, b] of cost) { const id = k.split(':')[1]; byId[id] = (byId[id] ?? 0) + b; }
      const all = [...sizes.values()].reduce((a, b) => a + b, 0);
      const mb = (b) => (b / 1e6).toFixed(2) + ' MB';
      say(`memory: the corner's own sounds take ${mb(mine)} on a phone (${Object.entries(byId).map(([k, b]) => `${k} ${mb(b)}`).join(', ')}); the engine held ${mb(all)} in all while rendering the cuts (loops, the score's notes and the reverbs with them)`);
      const t0 = (k) => +(k / 60).toFixed(2);
      let at = 0;
      writeFileSync(join(out, 'corner.json'), JSON.stringify({
        made: 'node tools/sound/sound.mjs --clip', build: rev, approach, seed, fps: FPS, size: [W, Hh], sampleRate: sr, secs: +(list.length / FPS).toFixed(2), peakDb: +peakDb.toFixed(1), gainDb: +(20 * Math.log10(gain)).toFixed(1),
        cuts: cuts.map((c) => { const d = (c.p1 - c.p0) / FPS; const o = { label: c.label, clipFrom: +at.toFixed(2), clipTo: +(at + d).toFixed(2), rideFrom: +(c.p0 / FPS).toFixed(2), rideTo: +(c.p1 / FPS).toFixed(2), peakDb: c.peakDb }; at += d; return o; }),
        warnings: summary.warns.map((w) => ({ kind: w.kind, id: w.id, s: t0(w.k), seen: summary.shown.find((q) => q.kind === w.kind && q.k === w.k) ?? null })),
        maresEars: t0(summary.heed),
        checks: lines.map(([ok, t]) => (ok ? 'pass ' : 'FAIL ') + t),
        memory: { corner: mine, byId, engine: all },
        result: { ...r, path: undefined }, pageErrors: errors.slice(0, 3),
      }, null, 1) + '\n');
      rmSync(pick, { recursive: true, force: true });
      if (!flag('keep')) rmSync(frames, { recursive: true, force: true });
      say(`${passed ? 'PASS' : 'FAIL'} ${relative(ROOT, file)}: ${(list.length / FPS).toFixed(1)} s with sound in ${cuts.length} cuts (${cuts.map((c) => c.label).join(' | ')}) from a ride of ${r.secs.toFixed(0)} s, the game's peak ${peakDb.toFixed(1)} dBFS brought up ${(20 * Math.log10(gain)).toFixed(1)} dB, build ${rev}`);
      code = passed ? 0 : 1;
    }
  }
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  if (page) await page.close().catch(() => {});
  for (const s of sessions) await closeSession(s).catch(() => {});
  server.stop();
}
process.exit(code);
