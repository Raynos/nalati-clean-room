// The light on a person who carries maps (the rider built in Blender by script: docs/look/rider/README.md).
// It is the body material's light (body-material.ts: lit and shade with a soft join, the sky's fill, the warm
// join on skin, a thin found edge, one accent, the eye), fed by maps where that one reads vertex colours:
//   <kind>_base    colour (sRGB); the hair's alpha is its coverage (cards and the hat's fur shells)
//   <kind>_normal  the fine relief, in the frame the fragment's own derivatives give (+y up the image)
//   <kind>_orm     r occlusion, g roughness, b thin (an ear, which the sun comes through)
// The body's file names a material for each part of the mesh; the kinds are below. 'wet' is the cornea: a clear
// shell over the eye that adds what it throws back (the sun's glint, a window of sky) and nothing of its own.
// Whether a body under the hand keeps its maps is the lead's call (2026-12-13: it does, for now).

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';

export const FIGURE_KINDS = ['cloth', 'skin', 'hair', 'eye', 'wet'] as const;
export type FigureKind = (typeof FIGURE_KINDS)[number];
export interface FigureMaps {
  base: THREE.Texture | null;
  normal: THREE.Texture | null;
  orm: THREE.Texture | null;
}

const VERT = /* glsl */ `
${GLSL_COMMON}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
#include <skinning_pars_vertex>
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vWorld = wp.xyz;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHT}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
uniform sampler2D uBase;
uniform sampler2D uNormalMap;
uniform sampler2D uOrm;
uniform float uHole;
uniform vec4 uTint;
uniform float uOpacity;
// the head's own space at rest (for the eye in its socket), the eye (x, y, z, radius) and its opening
// (toward the nose, toward the temple, up, down), metres
uniform mat4 uHeadInv;
uniform vec4 uEye;
uniform vec4 uEyeOpen;
#define CLOTH 0
#define SKIN 1
#define HAIR 2
#define EYE 3
#define WET 4

// a map's normal into the world, by the fragment's own derivatives (no tangents in the file)
vec3 figNormal(vec3 N, vec3 P, vec2 uv, vec3 m) {
  vec3 q0 = dFdx(P), q1 = dFdy(P);
  vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * s0.x + q0p * s1.x;
  vec3 B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B));
  float sc = det == 0.0 ? 0.0 : inversesqrt(det);
  return normalize(T * (m.x * sc) + B * (m.y * sc) + N * m.z);
}
// the way a card's strands run (down its chart)
vec3 figStrand(vec3 N, vec3 P, vec2 uv) {
  vec3 q0 = dFdx(P), q1 = dFdy(P);
  vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  return normalize(cross(q1, N) * s0.y + cross(N, q0) * s1.y + 1e-6);
}

void main() {
  {
    vec3 cf = uFocus.xyz - uCamPos;
    float fl = length(cf);
    vec3 cd = cf / max(fl, 0.001);
    vec3 rel = vWorld - uCamPos;
    float along = dot(rel, cd);
    float off = length(rel - cd * along);
    float hole = uHole * uFocus.w * (1.0 - smoothstep(0.7, 1.5 + along * 0.1, off)) * step(0.0, along) * (1.0 - smoothstep(fl - 2.6, fl - 1.7, along));
    hole = max(hole, uNearFade * (1.0 - smoothstep(0.5, 1.6, length(rel))));
    hole = max(hole, 1.0 - uOpacity);
    if (hole > fract(dot(gl_FragCoord.xy, vec2(0.7548777, 0.5698403)))) discard;
  }
  vec3 Ng = normalize(vNormal);
  if (!gl_FrontFacing) Ng = -Ng;
  vec3 V = normalize(uCamPos - vWorld);
  float shadow = cloudShadow(vWorld) * sunShadow(vWorld + Ng * 0.05, dot(Ng, uSunDir));

  // the eye sits in its socket: the lids keep the sky off its edges, the upper lid most
  float socket = 1.0;
#if FIG_KIND == EYE || FIG_KIND == WET
  {
    vec3 hp = (uHeadInv * vec4(vWorld, 1.0)).xyz;
    float sx = abs(hp.x) - uEye.x;
    float sy = hp.y - uEye.y;
    float ex = sx / (sx < 0.0 ? uEyeOpen.x : uEyeOpen.y);
    float ey = sy / (sy > 0.0 ? uEyeOpen.z : uEyeOpen.w);
    float d = length(vec2(ex * 0.9, ey));
    float near = step(abs(sy), 0.02) * step(0.045, hp.z);
    socket = mix(1.0, mix(1.0, 0.3, smoothstep(0.3, 1.05, d)) * mix(1.0, 0.5, smoothstep(-0.3, 0.9, ey)), near);
  }
#endif

#if FIG_KIND == WET
  {
    // the cornea: nothing of its own but what it throws back
    vec3 R = reflect(-V, Ng);
    vec3 H = normalize(V + uSunDir);
    float fres = 0.03 + 0.97 * pow(1.0 - saturate(dot(Ng, V)), 5.0);
    vec3 col = uSunColor * pow(saturate(dot(Ng, H)), 900.0) * 2.5 * shadow;
    // a soft window of light beside the sun, and the sky above
    vec3 Lw = normalize(uSunDir + vec3(-0.25, 0.2, 0.1));
    vec3 rx = normalize(cross(vec3(0.0, 1.0, 0.0), Lw)), ry = cross(Lw, rx);
    vec2 w = vec2(dot(R, rx), dot(R, ry)) / max(dot(R, Lw), 0.001);
    float box = (1.0 - smoothstep(0.1, 0.16, abs(w.x))) * (1.0 - smoothstep(0.16, 0.24, abs(w.y))) * step(0.0, dot(R, Lw));
    col += (uSunColor * 0.25 + uAmbSky * 0.9) * box * mix(0.6, 1.0, shadow);
    col += uAmbSky * fres * smoothstep(-0.1, 0.7, R.y) * 1.2;
    col *= socket * (1.0 - uTint.w);
    gl_FragColor = vec4(col, 1.0);
    return;
  }
#endif

  vec4 bt = texture2D(uBase, vUv);
  vec3 alb = bt.rgb;
  vec3 orm = texture2D(uOrm, vUv).rgb;
  float ao = orm.r, rough = orm.g, thin = orm.b;
  vec3 m = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
  m.y = -m.y;
  float alpha = 1.0;
  float isSkin = 0.0, isHair = 0.0, isEye = 0.0;
#if FIG_KIND == SKIN
  isSkin = 1.0;
  m.xy *= 0.8;
#elif FIG_KIND == HAIR
  isHair = 1.0;
  ao = 1.0;
  // coverage, not sharpened when a hair is smaller than a pixel: the fur's edge stays soft
  alpha = saturate((bt.a - 0.5) / max(fwidth(bt.a) * 2.0, 0.3) + 0.5);
  if (alpha < 0.3) discard;
#elif FIG_KIND == EYE
  isEye = 1.0;
#endif
  vec3 N = figNormal(Ng, vWorld, vUv, normalize(m));

  // ---- the body material's light (body-material.ts), with the maps' occlusion and roughness
  float soft = isHair;
  vec3 Np = normalize(mix(N, vec3(N.x * 0.5, abs(N.y) * 0.6 + 0.55, N.z * 0.5), soft * 0.8));
  float ndl = dot(Np, uSunDir);
  float lit = smoothstep(-0.2, 0.44, ndl) * shadow;
  // the lids keep the sun off the ball's edges too
  lit *= mix(1.0, socket, 0.85);
  float up = Np.y * 0.5 + 0.5;
  vec3 amb = mix(uAmbGround, uAmbSky, up) * mix(0.6, 1.0, smoothstep(-0.9, 0.15, Np.y));
  amb += uSunColor * 0.06 * (1.0 - up) * shadow;
#if FIG_KIND == SKIN
  // what faces down on him is lit by his own coat and the ground in the sun, not by the sky: warm, not blue
  amb = mix(amb, amb * 0.5 + uSunColor * vec3(0.055, 0.04, 0.03) * cloudShadow(vWorld), smoothstep(0.3, -0.4, Np.y) * 0.9);
#endif
  amb *= ao * socket;
  vec3 col = alb * (amb + uSunColor * lit * mix(1.0, ao, 0.5));
  float join = smoothstep(-0.25, 0.1, ndl) * (1.0 - smoothstep(0.1, 0.5, ndl));
  col += alb * uSunColor * vec3(0.3, 0.07, 0.03) * join * isSkin * shadow;
  // light through what is thin: the ear against the sun
  col += alb * uSunColor * vec3(0.5, 0.1, 0.05) * thin * saturate(-ndl) * 0.2 * isSkin;
  float rim = pow(1.0 - saturate(dot(Np, V)), 3.0);
  float back = saturate(dot(-V, uSunDir) * 0.5 + 0.5);
  float sheen = mix(0.3, 0.12, soft);
  // (cards and fur shells have no edge of their own to catch a rim)
  col += alb * uSunColor * rim * sheen * (0.25 + back) * shadow * ao * (1.0 - isHair);
  // (on skin the edge found in shade is his own warm, not the sky's blue: the line under a jaw)
  col += mix(uAmbSky, alb * uSunColor * 0.5, isSkin) * rim * 0.2 * (1.0 - lit) * ao * socket * (1.0 - isHair);
  float gloss = 0.05 + isEye * 0.3 + isSkin * 0.02 - soft * 0.05 + (1.0 - rough) * mix(0.42, 0.06, isSkin) * (1.0 - isEye) * smoothstep(0.9, 0.6, rough) + uWeather.x * 0.3;
  vec3 H = normalize(V + uSunDir);
  float sp = pow(saturate(dot(N, H)), mix(24.0, 180.0, gloss));
  col += uSunColor * sp * gloss * 1.4 * shadow * ao;
#if FIG_KIND == HAIR
  {
    vec3 T = figStrand(Ng, vWorld, vUv);
    float th = dot(T, H);
    col += alb * uSunColor * pow(sqrt(max(1.0 - th * th, 0.0)), 60.0) * 1.6 * shadow;
  }
#endif
  col += alb * fireLight(vWorld, N, 0.2);
  col += alb * vec3(0.75, 0.82, 1.0) * uWeather.y * 2.2 * (0.4 + 0.6 * up);
  col += moonRim(alb, N, vWorld) * (1.0 - isHair * 0.7);
  col = mix(col, uTint.rgb, uTint.w);
  gl_FragColor = vec4(applyHaze(col, vWorld), alpha);
}`;

/** A material for one kind of a mapped person's surface. Maps may come later (`maps` null under plain node). */
export function figureMaterial(kind: FigureKind, maps: FigureMaps | null, hole = false): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    name: kind,
    defines: { FIG_KIND: FIGURE_KINDS.indexOf(kind) },
    uniforms: {
      ...globalUniforms(),
      uBase: { value: maps?.base ?? null },
      uNormalMap: { value: maps?.normal ?? null },
      uOrm: { value: maps?.orm ?? null },
      uHole: { value: hole ? 1 : 0 },
      uTint: { value: new THREE.Vector4(1, 1, 1, 0) },
      uOpacity: { value: 1 },
      uHeadInv: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector4(0.032, 1.695, 0.0665, 0.0127) },
      uEyeOpen: { value: new THREE.Vector4(0.0176, 0.014, 0.0056, 0.0054) },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
  });
  if (kind === 'hair') m.alphaToCoverage = true;
  if (kind === 'wet') {
    m.transparent = true;
    m.blending = THREE.AdditiveBlending;
    m.depthWrite = false;
    m.side = THREE.FrontSide;
  }
  return m;
}
