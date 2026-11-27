// Water: the braided glacial river, the stream down Snow Lotus Valley with its
// waterfall, the cirque lake and the plateau tarn. One shader; depth comes from
// the terrain height texture so shallows, foam lines and gravel bars are free.

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_HEIGHT, globalUniforms } from '../gfx/globals.ts';
import { LAKE, LAKE_Y, STREAM, TARN, WATER_Y, type Zone } from './layout.ts';

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec2 vFlow;
varying float vAlong;
attribute vec3 aFlow; // xz flow direction, y distance along
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vFlow = aFlow.xz;
  vAlong = aFlow.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_HEIGHT}
varying vec3 vWorld;
varying vec2 vFlow;
varying float vAlong;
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
    // falling water: stretched streaks of white with veils of blue shadow
    float y = vWorld.y * 0.18 + uTime * 1.6;
    float a = texture2D(uNoiseTex, vec2(vAlong * 0.31, y * 0.6)).b;
    float b = texture2D(uNoiseTex, vec2(vAlong * 0.83 + 0.3, y * 1.3)).b;
    float w = a * 0.6 + b * 0.5;
    vec3 col = mix(hex(120., 168., 214.), hex(250., 252., 255.), smoothstep(0.35, 0.75, w));
    float sh = cloudShadow(vWorld);
    col *= uAmbSky * 0.9 + uSunColor * 0.55 * sh;
    float alpha = smoothstep(0.2, 0.5, w + 0.25);
    gl_FragColor = vec4(applyHaze(col, vWorld), alpha);
    return;
  }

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
  const tarn = new THREE.Mesh(plane(TARN.x - 20, TARN.x + 20, TARN.z - 20, TARN.z + 20, TARN.y, 0.3, 0.4), waterMaterial(0, 0.12, 0x86c8d8, 0x1c5a8a, { x: TARN.x, z: TARN.z, r: TARN.r + 5 }));
  tarn.renderOrder = 5;
  group.add(tarn);

  // stream ribbon
  const pts = STREAM;
  const n = pts.length;
  const pos: number[] = [];
  const flow: number[] = [];
  const idx: number[] = [];
  let along = 0;
  let fallFoot = new THREE.Vector3();
  let fallTop = new THREE.Vector3();
  let steepest = 0;
  let count = 0;
  const ys: number[] = [];
  for (let i = 0; i < n; i++) ys.push(zone.heightAt(pts[i].x, pts[i].z) + 0.5);
  // water never runs uphill
  for (let i = 1; i < n; i++) ys[i] = Math.min(ys[i], ys[i - 1] - 0.002);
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
    const w = 1.5;
    pos.push(p.x - dz * w, ys[i], p.z + dx * w, p.x + dz * w, ys[i], p.z - dx * w);
    flow.push(dx, along, dz, dx, along, dz);
    if (i > 0) {
      const k = (count - 1) * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      const drop = ys[i - 1] - ys[i];
      if (drop > steepest) {
        steepest = drop;
        fallTop.set(pts[i - 1].x, ys[i - 1], pts[i - 1].z);
        fallFoot.set(p.x, ys[i], p.z);
      }
    }
    count++;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3));
  sg.setIndex(idx);
  const stream = new THREE.Mesh(sg, waterMaterial(1, 1.5, 0xa8e4dc, 0x3f98a8));
  stream.renderOrder = 5;
  group.add(stream);

  return { group, fallFoot, fallTop };
}
