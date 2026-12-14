// The bodies watch (QA B, 2026-12-13): each frame, no body passes through
// another. A page script with no imports, like the stretch watch
// (tools/gate/stretch/watch.js): it reaches the game only through window.__game
// and adds nothing to it but a wrapper round game.frame, so the same file goes
// into the bot's runs (tools/bot/run.mjs) and the swarm's.
//
//   window.__bodies.install()   wrap __game.frame; every frame after it is checked
//   window.__bodies.reset()     forget what was seen
//   window.__bodies.report()    { frames, bad, worst, things: {pair: frames}, first: [...] }
//
// What it measures, in the ground plane, with the shapes the game keeps them
// apart by (src/game/bodies.ts): a horse is a capsule along his heading
// (HALF m either side of his middle, R round), a man on foot a circle FOOT
// round.
//   - two horses: the player's (under him, or standing where he left it), the
//     fight's riders' (encounters, mounted), the wild herd's near the player:
//     overlapping deeper than HORSE_LIMIT m is a fault; but two of the wild
//     herd only deeper than HERD_DEEP m, or the same two over HORSE_LIMIT for
//     longer than HERD_HELD s (a press jostles), and less is counted as a
//     warning (report().warn, frames) and does not fail the run;
//   - a horse and a man on foot (the player, the fight's men on foot)
//     overlapping deeper than FOOT_LIMIT m is a fault, except the player and his
//     own horse (he mounts it, stands at its side).
// Bodies one above the other (more than a man's height apart in y) are left out.
(() => {
  if (window.__bodies) return;

  const HALF = 0.85;
  const R = 0.5;
  const FOOT = 0.3;
  const HORSE_LIMIT = 0.3;
  const FOOT_LIMIT = 0.15;
  /**
   * two of the wild herd: a fault only this deep, m, or over HORSE_LIMIT for longer than HERD_HELD s. Two grown
   * horses are at most 1.0 m into each other by this measure (R + R less the gap between their spines): 1.0 is
   * their spines crossing, one horse standing in the other
   */
  const HERD_DEEP = 1.0;
  const HERD_HELD = 2;
  /** the herd's horses looked at: those within this of the player */
  const NEAR = 40;
  const FIRST = 30;

  const S = { on: false, installed: false, frames: 0, bad: 0, worst: 0, worstAt: null, things: {}, deep: {}, first: [], error: '', horses: 0, men: 0, warn: 0, warnWorst: 0, held: new Map() };
  window.__bodies = S;
  const r2 = (v) => Math.round(v * 100) / 100;

  /** closest points of segments a0-a1 and b0-b1 (ground plane): the gap between them */
  function segGap(a0x, a0z, a1x, a1z, b0x, b0z, b1x, b1z) {
    const ux = a1x - a0x, uz = a1z - a0z, vx = b1x - b0x, vz = b1z - b0z, wx = a0x - b0x, wz = a0z - b0z;
    const A = ux * ux + uz * uz, B = ux * vx + uz * vz, C = vx * vx + vz * vz, D = ux * wx + uz * wz, E = vx * wx + vz * wz;
    const den = A * C - B * B;
    let s = A > 1e-9 && den > 1e-9 ? (B * E - C * D) / den : 0;
    s = s < 0 ? 0 : s > 1 ? 1 : s;
    let t = C > 1e-9 ? (B * s + E) / C : 0;
    if (t < 0 || t > 1) {
      t = t < 0 ? 0 : 1;
      s = A > 1e-9 ? (B * t - D) / A : 0;
      s = s < 0 ? 0 : s > 1 ? 1 : s;
    }
    return Math.hypot(a0x + ux * s - (b0x + vx * t), a0z + uz * s - (b0z + vz * t));
  }
  /** overlap depth of two bodies {x, y, z, yaw, half, r} (positive: into each other) */
  function depth(a, b) {
    if (Math.abs(a.y - b.y) > 1.8) return -1;
    const reach = a.r + b.r + a.half + b.half;
    if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return -1;
    const fa = Math.sin(a.yaw) * a.half, ga = Math.cos(a.yaw) * a.half, fb = Math.sin(b.yaw) * b.half, gb = Math.cos(b.yaw) * b.half;
    return a.r + b.r - segGap(a.x - fa, a.z - ga, a.x + fa, a.z + ga, b.x - fb, b.z - gb, b.x + fb, b.z + gb);
  }

  function gather(G) {
    const horses = [];
    const men = [];
    const P = G.player;
    const St = G.steed;
    if (P && P.alive !== false && (P.room || '') === '') {
      if (P.mounted && St) horses.push({ x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: St.yaw, half: HALF, r: R, who: 'player-horse', own: true });
      else {
        men.push({ x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: 0, half: 0, r: FOOT, who: 'player', player: true });
        if (St && St.visible !== false && Number.isFinite(St.x)) horses.push({ x: St.x, y: St.y ?? P.pos.y, z: St.z, yaw: St.yaw, half: HALF, r: R, who: 'player-horse-standing', own: true });
      }
    }
    const enc = G.combat && G.combat.enc;
    if (enc && enc.actors) {
      for (const a of enc.actors) {
        if (!a.alive || a.hidden || (a.room || '') !== '') continue;
        const t = a.def && a.def.archetype;
        if (t === 'wolf' || t === 'leopard' || t === 'boar' || t === 'giant') continue;
        if (a.mounted) horses.push({ x: a.x, y: a.y, z: a.z, yaw: a.yaw, half: HALF, r: R, who: (a.def.id || t) + '#' + a.id });
        else if (a.pose !== 'down') men.push({ x: a.x, y: a.y, z: a.z, yaw: 0, half: 0, r: FOOT, who: (a.def.id || t) + '#' + a.id });
      }
    }
    const h = G.riding && G.riding.herd;
    if (h && h.x && P) {
      for (let i = 0; i < h.n; i++) {
        if (!h.active[i]) continue;
        if (Math.abs(h.x[i] - P.pos.x) > NEAR || Math.abs(h.z[i] - P.pos.z) > NEAR) continue;
        const k = h.role && h.role[i] === 2 ? 0.65 : 1; // a foal
        horses.push({ x: h.x[i], y: P.pos.y, z: h.z[i], yaw: h.yaw[i], half: HALF * k, r: R * k, who: 'herd#' + i, flat: true, herd: i });
      }
    }
    return { horses, men };
  }

  function check(dt) {
    const G = window.__game;
    if (!G) return;
    const { horses, men } = gather(G);
    S.horses = Math.max(S.horses, horses.length);
    S.men = Math.max(S.men, men.length);
    const bad = [];
    const over = new Map();
    let warned = false;
    const look = (a, b, limit) => {
      // (the herd has no heights of its own: theirs is taken as level with whatever it meets)
      const by = a.flat ? b.y : a.y, cy = b.flat ? by : b.y;
      const d = depth({ ...a, y: by }, { ...b, y: cy });
      if (d > S.worst) {
        S.worst = r2(d);
        S.worstAt = { frame: S.frames, a: a.who, b: b.who, depth: r2(d) };
      }
      if (d <= limit) return;
      if (a.herd !== undefined && b.herd !== undefined) {
        // herd horse on herd horse (the lead, 2026-12-13): a press of the wild herd jostles; a fault only past
        // HERD_DEEP, or the same two held past the limit for longer than HERD_HELD s; anything less is a warning
        const key = a.herd < b.herd ? a.herd + '-' + b.herd : b.herd + '-' + a.herd;
        const held = (S.held.get(key) || 0) + dt;
        over.set(key, held);
        if (d < HERD_DEEP && held <= HERD_HELD) {
          warned = true;
          S.warnWorst = Math.max(S.warnWorst, r2(d));
          return;
        }
      }
      bad.push({ a: a.who, b: b.who, depth: r2(d), at: [r2(a.x), r2(a.z)] });
    };
    for (let i = 0; i < horses.length; i++) {
      for (let j = i + 1; j < horses.length; j++) look(horses[i], horses[j], HORSE_LIMIT);
      for (const m of men) if (!(m.player && horses[i].own)) look(horses[i], m, FOOT_LIMIT);
    }
    // a pair not over the limit this frame starts its count again
    S.held = over;
    if (warned) S.warn++;
    if (!bad.length) return;
    S.bad++;
    for (const b of bad) {
      const key = b.a.replace(/#\d+$/, '') + ' / ' + b.b.replace(/#\d+$/, '');
      S.things[key] = (S.things[key] || 0) + 1;
      S.deep[key] = Math.max(S.deep[key] || 0, b.depth);
      if (S.first.length < FIRST) S.first.push({ frame: S.frames, t: r2(performance.now() / 1000), ...b });
    }
  }

  S.install = () => {
    const G = window.__game;
    if (!G) return 'no game';
    if (S.installed) return 'already';
    const frame = G.frame.bind(G);
    G.frame = (dt) => {
      frame(dt);
      if (!S.on) return;
      S.frames++;
      try {
        check(Number.isFinite(dt) ? dt : 1 / 60);
      } catch (e) {
        if (!S.error) S.error = String((e && e.stack) || e);
      }
    };
    S.installed = true;
    S.on = true;
    return 'installed';
  };
  S.reset = () => {
    S.frames = 0; S.bad = 0; S.worst = 0; S.worstAt = null; S.things = {}; S.deep = {}; S.first = []; S.error = ''; S.horses = 0; S.men = 0;
    S.warn = 0; S.warnWorst = 0; S.held = new Map();
  };
  S.report = () => ({
    frames: S.frames, bad: S.bad, worst: S.worst, worstAt: S.worstAt, things: S.things, deep: S.deep, first: S.first, error: S.error,
    horses: S.horses, men: S.men, warn: S.warn, warnWorst: S.warnWorst,
    limit: { horse: HORSE_LIMIT, foot: FOOT_LIMIT, herdDeep: HERD_DEEP, herdHeld: HERD_HELD },
  });
})();
