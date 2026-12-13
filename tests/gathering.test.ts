// Mending and gathering (order 5.12a). Done when: a bot gathers five kinds at a canter, her stock changes with what
// it brings, and a hurt rider mends from the flask. The bot rides past each kind at a canter, a metre and a bit off,
// and snatches it from the saddle (finds.ts snatchFind, director.snatch, as the game does each frame); then it talks
// to Apa Gulzhan, milks the mares, and drinks. Run: node tests/gathering.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { GATHER, GATHER_SPOTS, HEALER, MILKING } from '../src/game/data/gathering.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { Director } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer } from '../src/play/director-types.ts';
import { snatchFind } from '../src/play/finds.ts';
import { flaskPick } from '../src/play/mending.ts';
import { MARE_LINE, PICKUPS } from '../src/play/placements.ts';
import { SITE_IDS, onSite, setSite, sitePoi } from '../src/game/site.ts';
import { getZone } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

const CANTER = 8.6;
const DT = 1 / 60;

function rig() {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { flags: ['unlock:horse'], completions: { mq_arrival: 1, mq_horse: 1 } } }));
  const p: DirectorPlayer = { x: 0, y: 0, z: 0, yaw: 0, mounted: true, room: null, alive: true, hour: 12 };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => p, isMounted: () => p.mounted }, storage, { seed: 7 });
  assert.ok(logic.load());
  const host = { travel() {}, restUntil() {}, onDoor() {}, onFall() {}, onVista() {}, startActivity() {}, onKhanBurst() {} } as unknown as DirectorHost;
  const dir = new Director(logic, bus, host, { zone: getZone(), actors: [] });
  return { bus, logic, dir, p };
}

test('the five kinds grow where a canter passes them', () => {
  for (const k of Object.keys(GATHER)) assert.ok(PICKUPS.filter((q) => q.kind === k).length >= 5, `${k} is placed`);
  for (const [k, spots] of Object.entries(GATHER_SPOTS)) assert.equal(PICKUPS.filter((q) => q.kind === k).length, spots.length, k);
});

test('a bot gathers five kinds at a canter, Apa Gulzhan makes draughts of them, and a hurt rider mends from the flask', () => {
  const r = rig();
  const got: Record<string, number> = {};
  // two passes of each kind's first spots at a canter, 1.3 m off, reaching each frame
  for (const kind of Object.keys(GATHER)) {
    for (const spot of r.dir.pickups.filter((q) => q.kind === kind).slice(0, 3)) {
      for (let s = -15; s <= 15; s += CANTER * DT) {
        r.p.x = spot.x + s;
        r.p.z = spot.z + 1.3;
        r.dir.update(DT, r.p);
        const f = snatchFind(r.dir.pickups, { x: r.p.x, z: r.p.z, speed: CANTER, mounted: true });
        if (f && r.dir.snatch(f.id)) got[f.kind] = (got[f.kind] ?? 0) + 1;
      }
    }
  }
  console.log('  gathered at a canter: ' + Object.entries(got).map(([k, n]) => `${n} ${k}`).join(', '));
  for (const kind of Object.keys(GATHER)) {
    assert.ok((got[kind] ?? 0) >= 2, `${kind} gathered at a canter`);
    assert.ok(r.logic.count(GATHER[kind].item) >= 2, `${kind} is in the bag`);
  }
  // she takes them and her stock of draughts grows
  const before = r.logic.stockLeft(HEALER, 'draught');
  r.bus.emit('npc:talk', { npc: HEALER });
  const after = r.logic.stockLeft(HEALER, 'draught');
  console.log(`  Apa Gulzhan's draughts: ${before} before, ${after} after`);
  assert.ok(after > before, 'her stock grew with what he brought');
  for (const g of Object.values(GATHER)) assert.ok(r.logic.count(g.item) < g.per, `she took the ${g.name}`);
  // the mares are milked once a day
  const k0 = r.logic.count('kumis');
  assert.equal(r.logic.milk(), MILKING.kumis);
  assert.equal(r.logic.milk(), 0, 'once a day');
  assert.equal(r.logic.count('kumis'), k0 + MILKING.kumis);
  // a hurt rider drinks from the flask and mends
  const maxHp = 100;
  let hp = 30;
  const pick = flaskPick(r.logic.list());
  assert.ok(pick, 'there is something in the flask');
  const eff = r.logic.use(pick)!;
  hp = Math.min(maxHp, hp + eff.heal * maxHp);
  console.log(`  the flask: ${pick}, 30 -> ${Math.round(hp)}`);
  assert.ok(hp > 30 + 20, 'he mends');
});

test('the mare line moves with the camp: milked by the corral at each site', () => {
  for (const site of SITE_IDS) {
    const r = rig();
    setSite(r.logic, site);
    r.p.mounted = false;
    r.p.x = 0;
    r.p.z = 0;
    r.dir.update(DT, r.p);
    const it = r.dir.interactables.find((i) => i.id === 'mares')!;
    const want = onSite(site, MARE_LINE.x, MARE_LINE.z, MARE_LINE.anchor);
    const corral = sitePoi(site, 'corral');
    assert.ok(Math.hypot(it.x - want.x, it.z - want.z) < 1e-6, `${site}: the mare line where the site puts it`);
    assert.ok(Math.hypot(it.x - corral.x, it.z - corral.z) < 12, `${site}: by the corral`);
    assert.ok(Math.abs(it.y - getZone().heightAt(it.x, it.z)) < 1e-6, `${site}: on the ground`);
    // stand at it and the prompt is the milking
    r.p.x = it.x;
    r.p.z = it.z + 1.2;
    r.p.y = getZone().heightAt(r.p.x, r.p.z);
    r.p.yaw = Math.atan2(it.x - r.p.x, it.z - r.p.z);
    r.dir.update(DT, r.p);
    assert.equal(r.dir.prompt?.text, 'Milk the mares', `${site}: the prompt`);
    console.log(`  ${site}: the mare line at (${it.x.toFixed(0)}, ${it.z.toFixed(0)}), the corral at (${corral.x}, ${corral.z})`);
  }
});

console.log(`gathering: ${passed} ok`);
