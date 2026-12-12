// The frame page: the frame log drawn over the running game, with the build's
// commit. Opened with ?frames in the address, or by adding #frames to the
// address of a game already running (no reload, so the log is that session's).
//
// It reads the log once a second; the game loop never waits on it. Machines
// read the root's data attributes: data-commit, data-frames (in the last ten
// minutes), data-total (since load). tools/gate/frame-log.mjs is one.

import { BUILD_COMMIT, BUILD_DIRTY } from '../core/build.ts';
import { type FrameLog, frameLog } from '../core/frame-log.ts';

const W = 300;
const H = 80;
/** the chart's ceiling, in ms */
const TOP = 50;

const fmt = (ms: number): string => ms.toFixed(1);
const clock = (ms: number): string => {
  const s = Math.round(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

export function mountFrames(log: FrameLog = frameLog): () => void {
  const root = document.createElement('div');
  root.id = 'frame-log';
  root.dataset.commit = BUILD_COMMIT;
  root.dataset.dirty = String(BUILD_DIRTY);
  root.style.cssText =
    'position:fixed;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));z-index:2147483000;' +
    'pointer-events:none;background:rgba(8,12,20,0.82);color:#e8e4da;padding:8px 10px;border-radius:6px;' +
    'font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre;';
  const head = document.createElement('div');
  const stats = document.createElement('div');
  const canvas = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.cssText = `display:block;width:${W}px;height:${H}px;margin-top:6px;`;
  const foot = document.createElement('div');
  foot.style.opacity = '0.7';
  root.append(head, stats, canvas, foot);
  document.body.appendChild(root);
  head.textContent = 'commit ' + BUILD_COMMIT + (BUILD_DIRTY ? ' (uncommitted changes)' : '');

  const ctx = canvas.getContext('2d');
  const colMax = new Float32Array(W);
  const colSum = new Float32Array(W);
  const colN = new Uint32Array(W);

  const draw = (): void => {
    const s = log.summary();
    root.dataset.frames = String(s.frames);
    root.dataset.total = String(s.total);
    stats.textContent =
      `frames ${s.frames} in ${clock(s.spanMs)} (${s.total} since load)\n` +
      `p50 ${fmt(s.p50)}  p95 ${fmt(s.p95)}  p99 ${fmt(s.p99)}  max ${fmt(s.max)} ms\n` +
      `mean ${fmt(s.mean)} ms  over 33 ms: ${s.over33}`;
    foot.textContent = `last ${clock(s.spanMs)}: max (amber), mean (white); lines 16.7, 33.3 ms`;
    if (!ctx) return;
    // one column per slice of time: the slowest frame in it, and the mean
    colMax.fill(0);
    colSum.fill(0);
    colN.fill(0);
    const span = Math.max(1, s.spanMs);
    let t = 0;
    log.forEach((ms) => {
      const c = Math.min(W - 1, Math.floor((t / span) * W));
      t += ms;
      if (ms > colMax[c]) colMax[c] = ms;
      colSum[c] += ms;
      colN[c]++;
    }, s.frames);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const y = (ms: number): number => H - (Math.min(ms, TOP) / TOP) * H;
    ctx.fillStyle = 'rgba(255,190,80,0.85)';
    for (let c = 0; c < W; c++) if (colN[c]) ctx.fillRect(c, y(colMax[c]), 1, H - y(colMax[c]));
    ctx.fillStyle = '#f4f0e6';
    for (let c = 0; c < W; c++) if (colN[c]) ctx.fillRect(c, y(colSum[c] / colN[c]) - 1, 1, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, Math.round(y(1000 / 60)), W, 1);
    ctx.fillRect(0, Math.round(y(1000 / 30)), W, 1);
  };

  draw();
  const timer = window.setInterval(draw, 1000);
  return () => {
    window.clearInterval(timer);
    root.remove();
  };
}
