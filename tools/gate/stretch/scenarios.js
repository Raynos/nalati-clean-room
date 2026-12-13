// The stretch watch's scenarios (QA A1). Page side, through window.__game
// only. Each stages its place, starts the watch (tools/gate/stretch/watch.js)
// and plays; `run` resolves with a note when it has played out.
//
// expect: 'clean'  no frame may stretch a body past the watch's limit
//         'caught' a body stretched on purpose must be found (the test that
//                  the watch can fail at all)
window.STRETCH_SCENARIOS = (() => {
  const watch = () => { window.__stretch.install(); window.__stretch.reset(); };
  const until = (fn, secs) => new Promise((res) => {
    const t0 = performance.now();
    const tick = () => (fn() || performance.now() - t0 > secs * 1000 ? res() : setTimeout(tick, 100));
    tick();
  });

  /** the story to the horse, the panels shut, level 6, the fights cleared and still */
  const stage = (G) => {
    const L = G.logic;
    for (let i = 0; i < 200 && L.questState('mq_horse') !== 'done'; i++) L.debugStep();
    while (L.level < 6) L.addXp(L.xpToNext);
    const d = G.director;
    d.queue.length = 0;
    if (d.session || d.dialogue) d.close();
    d.queue.length = 0;
    G.menus.close();
    G.world.sky.hour = 10;
    G.combat.enc.clear();
    G.combat.enc.scan = () => {};
  };

  /** in the saddle at (x, z), facing yaw, at a stand */
  const saddle = (G, x, z, yaw) => {
    const P = G.player, S = G.steed;
    if (!P.alive) P.revive?.();
    P.hp = P.maxHp;
    P.teleport(x, G.world.ground(x, z) + 0.1, z, yaw);
    S.x = x + 1.2; S.z = z; S.y = G.world.ground(S.x, S.z); S.yaw = yaw; S.speed = 0;
    if (!P.mounted) P.mount();
    S.yaw = yaw;
    G.rig.yaw = yaw + Math.PI;
  };

  return [
    {
      id: 'joust', name: 'the joust (a raider thrown, then the rider thrown)', expect: 'clean',
      // tools/clips/joust.mjs's two rides at full speed: a raider's horse near the lens, a rider thrown and his
      // horse running off, the player thrown and his own horse going on (QA A1's smeared horse was here)
      async run(G) {
        stage(G);
        const L = G.logic, P = G.player, S = G.steed, I = G.input, enc = G.combat.enc;
        L.add('spear_boar');
        L.equip('spear_boar');
        P.setGear({ melee: { cls: 'spear', look: 'spear_iron' } });
        const W = { t: 0, phase: 'start', ride: 0, rides: [] };
        const RIDES = ['lance', 'thrown'];
        const start = (k) => {
          enc.clear();
          saddle(G, 44 + k * 14, -40, 0);
          P.hand = 'melee';
          P.human.hold('melee', true);
          W.a = null; W.t0 = W.t; W.pressed = false; W.rec = { ride: RIDES[k] };
          I.script = { moveY: 1, hold: ['sprint'] };
          W.phase = 'gallop';
        };
        const frame = G.frame;
        G.frame = function joustFrame(dt) {
          W.t += dt;
          const a = W.a;
          if (W.phase === 'start') start(0);
          if (W.phase === 'gallop' && Math.abs(S.speed) > 14 && W.t - W.t0 > 1) {
            const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
            const r = enc.spawn('raider_rider', P.pos.x + fx * 60, P.pos.z + fz * 60, { group: 'gate_stretch' });
            if (r) {
              r.aggro = true; r.mem.mode = 2; r.mem.provoked = 1; r.mem.hd = S.yaw + Math.PI; r.mem.spd = 7.5; r.mem.nextAtk = W.t + 1e6;
              W.a = r;
              W.phase = 'closing';
            }
          } else if (W.phase === 'closing' && a) {
            const dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz);
            const b = Math.atan2(-dx * Math.cos(S.yaw) + dz * Math.sin(S.yaw), dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw));
            I.script = { moveY: 1, moveX: Math.max(-1, Math.min(1, b * 2.5)), hold: ['sprint'] };
            if (RIDES[W.ride] === 'lance' && !W.pressed && d <= 10.5) { W.pressed = true; I.press('attack'); }
            else if (W.pressed) I.release('attack');
            if (!a.mounted || !P.mounted) { W.rec.thrown = !a.mounted ? 'raider' : 'rider'; I.script = { moveY: 0.3 }; W.phase = 'after'; W.t1 = W.t; }
            if (W.t - W.t0 > 14) { W.rec.thrown = 'none'; W.phase = 'next'; }
          } else if (W.phase === 'after' && W.t - W.t1 > 4) W.phase = 'next';
          else if (W.phase === 'next') {
            W.rides.push(W.rec);
            W.ride++;
            if (W.ride >= RIDES.length) { W.phase = 'done'; I.script = null; } else start(W.ride);
          }
          return frame.call(this, dt);
        };
        watch();
        await until(() => W.phase === 'done', 120);
        return { rides: W.rides.map((r) => `${r.ride}: ${r.thrown || 'unfinished'} thrown`).join(', '), done: W.phase === 'done' };
      },
    },
    {
      id: 'ride', name: 'a gallop on the Wolf Road and back through the camp', expect: 'clean',
      // the herds near the lens: the valley's riders, the camp's horses, at the gallop and reined in
      async run(G) {
        stage(G);
        saddle(G, -30, -2, -Math.PI / 2);
        watch();
        G.input.script = { moveY: 1, hold: ['sprint'] };
        await until(() => false, 8);
        G.input.script = { moveY: 1, moveX: 1 };
        await until(() => false, 3);
        G.input.script = { moveY: 1, hold: ['sprint'] };
        await until(() => false, 8);
        G.input.script = null;
        await until(() => false, 2);
        return { done: true };
      },
    },
    {
      id: 'caught', name: 'a body stretched on purpose', expect: 'caught',
      // the rider's own body, one long bone drawn out to three times its length after each frame: the watch must see it
      async run(G) {
        stage(G);
        saddle(G, -30, -2, -Math.PI / 2);
        const mesh = (() => {
          let m = null;
          const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
          G.engine.scene.traverse((o) => { if (!m && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.length > 10 && shown(o)) m = o; });
          return m;
        })();
        if (!mesh) return { done: false, why: 'no skinned body in the scene' };
        const bone = mesh.skeleton.bones.find((b) => b.parent && b.parent.isBone && b.parent.parent && b.parent.parent.isBone && b.position.length() > 0.15 && b.children.length);
        if (!bone) return { done: false, why: 'no long bone in the body' };
        const frame = G.frame;
        G.frame = function pulled(dt) {
          const r = frame.call(this, dt);
          bone.position.multiplyScalar(3);
          bone.updateMatrixWorld(true);
          bone.position.multiplyScalar(1 / 3);
          return r;
        };
        watch();
        await until(() => false, 2);
        return { done: true, pulled: bone.name };
      },
    },
  ];
})();
