// The sound of the valley (docs/V2-BUILD.md order 5.13b): the air of each place by the hour.
//  - the marsh, the meadow, the ridge and the camp, each at the four parts of the day, at a real place of each: none
//    is silent, and each place sounds unlike the others at the same hour;
//  - the marsh's frogs wake at dusk, the meadow's grasshoppers sing in the sun and not at night, the ridge has its wind;
//  - every bed is a loop the engine makes, and the two this order made render clean (no sample over -1 dBFS, no step
//    at the seam larger than the largest inside the loop).
// Run: node tests/valley-sound.test.ts

import assert from 'node:assert/strict';
import { LOOP_IDS } from '../src/audio/audio.ts';
import { renderKey } from '../src/audio/synth/render.ts';
import type { TimePhase } from '../src/game/contract.ts';
import { VALLEY_BEDS, valleyAir, type ValleyAir } from '../src/play/valley-sound.ts';
import { POIS } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const at = (id: string) => POIS.find((p) => p.id === id)!;
// a real place of each kind, with its ground's height (the zone cameras' grounds, docs/look/cameras/zone.json)
const PLACES: Record<string, { x: number; z: number; h: number }> = {
  marsh: { x: at('reed_marsh').x, z: at('reed_marsh').z, h: 2 },
  meadow: { x: at('wolf_meadows').x, z: at('wolf_meadows').z, h: 4.4 },
  ridge: { x: at('leopard_crags').x, z: at('leopard_crags').z, h: 71 },
  camp: { x: at('camp').x, z: at('camp').z, h: 0.4 },
};
const PHASES: TimePhase[] = ['dawn', 'day', 'dusk', 'night'];
const air = (place: string, ph: TimePhase): ValleyAir => {
  const p = PLACES[place];
  return valleyAir(ph, p.x, p.z, p.h);
};
const total = (a: ValleyAir): number => VALLEY_BEDS.reduce((s, k) => s + a[k], 0);

test('each bed is a loop the engine makes', () => {
  for (const b of VALLEY_BEDS) assert.ok(LOOP_IDS.includes(b), `${b}: no such loop`);
});

test('each place at each hour has its air, and no two places sound alike', () => {
  const lines: string[] = [];
  for (const ph of PHASES) {
    const seen = new Set<string>();
    for (const place of Object.keys(PLACES)) {
      const a = air(place, ph);
      assert.ok(total(a) > 0.3, `${place} at ${ph} is near silent: ${JSON.stringify(a)}`);
      for (const k of VALLEY_BEDS) assert.ok(a[k] >= 0 && a[k] <= 1.2, `${place} at ${ph}: ${k} ${a[k]}`);
      // which beds lead there
      const lead = VALLEY_BEDS.filter((k) => a[k] >= 0.3).sort().join('+');
      assert.ok(!seen.has(lead), `${place} at ${ph} sounds like another place: ${lead}`);
      seen.add(lead);
      if (ph === 'day') lines.push(`${place} ${lead}`);
    }
  }
  return 'by day: ' + lines.join(', ');
});

test('the marsh wakes at dusk, the meadow sings in the sun, the ridge has its wind', () => {
  assert.ok(air('marsh', 'night').marsh > air('marsh', 'day').marsh * 3);
  assert.ok(air('meadow', 'day').meadow_insects > 0.4 && air('meadow', 'night').meadow_insects === 0);
  assert.ok(air('meadow', 'night').crickets_night > 0.3 && air('meadow', 'day').crickets_night === 0);
  for (const ph of PHASES) assert.ok(air('ridge', ph).wind_high > 0.4 && air('meadow', ph).wind_high === 0);
  // the camp is heard only at the camp, the marsh only at the marsh
  for (const ph of PHASES) {
    assert.equal(air('meadow', ph).camp_life, 0);
    assert.equal(air('meadow', ph).marsh, 0);
  }
});

const SR = 24000;
test('the marsh and the meadow\'s insects render clean', () => {
  const lines: string[] = [];
  for (const id of ['marsh', 'meadow_insects']) {
    const x = renderKey('l:' + id, SR).ch[0];
    let peak = 0;
    let sum = 0;
    let big = 0;
    for (let i = 0; i < x.length; i++) {
      assert.ok(Number.isFinite(x[i]));
      peak = Math.max(peak, Math.abs(x[i]));
      sum += x[i] * x[i];
      if (i) big = Math.max(big, Math.abs(x[i] - x[i - 1]));
    }
    const db = 20 * Math.log10(peak);
    assert.ok(Math.sqrt(sum / x.length) > 0.003, `${id}: silent`);
    assert.ok(db <= -1, `${id}: peak ${db.toFixed(1)} dBFS`);
    assert.ok(Math.abs(x[0] - x[x.length - 1]) <= big, `${id}: a step at the seam`);
    lines.push(`${id} ${(x.length / SR).toFixed(1)} s, peak ${db.toFixed(1)} dBFS`);
  }
  return lines.join('; ');
});

console.log(`valley-sound: ${passed} passed`);
