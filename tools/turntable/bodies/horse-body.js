// A body for the turntable and the motion boards (order 2.7): the horse's
// body, the one the game draws (src/actors/horse-body.ts), as the rider's
// steed wears it, in his tack, in V1's bay coat, with a rider seated who
// holds his reins.
//
// Variants (the turntable's --variant): none is the horse as above;
// `bare` is the same horse without tack or rider; `sole` is as none, but
// feet() gives the middle of each sole in place of its toe (below).
//
// How he is moved: as tools/turntable/bodies/v1-horse.js moves V1's horse.
// The game calls steed.roam(dt, ...) every frame he has no rider, then
// steed.update(dt). This body replaces roam on that one object with a
// scripted walk, so his gait, stride and pose come from the game's own
// Steed.update and the gait model, and the body takes the model's pose by
// its own joints.
//
// The rider: the player stands where the lens is, so the body seats a
// stand-in of its own (HorseBody.seatRider), dressed as the player, in the
// game's riding pose, on the body's seat.
//
// Where his feet are: the body says (HorseBody.toe: the toe of each hoof
// through its hoof bone, as drawn), and the gait model says which are down.
// The toe, because late in a stance the hoof rolls over it: the heel leaves
// the ground and the middle of the sole lifts and goes forward with it while
// the toe stays where it is. A foot that slides slides at its toe.
(() => {
  const g = () => window.__game;
  const BODIES = (window.NALATI_BODIES = window.NALATI_BODIES || {});
  const FEET = ['LF', 'RF', 'LH', 'RH'];
  const BAY = { coat: 0x7a4526, points: 0x15100d, white: 0.45 };
  const drive = { mode: 'stand', t: 0, x: 0, z: 0, yaw: 0, speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 };
  let soles = false;

  BODIES['horse-body'] = {
    name: 'horse-body',
    label: 'the horse\'s body (order 2.7)',
    /** gait speeds, m/s: the steed's own (steed.ts GAITS) */
    gaits: { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 },
    /** for framing: height to the rider's head and length nose to tail, m */
    size: { height: 2.4, length: 2.6, centre: 1.2 },
    feetNames: FEET,

    async setup(variant) {
      const G = g(), s = G.steed, p = G.player;
      if (!s.body) throw new Error('this build\'s steed has no body of order 2.7 (use the body v1-horse)');
      if (!p.canRide) throw new Error('the horse is not unlocked');
      if (p.mounted) p.dismount();
      const bare = variant === 'bare';
      soles = variant === 'sole';
      s.wild = bare;
      s.body.setTack(!bare);
      s.visible = true;
      s.setCoat(BAY, 0.37);
      if (!bare && !s.body.rider) await s.body.seatRider('coat_blue', G.engine);
      this.label = bare ? 'the horse\'s body (order 2.7), bare, in V1\'s bay' : 'the horse\'s body (order 2.7), tacked, in V1\'s bay, a rider seated';
      if (!s.__stageRoam) {
        s.__stageRoam = s.roam;
        s.__stageUpdate = s.update;
        s.roam = (dt) => { this._drive(dt); return false; };
        s.update = (dt) => s.__stageUpdate.call(s, dt, false);
      }
      return { variant: variant || null, triangles: s.body.levelTriangles(), bones: s.body.bones.length, rider: !!s.body.rider, feet: soles ? 'sole' : 'toe' };
    },
    mesh() { return g().steed.body.mesh; },
    /** the scene objects that are this body: the horse at every level, his reins and his rider (the stage hides every other animal and person) */
    keep() {
      const b = g().steed.body, out = [...b.meshes, b.reins];
      if (b.rider) b.rider.human.root.traverse((o) => out.push(o));
      return out;
    },
    /** every frame, from the stage: the player stays hidden (he stands where the camera is) */
    frame() {
      const G = g();
      G.player.human.root.visible = false;
      G.steed.visible = true;
    },

    /** scripted motion, run inside the game's frame (in place of Steed.roam) */
    _drive(dt) {
      const s = g().steed, w = g().world, d = drive;
      if (d.mode === 'path') {
        const k = d.speed * d.t;
        s.speed = d.speed; s.yawRate = 0; s.yaw = d.yaw;
        s.x = d.x + Math.sin(d.yaw) * k; s.z = d.z + Math.cos(d.yaw) * k;
      } else if (d.mode === 'turn') {
        s.speed = 0; s.yawRate = 0; s.yaw = d.yaw + d.omega * d.t;
        s.x = d.x; s.z = d.z;
        // a turntable turns him as one piece: his feet go with him
        s.stride.warp();
      } else if (d.mode === 'slide') {
        const k = Math.min(1, Math.max(0, d.t / d.secs));
        s.speed = 0; s.yawRate = 0; s.yaw = d.yaw;
        s.x = d.x + d.dx * k; s.z = d.z + d.dz * k;
        s.stride.warp();
      } else {
        s.speed = 0; s.yawRate = 0; s.yaw = d.yaw; s.x = d.x; s.z = d.z;
      }
      s.y = w.ground(s.x, s.z);
      d.t += dt;
    },
    /** set the scripted motion: { mode: 'stand'|'path'|'turn'|'slide', x, z, yaw, speed, omega, dx, dz, secs } */
    move(o) {
      Object.assign(drive, { mode: 'stand', speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 }, o, { t: o.t ?? 0 });
      const s = g().steed;
      s.x = drive.x; s.z = drive.z; s.yaw = drive.yaw; s.y = g().world.ground(s.x, s.z);
      if (o.speed !== undefined) s.speed = o.speed;
      if (o.phase !== undefined) s.stride.setPhase(o.phase);
      s.stride.warp();
    },
    /** where he is: ground point, heading, ground speed */
    pos() { const s = g().steed; return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, speed: s.speed, gait: s.anim.gait, phase: s.anim.phase }; },
    /** the world point of each hoof's toe (or the middle of its sole), as drawn this frame */
    feet() {
      const s = g().steed;
      return FEET.map((foot, i) => ({ foot, p: soles ? s.body.sole(i) : s.body.toe(i), down: s.stride.feet[i].down }));
    },
  };
})();
