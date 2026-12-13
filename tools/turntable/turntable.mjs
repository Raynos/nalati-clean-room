#!/usr/bin/env node
// The turntable (order 1.6): any body the game can draw, judged moving at
// 2 m, 20 m and 80 m (V2-BUILD 7.2). At each distance it shoots two clips on
// the game's own flat open ground in the game's own light (10:30, clear sky,
// fog and sun as the game sets them; tools/feel/page.js FEEL.setup):
//   turn-<d>m.mp4         he stands and is turned once on the spot, the lens
//                         still, at a standing person's eye (1.6 m)
//   pass-<gait>-<d>m.mp4  he goes by at a gait on a straight line, the lens
//                         d from the line's middle, turning to keep him centred
// and a contact sheet of each (turn-<d>m.jpg: every 45 degrees from his right
// side; pass-<gait>-<d>m.jpg: six even moments), into
// docs/look/turntable/<body>/, with a README.md that shows them and says how
// they were made.
//
//   node tools/turntable/turntable.mjs                     V1's horse on the control
//   node tools/turntable/turntable.mjs --build head        on our build
//   --body <name>     a body file in tools/turntable/bodies/ (default v1-horse)
//   --variant <x>     which of a body's variants (horse-body: the candidate's letter)
//   --session <name>  the browser session to use (default one of its own)
//   --build <b>       control | head | <folder of a built game> (default: the
//                     body's home: v1-horse on the control, any other on head)
//   --gait <g>        the walk-past's gait: walk trot canter gallop (default walk)
//   --dists 2,20,80   the distances, m
//   --secs 8          each clip's length; --fps 30 its frame rate
//   --out <dir>       default docs/look/turntable/<body>
//
// Each clip is one take on the media kit's fixed 60 Hz clock: the clock is
// frozen on every frame to be kept (every second frame at 30 fps), the frame
// screenshotted, the clock let go. The game's view is the landscape phone
// (874 by 402 at 2x), its HUD hidden, the lens the game's third-person
// landscape field of view, 50 degrees.
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ROOT } from '../feel/lib.mjs';
import { HOME, ensureDir, ffmpeg, openStage, parseArgs, serveBuild } from './lib.mjs';

const say = (s) => process.stdout.write(s + '\n');
const a = parseArgs(process.argv.slice(2));
const body = a.body || 'v1-horse';
const build = a.build || HOME[body] || 'head';
const gait = a.gait || 'walk';
const dists = String(a.dists || '2,20,80').split(',').map(Number);
const secs = Number(a.secs || 8);
const fps = Number(a.fps || 30);
const out = ensureDir(a.out || join(ROOT, 'docs/look/turntable', body));
const SIZE = [874, 402, 2];
const MAX_BYTES = 4 * 1024 * 1024 * 0.95;

/** frames to an mp4 under the size cap: crf up, then a smaller picture */
function encode(dir, file) {
  for (const [crf, scale] of [[22, 0], [25, 0], [28, 0], [28, 1280], [31, 1280], [31, 960]]) {
    ffmpeg(['-framerate', String(fps), '-i', join(dir, '%04d.jpg'), ...(scale ? ['-vf', `scale=${scale}:-2`] : []),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file]);
    const bytes = statSync(file).size;
    if (bytes <= MAX_BYTES) return { crf, scale: scale || SIZE[0] * SIZE[2], bytes };
  }
  throw new Error('could not bring ' + file + ' under 4 MB');
}
/** a contact sheet of the chosen frames, cols across */
function sheet(dir, picks, cols, file) {
  const sub = ensureDir(join(dir, 'sheet'));
  picks.forEach((f, i) => copyFileSync(join(dir, String(f).padStart(4, '0') + '.jpg'), join(sub, String(i).padStart(2, '0') + '.jpg')));
  const rows = Math.ceil(picks.length / cols);
  ffmpeg(['-i', join(sub, '%02d.jpg'), '-vf', `scale=640:-2,tile=${cols}x${rows}:padding=6:margin=6:color=white`, '-frames:v', '1', '-q:v', '4', file]);
  rmSync(sub, { recursive: true, force: true });
}

let srv = null, G = null;
let code = 0;
const tmp = mkdtempSync(join(tmpdir(), 'nalati-turntable-'));
try {
  srv = await serveBuild(build, say);
  say(`turntable: ${body} on ${build} (${srv.rev}) at ${srv.url}; distances ${dists.join(', ')} m; turn and a pass at a ${gait}; ${secs} s at ${fps} fps`);
  G = await openStage(srv.url, { body, size: SIZE, session: a.session, variant: a.variant });
  const spot = await G.eval(`STAGE.spot(${JSON.stringify({ dists, gait, secs })})`, 120000);
  say(`spot: (${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}) y ${spot.y.toFixed(2)}, lens bearing ${(spot.bearing * 180 / Math.PI).toFixed(0)} deg (${spot.clearBearings} clear of 72; sun score ${spot.sunScore}); session ${G.session}`);
  const made = [];
  for (const d of dists) {
    for (const kind of ['turn', 'walk']) {
      const name = kind === 'turn' ? `turn-${d}m` : `pass-${gait}-${d}m`;
      const dir = ensureDir(join(tmp, name));
      const t0 = Date.now();
      const r = await G.shoot(kind, { d, gait, secs, fps }, async (cap, i) => {
        writeFileSync(join(dir, String(i).padStart(4, '0') + '.jpg'), await G.grab('jpeg', 92));
      });
      const enc = encode(dir, join(out, name + '.mp4'));
      const n = r.n;
      const picks = kind === 'turn' ? [0, 1, 2, 3, 4, 5, 6, 7].map((k) => Math.round((k * n) / 8)) : [0, 1, 2, 3, 4, 5].map((k) => Math.round((k * (n - 1)) / 5));
      sheet(dir, picks, 4, join(out, name + '.jpg'));
      made.push({ name, kind, d, gait: kind === 'walk' ? gait : 'stand', frames: n, secs, fps, mp4: name + '.mp4', jpg: name + '.jpg', bytes: enc.bytes, crf: enc.crf, width: enc.scale, lens: r.lens.map((v) => +v.toFixed(2)), path: r.path?.map((p) => p.map((v) => +v.toFixed(2))) });
      say(`${name}: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${relative(ROOT, join(out, name + '.mp4'))} (${(enc.bytes / 1048576).toFixed(2)} MB, crf ${enc.crf}) and ${name}.jpg`);
      rmSync(dir, { recursive: true, force: true });
    }
  }
  if (G.errors.length) say('page errors: ' + G.errors.slice(0, 3).join(' | '));
  const meta = { body, variant: a.variant || null, label: G.setup.body.label, build, rev: srv.rev, gait, dists, secs, fps, view: SIZE, fov: 50, eye: 1.6, hour: 10.5, weather: 'clear', spot, sun: G.setup.sun, made, date: new Date().toISOString().slice(0, 10) };
  writeFileSync(join(out, 'turntable.json'), JSON.stringify(meta, null, 1) + '\n');
  writeFileSync(join(out, 'README.md'), readme(meta));
  say(`turntable: done, ${made.length} clips and ${made.length} sheets in ${relative(ROOT, out)}`);
} catch (e) {
  say('turntable: could not run: ' + String(e?.message || e).split('\n')[0]);
  code = 2;
} finally {
  await G?.close();
  srv?.stop();
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(code);

function readme(m) {
  const deg = (r) => ((r * 180) / Math.PI).toFixed(0);
  const L = [];
  L.push(`# ${m.body}${m.variant ? ' ' + m.variant : ''} on the turntable`, '');
  L.push(`${m.label}, judged moving at ${m.dists.join(' m, ')} m (V2-BUILD 7.2).`);
  L.push(`Shot by \`node tools/turntable/turntable.mjs --body ${m.body}${m.variant ? ' --variant ' + m.variant : ''} --build ${m.build}\` on ${m.date},`);
  L.push(`on ${m.build === 'control' ? 'the control (untouched V1, `.control/dist`)' : m.build === 'head' ? 'our build (this checkout)' : 'the build at ' + m.build}, REV ${m.rev}.`, '');
  L.push('How: the game\'s own ground and light (10:30, clear sky, no enemies),');
  L.push(`flat open ground at (${m.spot.x.toFixed(0)}, ${m.spot.z.toFixed(0)}); the lens on bearing ${deg(m.spot.bearing)} degrees`);
  L.push('from him (chosen of the bearings that see his hooves and back at every');
  L.push('distance, the one most with the sun behind it), at a standing person\'s');
  L.push(`eye, ${m.eye} m, field of view ${m.fov} degrees (the game's landscape lens),`);
  L.push(`the landscape phone view (${m.view[0]} by ${m.view[1]} at ${m.view[2]}x), HUD hidden.`);
  L.push('Each clip is one take on the media kit\'s fixed 60 Hz clock, frozen on');
  L.push(`each kept frame (${m.fps} fps). The turn: he stands and is turned once on`);
  L.push(`the spot in ${m.secs} s, from his right side. The pass: he goes by at a`);
  L.push(`${m.gait} on a line square to the bearing; the lens turns to keep him centred.`, '');
  for (const d of m.dists) {
    L.push(`## ${d} m`, '');
    for (const c of m.made.filter((x) => x.d === d)) {
      const what = c.kind === 'turn' ? `Turn: every 45 degrees from his right side` : `Pass at a ${c.gait}: six even moments`;
      L.push(`${what}. Clip: [${c.mp4}](${c.mp4}) (${c.frames} frames, ${(c.bytes / 1048576).toFixed(1)} MB).`, '');
      L.push(`![${c.name}](${c.jpg})`, '');
    }
  }
  return L.join('\n');
}
