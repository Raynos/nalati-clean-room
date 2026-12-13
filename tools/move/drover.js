// The bot's driving for the move down (order 7.5): where the player should be, and how fast he should go
// there, to rope the loads at the high camp and bring the herd down the route behind the string. The same for
// the bot in the browser (tools/move/page.js, through the game's own stick) and the test under node
// (tests/move.test.ts, a rider with no horse under him). No game code: it sees only places, and the route as
// the move gives it (at(s), find(x, z)).
//
// What it does each tick:
//   - at the high camp: rides to the nearest load no one is roping and stands at it until it is roped
//     (`skip`: loads it leaves, to prove a load not roped is lost);
//   - on the road he keeps the back (the front goes on with the camp's riders on its flanks; one left behind is
//     lost): one at the back off the route, her fright over, is fetched first: he rides round to her far side
//     from the rest of the herd (from the road, if there is no rest) and walks her to them; one he has not
//     brought 10 m nearer them in a minute and a half is left;
//   - else he rides drag: behind the rear, on its far side from the way on (they lean to the way a rider behind
//     them is going, and the route is the way they know);
//   - one at the back that has not come 3 m on along the route in `STUCK` s (caught in the river by the bridge's
//     end, or pressed against a ledge) he leaves, and drives the rest: she is lost behind, as a herder would lose
//     her who must bring the others on;
//   - he never comes on faster than a walk within `calm` m of an animal (7.4: a source closing fast scatters
//     them), and never at all at a brink.
//
//   tick({ dt, rider: {x, z}, phase, loads: [{id, x, z, roped, taken}], herd: [{id, x, z, s, off, panic}],
//          brink: [s0, s1] }) -> { x, z, speed, mode }

const CALM = 13;
const TOP = 6;
/** the rear is the hindmost and those within this of her along the route, m; one farther than `OFF` m off the route is fetched */
const REAR = 25;
const OFF = 14;
const STUCK = 45;

export function createDrover(route, opt = {}) {
  const keep = opt.keep ?? 9;
  const skip = new Set(opt.skip ?? []);
  /** each stray he has fetched: how long, and how far from the others she was when he began; those given up */
  const fetched = new Map();
  const given = new Set();
  /** each one at the back: the farthest on she has been, and how long since */
  const best = new Map();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function calm(r, herd, want) {
    let near = Infinity;
    for (const h of herd) near = Math.min(near, dist(r, h));
    return near < CALM ? Math.min(want, 2.2) : want;
  }

  return {
    tick(v) {
      const r = v.rider;
      if (v.phase === 'load') {
        const open = v.loads.filter((l) => !l.roped && !l.taken && !skip.has(l.id));
        if (!open.length) return { x: r.x, z: r.z, speed: 0, mode: 'wait' };
        open.sort((a, b) => dist(r, a) - dist(r, b));
        const l = open[0], d = dist(r, l);
        return { x: l.x, z: l.z, speed: d < 1.2 ? 0 : Math.min(TOP, d * 0.9), mode: 'rope' };
      }
      const herd = v.herd.filter((h) => !given.has(h.id));
      if (!herd.length) {
        const end = route.at(route.length);
        return { x: end.x, z: end.z, speed: Math.min(TOP, dist(r, end) * 0.5), mode: 'in' };
      }
      // the rear: the hindmost on the route and those within `rearSpan` of it. The front goes on with the riders on
      // the flanks; he keeps the back, where one left behind is lost
      const hind = Math.min(...herd.map((h) => h.s));
      const rear = herd.filter((h) => h.s < hind + REAR);
      for (const h of rear) {
        const b = best.get(h.id) ?? { s: h.s, t: 0 };
        best.set(h.id, b);
        if (h.s > b.s + 3) {
          b.s = h.s;
          b.t = 0;
        } else if ((b.t += v.dt ?? 1 / 60) > STUCK && rear.length < herd.length) given.add(h.id);
      }
      // one off the route at the back, her fright over: round to her far side from the road and walk her onto it
      const off = rear.filter((h) => h.off > OFF && h.panic <= 0 && !given.has(h.id));
      if (off.length) {
        off.sort((a, b) => a.s - b.s);
        const h = off[0];
        // to the others: the nearest of those on the route; with none, the route a little on from her
        const on = herd.filter((o) => o.off <= OFF);
        let onto = route.at(h.s + 8);
        if (on.length) onto = on.reduce((b, o) => (dist(o, h) < dist(b, h) ? o : b), on[0]);
        const gapNow = dist(h, onto);
        const f = fetched.get(h.id) ?? { t: 0, from: gapNow };
        fetched.set(h.id, f);
        f.t += v.dt ?? 1 / 60;
        if (gapNow < f.from - 10) {
          f.t = 0;
          f.from = gapNow;
        }
        if (f.t > 90) given.add(h.id);
        const gap = Math.hypot(h.x - onto.x, h.z - onto.z) || 1;
        const nx = (h.x - onto.x) / gap, nz = (h.z - onto.z) / gap;
        const behind = { x: h.x + nx * 8, z: h.z + nz * 8 };
        if (dist(r, behind) > 4) {
          // round her wide, outside her reach of him
          const side = { x: h.x - nz * 17 + nx * 4, z: h.z + nx * 17 + nz * 4 };
          const go = dist(r, h) < 16 && dist(r, behind) > 10 ? side : behind;
          return { x: go.x, z: go.z, speed: calm(r, [h], Math.min(TOP, 1 + dist(r, go))), mode: 'round' };
        }
        return { x: onto.x, z: onto.z, speed: 2.2, mode: 'fetch' };
      }
      // drag: behind the rear, on its far side from the way on
      const cx = rear.reduce((q, h) => q + h.x, 0) / rear.length, cz = rear.reduce((q, h) => q + h.z, 0) / rear.length;
      const ahead = route.at(hind + 15);
      let ux = ahead.x - cx, uz = ahead.z - cz;
      const ul = Math.hypot(ux, uz);
      if (ul < 1) [ux, uz] = [ahead.dx, ahead.dz];
      else [ux, uz] = [ux / ul, uz / ul];
      let spread = 0;
      for (const h of rear) spread = Math.max(spread, (cx - h.x) * ux + (cz - h.z) * uz);
      const back = spread + keep;
      let p = { x: cx - ux * back, z: cz - uz * back };
      // on the road behind the hindmost where the road bends back on itself (the climb's hairpins): a point straight
      // behind the rear there is over the edge, and from there he would press them off it
      const onRoad = route.at(Math.max(0, hind - keep));
      const bend = route.at(Math.max(0, hind - keep - 15));
      if (onRoad.dx * bend.dx + onRoad.dz * bend.dz < 0.6 || onRoad.dx * ahead.dx + onRoad.dz * ahead.dz < 0.6) p = { x: onRoad.x, z: onRoad.z };
      const d = dist(r, p);
      let speed = d < 1 ? 0 : Math.min(TOP, 1.2 + d * 0.6);
      if (v.brink && hind > v.brink[0] - 30 && hind < v.brink[1] + 10) speed = Math.min(speed, 1.9);
      return { x: p.x, z: p.z, speed: calm(r, herd, speed), mode: 'drag' };
    },
  };
}
