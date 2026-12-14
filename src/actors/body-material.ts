// The light on a body of order 2.9 (the people, the sheep, the wolf): the
// horse's (horse-body.ts; docs/look/hand/HAND.md, "Bodies"), so they sit in
// one picture with him. Coat or cloth in lit and shade with a soft join a
// third of the form wide, the shade taking the sky's fill and the underside
// sinking toward its own shadow, a thin found edge on the sun side, and one
// accent: the eye. No brush noise and no texture on a body, so nothing here
// belongs to one hand or the other.
//
// Vertex colour is four bytes; alpha is the kind of surface and says what
// r, g, b mean (tools/bodies/kit.mjs writes it):
//   1.0 pelt and 0.8 long hair: a mask (r coat, g points, b white)
//   0.3 dyed cloth: a mask (r coat, g trim, b sash)
//   0.7 skin, 0.6 horn, 0.5 hair, 0.4 eye, 0.2 leather, 0.1 metal, 0 cloth: a colour, linear

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { BODY_STENCIL } from '../gfx/body-stencil.ts';

/** The three colours a mask is filled with: a beast's coat, points and white; a person's coat, trim and sash. */
export interface BodyCoat {
  coat: THREE.ColorRepresentation;
  points: THREE.ColorRepresentation;
  white?: THREE.ColorRepresentation;
}

const VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec4 aColor;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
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
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHT}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
uniform vec3 uCoat;
uniform vec3 uPoints;
uniform vec3 uWhite;
uniform float uHole;
uniform vec4 uTint;
uniform float uOpacity;
float band(float kind, float k) { return step(k - 0.05, kind) * step(kind, k + 0.05); }
void main() {
  {
    // as V1's bodies: a beast between the lens and the rider opens up, and any body the lens is pressed against dissolves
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
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  float kind = vColor.a;
  float isLong = band(kind, 0.8);
  float isSkin = band(kind, 0.7);
  float isHorn = band(kind, 0.6);
  float isHair = band(kind, 0.5);
  float isEye = band(kind, 0.4);
  float isLeather = band(kind, 0.2);
  float isMetal = band(kind, 0.1);
  float isMask = step(0.95, kind) + isLong + band(kind, 0.3);
  vec3 alb = mix(vColor.rgb, uCoat * vColor.r + uPoints * vColor.g + uWhite * vColor.b, min(isMask, 1.0));
  // long hair and wool are lit as one soft mass, not lock by lock
  float soft = isLong + isHair;
  N = normalize(mix(N, vec3(N.x * 0.5, abs(N.y) * 0.6 + 0.55, N.z * 0.5), soft * 0.8));
  vec3 V = normalize(uCamPos - vWorld);
  float ndl = dot(N, uSunDir);
  float shadow = cloudShadow(vWorld) * sunShadow(vWorld + N * 0.05, ndl);
  // lit and shade, with a soft join a third of the form wide
  float lit = smoothstep(-0.2, 0.44, ndl) * shadow;
  float up = N.y * 0.5 + 0.5;
  // the shade takes the sky's fill; what faces the ground sinks toward its own shadow
  vec3 amb = mix(uAmbGround, uAmbSky, up) * mix(0.6, 1.0, smoothstep(-0.9, 0.15, N.y));
  amb += uSunColor * 0.06 * (1.0 - up) * shadow;
  vec3 col = alb * (amb + uSunColor * lit);
  // skin: the join between lit and shade runs warm, as light does through an ear or a cheek
  float join = smoothstep(-0.25, 0.1, ndl) * (1.0 - smoothstep(0.1, 0.5, ndl));
  col += alb * uSunColor * vec3(0.3, 0.07, 0.03) * join * isSkin * shadow;
  // the found edge: a thin rim of the hour's light on the sun side, and the sky's on the shade side
  float rim = pow(1.0 - saturate(dot(N, V)), 3.0);
  float back = saturate(dot(-V, uSunDir) * 0.5 + 0.5);
  float sheen = mix(0.3, 0.12, soft);
  col += alb * uSunColor * rim * sheen * (0.25 + back) * shadow;
  col += uAmbSky * rim * 0.2 * (1.0 - lit);
  // the accent: the eye's glint; horn, leather and metal take a little, a coat almost none
  float gloss = 0.05 + isHorn * 0.2 + isEye * 0.85 + isLeather * 0.14 + isMetal * 0.6 + isSkin * 0.04 - soft * 0.05 + uWeather.x * 0.3;
  vec3 H = normalize(V + uSunDir);
  float sp = pow(saturate(dot(N, H)), mix(24.0, 180.0, gloss));
  col += uSunColor * sp * gloss * 1.4 * shadow;
  // an eye is wet: its upper half holds the sky, and one small catch of light sits high on it toward the sun's
  // side whichever way he faces, so an eye in shade is still alive
  vec3 R = reflect(-V, N);
  col += isEye * uAmbSky * smoothstep(0.1, 0.8, R.y) * 0.1;
  vec3 Hc = normalize(V + normalize(vec3(uSunDir.x * 0.6, 0.9, uSunDir.z * 0.6)));
  col += isEye * (vec3(0.5) + uSunColor * 0.5) * pow(saturate(dot(N, Hc)), 320.0);
  col += alb * fireLight(vWorld, N, 0.2);
  col += alb * vec3(0.75, 0.82, 1.0) * uWeather.y * 2.2 * (0.4 + 0.6 * up);
  col += moonRim(alb, N, vWorld);
  // a hit: the light flares on the body, most at its edges, so it reads struck and keeps its form (Gate 4, B9: it
  // went flat white for a frame and the figure was erased)
  col = mix(col, col * 1.7 + uTint.rgb * (0.06 + 0.5 * pow(1.0 - saturate(abs(dot(N, V))), 2.0)), uTint.w);
  gl_FragColor = vec4(applyHaze(col, vWorld), 1.0);
}`;

/** `hole`: a beast between the lens and the rider opens up (people do not: the talk camera stands them in front). */
export function bodyMaterial(coat: BodyCoat, hole = true): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...BODY_STENCIL,
    uniforms: {
      ...globalUniforms(),
      uCoat: { value: new THREE.Color(coat.coat) },
      uPoints: { value: new THREE.Color(coat.points) },
      uWhite: { value: new THREE.Color(coat.white ?? 0xe6e0d6) },
      uHole: { value: hole ? 1 : 0 },
      uTint: { value: new THREE.Vector4(1, 1, 1, 0) },
      uOpacity: { value: 1 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
  });
}

let _depth: THREE.ShaderMaterial | null = null;
/** The shadow pass of a skinned body. */
export function skinnedDepth(): THREE.ShaderMaterial {
  if (!_depth) {
    _depth = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        #include <skinning_pars_vertex>
        void main() {
          vec3 transformed = position;
          #include <skinbase_vertex>
          #include <skinning_vertex>
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.0);
        }`,
      fragmentShader: `void main() { gl_FragColor = vec4(1.0); }`,
      side: THREE.DoubleSide,
      colorWrite: false,
    });
  }
  return _depth;
}
