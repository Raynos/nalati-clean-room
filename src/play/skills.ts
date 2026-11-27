// Weapon skills: two per weapon class, on the slots beside the attack button.
// The rules (src/game/data/skills.ts) say what each costs and how hard it
// hits; this file is how the body does them: the move, when the blows land,
// the cooldown. Blade skills show with a blade in hand (third person), bow and
// javelin skills with the ranged weapon up (first person).

import type { Player } from '../actors/player.ts';
import type { AudioEngine } from '../audio/audio.ts';
import type { CameraRig } from '../core/camera.ts';
import type { SkillDef, WeaponClass } from '../game/contract.ts';
import type { Logic } from '../game/logic.ts';
import type { Combat } from './combat.ts';

export interface SkillSlot {
  icon: string;
  cd: number;
  max: number;
  ok: boolean;
}

/** Icon per move (src/ui/icons.ts). */
const ICON: Record<string, string> = {
  whirlwind: 'sk_whirl', riposte: 'sk_dash', impale: 'sk_impale', sweep: 'sk_sweep', cleave: 'sk_slam',
  warcry: 'horn', volley: 'sk_fan', piercing: 'sk_pierce', barrage: 'sk_darts', thunderspear: 'sk_thunder',
};

/** Seconds of harder blows after the war cry, and how much harder. */
const RAGE_TIME = 12;
const RAGE_POWER = 1.35;

export class Skills {
  /** Seconds of war cry left. */
  rage = 0;
  /** Called when a skill fires (name for the HUD's feed). */
  onUse: ((skill: SkillDef) => void) | null = null;
  /** Called when a skill is asked for and cannot fire. */
  onDeny: ((why: 'cooldown' | 'stamina') => void) | null = null;

  private readonly cd = new Map<string, number>();
  private readonly later: Array<{ t: number; run: () => void }> = [];
  private readonly list: Array<SkillDef | null> = [null, null, null];
  private readonly logic: Logic;
  private readonly player: Player;
  private readonly combat: Combat;
  private readonly rig: CameraRig;
  private readonly audio: AudioEngine;

  constructor(logic: Logic, player: Player, combat: Combat, rig: CameraRig, audio: AudioEngine) {
    this.logic = logic;
    this.player = player;
    this.combat = combat;
    this.rig = rig;
    this.audio = audio;
  }

  /** The skills on the three slots right now (what is in hand decides). */
  slots(): ReadonlyArray<SkillDef | null> {
    const p = this.player;
    const cls: WeaponClass = p.hand === 'ranged' ? p.rangedClass : p.meleeClass;
    const have = this.logic.skillsFor(cls);
    this.list[0] = have[0] ?? null;
    this.list[1] = have[1] ?? null;
    this.list[2] = null;
    return this.list;
  }

  /** HUD state for the three slots. */
  fill(out: Array<SkillSlot | null>): void {
    const sl = this.slots();
    const p = this.player;
    for (let i = 0; i < 3; i++) {
      const sk = sl[i];
      if (!sk) {
        out[i] = null;
        continue;
      }
      const o = out[i] ?? (out[i] = { icon: '', cd: 0, max: 1, ok: true });
      o.icon = ICON[sk.move] ?? sk.icon;
      o.cd = this.cd.get(sk.id) ?? 0;
      o.max = sk.cooldown;
      o.ok = o.cd <= 0 && p.stamina >= sk.staminaCost && p.alive;
    }
  }

  /** Fire slot `i` (0..2). False if there is nothing there or it cannot fire now. */
  use(i: number): boolean {
    const sk = this.slots()[i];
    const p = this.player;
    if (!sk || !p.canAct) return false;
    if ((this.cd.get(sk.id) ?? 0) > 0) {
      this.onDeny?.('cooldown');
      return false;
    }
    if (!p.spend(sk.staminaCost)) {
      this.onDeny?.('stamina');
      return false;
    }
    this.cd.set(sk.id, sk.cooldown);
    this.run(sk);
    this.onUse?.(sk);
    return true;
  }

  update(dt: number): void {
    for (const [id, t] of this.cd) {
      if (t <= dt) this.cd.delete(id);
      else this.cd.set(id, t - dt);
    }
    if (this.rage > 0) this.rage -= dt;
    this.combat.powerMul = this.rage > 0 ? RAGE_POWER : 1;
    const q = this.later;
    for (let i = q.length - 1; i >= 0; i--) {
      q[i].t -= dt;
      if (q[i].t > 0) continue;
      const run = q[i].run;
      q.splice(i, 1);
      if (this.player.alive) run();
    }
  }

  /** Forget cooldowns and pending blows (death, travel). */
  reset(): void {
    this.cd.clear();
    this.later.length = 0;
    this.rage = 0;
  }

  // ------------------------------------------------------------ the moves

  private at(t: number, run: () => void): void {
    this.later.push({ t, run });
  }

  /** On foot, turn to the nearest enemy ahead so the move lands where the player meant it. */
  private face(range: number, cone: number): void {
    const p = this.player;
    if (p.mounted) return;
    let best = 1e9;
    let yaw = NaN;
    for (const a of this.combat.enc.actors) {
      if (!a.alive || a.hidden || a.room !== p.room) continue;
      const dx = a.x - p.pos.x;
      const dz = a.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > range || d < 0.2) continue;
      const to = Math.atan2(dx, dz);
      let off = to - p.yaw;
      off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
      if (off > cone) continue;
      const score = d + off * 3;
      if (score < best) {
        best = score;
        yaw = to;
      }
    }
    if (!Number.isNaN(yaw)) p.yaw = yaw;
  }

  private run(sk: SkillDef): void {
    const p = this.player;
    const c = this.combat;
    const P = sk.power;
    switch (sk.move) {
      case 'whirlwind': {
        // a full turn with the blade out: two passes of the edge
        p.perform('slash2', 0.62, 1.2);
        if (!p.mounted) p.spin(0.5, 1);
        p.onSwing?.('sabre', true);
        this.at(0.14, () => c.skillMelee({ cls: 'sabre', power: P * 0.5, range: 3.3, arc: 6.283, force: 0.12, look: 'ring' }));
        this.at(0.36, () => {
          p.onSwing?.('sabre', true);
          c.skillMelee({ cls: 'sabre', power: P * 0.5, range: 3.5, arc: 6.283, force: 0.85, look: 'ring', flip: true });
        });
        break;
      }
      case 'riposte': {
        if (p.mounted) {
          p.perform('slash3', 0.5, 0);
          p.onSwing?.('sabre', true);
          this.at(0.2, () => c.skillMelee({ cls: 'sabre', power: P, range: 3.6, arc: 2.6, force: 0.9, look: 'arc', flip: true }));
          break;
        }
        // close the gap in a blink, cut as you arrive
        this.face(10, 1.3);
        const x0 = p.pos.x;
        const z0 = p.pos.z;
        p.rush(0.2, 30);
        this.audio.play('dodge', { vol: 0.9 });
        this.at(0.2, () => {
          p.perform('slash3', 0.42, 0.5);
          p.onSwing?.('sabre', true);
        });
        this.at(0.3, () => c.skillMelee({ cls: 'sabre', power: P, range: 3.4, arc: 2.8, force: 0.9, look: 'dash', fx: x0, fz: z0 }));
        break;
      }
      case 'impale': {
        this.face(8, 0.9);
        p.perform('thrust', 0.58, 7.5);
        p.onSwing?.('spear', true);
        this.at(0.26, () => {
          this.face(7, 0.7);
          c.skillMelee({ cls: 'spear', power: P, range: 5.6, arc: 0.8, force: 0.9, look: 'line' });
        });
        break;
      }
      case 'sweep': {
        p.perform('sweep', 0.64, 1);
        p.onSwing?.('spear', true);
        this.at(0.28, () => c.skillMelee({ cls: 'spear', power: P, range: 3.9, arc: 5.4, force: 1, look: 'arc' }));
        break;
      }
      case 'cleave': {
        this.face(5.5, 1.5);
        p.perform('slash3', 0.82, 3.2);
        p.onSwing?.('axe', true);
        this.at(0.4, () => c.skillMelee({ cls: 'axe', power: P, range: 4.2, arc: 6.283, force: 1, look: 'slam' }));
        break;
      }
      case 'warcry': {
        p.perform('howl', 0.9, 0);
        this.audio.play('horn_start', { vol: 0.8 });
        this.at(0.3, () => {
          c.skillMelee({ cls: 'axe', power: 0.3, range: 7, arc: 6.283, force: 1, look: 'cry' });
          this.rage = RAGE_TIME;
          this.rig.shake(0.5);
        });
        break;
      }
      case 'volley': {
        // three arrows in a fan
        p.drawFor(0.14);
        this.at(0.14, () => {
          for (let i = -1; i <= 1; i++) c.skillShot('bow', { power: P, yaw: i * 0.075, speed: 70, force: 0.5 });
        });
        break;
      }
      case 'piercing': {
        // one breath, one arrow through everything
        p.drawFor(0.32);
        this.audio.play('bow_full', { vol: 0.9 });
        this.at(0.32, () => c.skillShot('bow', { power: P, speed: 120, force: 0.9, pierce: 6 }));
        break;
      }
      case 'barrage': {
        p.perform('throw', 0.62, 0, false);
        for (let i = 0; i < 3; i++) this.at(0.16 + i * 0.16, () => c.skillShot('javelin', { power: P, yaw: (i - 1) * 0.03, speed: 40, force: 0.8 }));
        break;
      }
      case 'thunderspear': {
        p.perform('throw', 0.62, 0, false);
        this.at(0.28, () => {
          c.skillShot('javelin', { power: P, speed: 52, force: 1, blast: 4.5 });
          this.audio.play('lightning_crack', { vol: 0.7 });
          this.rig.shake(0.4);
        });
        break;
      }
    }
  }
}
