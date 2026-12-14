// Order 1.11, appendix A item 13: the stretched frame. The camera's shape
// equals the window's at three sizes: the phone (402 x 874), the phone on its
// side (874 x 402) and the desktop (1440 x 900). The camera's shape is read from
// what it draws with, its projection matrix (the frustum's width over its
// height, P[5] / P[0]), so a lens shift that bends the frustum is seen as well
// as a wrong `aspect`. Within 1%. V1's lens shift for a wide screen calls
// setViewOffset(1, 1, ...), which sets the aspect to 1 (src/core/camera.ts:199).
//
// The stand-in (--stand-in, for the pass case before the fix): the lens shift
// kept and the aspect put back to the window's after each setViewOffset, from
// outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'aspect';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A13';

const TOL = 0.01;

/** obs: [{ view, window, frustum }] */
export function judge(obs) {
  const bad = obs.filter((o) => !(Math.abs(o.frustum / o.window - 1) <= TOL));
  const f = (o) => `${o.view} ${o.size} window ${o.window.toFixed(3)} camera ${o.frustum.toFixed(3)}`;
  if (obs.length < 3) return { ok: false, line: `only ${obs.length} of 3 sizes read` };
  return bad.length
    ? { ok: false, line: `the camera's shape is not the window's at ${bad.length} of ${obs.length} sizes: ${bad.map(f).join('; ')}` }
    : { ok: true, line: `the camera's shape is the window's at ${obs.map((o) => `${o.view} ${o.size}`).join(', ')} (within 1%)` };
}

export const selfTest = [
  { what: 'three sizes, each the window', ok: true, obs: [{ view: 'p', size: '402x874', window: 0.46, frustum: 0.4601 }, { view: 'l', size: '874x402', window: 2.174, frustum: 2.17 }, { view: 'd', size: '1440x900', window: 1.6, frustum: 1.6 }] },
  { what: 'a wide screen squeezed to a square', ok: false, obs: [{ view: 'p', size: '402x874', window: 0.46, frustum: 0.46 }, { view: 'l', size: '874x402', window: 2.174, frustum: 1 }, { view: 'd', size: '1440x900', window: 1.6, frustum: 1 }] },
  { what: 'a size not read', ok: false, obs: [{ view: 'p', size: '402x874', window: 0.46, frustum: 0.46 }] },
];

const STAND_IN = `(() => {
  const cam = window.__game.engine.camera;
  const set = cam.setViewOffset.bind(cam);
  cam.setViewOffset = (...a) => { set(...a); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  // a shift already set at boot
  if (cam.view && cam.view.enabled) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
})(); 0`;

export async function run(ctx) {
  const url = await ctx.serve();
  const obs = [];
  for (const view of ['p', 'l', 'd']) {
    const page = await openGame(url, { session: sessionName('aspect-' + view), view: VIEWS[view], touch: view !== 'd', query: 'fresh' });
    try {
      if (ctx.standIn) await page.P.eval(STAND_IN);
      const o = await page.ev(`PROBE.start().then(() => { __media.real = 4; return PROBE.frames(40); }).then(() => {
        const e = __game.engine.camera.projectionMatrix.elements;
        return { window: innerWidth / innerHeight, frustum: e[5] / e[0], aspect: __game.engine.camera.aspect, size: innerWidth + 'x' + innerHeight };
      })`);
      ctx.log?.(`${view}: ${JSON.stringify(o)}`);
      obs.push({ view, ...o });
    } finally {
      await page.close();
    }
  }
  return judge(obs);
}
