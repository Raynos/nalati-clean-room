// The clips, the page side (order 1.9). Loaded after the media adapter and
// tools/fixtures/page.js, once FIX.apply has set a door fixture and frozen its
// first frame. It reaches the game only through window.__game and the
// game's own input (input.script, the stick and buttons a phone's thumbs
// hold, and the camera yaw a drag turns), as the media kit's clips do.
//
//   CLIP.begin(drive)  the clip starts on this frame; drive is the clip's list
//                      of { at: seconds, do, ... } (tools/clips/clips.json)
//   CLIP.step(n)       run n frames of the fixed 60 Hz clock, then freeze;
//                      resolves with the frame it froze on
//   CLIP.log()         the game's events since the page booted (FIX.log)
(() => {
  const H = window.__media;
  const g = () => window.__game;
  const A = () => window.MEDIA_ADAPTER;

  let f0 = 0;
  let todo = [];
  let steer = null;
  let releases = [];
  let stopAt = -1;
  let done = null;

  /** the camera yaw that looks along (dx, dz): atan2(-dx, -dz) (src/core/camera.ts) */
  const lookYaw = (dx, dz) => Math.atan2(-dx, -dz);
  function target(t) {
    const G = g();
    if (t.enemy) {
      const p = G.player.pos;
      let best = null;
      for (const a of G.combat.enc.actors) {
        if (!a.alive || a.def.id !== t.enemy) continue;
        const d = Math.hypot(a.x - p.x, a.z - p.z);
        if (!best || d < best.d) best = { x: a.x, z: a.z, d };
      }
      return best;
    }
    // dir: a bearing held (dx, dz), not a place that is reached and circled
    if (t.dir) { const p = g().player.pos; return { x: p.x + t.dir[0] * 1000, z: p.z + t.dir[1] * 1000 }; }
    return t.to ? { x: t.to[0], z: t.to[1] } : null;
  }

  const DO = {
    /** hold the stick and buttons (null lets go): the media kit's A.stick, the game's input.script */
    stick(o) { A().stick(o.stick); },
    /** one press of a button, released after `frames` frames, as a tap on the HUD */
    tap(o) { g().input.press(o.button); releases.push({ f: H.frame + (o.frames ?? 3), button: o.button }); },
    /** turn the camera toward a place or the nearest enemy of a kind, every frame, as a thumb's drag would; null stops */
    steer(o) { steer = o.steer; },
    /** the herd spooked from a place: the game's own stampede (riding.ts), as a storm or a wolf spooks it */
    stampede(o) { g().riding.stampede(o.x, o.z, o.strength ?? 1); },
    /** a happening goes up on camera (as the fixtures' own step: the game's startHappening, then its host's call) */
    happening(o) {
      const L = g().logic;
      if (L.startHappening(o.id)) g().happenings.host.onHappening?.(L.data.happenings[o.id], o.id);
    },
  };

  const old = H.post;
  H.post = (f) => {
    if (old) old(f);
    if (stopAt >= 0 && f >= stopAt) {
      stopAt = -1;
      H.freeze();
      const d = done;
      done = null;
      if (d) d(f);
    }
  };
  const oldPre = H.pre;
  H.pre = (f) => {
    if (oldPre) oldPre(f);
    const k = f - f0;
    while (todo.length && todo[0].k <= k) {
      const it = todo.shift();
      DO[it.do](it);
      CLIP.done.push({ f, k, do: it.do });
    }
    for (const r of releases.filter((r) => r.f <= f)) g().input.release(r.button);
    releases = releases.filter((r) => r.f > f);
    if (steer) {
      const G = g(), p = G.player.pos, t = target(steer);
      if (t) G.rig.yaw = lookYaw(t.x - p.x, t.z - p.z) + (steer.off ?? 0);
    }
  };

  const CLIP = (window.CLIP = {
    done: [],
    begin(drive) {
      f0 = H.frame;
      // a step with `every` repeats every that many seconds until `until` (or the clip's end)
      todo = [];
      for (const d of drive || []) {
        const end = d.every ? d.until ?? 10 : d.at ?? 0;
        for (let t = d.at ?? 0; t <= end + 1e-9; t += d.every || Infinity) todo.push({ ...d, k: Math.round(t * 60) });
      }
      todo.sort((a, b) => a.k - b.k);
      for (const d of todo) if (!DO[d.do]) throw new Error('clips: no drive step "' + d.do + '"');
      return f0;
    },
    step(n) {
      return new Promise((ok) => {
        done = ok;
        stopAt = H.frame + n;
        H.thaw();
      });
    },
    log() { return window.FIX.log.slice(); },
    /** where the rider is, and the nearest enemy of a kind (the clip's steer target, or `enemy`), for the report */
    track(enemy) {
      const G = g(), p = G.player, out = { k: H.frame - f0, x: +p.pos.x.toFixed(1), z: +p.pos.z.toFixed(1), mounted: !!p.mounted, hp: Math.round(p.hp) };
      const id = enemy || (steer && steer.enemy);
      if (id) {
        let best = null;
        for (const a of G.combat.enc.actors) {
          if (a.def.id !== id || !a.alive) continue;
          const d = Math.hypot(a.x - p.pos.x, a.z - p.pos.z);
          if (!best || d < best.d) best = { d, a };
        }
        out.foe = best ? { id, d: +best.d.toFixed(1), hp: +(best.a.hp / best.a.maxHp).toFixed(3), hidden: !!best.a.hidden, inv: !!best.a.invulnerable, pose: best.a.pose } : { id, gone: true };
      }
      return out;
    },
    where() {
      const p = g().player;
      return { x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), mounted: !!p.mounted, hp: Math.round(p.hp), alive: !!p.alive };
    },
  });
})();
