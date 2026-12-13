// A body for the turntable (order 2.7): a candidate body of the horse, worn
// by the rider's steed (Steed.wearBody, src/actors/steed.ts), in V1's bay
// coat, with a rider seated. Which candidate is the variant the turntable is
// given: `--variant a` loads public/horse/a.glb.
//
// How he is moved: as tools/turntable/bodies/v1-horse.js moves V1's horse.
// The game calls steed.roam(dt, ...) every frame he has no rider, then
// steed.update(dt). This body replaces roam on that one object with a
// scripted walk, so his gait, stride and pose come from the game's own
// Steed.update and the gait model, and the candidate body takes the model's
// pose by its own joints (src/actors/horse-body.ts).
//
// The rider: the player stands where the lens is, so the body seats a
// stand-in of its own (HorseBody.seatRider), dressed as the player, in the
// game's riding pose, on the body's seat.
//
// Where his feet are: the body says (HorseBody.sole: the middle of each
// hoof's sole through its hoof bone, as drawn), and the gait model says
// which are down.
(() => {
  const g = () => window.__game;
  const BODIES = (window.NALATI_BODIES = window.NALATI_BODIES || {});
  const FEET = ['LF', 'RF', 'LH', 'RH'];
  const BAY = { coat: 0x7a4526, points: 0x15100d, white: 0 };
  const drive = { mode: 'stand', t: 0, x: 0, z: 0, yaw: 0, speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 };

  BODIES['horse-body'] = {
    name: 'horse-body',
    label: 'a candidate body of the horse (order 2.7)',
    /** gait speeds, m/s: the steed's own (steed.ts GAITS) */
    gaits: { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 },
    /** for framing: height to the rider's head and length nose to tail, m */
    size: { height: 2.4, length: 2.6, centre: 1.2 },
    feetNames: FEET,

    async setup(variant) {
      const G = g(), s = G.steed, p = G.player;
      if (!variant) throw new Error('horse-body needs a variant (--variant a)');
      if (!p.canRide) throw new Error('the horse is not unlocked');
      if (p.mounted) p.dismount();
      s.wild = false;
      s.visible = true;
      await s.wearBody(variant, BAY);
      await s.body.seatRider('coat_blue', G.engine);
      this.label = `candidate ${String(variant).toUpperCase()} of the horse's body (order 2.7), in V1's bay, a rider seated`;
      if (!s.__stageRoam) {
        s.__stageRoam = s.roam;
        s.__stageUpdate = s.update;
        s.roam = (dt) => { this._drive(dt); return false; };
        s.update = (dt) => s.__stageUpdate.call(s, dt, false);
      }
      return { variant, triangles: s.body.triangles, bones: s.body.bones.length, rider: !!s.body.rider };
    },
    mesh() { return g().steed.body.mesh; },
    /** the scene objects that are this body: the horse and his rider (the stage hides every other animal and person) */
    keep() {
      const b = g().steed.body, out = [b.mesh];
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
    /** the world point of each hoof's sole, as drawn this frame */
    feet() {
      const s = g().steed;
      return FEET.map((foot, i) => ({ foot, p: s.body.sole(i), down: s.stride.feet[i].down }));
    },
  };
})();
