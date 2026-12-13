// Bodies for the turntable (order 2.9): the sheep, the wolf and the people,
// as the game's cast holds them (src/play/cast.ts). Which one is the variant
// the turntable is given: `--body cast --variant sheep`, `wolf`, `marat`,
// `rider`, `far-rider`.
//
// How it is moved: the cast runs a member's mind inside the game's frame and
// then poses its body from where the mind left it. Here the mind is a script
// (stand, a straight path, a turn on the spot), so the stride, the feet and
// the pose are the body's own, worked out from how it was moved
// (src/actors/beast-body.ts, src/actors/figure.ts), as they are in play.
//
// The riders are shot in the saddle: the game's steed, in the horse's body
// (order 2.7) and its own tack, is walked as tools/turntable/bodies/horse-body.js
// walks him; the cast places the person on his saddle, boots in his stirrups
// and his reins in the person's fists. `rider-stand` and `far-rider-stand`
// are the same people standing in the stirrups; `rider-foot` is the rider on
// the ground.
//
// Where its feet are: the body says (each sole through its foot bone, as
// drawn), and says which are down.
//
// `--variant wolf-lie` and `wolf-stalk` shoot the wolf lying in the grass and
// in the crouch of a stalk; `sheep-graze` the sheep with her head down: the
// same bodies, shown what they can do.
(() => {
  const g = () => window.__game;
  const BODIES = (window.NALATI_BODIES = window.NALATI_BODIES || {});
  const FEET = ['LF', 'RF', 'LH', 'RH'];
  const drive = { mode: 'stand', t: 0, x: 0, z: 0, yaw: 0, speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 };
  const BEAST = { walk: 1.3, trot: 3.2, canter: 6, gallop: 9 };
  const SHEEP = { walk: 0.9, trot: 2.4, canter: 4.2, gallop: 6 };
  const HORSE = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };
  const FOOT = { walk: 1.4, trot: 2.4, canter: 4, gallop: 5.6 };
  const BAY = { coat: 0x7a4526, points: 0x15100d, white: 0 };
  const BLACK = { coat: 0x2b231e, points: 0x0d0b0a, white: 0 };
  const UP = { height: 2.5, length: 2.6, centre: 1.62 };
  const KINDS = {
    sheep: { kind: 'sheep', label: 'the sheep (order 2.9), built in code', gaits: SHEEP, size: { height: 0.95, length: 1.3, centre: 0.5 } },
    'sheep-graze': { kind: 'sheep', show: { graze: 1 }, label: 'the sheep (order 2.9), grazing', gaits: { ...SHEEP, walk: 0.35 }, size: { height: 0.95, length: 1.3, centre: 0.45 } },
    wolf: { kind: 'wolf', label: 'the wolf (order 2.9), built in code', gaits: BEAST, size: { height: 0.95, length: 1.9, centre: 0.5 } },
    'wolf-lie': { kind: 'wolf', show: { lie: 1 }, label: 'the wolf (order 2.9), lying', gaits: BEAST, size: { height: 0.6, length: 1.9, centre: 0.25 } },
    'wolf-stalk': { kind: 'wolf', show: { crouch: 1 }, label: 'the wolf (order 2.9), in the crouch of a stalk', gaits: { ...BEAST, walk: 0.8 }, size: { height: 0.8, length: 1.9, centre: 0.4 } },
    marat: { kind: 'person', name: 'marat', label: 'Marat the shepherd (order 2.9), built in code', gaits: { ...FOOT, walk: 1.2 }, size: { height: 1.95, length: 0.7, centre: 0.96 } },
    'rider-foot': { kind: 'person', name: 'rider', label: 'the rider (order 2.9), on foot', gaits: FOOT, size: { height: 2, length: 0.7, centre: 0.98 } },
    rider: { kind: 'person', name: 'rider', horse: BAY, label: 'the rider (order 2.9), built in code, in the saddle of the lent mare', gaits: HORSE, size: UP },
    'rider-stand': { kind: 'person', name: 'rider', horse: BAY, stand: 1, label: 'the rider (order 2.9), standing in the stirrups', gaits: HORSE, size: UP },
    'far-rider': { kind: 'person', name: 'far-rider', horse: BLACK, label: 'the rider on the far bank (order 2.9), built in code, in the saddle', gaits: HORSE, size: UP },
    'far-rider-stand': { kind: 'person', name: 'far-rider', horse: BLACK, stand: 1, label: 'the rider on the far bank (order 2.9), standing in the stirrups', gaits: HORSE, size: UP },
  };
  let m = null; // the member the lens is on
  let h = null; // the horse under him, when he rides
  let K = null;

  BODIES.cast = {
    name: 'cast',
    label: 'a body of the cast (order 2.9)',
    gaits: BEAST,
    size: { height: 1, length: 1.3, centre: 0.5 },
    feetNames: FEET,

    async setup(variant) {
      K = KINDS[variant];
      if (!K) throw new Error('cast needs a variant: ' + Object.keys(KINDS).join(', '));
      const G = g(), p = G.player, s = G.steed;
      if (p.mounted) p.dismount();
      this.label = K.label;
      this.gaits = K.gaits;
      this.size = K.size;
      const at = { x: p.pos.x + 3, z: p.pos.z };
      if (K.kind !== 'person') {
        m = await G.cast.beast(K.kind, at);
        Object.assign(m, K.show || {});
        m.mind = (mm, dt) => this._drive(dt);
        this.feetNames = FEET;
        return { variant, triangles: m.body.triangles, bones: m.body.bones.length };
      }
      if (K.horse) {
        // the game's steed in the horse's body, walked by this script in place of Steed.roam (as horse-body.js does)
        s.wild = false;
        s.visible = true;
        s.setCoat(K.horse, 0.37);
        if (!s.__stageRoam) {
          s.__stageRoam = s.roam;
          s.__stageUpdate = s.update;
          s.roam = (dt) => { this._drive(dt); return false; };
          s.update = (dt) => s.__stageUpdate.call(s, dt, false);
        }
        h = G.cast.join(s);
        m = await G.cast.person(K.name, at, { on: h });
        m.stand = K.stand || 0;
        this.feetNames = FEET;
        return { variant, triangles: m.body.triangles, bones: m.body.bones.length, horse: h.body.levelTriangles() };
      }
      m = await G.cast.person(K.name, at);
      m.mind = (mm, dt) => this._drive(dt);
      this.feetNames = ['L', 'R'];
      return { variant, triangles: m.body.triangles, bones: m.body.bones.length };
    },
    mesh() { return m.body.mesh; },
    /** the scene objects that are this body: the person, and under a rider the horse at every level and his reins */
    keep() { return h ? [m.body.mesh, ...h.body.meshes, h.body.reins] : [m.body.mesh]; },
    /** every frame, from the stage: the player (who stands where the lens is) stays out of the shot, and his horse unless it is ridden here */
    frame() {
      const G = g();
      G.player.human.root.visible = false;
      G.steed.visible = !!h;
    },

    /** scripted motion, run inside the game's frame (the member's mind, or in place of the steed's roam) */
    _drive(dt) {
      const d = drive, o = h ? g().steed : m;
      const warp = () => (h ? o.stride.warp() : m.body.warp());
      if (h) { o.speed = 0; o.yawRate = 0; }
      if (d.mode === 'path') {
        const k = d.speed * d.t;
        o.yaw = d.yaw;
        o.x = d.x + Math.sin(d.yaw) * k; o.z = d.z + Math.cos(d.yaw) * k;
        if (h) o.speed = d.speed;
      } else if (d.mode === 'turn') {
        o.yaw = d.yaw + d.omega * d.t; o.x = d.x; o.z = d.z;
        // a turntable turns it as one piece: its feet go with it
        warp();
      } else if (d.mode === 'slide') {
        const k = Math.min(1, Math.max(0, d.t / d.secs));
        o.yaw = d.yaw; o.x = d.x + d.dx * k; o.z = d.z + d.dz * k;
        warp();
      } else {
        o.yaw = d.yaw; o.x = d.x; o.z = d.z;
      }
      if (h) o.y = g().world.ground(o.x, o.z);
      d.t += dt;
    },
    move(o) {
      Object.assign(drive, { mode: 'stand', speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 }, o, { t: o.t ?? 0 });
      if (h) {
        const s = g().steed;
        s.x = drive.x; s.z = drive.z; s.yaw = drive.yaw; s.y = g().world.ground(s.x, s.z);
        if (o.speed !== undefined) s.speed = o.speed;
        if (o.phase !== undefined) s.stride.setPhase(o.phase);
        s.stride.warp();
        return;
      }
      m.x = drive.x; m.z = drive.z; m.yaw = drive.yaw;
      m.body.warp();
    },
    pos() {
      if (h) { const s = g().steed; return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, speed: s.speed, gait: s.anim.gait, phase: s.anim.phase }; }
      const speed = drive.mode === 'path' ? drive.speed : 0;
      if (K.kind === 'person') return { x: m.x, y: g().world.ground(m.x, m.z), z: m.z, yaw: m.yaw, speed, gait: speed > 0 ? 1 : 0, phase: m.body.anim.phase };
      return { x: m.x, y: g().world.ground(m.x, m.z), z: m.z, yaw: m.yaw, speed, gait: m.body.gait, phase: m.body.phase };
    },
    feet() {
      if (h) { const s = g().steed; return FEET.map((foot, i) => ({ foot, p: s.body.sole(i), down: s.stride.feet[i].down })); }
      if (K.kind === 'person') {
        const w = g().world;
        return ['footL', 'footR'].map((n, i) => {
          const e = m.body.bone(n).matrixWorld.elements;
          const p = [e[12], e[13] - 0.09 * m.body.scale, e[14]];
          return { foot: i ? 'R' : 'L', p, down: p[1] - w.ground(p[0], p[2]) < 0.035 };
        });
      }
      return FEET.map((foot, i) => ({ foot, p: m.body.sole(i), down: m.body.feet[i].down }));
    },
  };
})();
