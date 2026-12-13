// Bodies for the turntable (order 2.9): the sheep and the wolf, as the game's
// cast holds them (src/play/cast.ts). Which one is the variant the turntable
// is given: `--body cast --variant sheep` or `wolf`.
//
// How it is moved: the cast runs a member's mind inside the game's frame and
// then poses its body from where the mind left it. Here the mind is a script
// (stand, a straight path, a turn on the spot), so the stride, the feet and
// the pose are the body's own, worked out from how it was moved
// (src/actors/beast-body.ts), as they are in play.
//
// Where its feet are: the body says (BeastBody.sole: each sole through its
// foot bone, as drawn), and says which are down.
//
// `--variant wolf-lie` and `wolf-stalk` shoot the wolf lying in the grass and
// in the crouch of a stalk: the same body, shown what it can do.
(() => {
  const g = () => window.__game;
  const BODIES = (window.NALATI_BODIES = window.NALATI_BODIES || {});
  const FEET = ['LF', 'RF', 'LH', 'RH'];
  const drive = { mode: 'stand', t: 0, x: 0, z: 0, yaw: 0, speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 };
  const KINDS = {
    sheep: { kind: 'sheep', label: 'the sheep (order 2.9), built in code', gaits: { walk: 0.9, trot: 2.4, canter: 4.2, gallop: 6 }, size: { height: 0.95, length: 1.3, centre: 0.5 } },
    wolf: { kind: 'wolf', label: 'the wolf (order 2.9), built in code', gaits: { walk: 1.3, trot: 3.2, canter: 6, gallop: 9 }, size: { height: 0.95, length: 1.9, centre: 0.5 } },
    'wolf-lie': { kind: 'wolf', show: { lie: 1 }, label: 'the wolf (order 2.9), lying', gaits: { walk: 1.3, trot: 3.2, canter: 6, gallop: 9 }, size: { height: 0.6, length: 1.9, centre: 0.25 } },
    'wolf-stalk': { kind: 'wolf', show: { crouch: 1 }, label: 'the wolf (order 2.9), in the crouch of a stalk', gaits: { walk: 0.8, trot: 3.2, canter: 6, gallop: 9 }, size: { height: 0.8, length: 1.9, centre: 0.4 } },
  };
  let m = null;

  BODIES.cast = {
    name: 'cast',
    label: 'a body of the cast (order 2.9)',
    gaits: { walk: 1, trot: 2, canter: 4, gallop: 6 },
    size: { height: 1, length: 1.3, centre: 0.5 },
    feetNames: FEET,

    async setup(variant) {
      const K = KINDS[variant];
      if (!K) throw new Error('cast needs a variant: ' + Object.keys(KINDS).join(', '));
      const G = g(), p = G.player;
      if (p.mounted) p.dismount();
      this.label = K.label;
      this.gaits = K.gaits;
      this.size = K.size;
      m = await G.cast.beast(K.kind, { x: p.pos.x + 3, z: p.pos.z });
      Object.assign(m, K.show || {});
      m.mind = (mm, dt) => this._drive(dt);
      return { variant, triangles: m.body.triangles, bones: m.body.bones.length };
    },
    mesh() { return m.body.mesh; },
    keep() { return [m.body.mesh]; },
    /** every frame, from the stage: the player (who stands where the lens is) and his horse stay out of the shot */
    frame() {
      const G = g();
      G.player.human.root.visible = false;
      G.steed.visible = false;
    },

    /** scripted motion, run inside the game's frame (the member's mind) */
    _drive(dt) {
      const d = drive;
      if (d.mode === 'path') {
        const k = d.speed * d.t;
        m.yaw = d.yaw;
        m.x = d.x + Math.sin(d.yaw) * k; m.z = d.z + Math.cos(d.yaw) * k;
      } else if (d.mode === 'turn') {
        m.yaw = d.yaw + d.omega * d.t; m.x = d.x; m.z = d.z;
        // a turntable turns it as one piece: its feet go with it
        m.body.warp();
      } else if (d.mode === 'slide') {
        const k = Math.min(1, Math.max(0, d.t / d.secs));
        m.yaw = d.yaw; m.x = d.x + d.dx * k; m.z = d.z + d.dz * k;
        m.body.warp();
      } else {
        m.yaw = d.yaw; m.x = d.x; m.z = d.z;
      }
      d.t += dt;
    },
    move(o) {
      Object.assign(drive, { mode: 'stand', speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 }, o, { t: o.t ?? 0 });
      m.x = drive.x; m.z = drive.z; m.yaw = drive.yaw;
      m.body.warp();
    },
    pos() { return { x: m.x, y: g().world.ground(m.x, m.z), z: m.z, yaw: m.yaw, speed: drive.mode === 'path' ? drive.speed : 0, gait: m.body.gait, phase: m.body.phase }; },
    feet() { return FEET.map((foot, i) => ({ foot, p: m.body.sole(i), down: m.body.feet[i].down })); },
  };
})();
