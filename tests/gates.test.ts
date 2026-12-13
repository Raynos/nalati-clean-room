// Order 8.9b, the gameplay half: at each of the valley's four gates a rider of the valley meets the player and turns
// him back with a line of his own (src/play/gates.ts), instead of V1's bare "Turn back" at the map's edge.
import assert from 'node:assert/strict';
import { GATE_MEN, GATES, Gates } from '../src/play/gates.ts';
import { getPoi, HALF } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const said = fn();
  passed++;
  console.log(`ok - ${name}${said ? ': ' + said : ''}`);
}

test('four gates, four men, each with his own line', () => {
  const gates = new Set(GATE_MEN.map((m) => m.gate));
  assert.deepEqual([...gates].sort(), ['gate_east', 'gate_north', 'gate_south', 'gate_west']);
  const lines = new Set(GATE_MEN.map((m) => m.line));
  assert.equal(lines.size, 4, 'no two say the same');
  for (const m of GATE_MEN) {
    assert.ok(m.line.length > 40 && m.line.length <= 140, `${m.name}: a line of his own, short enough to read (${m.line.length})`);
    assert.ok(!/^turn back\.?$/i.test(m.line), `${m.name} says more than V1's "Turn back"`);
  }
  return GATE_MEN.map((m) => m.name).join(', ');
});

test('riding out up each road: its man rides out to meet you, faces you and says his line once', () => {
  const out: string[] = [];
  for (const man of GATE_MEN) {
    const G = new Gates();
    const g = getPoi(man.gate);
    const d = Math.hypot(g.x, g.z), ux = g.x / d, uz = g.z / d;
    const me = G.riders.find((r) => r.man === man)!;
    // his post: on the road inside the gate, facing in
    assert.ok(Math.abs(Math.hypot(me.post.x, me.post.z) - (d - GATES.inside)) < 0.01, `${man.name} stands ${GATES.inside} m inside`);
    const said: string[] = [];
    let metAt = -1;
    // ride out from 150 m inside at 8 m/s to the edge and lean on it 20 s
    for (let t = 0; t < 60; t += 1 / 30) {
      const r = Math.min(HALF + 2, d - 150 + 8 * t);
      const met = G.update(1 / 30, { x: ux * r, z: uz * r });
      if (met) {
        said.push(met.man.name);
        if (metAt < 0) metAt = Math.hypot(ux * r - g.x, uz * r - g.z);
      }
    }
    assert.deepEqual(said, [man.name], `${man.name} alone met you, once`);
    assert.ok(metAt <= GATES.near && metAt > GATES.near - 1, `met ${metAt.toFixed(1)} m short of the gate`);
    // he rode out toward you and faces you
    const px = ux * (HALF + 2), pz = uz * (HALF + 2);
    const moved = Math.hypot(me.x - me.post.x, me.z - me.post.z);
    const reach = Math.min(GATES.meet, Math.hypot(px - me.post.x, pz - me.post.z) - GATES.apart);
    assert.ok(Math.abs(moved - reach) < 0.5, `${man.name} rode out ${moved.toFixed(1)} m`);
    assert.ok(Math.hypot(px - me.x, pz - me.z) >= GATES.apart - 0.1, 'and keeps his horse off yours');
    const face = Math.atan2(px - me.x, pz - me.z);
    assert.ok(Math.abs(Math.atan2(Math.sin(face - me.yaw), Math.cos(face - me.yaw))) < 0.1, `${man.name} faces you`);
    // the edge's word is his
    assert.equal(G.nearest(px, pz)?.man, man, 'at the edge, his word');
    out.push(`${man.name} met at ${metAt.toFixed(0)} m`);
  }
  return out.join('; ');
});

test('ridden back into the valley he goes back to his post, and says it again only after', () => {
  const G = new Gates();
  const man = GATE_MEN[0];
  const g = getPoi(man.gate);
  const me = G.riders.find((r) => r.man === man)!;
  let n = 0;
  const at = (k: number) => ({ x: g.x * k, z: g.z * k });
  for (let i = 0; i < 300; i++) if (G.update(1 / 30, at(1))) n++;
  // back 30 m: not again on coming up once more
  for (let i = 0; i < 300; i++) if (G.update(1 / 30, at((244 - 30) / 244))) n++;
  assert.ok(Math.hypot(me.x - me.post.x, me.z - me.post.z) < 0.1, 'back at his post');
  for (let i = 0; i < 300; i++) if (G.update(1 / 30, at(1))) n++;
  assert.equal(n, 1, 'within the valley\'s edge, said once');
  // 60 m back in, then up again: said again
  for (let i = 0; i < 30; i++) G.update(1 / 30, at((244 - 60) / 244));
  for (let i = 0; i < 300; i++) if (G.update(1 / 30, at(1))) n++;
  assert.equal(n, 2, 'again once you have been away');
  // the middle of the valley is no gate's
  assert.equal(G.nearest(0, 0), null);
});

test('a game begun at the ford, by the South Road\'s gate, is not turned back: only riding out to the gate is', () => {
  const G = new Gates();
  const ford = getPoi('start');
  let n = 0;
  // two minutes about the ford: every way round it, out to 9 m
  for (let i = 0; i < 30 * 120; i++) {
    const a = i * 0.05, r = 9 * Math.abs(Math.sin(i * 0.013));
    if (G.update(1 / 30, { x: ford.x + Math.cos(a) * r, z: ford.z + Math.sin(a) * r })) n++;
  }
  assert.equal(n, 0, 'nothing said at the ford');
  // off the road beside the gate, along the valley's edge, he lets you be
  for (let i = 0; i < 300; i++) if (G.update(1 / 30, { x: 60, z: 240 })) n++;
  assert.equal(n, 0, 'nothing said 60 m off the road');
  return `the ford ${(244 - ford.z).toFixed(0)} m short of the gate`;
});

console.log(`${passed} passed`);
