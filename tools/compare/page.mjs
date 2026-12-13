#!/usr/bin/env node
// The comparison page generator (order 0.3; V2-BUILD.md section 8). Given a
// manifest of pairs, each side with a hidden source, it writes a
// self-contained folder that shows each pair side by side, unnamed:
//
//   docs/look/gates/<review>/page/index.html     the page (no outside links)
//   docs/look/gates/<review>/page/media/<hash>   our captures (committed)
//   docs/look/gates/<review>/page/refs/<hash>    reference media from the pack
//                                                (git-ignored: never committed)
//   docs/look/gates/<review>/key.json            the key, for the lead; the page
//                                                never names or loads it
//
//   node tools/compare/page.mjs <manifest.json> [--root <repo>]
//   node tools/compare/page.mjs <manifest.json> --refs-only
//
// --refs-only rebuilds page/refs/ alone, from the manifest and the pack
// (~/projects/game-demos/nalati-side/refs), on any machine: our raw captures are not needed, and
// page/media/, index.html and the key are not touched. Where a key exists it
// must name the same files as the manifest makes, or nothing is written.
//
// A full build checks that every source is there before it touches anything,
// builds the new page beside the old one (page.new/) and swaps it in only when
// whole: a missing raw capture never costs the committed page. A side of ours
// may name `copy`, a committed copy of its capture (docs/look/gates/<review>/
// captures/), used when `src` (the raw capture under tools/compare/out/, which
// git ignores) is gone; the file names are drawn from `src` either way.
//
// Every side is encoded the same way: the pair's frame size (letterboxed to
// fit, never stretched), the page's frame rate, the pair's length, muted,
// H.264. So a pair matches in size, speed and length, and the encoding gives
// nothing away. A still is scaled the same way to a JPEG. A pair may hold a
// clip beside a still (a reference that is only a still); the page plays the
// clip and shows the still. The order of the pairs and which side of each pair
// is A are drawn from the manifest's seed, so the same manifest makes the same
// page. File names are hashes of the seed, the slot, the side and the source,
// so they tell nothing without the key.
//
// The manifest (see tools/compare/reviews/):
//   { "review": "<id>", "title": "...", "seed": <n>,
//     "frame": { "width": 960, "height": 540, "fps": 24, "secs": 8 },
//     "intro": "<html shown above the pairs>",
//     "pairs": [ { "kind": "comparison" | "identical" | "planted",
//                  "bar": "<ledger row, for the key>",
//                  "frame": { "width": 402, "height": 874, "secs": 7 },   (optional: this pair's own size or length)
//                  "caption": "<what both sides show, said the same for any kind>",
//                  "sides": [ { "src": "<path>", "copy": "<committed copy>", "ref": true|false, "from": <s>, "note": "<for the key>" },
//                             { ... } ] }, ... ],
//     "own": { "caption": "...", "html": "<the reviewer's own view: how to get it>" } }
// A side with "same": 0 is the same footage as side 0 of its pair: one
// encode, written twice under two names (the identical pair).
// Paths may start with ~/ (the reference pack) or be relative to the repo.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (k) => { const i = args.indexOf('--' + k); if (i < 0) return false; args.splice(i, 1); return true; };
const ROOT = resolve(opt('root', join(HERE, '../..')));
const REFS_ONLY = flag('refs-only');
const manifestPath = args[0];
if (!manifestPath) { console.error('usage: page.mjs <manifest.json> [--refs-only] [--root <repo>]'); process.exit(2); }
const M = JSON.parse(readFileSync(manifestPath, 'utf8'));
const { width: W, height: H, fps: FPS } = M.frame;
const path = (p) => (p.startsWith('~/') ? join(homedir(), p.slice(2)) : resolve(ROOT, p));
const STILL = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const isStill = (p) => STILL.has(extname(p).toLowerCase());
/** a pair's frame: the page's, with the pair's own size or length laid over it (the rate is the page's) */
const frameOf = (p) => { const f = { ...M.frame, ...(p.frame || {}), fps: FPS }; return { ...f, frames: Math.round(f.secs * FPS) }; };

// ---- the seeded draws: mulberry32 on the seed and the review id
const h32 = (s) => createHash('sha256').update(s).digest().readUInt32LE(0);
let st = (h32(M.review) ^ (M.seed >>> 0)) >>> 0;
const rand = () => {
  st = (st + 0x6d2b79f5) | 0;
  let t = Math.imul(st ^ (st >>> 15), 1 | st);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const gate = join(ROOT, 'docs/look/gates', M.review);
const page = join(gate, 'page');

/** the file a side is encoded from: its src, or its committed copy when the raw capture is gone */
function source(s) {
  const src = path(s.src);
  if (existsSync(src)) return src;
  if (!s.ref && s.copy && existsSync(path(s.copy))) return path(s.copy);
  return null;
}

// ---- the plan. Every draw is made here, before anything is encoded or
// removed, in the order this tool has always made them (the shuffle; then for
// each slot its swap, then a remux comment for each clip side, A before B), so
// a manifest names the same files it always did, and --refs-only can name the
// pack's copies without our captures.
const slots = shuffle(M.pairs.map((p, i) => ({ ...p, index: i })));
const plan = slots.map((p, k) => {
  const slot = k + 1;
  const swap = rand() < 0.5;
  const order = swap ? [1, 0] : [0, 1];
  const sides = order.map((i, pos) => {
    const s = p.sides[i];
    const label = 'AB'[pos];
    const ext = isStill(s.same !== undefined ? p.sides[s.same].src : s.src) ? '.jpg' : '.mp4';
    const name = createHash('sha256').update(`${M.seed}|${M.review}|${slot}|${label}|${s.src}|${s.from || 0}`).digest('hex').slice(0, 16) + ext;
    // a clip is remuxed (not re-encoded) with a comment of its own, so no two
    // files are byte for byte the same, not even the two sides of one footage
    const comment = ext === '.mp4' ? name.repeat(1 + Math.floor(rand() * 3)).slice(0, 8 + Math.floor(rand() * 32)) : null;
    return { i, label, name, ext, comment, dir: s.ref ? 'refs' : 'media', side: s, base: s.same !== undefined ? p.sides[s.same] : s };
  });
  return { slot, p, frame: frameOf(p), sides };
});

// ---- every source is there before anything is touched
const missing = new Set();
for (const { sides } of plan) for (const x of sides) {
  if (REFS_ONLY && !x.side.ref) continue;
  if (!source(x.base)) missing.add(x.base.src + (x.base.copy ? ` (nor its copy ${x.base.copy})` : ''));
}
if (missing.size) {
  console.error(`page: nothing written; missing ${[...missing].join(', ')}`);
  if (!REFS_ONLY && [...missing].every((m) => !m.startsWith('~/'))) console.error('page: our raw captures are gone; to fill page/refs/ from the pack on this machine, run with --refs-only');
  process.exit(1);
}

const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
/** encode one side to `out`: the pair's size, rate and length, muted */
function encode(side, out, f) {
  const src = source(side);
  const fit = `scale=${f.width}:${f.height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${f.width}:${f.height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1`;
  if (isStill(src)) {
    ff(['-i', src, '-vf', fit, '-q:v', '3', '-frames:v', '1', out]);
    return;
  }
  ff(['-ss', String(side.from || 0), '-t', String(f.secs), '-i', src, '-vf', `${fit},fps=${FPS},format=yuv420p`,
    '-frames:v', String(f.frames), '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-g', String(FPS),
    '-an', '-map_metadata', '-1', '-movflags', '+faststart', out]);
  const n = Number(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', out]).toString().trim().replace(/,$/, ''));
  if (n !== f.frames) throw new Error(`${side.src}: ${n} frames after encoding, wanted ${f.frames} (is it ${f.secs} s long from ${side.from || 0} s?)`);
}
/** write a planned side into dir: the clip remuxed with its comment, or the still */
function put(x, file, dir) {
  mkdirSync(dir, { recursive: true });
  if (x.ext === '.mp4') ff(['-i', file, '-c', 'copy', '-map_metadata', '-1', '-metadata', `comment=${x.comment}`, '-movflags', '+faststart', join(dir, x.name)]);
  else copyFileSync(file, join(dir, x.name));
}

const tmp = join(gate, '.encode');
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

if (REFS_ONLY) {
  if (existsSync(join(gate, 'key.json'))) {
    const old = JSON.parse(readFileSync(join(gate, 'key.json'), 'utf8'));
    for (const { slot, sides } of plan) for (const x of sides) {
      const k = old.slots.find((s) => s.slot === slot)?.[x.label];
      if (!k || k.file !== `${x.dir}/${x.name}`) {
        rmSync(tmp, { recursive: true, force: true });
        console.error(`page: nothing written; the key's pair ${slot} ${x.label} is ${k?.file}, the manifest makes ${x.dir}/${x.name}`);
        process.exit(1);
      }
    }
  }
  const refs = join(page, 'refs');
  rmSync(refs, { recursive: true, force: true });
  let n = 0;
  for (const { slot, frame, sides } of plan) {
    const done = new Map();
    for (const x of sides) {
      if (!x.side.ref) continue;
      if (!done.has(x.base)) { const f = join(tmp, `${slot}-${x.i}${x.ext}`); encode(x.base, f, frame); done.set(x.base, f); }
      put(x, done.get(x.base), refs);
      n++;
      console.log(`  pair ${slot} ${x.label}: refs/${x.name} from ${x.base.src}`);
    }
  }
  rmSync(tmp, { recursive: true, force: true });
  console.log(`page: ${n} reference file${n === 1 ? '' : 's'} in ${relative(ROOT, refs)}; page/media, index.html and the key untouched`);
  process.exit(0);
}

// a new page is built beside the old one, and put in its place only when whole
const next = join(gate, 'page.new');
rmSync(next, { recursive: true, force: true });
mkdirSync(join(next, 'media'), { recursive: true });
const key = { review: M.review, seed: M.seed, generated: new Date().toISOString(), manifest: relative(ROOT, resolve(manifestPath)), frame: M.frame, slots: [] };
const shown = [];
for (const { slot, p, frame, sides: planned } of plan) {
  // encode each footage once (a side "same" as another reuses its encode)
  const done = new Map();
  const sides = planned.map((x) => {
    if (!done.has(x.base)) { const f = join(tmp, `${slot}-${x.i}${x.ext}`); encode(x.base, f, frame); done.set(x.base, f); }
    put(x, done.get(x.base), join(next, x.dir));
    const s = x.side;
    const from = source(x.base);
    return {
      label: x.label, file: `${x.dir}/${x.name}`, src: s.src, from: s.from || 0, ref: !!s.ref, note: s.note || '',
      same: s.same !== undefined ? `side ${s.same} of the manifest's pair` : undefined, still: x.ext === '.jpg',
      ...(from !== path(x.base.src) ? { encodedFrom: relative(ROOT, from) } : {}),
    };
  });
  key.slots.push({ slot, kind: p.kind, ...(p.bar ? { bar: p.bar } : {}), caption: p.caption, manifestPair: p.index, ...(p.frame ? { frame } : {}), A: sides[0], B: sides[1] });
  shown.push({ slot, caption: p.caption, a: sides[0].file, b: sides[1].file, stills: [sides[0].still, sides[1].still], frame });
}
rmSync(tmp, { recursive: true, force: true });
if (M.own) key.slots.push({ slot: shown.length + 1, kind: 'own', caption: M.own.caption });
const MAXW = Math.max(W, ...shown.map((s) => s.frame.width));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lengths = [...new Set(shown.filter((s) => !s.stills.every(Boolean)).map((s) => s.frame.secs))];
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(M.title)}</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; background: #15171a; color: #e6e2da; font: 15px/1.45 system-ui, sans-serif; }
  main { max-width: ${MAXW * 2 + 60}px; margin: 0 auto; padding: 20px; }
  h1 { font-size: 20px; margin: 0 0 6px; }
  h2 { font-size: 16px; margin: 0 0 4px; }
  .intro { color: #bdb7ab; max-width: 900px; }
  section { margin: 28px 0; padding: 14px; background: #1d2024; border-radius: 6px; }
  .cap { color: #bdb7ab; margin: 0 0 10px; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, var(--w))); justify-content: center; gap: 12px; }
  figure { margin: 0; }
  figcaption { font-weight: 600; margin-bottom: 4px; }
  video, img { display: block; width: 100%; aspect-ratio: var(--ar); background: #000; }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 10px; }
  .ctl input[type=range] { flex: 1; min-width: 200px; }
  button, select { background: #2c3036; color: inherit; border: 1px solid #444a52; border-radius: 4px; padding: 4px 10px; font: inherit; cursor: pointer; }
  .fr { font-variant-numeric: tabular-nums; color: #bdb7ab; min-width: 150px; }
  .own { background: #20241f; }
  .own code, .own pre { background: #111; padding: 1px 4px; border-radius: 3px; }
  .own pre { padding: 8px; overflow-x: auto; }
</style>
</head>
<body>
<main>
<h1>${esc(M.title)}</h1>
<div class="intro">${M.intro || ''}
<p>Each pair of clips plays muted and looping, both sides together: same frame size, ${FPS} frames a second, ${lengths.length ? lengths.map((x) => x + ' s').join(' or ') : M.frame.secs + ' s'}. Play and pause move both; the slider and the step buttons set both to the same frame; the speed menu slows both alike. Where one side is a still, the controls move the clip beside it.</p></div>
${shown.map((s) => {
  const f = s.frame;
  const still = s.stills.every(Boolean);
  return `<section class="slot" data-slot="${s.slot}" data-frames="${f.frames}" style="--ar: ${f.width} / ${f.height}; --w: ${f.width}px">
<h2>Pair ${s.slot}</h2>
<p class="cap">${esc(s.caption)}</p>
<div class="pair">
${['a', 'b'].map((x, i) => `<figure><figcaption>${'AB'[i]}</figcaption>${s.stills[i] ? `<img src="${s[x]}" alt="${'AB'[i]}">` : `<video src="${s[x]}" muted loop playsinline preload="auto"></video>`}</figure>`).join('\n')}
</div>
${still ? '' : `<div class="ctl"><button class="play">Play</button><button class="back" title="one frame back">&#9664; frame</button><button class="fwd" title="one frame on">frame &#9654;</button>
<input type="range" class="scrub" min="0" max="${f.frames - 1}" step="1" value="0"><span class="fr">frame 1 / ${f.frames}</span>
<select class="rate"><option value="1">1x</option><option value="0.5">0.5x</option><option value="0.25">0.25x</option></select></div>`}
</section>`;
}).join('\n')}
${M.own ? `<section class="slot own" data-slot="${shown.length + 1}">
<h2>Pair ${shown.length + 1}: your own view</h2>
<p class="cap">${esc(M.own.caption)}</p>
${M.own.html}
</section>` : ''}
</main>
<script>
const FPS = ${FPS};
for (const sec of document.querySelectorAll('section.slot')) {
  const vids = [...sec.querySelectorAll('video')];
  if (!vids.length) continue;
  const FRAMES = Number(sec.dataset.frames);
  const a = vids[0], b = vids[1] || null, all = vids;
  const play = sec.querySelector('.play'), scrub = sec.querySelector('.scrub'), fr = sec.querySelector('.fr'), rate = sec.querySelector('.rate');
  const frameOf = (t) => Math.min(FRAMES - 1, Math.floor(t * FPS + 1e-3));
  const show = () => { const f = frameOf(a.currentTime); scrub.value = f; fr.textContent = 'frame ' + (f + 1) + ' / ' + FRAMES + '  (' + (f / FPS).toFixed(2) + ' s)'; };
  const seek = (f) => { f = (f + FRAMES) % FRAMES; for (const v of all) v.pause(); play.textContent = 'Play'; const t = (f + 0.5) / FPS; for (const v of all) v.currentTime = t; show(); };
  play.onclick = () => {
    if (a.paused) { if (b) b.currentTime = a.currentTime; Promise.all(all.map((v) => v.play())).catch(() => {}); play.textContent = 'Pause'; }
    else { for (const v of all) v.pause(); if (b) b.currentTime = a.currentTime; play.textContent = 'Play'; }
  };
  sec.querySelector('.back').onclick = () => seek(frameOf(a.currentTime) - 1);
  sec.querySelector('.fwd').onclick = () => seek(frameOf(a.currentTime) + 1);
  scrub.oninput = () => seek(Number(scrub.value));
  rate.onchange = () => { for (const v of all) v.playbackRate = Number(rate.value); };
  // B follows A: a drift past half a frame is put back
  const keep = () => {
    if (b && !a.paused && Math.abs(b.currentTime - a.currentTime) > 0.5 / FPS) b.currentTime = a.currentTime;
    if (b && !a.paused && b.paused) b.play().catch(() => {});
    show();
    a.requestVideoFrameCallback ? a.requestVideoFrameCallback(keep) : requestAnimationFrame(keep);
  };
  a.requestVideoFrameCallback ? a.requestVideoFrameCallback(keep) : requestAnimationFrame(keep);
  a.addEventListener('loadeddata', () => seek(0), { once: true });
}
</script>
</body>
</html>
`;
if (/key\.json/.test(html)) throw new Error('the page names the key');
writeFileSync(join(next, 'index.html'), html);
rmSync(page, { recursive: true, force: true });
renameSync(next, page);
writeFileSync(join(gate, 'key.json'), JSON.stringify(key, null, 1) + '\n');
console.log(`page: ${relative(ROOT, join(page, 'index.html'))}, ${shown.length} pairs${M.own ? ' and your own view' : ''}; key: ${relative(ROOT, join(gate, 'key.json'))}`);
for (const s of key.slots) console.log(`  pair ${s.slot}: ${s.kind}${s.A ? `  A ${s.A.file} (${s.A.note})  B ${s.B.file} (${s.B.note})` : ''}`);
