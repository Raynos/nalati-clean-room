// Where the map's place names go (Gate 4, B20: "ngri's Table" and "The Running Ground" were cut at the map's right
// edge, and "Horse Master's Yurts" and "Aq Bulaq Camp" lay under other places' marks). Each name is tried above its
// mark, then below, right and left, and the first spot that is inside the map and over no other name and no mark is
// taken; where none is clear, the spot over the least is, and a name that could only go over another is left off.
// A name is never drawn past the map's edge.
// Pure: no page, so tests/map-labels.test.ts runs it under node.

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A name to place: its mark at (x, y), the mark's radius, and the name's measured size. */
export interface LabelIn {
  x: number;
  y: number;
  r: number;
  w: number;
  h: number;
}

const overlap = (a: Box, b: Box): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/**
 * The box of each name, in the order given (the first placed first: give the most wanted first), or null for a name
 * that has no spot clear of the names placed before it (a crowded corner keeps the more wanted names, whole, rather
 * than all of them over each other). `size` the map's side, `pad` the margin kept from its edge, `gap` between a mark
 * and its name, `marks` what no name goes over (every place's mark, the rider's arrow, the step's diamond).
 */
export function placeLabels(items: readonly LabelIn[], size: number, marks: readonly Box[], gap = 3, pad = 2): Array<Box | null> {
  const placed: Box[] = [];
  const out: Array<Box | null> = [];
  const clampX = (x: number, w: number): number => Math.max(pad, Math.min(size - pad - w, x));
  const clampY = (y: number, h: number): number => Math.max(pad, Math.min(size - pad - h, y));
  for (const it of items) {
    const { x, y, r, w, h } = it;
    // above, below, right, left of the mark, then those slid along their side; each kept inside the map
    const tries: Array<[number, number]> = [
      [x - w / 2, y - r - gap - h],
      [x - w / 2, y + r + gap],
      [x + r + gap, y - h / 2],
      [x - r - gap - w, y - h / 2],
      [x + r + gap, y - r - h],
      [x - r - gap - w, y - r - h],
      [x + r + gap, y + r],
      [x - r - gap - w, y + r],
      [x - w + r, y - r - gap - h],
      [x - r, y - r - gap - h],
      [x - w + r, y + r + gap],
      [x - r, y + r + gap],
      [x + r + gap, y - h * 1.5],
      [x - r - gap - w, y - h * 1.5],
      [x + r + gap, y + h * 0.5],
      [x - r - gap - w, y + h * 0.5],
    ];
    let best: Box | null = null;
    let bestCost = Infinity;
    let bestOver = Infinity;
    for (let i = 0; i < tries.length; i++) {
      const bx = clampX(tries[i][0], w), by = clampY(tries[i][1], h);
      const b: Box = { x0: bx, y0: by, x1: bx + w, y1: by + h };
      let over = 0;
      for (const o of placed) over += overlap(b, o);
      let cost = over * 4;
      for (const m of marks) cost += overlap(b, m) * 2;
      // a name pushed off its own side by the edge drifts from its mark: a little cost, so a clean spot wins
      cost += (Math.abs(bx - tries[i][0]) + Math.abs(by - tries[i][1])) * 0.5 + i * 0.01;
      if (cost < bestCost) {
        bestCost = cost;
        bestOver = over;
        best = b;
      }
      if (cost < 0.2) break;
    }
    if (best && bestOver < 0.5) {
      placed.push(best);
      out.push(best);
    } else out.push(null);
  }
  return out;
}

/** A square of half-side `r` round a point. */
export const around = (x: number, y: number, r: number): Box => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });
