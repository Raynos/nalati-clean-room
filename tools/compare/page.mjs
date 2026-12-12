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
//
// Every side is encoded the same way: the manifest's frame size (letterboxed
// to fit, never stretched), its frame rate, its length, muted, H.264. So a
// pair matches in size, speed and length, and the encoding gives nothing away.
// A still is scaled the same way to a JPEG. The order of the pairs and which
// side of each pair is A are drawn from the manifest's seed, so the same
// manifest makes the same page. File names are hashes of the seed, the slot,
// the side and the source, so they tell nothing without the key.
//
// The manifest (see tools/compare/reviews/):
//   { "review": "<id>", "title": "...", "seed": <n>,
//     "frame": { "width": 960, "height": 540, "fps": 24, "secs": 8 },
//     "intro": "<html shown above the pairs>",
//     "pairs": [ { "kind": "comparison" | "identical" | "planted",
//                  "caption": "<what both sides show, said the same for any kind>",
//                  "sides": [ { "src": "<path>", "ref": true|false, "from": <s>, "note": "<for the key>" },
//                             { ... } ] }, ... ],
//     "own": { "caption": "...", "html": "<the reviewer's own view: how to get it>" } }
// A side with "same": 0 is the same footage as side 0 of its pair: one
// encode, written twice under two names (the identical pair).
// Paths may start with ~/ (the reference pack) or be relative to the repo.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const ROOT = resolve(opt('root', join(HERE, '../..')));
const manifestPath = args[0];
if (!manifestPath) { console.error('usage: page.mjs <manifest.json> [--root <repo>]'); process.exit(2); }
const M = JSON.parse(readFileSync(manifestPath, 'utf8'));
const { width: W, height: H, fps: FPS, secs: SECS } = M.frame;
const FRAMES = Math.round(SECS * FPS);
const path = (p) => (p.startsWith('~/') ? join(homedir(), p.slice(2)) : resolve(ROOT, p));
const STILL = new Set(['.jpg', '.jpeg', '.png', '.webp']);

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
rmSync(page, { recursive: true, force: true });
mkdirSync(join(page, 'media'), { recursive: true });

const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const fit = `scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1`;
/** encode one side to `out`: the page's size, rate and length, muted */
function encode(side, out) {
  const src = path(side.src);
  if (!existsSync(src)) throw new Error('no such file: ' + side.src);
  if (STILL.has(extname(src).toLowerCase())) {
    ff(['-i', src, '-vf', fit, '-q:v', '3', '-frames:v', '1', out]);
    return;
  }
  ff(['-ss', String(side.from || 0), '-t', String(SECS), '-i', src, '-vf', `${fit},fps=${FPS},format=yuv420p`,
    '-frames:v', String(FRAMES), '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-g', String(FPS),
    '-an', '-map_metadata', '-1', '-movflags', '+faststart', out]);
  const n = Number(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', out]).toString().trim().replace(/,$/, ''));
  if (n !== FRAMES) throw new Error(`${side.src}: ${n} frames after encoding, wanted ${FRAMES} (is it ${SECS} s long from ${side.from || 0} s?)`);
}

const slots = shuffle(M.pairs.map((p, i) => ({ ...p, index: i })));
const key = { review: M.review, seed: M.seed, generated: new Date().toISOString(), manifest: relative(ROOT, resolve(manifestPath)), frame: M.frame, slots: [] };
const shown = [];
const tmp = join(gate, '.encode');
mkdirSync(tmp, { recursive: true });
slots.forEach((p, k) => {
  const slot = k + 1;
  const swap = rand() < 0.5;
  const order = swap ? [1, 0] : [0, 1];
  const encoded = [];
  // encode each side once (a side "same" as another reuses its encode)
  p.sides.forEach((s, i) => {
    if (s.same !== undefined) return;
    const ext = STILL.has(extname(path(s.src)).toLowerCase()) ? '.jpg' : '.mp4';
    const f = join(tmp, `${slot}-${i}${ext}`);
    encode(s, f);
    encoded[i] = { file: f, ext };
  });
  p.sides.forEach((s, i) => { if (s.same !== undefined) encoded[i] = encoded[s.same]; });
  const sides = order.map((i, pos) => {
    const s = p.sides[i];
    const label = 'AB'[pos];
    const name = createHash('sha256').update(`${M.seed}|${M.review}|${slot}|${label}|${s.src}|${s.from || 0}`).digest('hex').slice(0, 16) + encoded[i].ext;
    const dir = s.ref ? 'refs' : 'media';
    mkdirSync(join(page, dir), { recursive: true });
    // a clip is remuxed (not re-encoded) with a comment of its own, so no two
    // files are byte for byte the same, not even the two sides of one footage
    if (encoded[i].ext === '.mp4') ff(['-i', encoded[i].file, '-c', 'copy', '-map_metadata', '-1', '-metadata', `comment=${name.repeat(1 + Math.floor(rand() * 3)).slice(0, 8 + Math.floor(rand() * 32))}`, '-movflags', '+faststart', join(page, dir, name)]);
    else copyFileSync(encoded[i].file, join(page, dir, name));
    return { label, file: `${dir}/${name}`, src: s.src, from: s.from || 0, ref: !!s.ref, note: s.note || '', same: s.same !== undefined ? `side ${s.same} of the manifest's pair` : undefined, still: encoded[i].ext === '.jpg' };
  });
  key.slots.push({ slot, kind: p.kind, caption: p.caption, manifestPair: p.index, A: sides[0], B: sides[1] });
  shown.push({ slot, caption: p.caption, a: sides[0].file, b: sides[1].file, still: sides[0].still && sides[1].still });
});
rmSync(tmp, { recursive: true, force: true });
if (M.own) key.slots.push({ slot: shown.length + 1, kind: 'own', caption: M.own.caption });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(M.title)}</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; background: #15171a; color: #e6e2da; font: 15px/1.45 system-ui, sans-serif; }
  main { max-width: ${W * 2 + 60}px; margin: 0 auto; padding: 20px; }
  h1 { font-size: 20px; margin: 0 0 6px; }
  h2 { font-size: 16px; margin: 0 0 4px; }
  .intro { color: #bdb7ab; max-width: 900px; }
  section { margin: 28px 0; padding: 14px; background: #1d2024; border-radius: 6px; }
  .cap { color: #bdb7ab; margin: 0 0 10px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  figure { margin: 0; }
  figcaption { font-weight: 600; margin-bottom: 4px; }
  video, img { display: block; width: 100%; aspect-ratio: ${W} / ${H}; background: #000; }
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
<p>Each pair plays muted and looping, both sides together: same frame size, ${FPS} frames a second, ${SECS} s. Play and pause move both; the slider and the step buttons set both to the same frame; the speed menu slows both alike.</p></div>
${shown.map((s) => `<section class="slot" data-slot="${s.slot}">
<h2>Pair ${s.slot}</h2>
<p class="cap">${esc(s.caption)}</p>
<div class="pair">
${['a', 'b'].map((x, i) => `<figure><figcaption>${'AB'[i]}</figcaption>${s.still ? `<img src="${s[x]}" alt="${'AB'[i]}">` : `<video src="${s[x]}" muted loop playsinline preload="auto"></video>`}</figure>`).join('\n')}
</div>
${s.still ? '' : `<div class="ctl"><button class="play">Play</button><button class="back" title="one frame back">&#9664; frame</button><button class="fwd" title="one frame on">frame &#9654;</button>
<input type="range" class="scrub" min="0" max="${FRAMES - 1}" step="1" value="0"><span class="fr">frame 1 / ${FRAMES}</span>
<select class="rate"><option value="1">1x</option><option value="0.5">0.5x</option><option value="0.25">0.25x</option></select></div>`}
</section>`).join('\n')}
${M.own ? `<section class="slot own" data-slot="${shown.length + 1}">
<h2>Pair ${shown.length + 1}: your own view</h2>
<p class="cap">${esc(M.own.caption)}</p>
${M.own.html}
</section>` : ''}
</main>
<script>
const FPS = ${FPS}, FRAMES = ${FRAMES};
for (const sec of document.querySelectorAll('section.slot')) {
  const [a, b] = sec.querySelectorAll('video');
  if (!a) continue;
  const play = sec.querySelector('.play'), scrub = sec.querySelector('.scrub'), fr = sec.querySelector('.fr'), rate = sec.querySelector('.rate');
  const frameOf = (t) => Math.min(FRAMES - 1, Math.floor(t * FPS + 1e-3));
  const show = () => { const f = frameOf(a.currentTime); scrub.value = f; fr.textContent = 'frame ' + (f + 1) + ' / ' + FRAMES + '  (' + (f / FPS).toFixed(2) + ' s)'; };
  const seek = (f) => { f = (f + FRAMES) % FRAMES; a.pause(); b.pause(); play.textContent = 'Play'; const t = (f + 0.5) / FPS; a.currentTime = t; b.currentTime = t; show(); };
  play.onclick = () => {
    if (a.paused) { b.currentTime = a.currentTime; Promise.all([a.play(), b.play()]).catch(() => {}); play.textContent = 'Pause'; }
    else { a.pause(); b.pause(); b.currentTime = a.currentTime; play.textContent = 'Play'; }
  };
  sec.querySelector('.back').onclick = () => seek(frameOf(a.currentTime) - 1);
  sec.querySelector('.fwd').onclick = () => seek(frameOf(a.currentTime) + 1);
  scrub.oninput = () => seek(Number(scrub.value));
  rate.onchange = () => { a.playbackRate = b.playbackRate = Number(rate.value); };
  // B follows A: a drift past half a frame is put back
  const keep = () => {
    if (!a.paused && Math.abs(b.currentTime - a.currentTime) > 0.5 / FPS) b.currentTime = a.currentTime;
    if (!a.paused && b.paused) b.play().catch(() => {});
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
writeFileSync(join(page, 'index.html'), html);
writeFileSync(join(gate, 'key.json'), JSON.stringify(key, null, 1) + '\n');
console.log(`page: ${relative(ROOT, join(page, 'index.html'))}, ${shown.length} pairs${M.own ? ' and your own view' : ''}; key: ${relative(ROOT, join(gate, 'key.json'))}`);
for (const s of key.slots) console.log(`  pair ${s.slot}: ${s.kind}${s.A ? `  A ${s.A.file} (${s.A.note})  B ${s.B.file} (${s.B.note})` : ''}`);
