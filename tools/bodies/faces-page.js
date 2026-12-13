// The page side of the face boards (tools/bodies/faces.mjs): a person of the
// cast stood on the turntable's stage (tools/turntable/stage.js: the game's
// own flat ground, its own light at 10:30 under a clear sky, every other body
// hidden), and the shots a face is judged by. The lens is the talk camera's
// (30 degrees); the person is turned, not the lens, so the light on him moves
// as it would on a man turning his head in the valley.
(() => {
  const g = () => window.__game;
  const S = () => window.STAGE;
  const BODIES = (window.NALATI_BODIES = window.NALATI_BODIES || {});
  const d = { x: 0, z: 0, yaw: 0, look: null, talk: 0, mood: 'calm', shut: 0 };
  let m = null;
  let label = null;

  BODIES.face = {
    name: 'face', label: 'a face of the cast', gaits: { walk: 1.4 }, size: { height: 2, length: 0.7, centre: 0.98 }, feetNames: ['L', 'R'],
    async setup(who) {
      const G = g(), p = G.player;
      if (p.mounted) p.dismount();
      m = await G.cast.person(who, { x: p.pos.x + 3, z: p.pos.z });
      m.mind = () => { m.x = d.x; m.z = d.z; m.yaw = d.yaw; m.look = d.look; m.talk = d.talk; m.mood = d.mood; m.shut = d.shut; };
      return { who, triangles: m.body.triangles, bones: m.body.bones.length };
    },
    mesh() { return m.body.mesh; },
    keep() { return [m.body.mesh]; },
    frame() { g().player.human.root.visible = false; g().steed.visible = false; },
  };

  const say = (text) => {
    if (!label) {
      label = document.createElement('div');
      label.style.cssText = 'position:fixed;left:0;top:0;padding:3px 7px;font:12px monospace;color:#fff;background:rgba(0,0,0,0.55);z-index:2147483647;pointer-events:none';
      document.body.appendChild(label);
    }
    label.textContent = text;
    label.style.display = text ? 'block' : 'none';
  };
  /** his eyes' height over his feet, as he stands */
  const eyeUp = () => m.body.extras.marks.eye[1] * (m.body.scale || 1);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  const SHOTS = {
    /**
     * Stills: he stands at the spot; for each view he is turned `yaw` degrees from facing the lens (+ shows his
     * left side), with a mood, a talk, shut lids, or a look as the view says. The lens is `dist` from his head
     * (aim 'head') or his chest (aim 'half'), level with it.
     */
    *views({ dist, aim = 'head', fov = 30, views, name = '' }) {
      const sp = S().spotInfo, w = g().world;
      const bx = Math.sin(sp.bearing), bz = Math.cos(sp.bearing);
      const up = aim === 'head' ? eyeUp() - 0.012 : eyeUp() - 0.3;
      const ex = sp.x + bx * dist, ez = sp.z + bz * dist, ey = sp.y + up;
      S().viewer(sp.x + bx * (dist + 1.2), sp.z + bz * (dist + 1.2));
      d.x = sp.x; d.z = sp.z;
      S().lens([ex, ey, ez], [sp.x, sp.y + up, sp.z], fov);
      for (let i = 0; i < views.length; i++) {
        const v = views[i];
        d.yaw = wrap(sp.bearing - ((v.yaw || 0) * Math.PI) / 180);
        d.mood = v.mood || 'calm'; d.talk = v.talk || 0; d.shut = v.shut || 0;
        d.look = v.look === 'lens' ? { x: ex, y: ey, z: ez } : null;
        say(`${name} ${v.label || ''}`);
        yield* S().frames(v.wait || 40);
        yield* S().capture({ i, n: views.length, label: v.label || '' });
      }
      say('');
      d.mood = 'calm'; d.talk = 0; d.shut = 0; d.look = null;
      return { kind: 'views', dist, aim, fov, n: views.length };
    },
    /**
     * The talk camera's own shot (src/play/talkcam.ts, the shoulder shot with nothing in its way): the lens
     * 3.3 m back from him and 0.85 m to the side, 1.6 m up, looking at his face 1.3 m over his feet, 30 degrees.
     * He looks at the one he speaks to, who stands where the lens's rider would (unseen here).
     */
    *talk({ name = '', mood = 'calm', talk = 0.6 }) {
      const sp = S().spotInfo;
      const bx = Math.sin(sp.bearing), bz = Math.cos(sp.bearing);
      const ex = sp.x + bx * 3.3 - bz * 0.85, ez = sp.z + bz * 3.3 + bx * 0.85, ey = sp.y + 1.6;
      S().viewer(sp.x + bx * 5, sp.z + bz * 5);
      d.x = sp.x; d.z = sp.z; d.yaw = sp.bearing;
      d.look = { x: sp.x + bx * 2, y: sp.y + 1.6, z: sp.z + bz * 2 };
      d.mood = mood; d.talk = talk;
      S().lens([ex, ey, ez], [sp.x, sp.y + 1.3, sp.z], 30);
      say('');
      yield* S().frames(70);
      yield* S().capture({ i: 0, n: 1 });
      d.mood = 'calm'; d.talk = 0; d.look = null;
      return { kind: 'talk', lens: [ex, ey, ez], fov: 30 };
    },
    /**
     * Six seconds of him speaking, at the head's distance: he listens (a look to the lens), speaks, looks away
     * to his left and back while he speaks, warms, and falls silent. His blinking is his own.
     */
    *speak({ dist = 0.8, fov = 30, secs = 6, fps = 30, name = '' }) {
      const sp = S().spotInfo;
      const bx = Math.sin(sp.bearing), bz = Math.cos(sp.bearing);
      const up = eyeUp() - 0.012;
      const ex = sp.x + bx * dist, ez = sp.z + bz * dist, ey = sp.y + up;
      S().viewer(sp.x + bx * (dist + 1.2), sp.z + bz * (dist + 1.2));
      d.x = sp.x; d.z = sp.z; d.yaw = wrap(sp.bearing - 0.3);
      const lens = { x: ex, y: ey, z: ez };
      const aside = { x: sp.x + bx * 2 + bz * 2.4, y: sp.y + up - 0.3, z: sp.z + bz * 2 - bx * 2.4 };
      d.look = lens; d.talk = 0; d.mood = 'calm';
      S().lens([ex, ey, ez], [sp.x, sp.y + up, sp.z], fov);
      say('');
      yield* S().frames(60);
      const every = Math.round(60 / fps), n = Math.round(secs * fps);
      for (let i = 0; i < n; i++) {
        const t = i / fps;
        d.talk = t > 0.7 && t < 5.1 ? 1 : 0;
        d.look = t > 2.3 && t < 3.5 ? aside : lens;
        d.mood = t > 3.9 ? 'warm' : t > 1.6 && t < 2.6 ? 'stern' : 'calm';
        d.shut = t > 5.45 && t < 5.6 ? 1 : 0;
        yield* S().frames(every - 1);
        BODIES.face.frame();
        yield* S().capture({ i, n });
      }
      d.talk = 0; d.mood = 'calm'; d.look = null; d.shut = 0;
      return { kind: 'speak', dist, fov, secs, fps, n };
    },
  };

  window.FACES = {
    /** find the spot (flat, open, the sun behind the lens) and keep it */
    spot() { const sp = S().spot({ dists: [2, 4], gait: 'walk', secs: 2 }); S().spotInfo = sp; return sp; },
    start(kind, opts = {}) {
      const st = S();
      st.cap = null; st.done = false; st.err = ''; st.result = null;
      window.FEEL.run(SHOTS[kind](opts)).then((r) => { st.result = r; st.done = true; }, (e) => { st.err = String((e && e.stack) || e); st.done = true; });
      return 'started';
    },
  };
})();
