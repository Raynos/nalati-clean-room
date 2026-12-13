// The post stack's own passes (docs/DECISIONS.md, post): what is worked out from the scene's depth after the scene
// is drawn, before the engine's final pass lays it on. Two things:
//
//   occlusion  how shut in each point is, from the depth round it: at half the scene's size, a few taps round each
//              point (the Alchemy form), then a blur across and down that stops at depth edges
//   shafts     the bright sky round the sun, smeared away from the sun's place on the screen: at quarter size
//   soft       the scene blurred, at quarter size, for the final pass to lay over what is out of focus. Made only
//              while the engine's depth of field is on, by the bloom's own downsample: no program of its own
//
// The engine owns the scene target, its depth texture and the final pass; this file owns the small targets and the
// three programs. Each level names its tap counts (Quality.ao, Quality.shafts): 0 leaves a pass out altogether.
// Cost (docs/FEEL.md, the load budget): one program each for occlusion, its blur and the shafts; two targets at half
// size and one at quarter size, 8 bits a channel.

import * as THREE from 'three';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// the eye's own distance to a point from the depth texture, and the point in the eye's space
const DEPTH = /* glsl */ `
uniform sampler2D tDepth;
uniform vec4 uProj;   // near, far, 1 / P[0][0], 1 / P[1][1]
float eyeZ(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return uProj.x * uProj.y / (uProj.y - d * (uProj.y - uProj.x));
}
vec3 eyePos(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uProj.zw * z, -z); }
// a fine even scatter (interleaved gradient noise): no texture, no ruled rows
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

/** How far the occlusion reaches, metres; and beyond what distance it has faded to nothing. */
const AO_RADIUS = 0.7;
const AO_FAR = 110;
/** How dark a point wholly shut in goes, as a multiple of the share of its sky that is shut out. */
const AO_GAIN = 4.0;

export class PostStack {
  private aoRT: THREE.WebGLRenderTarget | null = null;
  private aoRT2: THREE.WebGLRenderTarget | null = null;
  private shaftRT: THREE.WebGLRenderTarget | null = null;
  private matAO: THREE.ShaderMaterial | null = null;
  private matBlur: THREE.ShaderMaterial | null = null;
  private matShaft: THREE.ShaderMaterial | null = null;
  private white: THREE.DataTexture;
  private black: THREE.DataTexture;
  private sun = new THREE.Vector4();
  /** Occlusion for the final pass: r is 1 in the open. */
  ao: THREE.Texture;
  /** Shafts for the final pass: r, to be laid on in the sun's colour. */
  shafts: THREE.Texture;
  /** How strong the shafts are this frame: 0 with the sun behind the lens or down. */
  shaftK = 0;
  private softRT: THREE.WebGLRenderTarget | null = null;
  private softRT2: THREE.WebGLRenderTarget | null = null;
  /** The scene blurred, for what is out of focus (null until `soften` has run at this size). */
  soft: THREE.Texture | null = null;

  /** `aoTaps`, `shaftTaps`: the level's tap counts (Quality.ao, Quality.shafts); 0 leaves the pass out. */
  constructor(aoTaps: number, shaftTaps: number) {
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    this.white.needsUpdate = true;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    this.black.needsUpdate = true;
    this.ao = this.white;
    this.shafts = this.black;
    if (aoTaps > 0) {
      this.matAO = new THREE.ShaderMaterial({
        defines: { TAPS: aoTaps, AO_GAIN: AO_GAIN.toFixed(2) },
        uniforms: { tDepth: { value: null }, uProj: { value: new THREE.Vector4() }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: new THREE.Vector2(AO_RADIUS, AO_FAR) } },
        vertexShader: VERT,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform vec2 uTexel;    // one pixel of the depth texture
          uniform vec2 uRadius;   // the reach, metres; the distance it is gone by
          ${DEPTH}
          void main() {
            float z = eyeZ(vUv);
            if (z > uRadius.y) { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }
            vec3 P = eyePos(vUv, z);
            // the surface's facing, from the nearer neighbour each way (the farther one is across an edge)
            vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
            vec3 xa = eyePos(vUv + dx, eyeZ(vUv + dx)) - P, xb = P - eyePos(vUv - dx, eyeZ(vUv - dx));
            vec3 ya = eyePos(vUv + dy, eyeZ(vUv + dy)) - P, yb = P - eyePos(vUv - dy, eyeZ(vUv - dy));
            vec3 N = normalize(cross(abs(xa.z) < abs(xb.z) ? xa : xb, abs(ya.z) < abs(yb.z) ? ya : yb));
            // the reach grows with the distance: 4 cm at a metre, 18 cm at three, the whole of it from seven. A face
            // a metre off is shaded in its creases only: at the full reach the cheek shut the ear in, and the ear
            // went near black
            float want = min(uRadius.x, z * (0.03 + 0.01 * z));
            // on the screen it is held under a sixth of it, so a thing against the lens costs no more
            float reach = min(want / (z * uProj.w) * 0.5, 0.16);
            // (and the reach in metres as held: the sum is weighed by it. Weighed by the full reach, a rock a pace
            // off went dark in bands)
            float rw = reach * 2.0 * z * uProj.w;
            float bias = 0.08 * rw + 0.012 * z;
            float turn = ign(gl_FragCoord.xy) * 6.2832;
            float sum = 0.0;
            for (int i = 0; i < TAPS; i++) {
              float fi = float(i);
              float a = turn + fi * 2.39996;
              float r = reach * sqrt((fi + 0.5) / float(TAPS));
              vec2 uv = vUv + vec2(cos(a), sin(a)) * r * vec2(uProj.w / uProj.z, 1.0);
              vec3 v = eyePos(uv, eyeZ(uv)) - P;
              float vv = dot(v, v);
              // a tap shuts out its share of the sky above this point and no more: how high it stands over the
              // surface as an angle, less the nearer the rim of the reach it is. (Weighed by one over its distance,
              // as this was, one near thing counted as many and half a view shut in read as all of it)
              sum += min(max(dot(v, N) - bias, 0.0) * inversesqrt(vv + 1e-6), 1.0) * max(1.0 - vv / (rw * rw), 0.0);
            }
            float ao = clamp(1.0 - sum * (AO_GAIN / float(TAPS)), 0.0, 1.0);
            // fainter the nearer the lens: what is that near is a body, and a body shades its own folds
            ao = mix(1.0, ao, mix(0.35, 1.0, smoothstep(1.5, 8.0, z)));
            // none far off, and none on what is against the lens (it is dissolving there)
            ao = mix(ao, 1.0, max(smoothstep(uRadius.y * 0.45, uRadius.y, z), 1.0 - smoothstep(0.3, 0.9, z)));
            // (its distance goes with it, in two bytes, for the blur to stop at edges by)
            float zn = clamp(z / uRadius.y, 0.0, 1.0) * 255.0;
            gl_FragColor = vec4(ao, floor(zn) / 255.0, fract(zn), 1.0);
          }`,
        depthTest: false,
        depthWrite: false,
      });
      this.matBlur = new THREE.ShaderMaterial({
        uniforms: { tMap: { value: null }, uStep: { value: new THREE.Vector2() } },
        vertexShader: VERT,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform sampler2D tMap;
          uniform vec2 uStep;
          float zOf(vec4 t) { return t.g + t.b / 255.0; }
          void main() {
            vec4 c = texture2D(tMap, vUv);
            float z = zOf(c);
            float sum = c.r * 0.3, w = 0.3;
            for (int i = -2; i <= 2; i++) {
              if (i == 0) continue;
              vec4 t = texture2D(tMap, vUv + uStep * float(i));
              // a neighbour counts by how near its distance is to this point's (a tenth of it off, and it is out)
              float k = (i == -2 || i == 2 ? 0.12 : 0.23) * max(1.0 - abs(zOf(t) - z) / (0.1 * z + 0.0005), 0.0);
              sum += t.r * k;
              w += k;
            }
            gl_FragColor = vec4(sum / w, c.g, c.b, 1.0);
          }`,
        depthTest: false,
        depthWrite: false,
      });
    }
    if (shaftTaps > 0) {
      this.matShaft = new THREE.ShaderMaterial({
        defines: { TAPS: shaftTaps },
        uniforms: { tDepth: { value: null }, tScene: { value: null }, uProj: { value: new THREE.Vector4() }, uSun: { value: this.sun } },
        vertexShader: VERT,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform sampler2D tScene;
          uniform vec4 uSun;   // the sun's place on the screen (uv), the screen's width over its height, unused
          ${DEPTH}
          void main() {
            // walk from this point to the sun: what open bright sky lies on the way is light scattered here
            vec2 to = (uSun.xy - vUv) * 0.86 / float(TAPS);
            float j = ign(gl_FragCoord.xy);
            vec2 uv = vUv + to * j;
            // each ray opens into a narrow fan as it goes: the sun is not a point, and a trunk's edge between the
            // lens and the sun is a soft edge in the shaft, softer the farther it has run
            vec2 across = vec2(-to.y, to.x);
            float sum = 0.0, fade = 1.0;
            for (int i = 0; i < TAPS; i++) {
              vec2 q = clamp(uv + across * ((fract(j * 7.0 + float(i) * 0.618) - 0.5) * 0.11 * float(i)), 0.001, 0.999);
              float sky = step(0.99999, texture2D(tDepth, q).x);
              vec3 c = texture2D(tScene, q).rgb;
              // only the sky near the sun is a source: within about a third of the screen's height of it
              vec2 off = (q - uSun.xy) * vec2(uSun.z, 1.0);
              float near = max(1.0 - dot(off, off) * 7.0, 0.0);
              sum += sky * near * near * min(dot(c, vec3(0.2126, 0.7152, 0.0722)), 3.0) * fade;
              fade *= 0.955;
              uv += to;
            }
            gl_FragColor = vec4(vec3(sum / float(TAPS) * 0.9), 1.0);
          }`,
        depthTest: false,
        depthWrite: false,
      });
    }
  }

  /**
   * The scene blurred at quarter size, for the depth of field. `down` is the bloom's downsample into a target (the
   * engine's). The two targets are made the first time this runs at a size: a game that never pulls focus never
   * holds them.
   */
  soften(down: (src: THREE.Texture, target: THREE.WebGLRenderTarget) => void, scene: THREE.WebGLRenderTarget): void {
    if (!this.softRT || !this.softRT2) {
      const make = (tw: number, th: number): THREE.WebGLRenderTarget => {
        const rt = new THREE.WebGLRenderTarget(Math.max(2, tw), Math.max(2, th), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false });
        rt.texture.minFilter = THREE.LinearFilter;
        rt.texture.magFilter = THREE.LinearFilter;
        return rt;
      };
      this.softRT = make(scene.width >> 1, scene.height >> 1);
      this.softRT2 = make(scene.width >> 2, scene.height >> 2);
    }
    down(scene.texture, this.softRT);
    down(this.softRT.texture, this.softRT2);
    this.soft = this.softRT2.texture;
  }

  /** Make the small targets for a scene target w by h. */
  resize(w: number, h: number): void {
    this.softRT?.dispose();
    this.softRT2?.dispose();
    this.softRT = this.softRT2 = null;
    this.soft = null;
    this.aoRT?.dispose();
    this.aoRT2?.dispose();
    this.shaftRT?.dispose();
    const make = (tw: number, th: number): THREE.WebGLRenderTarget => {
      const rt = new THREE.WebGLRenderTarget(Math.max(2, tw), Math.max(2, th), { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false });
      rt.texture.minFilter = THREE.LinearFilter;
      rt.texture.magFilter = THREE.LinearFilter;
      rt.texture.generateMipmaps = false;
      return rt;
    };
    if (this.matAO) {
      this.aoRT = make(w >> 1, h >> 1);
      this.aoRT2 = make(w >> 1, h >> 1);
    }
    if (this.matShaft) this.shaftRT = make(w >> 2, h >> 2);
  }

  /**
   * Work the passes out from the drawn scene. `blit` draws a full-screen pass into a target (the engine's own).
   * `sunDir` points to the sun; `sunUp` is 0 with it down and 1 with it well up.
   */
  render(blit: (mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => void, scene: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera, sunDir: THREE.Vector3): void {
    const depth = scene.depthTexture;
    if (!depth) return;
    const pe = camera.projectionMatrix.elements;
    const proj = (u: THREE.IUniform): void => {
      (u.value as THREE.Vector4).set(camera.near, camera.far, 1 / pe[0], 1 / pe[5]);
    };
    if (this.matAO && this.matBlur && this.aoRT && this.aoRT2) {
      const u = this.matAO.uniforms;
      u.tDepth.value = depth;
      proj(u.uProj);
      (u.uTexel.value as THREE.Vector2).set(1 / scene.width, 1 / scene.height);
      blit(this.matAO, this.aoRT);
      const b = this.matBlur.uniforms;
      b.tMap.value = this.aoRT.texture;
      (b.uStep.value as THREE.Vector2).set(1 / this.aoRT.width, 0);
      blit(this.matBlur, this.aoRT2);
      b.tMap.value = this.aoRT2.texture;
      (b.uStep.value as THREE.Vector2).set(0, 1 / this.aoRT.height);
      blit(this.matBlur, this.aoRT);
      this.ao = this.aoRT.texture;
    }
    this.shaftK = 0;
    if (this.matShaft && this.shaftRT) {
      // the sun's place on the screen; nothing with it behind the lens, well off the screen, or down
      const p = PostStack.tmp.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera);
      const ahead = PostStack.tmp2.set(0, 0, -1).applyQuaternion(camera.quaternion).dot(sunDir);
      const off = Math.max(Math.abs(p.x), Math.abs(p.y));
      const k = ahead <= 0.05 ? 0 : Math.min(1, (ahead - 0.05) / 0.25) * Math.max(0, Math.min(1, (1.9 - off) / 0.7)) * Math.max(0, Math.min(1, (sunDir.y + 0.02) / 0.1));
      if (k > 0.001) {
        const u = this.matShaft.uniforms;
        u.tDepth.value = depth;
        u.tScene.value = scene.texture;
        proj(u.uProj);
        this.sun.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, camera.aspect, 0);
        blit(this.matShaft, this.shaftRT);
        this.shafts = this.shaftRT.texture;
        // (stronger with the sun low: its light then runs a long way through the valley's air to the eye)
        this.shaftK = k * (1.3 + 0.9 * Math.max(0, Math.min(1, (0.6 - sunDir.y) / 0.45)));
      }
    }
  }

  /** Free the targets and the programs (the level changed: the engine makes a new stack). */
  dispose(): void {
    this.aoRT?.dispose();
    this.aoRT2?.dispose();
    this.shaftRT?.dispose();
    this.softRT?.dispose();
    this.softRT2?.dispose();
    this.matAO?.dispose();
    this.matBlur?.dispose();
    this.matShaft?.dispose();
    this.white.dispose();
    this.black.dispose();
  }

  private static tmp = new THREE.Vector3();
  private static tmp2 = new THREE.Vector3();
}
