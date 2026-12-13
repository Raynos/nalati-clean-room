// Levels, derived stats and damage maths. Pure functions; the facade feeds
// them the current state.

import type { DerivedStats, EnemyDef, EquipSlot, HitInfo, ItemDef, WeaponClass } from './contract.ts';
import { isRanged } from './contract.ts';

/** Levels run 1 to 20 in five bands of four (V2-PLAN 6, "Levels and reward"; order 8.8). */
export const MAX_LEVEL = 20;
/** The bands: 1-4, 5-8, 9-12, 13-16, 17-20. */
export const BAND = 4;

/**
 * XP needed to go from level L to L+1 (index L; [0] unused, [20] = 0 at cap). V1's figures to 13, then 400 more a
 * level: 4,800 from 13, then 5,200 ... 7,200 to reach 20 (order 8.8). The curve is not tuned; rewards are.
 */
export const XP_TO_NEXT: number[] = [0, 300, 550, 850, 1200, 1600, 2000, 2400, 2800, 3200, 3600, 4000, 4400, 4800, 5200, 5600, 6000, 6400, 6800, 7200, 0];

/** Total XP from level 1 to reach `level`. */
export function xpForLevel(level: number): number {
  let s = 0;
  for (let l = 1; l < level && l < MAX_LEVEL; l++) s += XP_TO_NEXT[l];
  return s;
}

/** The first chapters of the main chain a rider meets at their own level; each later one he meets a level under it. */
export const AT_LEVEL_CHAPTERS = 4;

/**
 * The level the main story alone brings a rider to as he takes up the chapter at `index` in the main order (order 8.8):
 * chapters 1 to 4 at their level, each later one a level under it. Side work makes up the rest.
 */
export const arrivalLevel = (index: number, chapterLevel: number): number =>
  index < AT_LEVEL_CHAPTERS ? chapterLevel : Math.max(1, chapterLevel - 1);

/** Total xp at a level with its fraction (7.5 is half way through level 7). */
export function xpAt(level: number): number {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return xpForLevel(l) + (level - l) * (XP_TO_NEXT[l] ?? 0);
}

/**
 * Side work pays in step with the story (order 8.8): a rider who does all the side work there is takes up each
 * chapter at its level or one over. While a chapter is in hand, side work (side quests, the board, the calls, the
 * rides, the finds, the kills a job asks for, and rares, elites and bosses the story does not) pays in full until the
 * rider is SIDE_AIM into the chapter's own level (sideCap); past that it pays SIDE_OVER of itself. The chapter's own
 * pay then brings him to the next one about as far into its level, since the main story is set to carry a rider from
 * each chapter's level to the next's (all but chapter 4's, which pays little: he comes to chapter 5 under its level
 * and a half, and the side work open then makes it up). The main story and the hunt of plain enemies pay as ever, so
 * a rider who hunts still climbs; with the story told nothing is cut. The coin, gear and unlocks of side work are
 * paid whole: they are the other half of what it earns.
 */
export const SIDE_AIM = 0.5;
export const SIDE_OVER = 0.1;

/** The cap, in total xp, while a chapter of `chapterLevel` is in hand. */
export const sideCap = (chapterLevel: number): number => xpAt(Math.min(MAX_LEVEL, chapterLevel + SIDE_AIM));

/** What `amount` of side xp pays to a rider with `total` xp under `cap`: in full up to the cap, SIDE_OVER past it. */
export function sidePay(amount: number, total: number, cap: number): number {
  const under = Math.max(0, Math.min(amount, cap - total));
  return under + (amount - under) * SIDE_OVER;
}

/**
 * How an enemy's level reads against the rider's (order 5.12; an MMO's con colours): grey is far below and worth
 * little, green a little below, even within a level, orange two or three above, red four and more above.
 */
export type LevelTone = 'grey' | 'green' | 'even' | 'orange' | 'red';
export function levelTone(enemyLevel: number, playerLevel: number): LevelTone {
  const d = enemyLevel - playerLevel;
  return d <= -5 ? 'grey' : d <= -2 ? 'green' : d <= 1 ? 'even' : d <= 3 ? 'orange' : 'red';
}

/**
 * What a ride to a medal pays, every time (order 5.12): a twelfth of the level in hand at gold, less at silver and
 * bronze. Twelve gold rides are a level at any level; the calls' herding pays besides.
 */
export const RIDE_PAY = { gold: 1 / 12, silver: 0.8 / 12, bronze: 0.6 / 12 } as const;
export function ridePay(level: number, medal: 'gold' | 'silver' | 'bronze'): number {
  return Math.round((XP_TO_NEXT[Math.min(level, MAX_LEVEL)] ?? 0) * RIDE_PAY[medal]);
}

/** Fraction of an enemy's XP granted, by how far it is above/below the player. */
export function xpLevelFactor(enemyLevel: number, playerLevel: number): number {
  const d = enemyLevel - playerLevel;
  return d >= 0 ? Math.min(1.25, 1 + 0.05 * d) : Math.max(0.2, 1 + 0.15 * d);
}

export interface Buff {
  stat: 'attack' | 'defense' | 'speed';
  amount: number;
  left: number;
  /** Item that granted it (re-using the same item refreshes it). */
  source: string;
}

/** Level + gear + buffs. */
export function deriveStats(level: number, gear: ItemDef[], buffs: Buff[]): DerivedStats {
  let hp = 0, attack = 0, defense = 0, stamina = 0, crit = 0, horseSpeed = 0, horseStamina = 0, horseRecover = 0;
  for (const g of gear) {
    const b = g.bonus;
    if (!b) continue;
    hp += b.hp ?? 0;
    attack += b.attack ?? 0;
    defense += b.defense ?? 0;
    stamina += b.stamina ?? 0;
    crit += b.crit ?? 0;
    horseSpeed += b.horseSpeed ?? 0;
    horseStamina += b.horseStamina ?? 0;
    horseRecover += b.horseRecover ?? 0;
  }
  for (const b of buffs) {
    if (b.stat === 'attack') attack += b.amount;
    else if (b.stat === 'defense') defense += b.amount;
  }
  return {
    level,
    maxHp: Math.round(100 + 20 * (level - 1) + hp),
    maxStamina: Math.round(100 + 4 * (level - 1) + stamina),
    attack: Math.round(2 * (level - 1) + attack),
    defense: Math.min(0.75, defense),
    crit: Math.min(0.6, 0.05 + crit),
    horseSpeed: 1 + horseSpeed,
    horseStamina: 1 + horseStamina,
    horseRecover: 1 + horseRecover,
  };
}

/** XP bonus fraction from gear (charms). */
export function xpBonus(gear: ItemDef[]): number {
  let x = 0;
  for (const g of gear) x += g.bonus?.xp ?? 0;
  return x;
}

/** Which gear slot a weapon class lives in. */
export const weaponSlot = (c: WeaponClass): EquipSlot => (isRanged(c) ? 'ranged' : 'melee');

/** Damage of an unarmed / mismatched strike (fists, a stick). */
export const BARE_DAMAGE = 5;
export const CRIT_MULT = 1.75;
export const HEADSHOT_RANGED = 2.0;
export const HEADSHOT_MELEE = 1.4;
export const BACKSTAB_MULT = 1.75;

/** Mounted multiplier. The spear becomes a lance: it scales hard with gallop. */
export function mountedMult(weapon: ItemDef | undefined, hit: HitInfo): number {
  if (!hit.mounted) return 1;
  const g = Math.max(0, Math.min(1, hit.gallop));
  if (hit.weaponClass === 'spear') {
    const mb = weapon?.mountedBonus ?? 0.6;
    return 1 + mb * (0.4 + 1.6 * g);
  }
  const mb = weapon?.mountedBonus ?? (isRanged(hit.weaponClass) ? 0.1 : 0.15);
  return 1 + mb * (0.5 + 0.5 * g);
}

/** Player-vs-enemy level scaling. */
export const levelMult = (attacker: number, defender: number): number => Math.max(0.55, Math.min(1.4, 1 + 0.08 * (attacker - defender)));

/** Damage the player deals to an enemy. `rand` is a 0..1 generator. */
export function computeDamageToEnemy(
  stats: DerivedStats, weapon: ItemDef | undefined, def: EnemyDef, hit: HitInfo, rand: () => number,
): { amount: number; crit: boolean } {
  const w = weapon && weapon.weaponClass === hit.weaponClass ? weapon : undefined;
  let dmg = ((w?.damage ?? BARE_DAMAGE) + stats.attack) * Math.max(0, hit.power);
  dmg *= mountedMult(w, hit);
  dmg *= levelMult(stats.level, def.level);
  if (hit.headshot) dmg *= isRanged(hit.weaponClass) ? HEADSHOT_RANGED : HEADSHOT_MELEE;
  if (hit.backstab) dmg *= BACKSTAB_MULT;
  const crit = rand() < stats.crit + (hit.backstab ? 0.25 : 0);
  if (crit) dmg *= CRIT_MULT;
  dmg *= 1 - Math.max(0, Math.min(0.8, def.armor));
  dmg *= 0.92 + rand() * 0.16;
  return { amount: Math.max(1, Math.round(dmg)), crit };
}

/** Damage an enemy deals to the player for an attack of `power` (1 = normal swing). */
export function computeDamageToPlayer(stats: DerivedStats, def: EnemyDef, power: number, rand: () => number): number {
  let dmg = def.damage * Math.max(0, power);
  dmg *= Math.max(0.6, Math.min(1.5, 1 + 0.08 * (def.level - stats.level)));
  dmg *= 1 - stats.defense;
  dmg *= 0.9 + rand() * 0.2;
  return Math.max(1, Math.round(dmg));
}

/** A rough "how good is this item" score used by autoEquip. */
export function gearScore(it: ItemDef): number {
  const b = it.bonus ?? {};
  return (
    (it.damage ?? 0) * 3 +
    (b.hp ?? 0) * 0.5 + (b.defense ?? 0) * 400 + (b.attack ?? 0) * 3 + (b.crit ?? 0) * 300 + (b.stamina ?? 0) * 0.3 +
    (b.horseSpeed ?? 0) * 500 + (b.horseStamina ?? 0) * 300 + (b.horseRecover ?? 0) * 300 + (b.xp ?? 0) * 100
  );
}
