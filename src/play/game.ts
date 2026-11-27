// The running game: owns the frame, wires world, physics, player, camera,
// audio and (soon) combat, actors, quests and HUD together.

import * as THREE from 'three';
import { Engine, pickQuality } from '../core/engine.ts';
import { Input } from '../core/input.ts';
import { CameraRig } from '../core/camera.ts';
import { Physics } from '../core/physics.ts';
import { clamp, damp } from '../core/math.ts';
import { World } from '../world/world.ts';
import { getPoi } from '../world/layout.ts';
import { Player } from '../actors/player.ts';
import { GAITS, Steed } from '../actors/steed.ts';
import { createAudio, type AudioEngine, type SfxId } from '../audio/audio.ts';

const _f = new THREE.Vector3();

export class Game {
  readonly engine: Engine;
  readonly world: World;
  readonly physics: Physics;
  readonly input: Input;
  readonly rig: CameraRig;
  readonly player: Player;
  readonly steed: Steed;
  readonly audio: AudioEngine;
  /** Seconds of frozen simulation left (hit-stop). */
  hitStop = 0;
  time = 0;
  private last = 0;
  private params = new URLSearchParams(location.search);

  private constructor(engine: Engine, world: World, physics: Physics, input: Input, audio: AudioEngine) {
    this.engine = engine;
    this.world = world;
    this.physics = physics;
    this.input = input;
    this.audio = audio;
    const zone = world.zone;
    this.rig = new CameraRig(engine.camera);
    this.rig.groundAt = (x, z) => zone.heightAt(x, z);

    // colliders: the ground, trunks and boulders
    physics.addTerrain(zone);
    for (const p of world.flora.placed) {
      if (p.kind === 'rock') physics.addStaticBall(p.x, p.y + p.r * 0.2, p.z, p.r);
      else physics.addStaticCylinder(p.x, p.y + 3, p.z, p.r, 3.5);
    }

    const start = getPoi('start');
    this.player = new Player(engine, physics, 'coat_blue', { tall: (x, z) => world.surface(x, z).tall, water: (x, z) => zone.waterDepthAt(x, z) });
    this.player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } });
    this.player.teleport(start.x, zone.heightAt(start.x, start.z) + 0.1, start.z, Math.PI);

    this.steed = new Steed(engine, (x, z) => zone.heightAt(x, z));
    engine.scene.add(this.steed.quad.mesh);
    this.steed.x = start.x + 3;
    this.steed.z = start.z - 4;
    this.steed.y = zone.heightAt(this.steed.x, this.steed.z);
    this.steed.yaw = 2.6;
    this.player.steed = this.steed;

    this.wireAudio();
    if (this.params.has('hour')) world.sky.hour = Number(this.params.get('hour'));
    if (this.params.has('freeze')) world.sky.rate = 0;
  }

  static async create(canvas: HTMLCanvasElement): Promise<Game> {
    const engine = new Engine(canvas, pickQuality());
    const audio = createAudio();
    const input = new Input(canvas);
    input.onGesture = () => audio.unlock();
    const [world, physics] = await Promise.all([World.create(engine), Physics.create()]);
    const game = new Game(engine, world, physics, input, audio);
    (window as unknown as { __game: Game }).__game = game;
    return game;
  }

  private stepSound(mounted: boolean): SfxId {
    const p = this.player.pos;
    const s = this.world.surface(p.x, p.z);
    const wet = this.world.zone.waterDepthAt(p.x, p.z) > 0.05;
    if (wet) return mounted ? 'hoof_water' : 'step_water';
    if (s.snow > 0.5) return mounted ? 'hoof_grass' : 'step_snow';
    if (s.rock > 0.5 || s.gravel > 0.5) return mounted ? 'hoof_stone' : 'step_stone';
    if (s.road > 0.5) return mounted ? 'hoof_dirt' : 'step_dirt';
    return mounted ? 'hoof_grass' : 'step_grass';
  }

  private wireAudio(): void {
    const p = this.player;
    const a = this.audio;
    p.onStep = (mounted, strength) => {
      a.play(this.stepSound(mounted), { x: p.pos.x, y: p.pos.y, z: p.pos.z, vol: 0.5 + strength * 0.5, pitch: 0.94 + Math.random() * 0.12 });
      if (mounted && strength > 0.9) this.rig.shake(0.035);
    };
    p.onJump = () => a.play('jump', { vol: 0.7 });
    p.onLand = (v) => {
      a.play(v > 11 ? 'land_heavy' : 'land', { vol: clamp(v / 12, 0.4, 1) });
      this.rig.shake(clamp(v / 40, 0.05, 0.4));
    };
    p.onDodge = () => a.play('dodge');
    p.onSwing = (cls, heavy) => a.play(cls === 'spear' ? 'swing_spear' : cls === 'axe' ? 'swing_axe' : heavy ? 'swing_heavy' : 'swing_light', { pitch: 0.95 + Math.random() * 0.1 });
    p.onDrawStart = () => a.play('bow_draw');
    p.onShoot = (cls, power) => {
      a.play(cls === 'bow' ? 'bow_release' : 'javelin_throw', { vol: 0.6 + power * 0.4 });
      this.rig.kick(0.012 + power * 0.02);
      this.rig.shake(0.08 + power * 0.1);
    };
    p.onMount = (on) => {
      a.play(on ? 'tack_jingle' : 'land', { vol: 0.8 });
      if (on) a.play('snort', { x: this.steed.x, z: this.steed.z, vol: 0.7 });
    };
    p.onSwap = () => a.play('cloth', { vol: 0.8 });
  }

  start(): void {
    this.last = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  frame(rawDt: number): void {
    const { engine, world, input, rig, player, steed, physics, audio } = this;
    let dt = rawDt;
    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      dt = rawDt * 0.04;
    }
    this.time += dt;
    input.update();

    // ---- the horse when nobody is on it: stays near, comes when whistled
    if (!player.mounted) {
      if (input.hit('whistle') && player.canRide) {
        player.gesture('whistle', 0.9);
        audio.play('whistle');
        this.calling = 12;
      }
      const d = Math.hypot(steed.x - player.pos.x, steed.z - player.pos.z);
      if (this.calling > 0) {
        this.calling -= dt;
        // come in to the rider's side, not on top of them
        const done = steed.roam(dt, player.pos.x + Math.cos(player.yaw) * 1.4, player.pos.z - Math.sin(player.yaw) * 1.4, d > 30 ? GAITS.gallop : GAITS.canter, 1.6);
        if (done) this.calling = 0;
        if (d > 90) {
          // too far to wait for: arrive from just out of sight
          rig.forward(_f);
          steed.x = player.pos.x - _f.x * 38;
          steed.z = player.pos.z - _f.z * 38;
        }
      } else steed.roam(dt, steed.x, steed.z, 0);
    }
    physics.step(dt);

    player.update(dt, input, rig);
    steed.update(dt, !player.mounted && this.calling <= 0);

    // ---- grass parts around feet and hooves
    world.push(player.pos.x, player.pos.y, player.pos.z, player.mounted ? 1.5 : 0.75);
    if (!player.mounted) world.push(steed.x, steed.y, steed.z, 1.4);

    rig.update(rawDt, input, player.camera(), physics);
    engine.shadowFocus.copy(player.pos);

    // ---- feel: speed blur, wind in the ears
    const rush = player.camera().rush;
    engine.fx.speed = damp(engine.fx.speed, player.mounted ? rush * 0.55 : 0, 5, rawDt);
    rig.forward(_f);
    audio.setListener(engine.camera.position.x, engine.camera.position.y, engine.camera.position.z, _f.x, _f.z);
    audio.loop('wind', 0.35 + world.sky.storm * 0.5, 0.4);
    audio.loop('gallop_wind', player.mounted ? clamp(Math.abs(steed.speed) / GAITS.gallop, 0, 1) * 0.8 : 0);
    audio.loop('grass_rustle', clamp(player.speed / 8, 0, 1) * (player.inTallGrass ? 0.9 : 0.25));
    const phase = world.sky.phase;
    audio.loop('birds_day', phase === 'day' || phase === 'dawn' ? 0.4 : 0);
    audio.loop('crickets_night', phase === 'night' || phase === 'dusk' ? 0.45 : 0);
    audio.setMusic(player.mounted && rush > 0.3 ? 'gallop' : phase === 'night' ? 'explore_night' : phase === 'dusk' ? 'explore_dusk' : 'explore_day', rush);
    audio.update(rawDt);

    world.update(dt, engine.camera, engine);
    engine.render(rawDt);
    input.endFrame();
  }
  private calling = 0;
}
