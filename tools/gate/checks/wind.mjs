// Order 1.11, appendix A item 16: two winds. The build book's test of one wind
// (V2-BUILD 7.3): a hundred points and times, sampled on both sides, the
// processor's and the shaders', agree within 0.01 m/s plus one part in a
// thousand.
//
// What the game has, both sides read from outside:
//   - the processor's wind: the weather's (window.__game.weather.wind, x and z
//     in m/s), which skylife, rain, smoke, the eagle and the wind's sound read;
//   - the shaders' wind: the shared uniform every surface's shader reads it
//     from (uWind, found on the scene's materials: xy its direction, z its
//     strength), as a vector: direction times strength.
// The shaders' strength carries no unit in V1, so it is put in m/s by one
// scale, the least-squares fit over all hundred pairs (the best case for the
// shaders: a uniform that follows the weather in any fixed unit fits it
// exactly). The hundred samples are taken at a hundred moments a third of a
// second apart (30 game seconds), each at its own point of the valley, from a
// seeded list. V1 never writes the weather's wind into the uniform: the
// shaders blow one fixed way at one strength while the weather wanders.
//
// Since order 2.1f the wind is one function of place and time (src/core/wind.ts,
// V2-BUILD 7.3), and the probe samples it under its own names: the processor's
// side is the weather's windAt(x, z); the shaders' side is the chunk the
// surfaces compile, lifted out of a live material's shader text between its
// marks (// <one wind> ... // </one wind>), compiled in the page's own WebGL2,
// and run at the same point with the uniform values (uWind, uWindT) that
// material held at that frame, read back from a float target. A build without
// the marks (V1) is sampled as above. The judge and its tolerance are the same.
//
// The stand-in (--stand-in): the weather's wind written into the uniform every
// frame (its direction, and its strength as m/s over 10), from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'wind';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A16';

const N = 100;
const TOL = (v) => 0.01 + 0.001 * v;

/** obs: { pairs: [{ x, z, t, cpu: [vx, vz], gpu: [gx, gz] }] } -> fit the scale, judge each pair */
export function judge(o) {
  const P = o.pairs || [];
  if (P.length < N) return { ok: false, line: `only ${P.length} of ${N} samples taken${o.why ? ': ' + o.why : ''}` };
  let num = 0, den = 0;
  for (const p of P) { num += p.cpu[0] * p.gpu[0] + p.cpu[1] * p.gpu[1]; den += p.gpu[0] ** 2 + p.gpu[1] ** 2; }
  const S = den > 0 ? num / den : 0;
  let bad = 0, worst = null, maxAng = 0;
  for (const p of P) {
    const c = Math.hypot(p.cpu[0], p.cpu[1]);
    const err = Math.hypot(p.cpu[0] - S * p.gpu[0], p.cpu[1] - S * p.gpu[1]);
    const ex = err - TOL(c);
    if (ex > 0) { bad++; if (!worst || err > worst.err) worst = { ...p, err, c }; }
    const g = Math.hypot(p.gpu[0], p.gpu[1]);
    if (c > 1e-6 && g > 1e-6) {
      const cos = (p.cpu[0] * p.gpu[0] + p.cpu[1] * p.gpu[1]) / (c * g);
      maxAng = Math.max(maxAng, (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI);
    }
  }
  const cs = P.map((p) => Math.hypot(p.cpu[0], p.cpu[1]));
  const gs = P.map((p) => S * Math.hypot(p.gpu[0], p.gpu[1]));
  const span = (a) => `${Math.min(...a).toFixed(2)}-${Math.max(...a).toFixed(2)} m/s`;
  if (!bad) return { ok: true, line: `one wind: ${P.length} points and times agree within 0.01 m/s + 0.1% (shaders' scale ${S.toFixed(3)} m/s a unit)` };
  return {
    ok: false,
    line: `two winds: ${bad} of ${P.length} points and times differ by more than 0.01 m/s + 0.1%; worst ${worst.err.toFixed(2)} m/s at (${worst.x}, ${worst.z}), ${worst.t.toFixed(1)} s; `
      + `the weather blows ${span(cs)}, the shaders ${span(gs)} at their best scale (${S.toFixed(3)}), up to ${maxAng.toFixed(0)} degrees apart`,
  };
}

/** synthetic pairs: a processor wind that wanders, and a shader side that follows it, or not */
function synth(follow) {
  const pairs = [];
  for (let i = 0; i < N; i++) {
    const a = 1.2 + Math.sin(i * 0.3) * 0.5;
    const m = 2 + (i % 7) * 0.5;
    const cpu = [Math.sin(a) * m, Math.cos(a) * m];
    const gpu = follow ? [Math.sin(a) * m / 10, Math.cos(a) * m / 10] : [0.8 * 0.5, 0.6 * 0.5];
    pairs.push({ x: i, z: -i, t: i / 3, cpu, gpu });
  }
  return { pairs };
}

export const selfTest = [
  { what: 'the uniform follows the weather', ok: true, obs: synth(true) },
  { what: 'a fixed uniform under a wandering weather', ok: false, obs: synth(false) },
  { what: 'too few samples', ok: false, obs: { pairs: synth(true).pairs.slice(0, 10) } },
];

const STAND_IN = `(() => {
  const G = window.__game;
  let U = null;
  G.engine.scene.traverse((o) => { const m = o.material; if (!U && m && m.uniforms && m.uniforms.uWind) U = m.uniforms.uWind; });
  // after each frame's weather step, as a game writing its own uniform would
  const old = window.__media.post;
  window.__media.post = (f) => {
    const w = G.weather.wind, m = Math.hypot(w.x, w.z);
    if (U && m > 0) U.value.set(w.x / m, w.z / m, m / 10, U.value.w);
    if (old) old(f);
  };
})(); 0`;

export async function run(ctx) {
  const url = await ctx.serve();
  const page = await openGame(url, { session: sessionName('wind'), view: VIEWS.p, query: 'fresh&hour=11' });
  try {
    await page.ev('PROBE.start()');
    if (ctx.standIn) await page.P.eval(STAND_IN);
    const o = await page.ev(`(async () => {
      const G = __game;
      let U = null, UT = null, SRC = '';
      G.engine.scene.traverse((o) => {
        const m = o.material;
        if (U || !m || !m.uniforms || !m.uniforms.uWind) return;
        U = m.uniforms.uWind;
        UT = m.uniforms.uWindT || null;
        const text = (m.vertexShader || '') + '\\n' + (m.fragmentShader || '');
        const a = text.indexOf('// <one wind>'), b = text.indexOf('// </one wind>');
        if (a >= 0 && b > a) SRC = text.slice(a, b);
      });
      if (!U) return { pairs: [], why: 'no shader on the scene reads a wind uniform (uWind)' };
      const one = !!SRC && !!UT && typeof G.weather.windAt === 'function';
      let s = 12345;
      const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const pairs = [];
      const t0 = __media.frame;
      for (let i = 0; i < ${N}; i++) {
        await PROBE.frames(20);
        const x = Math.round(rnd() * 480 - 240), z = Math.round(rnd() * 480 - 240);
        const u = U.value;
        if (one) {
          const w = G.weather.windAt(x, z);
          pairs.push({ x, z, t: (__media.frame - t0) / 60, cpu: [w.x, w.z], gpu: null, W: [u.x, u.y, u.z, u.w], T: UT.value });
        } else {
          const w = G.weather.wind;
          pairs.push({ x, z, t: (__media.frame - t0) / 60, cpu: [w.x, w.z], gpu: [u.x * u.z, u.y * u.z] });
        }
      }
      if (!one) return { pairs };
      // the shaders' side: the chunk as the surfaces compile it, run where and when each sample was taken
      const cv = document.createElement('canvas');
      cv.width = pairs.length; cv.height = 1;
      const gl = cv.getContext('webgl2');
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) return { pairs: [], why: 'no WebGL2 float target to run the wind chunk on' };
      const sh = (type, src) => { const q = gl.createShader(type); gl.shaderSource(q, src); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); return q; };
      const prog = gl.createProgram();
      try {
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\\nvoid main() { gl_Position = vec4(0.0, 0.0, 0.0, 1.0); gl_PointSize = 1.0; }'));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\\nprecision highp float;\\n' + SRC + '\\nuniform vec2 uP;\\nout vec4 o;\\nvoid main() { o = vec4(windAt(uP), 0.0, 1.0); }'));
        gl.linkProgram(prog);
      } catch (e) { return { pairs: [], why: 'the wind chunk did not compile: ' + e.message }; }
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { pairs: [], why: 'the wind chunk did not link: ' + gl.getProgramInfoLog(prog) };
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, pairs.length, 1, 0, gl.RGBA, gl.FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.useProgram(prog);
      gl.bindVertexArray(gl.createVertexArray());
      const lP = gl.getUniformLocation(prog, 'uP'), lW = gl.getUniformLocation(prog, 'uWind'), lT = gl.getUniformLocation(prog, 'uWindT');
      pairs.forEach((p, i) => {
        gl.viewport(i, 0, 1, 1);
        gl.uniform2f(lP, p.x, p.z);
        gl.uniform4f(lW, p.W[0], p.W[1], p.W[2], p.W[3]);
        gl.uniform1f(lT, p.T);
        gl.drawArrays(gl.POINTS, 0, 1);
      });
      const out = new Float32Array(pairs.length * 4);
      gl.readPixels(0, 0, pairs.length, 1, gl.RGBA, gl.FLOAT, out);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      pairs.forEach((p, i) => { p.gpu = [out[i * 4], out[i * 4 + 1]]; delete p.W; delete p.T; });
      return { pairs, one: true };
    })()`, 300000);
    ctx.log?.(JSON.stringify(o.pairs.slice(0, 5)));
    return judge(o);
  } finally {
    await page.close();
  }
}
