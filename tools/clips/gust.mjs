#!/usr/bin/env node
// One gust (V2-BUILD 7.3, order 2.1f): a ten-second portrait clip of one gust
// front of the one wind crossing grass, then a horse's mane, then a yurt's
// smoke, in that order, shot under the media kit's ?media mode (seeded random,
// fixed 60 Hz clock) at the phone's 402 by 874, 30 fps, two clock frames a
// video frame.
//
//   node tools/clips/gust.mjs [--dist <dir>] [--url <address>] [--session <name>] [--out <dir>] [--still]
//
// Defaults: dist/, session nalati-media-33, out docs/look/wind. --still writes
// only the first frame (for framing). Writes <out>/gust.mp4 and
// <out>/gust-contact.jpg: six frames across the ten seconds, then the frames
// on which the front's leading edge (the gust at half its peak) reached the
// grass, the mane and the smoke, each with its time.
//
// The stage, from outside through window.__game and the media adapter: clear
// weather at 13:00, the HUD hidden; the rider on his horse side-on on the
// grass west of the camp; the camera behind and upwind of him, looking
// downwind past him to the westernmost yurt's smoke hole. The wind is pinned:
// blowing from the camera through the horse to the yurt at 3.5 m/s (its
// direction and strength held, nothing else changed), and the weather's clock
// set so that a strong front's leading edge reaches the grass in front of the
// lens about two seconds in. The times the front reaches each are read from
// the game's own wind (weather.field) and printed; they must come in order.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { openPage } from '../fixtures/fixture.mjs';
import { probe } from './clips.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const W = 402, H = 874, FPS = 30, SECS = 10, SIM = 60, PER = SIM / FPS;
const session = opt('session', 'nalati-media-33');
const out = resolve(opt('out', join(ROOT, 'docs/look/wind')));
const say = (s) => console.log('gust: ' + s);
const FONT = '/System/Library/Fonts/Supplemental/Arial.ttf';

// the page side: stage, pin the wind, find the front, and step the clock
const STAGE = `(async () => {
  const G = __game, A = MEDIA_ADAPTER, M = __media;
  A.layout('p');
  A.hour(13);
  A.clear();
  A.trailer.hud(false);
  // the westernmost smoke hole of the camp
  const smokes = G.world.props.smokes.filter((s) => Math.hypot(s.x - 36, s.z - 96) < 40);
  const yurt = smokes.reduce((a, b) => (b.x < a.x ? b : a));
  // the wind blows past the camera, then the horse, then the yurt; the lens looks off the wind by OFF, so a
  // blade's lean, the mane's streaming and the plume's lean all cross the frame
  const ang = Number(window.__GUST_ANG ?? 2.2), OFF = Number(window.__GUST_OFF ?? -0.6), BASE = 4;
  const dx = Math.sin(ang), dz = Math.cos(ang);
  const vx = Math.sin(ang + OFF), vz = Math.cos(ang + OFF);
  const horse = { x: yurt.x - dx * 12, z: yurt.z - dz * 12 };
  const cam = { x: horse.x - vx * 10, z: horse.z - vz * 10 };
  // side-on to the lens (the horse is his from the second chapter on)
  await A.progress('mq_stones');
  A.quiet();
  A.ride(horse.x, horse.z, ang + OFF + Math.PI / 2);
  A.weather('clear');
  const gy = G.world.ground(cam.x, cam.z);
  const mid = { x: horse.x + (yurt.x - horse.x) * 0.42, z: horse.z + (yurt.z - horse.z) * 0.42 };
  A.camera({ pos: [cam.x, gy + Number(window.__GUST_EYE ?? 2.2), cam.z], at: [mid.x, G.world.ground(mid.x, mid.z) + 1.2 - Number(window.__GUST_DROP ?? 0), mid.z], fov: 64 }, true);
  const Wt = G.weather;
  Wt.windAng = Wt.windAngT = ang;
  Wt.windBase = Wt.windBaseT = BASE;
  Wt.windNext = 1e12;
  // the places the front must cross, in order: the grass 5 m in front of the lens, the horse's crest, the smoke hole
  const grass = { x: cam.x + vx * 5, z: cam.z + vz * 5 };
  const marks = [['grass', grass], ['mane', horse], ['smoke', yurt]];
  const F = Wt.field;
  const gustAt = (p, t) => { const t0 = F.t; F.set(ang, BASE, 0.8, t); const g = F.gust(p.x, p.z); F.set(ang, BASE, 0.8, t0); return g; };
  // the first strong front, at least 30 s on: its peak over each place over 0.6
  const lead = 2.2, settle = 7;
  let T = 0;
  for (let t = Wt.time + 30; t < Wt.time + 2000; t += 0.05) {
    if (gustAt(grass, t) < 0.3 || gustAt(grass, t - 0.05) >= 0.3) continue;
    let ok = true;
    for (const [, p] of marks) { let pk = 0; for (let s = 0; s < 10; s += 0.1) pk = Math.max(pk, gustAt(p, t + s)); if (pk < 0.6) ok = false; }
    if (ok) { T = t; break; }
  }
  if (!T) throw new Error('no strong front found');
  Wt.time = T - lead - settle;
  await window.MEDIA.secs(settle);
  M.freeze();
  // the leading edge (half the front's peak) over each place: the clip's second it arrives
  const t0 = Wt.time;
  const hits = marks.map(([name, p]) => {
    let pk = 0; for (let s = 0; s < 10; s += 0.05) pk = Math.max(pk, gustAt(p, t0 + s));
    let s = 0; while (s < 10 && gustAt(p, t0 + s) < pk * 0.5) s += 1 / 60;
    return { name, secs: +s.toFixed(2), peak: +pk.toFixed(2), x: +p.x.toFixed(1), z: +p.z.toFixed(1) };
  });
  // the smoke's puffs alive over the hole (the plume the gust must lay over)
  const P = G.combat.fx.particles, PS = P.aStart.array, PV = P.aVel.array;
  let ut = 0;
  G.engine.scene.traverse((o) => { if (o.material && o.material.uniforms && o.material.uniforms.uTime) ut = o.material.uniforms.uTime.value; });
  let puffs = 0;
  for (let i = 0; i < P.capacity; i++) { const age = ut - PS[i * 4 + 3]; if (age >= 0 && age < PV[i * 4 + 3] && Math.hypot(PS[i * 4] - yurt.x, PS[i * 4 + 2] - yurt.z) < 1) puffs++; }
  return { puffs, hits, wind: { angle: ang, base: BASE }, cam, horse, yurt: { x: yurt.x, y: yurt.y, z: yurt.z }, frame: M.frame };
})()`;

const STEP = `(() => {
  const M = __media;
  if (!window.__gustStep) {
    let stopAt = -1, done = null;
    const old = M.post;
    M.post = (f) => { if (old) old(f); if (stopAt >= 0 && f >= stopAt) { stopAt = -1; M.freeze(); const d = done; done = null; if (d) d(f); } };
    window.__gustStep = (n) => new Promise((ok) => { done = ok; stopAt = M.frame + n; M.thaw(); });
  }
  return 0;
})()`;

async function main() {
  mkdirSync(out, { recursive: true });
  let server = null;
  let base = opt('url');
  let code = 1;
  const frames = join(out, '.gust-frames');
  try {
    if (!base) { server = await serveDist(resolve(opt('dist', join(ROOT, 'dist')))); base = server.url; }
    const page = await openPage(base, session, 'fresh&hour=13');
    let st;
    try {
      await page.P.eval(readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;0');
      // seconds of the fixed clock, run back to back
      await page.P.eval(`window.MEDIA = { secs: (s) => new Promise((ok) => { const M = __media, end = M.frame + Math.round(s * 60), old = M.post; M.post = (f) => { if (old) old(f); if (f >= end) { M.post = old; ok(f); } }; M.thaw(); }) }; 0`);
      await page.P.eval(`window.__GUST_ANG = ${Number(opt('angle', 2.2))}; window.__GUST_EYE = ${Number(opt('eye', 2.2))}; window.__GUST_DROP = ${Number(opt('drop', 0))}; window.__GUST_OFF = ${Number(opt('off', -0.6))}; 0`);
      st = await page.ev(STAGE, 180000);
      say(`stage: ${st.puffs} smoke puffs over the hole at (${st.yurt.x.toFixed(1)}, ${st.yurt.z.toFixed(1)}); wind ${st.wind.base} m/s toward ${(st.wind.angle * 180 / Math.PI).toFixed(0)} deg; front reaches ` + st.hits.map((h) => `${h.name} at ${h.secs.toFixed(2)} s (peak ${h.peak})`).join(', '));
      await page.P.eval(STEP);
      rmSync(frames, { recursive: true, force: true });
      mkdirSync(frames, { recursive: true });
      const shots = flag('still') ? 1 : SECS * FPS;
      for (let i = 0; i < shots; i++) {
        writeFileSync(join(frames, String(i).padStart(4, '0') + '.jpg'), await page.P.shot(W, H, 0.5, 90));
        if (i < shots - 1) await page.ev(`__gustStep(${PER})`, 60000);
      }
      if (page.errors.length) say('page error: ' + page.errors[0]);
    } finally {
      await page.close();
    }
    if (flag('still')) {
      execFileSync('cp', [join(frames, '0000.jpg'), join(out, 'gust-still.jpg')]);
      say('still: ' + relative(ROOT, join(out, 'gust-still.jpg')));
      code = 0;
      return;
    }
    const file = join(out, 'gust.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(frames, '%04d.jpg'),
      '-vf', `scale=${W}:${H},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS),
      '-an', '-movflags', '+faststart', file]);
    const pr = probe(file);
    // the contact sheet: six frames across the clip, then the frame each place is reached
    const pick = [0, 2, 4, 6, 8, 9.9].map((s) => ({ f: Math.min(SECS * FPS - 1, Math.round(s * FPS)), label: `${s.toFixed(1)} s` }));
    for (const h of st.hits) pick.push({ f: Math.min(SECS * FPS - 1, Math.round(h.secs * FPS)), label: `${h.name} ${h.secs.toFixed(2)} s` });
    const tiles = pick.map((p, i) => {
      const t = join(frames, `tile-${i}.png`);
      execFileSync('magick', [join(frames, String(p.f).padStart(4, '0') + '.jpg'), '-resize', '201x437', '-gravity', 'south', '-background', '#18181a', '-splice', '0x22',
        '-font', FONT, '-fill', '#e8e8e8', '-pointsize', '15', '-annotate', '+0+3', p.label, t]);
      return t;
    });
    const sheet = join(out, 'gust-contact.jpg');
    execFileSync('magick', ['(', ...tiles.slice(0, 6), '+append', ')', '(', ...tiles.slice(6), '+append', ')', '-background', '#18181a', '-gravity', 'west', '-append', '+repage',
      '-gravity', 'north', '-splice', '0x30', '-gravity', 'northwest', '-font', FONT, '-fill', '#e8e8e8', '-pointsize', '16', '-annotate', '+10+6',
      `One gust: grass, mane, smoke. ${pr.duration.toFixed(2)} s, ${pr.width}x${pr.height}, ${Math.round(pr.fps)} fps. Row 2: the front reaching each.`, '-quality', '88', sheet]);
    const ordered = st.hits.every((h, i) => i === 0 || h.secs > st.hits[i - 1].secs);
    const inside = st.hits.every((h) => h.secs > 0 && h.secs < SECS);
    const tenSecs = Math.abs(pr.duration - SECS) <= 0.5 / FPS && pr.width === W && pr.height === H;
    code = ordered && inside && tenSecs ? 0 : 1;
    say(`${code ? 'FAIL' : 'pass'} ${relative(ROOT, file)}: ffprobe ${pr.duration.toFixed(3)} s, ${pr.frames} frames at ${pr.fps} fps, ${pr.width}x${pr.height}; `
      + `the front reaches ${st.hits.map((h) => `${h.name} ${h.secs.toFixed(2)} s`).join(', then ')}${ordered ? '' : ' -- NOT in order'}; contact sheet ${relative(ROOT, sheet)}`);
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    rmSync(frames, { recursive: true, force: true });
    await closeSession(session);
    server?.stop();
  }
  process.exit(code);
}

main();
