// The light on a person who carries maps (the rider built in Blender by script: docs/look/rider/README.md).
// It is the zone's one light (src/gfx/light.ts, docs/look/LIGHT.md: a Surface filled here and shaded there), fed
// by maps, with a person's own terms after it (skin's red in its shade and at the edge of the light, the sun
// through an ear, a rim against the sun, a strand's highlight, the eye in its socket and its glint):
//   <kind>_base    colour (sRGB); the hair's alpha is its coverage (cards and the hat's fur shells)
//   <kind>_normal  the fine relief, in the frame the fragment's own derivatives give (+y up the image)
//   <kind>_orm     r occlusion, g roughness, b thin (1 an ear, which the sun comes through; a half is the
//                  upper lid's skin, whose normal is taken from the surface as it lies when the lid is down).
//                  A face's occlusion is the shade its own shape keeps (the orbit, under the nose, the folds):
//                  the sun throws no shadow of a brow on the face, so a face's values hang on it, and it is
//                  taken as grey shade. An eye's occlusion is the lids' shade on the ball, baked as the eye
//                  looks straight out: it is taken off the sun's light too
// The body's file names a material for each part of the mesh; the kinds are below. 'wet' is the cornea: a clear
// shell over the eye that adds what it throws back (the sun's glint, a window of sky) and nothing of its own.
// Whether a body under the hand keeps its maps is the lead's call (2026-12-13: it does, for now).

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { BODY_STENCIL } from '../gfx/body-stencil.ts';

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
// (the fire in the eyes of the dead: the eye gives it off by itself)
uniform vec3 uGlow;
// (a rider of the host: his skin, hair and eye are a spirit's colour, rgb, by a: one body's maps serve the dead and the host)
uniform vec4 uSpirit;
// (a balbal woken: the whole body one carved stone, rgb, by a; what grows on it, rgb, by how much of it, a; k: x how
// much the growth keeps to what faces up, y the fire in the carved trim, z the fire in its cracks; the fire's colour)
uniform vec4 uStone;
uniform vec4 uGrowth;
uniform vec4 uStoneK;
uniform vec3 uVein;
// the head's own space at rest (for the eye in its socket), the eye (x, y, z, radius) and its opening
// (toward the nose, toward the temple, up, down), metres
uniform mat4 uHeadInv;
uniform vec4 uEye;
uniform vec4 uEyeOpen;
// how far the upper lids are down, 0..1
uniform float uLid;
#define CLOTH 0
#define SKIN 1
#define HAIR 2
#define EYE 3
#define WET 4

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
  float lidz = 0.0;
#if FIG_KIND == SKIN
  {
    // a lid that comes down draws its skin out of the fold under the brow: the bones turn that skin's normal,
    // they do not know it now lies flat over the eye, and it would be lit as the fold was (dark, from below).
    // The fold's own relief and shade, in the maps, are let go of the same way
    float lz = texture2D(uOrm, vUv).b;
    vec3 hp = (uHeadInv * vec4(vWorld, 1.0)).xyz;
    vec3 fromEye = hp - vec3(sign(hp.x) * uEye.x, uEye.y, uEye.z);
    // (the mark fades at its rim, and only about the eye is it the lid's: an ear's edge passes through a half too)
    lz = saturate(lz * 2.0) * (1.0 - smoothstep(0.55, 0.7, lz)) * (1.0 - smoothstep(0.03, 0.04, length(fromEye))) * uLid;
    lidz = lz;
    vec3 fn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (dot(fn, V) < 0.0) fn = -fn;
    // (round, as the ball under it is: the surface's own facets would show)
    vec3 ball = normalize(transpose(mat3(uHeadInv)) * fromEye);
    Ng = normalize(mix(Ng, normalize(mix(fn, ball, 0.8)), lz));
  }
#endif
  float shadow = cloudShadow(vWorld) * sunShadow(vWorld + Ng * 0.05, dot(Ng, uSunDir));

  // the eye sits in its socket: the lids keep the sky off its edges, the upper lid most
  float socket = 1.0;
  // (the tear along the lower lid's edge: a thin line of light, seen from near)
  float wetLine = 0.0;
#if FIG_KIND == EYE || FIG_KIND == WET
  {
    vec3 hp = (uHeadInv * vec4(vWorld, 1.0)).xyz;
    float sx = abs(hp.x) - uEye.x;
    float sy = hp.y - uEye.y;
    float ex = sx / (sx < 0.0 ? uEyeOpen.x : uEyeOpen.y);
    float ey = sy / (sy > 0.0 ? uEyeOpen.z : uEyeOpen.w);
    float d = length(vec2(ex * 0.9, ey));
    float near = step(abs(sy), 0.02) * step(0.045, hp.z);
    // (a soft shade: the white must still read as white from across a yard)
    socket = mix(1.0, mix(1.0, 0.5, smoothstep(0.5, 1.1, d)) * mix(1.0, 0.68, smoothstep(-0.2, 0.95, ey)), near);
    // from near, the upper lid's own shadow lies on the ball: its thickness stands off the eye, and the iris goes
    // back under it (a painted eye has none)
    float close = 1.0 - smoothstep(1.4, 3.0, length(uCamPos - vWorld));
    // (most of that shadow is in the eye's own map now; this is what stays with the socket when the eye turns)
    socket *= mix(1.0, mix(1.0, 0.72, smoothstep(0.3, 0.92, ey)) * mix(1.0, 0.86, smoothstep(0.55, 1.0, abs(ex))), near * close);
    wetLine = smoothstep(-1.1, -0.96, ey) * (1.0 - smoothstep(-0.96, -0.8, ey)) * (1.0 - smoothstep(0.7, 1.0, abs(ex))) * near * close;
  }
#endif

#if FIG_KIND == WET
  {
    // the cornea: nothing of its own but what it throws back (stone has none)
    if (uStone.a > 0.5) discard;
    vec3 R = reflect(-V, Ng);
    vec3 H = normalize(V + uSunDir);
    float fres = 0.03 + 0.97 * pow(1.0 - saturate(dot(Ng, V)), 5.0);
    // (the glint is the key's: it goes with the key's share on the ball, and with its shadow)
    Surface ball = surface(vec3(0.0), Ng);
    ball.shadow = shadow;
    vec3 col = uSunColor * pow(saturate(dot(Ng, H)), 520.0) * 3.2 * saturate(lightKey(ball) * 4.0);
    // a soft window of light beside the sun, and the sky above
    vec3 Lw = normalize(uSunDir + vec3(-0.25, 0.2, 0.1));
    vec3 rx = normalize(cross(vec3(0.0, 1.0, 0.0), Lw)), ry = cross(Lw, rx);
    vec2 w = vec2(dot(R, rx), dot(R, ry)) / max(dot(R, Lw), 0.001);
    float box = (1.0 - smoothstep(0.1, 0.16, abs(w.x))) * (1.0 - smoothstep(0.16, 0.24, abs(w.y))) * step(0.0, dot(R, Lw));
    // (held back: across a yard the eye must still be a dark iris in a white, not a pale glare)
    col += (uSunColor * 0.25 + uAmbSky * 0.9) * box * mix(0.6, 1.0, shadow) * 0.4;
    col += uAmbSky * fres * smoothstep(-0.1, 0.7, R.y) * 0.4;
    // (from across the camp the shell is smaller than a pixel, and what it throws back would wash the whole eye
    // pale: there the eye is the dark of its iris and lashes)
    col += (uAmbSky * 0.55 + uSunColor * 0.3 * shadow) * wetLine * (0.4 + 0.6 * smoothstep(-0.2, 0.6, R.y));
    col *= socket * (1.0 - uTint.w) * (1.0 - 0.85 * smoothstep(1.4, 3.0, length(uCamPos - vWorld)));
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
  float isHair = 0.0;
#if FIG_KIND == SKIN
  // (the relief at its full strength: the folds of a face are baked into it, deeper than the mesh holds them)
  m.xy *= 1.0 - lidz;
  ao = mix(ao, 1.0, lidz);
  thin = smoothstep(0.75, 1.0, thin);
#elif FIG_KIND == HAIR
  isHair = 1.0;
  ao = 1.0;
  // coverage, not sharpened when a hair is smaller than a pixel: the fur's edge stays soft
  alpha = saturate((bt.a - 0.5) / max(fwidth(bt.a) * 2.0, 0.3) + 0.5);
  if (alpha < 0.3) discard;
#endif
  vec3 N = nrmMap(Ng, vWorld, vUv, normalize(m));

  // ---- a balbal woken (Gate 4, the stone warriors): the man as he was carved, coat, face and hair the one stone.
  // The cloth's own pattern stays in it faintly, as the carver's low relief; the stone has its grain and its
  // weather's blotches, darker in the folds the rain does not wash; lichen or moss grows on it, moss on what faces
  // up; the Captain's trim and cracks hold a fire. All by the body's own chart, so nothing swims as he walks
  float stone = uStone.a;
  vec3 stoneFire = vec3(0.0);
  if (stone > 0.5) {
    float lm = luma(alb);
    float sat = max(alb.r, max(alb.g, alb.b)) - min(alb.r, min(alb.g, alb.b));
    vec4 n1 = texture2D(uNoiseTex, vUv * 3.1);
    vec4 n2 = texture2D(uNoiseTex, vUv * 11.0 + 0.37);
    float grain = n2.a * 0.5 + texture2D(uNoiseTex, vUv * 27.0).a * 0.5;
    vec3 st = uStone.rgb * mix(1.0, clamp(sqrt(lm * 7.0), 0.62, 1.35), 0.45);
    st *= (0.8 + 0.4 * n1.r) * (0.9 + 0.2 * n2.g) * (0.86 + 0.28 * grain);
    // (the rain washes what faces up pale and leaves the undersides and the folds dark)
    st *= mix(0.8, 1.0, ao) * mix(0.82, 1.1, smoothstep(-0.5, 0.8, Ng.y));
    // (lichen in crusts a hand across, ragged at the rim; moss in pads on what faces up)
    float up = mix(1.0, smoothstep(-0.1, 0.7, Ng.y), uStoneK.x);
    vec4 n3 = texture2D(uNoiseTex, vUv * 23.0 + 0.71);
    // (it gathers where the weather keeps damp, n1.r, and leaves the rest bare)
    float field = n2.g * 0.45 + n3.r * 0.35 + n1.g * 0.2 + 0.12 * (grain - 0.5) + (n1.r - 0.5) * 0.45;
    float grow = smoothstep(0.71 - uGrowth.a * 0.6, 0.77 - uGrowth.a * 0.6, field) * up;
    st = mix(st, uGrowth.rgb * (0.7 + 0.6 * n3.g) * mix(0.6, 1.0, ao), grow * (0.55 + 0.3 * n1.g));
    // (the Captain: the carved trim, which was a bright thread, and a few deep cracks through him, glow)
    float crack = 1.0 - smoothstep(0.0, 0.016, abs(n1.r - 0.52));
    crack *= smoothstep(0.55, 0.75, n2.g) * smoothstep(0.3, 0.6, n1.g);
    float trimF = 0.0;
#if FIG_KIND == CLOTH
    // (the gold thread only, not a red sash or a face)
    trimF = smoothstep(0.12, 0.3, sat) * smoothstep(0.2, 0.4, lm);
#endif
    stoneFire = uVein * (trimF * uStoneK.y + crack * uStoneK.z) * (0.85 + 0.15 * sin(uTime * 2.3 + n1.r * 9.0));
    st = mix(st, st * 0.35, crack * step(0.001, uStoneK.z));
#if FIG_KIND == EYE
    st = uStone.rgb * 0.2;
#endif
    alb = st;
    rough = max(rough, 0.86);
    thin = 0.0;
  }

  // ---- the zone's one light (src/gfx/light.ts, docs/look/LIGHT.md), fed by the maps
  // (cards and fur shells are lit as the mass they stand for: their normals lean up and out of it)
  vec3 Np = normalize(mix(N, vec3(N.x * 0.5, abs(N.y) * 0.6 + 0.55, N.z * 0.5), isHair * 0.8));
  Surface s = surface(alb, Np);
  s.rough = rough;
  // the lids keep the sky and the sun off the ball's edges
  s.ao = ao * socket;
  s.shadow = shadow * mix(1.0, socket, 0.85);
#if FIG_KIND == EYE
  // (the lids' shade on the ball is a cast shadow: the sun is over the lid)
  s.shadow *= mix(1.0, ao, 0.8);
#endif
#if FIG_KIND != CLOTH
  // (the shade side's edge in his own colour: the sky's is a blue line under a nose and a violet braid)
  s.edge = 0.8;
#endif
#if FIG_KIND == SKIN
  s.wrap = 0.35;
  s.sheen = 0.1;
#elif FIG_KIND == HAIR
  s.wrap = 0.3;
  s.sheen = 0.15;
  // (a strand's shine is its own term, below: as a smooth surface, black hair would mirror the sky and go blue)
  s.rough = max(rough, 0.72);
#elif FIG_KIND == EYE
  // (soft, so its fill is the light's grey, and held back: the white of an eye in shade is no bluer or brighter
  // than the skin about it)
  s.wrap = 0.5;
  // (the iris is matt in its map: the eye's catch of light is the cornea's, over it, not a shine on the iris)
  s.rough = max(0.4, rough);
  s.ao *= 0.55;
#else
  s.wrap = 0.2;
  s.sheen = 0.1;
#endif
  if (stone > 0.5) {
    s.wrap = 0.1;
    s.sheen = 0.0;
    s.rough = rough;
  }
  vec3 col = lightSurface(s, vWorld);
  float key = lightKey(s);
  float ndl = dot(Np, uSunDir);
  vec3 H = normalize(V + uSunDir);

  // ---- what is a person's own, after the light
#if FIG_KIND == SKIN
  if (stone < 0.5) {
    // what a face's own shape shades is shade: a face reads by its values, the lit planes against the orbit, the
    // nose's underside and the folds. Only a little of the light lost there comes back, as the blood's red (face
    // round 3: half of it came back, and every hollow of a face was an orange glow, not a shade)
    Surface open = s;
    open.ao = 1.0;
    col += alb * (lightFill(open) + uSunColor * key * 0.5) * vec3(0.15, 0.065, 0.05) * (1.0 - s.ao);
    // what faces down on him is lit by his own coat and chest in the sun, which the land's bounce does not know:
    // under the nose and the jaw is a warm shade, not a black one (half what it was: it filled the shade it lit)
    col += alb * uSunColor * vec3(0.1, 0.07, 0.055) * (smoothstep(0.3, -0.4, Np.y) * 0.9 * cloudShadow(vWorld) * mix(1.0, s.ao, 0.5));
    // skin in shade is not flat: the sunlit ground before him and his own lit clothes throw a warm light back into
    // it, most when the sun is behind him (two thirds of what it was)
    col += alb * uSunColor * vec3(0.11, 0.074, 0.054) * ((1.0 - key) * cloudShadow(vWorld) * mix(0.55, 1.0, s.ao) * (0.6 + 0.4 * saturate(-Np.y + 0.3)));
    // the red at the edge of the light, where the key is going round him (under a half of what it was)
    float join = smoothstep(0.0, 0.22, key) * (1.0 - smoothstep(0.22, 0.6, key));
    col += alb * uSunColor * vec3(0.3, 0.07, 0.03) * join;
    // skin scatters the light that goes into it: its shade is its own blood's colour, not the sky's grey-blue
    // (face round 5: the shade side of every face was violet mud)
    col += alb * lightFill(s) * vec3(0.18, 0.02, -0.1);
    // and the oil on it: a second, tighter highlight over the skin's own soft one (the brow, the nose's ridge, the
    // cheekbone and the lower lip catch the sun)
    {
      float a2 = 0.075;
      float nh = saturate(dot(Np, H));
      float d2 = nh * nh * (a2 * a2 - 1.0) + 1.0;
      col += uSunColor * (min(a2 * a2 / (12.566 * d2 * d2), 8.0) * 0.018 * saturate(ndl) * s.shadow * s.ao * saturate(1.6 - 2.0 * rough) * uLightK.w);
    }
    // the sun through an ear is red (the light's own way through a thin thing is a leaf's yellow)
    col += alb * uSunColor * vec3(0.5, 0.1, 0.05) * (thin * saturate(-ndl) * 0.2 * cloudShadow(vWorld));
  }
#endif
#if FIG_KIND != HAIR
  {
    // with the sun behind him its light runs round his edge: a rim on the cheek, the jaw and the shoulder, a
    // wider band than the light's sheen, on what still turns toward the sun (cards and fur shells have no edge
    // of their own to catch it)
    float back = saturate(dot(-V, uSunDir) * 0.5 + 0.5);
    float rimB = pow(1.0 - saturate(dot(Np, V)), 1.6) * back * back * smoothstep(-0.55, 0.15, ndl);
    // (the cast shadow is held to a half here: at a grazing edge the shadow map shades the very rim it should light)
    col += mix(alb, vec3(1.0), 0.2) * uSunColor * (rimB * 3.0 * cloudShadow(vWorld) * mix(1.0, s.shadow, 0.5) * s.ao);
  }
#else
  {
    vec3 T = figStrand(Ng, vWorld, vUv);
    float th = dot(T, H);
    // (a band of light across the strands, in the hair's own colour and a little of the sun's: dark hair has it too)
    col += (min(alb, vec3(0.12)) * 1.5 + vec3(0.002)) * uSunColor * (pow(sqrt(max(1.0 - th * th, 0.0)), 48.0) * 1.6 * smoothstep(0.0, 0.3, key)) * (1.0 - stone);
  }
#endif
#if FIG_KIND == EYE
  // (and at play distance an eye is a few pixels: it reads as the dark of the iris and the lashes, not as a white)
  col *= mix(1.0, 0.6, smoothstep(1.4, 3.0, length(uCamPos - vWorld)));
#endif
#if FIG_KIND != CLOTH
  col = mix(col, uSpirit.rgb * (dot(col, vec3(0.3, 0.59, 0.11)) * 1.7 + 0.05), uSpirit.a);
#endif
  col += moonRim(alb, N, vWorld) * (1.0 - isHair * 0.7);
#if FIG_KIND == EYE
  col += uGlow;
#endif
  col += stoneFire;
  // a hit: the light flares on the body, most at its edges, so it reads struck and keeps its form (Gate 4, B9: the
  // whole figure went flat white for a frame and the Captain was erased)
  col = mix(col, col * 1.7 + uTint.rgb * (0.06 + 0.5 * pow(1.0 - saturate(abs(dot(N, normalize(uCamPos - vWorld)))), 2.0)), uTint.w);
  gl_FragColor = vec4(applyHaze(col, vWorld), alpha);
}`;

/** A material for one kind of a mapped person's surface. Maps may come later (`maps` null under plain node). */
export function figureMaterial(kind: FigureKind, maps: FigureMaps | null, hole = false): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    ...BODY_STENCIL,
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
      uGlow: { value: new THREE.Color(0, 0, 0) },
      uSpirit: { value: new THREE.Vector4(1, 1, 1, 0) },
      uStone: { value: new THREE.Vector4(1, 1, 1, 0) },
      uGrowth: { value: new THREE.Vector4(1, 1, 1, 0) },
      uStoneK: { value: new THREE.Vector4(0, 0, 0, 0) },
      uVein: { value: new THREE.Color(0, 0, 0) },
      uHeadInv: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector4(0.032, 1.695, 0.0665, 0.0127) },
      uEyeOpen: { value: new THREE.Vector4(0.0176, 0.014, 0.0056, 0.0054) },
      uLid: { value: 0 },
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
