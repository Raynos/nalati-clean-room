#!/usr/bin/env node
// The face boards: each person of the cast judged as a face, in the game's
// own light and through the talk camera's own lens (30 degrees), on the
// turntable's stage (tools/turntable/stage.js; 10:30, clear sky).
//
//   node tools/bodies/faces.mjs --build <folder of a built game> --who rider,marat,far-rider
//   --url <url>       a built game already served (in place of --build)
//   --session <name>  the browser session to use
//   --out <dir>       default docs/look/faces
//   --only head,half,moods,talk,speak   some of a person's shots
//   --board           only lay the board of them all out again from what is there
//
// For each person, into <out>/<name>/:
//   head-0.8m.jpg  his head from 0.8 m, turned: both profiles, both three-quarters, the front
//   half-2m.jpg    half of him from 2 m: the front, a three-quarter, a side
//   moods.jpg      at 0.8 m: calm, warm, stern, worried, his lids shut, speaking
//   talk.jpg       the talk camera's shot of him (its place, height, aim and lens), on the phone's wide view
//   talk.mp4       six seconds of him speaking at 0.8 m: the jaw, the blink, a look aside and back
// and <out>/all.jpg, everyone side by side: the front, the three-quarter, the profile, half of him, the talk shot.
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ROOT, openGame } from '../feel/lib.mjs';
import { ensureDir, ffmpeg, parseArgs, serveBuild } from '../turntable/lib.mjs';

const say = (s) => process.stdout.write(s + '\n');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const a = parseArgs(process.argv.slice(2));
const who = String(a.who || 'rider,marat,far-rider').split(',');
const out = ensureDir(a.out || join(ROOT, 'docs/look/faces'));
const only = a.only ? new Set(String(a.only).split(',')) : null;
const want = (k) => !only || only.has(k);
const SQ = [560, 560, 1.5];
const WIDE = [874, 402, 2];

const HEAD = [
  { yaw: -90, label: 'right side' }, { yaw: -45, label: 'right three-quarter' }, { yaw: 0, label: 'front' },
  { yaw: 45, label: 'left three-quarter' }, { yaw: 90, label: 'left side' },
];
const HALF = [{ yaw: 0, label: 'front' }, { yaw: 40, label: 'three-quarter' }, { yaw: 90, label: 'side' }];
const MOODS = [
  { yaw: 12, look: 'lens', mood: 'calm', label: 'calm' }, { yaw: 12, look: 'lens', mood: 'warm', label: 'warm', wait: 90 },
  { yaw: 12, look: 'lens', mood: 'stern', label: 'stern', wait: 90 }, { yaw: 12, look: 'lens', mood: 'worry', label: 'worried', wait: 90 },
  { yaw: 12, shut: 1, label: 'lids shut', wait: 60 }, { yaw: 12, look: 'lens', talk: 1, label: 'speaking', wait: 47 },
];

async function shoot(G, kind, opts, onCap, ms = 900000) {
  await G.P.eval(`FACES.start(${JSON.stringify(kind)}, ${JSON.stringify(opts)})`);
  const t0 = Date.now();
  let n = 0;
  for (;;) {
    const s = await G.P.eval('STAGE.poll()', 20000);
    if (s.cap) {
      if (!s.frozen) throw new Error('a capture came without the clock frozen');
      await onCap(s.cap, n++);
      await G.P.eval('STAGE.ack()', 20000);
      continue;
    }
    if (s.done) {
      if (s.err) throw new Error('page: ' + s.err.split('\n').slice(0, 3).join(' | '));
      return G.P.eval('STAGE.take()', 60000);
    }
    if (Date.now() - t0 > ms) throw new Error(`${kind} timed out`);
    await sleep(5);
  }
}
const grab = async (G, [w, h], quality = 93) => {
  const r = await G.P.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: false });
  return Buffer.from(r.data, 'base64');
};
const view = async (G, size) => { await G.P.viewport(size[0], size[1], size[2]); await G.P.eval(`MEDIA_ADAPTER.layout('d'); 0`); };
/** frames 00.jpg.. in dir, side by side, each `w` wide */
const strip = (dir, n, w, file, cols = n) => ffmpeg(['-i', join(dir, '%02d.jpg'), '-vf', `scale=${w}:-2,tile=${cols}x${Math.ceil(n / cols)}:padding=4:margin=4:color=white`, '-frames:v', '1', '-q:v', '3', file]);

function board() {
  // everyone side by side: a row a person, cut from his own boards
  const rows = [];
  const tmp = mkdtempSync(join(tmpdir(), 'nalati-faces-board-'));
  who.forEach((name, k) => {
    const d = join(out, name);
    if (!['head-0.8m.jpg', 'half-2m.jpg', 'talk.jpg'].every((f) => existsSync(join(d, f)))) return;
    const row = join(tmp, `row-${k}.jpg`);
    // of the head's five: the front, the left three-quarter, the left side; of the half's three: the front; the talk shot cut to its middle
    ffmpeg(['-i', join(d, 'head-0.8m.jpg'), '-i', join(d, 'half-2m.jpg'), '-i', join(d, 'talk.jpg'), '-filter_complex',
      '[0:v]crop=iw*3/5:ih:iw*2/5:0,scale=-2:420[a];[1:v]crop=iw/3:ih:0:0,scale=-2:420[b];[2:v]crop=ih*1.25:ih:(iw-ih*1.25)/2:0,scale=-2:420[c];[a][b][c]hstack=inputs=3', '-frames:v', '1', '-q:v', '3', row]);
    rows.push(row);
  });
  if (!rows.length) return null;
  const file = join(out, 'all.jpg');
  if (rows.length === 1) ffmpeg(['-i', rows[0], '-q:v', '3', file]);
  else ffmpeg([...rows.flatMap((r) => ['-i', r]), '-filter_complex', `vstack=inputs=${rows.length}`, '-frames:v', '1', '-q:v', '3', file]);
  rmSync(tmp, { recursive: true, force: true });
  return file;
}

let srv = null, code = 0;
const facts = existsSync(join(out, 'facts.json')) ? JSON.parse(readFileSync(join(out, 'facts.json'), 'utf8')) : {};
try {
  if (!a.board) {
    if (!a.build && !a.url) throw new Error('name a built game: --build <folder>, or --url <where one is served>');
    srv = a.url ? { url: String(a.url), rev: String(a.rev || 'served'), stop() {} } : await serveBuild(a.build, say);
    for (const name of who) {
      const dir = ensureDir(join(out, name));
      const tmp = mkdtempSync(join(tmpdir(), 'nalati-faces-'));
      const G = await openGame(srv.url, { session: a.session || `nalati-media-${process.pid}`, pages: ['tools/feel/page.js', 'tools/turntable/stage.js', 'tools/bodies/faces-page.js'], noSetup: true });
      try {
        await view(G, SQ);
        const setup = await G.eval(`STAGE.setup('face', null, ${JSON.stringify(name)})`, 180000);
        const spot = await G.eval('FACES.spot()', 120000);
        facts[name] = { ...setup.facts, rev: srv.rev, spot: { bearing: +(spot.bearing * 180 / Math.PI).toFixed(0), sun: spot.sunScore } };
        say(`${name}: ${setup.facts.triangles} triangles, ${setup.facts.bones} bones; lens bearing ${facts[name].spot.bearing} deg (sun score ${spot.sunScore})`);
        const stills = async (key, file, opts, w) => {
          if (!want(key)) return;
          const sub = ensureDir(join(tmp, key));
          const r = await shoot(G, 'views', { ...opts, name }, async (cap, i) => writeFileSync(join(sub, String(i).padStart(2, '0') + '.jpg'), await grab(G, SQ)));
          strip(sub, r.n, w, join(dir, file));
          say(`  ${relative(ROOT, join(dir, file))}`);
        };
        await stills('head', 'head-0.8m.jpg', { dist: 0.8, aim: 'head', views: HEAD }, 560);
        await stills('half', 'half-2m.jpg', { dist: 2, aim: 'half', views: HALF }, 560);
        await stills('moods', 'moods.jpg', { dist: 0.8, aim: 'head', views: MOODS }, 420);
        if (want('speak')) {
          const sub = ensureDir(join(tmp, 'speak'));
          const r = await shoot(G, 'speak', { name }, async (cap, i) => writeFileSync(join(sub, String(i).padStart(4, '0') + '.jpg'), await grab(G, SQ, 92)));
          ffmpeg(['-framerate', String(r.fps), '-i', join(sub, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(dir, 'talk.mp4')]);
          // six moments of it, for a reader without a player
          ffmpeg(['-framerate', String(r.fps), '-i', join(sub, '%04d.jpg'), '-vf', `select='not(mod(n\\,${Math.round(r.n / 6)}))',scale=280:-2,tile=6x1:padding=4:margin=4:color=white`, '-frames:v', '1', '-q:v', '3', join(dir, 'talk-moments.jpg')]);
          say(`  ${relative(ROOT, join(dir, 'talk.mp4'))} (${(statSync(join(dir, 'talk.mp4')).size / 1048576).toFixed(2)} MB)`);
        }
        if (want('talk')) {
          await view(G, WIDE);
          await shoot(G, 'talk', { name }, async () => writeFileSync(join(dir, 'talk.jpg'), await grab(G, WIDE)));
          say(`  ${relative(ROOT, join(dir, 'talk.jpg'))}`);
        }
        if (G.errors.length) say('  page errors: ' + G.errors.slice(0, 3).join(' | '));
      } finally {
        await G.close();
        rmSync(tmp, { recursive: true, force: true });
      }
    }
    writeFileSync(join(out, 'facts.json'), JSON.stringify(facts, null, 1) + '\n');
  }
  const b = board();
  if (b) say(`board: ${relative(ROOT, b)}`);
} catch (e) {
  say('faces: ' + ((e && e.stack) || e));
  code = 1;
} finally {
  if (srv) srv.stop();
}
process.exit(code);
