// The bot's herding for the corner's job (order 2.3): where a rider should be,
// and how fast he should go there, to bring the flock over the ford and
// through the gate, and to fetch the one that breaks away. It is the same for
// the bot in the browser (tools/job/page.js, through the game's own stick)
// and for the test under node (tests/corner-job.test.ts, a rider with no
// horse under him). No game code: it sees only places.
//
// It keeps two grids of the corner (1.5 m cells). A ewe's: no cell under
// water over her knee, none with a hurdle, a post or a trunk in it, and not
// the bridge (sheep will not take it). The mare's: water to her knee, and
// room for her body. A flood over the ewe's grid from just inside the gate
// gives every place its way to the gate; a ewe's "way on" is down that flood.
//
// What it does each tick:
//   - rides the approach's own way first, if it has one (`via`);
//   - finds the flock (the largest body of the ewes not yet through, each
//     within 7 m of another) and the strays;
//   - a stray whose fright is over and who is not ahead of the flock is
//     fetched first: straight to the flock when it is near and the line is
//     clear, else along her own way on;
//   - else he drives the flock along its way on: he sits behind its hindmost
//     ewe and rides the way they are to go, at their pace (they lean to the
//     way a rider behind them is going, 7.4);
//   - when he is ahead of what he means to move he swings wide round it,
//     outside its reach of him;
//   - he never comes on faster than a trot within 25 m of a ewe (7.4: a source
//     closing faster than 7 m/s scatters them);
//   - when the flock has stopped going on he sits nearer;
//   - a stray that has not come two metres nearer the flock in forty seconds
//     is left, and the rest are taken on;
//   - a wolf coming in at them (order 3.2) is met first: he rides a pass at
//     him, at a gallop, at the place the wolf will be when he gets there, and
//     strikes as he goes by (`strike`). One pass; then back to the flock.
//
//   geo: { gate: {x,z,fx,fz}, ford: {x, half, north, south} or null, water(x, z), solid(x, z, r): a body of radius r will not fit there, deck(x, z): the bridge,
//          box: {x0, z0, nx, nz} the grids' ground, 1.5 m cells (default: the corner's) }
//   opt: { via: [{x,z}...], keep: metres behind the hindmost, ahead: metres of the way on he aims them at }
//   tick({ dt, rider: {x,z}, sheep: [{id,x,z,through,out,panic}], wolf?: {x,z,vx,vz,attack} }) -> { x, z, speed, mode, done, strike }

/** a ewe's reach of a rider, m (7.4); an animal of the view may carry its own (a mare with a foal: 14) */
const REACH = 9;
const LINK = 7;
/** the grids: the corner and a margin (a job elsewhere gives its own box) */
const CORNER_BOX = { x0: -72, z0: 122, nx: 70, nz: 84 };
const CS = 1.5;
/** a pass at a wolf: he strikes inside this, m, and goes at him this fast, m/s */
const STRIKE = 2.4, PASS = 9;
/** the mare wades this deep on the bot's way; a ewe this deep on hers */
const WADE = 0.5, KNEE = 0.3;

export function createHerder(geo, opt = {}) {
  const keep = opt.keep ?? 5.6;
  const ahead = opt.ahead ?? 12;
  const via = (opt.via ?? []).map((p) => ({ ...p }));
  const g = geo.gate, F = geo.ford ?? null;
  const { x0: X0, z0: Z0, nx: NX, nz: NZ } = geo.box ?? CORNER_BOX;
  let mode = 'via';
  // how near he sits: nearer when the flock has stopped going on
  let keepNow = keep, stallAt = 0, stallT = 0;
  // the stray he is fetching, how far she had to go when he last saw her gain, and the ones he has given up
  let fetching = -1, fetchAt = 0, fetchT = 0;
  const given = new Set();

  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const centre = (A) => ({ x: A.reduce((s, a) => s + a.x, 0) / A.length, z: A.reduce((s, a) => s + a.z, 0) / A.length });

  // ---------------------------------------------------------- the grids
  const mare = new Uint8Array(NX * NZ), ewe = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const x = X0 + (i + 0.5) * CS, z = Z0 + (j + 0.5) * CS, w = geo.water(x, z);
      mare[j * NX + i] = w <= WADE && !geo.solid(x, z, 0.8) ? 1 : 0;
      // a ewe's way is dry ground and the ford: the river's shallows beside it lead only to its bars
      const ford = !!F && Math.abs(x - F.x) <= F.half - 0.5 && z > F.north - 4 && z < F.south + 4;
      ewe[j * NX + i] = (ford ? w <= KNEE : w <= 0.02) && !geo.deck(x, z) && !geo.solid(x, z, 0.4) ? 1 : 0;
    }
  }
  const mid = (c) => ({ x: X0 + ((c % NX) + 0.5) * CS, z: Z0 + (((c / NX) | 0) + 0.5) * CS });
  const cell = (p) => {
    const i = Math.max(0, Math.min(NX - 1, Math.floor((p.x - X0) / CS))), j = Math.max(0, Math.min(NZ - 1, Math.floor((p.z - Z0) / CS)));
    return j * NX + i;
  };
  /** the open cell nearest a place */
  function nearestOpen(open, p) {
    const c = cell(p);
    if (open[c]) return c;
    const ci = c % NX, cj = (c / NX) | 0;
    let best = -1, bd = 1e9;
    for (let r = 1; r < 14 && best < 0; r++) {
      for (let j = cj - r; j <= cj + r; j++) {
        for (let i = ci - r; i <= ci + r; i++) {
          if (i < 0 || j < 0 || i >= NX || j >= NZ || !open[j * NX + i]) continue;
          const d = Math.hypot(X0 + (i + 0.5) * CS - p.x, Z0 + (j + 0.5) * CS - p.z);
          if (d < bd) { bd = d; best = j * NX + i; }
        }
      }
    }
    return best < 0 ? c : best;
  }
  const queue = new Int32Array(NX * NZ * 64);
  /**
   * Cells to the goal from every open cell, over open cells (a flood from the goal). With `shy`, a cell within
   * shy.r of (shy.x, shy.z) costs up to six times as much: the way found goes round that place, not through it.
   */
  function flood(open, goal, field, shy = null) {
    field.fill(1e9);
    field[goal] = 0;
    let head = 0, tail = 0;
    queue[tail++] = goal;
    while (head < tail) {
      const c = queue[head++];
      const ci = c % NX, cj = (c / NX) | 0, d = field[c];
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const i = ci + di, j = cj + dj;
          if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
          const n = j * NX + i;
          // no corner is cut past a closed cell
          if (!open[n] || (di && dj && (!open[cj * NX + i] || !open[j * NX + ci]))) continue;
          let w = di && dj ? 1.4142 : 1;
          if (shy) {
            const near = Math.hypot(X0 + (i + 0.5) * CS - shy.x, Z0 + (j + 0.5) * CS - shy.z);
            if (near < shy.r) w *= 1 + 5 * (1 - near / shy.r);
          }
          const nd = d + w;
          if (nd < field[n] - 1e-4 && tail < queue.length) { field[n] = nd; queue[tail++] = n; }
        }
      }
    }
  }
  /** a clear straight line between two places, by a grid */
  function clear(open, a, b) {
    const n = Math.ceil(dist(a, b) / (CS * 0.5));
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (!open[cell({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })]) return false;
    }
    return true;
  }
  /** from a place, the farthest cell down a flood that can be gone straight at, `steps` cells at most */
  function down(open, field, from, steps, sight = true) {
    let c = nearestOpen(open, from), far = null;
    for (let step = 0; step < steps; step++) {
      const ci = c % NX, cj = (c / NX) | 0;
      let best = c, bd = field[c];
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const i = ci + di, j = cj + dj;
          if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
          const n = j * NX + i;
          if (!open[n] || (di && dj && (!open[cj * NX + i] || !open[j * NX + ci]))) continue;
          if (field[n] < bd) { bd = field[n]; best = n; }
        }
      }
      if (best === c) break;
      c = best;
      const p = mid(c);
      if (step < 2 || !sight || clear(open, from, p)) far = p;
      else break;
    }
    return far;
  }

  // the ewes' way: a flood from just inside the gate
  const inside = { x: g.x + g.fx * 1.6, z: g.z + g.fz * 1.6 };
  const beyond = { x: g.x + g.fx * 7, z: g.z + g.fz * 7 };
  const toGate = new Float32Array(NX * NZ);
  flood(ewe, nearestOpen(ewe, inside), toGate);
  /** how far a place is from the gate by a ewe's way, m */
  const left = (p) => toGate[nearestOpen(ewe, p)] * CS;
  /** the way on from a place: `ahead` metres down the ewes' flood, or on through the gate when it is near */
  function wayOn(p) {
    const s = (p.x - g.x) * g.fx + (p.z - g.z) * g.fz;
    if (left(p) < 5 && s < 0.5) return beyond;
    return down(ewe, toGate, p, Math.round(ahead / CS)) ?? beyond;
  }

  // the mare's way: a flood from where he means to be, made again when that moves a cell
  const toPlace = new Float32Array(NX * NZ);
  let placeFor = -1;
  /** the place to ride at now to come to t */
  function steer(r, t) {
    if (clear(mare, r, t)) return t;
    const goal = nearestOpen(mare, t);
    if (goal !== placeFor) { placeFor = goal; flood(mare, goal, toPlace); }
    return down(mare, toPlace, r, 14) ?? t;
  }
  // his way round a body he is ahead of: the same flood, shy of the body, made again four times a second
  let roundT = 0;
  function round(r, t, c, shy, dt) {
    roundT -= dt;
    if (roundT <= 0 || placeFor !== -2) {
      roundT = 0.25;
      placeFor = -2;
      flood(mare, nearestOpen(mare, t), toPlace, { x: c.x, z: c.z, r: shy });
    }
    return down(mare, toPlace, r, 4, false) ?? t;
  }

  // ---------------------------------------------------------- the flock
  /** the largest body of them, and the rest */
  function bodies(A) {
    const seen = new Set();
    let best = [];
    for (const a of A) {
      if (seen.has(a)) continue;
      const body = [a];
      seen.add(a);
      for (let i = 0; i < body.length; i++) for (const b of A) if (!seen.has(b) && dist(b, body[i]) <= LINK) { seen.add(b); body.push(b); }
      if (body.length > best.length) best = body;
    }
    return { flock: best, strays: A.filter((a) => !best.includes(a)) };
  }

  /**
   * Where to ride to move the body at c the way (ux, uz) from `back` metres behind its middle. Behind it, he rides
   * the way it is to go, closing on his place there; ahead of it or beside it, he goes round it to that place,
   * shy of its reach of him.
   */
  function behind(r, c, ux, uz, back, extent, dt, REACH) {
    const p = { x: c.x - ux * back, z: c.z - uz * back };
    const rx = r.x - c.x, rz = r.z - c.z, rl = Math.hypot(rx, rz) || 1e-6;
    const rear = -(rx * ux + rz * uz) / rl; // 1 dead behind, -1 dead ahead
    const on = (p.x - r.x) * ux + (p.z - r.z) * uz; // how far short of his place he is, along their way
    const off = Math.abs((p.x - r.x) * uz - (p.z - r.z) * ux);
    if (rear > 0.6 && off < 3.5) return { t: steer(r, { x: p.x + ux * 5, z: p.z + uz * 5 }), speed: Math.max(0, 0.7 + on * 0.9) + off * 0.3, wide: false };
    if (rear > 0.25 || rl > extent + REACH + 12) return { t: steer(r, p), speed: 99, wide: false };
    return { t: round(r, p, c, Math.min(extent + REACH + 1, back + extent), dt), speed: 99, wide: true };
  }

  return {
    get mode() { return mode; },
    left,
    tick(o) {
      const r = o.rider;
      const out = o.sheep.filter((a) => !a.through && !a.out);
      const nearest = out.reduce((m, a) => Math.min(m, dist(a, r)), 1e9);
      // the reach of the most skittish still out: a rider at a canter is felt this far off (7.4: an eighth more for each m/s)
      const reach = out.reduce((m, a) => Math.max(m, a.reach ?? REACH), REACH);
      const fast = nearest > reach * 2 + 7 ? 8 : 4.4;
      // a wolf coming in: a pass at him first, at the place he will be when the rider gets there
      const w = o.wolf;
      if (w && w.attack) {
        mode = 'pass';
        const d = dist(r, w);
        const t = Math.min(1.2, d / PASS);
        const at = { x: w.x + (w.vx ?? 0) * t, z: w.z + (w.vz ?? 0) * t };
        const ux = at.x - r.x, uz = at.z - r.z, ul = Math.hypot(ux, uz) || 1;
        // aim a little through him, so the pass goes on by
        const p = { x: at.x + (ux / ul) * 3, z: at.z + (uz / ul) * 3 };
        const s = clear(mare, r, p) ? p : steer(r, p);
        return { x: s.x, z: s.z, speed: PASS, mode, done: false, strike: d < STRIKE };
      }
      if (via.length) {
        mode = 'via';
        if (dist(r, via[0]) < 3.5) via.shift();
        if (via.length) return { x: via[0].x, z: via[0].z, speed: fast, mode, done: false };
      }
      if (!out.length) {
        mode = 'done';
        const p = { x: g.x - g.fx * 9, z: g.z - g.fz * 9 };
        const t = steer(r, p);
        return { x: t.x, z: t.z, speed: dist(r, p) < 2.5 ? 0 : Math.min(fast, 4.4), mode, done: true };
      }
      const { flock, strays } = bodies(out);
      const fc = centre(flock);
      const fl = left(fc);
      // a stray whose fright is over, not ahead of the flock on the way (one ahead of it is met on the way)
      const calm = strays.filter((a) => !(a.panic > 0) && !given.has(a.id) && left(a) > fl - 5);
      let c, goal, extent = 0, extentBack = 0, key, back, near = reach;
      if (calm.length) {
        const s = calm.reduce((m, a) => (dist(a, r) < dist(m, r) ? a : m), calm[0]);
        mode = 'fetch';
        c = { x: s.x, z: s.z };
        // forty seconds on one that will not come: she is left, and the rest are taken on
        const dt = o.dt ?? 1 / 60, to = dist(c, fc);
        if (fetching !== s.id || to < fetchAt - 2) { fetching = s.id; fetchAt = to; fetchT = 0; }
        else if ((fetchT += dt) > 40) given.add(s.id);
        goal = dist(c, fc) < 18 && clear(ewe, c, fc) ? fc : wayOn(c);
        key = s.id;
        // a mare with a foal is moved from farther off than a ewe: he sits back by as much more
        near = s.reach ?? REACH;
        back = (keep + 0.4) * (near / REACH);
      } else {
        mode = 'drive';
        c = fc;
        goal = wayOn(c);
        extent = flock.reduce((m, a) => Math.max(m, dist(a, c)), 0);
        key = 0;
        near = flock.reduce((m, a) => Math.max(m, a.reach ?? REACH), REACH);
        back = keep;
      }
      let ux = goal.x - c.x, uz = goal.z - c.z;
      const ul = Math.hypot(ux, uz) || 1;
      ux /= ul;
      uz /= ul;
      if (mode === 'drive') {
        extentBack = Math.min(4, flock.reduce((m, a) => Math.max(m, -((a.x - c.x) * ux + (a.z - c.z) * uz)), 0));
        // they have not gone on these eight seconds: sit nearer; going again, ease back
        stallT += o.dt ?? 1 / 60;
        if (Math.abs(fl - stallAt) > 1.5) { stallAt = fl; stallT = 0; keepNow = Math.min(keep, keepNow + 0.8); }
        else if (stallT > 8) { stallT = 0; keepNow = Math.max(2.4, keepNow - 0.8); }
        back = keepNow * (1 + (near / REACH - 1) * 0.5);
      }
      const b = behind(r, c, ux, uz, extentBack + back, extent, o.dt ?? 1 / 60, near);
      return { x: b.t.x, z: b.t.z, speed: Math.min(fast, b.speed), mode: b.wide ? mode + ':round' : mode, done: false };
    },
  };
}
