// Water: the braided glacial river, the stream down Snow Lotus Valley with its
// waterfall, the cirque lake and the plateau tarn. One shader; depth comes from
// the terrain height texture so shallows, foam lines and gravel bars are free.

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_HEIGHT, globalUniforms } from '../gfx/globals.ts';
import { HAND_FRAG, HAND_WATER } from '../gfx/hand.ts';
import { LAKE, LAKE_Y, STREAM, TARN, WATER_Y, type Zone } from './layout.ts';

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec2 vFlow;
varying float vAlong;
varying float vAcross;
attribute vec3 aFlow; // xz flow direction, y distance along (the fall: x across -1..1, y metres fallen, z 0 at the lip to 1 at the foot)
attribute float aAcross; // the stream ribbon only: metres across it from its middle (the hand's strokes are laid by it)
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vFlow = aFlow.xz;
  vAlong = aFlow.y;
  vAcross = aAcross;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_HEIGHT}
${HAND_FRAG}
varying vec3 vWorld;
varying vec2 vFlow;
varying float vAlong;
varying float vAcross;
uniform float uMode;   // 0 still/level plane (depth from terrain), 1 ribbon (stream), 2 waterfall sheet
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform float uSpeed;
uniform vec3 uBasin;   // still water only: centre x, z and radius of the basin it lies in (radius 0: unbounded)

void main() {
  vec2 xz = vWorld.xz;
  float depth = 1.0;
  if (uMode < 0.5) {
    depth = vWorld.y - terrainHeight(xz);
    if (depth < 0.0) discard;
    // past the lip of its bowl the hill falls away under the plane: no water hangs in the air there
    if (uBasin.z > 0.0 && distance(xz, uBasin.xy) > uBasin.z) discard;
  }
  vec2 flow = normalize(vFlow + 1e-4);
  vec2 perp = vec2(-flow.y, flow.x);
  // coordinates that travel downstream
  vec2 fc = vec2(dot(xz, flow), dot(xz, perp));
  float t = uTime * uSpeed;
  vec3 V = normalize(uCamPos - vWorld);
  float dist = length(uCamPos - vWorld);

  if (uMode > 1.5) {
    // falling water: a veil of white strands over blue shadow, each layer dropping at its own pace,
    // thin and frayed at its edges, torn open where the rock shows through, boiling white where it strikes
    float u = vFlow.x;
    float down = vFlow.y;
    float v = vAlong;
    float a = texture2D(uNoiseTex, vec2(u * 0.9 + 0.13, (v - uTime * 7.0) * 0.013)).b;
    float b = texture2D(uNoiseTex, vec2(u * 2.1 + 0.37, (v - uTime * 10.5) * 0.021)).g;
    float c = texture2D(uNoiseTex, vec2(u * 0.33 + 0.6, (v - uTime * 4.5) * 0.008)).r;
    float w = a * 0.45 + b * 0.35 + c * 0.3;
    float strike = smoothstep(0.78, 1.0, down);
    float body = smoothstep(0.36, 0.6, w + strike * 0.3);
    vec3 col = mix(hex(104., 156., 208.), hex(250., 252., 255.), body);
    float sh = cloudShadow(vWorld);
    col *= uAmbSky * 0.95 + uSunColor * 0.6 * sh * saturate(uSunDir.y * 2.0 + 0.2);
    float fray = 1.0 - smoothstep(0.5, 1.0, abs(u) + (b - 0.5) * 0.5 + (c - 0.5) * 0.3);
    float alpha = fray * smoothstep(0.3, 0.52, w + 0.14 + strike * 0.3 + (1.0 - smoothstep(0.0, 0.12, down)) * 0.3);
    alpha *= smoothstep(0.0, 0.03, down) * (1.0 - smoothstep(0.96, 1.0, down));
    gl_FragColor = vec4(applyHaze(col, vWorld), alpha * 0.96);
    return;
  }
${HAND_WATER}
  // ripples: two scrolling layers of the mottling noise, stretched along the flow
  vec2 uv1 = fc * vec2(0.05, 0.09) - vec2(t * 0.2, 0.0);
  vec2 uv2 = fc * vec2(0.13, 0.19) - vec2(t * 0.36, t * 0.03) + 0.4;
  float e = 0.012;
  float h1 = texture2D(uNoiseTex, uv1).g + texture2D(uNoiseTex, uv2).g * 0.6;
  float hx = texture2D(uNoiseTex, uv1 + vec2(e, 0.0)).g + texture2D(uNoiseTex, uv2 + vec2(e, 0.0)).g * 0.6 - h1;
  float hz = texture2D(uNoiseTex, uv1 + vec2(0.0, e)).g + texture2D(uNoiseTex, uv2 + vec2(0.0, e)).g * 0.6 - h1;
  float chop = mix(0.4, 1.3, saturate(uSpeed * 0.5)) * (1.0 - smoothstep(40.0, 220.0, dist) * 0.75);
  vec3 N = normalize(vec3(-(hx * flow.x + hz * perp.x) * chop * 9.0, 1.0, -(hx * flow.y + hz * perp.y) * chop * 9.0));

  // body colour: milky glacier turquoise in the shallows, deep teal in the channel
  float dk = 1.0 - exp(-max(depth, 0.0) * 1.35);
  vec3 body = mix(uShallow, uDeep, dk);
  float sh = cloudShadow(vWorld);
  vec3 lightCol = uAmbSky * 0.85 + uSunColor * 0.5 * sh * saturate(uSunDir.y * 2.0 + 0.2);
  vec3 col = body * lightCol;

  // sky in the surface
  float fres = pow(1.0 - saturate(dot(N, V)), 4.0);
  vec3 R = reflect(-V, N);
  vec3 skyCol = mix(uFogColor, uAmbSky * 1.6, saturate(R.y * 1.4));
  skyCol = mix(skyCol, uFogSun, pow(saturate(dot(R, uSunDir)), 6.0) * 0.6);
  col = mix(col, skyCol, saturate(fres * 0.7 + 0.03));

  // sun glitter: hard, bright dabs
  vec3 H = normalize(V + uSunDir);
  float sp = pow(saturate(dot(N, H)), 220.0);
  float glit = smoothstep(0.55, 0.9, texture2D(uNoiseTex, uv2 * 2.3 + t * 0.2).a);
  col += uSunColor * (sp * 4.0 + sp * glit * 10.0) * sh;

  // foam: at the gravel's edge, and in ropes on the fast water
  float edge = 1.0 - smoothstep(0.0, 0.22, depth);
  float ropes = smoothstep(0.62, 0.86, texture2D(uNoiseTex, fc * vec2(0.05, 0.4) - vec2(t * 0.5, 0.0)).b * 0.7 + h1 * 0.28) * saturate(uSpeed - 0.4);
  float foamN = texture2D(uNoiseTex, fc * 0.45 - vec2(t * 0.4, 0.0)).g;
  float foam = saturate(edge * smoothstep(0.25, 0.6, foamN + edge * 0.5) + ropes * 0.55 * (1.0 - dk * 0.5));
  if (uMode > 0.5) foam = saturate(ropes * 0.9 + smoothstep(0.55, 0.8, foamN) * 0.35);
  col = mix(col, vec3(0.96, 0.98, 1.0) * (uAmbSky * 0.9 + uSunColor * 0.6 * sh), foam);

  col += vec3(0.75, 0.82, 1.0) * uWeather.y * 0.8;
  float alpha = uMode > 0.5 ? 0.92 : saturate(smoothstep(0.0, 0.3, depth) * 0.72 + dk * 0.3 + fres * 0.4 + foam);
  gl_FragColor = vec4(applyHaze(col, vWorld), alpha);
}`;

function waterMaterial(mode: number, speed: number, shallow: number, deep: number, basin: { x: number; z: number; r: number } | null = null): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...globalUniforms(),
      uMode: { value: mode },
      uSpeed: { value: speed },
      uShallow: { value: new THREE.Color(shallow) },
      uDeep: { value: new THREE.Color(deep) },
      uBasin: { value: basin ? new THREE.Vector3(basin.x, basin.z, basin.r) : new THREE.Vector3(0, 0, 0) },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function plane(x0: number, x1: number, z0: number, z1: number, y: number, flowX: number, flowZ: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1]), 3));
  g.setAttribute('aFlow', new THREE.BufferAttribute(new Float32Array([flowX, 0, flowZ, flowX, 0, flowZ, flowX, 0, flowZ, flowX, 0, flowZ]), 3));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  return g;
}

/** How fast the fall's arc drops: metres down per metre out, squared (0.3 carries it 9 m out over a 24 m drop). */
const FALL_ARC = 0.3;

export interface WaterBuild {
  group: THREE.Group;
  /** World position of the foot of the waterfall (for mist and sound). */
  fallFoot: THREE.Vector3;
  fallTop: THREE.Vector3;
}

export function buildWater(zone: Zone): WaterBuild {
  const group = new THREE.Group();

  // river: one level sheet, the terrain carves the braids out of it
  const river = new THREE.Mesh(plane(-1500, 1500, 96, 262, WATER_Y, 1, 0.08), waterMaterial(0, 1.0, 0x9be0d0, 0x2c9aa8));
  river.renderOrder = 5;
  group.add(river);

  const lake = new THREE.Mesh(plane(LAKE.x - 48, LAKE.x + 48, LAKE.z - 48, LAKE.z + 48, LAKE_Y, 0.4, 0.3), waterMaterial(0, 0.18, 0x7fd6d8, 0x14608c, { x: LAKE.x, z: LAKE.z, r: LAKE.r + 9 }));
  lake.renderOrder = 5;
  group.add(lake);
  const tarn = new THREE.Mesh(plane(TARN.x - 20, TARN.x + 20, TARN.z - 20, TARN.z + 20, TARN.y, 0.3, 0.4), waterMaterial(0, 0.12, 0x86c8d8, 0x1c5a8a, { x: TARN.x, z: TARN.z, r: TARN.r - 0.5 }));
  tarn.renderOrder = 5;
  group.add(tarn);

  // stream ribbon
  const pts = STREAM;
  const n = pts.length;
  const pos: number[] = [];
  const flow: number[] = [];
  const across: number[] = [];
  const idx: number[] = [];
  let along = 0;
  let count = 0;
  const ys: number[] = [];
  for (let i = 0; i < n; i++) ys.push(zone.heightAt(pts[i].x, pts[i].z) + 0.5);
  // water never runs uphill
  for (let i = 1; i < n; i++) ys[i] = Math.min(ys[i], ys[i - 1] - 0.002);
  // the fall: the steepest step of the bed and every point of the same plunge either side of it
  let steep = 1;
  for (let i = 2; i < n && pts[i].z < 150; i++) if (ys[i - 1] - ys[i] > ys[steep - 1] - ys[steep]) steep = i;
  let lip = steep - 1;
  let foot = steep;
  while (lip > 0 && ys[lip - 1] - ys[lip] > 1) lip--;
  while (foot < n - 1 && ys[foot] - ys[foot + 1] > 1) foot++;
  const fallTop = new THREE.Vector3(pts[lip].x, ys[lip], pts[lip].z);
  // the water leaves the lip along the line of the bed below the plunge and comes down where its arc meets the
  // ground: the ribbon picks it up again at the first point past that
  const far = pts[Math.min(n - 1, foot + 3)];
  const fl = Math.hypot(far.x - fallTop.x, far.z - fallTop.z) || 1;
  const fdx = (far.x - fallTop.x) / fl;
  const fdz = (far.z - fallTop.z) / fl;
  let land = 2;
  while (land < 30 && fallTop.y - FALL_ARC * land * land > zone.heightAt(fallTop.x + fdx * land, fallTop.z + fdz * land) + 0.45) land += 0.25;
  while (foot < n - 1 && (pts[foot].x - fallTop.x) * fdx + (pts[foot].z - fallTop.z) * fdz < land) foot++;
  const fallFoot = new THREE.Vector3(fallTop.x + fdx * land, 0, fallTop.z + fdz * land);
  fallFoot.y = zone.heightAt(fallFoot.x, fallFoot.z) + 0.5;
  // what is drawn: the ribbon rolls over a lip (its heights eased either side of a drop) and fans out at the foot
  // of one, so a drop in the bed is a fall with an apron, not a hinge with a tab. The Veil's own plunge keeps its
  // points: the sheet below hangs from them
  const yd = ys.slice();
  const wide = ys.map(() => 1);
  // (eased upward only: the hollow at a drop's foot is filled, and a lip keeps its height, or the bank beside it
  // stands through the water)
  for (let i = foot + 3; i < n - 1; i++) yd[i] = Math.max(ys[i], ys[i - 1] * 0.25 + ys[i] * 0.5 + ys[i + 1] * 0.25);
  for (let i = foot + 3; i < n; i++) {
    const before = Math.max(ys[i - 2] - ys[i - 1], ys[i - 3] - ys[i - 2]);
    const here = i < n - 1 ? ys[i] - ys[i + 1] : 0;
    const k = Math.min(1, Math.max(0, (before - 0.5) / 0.9)) * (1 - Math.min(1, Math.max(0, (here - 0.25) / 0.6)));
    wide[i] = Math.max(wide[i], 1 + 0.85 * k);
    if (i + 1 < n) wide[i + 1] = Math.max(wide[i + 1], 1 + 0.5 * k);
  }
  // the ribbon's rows: one a point of the stream, and three more between two points where the bed drops (below
  // the Veil), so a cascade is a curve and not a hinge
  interface Row { x: number; z: number; y: number; dx: number; dz: number; w: number; along: number; join: boolean; fall: boolean }
  const rows: Row[] = [];
  const drops = (i: number): boolean => i > foot + 1 && i >= 0 && i + 1 < n && pts[i + 1].z <= 150 && ys[i] - ys[i + 1] > 0.5;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (p.z > 150) break; // meets the river
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let dx = b.x - a.x;
    let dz = b.z - a.z;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    if (i > 0) along += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    // over the rock step the water leaves the bed: the fall sheet below carries it, not the ribbon
    rows.push({ x: p.x, z: p.z, y: yd[i], dx, dz, w: 1.5 * wide[i], along, join: i > 0 && (i <= lip || i > foot), fall: drops(i) || drops(i - 1) });
    if (drops(i) || drops(i - 1) || drops(i + 1)) {
      const q = pts[i + 1];
      if (i + 1 >= n || q.z > 150) continue;
      const sl = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      for (let j = 1; j < 4; j++) {
        const u = j / 4;
        rows.push({ x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, y: yd[i] + (yd[i + 1] - yd[i]) * u, dx: (q.x - p.x) / sl, dz: (q.z - p.z) / sl, w: 1.5 * (wide[i] + (wide[i + 1] - wide[i]) * u), along: along + sl * u, join: true, fall: true });
      }
    }
  }
  // down a cascade the sheet lies over the highest ground under it, never under a shoulder of the bank beside the
  // bed, so it is one sheet from the brow to the foot; and it rounds the brow (water never runs uphill)
  for (const r of rows) {
    if (!r.fall) continue;
    let g = -1e9;
    for (const u of [-0.85, -0.42, 0, 0.42, 0.85]) g = Math.max(g, zone.heightAt(r.x - r.dz * r.w * u, r.z + r.dx * r.w * u));
    r.y = Math.min(Math.max(r.y, g + 0.2), r.y + 0.9);
  }
  for (let k = rows.length - 2; k > 0; k--) if (rows[k].fall && rows[k].join && rows[k + 1].join) rows[k].y = Math.max(rows[k].y, rows[k + 1].y + 0.002);
  for (const r of rows) {
    pos.push(r.x - r.dz * r.w, r.y, r.z + r.dx * r.w, r.x + r.dz * r.w, r.y, r.z - r.dx * r.w);
    flow.push(r.dx, r.along, r.dz, r.dx, r.along, r.dz);
    across.push(-r.w, r.w);
    if (r.join) {
      const k = (count - 1) * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    count++;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3));
  sg.setAttribute('aAcross', new THREE.Float32BufferAttribute(across, 1));
  sg.setIndex(idx);
  const stream = new THREE.Mesh(sg, waterMaterial(1, 1.5, 0xa8e4dc, 0x3f98a8));
  stream.renderOrder = 5;
  group.add(stream);

  // ---- the Veil of the Snow Maiden: the stream leaps from the lip and falls clear of the rock to the pool,
  // arcing over the alcove cut into the foot of the cliff (the secret behind the veil)
  {
    const run = land;
    const dx = fdx;
    const dz = fdz;
    const ROWS = 44;
    const COLS = 9;
    const fp: number[] = [];
    const ff: number[] = [];
    const fi: number[] = [];
    let fallen = 0;
    let py = 0;
    let ps = 0;
    for (let r = 0; r < ROWS; r++) {
      const s0 = -0.8 + (r / (ROWS - 1)) * (run + 2);
      const cx = fallTop.x + dx * s0;
      const cz = fallTop.z + dz * s0;
      const arc = fallTop.y - FALL_ARC * Math.max(0, s0) * Math.max(0, s0);
      const half = 1.4 + 2.3 * Math.min(1, Math.max(0, s0 / run)) ** 1.5;
      const cy = Math.max(arc, zone.heightAt(cx, cz) + 0.45);
      if (r > 0) fallen += Math.hypot(s0 - ps, cy - py);
      py = cy;
      ps = s0;
      for (let c = 0; c < COLS; c++) {
        const u = (c / (COLS - 1)) * 2 - 1;
        const x = cx - dz * u * half;
        const z = cz + dx * u * half;
        fp.push(x, Math.max(arc - 0.2 * u * u, zone.heightAt(x, z) + 0.45), z);
        ff.push(u, fallen, r / (ROWS - 1));
        if (r > 0 && c > 0) {
          const k = r * COLS + c;
          fi.push(k - COLS - 1, k - COLS, k - 1, k - COLS, k, k - 1);
        }
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    fg.setAttribute('aFlow', new THREE.Float32BufferAttribute(ff, 3));
    fg.setIndex(fi);
    const fall = new THREE.Mesh(fg, waterMaterial(2, 1, 0xa8e4dc, 0x3f98a8));
    fall.renderOrder = 6;
    group.add(fall);
  }

  return { group, fallFoot, fallTop };
}
