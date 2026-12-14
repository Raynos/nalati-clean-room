// Paints the zone as a map: soft relief, water, roads, woods. Used by the
// minimap and the full map screen. Pure canvas 2D, done once at load: in
// slices over the first frames (paintMapSoon), not on the title's path.

import { HALF, newSurface, type Zone } from '../world/layout.ts';

export function paintMap(zone: Zone, size = 384): HTMLCanvasElement {
  const rows = paintRows(zone, size);
  for (let r = rows.next(); ; r = rows.next()) if (r.done) return r.value;
}

/**
 * The map painted a few rows a frame, `budgetMs` of each, from the frame after next; `done` gets it when the last row
 * is in. Painted whole at once it held the page 0.2 s on the proxy phone just before the title (7.18), where nothing
 * shows it.
 */
export function paintMapSoon(zone: Zone, size: number, done: (map: HTMLCanvasElement) => void, budgetMs = 4): void {
  const rows = paintRows(zone, size);
  const slice = (): void => {
    const t0 = performance.now();
    for (;;) {
      const r = rows.next();
      if (r.done) {
        done(r.value);
        return;
      }
      if (performance.now() - t0 > budgetMs) break;
    }
    requestAnimationFrame(slice);
  };
  requestAnimationFrame(() => requestAnimationFrame(slice));
}

/** The painting, a row at a time: it yields after each row and returns the canvas. */
function* paintRows(zone: Zone, size: number): Generator<void, HTMLCanvasElement> {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const s = newSurface();
  const step = (HALF * 2) / size;
  let prevRow = new Float32Array(size);
  let row = new Float32Array(size);
  for (let j = 0; j < size; j++) {
    const z = -HALF + (j + 0.5) * step;
    for (let i = 0; i < size; i++) {
      const x = -HALF + (i + 0.5) * step;
      const h = zone.heightAt(x, z);
      row[i] = h;
      zone.surfaceAt(x, z, s);
      // relief: light from the north-west, as map makers do
      const hw = i > 0 ? row[i - 1] : h;
      const hn = j > 0 ? prevRow[i] : h;
      const shade = Math.max(0.62, Math.min(1.3, 1 + ((h - hw) + (h - hn)) * 0.11));
      let r = 142, g = 172, b = 98;
      const mix = (R: number, G: number, B: number, k: number): void => {
        r += (R - r) * k;
        g += (G - g) * k;
        b += (B - b) * k;
      };
      mix(120, 160, 118, s.alpine);
      mix(186, 178, 104, s.tall * 0.8);
      mix(66, 104, 74, s.forest);
      mix(200, 160, 190, s.flower * 0.45);
      mix(196, 190, 176, s.gravel);
      mix(146, 140, 146, s.rock);
      mix(244, 246, 252, s.snow);
      mix(214, 186, 134, Math.max(s.road, s.pad * 0.7));
      r *= shade;
      g *= shade;
      b *= shade;
      const wd = zone.waterDepthAt(x, z);
      if (wd > 0) {
        const k = Math.min(1, 0.65 + wd * 0.25);
        r += (86 - r) * k;
        g += (156 - g) * k;
        b += (198 - b) * k;
      }
      // faint contour every 12 m of climb
      if (j > 0 && i > 0 && (Math.floor(h / 12) !== Math.floor(hw / 12) || Math.floor(h / 12) !== Math.floor(hn / 12))) {
        r *= 0.86;
        g *= 0.86;
        b *= 0.84;
      }
      const o = (j * size + i) * 4;
      d[o] = Math.min(255, r);
      d[o + 1] = Math.min(255, g);
      d[o + 2] = Math.min(255, b);
      d[o + 3] = 255;
    }
    const t = prevRow;
    prevRow = row;
    row = t;
    yield;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
