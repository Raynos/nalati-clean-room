// Debug: top-down map of the baked zone -> PNG. Usage: node tools/mapdebug.ts out.png
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { getZone, newSurface, ROADS, POIS, HALF, WATER_Y } from '../src/world/layout.ts';

const t0 = performance.now();
const zone = getZone();
console.log('bake ms', (performance.now() - t0).toFixed(0), 'minY', zone.minY.toFixed(1), 'maxY', zone.maxY.toFixed(1));
const S = 1000; // 0.5 m per pixel
const img = new Uint8Array(S * S * 3);
const s = newSurface();
const n = { x: 0, y: 0, z: 0 };
for (let j = 0; j < S; j++) {
  for (let i = 0; i < S; i++) {
    const x = -HALF + (i + 0.5) * (500 / S);
    const z = -HALF + (j + 0.5) * (500 / S);
    const h = zone.heightAt(x, z);
    zone.surfaceAt(x, z, s);
    zone.normalAt(x, z, n);
    const light = Math.max(0, n.x * 0.5 + n.y * 0.6 + n.z * 0.45) * 1.25 + 0.15;
    let r = 110, g = 160, b = 70;
    const mix = (R: number, G: number, B: number, k: number) => { r += (R - r) * k; g += (G - g) * k; b += (B - b) * k; };
    mix(90, 150, 95, s.alpine);
    mix(170, 165, 80, s.tall);
    mix(30, 70, 50, s.forest);
    mix(220, 130, 200, s.flower * 0.8);
    mix(150, 130, 100, s.mound * 0.4);
    mix(190, 185, 175, s.gravel);
    mix(130, 125, 135, s.rock);
    mix(245, 248, 255, s.snow);
    mix(170, 140, 100, s.pad);
    mix(200, 170, 120, s.road);
    if (zone.waterDepthAt(x, z) > 0) { r = 60; g = 150; b = 190; }
    const c = Math.floor(h / 10);
    const edge = Math.floor(zone.heightAt(x + 0.5, z) / 10) !== c || Math.floor(zone.heightAt(x, z + 0.5) / 10) !== c;
    const k = edge ? 0.6 : 1;
    const o = (j * S + i) * 3;
    img[o] = Math.min(255, r * light * k); img[o + 1] = Math.min(255, g * light * k); img[o + 2] = Math.min(255, b * light * k);
  }
}
for (const p of POIS) {
  const px = Math.round((p.x + HALF) * (S / 500)), pz = Math.round((p.z + HALF) * (S / 500));
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const X = px + dx, Y = pz + dy; if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
    const o = (Y * S + X) * 3; img[o] = 255; img[o + 1] = 40; img[o + 2] = 40;
  }
}
// slope stats along roads
for (const r of ROADS) {
  let maxG = 0;
  for (let i = 1; i < r.pts.length; i++) {
    const d = Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].z - r.pts[i - 1].z);
    maxG = Math.max(maxG, Math.abs(r.y[i] - r.y[i - 1]) / d);
  }
  console.log(r.id.padEnd(8), 'y0', r.y[0].toFixed(1), 'y1', r.y[r.y.length - 1].toFixed(1), 'maxGrade', (Math.atan(maxG) * 57.3).toFixed(0) + 'deg');
}
for (const id of ['camp', 'crossroads', 'sky_grasslands', 'glacier_lake', 'great_mound', 'eagle_hut', 'riders_ridge', 'leopard_crags', 'gate_north', 'gate_south', 'gate_east', 'gate_west', 'wolf_den', 'eagle_rock', 'storm_ground', 'waterfall']) {
  const p = POIS.find((q) => q.id === id)!;
  console.log(id.padEnd(16), zone.heightAt(p.x, p.z).toFixed(1), 'slope', (zone.slopeAt(p.x, p.z) * 57.3).toFixed(0));
}
// slope histogram in zone
const bins = [0, 0, 0, 0, 0, 0];
for (let z = -248; z < 248; z += 4) for (let x = -248; x < 248; x += 4) { const sl = zone.slopeAt(x, z) * 57.3; bins[Math.min(5, Math.floor(sl / 12))]++; }
console.log('slope bins 0-12,12-24,24-36,36-48,48-60,60+', bins.map((b) => ((b / (124 * 124)) * 100).toFixed(0) + '%').join(' '));

function crc32(buf: Uint8Array): number { let c, crc = ~0; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(type: string, data: Uint8Array): Uint8Array { const out = new Uint8Array(12 + data.length); const dv = new DataView(out.buffer); dv.setUint32(0, data.length); out.set([...type].map((c) => c.charCodeAt(0)), 4); out.set(data, 8); dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length))); return out; }
const rawRows = new Uint8Array(S * (S * 3 + 1));
for (let j = 0; j < S; j++) { rawRows[j * (S * 3 + 1)] = 0; rawRows.set(img.subarray(j * S * 3, (j + 1) * S * 3), j * (S * 3 + 1) + 1); }
const ihdr = new Uint8Array(13); const dv = new DataView(ihdr.buffer); dv.setUint32(0, S); dv.setUint32(4, S); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rawRows)), chunk('IEND', new Uint8Array(0))]);
writeFileSync(process.argv[2] ?? 'map.png', png);
