// Renderer, frame graph and quality scaling.
//
//   sun shadow pass (own depth target, hardware PCF)
//   -> scene into an HDR multisampled target
//   -> bloom pyramid
//   -> composite: tonemap, gouache grade, vignette, paper tooth, screen FX
//
// Built for a phone GPU first: one shadow map, one scene pass, a small bloom
// chain, dynamic resolution that holds the frame rate.

import * as THREE from 'three';
import { G, makeDepthMaterial } from '../gfx/globals.ts';
import { makeCloudTexture, makeNoiseTexture } from '../gfx/textures.ts';
import { HAND, makeDabTexture } from '../gfx/hand.ts';
import { PostStack } from '../gfx/post.ts';
import { makeStoneTexture } from '../world/ground-paint.ts';
import { clamp, damp } from './math.ts';
import { InstanceCull } from './instance-cull.ts';

export interface Quality {
  name: 'phone' | 'low' | 'medium' | 'high' | 'ultra';
  /** Which of the plan's two tiers this level belongs to: the phone's, or the desktop's (V1's four levels). */
  tier: 'phone' | 'desktop';
  maxDpr: number;
  msaa: number;
  shadowSize: number;
  shadowRange: number;
  bloomLevels: number;
  grass: number; // density multiplier
  grassRange: number; // metres
  herd: number; // wild herd size
  trees: number; // density multiplier
  /** Wild horses given a body at once, the nearest first. */
  herdDrawn: number;
  /** Distance multiplier for where the trees, reeds and rocks change to their richer and plainer builds. */
  lod: number;
  /** Particles the hit, dust and spark effects can hold at once. */
  fx: number;
  /** Taps round each point for the occlusion worked out from depth (src/gfx/post.ts); 0 leaves it out. */
  ao: number;
  /** Steps toward the sun for the light shafts (src/gfx/post.ts); 0 leaves them out. */
  shafts: number;
}

export const QUALITIES: Record<Quality['name'], Quality> = {
  // The phone tier (order 2.1g, appendix A item 17), cut from the desktop's: a pixel ratio of 1.5 at most, a
  // smaller shadow map over a shorter reach, a shorter bloom chain, thinner and nearer grass, fewer horses drawn
  // at once, the trees' richer and plainer builds swapped nearer, a smaller effects pool. The trees stand as
  // densely as on the high level (they are solid), so a phone rides the valley the stuck scan checks. Starting
  // values; tuned ones go in docs/FEEL.md.
  phone: { name: 'phone', tier: 'phone', maxDpr: 1.5, msaa: 0, shadowSize: 1024, shadowRange: 42, bloomLevels: 3, grass: 0.55, grassRange: 100, herd: 120, trees: 1, herdDrawn: 120, lod: 0.7, fx: 1280, ao: 6, shafts: 12 },
  low: { name: 'low', tier: 'desktop', maxDpr: 1.25, msaa: 0, shadowSize: 1024, shadowRange: 38, bloomLevels: 3, grass: 0.45, grassRange: 90, herd: 90, trees: 0.7, herdDrawn: 150, lod: 1, fx: 2048, ao: 6, shafts: 12 },
  medium: { name: 'medium', tier: 'desktop', maxDpr: 1.6, msaa: 2, shadowSize: 1536, shadowRange: 46, bloomLevels: 4, grass: 0.7, grassRange: 120, herd: 140, trees: 0.85, herdDrawn: 150, lod: 1, fx: 2048, ao: 8, shafts: 16 },
  high: { name: 'high', tier: 'desktop', maxDpr: 2, msaa: 4, shadowSize: 2048, shadowRange: 56, bloomLevels: 5, grass: 1, grassRange: 150, herd: 200, trees: 1, herdDrawn: 150, lod: 1, fx: 2048, ao: 12, shafts: 24 },
  ultra: { name: 'ultra', tier: 'desktop', maxDpr: 2, msaa: 4, shadowSize: 4096, shadowRange: 80, bloomLevels: 5, grass: 1.4, grassRange: 190, herd: 260, trees: 1, herdDrawn: 150, lod: 1, fx: 2048, ao: 16, shafts: 32 },
};

export const IS_TOUCH = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
export const IS_IOS =
  typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/**
 * Is this a phone? A small screen held in the hand: the shorter side of the screen or of the window is 500 CSS
 * pixels or less (phones are 360 to 440 wide, the smallest tablet 744), and the main pointer is a finger
 * (`pointer: coarse`, or the touch flag where that query is unknown) or the browser names itself a phone (a mobile
 * user agent). A desktop window made narrow has a fine pointer; a tablet is too wide.
 */
export function isPhone(): boolean {
  if (typeof window === 'undefined') return false;
  const sides = [screen.width, screen.height, window.innerWidth, window.innerHeight].filter((v) => v > 0);
  if (!sides.length || Math.min(...sides) > 500) return false;
  let coarse = IS_TOUCH;
  try {
    coarse = window.matchMedia('(pointer: coarse)').matches;
  } catch {
    // an old browser: the touch flag stands
  }
  const ua = navigator.userAgent || '';
  const mobile = /iPhone|iPod|Android.+Mobile|Mobile|Windows Phone/.test(ua) || (navigator as { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile === true;
  return coarse || mobile;
}

/** The tier the player chose in the settings ('auto' or nothing: the device decides). */
export function chosenQuality(): Quality['name'] | 'auto' {
  try {
    const s = JSON.parse(localStorage.getItem('nalati.settings') ?? 'null') as { gfx?: string } | null;
    if (s?.gfx && s.gfx in QUALITIES) return s.gfx as Quality['name'];
  } catch {
    // no storage, or a corrupt blob: the device decides
  }
  return 'auto';
}

/**
 * The level the engine runs. In order: `?tier=phone` (or `?tier=desktop`) names a tier outright, over a `?q=`
 * level beside it; `?q=` names a level; then the Graphics setting, unless `auto` is asked for; then the device:
 * a phone is given the phone tier, a larger touch screen V1's medium or high, anything else high.
 */
export function pickQuality(auto = false): Quality {
  const params = new URLSearchParams(location.search);
  const tier = params.get('tier');
  if (tier === 'phone') return QUALITIES.phone;
  if (tier === 'desktop') return QUALITIES.high;
  const q = params.get('q') as Quality['name'] | null;
  if (q && QUALITIES[q]) return QUALITIES[q];
  const chosen = auto ? 'auto' : chosenQuality();
  if (chosen !== 'auto') return QUALITIES[chosen];
  if (isPhone()) return QUALITIES.phone;
  if (IS_TOUCH) {
    // a tablet: a sharp one runs the high level
    const big = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1);
    return big >= 2500 ? QUALITIES.high : QUALITIES.medium;
  }
  return QUALITIES.high;
}

interface ShadowProxy {
  src: THREE.Object3D;
  proxy: THREE.Mesh;
  sync?: (proxy: THREE.Mesh) => void;
}

/**
 * The dynamic resolution's pace (tuneResolution), seconds: a sharper picture is tried after `upWait` of quick frames,
 * and after twice as long each time a step up is taken back inside `undone`, to `upMost`; the `settle` after a change
 * is not counted. Counted in seconds, not frames, so a 120 Hz screen tries no sooner than a 60 Hz one.
 */
export const RES = { upWait: 4, undone: 12, upMost: 120, settle: 0.5 } as const;

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Engine {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.12, 9000);
  quality: Quality;

  width = 1;
  height = 1;
  dpr = 1;
  /** Dynamic resolution factor on top of dpr. */
  renderScale = 1;
  /** Off while capturing screenshots so every look is at full quality. */
  dynamicRes = !new URLSearchParams(location.search).has('shots');
  portrait = true;

  // shadows
  readonly shadowScene = new THREE.Scene();
  readonly shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  private shadowRT!: THREE.WebGLRenderTarget;
  private proxies: ShadowProxy[] = [];
  /** instanced meshes drawn for their instances in view only, in the scene and in the shadow map (instance-cull.ts) */
  readonly culled = new InstanceCull();
  readonly depthMaterial = makeDepthMaterial();
  /** Point the shadow box is centred on (set by the game each frame). */
  readonly shadowFocus = new THREE.Vector3();

  // post
  private sceneRT!: THREE.WebGLRenderTarget;
  private bloomRTs: THREE.WebGLRenderTarget[] = [];
  private fsGeo = new THREE.BufferGeometry();
  private fsMesh: THREE.Mesh;
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private matDown: THREE.ShaderMaterial;
  private matUp: THREE.ShaderMaterial;
  private matFinal: THREE.ShaderMaterial;
  /** The passes worked out from the scene's depth (src/gfx/post.ts). `?post=old` draws the final pass as it was
   *  before them, for a board beside the new: it goes when the new look passes. */
  private oldPost = new URLSearchParams(location.search).get('post') === 'old';
  private post: PostStack;

  /** Screen-space feel controls, animated by gameplay. */
  readonly fx = {
    exposure: 1,
    saturation: 1.06,
    contrast: 1.05,
    vignette: 0.32,
    bloom: 0.7,
    /** Radial speed blur 0..1 (gallop). */
    speed: 0,
    /** Additive colour flash (hits, lightning, level-up). */
    flash: new THREE.Color(0, 0, 0),
    /** 0..1 desaturate + darken (death, low hp pulse). */
    grey: 0,
    /** Tint multiply (storm, dungeon, eagle vision). */
    tint: new THREE.Color(1, 1, 1),
    /** Letterbox / focus pull strength for first person aim. */
    focus: 0,
    /** Chromatic punch on heavy impacts 0..1. */
    punch: 0,
    /** Depth of field 0..1: how soft what is out of focus is drawn (a talk, a vista). 0 in ordinary play. */
    dof: 0,
    /** The distance held sharp, metres: soft from twice it outward, and nearer than half of it. */
    dofFocus: 12,
    /** 0..1 the eye in the dark: how far it is night under the open sky (the world sets it). Lifts the blacks. */
    night: 0,
  };

  // frame timing
  private frameMs = 16;
  private slowFrames = 0;
  /** s of frames in a row quick enough to try a sharper picture, and the wait asked for (RES) */
  private fastFor = 0;
  private upWait: number = RES.upWait;
  /** s since the picture's resolution last changed, and whether that change was up */
  private sinceRes = 1e9;
  private lastUp = false;
  fps = 60;
  drawCalls = 0;
  triangles = 0;

  constructor(canvas: HTMLCanvasElement, quality: Quality) {
    this.canvas = canvas;
    this.quality = quality;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: new URLSearchParams(location.search).has('shots'),
    });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    this.renderer.sortObjects = true;
    this.scene.matrixWorldAutoUpdate = true;
    this.shadowScene.matrixWorldAutoUpdate = false;

    G.uNoiseTex.value = makeNoiseTexture(256);
    G.uCloudTex.value = makeCloudTexture(256);
    if (HAND) G.uDabTex.value = makeDabTexture(256);
    if (HAND) G.uStoneTex.value = makeStoneTexture(256);
    // (no tree's shade until the flora draws its mask: flora.ts)
    const noShade = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    noShade.needsUpdate = true;
    G.uTreeShadeTex.value = noShade;

    this.fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.matDown = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } },
      vertexShader: FS_VERT,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThreshold;
        void main() {
          vec3 c = texture2D(tMap, vUv).rgb * 0.5;
          c += texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb * 0.125;
          c += texture2D(tMap, vUv + uTexel * vec2( 1.0, -1.0)).rgb * 0.125;
          c += texture2D(tMap, vUv + uTexel * vec2(-1.0,  1.0)).rgb * 0.125;
          c += texture2D(tMap, vUv + uTexel * vec2( 1.0,  1.0)).rgb * 0.125;
          if (uThreshold > 0.0) {
            // soft knee: only what is brighter than paper white blooms
            float l = max(c.r, max(c.g, c.b));
            float k = max(l - uThreshold, 0.0);
            c *= k / max(l, 1e-4);
            c = min(c, vec3(12.0));
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.matUp = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } },
      vertexShader: FS_VERT,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
        void main() {
          vec3 c = texture2D(tMap, vUv + uTexel * vec2(-1.0, 0.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 0.0)).rgb
                 + texture2D(tMap, vUv + uTexel * vec2(0.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.0, 1.0)).rgb;
          c = c * 0.125 + texture2D(tMap, vUv).rgb * 0.5;
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      transparent: true,
    });
    this.matFinal = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uNoiseTex: G.uNoiseTex,
        uRes: { value: new THREE.Vector2() },
        uExposure: { value: 1 },
        uSat: { value: 1 },
        uContrast: { value: 1 },
        uVignette: { value: 0.3 },
        uBloom: { value: 0.5 },
        uSpeed: { value: 0 },
        uFlash: { value: this.fx.flash },
        uGrey: { value: 0 },
        uTint: { value: this.fx.tint },
        uFocus: { value: 0 },
        uPunch: { value: 0 },
        uTime: G.uTime,
        uFxaa: { value: 0 },
        uNight: { value: 0 },
        tAO: { value: null },
        tShafts: { value: null },
        uShaft: { value: new THREE.Color(0, 0, 0) },
        uLook: { value: new THREE.Vector3(1, 0.9, 1.1) },
        tDepth: { value: null },
        tSoft: { value: null },
        uDof: { value: new THREE.Vector4(0, 12, 0.1, 1000) },
      },
      vertexShader: FS_VERT,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D uNoiseTex;
        uniform vec2 uRes; uniform float uExposure, uSat, uContrast, uVignette, uBloom, uSpeed, uGrey, uFocus, uPunch, uTime;
        uniform vec3 uFlash, uTint;
        uniform float uFxaa, uNight;
        uniform sampler2D tAO; uniform sampler2D tShafts;
        uniform vec3 uShaft;   // the shafts' colour and strength
        uniform sampler2D tDepth; uniform sampler2D tSoft;
        uniform vec4 uDof;     // depth of field: its strength, the distance held sharp, the lens's near and far
        uniform vec3 uLook;    // 1 the post stack's look (0 the old final pass), occlusion's strength, contrast about mid-grey
        // the phone's edges, smoothed after the picture instead of by sampling it (its scene target has no
        // multisampling: 95 MB less on the graphics side, docs/FEEL.md): FXAA's plain form, nine taps
        float fxLuma(vec3 c) { return dot(c / (1.0 + c), vec3(0.299, 0.587, 0.114)); }
        vec3 fxaa(vec2 uv) {
          vec2 px = 1.0 / vec2(textureSize(tScene, 0));
          vec3 m = texture2D(tScene, uv).rgb;
          float lNW = fxLuma(texture2D(tScene, uv + vec2(-1.0, -1.0) * px).rgb);
          float lNE = fxLuma(texture2D(tScene, uv + vec2(1.0, -1.0) * px).rgb);
          float lSW = fxLuma(texture2D(tScene, uv + vec2(-1.0, 1.0) * px).rgb);
          float lSE = fxLuma(texture2D(tScene, uv + vec2(1.0, 1.0) * px).rgb);
          float lM = fxLuma(m);
          float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
          float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
          if (lMax - lMin < max(0.0312, lMax * 0.125)) return m;
          vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
          float reduce = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
          dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), -8.0, 8.0) * px;
          vec3 a = 0.5 * (texture2D(tScene, uv - dir / 6.0).rgb + texture2D(tScene, uv + dir / 6.0).rgb);
          vec3 b = a * 0.5 + 0.25 * (texture2D(tScene, uv - dir * 0.5).rgb + texture2D(tScene, uv + dir * 0.5).rgb);
          float lB = fxLuma(b);
          return lB < lMin || lB > lMax ? a : b;
        }
        vec3 tonemap(vec3 c) {
          // hue-preserving filmic shoulder: bright paint stays coloured, never chalky
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float w = 3.6;
          float tl = l * (1.0 + l / (w * w)) / (1.0 + l);
          vec3 a = c * (tl / max(l, 1e-4));
          vec3 b = c * (1.0 + c / (w * w)) / (1.0 + c);
          return mix(a, b, 0.45);
        }
        void main() {
          vec2 uv = vUv;
          vec2 cdir = uv - 0.5;
          float r2 = dot(cdir, cdir);
          vec3 col;
          if (uSpeed > 0.01) {
            // radial streak toward the edges: the world tearing past at a gallop
            float amt = uSpeed * 0.035 * smoothstep(0.02, 0.4, r2);
            float j = texture2D(uNoiseTex, uv * uRes / 256.0).a;
            col = vec3(0.0);
            for (int i = 0; i < 5; i++) {
              float t = (float(i) + j) / 5.0;
              col += texture2D(tScene, uv - cdir * amt * t).rgb;
            }
            col *= 0.2;
          } else {
            col = uFxaa > 0.5 ? fxaa(uv) : texture2D(tScene, uv).rgb;
          }
          if (uPunch > 0.01) {
            vec2 o = cdir * uPunch * 0.012;
            col.r = texture2D(tScene, uv + o).r;
            col.b = texture2D(tScene, uv - o).b;
          }
          if (uDof.x > 0.001) {
            // out of focus: the scene's soft copy laid over what is well beyond the distance held sharp, and over
            // what is close against the lens
            float z = uDof.z * uDof.w / (uDof.w - texture2D(tDepth, uv).x * (uDof.w - uDof.z));
            float soft = max(smoothstep(uDof.y * 2.0, uDof.y * 9.0, z), 1.0 - smoothstep(uDof.y * 0.12, uDof.y * 0.5, z));
            col = mix(col, texture2D(tSoft, uv).rgb, soft * uDof.x);
          }
          if (uLook.x > 0.5) {
            // what is shut in is darker. Shade takes all of it, a bright lit face a little over half
            float lit = dot(col, vec3(0.2126, 0.7152, 0.0722));
            col *= mix(1.0, texture2D(tAO, uv).r, uLook.y * (1.0 - 0.45 * smoothstep(0.5, 1.6, lit)));
            // light scattered on its way from the sun, where open sky lies behind
            col += texture2D(tShafts, uv).r * uShaft;
          }
          vec3 bloom = texture2D(tBloom, uv).rgb;
          col += bloom * uBloom;
          col *= uExposure * uTint;
          // (Gate 4, B8 and B9: a blow taken or a level gained washed the whole frame red or orange for an instant.
          // A flash under a lightning's strength lies at the frame's edges, 0.6 of itself there and an eighth of
          // itself in the middle, where the fight is; lightning still lights the whole frame)
          float flashBig = smoothstep(0.7, 1.2, max(uFlash.r, max(uFlash.g, uFlash.b)));
          col += uFlash * mix(mix(0.12, 0.6, smoothstep(0.3, 0.9, length(uv - 0.5) * 1.6)), 1.0, flashBig);
          // (Gate 4, B9: at night, away from a fire, the ground under trees and a ridge were black, the rider on
          // them a black shape, and only the HUD showed.) The eye in the dark: at night what is darker than a
          // thirtieth of white is lifted, the more the darker it is and four times at most, so the shade keeps
          // its shapes; nothing the moon or a fire lights is touched
          float darkL = max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
          col *= mix(1.0, min(pow(darkL / 0.03, -0.4), 4.0), uNight * step(darkL, 0.03));
          if (uLook.x > 0.5) {
            // contrast about mid-grey, in scene light: shade deeper, the lights left to the shoulder. Mid-grey stays
            col *= pow(max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-4) / 0.18, uLook.z - 1.0);
          }
          col = tonemap(col);
          col = pow(max(col, 0.0), vec3(1.0 / 2.2));
          // gouache grade: violet in the darks, warm cream in the lights
          float l = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(vec3(l), col, uSat);
          if (uLook.x > 0.5) {
            // colour: richer where it is weak, held where it is already strong
            float span = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
            col = mix(vec3(l), col, 1.0 + 0.12 * (1.0 - smoothstep(0.1, 0.55, span)));
            // a cool fill in the shade, by a multiply (black stays black)
            col *= mix(vec3(0.95, 0.985, 1.045), vec3(1.0), smoothstep(0.0, 0.42, l));
          } else {
            col += vec3(0.012, 0.0, 0.03) * (1.0 - smoothstep(0.0, 0.45, l));
          }
          // the warm key in the lights
          col *= mix(vec3(1.0), vec3(1.03, 1.0, 0.95), smoothstep(0.55, 1.0, l));
          col = (col - 0.5) * uContrast + 0.5;
          col = mix(col, vec3(l * 0.55), uGrey);
          // vignette, slightly taller than wide so portrait frames feel composed
          vec2 vd = cdir * vec2(1.0, 0.88);
          float vig = smoothstep(0.18, 0.78, dot(vd, vd) * 1.9);
          col *= 1.0 - vig * (uVignette + uFocus * 0.35);
          // paper tooth: fixed to the screen, like pigment sitting on rough board
          float tooth = texture2D(uNoiseTex, uv * uRes / 620.0).r - 0.5;
          float grain = texture2D(uNoiseTex, uv * uRes / 256.0 + fract(uTime * 7.31)).a - 0.5;
          // (the paper's tooth was the painting's: the post stack's look keeps a fine grain alone)
          col += uLook.x > 0.5 ? vec3(grain * 0.007) : vec3(tooth * 0.014 + grain * 0.01);
          gl_FragColor = vec4(col, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.fsMesh = new THREE.Mesh(this.fsGeo, this.matFinal);
    this.fsMesh.frustumCulled = false;
    this.fsScene.add(this.fsMesh);

    this.post = this.makePost();
    (this.matFinal.uniforms.uLook.value as THREE.Vector3).x = this.oldPost ? 0 : 1;
    // `?dof=<strength>,<metres held sharp>` holds the depth of field on, for a board (the game sets fx.dof itself)
    const dofAsk = (new URLSearchParams(location.search).get('dof') ?? '').split(',').map(Number);
    if (dofAsk[0] > 0) {
      this.fx.dof = Math.min(1, dofAsk[0]);
      if (dofAsk[1] > 0) this.fx.dofFocus = dofAsk[1];
    }

    this.buildShadow();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120));
    window.visualViewport?.addEventListener('resize', () => this.resize());
  }

  private buildShadow(): void {
    const s = this.quality.shadowSize;
    this.shadowRT?.dispose();
    const depth = new THREE.DepthTexture(s, s, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.magFilter = THREE.LinearFilter;
    depth.minFilter = THREE.LinearFilter;
    this.shadowRT = new THREE.WebGLRenderTarget(s, s, { depthTexture: depth, depthBuffer: true, format: THREE.RGBAFormat, type: THREE.UnsignedByteType });
    this.shadowRT.texture.minFilter = THREE.NearestFilter;
    this.shadowRT.texture.magFilter = THREE.NearestFilter;
    G.uShadowMap.value = depth;
    G.uShadowParams.value.set(1 / s, this.quality.shadowRange * 0.82, this.quality.shadowRange * 0.98, 0.0016);
    // the ground reads the far tier of the trees' shadows on the high tiers only: on the phone's frame that read
    // was the dearest thing in the hand's ground (docs/DECISIONS.md, the hand's cost)
    G.uFarShade.value = this.quality.name === 'high' || this.quality.name === 'ultra' ? 1 : 0;
    G.uDetail.value = this.quality.tier === 'phone' ? 0 : 1;
  }

  /** The passes after the scene, at this level's tap counts. */
  private makePost(): PostStack {
    return this.oldPost ? new PostStack(0, 0) : new PostStack(this.quality.ao, this.quality.shafts);
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.post.dispose();
    this.post = this.makePost();
    this.buildShadow();
    this.resize();
  }

  resize(): void {
    // the picture is the size of the window. The visual viewport is read for a phone's bars and keyboard; once the
    // page is zoomed (a pinch, a double tap the browser took for a zoom) it is the zoomed part only, and a picture
    // sized to that shrank into the corner: zoomed, the window's own size is kept
    const vv = window.visualViewport;
    const whole = !vv || Math.abs(vv.scale - 1) > 0.01;
    const w = Math.max(1, Math.round(whole ? window.innerWidth : vv.width));
    const h = Math.max(1, Math.round(whole ? window.innerHeight : vv.height));
    this.width = w;
    this.height = h;
    this.portrait = h >= w;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(w * this.dpr), Math.round(h * this.dpr), false);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.buildTargets();
  }

  private buildTargets(): void {
    const w = Math.max(2, Math.round(this.width * this.dpr * this.renderScale));
    const h = Math.max(2, Math.round(this.height * this.dpr * this.renderScale));
    this.sceneRT?.dispose();
    // the scene's depth is a texture where a pass after the scene reads it (src/gfx/post.ts)
    const needsDepth = !this.oldPost && (this.quality.ao > 0 || this.quality.shafts > 0);
    const depth = needsDepth ? new THREE.DepthTexture(w, h) : null;
    if (depth) {
      // (with the bodies' stencil, src/gfx/body-stencil.ts: 24 bits of depth as before, and 8 of stencil)
      depth.format = THREE.DepthStencilFormat;
      depth.type = THREE.UnsignedInt248Type;
      depth.minFilter = THREE.NearestFilter;
      depth.magFilter = THREE.NearestFilter;
    }
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      samples: this.quality.msaa,
      depthBuffer: true,
      // the bodies mark where they are seen, so a warning on the ground is not laid over them (src/gfx/body-stencil.ts)
      stencilBuffer: true,
      ...(depth ? { depthTexture: depth } : {}),
    });
    this.post.resize(w, h);
    this.sceneRT.texture.minFilter = THREE.LinearFilter;
    // (a target without multisampling has its edges smoothed in the final pass: the phone's, docs/FEEL.md)
    this.matFinal.uniforms.uFxaa.value = this.quality.msaa === 0 && this.quality.tier === 'phone' ? 1 : 0;
    this.sceneRT.texture.magFilter = THREE.LinearFilter;
    for (const rt of this.bloomRTs) rt.dispose();
    this.bloomRTs = [];
    let bw = w >> 1;
    let bh = h >> 1;
    for (let i = 0; i < this.quality.bloomLevels; i++) {
      const rt = new THREE.WebGLRenderTarget(Math.max(2, bw), Math.max(2, bh), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false });
      rt.texture.minFilter = THREE.LinearFilter;
      rt.texture.magFilter = THREE.LinearFilter;
      this.bloomRTs.push(rt);
      bw >>= 1;
      bh >>= 1;
    }
    (this.matFinal.uniforms.uRes.value as THREE.Vector2).set(this.width * this.dpr, this.height * this.dpr);
  }

  /**
   * Register a shadow caster. The proxy lives in the shadow scene and shares
   * the source's geometry and world matrix, so nothing is duplicated.
   */
  castShadow(src: THREE.Mesh, material?: THREE.Material, sync?: (proxy: THREE.Mesh) => void): THREE.Mesh {
    let proxy: THREE.Mesh;
    const mat = material ?? this.depthMaterial;
    if ((src as THREE.InstancedMesh).isInstancedMesh) {
      const im = src as THREE.InstancedMesh;
      const p = new THREE.InstancedMesh(im.geometry, mat, im.count);
      p.instanceMatrix = im.instanceMatrix;
      if (im.boundingSphere) p.boundingSphere = im.boundingSphere;
      else p.frustumCulled = false;
      proxy = p;
    } else if ((src as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = src as THREE.SkinnedMesh;
      const p = new THREE.SkinnedMesh(sm.geometry, mat);
      p.bind(sm.skeleton, sm.bindMatrix);
      p.frustumCulled = false;
      proxy = p;
    } else {
      proxy = new THREE.Mesh(src.geometry, mat);
      proxy.frustumCulled = src.frustumCulled;
    }
    proxy.matrixAutoUpdate = false;
    proxy.matrixWorldAutoUpdate = false;
    proxy.matrixWorld = src.matrixWorld;
    this.shadowScene.add(proxy);
    this.proxies.push({ src, proxy, sync });
    return proxy;
  }

  removeShadow(src: THREE.Object3D): void {
    for (let i = this.proxies.length - 1; i >= 0; i--) {
      if (this.proxies[i].src === src) {
        this.shadowScene.remove(this.proxies[i].proxy);
        this.proxies.splice(i, 1);
      }
    }
  }

  private static visible(o: THREE.Object3D | null): boolean {
    while (o) {
      if (!o.visible) return false;
      o = o.parent;
    }
    return true;
  }

  private readonly _v = new THREE.Vector3();
  private readonly _m = new THREE.Matrix4();
  private readonly _bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  private renderShadows(): void {
    const r = this.quality.shadowRange;
    const cam = this.shadowCam;
    const sun = G.uSunDir.value;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.near = 1;
    cam.far = 420;
    cam.updateProjectionMatrix();
    // snap the focus to shadow texels so the edges do not swim as you move
    cam.position.set(0, 0, 0);
    cam.up.set(0, 1, 0);
    cam.lookAt(-sun.x, -sun.y, -sun.z);
    cam.updateMatrixWorld(true);
    const texel = (2 * r) / this.quality.shadowSize;
    this._m.copy(cam.matrixWorld).invert();
    this._v.copy(this.shadowFocus).applyMatrix4(this._m);
    this._v.x = Math.round(this._v.x / texel) * texel;
    this._v.y = Math.round(this._v.y / texel) * texel;
    this._v.applyMatrix4(cam.matrixWorld);
    cam.position.copy(this._v).addScaledVector(sun, 200);
    cam.updateMatrixWorld(true);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    G.uShadowMatrix.value.copy(this._bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);

    for (const p of this.proxies) {
      p.proxy.visible = Engine.visible(p.src);
      if ((p.src as THREE.InstancedMesh).isInstancedMesh) (p.proxy as THREE.InstancedMesh).count = (p.src as THREE.InstancedMesh).count;
      p.sync?.(p.proxy);
    }
    this.culled.beginShadow(this.proxies, cam.matrixWorldInverse, r);
    this.renderer.setRenderTarget(this.shadowRT);
    this.renderer.clear(true, true, false);
    this.renderer.render(this.shadowScene, cam);
    this.culled.end();
  }

  /**
   * Link the programs of what is shown before the first frame draws it, side by side and off the page's thread where
   * the browser can (KHR_parallel_shader_compile, three's compileAsync). Without it the first frame linked each
   * program in turn as it met it and waited on each: three quarters of a second on the proxy phone before the title
   * (7.18). One object stands for each material and kind of object (instanced, skinned, shadowed), into the target its
   * pass draws to, so each program is the one that frame would have made. Resolves when they are all linked.
   */
  warm(): Promise<unknown> {
    const r = this.renderer;
    const prev = r.getRenderTarget();
    const jobs: Promise<unknown>[] = [];
    const pass = (scene: THREE.Scene, cam: THREE.Camera, target: THREE.WebGLRenderTarget | null): void => {
      r.setRenderTarget(target);
      const seen = new Set<string>();
      // (what is hidden now as well: running east from (-120, -40) the first frame that showed a warning on the ground linked
      // its program then, 67 to 108 ms in one frame; 50 of the 134 materials and kinds were hidden at the title)
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.material || !(m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite)) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const im = o as THREE.InstancedMesh, sk = o as THREE.SkinnedMesh;
        const key = mats.map((x) => x.uuid).join() + (im.isInstancedMesh ? (im.instanceColor ? 'I' : 'i') : '') + (sk.isSkinnedMesh ? 's' : '')
          + (m.morphTargetInfluences ? 'm' : '') + (o.receiveShadow ? 'r' : '');
        if (seen.has(key)) return;
        seen.add(key);
        jobs.push(r.compileAsync(o, cam, scene));
      });
    };
    pass(this.scene, this.camera, this.sceneRT);
    pass(this.shadowScene, this.shadowCam, this.shadowRT);
    for (const [mat, target] of [[this.matDown, this.bloomRTs[0] ?? null], [this.matUp, this.bloomRTs[0] ?? null], [this.matFinal, null]] as const) {
      this.fsMesh.material = mat;
      r.setRenderTarget(target);
      jobs.push(r.compileAsync(this.fsScene, this.fsCam));
    }
    r.setRenderTarget(prev);
    return Promise.all(jobs);
  }

  private blit(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.fsMesh.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fsScene, this.fsCam);
  }

  render(dt: number): void {
    const r = this.renderer;
    r.info.reset();
    G.uCamPos.value.copy(this.camera.position);

    this.renderShadows();

    r.setRenderTarget(this.sceneRT);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    this.culled.begin(this.camera, Engine.visible);
    r.render(this.scene, this.camera);
    this.culled.end();
    this.drawCalls = r.info.render.calls;
    this.triangles = r.info.render.triangles;

    // what is worked out from the scene's depth: occlusion and the sun's shafts
    this.post.render((mat, target) => this.blit(mat, target), this.sceneRT, this.camera, G.uSunDir.value);

    // the scene's soft copy, only while something is out of focus
    const dof = this.sceneRT.depthTexture ? this.fx.dof : 0;
    if (dof > 0.001) {
      this.post.soften((src, rt) => {
        this.matDown.uniforms.tMap.value = src;
        (this.matDown.uniforms.uTexel.value as THREE.Vector2).set(1 / rt.width, 1 / rt.height);
        this.matDown.uniforms.uThreshold.value = 0;
        this.blit(this.matDown, rt);
      }, this.sceneRT);
    }

    // bloom: threshold + down, then tent-filtered up
    const levels = this.bloomRTs.length;
    let src: THREE.Texture = this.sceneRT.texture;
    for (let i = 0; i < levels; i++) {
      const rt = this.bloomRTs[i];
      this.matDown.uniforms.tMap.value = src;
      (this.matDown.uniforms.uTexel.value as THREE.Vector2).set(1 / rt.width, 1 / rt.height);
      this.matDown.uniforms.uThreshold.value = i === 0 ? 1.55 : 0;
      this.blit(this.matDown, rt);
      src = rt.texture;
    }
    for (let i = levels - 1; i > 0; i--) {
      const rt = this.bloomRTs[i - 1];
      this.matUp.uniforms.tMap.value = this.bloomRTs[i].texture;
      (this.matUp.uniforms.uTexel.value as THREE.Vector2).set(1 / this.bloomRTs[i].width, 1 / this.bloomRTs[i].height);
      this.blit(this.matUp, rt);
    }

    const u = this.matFinal.uniforms;
    u.tScene.value = this.sceneRT.texture;
    u.tBloom.value = this.bloomRTs[0].texture;
    u.uExposure.value = this.fx.exposure;
    u.uNight.value = this.fx.night;
    u.uSat.value = this.fx.saturation;
    u.uContrast.value = this.fx.contrast;
    u.uVignette.value = this.fx.vignette;
    u.uBloom.value = this.fx.bloom / Math.max(1, levels * 0.5);
    u.uSpeed.value = this.fx.speed;
    u.uGrey.value = this.fx.grey;
    u.uFocus.value = this.fx.focus;
    u.uPunch.value = this.fx.punch;
    u.tAO.value = this.post.ao;
    u.tDepth.value = this.sceneRT.depthTexture;
    u.tSoft.value = this.post.soft;
    (u.uDof.value as THREE.Vector4).set(this.post.soft ? dof : 0, Math.max(0.5, this.fx.dofFocus), this.camera.near, this.camera.far);
    u.tShafts.value = this.post.shafts;
    (u.uShaft.value as THREE.Color).copy(G.uSunColor.value).multiplyScalar(0.45 * this.post.shaftK);
    this.blit(this.matFinal, null);

    this.tuneResolution(dt);
  }

  /** Hold the frame rate by trading resolution, never by dropping the world. */
  private tuneResolution(dt: number): void {
    if (!this.dynamicRes) return;
    const ms = dt * 1000;
    this.frameMs = damp(this.frameMs, ms, 4, dt);
    this.fps = 1000 / Math.max(1, this.frameMs);
    // (the frames just after a change are the change's own cost, the targets built anew: not counted)
    this.sinceRes += dt;
    if (this.sinceRes < RES.settle) return;
    if (ms > 21) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 1);
    this.fastFor = ms < 17.2 ? this.fastFor + dt : 0;
    let next = this.renderScale;
    if (this.slowFrames > 24) {
      // a step up that had to be taken back soon after is only taken back, and waits twice as long before it is
      // tried again (it hunted: up after four seconds, down again at the next busy stretch of a ride, each change a
      // hitch and a blur)
      const undo = this.lastUp && this.sinceRes < RES.undone;
      next = clamp(this.renderScale - (undo ? 0.05 : 0.1), 0.55, 1);
      this.slowFrames = 0;
      if (undo) this.upWait = Math.min(RES.upMost, this.upWait * 2);
    } else if (this.fastFor > this.upWait) {
      next = clamp(this.renderScale + 0.05, 0.55, 1);
      this.fastFor = 0;
    }
    if (next !== this.renderScale) {
      this.lastUp = next > this.renderScale;
      this.renderScale = next;
      this.sinceRes = 0;
      this.buildTargets();
    }
  }
}
