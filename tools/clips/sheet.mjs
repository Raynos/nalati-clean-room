// The clips' contact sheet (order 1.9): a row a clip, five frames across its
// ten seconds and the frame its event fired, outlined, with the clip's id, its
// event, the frame it fired and its length by ffprobe. Drawn into raw RGB with
// the media kit's 5 x 7 font (tools/media/qa.mjs) and written by ffmpeg, so
// it needs no browser and no image library.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

// a 5 x 7 font (descenders on an eighth row), one glyph per printable ASCII character, five column bytes each (qa.mjs)
const FONT = ('0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649552250 0005030000 001c224100 0041221c00 '
  + '082a1c2a08 08083e0808 0050300000 0808080808 0060600000 2010080402 3e5149453e 00427f4000 4261514946 2141454b31 '
  + '1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 0036360000 0056360000 0008142241 1414141414 '
  + '4122140800 0201510906 324979413e 7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090101 3e41415132 '
  + '7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f0204027f 7f0408107f 3e4141413e 7f09090906 3e4151215e '
  + '7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 7f2018207f 6314081463 0304780403 6151494543 00007f4141 '
  + '0204081020 41417f0000 0402010204 4040404040 0001020400 2054545478 7f48444438 3844444420 384444487f 3854545418 '
  + '087e090102 18a4a4a47c 7f08040478 00447d4000 4080847d00 007f102844 00417f4000 7c04180478 7c08040478 3844444438 '
  + 'fc14141408 08141414fc 7c08040408 4854545420 043f444020 3c4040207c 1c2040201c 3c4030403c 4428102844 1ca0a0a07c '
  + '4464544c44 0008364100 00007f0000 0041360800 0804081008').split(' ');
const S = 2, CW = 6 * S, LH = 8 * S + 4;
const WHITE = [232, 232, 232], GREY = [150, 150, 150], GREEN = [90, 200, 110], RED = [235, 60, 60], AMBER = [245, 170, 30], BG = [24, 24, 26];

function text(img, W, H, x, y, s, col) {
  for (const ch of s) {
    const g = FONT[ch.charCodeAt(0) - 32] || FONT[31];
    for (let cx = 0; cx < 5; cx++) {
      const bits = parseInt(g.slice(cx * 2, cx * 2 + 2), 16);
      for (let cy = 0; cy < 8; cy++) if (bits & (1 << cy)) {
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
          const px = x + cx * S + dx, py = y + cy * S + dy;
          if (px >= 0 && py >= 0 && px < W && py < H) { const o = (py * W + px) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; }
        }
      }
    }
    x += CW;
  }
}
function rect(img, W, H, x, y, w, h, col) {
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++) for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) {
    const o = (yy * W + xx) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2];
  }
}
/** a JPEG frame scaled to w x h, as raw RGB; null when it cannot be read */
function decode(file, w, h) {
  if (!existsSync(file)) return null;
  try {
    const out = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-frames:v', '1', '-vf', `scale=${w}:${h}:flags=area,format=rgb24`, '-f', 'rawvideo', 'pipe:1'], { maxBuffer: 64 << 20 });
    return out.length === w * h * 3 ? out : null;
  } catch { return null; }
}

/** results: clips.mjs's results (with .frames, the folder of 30 fps JPEGs); list: clips.json */
export async function contactSheet(file, title, results, list) {
  const [vw, vh] = list.size;
  const th = 340, tw = Math.round((th * vw) / vh);
  const per = 60 / list.fps, shots = Math.round(list.secs * list.fps);
  const marks = [0, 0.25, 0.5, 0.75, 1].map((q) => Math.min(shots - 1, Math.round(q * (shots - 1))));
  const GAP = 10, PAD = 18, HEAD = 44, ROWHEAD = 2 * LH + 6, LABEL = LH + 6;
  const W = PAD * 2 + 6 * tw + 5 * GAP + GAP * 2;
  const rowH = ROWHEAD + th + LABEL + 14;
  const H = HEAD + results.length * rowH + PAD;
  const img = Buffer.alloc(W * H * 3);
  for (let i = 0; i < img.length; i += 3) { img[i] = BG[0]; img[i + 1] = BG[1]; img[i + 2] = BG[2]; }
  text(img, W, H, PAD, 14, title, WHITE);
  results.forEach((r, n) => {
    const y = HEAD + n * rowH;
    const col = r.ok ? GREEN : RED;
    text(img, W, H, PAD, y, `${r.ok ? 'pass' : 'FAIL'}  ${r.id} (${r.fixture}): ${r.title}`, col);
    const ev = `${r.event.event} ${Object.values(r.event.match || {}).join(' ')}`;
    const line = r.fired ? `${ev} fired at frame ${r.fired.frame} of 600 (${r.fired.secs.toFixed(2)} s)` : `${ev}: not fired`;
    text(img, W, H, PAD, y + LH, line + (r.probe ? `   ffprobe ${r.probe.duration.toFixed(3)} s` : ''), r.fired ? GREY : RED);
    const ty = y + ROWHEAD;
    const cells = marks.map((i) => ({ i, label: `${((i * per) / 60).toFixed(1)} s` }));
    if (r.fired) cells.push({ i: Math.min(shots - 1, r.fired.video), label: `event ${r.fired.secs.toFixed(2)} s`, mark: true });
    cells.forEach((c, k) => {
      const x = PAD + k * (tw + GAP) + (c.mark ? GAP * 2 : 0);
      if (c.mark) rect(img, W, H, x - 4, ty - 4, tw + 8, th + 8, AMBER);
      const px = r.frames ? decode(join(r.frames, String(c.i).padStart(4, '0') + '.jpg'), tw, th) : null;
      if (px) for (let yy = 0; yy < th; yy++) px.copy(img, ((ty + yy) * W + x) * 3, yy * tw * 3, (yy + 1) * tw * 3);
      else rect(img, W, H, x, ty, tw, th, [70, 0, 0]);
      text(img, W, H, x, ty + th + 8, c.label, c.mark ? AMBER : GREY);
    });
  });
  mkdirSync(dirname(file), { recursive: true });
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', 'pipe:0', '-q:v', '3', file], { input: img });
  return file;
}
