// The scenes of order 0.9 (V1 against the references), for the comparison
// pages. Page side: items for the media kit's runner (tools/media/runner.js),
// staged through the room's adapter (tools/media/adapter.js), put into the
// page from outside by tools/compare/capture.mjs after walk.js. Nothing in the
// game is changed: every scene runs on untouched V1 (.control/dist), reaching
// it through window.__game as the bot does.
//
// Each scene reads its options from window.COMPARE_WALK (capture.mjs --opts
// '<json>'), with these shared ones:
//   hour      the clock, frozen (default 10.5)
//   weather   'clear' (default), 'breeze', 'rain' or 'storm' (over the rider)
//   hud       true keeps V1's HUD (screens, play); false hides it (bodies, ground)
//   fault     one known thing wrong (tools/compare/faults.js), or '' for clean
//   lead      seconds played before the clip's first frame
// and its own, named at each scene. Coordinates are game metres (x east, z
// south); body yaw 0 faces south, a heading is a body yaw.
//
// Every scene sets the shader clock and the game clock to fixed values at
// staging (walk.js says why), so two takes of one scene are the same picture
// but for a planted fault.
window.COMPARE_MORE = (() => {
  const O = (d) => Object.assign({ hour: 10.5, weather: 'clear', hud: false, fault: '', lead: 1 }, d, window.COMPARE_WALK || {});
  // the stick's push for each gait in the saddle: V1 rides at throttle x
  // canter (8.6 m/s), or at the gallop's top with sprint held (actors/player.ts)
  const GAIT = { stand: [0, false], walk: [0.221, false], trot: [0.512, false], canter: [1, false], gallop: [1, true] };
  const ang = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

  /** the hour and the weather, as the runner sets them, then fixed clocks */
  async function env(M, A, o) {
    A.hour(o.hour);
    if (o.weather && o.weather !== 'clear') A.weather(o.weather);
    else A.weather('clear');
    A.fastWeather();
  }
  function clocks(A) {
    const g = A.g;
    // V1's steed is two instanced meshes; from order 2.7 he is one body (steed.body)
    for (const q of [g.steed.quad, g.steed.bare, g.steed.body]) if (q?.material?.uniforms?.uTime) q.material.uniforms.uTime.value = 0;
    g.time = 0;
  }
  function finish(M, A, o) {
    clocks(A);
    if (o.fault) window.COMPARE_FAULTS.plant(o.fault, A.g);
    A.trailer.hud(!!o.hud);
    A.hideClutter();
  }
  /** keep the rider's stick (and the rig's heading, which steers it) every frame */
  function drive(A, heading, gait) {
    const [y, sprint] = GAIT[gait] || GAIT.walk;
    A.stick(y > 0 ? { moveY: y, hold: sprint ? ['sprint'] : [] } : null);
    return heading;
  }
  /**
   * A lens that follows a subject at a fixed offset: `dist` metres off,
   * `height` up, turned `angle` degrees from side-on (on the subject's right)
   * toward his head (0 side-on, 90 head-on, -90 behind), looking at `lookY`
   * above the ground under him. Its height is damped, as walk.js does.
   */
  function follow(M, A, at, heading, o) {
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const rx = Math.cos(heading), rz = -Math.sin(heading);
    const a = ((o.angle ?? 0) * Math.PI) / 180;
    const side = Math.cos(a), ahead = Math.sin(a);
    let camY = null;
    const off = () => [(-rx * side + fx * ahead) * o.dist, (-rz * side + fz * ahead) * o.dist];
    M.cam({
      pos: () => {
        const [sx, sy, sz] = at();
        const [ox, oz] = off();
        const cx = sx + ox, cz = sz + oz;
        const want = Math.max(A.g.world.ground(cx, cz), sy) + o.height;
        camY = camY === null ? want : camY + (want - camY) * 0.05;
        return [cx, camY, cz];
      },
      at: () => { const [sx, sy, sz] = at(); return [sx, A.g.world.ground(sx, sz) + (o.lookY ?? 0.9), sz]; },
      fov: o.fov,
    });
  }

  // ------------------------------------------------------------ in the saddle

  /**
   * compare/ride: the rider in the saddle on a straight line at a gait.
   *   start [x, z], heading, gait (stand, walk, trot, canter, gallop)
   *   cam 'follow' (a lens at angle, dist, height, fov, lookY) or 'game'
   *   (V1's own riding camera, held at yaw offset camYaw, pitch, zoom)
   *   storm [x, z, r]: a storm cell there (A.stormAt)
   */
  const ride = {
    id: 'compare/ride', name: 'in the saddle on a line', hour: 10.5, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ start: [50, 3.4], heading: 1.768, gait: 'canter', cam: 'follow', angle: 0, dist: 10, height: 1.4, fov: 40, lookY: 1.2, quest: 'mq_stones' });
      const g = A.g;
      A.progress(o.quest);
      A.clear();
      await env(M, A, o);
      const [x, z] = o.start;
      A.ride(x, z, o.heading);
      if (o.storm) A.stormAt(...o.storm);
      await M.frames(3);
      const head = drive(A, o.heading, o.gait);
      // V1's own gait from the first frame: the horse already at its pace
      const [y, sprint] = GAIT[o.gait] || GAIT.walk;
      g.steed.speed = sprint ? g.steed.top : y * 8.6;
      ride._head = head;
      if (o.cam === 'game') M.cam({ yaw: head + Math.PI + (o.camYaw ?? 0), pitch: o.pitch ?? -0.1, zoom: o.zoom ?? 1 });
      else follow(M, A, () => [g.player.pos.x, g.player.pos.y, g.player.pos.z], head, o);
      finish(M, A, o);
      await M.secs(o.lead);
    },
    each(M, A) {
      // the stick steers by the rig's heading: hold it on the line (the game camera's hold sets it too)
      if (ride._head !== undefined && A.g.rig.cine) A.g.rig.yaw = ride._head + Math.PI;
    },
  };

  /**
   * compare/herd: the wild herd on the Running Ground, the rider among it.
   *   gait (walk, canter, gallop), cam 'game' (V1's riding camera, camYaw,
   *   pitch, zoom) or 'fixed' (a lens dist metres off, side-on to the line, at
   *   height, fov, that pans to keep the rider in frame)
   */
  const herd = {
    id: 'compare/herd', name: 'the wild herd on the Running Ground', hour: 16, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ hour: 16, start: [176, -112], heading: Math.PI * 0.85, gait: 'gallop', cam: 'game', camYaw: 0.9, pitch: -0.08, zoom: 1.5, dist: 35, height: 2, fov: 30, lead: 1.5 });
      const g = A.g;
      A.progress('mq_stones');
      A.clear();
      await env(M, A, o);
      let [x, z] = o.start;
      let heading = o.heading;
      if (o.drive) {
        // V1's own scripted stampede line (Herd.driveTo, src/game/ai/herd.ts):
        // the whole herd at a gallop toward o.drive; the rider starts `behind`
        // metres back from the herd's middle on that line, `aside` to its left
        const h = g.riding.herd;
        let mx = 0, mz = 0, k = 0;
        for (let i = 1; i < h.n; i++) if (h.active[i]) { mx += h.x[i]; mz += h.z[i]; k++; }
        mx /= k; mz /= k;
        h.driveTo(o.drive[0], o.drive[1], 10);
        heading = ang(mx, mz, o.drive[0], o.drive[1]);
        const fx = Math.sin(heading), fz = Math.cos(heading);
        x = mx - fx * (o.behind ?? 25) + fz * (o.aside ?? 0);
        z = mz - fz * (o.behind ?? 25) - fx * (o.aside ?? 0);
      }
      A.ride(x, z, heading);
      await M.frames(3);
      const head = drive(A, heading, o.gait);
      herd._head = head;
      if (o.cam === 'fixed') {
        // a fixed lens on the line's right, panning with the rider
        const rx = Math.cos(head), rz = -Math.sin(head), fx = Math.sin(head), fz = Math.cos(head);
        const mid = (GAIT[o.gait] || GAIT.walk)[0] * 8.6 * (o.lead + 4);
        const cx = x + fx * mid - rx * o.dist, cz = z + fz * mid - rz * o.dist;
        const cy = g.world.ground(cx, cz) + o.height;
        M.cam({ pos: [cx, cy, cz], at: () => [g.player.pos.x, g.player.pos.y + 0.8, g.player.pos.z], fov: o.fov });
      } else M.cam({ yaw: head + Math.PI + o.camYaw, pitch: o.pitch, zoom: o.zoom });
      finish(M, A, o);
      await M.secs(o.lead);
    },
    each(M, A) { if (herd._head !== undefined && A.g.rig.cine) A.g.rig.yaw = herd._head + Math.PI; },
  };

  // ------------------------------------------------------------- the people

  /**
   * compare/face: one of V1's thirteen people, face on at `dist` metres
   * (default 2), the lens at his eyes. person: the NPC id (elder, smith,
   * healer, hunter, bard, trader, shepherd, child_aruzhan, child_timur,
   * kokpar_master, race_steward, horsemaster, eagle_hunter). The rider stands
   * behind the lens, so the head that follows him looks into it.
   */
  const face = {
    id: 'compare/face', name: 'a face at 2 m', hour: 13, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ hour: 13, person: 'elder', dist: 2, fov: 30, eye: 0.9, lead: 1.5 });
      const g = A.g;
      A.progress('mq_stones');
      A.clear();
      await env(M, A, o);
      const p = g.people.list.find((q) => q.id === o.person);
      if (!p) throw new Error('no person ' + o.person + ' (have ' + g.people.list.map((q) => q.id).join(', ') + ')');
      const fx = Math.sin(p.home), fz = Math.cos(p.home);
      // a seated habit (the akyn at the fire) holds the head lower: the lens goes down with it
      const eye = p.top * o.eye * (p.habit === 'sit' ? 0.62 : 1);
      A.place(p.x + fx * (o.dist + 1.6), p.z + fz * (o.dist + 1.6), p.home + Math.PI);
      g.steed.visible = false;
      M.cam({ pos: [p.x + fx * o.dist, p.y + eye, p.z + fz * o.dist], at: [p.x, p.y + eye - 0.05, p.z], fov: o.fov });
      finish(M, A, o);
      await M.secs(o.lead);
    },
    each(M, A) { A.g.steed.visible = false; },
  };

  // ------------------------------------------------------------- the beasts

  /**
   * compare/beasts: a row of kinds, each standing or ambling round where it
   * was set, `dist` metres from a low lens that looks toward the sun, so they
   * stand dark against the sky. The rider is far behind the lens, out of
   * their senses. kinds: enemy ids; gap: metres between them.
   */
  const beasts = {
    id: 'compare/beasts', name: 'beasts against the sky', hour: 19.4, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ hour: 19.4, at: [70, 30], kinds: ['wolf', 'boar', 'leopard', 'raider', 'stone', 'ghost', 'wight'], gap: 4.5, dist: 20, height: 0.6, fov: 42, lead: 2 });
      const g = A.g;
      A.progress('mq_stones');
      A.clear();
      await env(M, A, o);
      await M.frames(2);
      const sp = g.world.sky.sunPos;
      const l = Math.hypot(sp.x, sp.z) || 1;
      const sx = sp.x / l, sz = sp.z / l;      // toward the sun, on the ground
      const rx = -sz, rz = sx;                   // along the row
      const [x, z] = o.at;
      const cx = x - sx * o.dist, cz = z - sz * o.dist;
      A.place(cx - sx * 70, cz - sz * 70, ang(cx, cz, x, z));
      g.steed.visible = false;
      const n = o.kinds.length;
      beasts._foes = o.kinds.map((k, i) => {
        const t = (i - (n - 1) / 2) * o.gap;
        return A.spawn(k, x + rx * t, z + rz * t, { yaw: ang(0, 0, rx, rz) });
      });
      const gy = g.world.ground(x, z);
      M.cam({ pos: [cx, Math.max(g.world.ground(cx, cz), gy) + o.height, cz], at: [x, gy + 1.2, z], fov: o.fov });
      finish(M, A, o);
      await M.secs(o.lead);
    },
    each(M, A) { A.g.steed.visible = false; },
  };

  /**
   * compare/wolves: wolves come at the rider through tall grass in Wolf
   * Meadows. V1's own camera behind him, facing them. mounted: in the saddle
   * (the riding camera) or on foot (the foot camera). n wolves of `kind`,
   * `far` metres off. The rider cannot die.
   */
  const wolves = {
    id: 'compare/wolves', name: 'wolves in the tall grass', hour: 13, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ hour: 13, at: [-104, 80], toward: [-130, 70], kind: 'wolf', n: 3, far: 22, mounted: false, pitch: -0.12, zoom: 1.1, camYaw: 0.15, lead: 0.5 });
      const g = A.g;
      A.progress('mq_stones');
      A.god(true);
      A.clear();
      await env(M, A, o);
      const [x, z] = o.at, [tx, tz] = o.toward;
      const yaw = ang(x, z, tx, tz);
      if (o.mounted) A.ride(x, z, yaw); else A.place(x, z, yaw);
      await M.frames(5);
      const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      wolves._foes = [];
      for (let i = 0; i < o.n; i++) {
        const t = (i - (o.n - 1) / 2) * 3.5;
        const w = A.spawn(o.kind, x + fx * (o.far + (i % 2) * 2) + rx * t, z + fz * (o.far + (i % 2) * 2) + rz * t, { yaw: yaw + Math.PI });
        // a wolf set down by day sleeps unless provoked (src/game/ai/beasts.ts):
        // these have found the rider, as a pack sent at the flock has
        if (w) w.mem.provoked = 1;
        wolves._foes.push(w);
      }
      M.cam({ yaw: Math.atan2(-fx, -fz) + o.camYaw, pitch: o.pitch, zoom: o.zoom });
      finish(M, A, o);
      await M.secs(o.lead);
    },
  };

  /**
   * compare/fight: one staged fight, won one of two ways. way 'sabre': on
   * foot, swings and dodges; way 'bow': in the saddle, the bow drawn and
   * loosed as he rides past. foes: [[kind, dx, dz]] round `foe`. V1's own
   * camera. The rider cannot die.
   */
  const fight = {
    id: 'compare/fight', name: 'one fight, two ways', hour: 11, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ hour: 11, way: 'sabre', at: [100, 6], foe: [92, 4], foes: [['raider', 0, 0], ['raider', 1.5, 2.5], ['raider', -1.5, -2.5]], hud: true, lead: 0.3 });
      const g = A.g;
      A.progress('mq_stones');
      A.god(true);
      A.clear();
      await env(M, A, o);
      const [x, z] = o.at, [fx, fz] = o.foe;
      const yaw = ang(x, z, fx, fz);
      if (o.way === 'bow') A.ride(x + Math.sin(yaw) * -14, z + Math.cos(yaw) * -14, yaw); else A.place(x, z, yaw);
      await M.frames(5);
      fight._foes = o.foes.map(([k, dx, dz]) => A.spawn(k, fx + dx, fz + dz));
      M.cam({ yaw: Math.atan2(-(fx - x), -(fz - z)) + 0.3, pitch: -0.12, zoom: 1.2 });
      if (o.way === 'bow') { await M.frames(10); await A.tap('swap', M); await M.secs(0.4); }
      finish(M, A, o);
      M.camFree();
      await M.secs(o.lead);
      // the fight plays as the clip is taken: the act runs on the stepped frames
      const run = async () => {
        if (o.way === 'bow') {
          for (let i = 0; i < 4; i++) {
            A.stick({ moveY: 0.5, hold: ['fire'] }); await M.secs(1.1);
            A.stick({ moveY: 0.5 }); await M.secs(0.6);
          }
          A.stick(null);
        } else {
          for (let i = 0; i < 6; i++) {
            for (let k = 0; k < 3; k++) { await A.tap('attack', M, 3); await M.frames(18); }
            await A.tap('dodge', M); await M.secs(0.3);
          }
        }
      };
      run();
    },
  };

  // ----------------------------------------------------- ground, light, wind

  /**
   * compare/lens: a fixed lens. pos and at are [x, y above the ground there,
   * z] (abs: true for world heights). pan: degrees the lens turns about its
   * own spot over panSecs (a slow pan, to see strokes crawl). rider [x, z,
   * yaw] places the rider (mounted: in the saddle); horse [x, z, yaw] stands
   * the horse there, loose; hideRider hides both.
   */
  const lens = {
    id: 'compare/lens', name: 'a fixed lens', hour: 13, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ hour: 13, pos: [0, 1.6, 30], at: [0, 1, 0], fov: 50, pan: 0, panSecs: 8, hideRider: true, lead: 0.5 });
      const g = A.g;
      A.progress('mq_stones');
      A.clear();
      await env(M, A, o);
      const gr = (x, z) => g.world.ground(x, z);
      const p = o.abs ? o.pos : [o.pos[0], gr(o.pos[0], o.pos[2]) + o.pos[1], o.pos[2]];
      const t = o.abs ? o.at : [o.at[0], gr(o.at[0], o.at[2]) + o.at[1], o.at[2]];
      const r = o.rider || [p[0] - (t[0] - p[0]) * 0.5, p[2] - (t[2] - p[2]) * 0.5];
      if (o.mounted) A.ride(r[0], r[1], r[2] ?? ang(r[0], r[1], t[0], t[2])); else A.place(r[0], r[1], r[2] ?? ang(r[0], r[1], t[0], t[2]));
      if (o.horse) {
        const s = g.steed;
        s.x = o.horse[0]; s.z = o.horse[1]; s.y = gr(s.x, s.z); s.yaw = o.horse[2] ?? 0; s.speed = 0; s.visible = true;
      }
      lens._hide = o.hideRider && !o.rider;
      if (o.storm) A.stormAt(...o.storm);
      const f0 = window.__media.frame;
      const dx = t[0] - p[0], dz = t[2] - p[2];
      const yaw0 = Math.atan2(dx, dz), reach = Math.hypot(dx, dz);
      const lead = Math.round(o.lead * 60);
      M.cam({
        pos: p,
        at: o.pan ? (f) => {
          const k = Math.max(0, Math.min(1, (f - f0 - lead) / (o.panSecs * 60)));
          const a = yaw0 + ((o.pan * Math.PI) / 180) * (k - 0.5);
          return [p[0] + Math.sin(a) * reach, t[1], p[2] + Math.cos(a) * reach];
        } : t,
        fov: o.fov,
      });
      finish(M, A, o);
      await M.secs(o.lead);
    },
    each(M, A) {
      if (lens._hide) { const g = A.g; g.steed.visible = false; if (g.player.human) g.player.human.root.visible = false; }
    },
  };

  // ---------------------------------------------------- hands, screens, calls

  /**
   * compare/screen: V1 at 402 by 874 with its HUD. panel: '' (the field
   * HUD), or bag, quests, map, pause. mounted: in the saddle. At the camp's
   * south side, as the media kit's HUD stills stand.
   */
  const screen = {
    id: 'compare/screen', name: 'a screen', hour: 10.5, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ panel: '', mounted: true, at: [30, 120], toward: [36, 96], hud: true, lead: 1 });
      const g = A.g;
      A.progress('mq_stones');
      A.clear();
      await env(M, A, o);
      const [x, z] = o.at, [tx, tz] = o.toward;
      if (o.mounted) A.ride(x, z, ang(x, z, tx, tz)); else A.place(x, z, ang(x, z, tx, tz));
      M.cam({ yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: -0.1, zoom: 1 });
      await M.secs(o.lead);
      if (o.panel) { A.openPanel(o.panel); await M.secs(0.6); }
      finish(M, A, o);
      await M.frames(4);
    },
  };

  /**
   * compare/call: one of V1's happenings (a call) starts as the game starts
   * it (its banner and sting, through the game's own handler), with the rider
   * `far` metres from where it is staged, riding toward it at a canter with
   * V1's riding camera. call: a happening id (hap_wolf_raid at the corral).
   */
  const call = {
    id: 'compare/call', name: 'a call across the valley', hour: 13, weather: 'clear', env: false, keep: true,
    async setup(M, A) {
      const o = O({ hour: 13, call: 'hap_wolf_raid', far: 290, bearing: 265, gait: 'canter', hud: true, lead: 0.3 });
      const g = A.g;
      A.progress('mq_stones');
      A.clear();
      await env(M, A, o);
      const def = g.logic.data.happenings[o.call];
      const poi = g.happenings.constructor.place(def);
      const b = (o.bearing * Math.PI) / 180;
      const x = poi.x + Math.sin(b) * o.far, z = poi.z + Math.cos(b) * o.far;
      const yaw = ang(x, z, poi.x, poi.z);
      A.ride(x, z, yaw);
      await M.frames(3);
      call._head = drive(A, yaw, o.gait);
      g.steed.speed = 8.6;
      M.cam({ yaw: yaw + Math.PI, pitch: -0.08, zoom: 1 });
      finish(M, A, o);
      M.camFree();
      if (!g.logic.startHappening(o.call)) throw new Error('the call did not start: ' + o.call);
      g.happenings.host.onHappening?.(def, o.call);
      await M.secs(o.lead);
    },
  };

  /**
   * compare/getdown: the rider rides up to the barrow's door, gets down by
   * the horse button, and walks to the door: under the mound a horse cannot
   * go. V1's own camera, 402 by 874, its HUD.
   */
  const getdown = {
    id: 'compare/getdown', name: 'getting down at the barrow door', hour: 11, weather: 'clear', env: false,
    async setup(M, A) {
      const o = O({ door: [112, 64], back: 16, hud: true, lead: 0.3 });
      const g = A.g;
      A.progress('mq_barrow');
      A.clear();
      await env(M, A, o);
      const [dx, dz] = o.door;
      const x = dx - 6, z = dz + o.back;
      const yaw = ang(x, z, dx, dz);
      A.ride(x, z, yaw);
      await M.frames(3);
      M.cam({ yaw: yaw + Math.PI + 0.35, pitch: -0.1, zoom: 1.1 });
      finish(M, A, o);
      M.camFree();
      await M.secs(o.lead);
      const run = async () => {
        A.stick({ moveY: 0.35 });
        await M.until(() => Math.hypot(g.player.pos.x - dx, g.player.pos.z - dz) < 7, 300);
        A.stick(null);
        await M.secs(0.5);
        // getting down: V1's whistle in the saddle; V2's is a whistle, and V2 gets down on the ease held at a stand (order 2.11a)
        await A.tap('whistle', M, 4);
        if (g.player.mounted) await A.tap('ease', M, 40);
        await M.secs(1.6);
        A.face(dx, dz);
        A.stick({ moveY: 0.6 });
        await M.secs(3);
        A.stick(null);
      };
      run();
    },
  };

  return [ride, herd, face, beasts, wolves, fight, lens, screen, call, getdown];
})();
window.COMPARE_SCENES = (window.COMPARE_SCENES || []).concat(window.COMPARE_MORE);
