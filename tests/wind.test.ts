// One wind (V2-BUILD 7.3, order 2.1f): the processor's wind and the shaders'
// are one function. A hundred points and times are sampled on both sides: the
// processor's through WindField (src/core/wind.ts, the GLSL source turned into
// JavaScript), the shaders' by compiling the very chunk every surface includes
// (WIND_GLSL, inside GLSL_COMMON) in a headless browser's WebGL2 and reading
// windAt() back from a float target. Each pair must agree within 0.01 m/s plus
// one part in a thousand. Half the samples are taken inside a gust front, where
// the field changes fastest.
// Run: node tests/wind.test.ts

import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { type Browser, chromium } from 'playwright-core';
import { makeRng } from '../src/core/math.ts';
import { FRONT_SPACING, FRONT_SPEED, WIND_FIELD_GLSL, WIND_GLSL, WindField, transpile } from '../src/core/wind.ts';
import { GLSL_COMMON } from '../src/gfx/globals.ts';

const N = 100;
const TOL = (v: number): number => 0.01 + 0.001 * v;

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  await fn();
  passed++;
  console.log(`ok - ${name}`);
}

interface Sample { x: number; z: number; t: number; angle: number; base: number; gain: number }

// ---------------------------------------------------------------- the samples

const rnd = makeRng(0x3173);
const samples: Sample[] = [];
const field = new WindField();
for (let i = 0; samples.length < N; i++) {
  const s: Sample = {
    x: Math.round((rnd() * 520 - 260) * 10) / 10,
    z: Math.round((rnd() * 520 - 260) * 10) / 10,
    // up to two hours of play, where a 32-bit clock is coarsest
    t: rnd() * 7200,
    angle: rnd() * Math.PI * 2,
    // from a still day to the middle of a storm
    base: 0.3 + rnd() * 15,
    gain: 0.8 + rnd() * 0.7,
  };
  field.set(s.angle, s.base, s.gain, s.t);
  const inFront = field.gust(s.x, s.z) > 0.25;
  if (samples.length % 2 === 0 ? inFront : !inFront) samples.push(s);
}

// ---------------------------------------------------------------- the shaders' side

/** Playwright's own Chromium if it is installed, else an installed one: its headless shells, then Chrome. */
async function launch(): Promise<Browser> {
  const tries: Array<() => Promise<Browser>> = [() => chromium.launch({ headless: true })];
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (existsSync(cache)) {
    for (const d of readdirSync(cache).filter((n) => n.startsWith('chromium_headless_shell-')).sort().reverse()) {
      const exe = join(cache, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
      if (existsSync(exe)) tries.push(() => chromium.launch({ headless: true, executablePath: exe }));
    }
  }
  tries.push(() => chromium.launch({ headless: true, channel: 'chrome' }));
  let last: unknown = null;
  for (const t of tries) {
    try {
      return await t();
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

const PAGE = `<!doctype html><canvas id="c" width="${N}" height="1"></canvas>`;

/** In the page: compile WIND_GLSL, draw one pixel a sample with its own uniforms, read the float target back. */
async function evalShaders(glsl: string, list: Sample[], W: Array<[number, number, number, number]>, T: number[]): Promise<{ out: number[]; renderer: string } | { error: string }> {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(PAGE);
    return await page.evaluate(({ glsl, pts, W, T, n }) => {
      const cv = document.getElementById('c') as HTMLCanvasElement;
      const gl = cv.getContext('webgl2');
      if (!gl) return { error: 'no WebGL2' };
      if (!gl.getExtension('EXT_color_buffer_float')) return { error: 'no float render targets' };
      const sh = (type: number, src: string): WebGLShader => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'compile');
        return s;
      };
      const vs = `#version 300 es
        void main() { gl_Position = vec4(0.0, 0.0, 0.0, 1.0); gl_PointSize = 1.0; }`;
      // the same text the surfaces compile, then one call of windAt()
      const fs = `#version 300 es
        precision highp float;
        ${glsl}
        uniform vec2 uP;
        out vec4 o;
        void main() { vec2 w = windAt(uP); o = vec4(w, windGust(uP), windSpeed(uP)); }`;
      let prog: WebGLProgram;
      try {
        prog = gl.createProgram()!;
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { error: gl.getProgramInfoLog(prog) || 'link' };
      } catch (e) {
        return { error: String(e) };
      }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 1, 0, gl.RGBA, gl.FLOAT, null);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.useProgram(prog);
      const uP = gl.getUniformLocation(prog, 'uP');
      const uW = gl.getUniformLocation(prog, 'uWind');
      const uT = gl.getUniformLocation(prog, 'uWindT');
      gl.bindVertexArray(gl.createVertexArray());
      for (let i = 0; i < n; i++) {
        gl.viewport(i, 0, 1, 1);
        gl.uniform2f(uP, pts[i][0], pts[i][1]);
        gl.uniform4f(uW, W[i][0], W[i][1], W[i][2], W[i][3]);
        gl.uniform1f(uT, T[i]);
        gl.drawArrays(gl.POINTS, 0, 1);
      }
      const out = new Float32Array(n * 4);
      gl.readPixels(0, 0, n, 1, gl.RGBA, gl.FLOAT, out);
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      return { out: Array.from(out), renderer };
    }, { glsl, pts: list.map((s) => [s.x, s.z]), W, T, n: list.length });
  } finally {
    await browser.close();
  }
}

// ---------------------------------------------------------------- the tests

await test('every surface compiles the one wind: GLSL_COMMON holds the chunk, the chunk holds the source', () => {
  assert.ok(WIND_GLSL.includes(WIND_FIELD_GLSL), 'WIND_GLSL carries WIND_FIELD_GLSL as it stands');
  assert.ok(GLSL_COMMON.includes(WIND_GLSL), 'GLSL_COMMON carries WIND_GLSL as it stands');
  assert.equal((GLSL_COMMON.match(/uniform vec4 uWind;/g) || []).length, 1, 'one uWind, declared by the chunk');
});

await test('the transpile refuses what the processor could not read the same way', () => {
  assert.throws(() => transpile('float f(float x, vec4 W) { vec2 p = vec2(x); return p.x; }'), /vec2/);
  assert.throws(() => transpile('float f(float x, vec4 W) { return W.xy; }'), /component/);
  assert.throws(() => transpile('float f(float x, vec4 W) { return x * uTime; }'), /uTime/);
  const g = transpile('float f(float x, float z, float t, vec4 W) { float y = smoothstep(0.0, 2.0, x) + fract(-0.25); return y * W.z; }');
  assert.equal(g.f(1, 0, 0, { x: 0, y: 0, z: 2, w: 0 }), (0.5 + 0.75) * 2);
});

await test('a gust front is a band about 60 m deep travelling downwind at 9 m/s', () => {
  const f = new WindField();
  f.set(Math.PI / 2, 3, 0.8, 0); // blowing east
  // the band's depth along the wind, where the gust is over a tenth of its peak
  let peak = 0;
  let peakX = 0;
  for (let x = -FRONT_SPACING / 2; x < FRONT_SPACING / 2; x += 0.5) {
    const g = f.gust(x, 0);
    if (g > peak) { peak = g; peakX = x; }
  }
  let lo = peakX;
  let hi = peakX;
  while (f.gust(lo - 0.5, 0) > peak * 0.1) lo -= 0.5;
  while (f.gust(hi + 0.5, 0) > peak * 0.1) hi += 0.5;
  const depth = hi - lo;
  assert.ok(depth > 40 && depth < 70, `band ${depth} m deep`);
  // ten seconds later its leading edge (where the gust first reaches half its peak) stands 90 m downwind
  const edge = (from: number): number => {
    let x = from;
    while (f.gust(x, 0) < peak * 0.5) x -= 0.05;
    return x;
  };
  const e0 = edge(hi);
  f.set(Math.PI / 2, 3, 0.8, 10);
  const e1 = edge(hi + 90 + 20);
  const speed = (e1 - e0) / 10;
  assert.ok(Math.abs(speed - FRONT_SPEED) < 0.5, `front at ${speed.toFixed(2)} m/s`);
  console.log(`# front: ${depth.toFixed(1)} m deep, ${speed.toFixed(2)} m/s downwind, peak ${peak.toFixed(2)}`);
});

await test(`one wind: ${N} points and times, processor and shaders, within 0.01 m/s + 0.1%`, async () => {
  const W: Array<[number, number, number, number]> = [];
  const T: number[] = [];
  const cpu: Array<[number, number]> = [];
  for (const s of samples) {
    field.set(s.angle, s.base, s.gain, s.t);
    W.push([field.W.x, field.W.y, field.W.z, field.W.w]);
    T.push(field.t);
    const w = field.at(s.x, s.z);
    cpu.push([w.x, w.z]);
  }
  const r = await evalShaders(WIND_GLSL, samples, W, T);
  if ('error' in r) throw new Error(`the shaders' side did not run: ${r.error}`);
  let bad = 0;
  let worst = 0;
  let worstRel = 0;
  let gusts = 0;
  const lines: string[] = [];
  for (let i = 0; i < N; i++) {
    const gx = r.out[i * 4];
    const gz = r.out[i * 4 + 1];
    const c = Math.hypot(cpu[i][0], cpu[i][1]);
    const err = Math.hypot(cpu[i][0] - gx, cpu[i][1] - gz);
    if (r.out[i * 4 + 2] > 0.25) gusts++;
    worst = Math.max(worst, err);
    worstRel = Math.max(worstRel, err / TOL(c));
    if (err > TOL(c)) {
      bad++;
      lines.push(`(${samples[i].x}, ${samples[i].z}) at ${samples[i].t.toFixed(1)} s: processor ${c.toFixed(4)} m/s, shaders off by ${err.toFixed(5)}`);
    }
  }
  const speeds = cpu.map((v) => Math.hypot(v[0], v[1]));
  console.log(`# shaders on ${r.renderer}`);
  console.log(`# ${N} pairs, ${gusts} inside a gust front, ${Math.min(...speeds).toFixed(2)}-${Math.max(...speeds).toFixed(2)} m/s; worst ${worst.toExponential(2)} m/s, ${(worstRel * 100).toFixed(3)}% of its tolerance`);
  assert.equal(bad, 0, `${bad} of ${N} pairs differ:\n${lines.join('\n')}`);
  assert.ok(gusts >= 40, `only ${gusts} samples inside a front`);
});

console.log(`# ${passed} passed`);
