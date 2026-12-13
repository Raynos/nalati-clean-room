#!/usr/bin/env node
// A quick look at a person's head without the game: the body is built as
// tools/bodies/make.mjs builds it and drawn here by a small rasteriser, lit
// about as the game lights a body (src/actors/body-material.ts: lit and shade
// with a soft join, the sky's fill, the eye's glint). For shaping a face in
// seconds; the boards (tools/bodies/faces.mjs) are shot in the game itself.
//
//   node tools/bodies/peek.mjs rider                       front, three-quarter, side
//   --out <file.png>     default the system's temporary folder, peek-<name>.png
//   --views 0,35,90      the head's turns, degrees (+ shows his left side)
//   --size 420           a view's width, px (its height is 1.25 times that)
//   --span 0.3           how much of him a view's height holds, m
//   --at 1.69            the height the lens looks at; --cx 0.03 and how far to his left of his middle
//   --sun -0.48,0.62,0.62  the way to the sun (the lens looks along -z)
//   --pose jaw=0.12,lid=0.8,lidLow=-0.2,smile=1,brow=0.004,look=0.3
//   --head               the head alone (faster)
//   --wire               draw the mesh's edges over it
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { Body } from './kit.mjs';
import { buildHead, faceOf, headBones } from './head.mjs';
import { parseArgs } from '../turntable/lib.mjs';

const a = parseArgs(process.argv.slice(2));
const name = a._[0] || 'rider';
const views = String(a.views || '0,35,90').split(',').map(Number);
const W = Number(a.size || 420), Hh = Math.round(W * 1.25);
const span = Number(a.span || 0.3);
const lookAt = Number(a.at || 1.69);
const lookX = Number(a.cx || 0);
const sunAt = String(a.sun || '-0.48,0.62,0.62').split(',').map(Number);
const pose = Object.fromEntries(String(a.pose || '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, Number(v)]; }));

let built;
if (a.head) {
  const F = faceOf(name);
  const b = (n, parent, head) => ({ name: n, parent, head });
  const SK = { name, bones: [b('root', null, [0, 0, 0]), b('chest', 'root', [0, 1.27, 0]), b('neck', 'chest', [0, 1.52, 0]), b('head', 'neck', [0, 1.6, 0.01]), ...headBones(F)] };
  const B = new Body(SK);
  const { LOOKS } = await import('./human.mjs');
  const t0 = Date.now();
  const head = buildHead(B, LOOKS[name], name, LOOKS[name].bulk);
  built = { model: B.finish(), skeleton: SK };
  console.log(`${name}: the head alone, ${JSON.stringify(head.counts)} triangles, ${Date.now() - t0} ms`);
} else {
  const { buildPerson } = await import('./human.mjs');
  const t0 = Date.now();
  built = buildPerson(name);
  console.log(`${name}: ${built.model.index.length / 3} triangles, ${built.skeleton.bones.length} bones, ${Date.now() - t0} ms`);
}
const { model, skeleton } = built;
const nV = model.position.length / 3;

// ---- the pose: each face bone turned or moved as the game does it (src/actors/figure.ts)
const bones = skeleton.bones;
const idx = new Map(bones.map((b, i) => [b.name, i]));
const P = Float32Array.from(model.position), Nn = Float32Array.from(model.normal);
{
  const moves = bones.map(() => null);
  const rotX = (bone, ang) => { if (idx.has(bone) && ang) moves[idx.get(bone)] = { rx: ang, h: bones[idx.get(bone)].head }; };
  const rotY = (bone, ax, ay) => { if (idx.has(bone) && (ax || ay)) moves[idx.get(bone)] = { rx: ax, ry: ay, h: bones[idx.get(bone)].head }; };
  const shift = (bone, d) => { if (idx.has(bone)) moves[idx.get(bone)] = { d }; };
  rotX('jaw', pose.jaw || 0);
  rotX('lid', pose.lid || 0);
  rotX('lidLow', pose.lidLow || 0);
  rotY('eyeL', pose.lookUp || 0, pose.look || 0);
  rotY('eyeR', pose.lookUp || 0, pose.look || 0);
  const sm = pose.smile || 0;
  if (sm) { shift('cornerL', [0.003 * sm, 0.0045 * sm, -0.002 * sm]); shift('cornerR', [-0.003 * sm, 0.0045 * sm, -0.002 * sm]); }
  if (pose.brow) { shift('browL', [0, pose.brow, 0]); shift('browR', [0, pose.brow, 0]); }
  const apply = (mv, x, y, z) => {
    if (mv.d) return [x + mv.d[0], y + mv.d[1], z + mv.d[2]];
    let px = x - mv.h[0], py = y - mv.h[1], pz = z - mv.h[2];
    if (mv.ry) { const c = Math.cos(mv.ry), s = Math.sin(mv.ry); [px, pz] = [px * c + pz * s, -px * s + pz * c]; }
    if (mv.rx) { const c = Math.cos(mv.rx), s = Math.sin(mv.rx); [py, pz] = [py * c - pz * s, py * s + pz * c]; }
    return [px + mv.h[0], py + mv.h[1], pz + mv.h[2]];
  };
  for (let v = 0; v < nV; v++) {
    let x = 0, y = 0, z = 0, any = false;
    const p = [model.position[v * 3], model.position[v * 3 + 1], model.position[v * 3 + 2]];
    for (let k = 0; k < 4; k++) {
      const w = model.weights[v * 4 + k];
      if (!w) continue;
      const mv = moves[model.joints[v * 4 + k]];
      const q = mv ? apply(mv, p[0], p[1], p[2]) : p;
      if (mv) any = true;
      x += q[0] * w; y += q[1] * w; z += q[2] * w;
    }
    if (any) { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; }
  }
}
for (let v = 0; v < nV; v++) {
  const l = Math.hypot(Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2]) || 1;
  Nn[v * 3] /= l; Nn[v * 3 + 1] /= l; Nn[v * 3 + 2] /= l;
}

// ---- the picture
const SS = 2;
const w = W * SS, h = Hh * SS;
const img = new Float32Array(views.length * W * Hh * 3);
const sm = (a0, b0, v) => { const t = Math.min(1, Math.max(0, (v - a0) / (b0 - a0))); return t * t * (3 - 2 * t); };
const SUN = (() => { const v = sunAt; const l = Math.hypot(...v); return v.map((c) => c / l); })();
const SUNC = [1.5, 1.38, 1.15], SKY = [0.36, 0.46, 0.62], GND = [0.22, 0.24, 0.14];
const mesh = String(a.mesh || '');
views.forEach((deg, vi) => {
  const yaw = (-deg * Math.PI) / 180; // the head turns; the lens and the light stay
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const col = new Float32Array(w * h * 3), depth = new Float32Array(w * h).fill(-1e9);
  // the ground of the picture: a soft grey-green, lighter above
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h; col[(y * w + x) * 3] = lerp(0.2, 0.12, t); col[(y * w + x) * 3 + 1] = lerp(0.26, 0.15, t); col[(y * w + x) * 3 + 2] = lerp(0.3, 0.12, t); }
  const dist = 2.2, f = h / span; // far enough that the picture is nearly flat; span metres fill the height
  const X = new Float32Array(nV), Y = new Float32Array(nV), Z = new Float32Array(nV);
  const NX = new Float32Array(nV), NY = new Float32Array(nV), NZ = new Float32Array(nV);
  for (let v = 0; v < nV; v++) {
    const x = P[v * 3], y = P[v * 3 + 1] - lookAt, z = P[v * 3 + 2] - 0.02;
    const rx = x * cy + z * sy - lookX, rz = -x * sy + z * cy;
    const k = dist / (dist - rz);
    X[v] = w / 2 + rx * f * k; Y[v] = h / 2 - y * f * k; Z[v] = rz;
    const nx = Nn[v * 3], nz = Nn[v * 3 + 2];
    NX[v] = nx * cy + nz * sy; NY[v] = Nn[v * 3 + 1]; NZ[v] = -nx * sy + nz * cy;
  }
  const I = model.index, C = model.color;
  for (let t = 0; t < I.length; t += 3) {
    const i0 = I[t], i1 = I[t + 1], i2 = I[t + 2];
    const x0 = X[i0], y0 = Y[i0], x1 = X[i1], y1 = Y[i1], x2 = X[i2], y2 = Y[i2];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-9) continue;
    const back = area > 0; // the picture's y runs down, so a face seen from its front winds the other way
    const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(w - 1, Math.ceil(Math.max(x0, x1, x2)));
    const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(h - 1, Math.ceil(Math.max(y0, y1, y2)));
    for (let py = miny; py <= maxy; py++) {
      for (let px = minx; px <= maxx; px++) {
        const sx = px + 0.5, sy2 = py + 0.5;
        const w0 = ((x1 - sx) * (y2 - sy2) - (x2 - sx) * (y1 - sy2)) / area;
        const w1 = ((x2 - sx) * (y0 - sy2) - (x0 - sx) * (y2 - sy2)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const z = Z[i0] * w0 + Z[i1] * w1 + Z[i2] * w2;
        const o = py * w + px;
        if (z <= depth[o]) continue;
        depth[o] = z;
        let nx = NX[i0] * w0 + NX[i1] * w1 + NX[i2] * w2, ny = NY[i0] * w0 + NY[i1] * w1 + NY[i2] * w2, nz = NZ[i0] * w0 + NZ[i1] * w1 + NZ[i2] * w2;
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        if (back) { nx = -nx; ny = -ny; nz = -nz; }
        const kind = C[i0 * 4 + 3] * w0 + C[i1 * 4 + 3] * w1 + C[i2 * 4 + 3] * w2;
        let r = C[i0 * 4] * w0 + C[i1 * 4] * w1 + C[i2 * 4] * w2, g = C[i0 * 4 + 1] * w0 + C[i1 * 4 + 1] * w1 + C[i2 * 4 + 1] * w2, b = C[i0 * 4 + 2] * w0 + C[i1 * 4 + 2] * w1 + C[i2 * 4 + 2] * w2;
        const isSkin = Math.abs(kind - 0.7) < 0.05, isEye = Math.abs(kind - 0.4) < 0.05, isHair = Math.abs(kind - 0.5) < 0.05, isDyed = Math.abs(kind - 0.3) < 0.05;
        if (isDyed) { const c = [0.03, 0.07, 0.16], tr = [0.68, 0.4, 0.04], sa = [0.39, 0.02, 0.01]; const m0 = r, m1 = g, m2 = b; r = c[0] * m0 + tr[0] * m1 + sa[0] * m2; g = c[1] * m0 + tr[1] * m1 + sa[1] * m2; b = c[2] * m0 + tr[2] * m1 + sa[2] * m2; }
        if (isHair) { nx *= 0.6; nz *= 0.6; ny = Math.abs(ny) * 0.68 + 0.44; const l2 = Math.hypot(nx, ny, nz); nx /= l2; ny /= l2; nz /= l2; }
        const ndl = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
        const lit = sm(-0.2, 0.44, ndl);
        const up = ny * 0.5 + 0.5;
        const sink = lerp(0.6, 1, sm(-0.9, 0.15, ny));
        const join = sm(-0.25, 0.1, ndl) * (1 - sm(0.1, 0.5, ndl)) * (isSkin ? 1 : 0);
        const rim = Math.pow(1 - Math.max(0, nz), 3);
        let cr = r * (lerp(GND[0], SKY[0], up) * sink + SUNC[0] * lit + SUNC[0] * 0.3 * join) + SKY[0] * rim * 0.2 * (1 - lit);
        let cg = g * (lerp(GND[1], SKY[1], up) * sink + SUNC[1] * lit + SUNC[1] * 0.07 * join) + SKY[1] * rim * 0.2 * (1 - lit);
        let cb = b * (lerp(GND[2], SKY[2], up) * sink + SUNC[2] * lit + SUNC[2] * 0.03 * join) + SKY[2] * rim * 0.2 * (1 - lit);
        if (isEye) {
          // the lid's shade on the ball, the sky in it, and the sun's own point
          const shade = lerp(1, 0.5, sm(0.0, 0.55, ny));
          cr *= shade; cg *= shade; cb *= shade;
          const rx = -2 * nz * nx, ry = -2 * nz * ny, rz = 1 - 2 * nz * nz; // the lens's line thrown back off the ball
          const skyK = sm(0.12, 0.6, ry) * (0.1 + 0.5 * Math.pow(1 - Math.max(0, nz), 3));
          const hx = SUN[0] * 0.75, hy = SUN[1] * 0.75 + 0.55, hz = SUN[2] * 0.75 + 0.3, hl = Math.hypot(hx, hy, hz);
          const glint = Math.pow(Math.max(0, (rx * hx + ry * hy + rz * hz) / hl), 90);
          cr += SKY[0] * skyK * 1.4 + glint * 2.2; cg += SKY[1] * skyK * 1.4 + glint * 2.2; cb += SKY[2] * skyK * 1.4 + glint * 2.2;
        }
        col[o * 3] = cr; col[o * 3 + 1] = cg; col[o * 3 + 2] = cb;
      }
    }
  }
  if (a.wire) {
    const line = (x0, y0, z0, x1, y1, z1) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let k = 0; k <= n; k++) {
        const t = k / (n || 1), x = Math.round(lerp(x0, x1, t)), y = Math.round(lerp(y0, y1, t)), z = lerp(z0, z1, t);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const o = y * w + x;
        if (z < depth[o] - 0.0015) continue;
        col[o * 3] *= 0.45; col[o * 3 + 1] *= 0.45; col[o * 3 + 2] *= 0.45;
      }
    };
    for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const i0 = I[t + e], i1 = I[t + ((e + 1) % 3)]; line(X[i0], Y[i0], Z[i0], X[i1], Y[i1], Z[i1]); }
  }
  // down to the view's size
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let s = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) s += col[((y * SS + j) * w + x * SS + i) * 3 + c];
    img[((vi * Hh + y) * W + x) * 3 + c] = s / (SS * SS);
  }
});
function lerp(a0, b0, t) { return a0 + (b0 - a0) * t; }

// ---- a PNG: the views side by side
const TW = W * views.length;
const raw = Buffer.alloc((TW * 3 + 1) * Hh);
const tone = (v) => { const x = Math.max(0, v); const m = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return Math.round(255 * Math.pow(Math.min(1, Math.max(0, m)), 1 / 2.2)); };
for (let y = 0; y < Hh; y++) {
  raw[y * (TW * 3 + 1)] = 0;
  for (let vi = 0; vi < views.length; vi++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) raw[y * (TW * 3 + 1) + 1 + (vi * W + x) * 3 + c] = tone(img[((vi * Hh + y) * W + x) * 3 + c] * 0.8);
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(TW, 0); ihdr.writeUInt32BE(Hh, 4); ihdr[8] = 8; ihdr[9] = 2;
const out = a.out || join(tmpdir(), `peek-${name}.png`);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
console.log(out);
