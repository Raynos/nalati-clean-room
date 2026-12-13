#!/usr/bin/env node
// Contact sheets of the people as the game draws them: a row a person, his
// head from 0.8 m (both sides, both three-quarters, the front) and half of
// him from 2 m (the front, a three-quarter, a side), shot by the face boards'
// tool (tools/bodies/faces.mjs) on the turntable's stage, five people a sheet.
//
//   node tools/bodies/people-sheet.mjs --url http://127.0.0.1:26530/ --session <name> --who marat,elder,...
//   --url <url>       a built game, served (a lane serves its own build on its own port)
//   --session <name>  the browser session to use
//   --who <names>     bodies of public/bodies/, in the order of the rows (default: the corner's two and the valley's)
//   --out <dir>       default docs/look/people
//   --keep <dir>      keep each person's own shots there (default: a temporary folder, removed)
//   --lay             only lay the sheets out again from what --keep holds
//
// Into <out>/: sheet-1.jpg, sheet-2.jpg, ...; whose rows a sheet holds, top to bottom, is said as it is laid.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ROOT } from '../feel/lib.mjs';
import { ensureDir, ffmpeg, parseArgs } from '../turntable/lib.mjs';

const say = (s) => process.stdout.write(s + '\n');
const a = parseArgs(process.argv.slice(2));
const who = String(a.who || 'marat,far-rider,elder,smith,healer,hunter,bard,trader,aruzhan,timur,kokpar,steward,horsemaster,berkutchi').split(',');
const out = ensureDir(a.out || join(ROOT, 'docs/look/people'));
const keep = a.keep ? ensureDir(String(a.keep)) : mkdtempSync(join(tmpdir(), 'nalati-people-sheet-'));
const ROW = 5, W = 2400;

let code = 0;
try {
  if (!a.lay) {
    if (!a.url) throw new Error('name a served build: --url <url>');
    execFileSync(process.execPath, [join(ROOT, 'tools/bodies/faces.mjs'), '--url', String(a.url), ...(a.session ? ['--session', String(a.session)] : []), '--who', who.join(','), '--only', 'head,half', '--out', keep], { stdio: 'inherit' });
  }
  // a person's row: his head's five views and his half's three, at one height
  const rows = [];
  for (const name of who) {
    const head = join(keep, name, 'head-0.8m.jpg'), half = join(keep, name, 'half-2m.jpg');
    if (!existsSync(head) || !existsSync(half)) throw new Error(`${name} was not shot (${relative(ROOT, head)})`);
    const row = join(keep, name, 'row.jpg');
    ffmpeg(['-i', head, '-i', half, '-filter_complex', `[0:v]scale=-2:420[a];[1:v]scale=-2:420[b];[a][b]hstack=inputs=2,scale=${W}:-2`, '-frames:v', '1', '-q:v', '2', row]);
    rows.push(row);
  }
  for (let i = 0; i < rows.length; i += ROW) {
    const part = rows.slice(i, i + ROW), sheet = join(out, `sheet-${i / ROW + 1}.jpg`);
    if (part.length === 1) ffmpeg(['-i', part[0], '-q:v', '3', sheet]);
    else ffmpeg([...part.flatMap((r) => ['-i', r]), '-filter_complex', part.map((_, k) => `[${k}:v]`).join('') + `vstack=inputs=${part.length}`, '-frames:v', '1', '-q:v', '3', sheet]);
    say(`${relative(ROOT, sheet)}: ${who.slice(i, i + ROW).join(', ')}`);
  }
} catch (e) {
  say('people-sheet: ' + ((e && e.stack) || e));
  code = 1;
} finally {
  if (!a.keep) rmSync(keep, { recursive: true, force: true });
}
process.exit(code);
