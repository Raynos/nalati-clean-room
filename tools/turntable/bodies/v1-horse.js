// A body for the turntable and the motion boards (order 1.6): V1's own horse,
// the steed the rider is given (src/actors/steed.ts), in his tack, with no
// rider. Page side, loaded into the game after tools/feel/page.js and
// tools/turntable/stage.js. It works on untouched V1 (the control), which is
// its home (tools/turntable/lib.mjs HOME), and on our build as it was up to
// order 2.7; it reaches him only through window.__game and changes nothing in
// the game's files. From order 2.7 our build's horse is another body
// (src/actors/horse-body.ts): shoot that one with the body horse-body.
//
// How he is moved: the game calls steed.roam(dt, ...) every frame he has no
// rider, then steed.update(dt) (src/play/game.ts). This body replaces roam on
// that one object with a scripted walk (a straight line at a set speed, a
// turn on the spot, a slide), so his gait, stride phase, hoof beats and pose
// all come from the game's own Steed.update, as when he is ridden. update is
// called with grazing off, so he stands head up as he does under a rider.
//
// Where his feet are: V1 has no bones. One vertex shader moves every vertex
// of the herd (quadruped.ts, QUAD_VERT_CORE). So the feet are read from the
// scene each frame: the sole of each hoof (the hoof's lowest ring, found in
// the mesh's own geometry by its rig attribute), moved by the leg and body
// motion of that shader with the inputs the GPU gets this frame: the
// instance's aAnim, aAnim2 and aCoat2, the material's uHip, uKnee, uFet,
// uBody and uTime, the instance matrix and the mesh's world matrix. Only the
// shader's arithmetic is written out again here (footPoint below, the same
// lines in the same order); every number it works on is read from the scene.
// The strip's dots are drawn where this puts the soles, so a board shows by
// eye whether it agrees with the picture.
//
// From order 2.4 our build draws him another way: his stride is the gait
// model's (src/actors/gait.ts) and the shader applies the pose it is handed,
// a row of the material's uPose texture (quadruped.ts, QUAD_POSED). Where the
// material has that texture this body reads the pose row the GPU gets and
// does the posed arithmetic instead (footPosed below), takes "down" from the
// model's own feet, and starts a measure by setting the model's phase. On the
// control nothing changes.
(() => {
  const g = () => window.__game;
  const BODIES = (window.NALATI_BODIES = window.NALATI_BODIES || {});

  // ---------------------------------------------------------- GLSL helpers
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const fract = (x) => x - Math.floor(x);
  const step = (e, x) => (x < e ? 0 : 1);
  const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  function rX(p, piv, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const dy = p[1] - piv[1], dz = p[2] - piv[2];
    p[1] = piv[1] + dy * c + dz * s;
    p[2] = piv[2] - dy * s + dz * c;
  }
  function rZ(p, piv, a) {
    const c = Math.cos(a), s = Math.sin(a);
    const dx = p[0] - piv[0], dy = p[1] - piv[1];
    p[0] = piv[0] + dx * c - dy * s;
    p[1] = piv[1] + dx * s + dy * c;
  }
  function gaitOff(gt) {
    const w = [0.25, 0.75, 0, 0.5], t = [0.5, 0, 0, 0.5], c = [0.3, 0.6, 0, 0.3], l = [0.5, 0.62, 0, 0.12];
    const m = (A, B, k) => A.map((v, i) => mix(v, B[i], k));
    if (gt < 2) return m(w, t, clamp(gt - 1, 0, 1));
    if (gt < 3) return m(t, c, gt - 2);
    return m(c, l, clamp(gt - 3, 0, 1));
  }
  function gaitPar(gt) {
    const s0 = [0.62, 0, 0], w = [0.62, 0.26, 0.55], t = [0.5, 0.36, 0.85], c = [0.42, 0.46, 1.05], l = [0.32, 0.62, 1.35];
    const m = (A, B, k) => A.map((v, i) => mix(v, B[i], k));
    if (gt < 1) return m(s0, w, Math.max(gt, 0));
    if (gt < 2) return m(w, t, gt - 1);
    if (gt < 3) return m(t, c, gt - 2);
    return m(c, l, clamp(gt - 3, 0, 1));
  }
  function legAng(off, ph, gp, hind) {
    const p = fract(ph + off);
    const d = gp[0];
    let s, lift;
    if (p < d) { s = mix(1, -1, p / d); lift = 0; }
    else { const u = (p - d) / (1 - d); const e = u * u * (3 - 2 * u); s = mix(-1, 1, e); lift = Math.sin(3.14159 * u); }
    const upper = s * gp[1] + lift * gp[2] * mix(0.12, 0.26, hind);
    const lower = lift * gp[2] * mix(-1, 0.9, hind);
    const hoof = -lift * gp[2] * mix(0.75, 0.95, hind);
    return [upper, lower, hoof];
  }

  /** quadAnimate's leg branch and whole-body motion for one rest point of leg li (0 FL, 1 FR, 2 HL, 3 HR) */
  function footPoint(rest, rig, li, A1, A2, seed, U, uTime) {
    const p = rest.slice();
    const sc = rig[3];
    const ph = A1[0], gt = A1[1], turn = A1[2];
    const rear = A2[0], act = A2[1], dead = A2[2];
    const p2 = ph * 6.2831853;
    const wWalk = smoothstep(0.2, 1, gt) * (1 - smoothstep(1.4, 2, gt));
    const wTrot = smoothstep(1.3, 2, gt) * (1 - smoothstep(2.2, 3, gt));
    const wGal = smoothstep(2.2, 3.2, gt);
    const gFull = smoothstep(3, 4, gt);
    const tIdle = uTime * (0.8 + seed * 0.5) + seed * 40;
    // the leg
    const hind = step(1.5, li);
    const gp = gaitPar(gt);
    const off = gaitOff(gt)[li];
    const ang = legAng(off, ph, gp, hind);
    const rUp = Math.max(rear, 0), rDn = Math.max(-rear, 0);
    const paw = Math.sin(uTime * 9 + li * 2) * 0.3;
    if (hind < 0.5) {
      ang[0] += rUp * (0.55 + paw * 0.4) - rDn * 0.25;
      ang[1] -= rUp * (1.5 + paw);
      ang[2] -= rUp * 0.6;
    } else {
      ang[0] -= rUp * 0.5 + rDn * 0.85;
      ang[1] += rUp * 0.35 - rDn * 0.3;
    }
    ang[0] += act * mix(0.75, -0.6, hind);
    ang[1] += act * mix(0.25, 0, hind);
    ang[0] = mix(ang[0], mix(0.5, -0.35, hind), dead);
    ang[1] = mix(ang[1], mix(-0.9, 0.7, hind), dead);
    const fetW = step(1.5, rig[2]);
    const tipW = step(2.75, rig[2]);
    const kneeW = clamp(rig[2], 0, 1);
    rX(p, U.fet[li], ang[2] * tipW + ang[2] * 0.5 * (fetW - tipW));
    rX(p, U.knee[li], ang[1] * kneeW);
    rX(p, U.hip[li], ang[0] * rig[1]);
    // the whole body
    const bc = [0, U.body[0], 0];
    const flex = smoothstep(2.6, 4, gt) * 0.17 * Math.cos(p2 - 5.78);
    rX(p, bc, sc < 0 ? flex * -sc : -flex * 0.5 * sc);
    const pitch = wGal * mix(0.045, 0.075, gFull) * Math.cos(p2 - 0.63);
    rX(p, bc, pitch);
    let bounce = wWalk * 0.012 * Math.sin(p2 * 2) + wTrot * 0.04 * Math.sin(p2 * 2 + 0.6) + wGal * mix(0.045, 0.075, gFull) * Math.cos(p2 - 5.97);
    bounce += (1 - smoothstep(0, 0.6, gt)) * Math.sin(tIdle * 1.6) * 0.004;
    p[1] += bounce;
    if (rear > 0) rX(p, [0, U.body[2] * 0.5, U.hip[2][2]], rear * 0.82);
    else if (rear < 0) rX(p, [0, U.body[3] * 0.5, U.hip[0][2]], rear * 0.5);
    p[2] += act * 0.3 * U.body[1];
    p[1] -= act * 0.06 * (1 - Math.abs(sc)) * U.body[0];
    const roll = -turn * 0.22 * smoothstep(0.5, 4, gt);
    rZ(p, [0, 0, 0], roll);
    if (dead > 0) {
      rZ(p, [0, 0, 0], dead * 1.5);
      p[1] += dead * U.body[0] * 0.22;
    }
    return p;
  }
  /** quadAnimate's posed leg branch and whole-body motion (QUAD_POSED): the pose is the gait model's, read from uPose */
  function footPosed(rest, rig, li, pose, A1, A2, seed, U, uTime) {
    const p = rest.slice();
    const sc = rig[3];
    const gt = A1[1], turn = A1[2];
    const rear = A2[0], act = A2[1], dead = A2[2];
    const tIdle = uTime * (0.8 + seed * 0.5) + seed * 40;
    const hind = step(1.5, li);
    const ang = [pose[li * 4], pose[li * 4 + 1], pose[li * 4 + 2]];
    const splay = pose[li * 4 + 3], slide = pose[16 + li], stretch = pose[20 + li];
    ang[0] += act * mix(0.75, -0.6, hind);
    ang[1] += act * mix(0.25, 0, hind);
    const fetW = step(1.5, rig[2]);
    const tipW = step(2.75, rig[2]);
    const kneeW = clamp(rig[2], 0, 1);
    const hip = U.hip[li], fet = U.fet[li];
    rX(p, fet, ang[2] * tipW + ang[2] * 0.5 * (fetW - tipW));
    rX(p, U.knee[li], ang[1] * kneeW);
    p[1] += (stretch - 1) * (clamp(rest[1], fet[1], hip[1]) - hip[1]) * rig[1];
    rX(p, hip, ang[0] * rig[1]);
    rZ(p, [hip[0], hip[1], 0], splay * rig[1]);
    p[2] += slide * rig[1];
    // the whole body
    const bc = [0, U.body[0], 0];
    const flex = pose[26], pitch = pose[25];
    let bounce = pose[24];
    rX(p, bc, sc < 0 ? flex * -sc : -flex * 0.5 * sc);
    rX(p, bc, pitch);
    bounce += (1 - rig[1]) * (1 - smoothstep(0, 0.6, gt)) * Math.sin(tIdle * 1.6) * 0.004;
    p[1] += bounce;
    if (rear > 0) rX(p, [0, U.body[2] * 0.5, U.hip[2][2]], rear * 0.82);
    else if (rear < 0) rX(p, [0, U.body[3] * 0.5, U.hip[0][2]], rear * 0.5);
    p[2] += act * 0.3 * U.body[1];
    p[1] -= act * 0.06 * (1 - Math.abs(sc)) * U.body[0];
    const roll = -turn * 0.22 * smoothstep(0.5, 4, gt);
    rZ(p, [0, 0, 0], roll);
    if (dead > 0) {
      rZ(p, [0, 0, 0], dead * 1.5);
      p[1] += dead * U.body[0] * 0.22;
    }
    return p;
  }
  /** the stance the shader itself gives a leg: true while legAng has it on the ground (p < duty) */
  function stanceOf(li, A1) {
    const gp = gaitPar(A1[1]);
    return fract(A1[0] + gaitOff(A1[1])[li]) < gp[0];
  }

  // 4x4 column-major matrix (three.js elements) times a point
  function mul(e, p) {
    const [x, y, z] = p;
    return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
  }
  function mulM(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }

  const FEET = ['LF', 'RF', 'LH', 'RH']; // legs 0..3: parts 1..4, +x side first (the horse faces +z, so +x is his left)

  /** the sole of each hoof in the mesh's rest pose: the centroid of the lowest hoof ring, and its rig */
  function soles(geo) {
    const P = geo.attributes.position, R = geo.attributes.aRig;
    const out = [];
    for (let li = 0; li < 4; li++) {
      let lo = Infinity;
      for (let i = 0; i < P.count; i++) if (Math.round(R.getX(i)) === li + 1 && R.getZ(i) >= 2.75) lo = Math.min(lo, P.getY(i));
      let n = 0, sx = 0, sy = 0, sz = 0, rig = null;
      for (let i = 0; i < P.count; i++) {
        if (Math.round(R.getX(i)) !== li + 1 || R.getZ(i) < 2.75 || P.getY(i) > lo + 0.003) continue;
        sx += P.getX(i); sy += P.getY(i); sz += P.getZ(i); n++;
        rig = rig || [R.getX(i), R.getY(i), R.getZ(i), R.getW(i)];
      }
      if (!n) throw new Error('no hoof sole found for leg ' + li);
      out.push({ rest: [sx / n, sy / n, sz / n], rig, n });
    }
    return out;
  }

  const drive = { mode: 'stand', t: 0, x: 0, z: 0, yaw: 0, speed: 0, omega: 0, dx: 0, dz: 0, secs: 1 };
  let soleCache = null;

  BODIES['v1-horse'] = {
    name: 'v1-horse',
    label: "V1's horse (the rider's steed, tacked, no rider)",
    /** gait speeds, m/s: V1's (steed.ts GAITS); each is the speed at which Steed's gait number is whole */
    gaits: { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 },
    /** for framing: height to the poll and length nose to tail, m */
    size: { height: 2.0, length: 2.6, centre: 1.05 },
    feetNames: FEET,

    setup() {
      const G = g(), s = G.steed, p = G.player;
      if (!p.canRide) throw new Error('the horse is not unlocked');
      if (p.mounted) p.dismount();
      s.wild = false;
      s.visible = true;
      if (!s.__stageRoam) {
        s.__stageRoam = s.roam;
        s.__stageUpdate = s.update;
        s.roam = (dt) => { this._drive(dt); return false; };
        s.update = (dt) => s.__stageUpdate.call(s, dt, false);
      }
      this.mesh();
      soleCache = soles(this.mesh().geometry);
      return { soles: soleCache.map((o, i) => ({ foot: FEET[i], rest: o.rest.map((v) => +v.toFixed(4)), verts: o.n })) };
    },
    mesh() { const s = g().steed; return (s.wild ? s.bare : s.quad).mesh; },
    /** the scene objects that are this body (the stage hides every other animal and person) */
    keep() { const s = g().steed; return [s.quad.mesh, s.bare.mesh]; },
    /** every frame, from the stage: keep the rider hidden (he stands where the camera is) */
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
        // a turntable turns him as one piece: on the gait model he would step round, so his feet go with him
        s.stride?.warp();
      } else if (d.mode === 'slide') {
        // standing (gait 0, every foot down), the whole horse moved (dx, dz) over secs: a slide made on purpose
        const k = Math.min(1, Math.max(0, d.t / d.secs));
        s.speed = 0; s.yawRate = 0; s.yaw = d.yaw;
        s.x = d.x + d.dx * k; s.z = d.z + d.dz * k;
        // on the gait model a planted foot would stay where it is: for the slide made on purpose his feet go with him
        s.stride?.warp();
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
      // placed now, so this frame starts where the motion does
      s.x = drive.x; s.z = drive.z; s.yaw = drive.yaw; s.y = g().world.ground(s.x, s.z);
      if (o.speed !== undefined) s.speed = o.speed;
      // a measure starts from a known stride phase, so two runs sample the same moments
      if (o.phase !== undefined) {
        if (s.stride) s.stride.setPhase(o.phase);
        else s.anim.phase = o.phase;
      }
      // put down where the motion starts, his feet under him
      s.stride?.warp();
    },
    /** where he is: ground point, heading, ground speed */
    pos() { const s = g().steed; return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, speed: s.speed, gait: s.anim.gait, phase: s.anim.phase }; },
    /** the world point of each hoof's sole, as drawn this frame */
    feet() {
      const mesh = this.mesh(), geo = mesh.geometry, U0 = mesh.material.uniforms;
      if (!soleCache) soleCache = soles(geo);
      const a1 = geo.attributes.aAnim.array, a2 = geo.attributes.aAnim2.array, c2 = geo.attributes.aCoat2.array;
      const A1 = [a1[0], a1[1], a1[2], a1[3]], A2 = [a2[0], a2[1], a2[2], a2[3]];
      const v3 = (v) => [v.x, v.y, v.z];
      const U = {
        hip: U0.uHip.value.map(v3), knee: U0.uKnee.value.map(v3), fet: U0.uFet.value.map(v3),
        body: [U0.uBody.value.x, U0.uBody.value.y, U0.uBody.value.z, U0.uBody.value.w],
      };
      mesh.updateMatrixWorld();
      const M = mulM(mesh.matrixWorld.elements, Array.from(mesh.instanceMatrix.array.slice(0, 16)));
      const uTime = U0.uTime.value;
      if (U0.uPose) {
        // our build from order 2.4: the pose row the GPU reads for instance 0, and the gait model's own word on each foot
        const pose = U0.uPose.value.image.data;
        const feet = g().steed.stride.feet;
        return soleCache.map((o, li) => ({ foot: FEET[li], p: mul(M, footPosed(o.rest, o.rig, li, pose, A1, A2, c2[3], U, uTime)), down: feet[li].down }));
      }
      return soleCache.map((o, li) => ({ foot: FEET[li], p: mul(M, footPoint(o.rest, o.rig, li, A1, A2, c2[3], U, uTime)), down: stanceOf(li, A1) }));
    },
  };
})();
