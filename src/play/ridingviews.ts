// What the riding simulation looks like: the wild herd pouring over the Sky
// Meadow, rival riders, race gates of light, the kokpar goat and kazans, and
// the small HUD each of them needs (bronc balance, race clock, tug of war).

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { clamp, damp } from '../core/math.ts';
import { globalUniforms } from '../gfx/globals.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { Gait } from '../actors/gait.ts';
import { HORSE_COATS, newAnim, type QuadAnim } from '../actors/quadruped.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human } from '../actors/humanoid.ts';
import type { Figure } from '../actors/figure.ts';
import { HumanAnimator } from '../actors/animator.ts';
import { STALLIONS, type Riding } from './riding.ts';
import type { FinishResult, RivalView } from './riding-types.ts';

const RIVAL_LOOK: Record<string, string> = { red: 'kokpar', blue: 'coat_blue', white: 'herder', black: 'raider_black', gold: 'steward', naiman: 'raider_dust' };
/**
 * The rivals' bodies, built in Blender by script (docs/look/people/README.md): the file of public/bodies/ each
 * rides in, and the cloth of that file he wears (its own when none is named). He is V1's figure until his body is
 * read, and then that body follows the figure joint for joint.
 */
const RIVAL_BODY: Record<string, [file: string, cloth?: string]> = {
  red: ['kokpar'], blue: ['racer'], white: ['racer', 'coat_white'], black: ['raider-hood'], gold: ['steward'],
  // (the Naiman, the second kokpar side, 5.6: the kokpar rider's body in another clan's ochre)
  naiman: ['kokpar', 'rider_ochre'],
};
const RIVAL_COAT: Record<string, number> = { red: 1, blue: 3, white: 6, black: 2, gold: 5, naiman: 2 };
/** The Naiman ride dark horses, no two alike beside each other: dark bay and black (HORSE_COATS). */
const NAIMAN_COATS = [2, 3, 3, 2];

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _hq = new THREE.Quaternion();
const _e = new THREE.Euler();

const CSS = `
.rd { position: absolute; inset: 0; pointer-events: none; color: #f6efe0; font: 600 13px/1.25 "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; --st: env(safe-area-inset-top, 0px);
  --f-num: "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif; --f-title: "Cochin", "Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif; }
.rd > div { position: absolute; left: 50%; transform: translateX(-50%); text-align: center; display: none; text-shadow: 0 1px 2px rgba(0,0,0,0.85), 0 0 8px rgba(0,0,0,0.5); }
.rd > div.on { display: block; }
/* the race's (or kokpar's) readout is the way while it is ridden: in the way's place at the top, the way gone, no plate
   over the course ahead (Gate 4, B21: the timer box sat over the gate columns; src/ui/screen/quiet.ts stack()) */
.rd-top { top: calc(var(--st) + 12px); min-width: 210px; max-width: calc(100vw - 112px); padding: 2px 8px 6px; border-bottom: 1px solid rgba(230, 199, 128, 0.8); }
.rd-top .big { font: 700 24px/1 var(--f-num); letter-spacing: 0.03em; color: #fff3d0; }
.rd-top .sub { margin-top: 3px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #e9c876; }
.rd-top .tg { margin-top: 4px; font: 600 11px/1.2 var(--f-num); color: #d9d2c2; }
.rd-top .tg b { color: #ffd766; } .rd-top .tg i { font-style: normal; color: #d8dde6; } .rd-top .tg u { text-decoration: none; color: #d99a6a; }
.rd-warn { top: calc(var(--st) + 100px); font: 700 15px/1.2 inherit; color: #ffb09a; letter-spacing: 0.04em; }
.rd-count { top: 30%; font: 700 96px/1 var(--f-title); color: #fff3d0; text-shadow: 0 4px 14px rgba(0,0,0,0.7), 0 0 30px rgba(255, 200, 90, 0.5); }
.rd-count.pop { animation: rd-pop 0.5s ease-out; }
@keyframes rd-pop { from { transform: translateX(-50%) scale(1.7); opacity: 0.2; } to { transform: translateX(-50%) scale(1); opacity: 1; } }
.rd-bal { bottom: 37%; width: min(300px, 76vw); }
.rd-bal .hint { font: 700 13px/1 inherit; letter-spacing: 0.12em; text-transform: uppercase; color: #ffe9b0; margin-bottom: 8px; }
.rd-bal .hint b { display: inline-block; font-size: 20px; color: #ffd766; transform: translateY(2px); margin: 0 8px; }
.rd-bal .bar { position: relative; height: 16px; border-radius: 8px; background: rgba(12, 10, 16, 0.7); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 2px rgba(255, 240, 206, 0.34); overflow: hidden; }
.rd-bal .safe { position: absolute; left: 35%; width: 30%; top: 0; bottom: 0; background: linear-gradient(rgba(126, 232, 148, 0.75), rgba(70, 170, 96, 0.75)); }
.rd-bal .edge { position: absolute; top: 0; bottom: 0; width: 9%; background: linear-gradient(90deg, rgba(232, 70, 50, 0.85), rgba(232, 70, 50, 0)); }
.rd-bal .edge.r { right: 0; transform: scaleX(-1); }
.rd-bal .pin { position: absolute; top: -3px; bottom: -3px; width: 6px; margin-left: -3px; border-radius: 3px; background: #fff; box-shadow: 0 0 8px #fff, 0 0 0 1px rgba(0,0,0,0.6); left: 50%; }
.rd-bal .trust { position: relative; height: 7px; margin-top: 9px; border-radius: 4px; background: rgba(12, 10, 16, 0.7); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 2px rgba(255, 240, 206, 0.25); overflow: hidden; }
.rd-bal .trust i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; background: linear-gradient(90deg, #d9a82e, #fff0a0); }
.rd-bal .lbl { margin-top: 5px; font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; color: #e9c876; }
.rd-tug { bottom: 36%; width: min(260px, 70vw); }
.rd-tug .hint { font: 800 18px/1 inherit; letter-spacing: 0.14em; color: #ffd766; margin-bottom: 8px; animation: rd-beat 0.28s infinite alternate; }
@keyframes rd-beat { from { transform: scale(1); } to { transform: scale(1.14); } }
.rd-tug .bar { position: relative; height: 14px; border-radius: 7px; background: linear-gradient(90deg, rgba(200, 60, 44, 0.85), rgba(60, 40, 40, 0.6)); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 2px rgba(255, 240, 206, 0.34); overflow: hidden; }
.rd-tug .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; background: linear-gradient(90deg, #6ad08a, #c8ffd2); }
.rd-card { top: 24%; width: min(300px, 80vw); padding: 16px 18px 18px; border-radius: 14px; background: linear-gradient(rgba(30, 26, 38, 0.92), rgba(18, 16, 24, 0.94)); border: 1px solid rgba(233, 200, 118, 0.6); box-shadow: 0 12px 40px rgba(0,0,0,0.55); animation: rd-pop 0.4s ease-out; }
.rd-card .k { font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: #e9c876; }
.rd-card .m { margin: 8px auto 6px; width: 62px; height: 62px; border-radius: 50%; display: grid; place-items: center; font: 700 26px/1 var(--f-title); color: #2a1c08; box-shadow: 0 0 0 3px rgba(0,0,0,0.35), 0 0 24px rgba(255, 210, 110, 0.5); }
.rd-card .m.gold { background: radial-gradient(circle at 35% 30%, #fff3b0, #e0a82c 60%, #9a6a12); }
.rd-card .m.silver { background: radial-gradient(circle at 35% 30%, #ffffff, #b9c0cc 60%, #6e7684); }
.rd-card .m.bronze { background: radial-gradient(circle at 35% 30%, #ffd2a8, #c27a44 60%, #7a4420); }
.rd-card .m.none { background: radial-gradient(circle at 35% 30%, #8a8478, #5a554c 60%, #3a362f); color: #d9d2c2; }
.rd-card .t { font: 600 24px/1.1 var(--f-title); color: #fff3d0; }
.rd-card .s { margin-top: 5px; font-size: 12px; color: #d9d2c2; }
`;

const fmt = (t: number): string => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
};

function beamMaterial(hex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: globalUniforms().uTime, uColor: { value: new THREE.Color(hex) }, uPower: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uPower; varying vec2 vUv;
      void main() {
        float rise = fract(vUv.y * 3.0 - uTime * 0.35);
        float a = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6) * (0.5 + 0.5 * smoothstep(0.0, 0.3, rise) * smoothstep(1.0, 0.5, rise)) * uPower;
        gl_FragColor = vec4(uColor * a * 2.4, a);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

interface RivalBody {
  human: Human;
  /** his built body, once read: it is drawn in the figure's place and follows it */
  figure: Figure | null;
  anim: HumanAnimator;
  horse: QuadAnim;
  /** The horse's stride (the gait model). */
  stride: Gait;
  look: string;
  px: number;
  pz: number;
  pyaw: number;
}

export class RidingViews {
  readonly group = new THREE.Group();
  private riding: Riding;
  private engine: Engine;
  private heightAt: (x: number, z: number) => number;
  private herd: HorseHerd;
  /** Each herd horse's stride (the gait model, the cheap way). */
  private strides: Gait[] = [];
  private headUp: Float32Array;
  /** the two of the three stallions not in the near body (order 4.4): their strides */
  private wildStrides: Gait[] = [];
  private slot: Int32Array;
  private vis: number[] = [];
  private visT = 0;
  private anim = newAnim();
  private rivalHorses: HorseHerd;
  private rivals: RivalBody[] = [];
  /** the race's rivals and the ghost, drawn together */
  private readonly raceRiders: RivalView[] = [];
  private gate: THREE.Group;
  private gateNext: THREE.Mesh;
  private goat: THREE.Mesh;
  private kazans: THREE.Group[] = [];
  private root: HTMLDivElement;
  private el: Record<string, HTMLElement> = {};
  private lastCount = -1;
  private card = 0;
  private time = 0;

  /** probe: order 3.1's load test (?run): every horse of the herd drawn, and the near body's edge moved (?runnear) */
  constructor(engine: Engine, riding: Riding, heightAt: (x: number, z: number) => number, ui: HTMLElement, probe: { drawAll?: boolean; near?: number } = {}) {
    this.engine = engine;
    this.riding = riding;
    this.heightAt = heightAt;
    const n = riding.herd.n;
    const cap = probe.drawAll ? n : Math.min(n, engine.quality.grassRange > 60 ? engine.quality.herdDrawn : 80);
    this.herd = new HorseHerd(cap, engine);
    if (probe.near) this.herd.near = probe.near;
    this.headUp = new Float32Array(n);
    this.slot = new Int32Array(cap).fill(-1);
    // each herd horse strides by the gait model, the cheap way: its pose is looked up in the herd's table by its stride phase.
    // No one turns the herd's leads, so a third of them start on the left
    for (let i = 0; i < n; i++) {
      const g = new Gait(horseRig(), { plant: false, phase: (i * 0.618) % 1 });
      if (i % 3 === 0) g.lead = -1;
      this.strides.push(g);
    }
    for (let i = 0; i < 2; i++) this.wildStrides.push(new Gait(horseRig(), { plant: false, phase: 0.3 + i * 0.41 }));
    this.rivalHorses = new HorseHerd(6, engine, { tack: true });
    this.group.add(this.herd.mesh, this.rivalHorses.mesh);

    // a race gate: a ring of light on the grass and a column you can see from across the valley
    this.gate = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), beamMaterial(0xffc860));
    ring.scale.set(1, 2.2, 1);
    ring.position.y = 1.1;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 12, 1, true), beamMaterial(0xffe2a0));
    pillar.scale.set(1, 70, 1);
    pillar.position.y = 35;
    this.gate.add(ring, pillar);
    this.gate.visible = false;
    this.gateNext = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), beamMaterial(0xfff0d0));
    (this.gateNext.material as THREE.ShaderMaterial).uniforms.uPower.value = 0.4;
    this.gateNext.visible = false;
    this.group.add(this.gate, this.gateNext);

    // the goat: a headless carcass, heavy and dark
    const b = new MeshBuilder();
    const body = new THREE.IcosahedronGeometry(1, 1);
    b.push().translate(0, 0.22, 0).scale(0.3, 0.22, 0.6).add(body, col(0x2a2622)).pop();
    b.push().translate(0, 0.2, 0.5).scale(0.2, 0.17, 0.26).add(body, col(0x3a342e)).pop();
    for (const [x, z] of [[0.2, 0.4], [-0.2, 0.4], [0.2, -0.4], [-0.2, -0.4]]) b.push().translate(x, 0.12, z).rotate(0.4 * Math.sign(z), 0, x > 0 ? -1.1 : 1.1).add(new THREE.CylinderGeometry(0.04, 0.03, 0.5, 5), col(0x1a1816)).pop();
    this.goat = new THREE.Mesh(b.build(), paintMaterial({ wrap: 0.4, sheen: 0.3, brush: 0.2 }));
    this.goat.visible = false;
    engine.castShadow(this.goat);
    this.group.add(this.goat);

    // the two kazans: stone rings with a beam over them
    for (let k = 0; k < 2; k++) {
      const g = new THREE.Group();
      const kb = new MeshBuilder();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        kb.push().translate(Math.sin(a), 0.22, Math.cos(a)).rotate(0, a, 0).scale(0.11, 0.24, 0.07).add(new THREE.IcosahedronGeometry(1, 0), col(k ? 0x8a8a92 : 0xb0a48c, 0.85 + (i % 3) * 0.1)).pop();
      }
      const stones = new THREE.Mesh(kb.build(), paintMaterial({ brush: 0.3 }));
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true), beamMaterial(k ? 0xff7a5a : 0x7ae89a));
      beam.scale.set(1, 5, 1);
      beam.position.y = 2.5;
      (beam.material as THREE.ShaderMaterial).uniforms.uPower.value = 0.4;
      g.add(stones, beam);
      g.visible = false;
      this.kazans.push(g);
      this.group.add(g);
    }

    if (!document.getElementById('rd-css')) {
      const st = document.createElement('style');
      st.id = 'rd-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const root = document.createElement('div');
    root.className = 'rd';
    root.innerHTML =
      '<div class="rd-top" data-k="top" data-readout="race"><div class="big" data-k="big"></div><div class="sub" data-k="sub"></div><div class="tg" data-k="tg"></div></div>' +
      '<div class="rd-warn" data-k="warn"></div><div class="rd-count" data-k="count"></div>' +
      '<div class="rd-bal" data-k="bal"><div class="hint" data-k="hint"></div><div class="bar"><div class="safe"></div><div class="edge"></div><div class="edge r"></div><div class="pin" data-k="pin"></div></div><div class="trust"><i data-k="trust"></i></div><div class="lbl">Trust</div></div>' +
      '<div class="rd-tug" data-k="tug"><div class="hint" data-k="tughint">TAP!</div><div class="bar"><i data-k="tugfill"></i></div></div>' +
      '<div class="rd-card" data-k="card"></div>';
    ui.appendChild(root);
    this.root = root;
    root.querySelectorAll<HTMLElement>('[data-k]').forEach((e) => (this.el[e.dataset.k as string] = e));
    const lay = (): void => {
      root.dataset.wide = window.innerWidth > window.innerHeight ? '1' : '0';
    };
    window.addEventListener('resize', lay);
    lay();
  }

  /** The finish card: medal, time, where you placed. */
  finish(r: FinishResult, name: string, kokpar: boolean): void {
    const medal = r.medal === 'none' ? '' : r.medal[0].toUpperCase() + r.medal.slice(1) + ' medal';
    const score = kokpar ? r.score + (r.score === 1 ? ' goal' : ' goals') : fmt(r.score);
    const extra = [medal || 'No medal this time', r.newBest ? 'New best' : 'Best ' + (kokpar ? r.best : fmt(r.best)), !kokpar && r.place > 0 ? (r.place === 1 ? 'First over the line' : 'Place ' + r.place) : ''].filter(Boolean).join(' · ');
    this.el.card.innerHTML = `<div class="k">${name}</div><div class="m ${r.medal}">${r.medal === 'gold' ? 'I' : r.medal === 'silver' ? 'II' : r.medal === 'bronze' ? 'III' : '·'}</div><div class="t">${score}</div><div class="s">${extra}</div>`;
    this.el.card.classList.add('on');
    this.card = 4.5;
  }

  private show(k: string, on: boolean): void {
    this.el[k].classList.toggle('on', on);
  }

  private rider(i: number, r: RivalView, dt: number): void {
    let body = this.rivals[i];
    if (!body || body.look !== r.look) {
      body?.figure?.dispose();
      body?.human.dispose();
      if (body) this.group.remove(body.human.root);
      const human = new Human(RIVAL_LOOK[r.look] ?? 'herder', this.engine);
      body = { human, figure: null, anim: new HumanAnimator(human), horse: newAnim(), stride: new Gait(horseRig(), { phase: i * 0.37 }), look: r.look, px: r.x, pz: r.z, pyaw: r.yaw };
      this.rivals[i] = body;
      this.group.add(human.root);
      const built = RIVAL_BODY[r.look], mine = body;
      // (the figure's code and its shaders are fetched when a rival first needs them: they are not on the title's path)
      if (built) void import('../actors/figure.ts').then(({ dress }) => dress(human, built[0], this.engine, this.group, { seed: i, look: built[1], alive: () => this.rivals[i] === mine })).then((f) => (mine.figure = f));
      this.rivalHorses.setCoat(i, HORSE_COATS[r.look === 'naiman' ? NAIMAN_COATS[i % 4] : (RIVAL_COAT[r.look] ?? 0)], 0.2 + i * 0.17);
    }
    const an = body.horse;
    const stride = body.stride;
    const sp = r.speed;
    let dy = r.yaw - body.pyaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const yawRate = dy / Math.max(dt, 1e-3);
    an.turn = damp(an.turn, clamp(yawRate * 0.5, -1, 1), 6, dt);
    an.head = damp(an.head, sp > 8 ? 0.15 : 0.35, 3, dt);
    body.pyaw = r.yaw;
    const moved = Math.hypot(r.x - body.px, r.z - body.pz);
    body.px = r.x;
    body.pz = r.z;
    const y = this.heightAt(r.x, r.z);
    const fx = Math.sin(r.yaw);
    const fz = Math.cos(r.yaw);
    const pitch = clamp(Math.atan2(this.heightAt(r.x + fx, r.z + fz) - this.heightAt(r.x - fx, r.z - fz), 2), -0.45, 0.45);
    // his stride is the gait model's: it goes by the ground he covered
    stride.step({ dt, x: r.x, y, z: r.z, yaw: r.yaw, speed: sp, dist: moved, turn: yawRate, ground: this.heightAt, pitch, lean: an.turn });
    an.gait = stride.number;
    an.phase = stride.ridePhase;
    this.rivalHorses.place(i, r.x, y, r.z, r.yaw, 1, pitch);
    this.rivalHorses.setStride(i, stride, an, sp);
    // he sits where his horse's back is
    const h = body.human;
    h.root.visible = true;
    this.rivalHorses.seat(i, h.root.position, h.root.quaternion);
    const s = body.anim.s;
    s.ride = 1;
    s.rideGait = an.gait;
    s.ridePhase = an.phase;
    s.speed = 0;
    s.lean = an.turn;
    body.anim.update(dt);
    body.figure?.pose({ dt });
  }

  update(dt: number, px: number, pz: number): void {
    const R = this.riding;
    this.time += dt;

    // ---- the wild herd: the nearest horses get bodies
    const H = R.herd;
    this.visT -= dt;
    if (this.visT <= 0) {
      this.visT = 0.3;
      const cand: number[] = [];
      for (let i = 0; i < H.n; i++) {
        if (!H.active[i]) continue;
        const d = Math.hypot(H.x[i] - px, H.z[i] - pz);
        if (d < 260) cand.push(i);
      }
      // two places are kept for the stallions of the three not in the near body
      const cap = this.herd.capacity - 2;
      if (cand.length > cap) {
        cand.sort((a, b) => Math.hypot(H.x[a] - px, H.z[a] - pz) - Math.hypot(H.x[b] - px, H.z[b] - pz));
        cand.length = cap;
        cand.sort((a, b) => a - b);
      }
      this.vis = cand;
    }
    const vis = this.vis;
    const an = this.anim;
    for (let k = 0; k < vis.length; k++) {
      const i = vis[k];
      if (this.slot[k] !== i) {
        this.slot[k] = i;
        const c = R.herdCoat[i];
        this.herd.setCoat(k, HORSE_COATS[Math.min(HORSE_COATS.length - 1, Math.floor(c * HORSE_COATS.length))], c);
      }
      const sp = H.speed[i];
      const g = H.gait[i];
      // grazing heads go down and come up on their own time
      const graze = H.state[i] === 0 && Math.sin(this.time * 0.23 + i * 1.9) > -0.35;
      this.headUp[i] = damp(this.headUp[i], graze ? -1 : g > 2.5 ? 0.15 : 0.4, 2.2, dt);
      const role = H.role[i];
      const sc = role === 2 ? 0.6 : role === 1 ? 1.05 : 0.92 + R.herdCoat[i] * 0.1;
      const y = this.heightAt(H.x[i], H.z[i]);
      // his stride is the gait model's, by the ground the herd moved him over
      const stride = this.strides[i];
      stride.step({ dt, x: H.x[i], y, z: H.z[i], yaw: H.yaw[i], speed: sp, dist: sp * dt, turn: 0, scale: sc });
      an.phase = stride.ridePhase;
      an.gait = stride.number;
      an.turn = 0;
      an.head = this.headUp[i];
      an.rear = 0;
      this.herd.place(k, H.x[i], y, H.z[i], H.yaw[i], sc);
      this.herd.setStride(k, stride, an, sp);
    }
    // the other two of the three stallions, while they are on the meadow: in the herd's bodies, in their own coats
    let k = vis.length;
    const wild = R.phase === 'approach' || R.phase === 'riding' || R.phase === 'thrown';
    for (const v of R.stallions) {
      if (!wild || !v.visible || v === R.stallion || k >= this.herd.capacity) continue;
      const tag = -100 - v.coat;
      if (this.slot[k] !== tag) {
        this.slot[k] = tag;
        this.herd.setCoat(k, STALLIONS[v.coat].coat, 0.37);
      }
      const y = this.heightAt(v.x, v.z);
      const stride = this.wildStrides[(k - vis.length) % 2];
      stride.step({ dt, x: v.x, y, z: v.z, yaw: v.yaw, speed: v.speed, dist: v.speed * dt, turn: 0, scale: 1.05 });
      an.phase = stride.ridePhase;
      an.gait = stride.number;
      an.turn = 0;
      an.head = v.looking ? 0.55 : v.speed < 0.5 ? -0.6 : 0.3;
      an.rear = 0;
      this.herd.place(k, v.x, y, v.z, v.yaw, 1.05);
      this.herd.setStride(k, stride, an, v.speed);
      k++;
    }
    this.herd.count = k;
    if (k) this.herd.commit();

    // ---- rival riders
    const race = R.race;
    const kok = R.kokpar;
    // a race's rivals, and his own best run beside them as a ghost (order 5.5; drawn as a rider until it has its look)
    const ghost = !kok && race ? R.ghost : null;
    if (ghost) {
      this.raceRiders.length = 0;
      for (const v of R.rivals) this.raceRiders.push(v);
      this.raceRiders.push(ghost);
    }
    const rivals = kok ? kok.rivals : race ? (ghost ? this.raceRiders : R.rivals) : [];
    for (let i = 0; i < rivals.length && i < 6; i++) this.rider(i, rivals[i], dt);
    for (let i = rivals.length; i < this.rivals.length; i++) if (this.rivals[i]) {
      this.rivals[i].human.root.visible = false;
      const f = this.rivals[i].figure;
      if (f) f.root.visible = false;
    }
    this.rivalHorses.count = Math.min(6, rivals.length);
    if (rivals.length) this.rivalHorses.commit();

    // ---- race gates
    const running = !!race && race.state !== 'done';
    this.gate.visible = running;
    this.gateNext.visible = false;
    if (race && running) {
      const cp = race.next;
      this.gate.position.set(cp.x, this.heightAt(cp.x, cp.z), cp.z);
      (this.gate.children[0] as THREE.Mesh).scale.set(cp.r, 2.2, cp.r);
      const route = R.routes[race.id];
      const nx = route?.cps[race.index + 1];
      if (nx) {
        this.gateNext.visible = true;
        this.gateNext.position.set(nx.x, this.heightAt(nx.x, nx.z) + 0.6, nx.z);
        this.gateNext.scale.set(nx.r, 1.2, nx.r);
      }
    }

    // ---- kokpar
    this.goat.visible = !!kok && kok.state !== 'done';
    for (let k = 0; k < 2; k++) this.kazans[k].visible = !!kok;
    if (kok) {
      const c = kok.carcass;
      const carried = kok.carrier !== 'none';
      this.goat.position.set(c.x, this.heightAt(c.x, c.z) + (carried ? 1.25 : 0.02), c.z);
      this.goat.rotation.set(carried ? 0.5 : 0, this.time * (carried ? 0.4 : 0), carried ? 1.2 : 0);
      const goals = [kok.goal, kok.rivalGoal];
      for (let k = 0; k < 2; k++) {
        this.kazans[k].position.set(goals[k].x, this.heightAt(goals[k].x, goals[k].z), goals[k].z);
        this.kazans[k].scale.set(goals[k].r, 1, goals[k].r);
      }
    }

    // ---- HUD
    const taming = R.phase === 'riding';
    this.show('bal', taming);
    if (taming) {
      this.el.pin.style.left = (50 + clamp(R.balance, -1, 1) * 50).toFixed(1) + '%';
      this.el.trust.style.transform = `scaleX(${clamp(R.calm, 0, 1).toFixed(3)})`;
      const dir = -R.buckDir;
      this.el.hint.innerHTML = R.bigBuck ? 'Hold on!' : dir < 0 ? '<b>◀</b> lean' : 'lean <b>▶</b>';
    }
    const top = running || (!!kok && kok.state !== 'done');
    this.show('top', top);
    let count = -1;
    let warn = '';
    if (race && running) {
      this.el.big.textContent = fmt(race.t);
      this.el.sub.textContent = (race.kind === 'courier' ? 'Courier ride' : race.name) + ' · gate ' + Math.min(race.total, race.index + 1) + '/' + race.total + (race.laps > 1 ? ' · lap ' + race.lap + '/' + race.laps : '');
      const m = race.medalTimes;
      this.el.tg.innerHTML = `<b>● ${fmt(m.gold)}</b> &nbsp; <i>● ${fmt(m.silver)}</i> &nbsp; <u>● ${fmt(m.bronze)}</u>`;
      if (race.state === 'countdown') count = race.count;
      // (no "missed a gate" warning: a later gate, up to two on, takes the ones before it, so a run never misses one)
      if (race.abortIn >= 0) warn = (race.abortIn >= race.limit - race.t ? 'Time is running out! ' : 'Back to the course! ') + Math.ceil(race.abortIn);
    } else if (kok && kok.state !== 'done') {
      this.el.big.textContent = kok.score + ' : ' + kok.rivalScore;
      this.el.sub.textContent = 'Kokpar · ' + Math.max(0, Math.ceil(kok.left)) + ' s';
      this.el.tg.textContent = kok.carrier === 'player' ? 'Ride for the green kazan!' : kok.canGrab ? 'Grab the goat!' : kok.carrier === 'none' ? 'Get to the goat' : 'Ride him down and wrestle it away';
      if (kok.state === 'countdown') count = kok.count;
    }
    const tug = kok?.tug ?? null;
    this.show('tug', !!tug);
    if (tug) this.el.tugfill.style.transform = `scaleX(${clamp(tug.t / tug.need, 0, 1).toFixed(3)})`;
    this.show('warn', warn !== '');
    if (warn) this.el.warn.textContent = warn;
    if (count !== this.lastCount) {
      this.lastCount = count;
      this.show('count', count >= 0);
      if (count >= 0) {
        this.el.count.textContent = count > 0 ? String(count) : 'Go!';
        this.el.count.classList.remove('pop');
        void this.el.count.offsetWidth;
        this.el.count.classList.add('pop');
      }
    }
    if (this.card > 0) {
      this.card -= dt;
      if (this.card <= 0) this.el.card.classList.remove('on');
    }
    void this.root;
  }
}
