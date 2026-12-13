#!/usr/bin/env node
// The zone board (docs/REMASTER-ZONE.md): fixed cameras spread over the zone (twelve places and one beast), each
// at noon and in the evening, on a desktop and on a phone. One command reshoots it all, so every lane can file the same board after
// each pass and a pass is judged on the whole zone, not on the place it was made in.
//
//   node tools/look/zone-board.mjs <name> [--url <served build> | --dist <built folder>] [options]
//
//   <name>            the board's folder under docs/look/zone/ (before, trees-pass1, light-pass1, ...)
//   --url <address>   shoot a build that is already served
//   --dist <dir>      shoot a built folder: it is served here with `vite preview --bypass-lock` and stopped at the end
//   (neither)         build the working tree into <frames>/dist first (never into dist/), and shoot that
//   --port <n>        the port to serve on (default: the first free one above 26185). Give your lane's own.
//   --session <name>  the agent-browser session (default nalati-zone-<pid>). Give your lane's own.
//   --frames <dir>    where the full-size frames go (default <tmp>/nalati-zone-board/<name>; the phone's in its
//                     phone/ folder). They are not committed.
//   --against <name>  also lay each camera beside the same camera of that board: pairs-*.jpg, that board on the left
//   --rev <commit>    the build's commit, for a build that does not say its own (one built outside the repository)
//   --out <dir>       write the sheets there and not into docs/look/zone/<name>/: a trial that is not filed
//   --sheets-only     lay the sheets out again from the frames already there (no build, no browser)
//   --pin             measure the ground under each new view in the build and write its camera into the camera
//                     file, then stop. A camera that is already pinned is never moved: boards are filed against it
//
// The cameras are docs/look/cameras/zone.json: its `views` are the spec, its `cameras` are pinned from them. The
// desktop frames are the high level at 2560 x 1440; the phone frames are the phone tier (?tier=phone) in a phone's
// frame, 402 x 874 at a pixel ratio of 2, so a phone sheet shows what the phone tier cuts. The
// frames are taken by tools/look/shoot-cameras.mjs (the media kit's fixed clock, clear weather, the rider and his
// horse hidden, the HUD off), so a frame differs from the last board's only by what the build draws.
//
// What is written to docs/look/zone/<name>/ (and committed):
//   desktop-noon.jpg, desktop-evening.jpg   the cameras, 4 across, 800 x 450 each
//   phone-noon.jpg, phone-evening.jpg       the cameras, 6 across, 300 x 652 each
//   pairs-<view>-<hour>.jpg                 with --against: each camera of that board beside this board's
//   README.md                               the build, the day, and the cameras in the sheets' order
// Every tile carries its camera's name. A sheet reads left to right, then down, in the camera file's order.
//
// A view may carry `spawn` (beasts placed for its frames: kind, x, z, yaw) and `rider` (where the hidden rider
// stands meanwhile, far enough off that they do not notice him): the wolf's camera.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// (ZONE_BOARD_CAMERAS names another camera file: for trying a new view with --pin before it is added to the board)
const CAMS = process.env.ZONE_BOARD_CAMERAS ? resolve(process.env.ZONE_BOARD_CAMERAS) : join(ROOT, 'docs/look/cameras/zone.json');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (n) => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const URL0 = opt('url', '');
const DIST0 = opt('dist', '');
const PORT0 = Number(opt('port', '0'));
const SESSION = opt('session', 'nalati-zone-' + process.pid);
const FRAMES0 = opt('frames', '');
const AGAINST = opt('against', '');
const REV0 = opt('rev', '');
const OUT0 = opt('out', '');
const SHEETS_ONLY = flag('sheets-only');
const PIN = flag('pin');
const NAME = args[0] || '';
if ((!NAME && !PIN) || args.length > 1 || (NAME && !/^[a-z0-9][a-z0-9-]*$/.test(NAME))) {
  console.error('usage: node tools/look/zone-board.mjs <name> [--url <build> | --dist <dir>] [--port <n>] [--session <name>] [--frames <dir>] [--against <name>] [--rev <commit>] [--out <dir>] [--sheets-only]\n       node tools/look/zone-board.mjs --pin (--url <build> | --dist <dir>)\n  <name>: lower case letters, digits and dashes (before, trees-pass1)');
  process.exit(2);
}
const SPEC = JSON.parse(readFileSync(CAMS, 'utf8'));
const FRAMES = resolve(FRAMES0 || join(tmpdir(), 'nalati-zone-board', NAME || 'pin'));
const OUT = OUT0 ? resolve(OUT0) : join(ROOT, 'docs/look/zone', NAME);
const HOURS = [['noon', SPEC.hours.noon], ['evening', SPEC.hours.evening]];
const VIEWS = [['desktop', 'd', ''], ['phone', 'p', 'phone']];
// a tile's size and how many stand in a row, by view
const TILE = { d: [800, 450, 4], p: [300, 652, 6] };
const hhmm = (h) => String(Math.floor(h)).padStart(2, '0') + String(Math.round((h % 1) * 60)).padStart(2, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FONT = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find((f) => existsSync(f)) || '';
const magick = (a) => execFileSync('magick', a, { stdio: ['ignore', 'pipe', 'pipe'] });

async function freePort(from = 26185) {
  for (let p = from; p < from + 200; p++) {
    const ok = await new Promise((res) => { const s = createServer(); s.once('error', () => res(false)); s.listen(p, '127.0.0.1', () => s.close(() => res(true))); });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}

/** run the camera shooter on a camera file; its last line is the verdict */
function shoot(file, extra) {
  const r = execFileSync('node', [join(ROOT, 'tools/look/shoot-cameras.mjs'), file, ...extra], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 26 });
  return r.trim().split('\n').pop() || '';
}

/**
 * The camera file's cameras from its views, on the ground the build measures. A view that already has its camera
 * keeps it as it is (boards are filed against it); only a new view is measured and pinned.
 */
function pin(base) {
  mkdirSync(FRAMES, { recursive: true });
  const tmp = join(FRAMES, 'pin.json');
  const have = new Map((SPEC.cameras || []).map((c) => [c.id, c]));
  const fresh = SPEC.views.filter((v) => !have.has(v.id));
  const anchors = SPEC.views.map((v) => ({ id: v.id, x: v.x, z: v.z, faces: 'N', note: v.where }));
  if (!fresh.length) return `nothing to pin: every view in ${CAMS} has its camera`;
  writeFileSync(tmp, JSON.stringify({ ...SPEC, hours: { all: [13], first: [13] }, anchors: anchors.filter((a) => !have.has(a.id)), cameras: undefined, views: undefined, pinned: undefined }, null, 2));
  const line = shoot(tmp, ['--url', base, '--pin', '--session', SESSION]);
  const got = JSON.parse(readFileSync(tmp, 'utf8')).pinned;
  if (!got?.grounds) throw new Error('the ground was not measured: ' + line);
  SPEC.anchors = anchors;
  SPEC.cameras = SPEC.views.map((v) => {
    if (have.has(v.id)) return have.get(v.id);
    const g = got.grounds[v.id];
    const b = (v.bearing * Math.PI) / 180;
    const p = (v.pitch * Math.PI) / 180;
    const pos = [v.x, +(g + v.eye).toFixed(3), v.z];
    const at = [+(v.x + Math.sin(b) * Math.cos(p) * 10).toFixed(3), +(pos[1] + Math.sin(p) * 10).toFixed(3), +(v.z - Math.cos(b) * Math.cos(p) * 10).toFixed(3)];
    // (a view with beasts in it: they are placed for the frame, and the hidden rider stands at `rider`, out of their sight)
    return { id: v.id, anchor: v.id, index: 1, kind: 'eye', pos, at, bearingDeg: v.bearing, pitchDeg: v.pitch, fov: SPEC.rig.fov, hours: [SPEC.hours.noon, SPEC.hours.evening], phone: true, ...(v.rider ? { rider: v.rider } : {}), ...(v.spawn ? { spawn: v.spawn } : {}) };
  });
  const was = SPEC.pinned || {};
  const build = REV0 || got.build;
  SPEC.pinned = was.grounds
    ? { ...was, grounds: { ...was.grounds, ...got.grounds }, added: { ...(was.added || {}), ...Object.fromEntries(fresh.map((v) => [v.id, { build, on: got.on }])) } }
    : { build, on: got.on, grounds: got.grounds };
  // (a view, an anchor and a camera to a line each, as the shooter writes its own camera files)
  const { views, anchors: as, cameras, ...rest } = SPEC;
  const head = JSON.stringify(rest, null, 2).replace(/\n}$/, '').replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, xs) => '[' + xs.split(/,\s*/).join(', ') + ']');
  const list = (name, xs) => `,\n  "${name}": [\n` + xs.map((x) => '    ' + JSON.stringify(x)).join(',\n') + '\n  ]';
  writeFileSync(CAMS, head + list('views', views) + list('anchors', as) + list('cameras', cameras) + '\n}\n');
  return `pinned ${fresh.length} new of ${SPEC.cameras.length} cameras on build ${build} into ${CAMS}`;
}

/** one tile: a frame at the tile's size with its name in the corner */
function tile(src, out, v, label) {
  const [w, h] = TILE[v];
  magick([src, '-resize', `${w}x${h}!`, ...(FONT ? ['-font', FONT, '-pointsize', v === 'd' ? '18' : '13', '-fill', 'white', '-undercolor', '#000a', '-gravity', 'southwest', '-annotate', '+6+5', ' ' + label + ' '] : []), out]);
}

/** tiles in rows of n, into one sheet with no gaps (so a tile can be cut out of a filed sheet again) */
function sheet(tiles, n, out) {
  const rows = [];
  for (let i = 0; i < tiles.length; i += n) {
    const row = join(FRAMES, `row-${rows.length}.jpg`);
    magick([...tiles.slice(i, i + n), '+append', '-quality', '95', row]);
    rows.push(row);
  }
  // (a last row that is not full stands at the left on a dark ground)
  magick(['-background', '#2a2a2a', '-gravity', 'west', ...rows, '-append', '-quality', '84', out]);
}

function sheets() {
  mkdirSync(OUT, { recursive: true });
  const work = join(FRAMES, 'tiles');
  mkdirSync(work, { recursive: true });
  const ids = SPEC.cameras.map((c) => c.id);
  const made = [];
  for (const [vname, v, sub] of VIEWS) {
    for (const [hname, hour] of HOURS) {
      const [w, h, n] = TILE[v];
      const tiles = [];
      for (const id of ids) {
        const src = join(FRAMES, sub, `${id}-${hhmm(hour)}.jpg`);
        if (!existsSync(src)) throw new Error('no frame ' + src);
        const t = join(work, `${id}-${hname}-${v}.jpg`);
        tile(src, t, v, id);
        tiles.push(t);
      }
      const out = join(OUT, `${vname}-${hname}.jpg`);
      sheet(tiles, n, out);
      made.push(`${vname}-${hname}.jpg`);
      if (!AGAINST) continue;
      // the other board's tiles are cut from its filed sheet, so any lane can make the pairs from the repository
      const other = join(ROOT, 'docs/look/zone', AGAINST, `${vname}-${hname}.jpg`);
      if (!existsSync(other)) throw new Error('no sheet to set this against: ' + other);
      // which cameras that board holds, and in what order: its own README's table (a board shot before a camera
      // was added has no tile for it)
      const theirs = (readFileSync(join(ROOT, 'docs/look/zone', AGAINST, 'README.md'), 'utf8').match(/^\| \d+ +\| \S+/gm) || []).map((l) => l.split('|')[2].trim());
      const size = String(magick(['identify', '-format', '%w %h', other])).trim();
      if (!theirs.length || size !== `${w * n} ${h * Math.ceil(theirs.length / n)}`) throw new Error(`${other} is ${size}, not a board of the ${theirs.length} cameras its README lists`);
      const pairs = [];
      ids.forEach((id, i) => {
        const cut = join(work, `${id}-${hname}-${v}-other.jpg`);
        const j = theirs.indexOf(id);
        if (j < 0) magick(['-size', `${w}x${h}`, 'xc:#2a2a2a', ...(FONT ? ['-font', FONT, '-pointsize', v === 'd' ? '20' : '13', '-fill', '#bbbbbb', '-gravity', 'center', '-annotate', '+0+0', `not on ${AGAINST}`] : []), cut]);
        else magick([other, '-crop', `${w}x${h}+${(j % n) * w}+${Math.floor(j / n) * h}`, '+repage', cut]);
        const pair = join(work, `${id}-${hname}-${v}-pair.jpg`);
        magick([cut, tiles[i], '+append', '-quality', '95', pair]);
        pairs.push(pair);
      });
      const po = join(OUT, `pairs-${vname}-${hname}.jpg`);
      sheet(pairs, n / 2, po);
      made.push(`pairs-${vname}-${hname}.jpg`);
    }
  }
  return made;
}

function readme(rev, made) {
  const day = new Date().toISOString().slice(0, 10);
  const pad = (s, n) => String(s).padEnd(n);
  // (the table is 80 columns wide at most: a view's `where` has 26 letters and its `looks` 22)
  const rows = SPEC.views.map((v, i) => `| ${pad(i + 1, 2)} | ${pad(v.id, 17)} | ${pad(v.where.slice(0, 26), 26)} | ${pad(v.looks.slice(0, 22), 22)} |`);
  const text = [
    `# Zone board: ${NAME}`,
    '',
    `Build ${rev}, shot ${day} by \`node tools/look/zone-board.mjs ${NAME}\`.`,
    `${SPEC.views.length} fixed cameras (docs/look/cameras/zone.json) at noon (${hhmm(SPEC.hours.noon)}) and in`,
    `the evening (${hhmm(SPEC.hours.evening)}): on a desktop (the high level, ${SPEC.frame.d[0]} x ${SPEC.frame.d[1]}) and on`,
    `a phone (the phone tier, ${SPEC.frame.p[0]} x ${SPEC.frame.p[1]} at ${SPEC.frame.p[2]}). Clear weather; the rider and the`,
    'HUD are hidden. A camera with a beast in it has that beast placed for it.',
    '',
    ...made.map((f) => `- [${f}](${f})`),
    '',
    `A desktop sheet is ${TILE.d[2]} across and ${Math.ceil(SPEC.views.length / TILE.d[2])} down, a phone sheet ${TILE.p[2]} across and`,
    `${Math.ceil(SPEC.views.length / TILE.p[2])} down, left to right and then down, in this order:`,
    '',
    `| #  | ${pad('Camera', 17)} | ${pad('Where', 26)} | ${pad('Looks', 22)} |`,
    `|----|${'-'.repeat(19)}|${'-'.repeat(28)}|${'-'.repeat(24)}|`,
    ...rows,
    '',
    ...(AGAINST ? [`In a pairs sheet the left of each pair is \`${AGAINST}\` and the right is`, 'this board.', ''] : []),
  ].join('\n');
  writeFileSync(join(OUT, 'README.md'), text);
}

let server = null;
let builtDist = '';
try {
  let rev = 'unknown';
  if (!SHEETS_ONLY) {
    let base = URL0;
    if (!base) {
      let dist = DIST0 ? resolve(DIST0) : '';
      if (!dist) {
        if (PIN) throw new Error('--pin needs a build: --url or --dist');
        dist = builtDist = join(FRAMES, 'dist');
        mkdirSync(FRAMES, { recursive: true });
        console.log('building the working tree into ' + dist);
        execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--outDir', dist, '--emptyOutDir'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
      }
      if (!existsSync(join(dist, 'index.html'))) throw new Error('no build at ' + dist);
      const port = PORT0 || await freePort();
      server = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--bypass-lock', '--outDir', dist, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
      base = `http://127.0.0.1:${port}/`;
      let up = false;
      for (let i = 0; i < 100 && !up; i++) { await sleep(150); up = await fetch(base).then((r) => r.ok).catch(() => false); }
      if (!up) throw new Error('the build did not come up on ' + base);
    }
    if (PIN) {
      console.log('zone-board: OK ' + pin(base));
    } else {
      if (!SPEC.cameras?.length) throw new Error('the camera file has no cameras: pin it first (--pin)');
      mkdirSync(FRAMES, { recursive: true });
      // two runs: the desktop's frames at the high level, then the phone's frames on the phone tier (the shooter's
      // own phone view is the desktop's level in a phone's frame, which is not what a phone draws)
      const hours = HOURS.map(([, h]) => h);
      const runs = [
        ['desktop', FRAMES, { ...SPEC, cameras: SPEC.cameras.map((c) => ({ ...c, hours, phone: false })) }],
        ['phone', join(FRAMES, 'phone'), { ...SPEC, query: SPEC.queryPhone, frame: { d: SPEC.frame.p, p: SPEC.frame.p }, cameras: SPEC.cameras.map((c) => ({ ...c, fov: { d: c.fov.p, p: c.fov.p }, hours, phone: false })) }],
      ];
      for (const [vname, out, spec] of runs) {
        mkdirSync(out, { recursive: true });
        const f = join(FRAMES, `cams-${vname}.json`);
        writeFileSync(f, JSON.stringify(spec, null, 2));
        const line = shoot(f, ['--url', base, '--out', out, '--format', 'jpg', '--no-phone', '--session', SESSION]);
        console.log(`${vname}: ${line}`);
        const m = line.match(/OK (\d+) of (\d+) frames .* on build (\S+)/);
        if (!m || m[1] !== m[2]) throw new Error(`the ${vname} frames were not all taken`);
        rev = m[3];
      }
    }
  } else {
    const old = existsSync(join(OUT, 'README.md')) ? readFileSync(join(OUT, 'README.md'), 'utf8').match(/^Build (\S+),/m) : null;
    if (old) rev = old[1];
  }
  if (!PIN) {
    if (REV0 && (rev === 'unknown' || SHEETS_ONLY)) rev = REV0;
    const made = sheets();
    readme(rev, made);
    console.log(`zone-board: OK ${NAME} on build ${rev}: ${made.length} sheets in ${OUT}; the full frames are in ${FRAMES}`);
  }
} catch (e) {
  // (the shooter's own last line says more than the shell's, when it was the shooter that failed)
  const said = String(e?.stdout || '').trim().split('\n').pop();
  console.log('zone-board: FAIL ' + (said || String(e?.message || e).split('\n')[0]));
  process.exitCode = 1;
} finally {
  if (server) server.kill();
  if (builtDist) rmSync(builtDist, { recursive: true, force: true });
}
