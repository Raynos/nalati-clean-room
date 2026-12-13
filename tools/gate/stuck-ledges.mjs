// The stuck scan over the climbs (order 6.1: "the stuck scan covers the ledges"). Every marked ledge
// (src/game/data/climbs.ts) is a place the rider can be that no flood over the ground reaches: he hangs
// there. So each is tried as the scan tries a spot, with the game's own rider and the game's own climb
// (src/play/climbing.ts on Player.climb): every half metre along every ledge he is put on the hold and
// must get back onto his feet, by letting go (four seconds) or by the way up (wayUp, thirty seconds). A
// hold from which neither does is a trap. And the top of each climb, ground no flood reaches either, is
// judged as a spot is: from it, one of the eight ways, walking then jumping, gains two metres in four
// seconds. A tree from before the climb (the control) has no ledges, and this says so.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIRS, TRIAL, makeRider } from './stuck-world.mjs';

/** Seconds a let-go may take to land him, and the way up to stand him on top. */
const DROP_S = 4;
const UP_S = 30;
/** Holds this far apart along a ledge, m. */
const EVERY = 0.5;

export async function ledgeScan(w, src) {
  if (!existsSync(join(src, 'game/climb.ts')) || !existsSync(join(src, 'game/data/climbs.ts')) || !existsSync(join(src, 'play/climbing.ts'))) return null;
  const mod = (p) => import(pathToFileURL(join(src, p)).href);
  const [{ CLIMB, ledgeLength, lipAt, topAt, wayUp }, { climbRoutes }, { Climbing }] = await Promise.all([
    mod('game/climb.ts'), mod('game/data/climbs.ts'), mod('play/climbing.ts'),
  ]);
  const routes = climbRoutes((x, z) => w.zone.heightAt(x, z));
  const r = makeRider(w);
  const { player, rig } = r;
  const input = { moveX: 0, moveY: 0, pressed: new Set(), hit(b) { return this.pressed.has(b); }, held() { return false; } };
  const climbing = new Climbing(player, routes, { setFlag() {}, hasFlag: () => false, banner() {} }, w.physics, null);
  player.climb = climbing;
  const c = climbing.climber;
  const dt = TRIAL.dt;

  const hang = (route, ledge, s) => {
    if (c.on) c.release();
    c.noGrab = 0;
    c.take({ route, ledge, s });
    player.teleport(c.x, c.y, c.z, c.yaw);
    player.alive = true;
    player.hp = player.maxHp;
    player.frozen = false;
    input.moveX = input.moveY = 0;
    input.pressed.clear();
  };
  /** Frames until he stands off the wall (seconds), or -1. */
  const until = (secs, drive) => {
    const n = Math.round(secs / dt);
    for (let f = 1; f <= n; f++) {
      drive();
      player.update(dt, input, rig);
      input.pressed.clear();
      if (!c.on && !player.climbing && player.body.grounded) return f * dt;
    }
    return -1;
  };
  const upStick = () => {
    input.moveX = input.moveY = 0;
    if (c.mode !== 'hang' || !c.hold) return;
    const way = wayUp(c.hold);
    const p = lipAt(c.hold.ledge, c.hold.s);
    const along = Math.cos(rig.yaw) * p.tx - Math.sin(rig.yaw) * p.tz;
    input.moveX = way.side * (along < 0 ? -1 : 1);
    input.moveY = way.up;
    if (way.jump) input.pressed.add('jump');
  };

  const out = { routes: routes.length, ledges: 0, holds: 0, byDrop: 0, byClimb: 0, traps: [], tops: [] };
  for (const route of routes) {
    for (const L of route.ledges) {
      out.ledges++;
      const len = ledgeLength(L);
      for (let s = CLIMB.endIn; s <= len - CLIMB.endIn + 1e-6; s += EVERY) {
        out.holds++;
        hang(route, L, s);
        input.pressed.add('crouch');
        if (until(DROP_S, () => { input.moveX = input.moveY = 0; }) >= 0) {
          out.byDrop++;
          continue;
        }
        hang(route, L, s);
        if (until(UP_S, upStick) >= 0) {
          out.byClimb++;
          continue;
        }
        const p = lipAt(L, s);
        out.traps.push({ mode: 'ledge', x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, y: Math.round(L.y * 100) / 100, near: { what: `ledge ${L.id} of ${route.id} at ${s.toFixed(1)} m`, dist: 0 } });
      }
      if (!L.top) continue;
      // the top over this lip, at its middle: free as a spot is free
      const t = topAt(L, len / 2);
      let free = null;
      for (const jump of [false, true]) {
        for (const d of DIRS) {
          if (c.on) c.release();
          player.teleport(t.x, t.y + 0.05, t.z, Math.atan2(d.x, d.z));
          player.alive = true;
          input.pressed.clear();
          const n = Math.round(TRIAL.seconds / dt);
          for (let f = 1; f <= n && !free; f++) {
            input.moveX = d.x;
            input.moveY = -d.z;
            if (jump) input.pressed.add('jump');
            player.update(dt, input, rig);
            input.pressed.clear();
            if (Math.hypot(player.pos.x - t.x, player.pos.z - t.z) >= TRIAL.gain) free = { way: d.name, jump, t: f * dt };
          }
          if (free) break;
        }
        if (free) break;
      }
      out.tops.push({ route: route.id, ledge: L.id, x: t.x, y: t.y, z: t.z, free: !!free, way: free?.way ?? null });
      if (!free) out.traps.push({ mode: 'ledge', x: Math.round(t.x * 100) / 100, z: Math.round(t.z * 100) / 100, y: Math.round(t.y * 100) / 100, near: { what: `the top of ${route.id}`, dist: 0 } });
    }
  }
  player.climb = null;
  if (c.on) c.release();
  return out;
}
