#!/usr/bin/env node
// One board of a person as the game draws him: on foot, in the saddle and
// through the talk camera. It is laid out from the game's own stages: the
// turntable's (tools/turntable/stage.js, the cast's bodies: he is turned on
// the spot and walked past, on foot and on the mare) and the face boards'
// (tools/bodies/faces.mjs: his head at 0.8 m and the talk camera's shot).
//
//   node tools/bodies/person-board.mjs --url http://127.0.0.1:26530/ --session <name> --who rider
//   --url <url>       a built game, served (a lane serves its own build on its own port)
//   --session <name>  the browser session to use
//   --who <name>      rider (default), far-rider; marat is shot on foot only
//   --out <dir>       default docs/look/<who>
//
// Into <out>/: board.jpg (the three rows), and its rows foot.jpg, saddle.jpg, talk.jpg, head.jpg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ROOT } from '../feel/lib.mjs';
import { ensureDir, ffmpeg, openStage, parseArgs } from '../turntable/lib.mjs';

const say = (s) => process.stdout.write(s + '\n');
const a = parseArgs(process.argv.slice(2));
if (!a.url) throw new Error('name a served build: --url <url>');
const who = String(a.who || 'rider');
const out = ensureDir(a.out || join(ROOT, 'docs/look', who));
const SIZE = [874, 402, 2];
const tmp = mkdtempSync(join(tmpdir(), 'nalati-person-board-'));
const rides = who !== 'marat';

/** a turn (sixteen frames, 22.5 degrees apart, from his right side) and a pass at a gait, the chosen frames kept */
async function stage(variant, d, gait, turnPicks, passPicks, crop) {
  const G = await openStage(String(a.url), { body: 'cast', size: SIZE, session: a.session, variant });
  const files = [];
  try {
    await G.eval(`STAGE.spot(${JSON.stringify({ dists: [d], gait, secs: 4 })})`, 120000);
    const keep = async (kind, opts, picks) => {
      await G.shoot(kind, opts, async (cap, i) => {
        if (!picks.includes(i)) return;
        const f = join(tmp, `${variant}-${kind}-${String(i).padStart(3, '0')}.jpg`);
        writeFileSync(f, await G.grab('jpeg', 94));
        files.push(f);
      });
    };
    await keep('turn', { d, secs: 2, fps: 8 }, turnPicks);
    await keep('walk', { d, gait, secs: 4, fps: 10 }, passPicks);
    if (G.errors.length) say(`  ${variant}: page errors: ` + G.errors.slice(0, 3).join(' | '));
    say(`  ${variant}: ${G.setup.body.triangles ?? ''} ${files.length} frames at ${d} m`);
  } finally {
    await G.close();
  }
  // the middle of each frame, side by side
  const row = join(out, variant === who + '-foot' || !rides ? 'foot.jpg' : 'saddle.jpg');
  ffmpeg([...files.flatMap((f) => ['-i', f]), '-filter_complex',
    files.map((_, i) => `[${i}:v]crop=${crop}[c${i}]`).join(';') + ';' + files.map((_, i) => `[c${i}]`).join('') + `hstack=inputs=${files.length}`, '-frames:v', '1', '-q:v', '2', row]);
  return row;
}

let code = 0;
try {
  const rows = [];
  // (the turn starts with his right side to the lens and goes by his back: his front is frame 12 of 16)
  // on foot at 2.6 m: a three-quarter, his front, the other three-quarter, his back, and two moments of a walk
  if (who === 'rider' || !rides) rows.push(await stage(who === 'rider' ? 'rider-foot' : who, 2.6, 'walk', [10, 12, 14, 4], [14, 22], 'ih*0.62:ih'));
  // in the saddle at 3.6 m: his right side, two three-quarters, and two moments of a walk
  if (rides) rows.push(await stage(who, 3.6, 'walk', [0, 10, 14], [12, 24], 'ih*0.95:ih'));
  // the talk camera's shot and his head at 0.8 m, by the face boards' tool
  execFileSync(process.execPath, [join(ROOT, 'tools/bodies/faces.mjs'), '--url', String(a.url), ...(a.session ? ['--session', String(a.session)] : []), '--who', who, '--only', 'head,talk', '--out', join(tmp, 'faces')], { stdio: 'inherit' });
  const talk = join(out, 'talk.jpg'), head = join(out, 'head.jpg');
  ffmpeg(['-i', join(tmp, 'faces', who, 'talk.jpg'), '-q:v', '2', talk]);
  ffmpeg(['-i', join(tmp, 'faces', who, 'head-0.8m.jpg'), '-q:v', '2', head]);
  rows.push(talk, head);
  // the board: every row brought to one width
  const W = 2400;
  ffmpeg([...rows.flatMap((r) => ['-i', r]), '-filter_complex',
    rows.map((_, i) => `[${i}:v]scale=${W}:-2[r${i}]`).join(';') + ';' + rows.map((_, i) => `[r${i}]`).join('') + `vstack=inputs=${rows.length}`, '-frames:v', '1', '-q:v', '3', join(out, 'board.jpg')]);
  say(`board: ${relative(ROOT, join(out, 'board.jpg'))}`);
} catch (e) {
  say('person-board: ' + ((e && e.stack) || e));
  code = 1;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(code);
