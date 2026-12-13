// Every hostile in the zone. Normal stats come from per-level curves scaled by
// archetype and tier, so the level bands stay coherent; bosses are hand-set.

import type { Archetype, EnemyDef, LootEntry, Tier } from '../contract.ts';

/** Base curves for a normal enemy of level L. */
export const enemyHp = (L: number): number => 45 + 26 * (L - 1);
export const enemyDamage = (L: number): number => 6 + 3.2 * (L - 1);
export const enemyXp = (L: number): number => 22 + 11 * L;

const ARCH: Record<Archetype, { hp: number; dmg: number; armor: number; speed: number; aggro: number; leash: number }> = {
  wolf: { hp: 0.85, dmg: 0.9, armor: 0, speed: 8.5, aggro: 18, leash: 45 },
  boar: { hp: 1.15, dmg: 1.1, armor: 0.1, speed: 7.5, aggro: 12, leash: 30 },
  raider: { hp: 1.0, dmg: 1.0, armor: 0.1, speed: 11, aggro: 30, leash: 80 },
  leopard: { hp: 0.95, dmg: 1.15, armor: 0.05, speed: 9, aggro: 16, leash: 35 },
  stone: { hp: 1.15, dmg: 1.15, armor: 0.25, speed: 3.2, aggro: 14, leash: 30 },
  ghostRider: { hp: 1.0, dmg: 1.05, armor: 0.15, speed: 12, aggro: 35, leash: 90 },
  wight: { hp: 1.1, dmg: 1.05, armor: 0.15, speed: 4.5, aggro: 14, leash: 25 },
  wightArcher: { hp: 0.8, dmg: 1.0, armor: 0.1, speed: 4, aggro: 28, leash: 25 },
  giant: { hp: 1, dmg: 1, armor: 0.2, speed: 9, aggro: 80, leash: 220 },
  guardian: { hp: 1, dmg: 1, armor: 0.25, speed: 5, aggro: 26, leash: 40 },
  khan: { hp: 1, dmg: 1, armor: 0.25, speed: 13, aggro: 60, leash: 400 },
};

const TIER: Record<Tier, { hp: number; dmg: number; xp: number; tenge: number; scale: number }> = {
  normal: { hp: 1, dmg: 1, xp: 1, tenge: 1, scale: 1 },
  rare: { hp: 2.6, dmg: 1.3, xp: 3, tenge: 4, scale: 1.3 },
  elite: { hp: 5, dmg: 1.4, xp: 8, tenge: 8, scale: 1.5 },
  boss: { hp: 1, dmg: 1, xp: 25, tenge: 20, scale: 1 },
};

interface Spec {
  name: string;
  archetype: Archetype;
  tier: Tier;
  level: number;
  look: string;
  loot: LootEntry[];
  title?: string;
  /** Overrides for hand-set enemies. */
  hp?: number;
  damage?: number;
  armor?: number;
  scale?: number;
  speed?: number;
}

function build(id: string, s: Spec): EnemyDef {
  const a = ARCH[s.archetype];
  const t = TIER[s.tier];
  const L = s.level;
  const lo = Math.round((2 + L) * t.tenge);
  return {
    id,
    name: s.name,
    archetype: s.archetype,
    tier: s.tier,
    level: L,
    hp: s.hp ?? Math.round(enemyHp(L) * a.hp * t.hp),
    damage: s.damage ?? Math.round(enemyDamage(L) * a.dmg * t.dmg),
    armor: s.armor ?? a.armor,
    speed: s.speed ?? a.speed * (s.tier === 'elite' ? 1.1 : 1),
    aggro: a.aggro * (s.tier === 'normal' ? 1 : 1.3),
    leash: a.leash * (s.tier === 'normal' ? 1 : 1.5),
    xp: Math.round(enemyXp(L) * t.xp),
    tenge: [lo, Math.round(lo * 1.8 + 2)],
    loot: s.loot,
    scale: s.scale ?? t.scale,
    look: s.look,
    title: s.title,
  };
}

const kumis = (chance: number): LootEntry => ({ item: 'kumis', chance });

const specs: Record<string, Spec> = {
  // ---------------------------------------------------------------- wolves 1-4
  wolf_yearling: {
    name: 'Yearling Wolf', archetype: 'wolf', tier: 'normal', level: 1, look: 'grey', scale: 0.85,
    loot: [{ item: 'wolf_pelt', chance: 0.45 }, { item: 'wolf_fang', chance: 0.35 }, kumis(0.08)],
  },
  wolf: {
    name: 'Steppe Wolf', archetype: 'wolf', tier: 'normal', level: 2, look: 'grey',
    loot: [{ item: 'wolf_pelt', chance: 0.55 }, { item: 'wolf_fang', chance: 0.4 }, kumis(0.08), { item: 'hat_kalpak', chance: 0.02 }],
  },
  wolf_hunter: {
    name: 'Grey Hunter', archetype: 'wolf', tier: 'normal', level: 3, look: 'dusk',
    loot: [{ item: 'wolf_pelt', chance: 0.6 }, { item: 'wolf_fang', chance: 0.4 }, kumis(0.1), { item: 'spear_boar', chance: 0.03 }],
  },
  wolf_rare: {
    name: 'Kokzhal the Blue-Maned', archetype: 'wolf', tier: 'rare', level: 4, look: 'blue',
    loot: [{ item: 'blue_mane', chance: 1 }, { item: 'trophy_kokzhal', chance: 1 }, { item: 'wolf_pelt', chance: 1, min: 2, max: 3 }, { item: 'hat_wolf', chance: 0.35 }, { item: 'kumis_old', chance: 0.5 }],
  },
  grey_mother: {
    name: 'The Grey Mother', title: 'Mother of the Pack', archetype: 'wolf', tier: 'elite', level: 4, look: 'silver',
    loot: [{ item: 'trophy_grey_mother', chance: 1 }, { item: 'charm_fang', chance: 1 }, { item: 'wolf_pelt', chance: 1, min: 3, max: 4 }, { item: 'kumis_old', chance: 1, min: 2, max: 2 }],
  },

  // ---------------------------------------------------------------- boars 4-6
  boar: {
    name: 'Reed Boar', archetype: 'boar', tier: 'normal', level: 4, look: 'brown',
    loot: [{ item: 'boar_hide', chance: 0.5 }, { item: 'boar_tusk', chance: 0.45 }, kumis(0.08), { item: 'axe_wood', chance: 0.03 }],
  },
  boar_tusker: {
    name: 'Old Tusker', archetype: 'boar', tier: 'normal', level: 6, look: 'black', scale: 1.12,
    loot: [{ item: 'boar_hide', chance: 0.55 }, { item: 'boar_tusk', chance: 0.6 }, kumis(0.1), { item: 'axe_bronze', chance: 0.03 }, { item: 'kurt', chance: 0.1 }],
  },
  boar_rare: {
    name: 'Kaban-Ata, Father of the Marsh', archetype: 'boar', tier: 'rare', level: 6, look: 'moss',
    loot: [{ item: 'trophy_boar', chance: 1 }, { item: 'boar_hide', chance: 1, min: 2, max: 3 }, { item: 'axe_bronze', chance: 0.4 }, { item: 'kazy', chance: 0.6 }],
  },

  // ---------------------------------------------------------------- raiders 5-9
  raider: {
    name: 'Horse Thief', archetype: 'raider', tier: 'normal', level: 5, look: 'brown',
    loot: [{ item: 'stolen_silver', chance: 0.45 }, { item: 'arrowhead', chance: 0.35 }, kumis(0.12), { item: 'bow_sinew', chance: 0.025 }, { item: 'coat_quilted', chance: 0.025 }],
  },
  raider_rider: {
    name: 'Barymta Raider', archetype: 'raider', tier: 'normal', level: 6, look: 'red',
    loot: [{ item: 'stolen_silver', chance: 0.5 }, { item: 'arrowhead', chance: 0.35 }, kumis(0.12), { item: 'sabre_steppe', chance: 0.03 }, { item: 'boots_riding', chance: 0.03 }, { item: 'kazy', chance: 0.06 }],
  },
  raider_outrider: {
    name: 'Raider Outrider', archetype: 'raider', tier: 'normal', level: 6, look: 'black',
    loot: [{ item: 'stolen_silver', chance: 0.55 }, { item: 'arrowhead', chance: 0.3 }, kumis(0.12), { item: 'jav_iron', chance: 0.03 }, { item: 'hat_fox', chance: 0.03 }],
  },
  raider_robber: {
    name: 'Grave Robber', archetype: 'raider', tier: 'normal', level: 7, look: 'dust',
    loot: [{ item: 'grave_gold', chance: 0.3 }, { item: 'arrowhead', chance: 0.5 }, kumis(0.1), { item: 'axe_sagaris', chance: 0.02 }],
  },
  raider_rare: {
    name: 'Shora the Scarred', archetype: 'raider', tier: 'rare', level: 9, look: 'scar',
    loot: [{ item: 'stolen_silver', chance: 1, min: 3, max: 5 }, { item: 'sabre_damask', chance: 0.35 }, { item: 'coat_lamellar', chance: 0.25 }, { item: 'kumis_old', chance: 0.6 }],
  },
  raider_bek: {
    name: 'Karabas', title: 'Bek of the Stolen Herds', archetype: 'raider', tier: 'elite', level: 9, look: 'wolfskin',
    // his brand is not dropped: he lives, and hands it over at the parley (chapter 13, order 6.5)
    loot: [{ item: 'spear_red', chance: 1 }, { item: 'stolen_silver', chance: 1, min: 4, max: 6 }, { item: 'beshbarmak', chance: 0.5 }],
  },
  // the feast's champion (chapter 9, order 7.1): a bout in the ring, on foot; he yields (feast.ts), so he drops nothing
  champion: {
    name: 'Qaisar', title: 'Champion of the Naiman', archetype: 'raider', tier: 'elite', level: 11, look: 'brown',
    loot: [],
  },

  // ---------------------------------------------------------------- leopards 7-10
  leopard: {
    name: 'Crag Leopard', archetype: 'leopard', tier: 'normal', level: 7, look: 'smoke',
    loot: [{ item: 'leopard_claw', chance: 0.5 }, { item: 'leopard_pelt', chance: 0.25 }, { item: 'edelweiss', chance: 0.3 }, kumis(0.1), { item: 'boots_ibex', chance: 0.02 }],
  },
  leopard_snow: {
    name: 'Snow Leopard', archetype: 'leopard', tier: 'normal', level: 8, look: 'white',
    loot: [{ item: 'leopard_claw', chance: 0.55 }, { item: 'leopard_pelt', chance: 0.35 }, kumis(0.1), { item: 'bow_birch', chance: 0.025 }, { item: 'honey', chance: 0.08 }],
  },
  leopard_rare: {
    name: 'Smoke-on-the-Rocks', archetype: 'leopard', tier: 'rare', level: 9, look: 'ghost',
    loot: [{ item: 'trophy_smoke', chance: 1 }, { item: 'leopard_pelt', chance: 1, min: 2, max: 2 }, { item: 'boots_ibex', chance: 0.4 }, { item: 'kumis_old', chance: 0.6 }],
  },
  ak_bars: {
    name: 'Ak Bars', title: 'The White Leopard', archetype: 'leopard', tier: 'elite', level: 10, look: 'snow',
    loot: [{ item: 'trophy_ak_bars', chance: 1 }, { item: 'coat_akbars', chance: 1 }, { item: 'leopard_pelt', chance: 1, min: 2, max: 3 }, { item: 'draught', chance: 1 }],
  },

  // ---------------------------------------------------------------- stone warriors 10-12
  stone: {
    name: 'Balbal Warrior', archetype: 'stone', tier: 'normal', level: 10, look: 'grey',
    loot: [{ item: 'stone_shard', chance: 0.6 }, { item: 'arrowhead', chance: 0.25 }, kumis(0.08), { item: 'axe_sagaris', chance: 0.025 }],
  },
  stone_spear: {
    name: 'Balbal Spearman', archetype: 'stone', tier: 'normal', level: 11, look: 'lichen',
    loot: [{ item: 'stone_shard', chance: 0.65 }, { item: 'grave_gold', chance: 0.12 }, kumis(0.1), { item: 'spear_red', chance: 0.025 }, { item: 'coat_lamellar', chance: 0.025 }],
  },
  stone_rare: {
    name: 'Moss-Beard', archetype: 'stone', tier: 'rare', level: 12, look: 'moss',
    loot: [{ item: 'trophy_moss', chance: 1 }, { item: 'watcher_eye', chance: 1 }, { item: 'stone_shard', chance: 1, min: 3, max: 4 }, { item: 'jav_ash', chance: 0.35 }],
  },
  stone_captain: {
    name: 'Captain of the Watchers', title: 'First of the Balbals', archetype: 'stone', tier: 'elite', level: 10, look: 'ember',
    loot: [{ item: 'trophy_captain', chance: 1 }, { item: 'axe_watcher', chance: 1 }, { item: 'watcher_eye', chance: 1 }, { item: 'stone_shard', chance: 1, min: 3, max: 5 }],
  },

  // ---------------------------------------------------------------- ghost riders 12-14
  ghost: {
    name: 'Rider of the Host', archetype: 'ghostRider', tier: 'normal', level: 12, look: 'pale',
    loot: [{ item: 'pale_hair', chance: 0.45 }, { item: 'grave_gold', chance: 0.2 }, kumis(0.1), { item: 'hat_iron', chance: 0.02 }],
  },
  ghost_lancer: {
    name: 'Lancer of the Host', archetype: 'ghostRider', tier: 'normal', level: 13, look: 'frost',
    loot: [{ item: 'pale_hair', chance: 0.5 }, { item: 'grave_gold', chance: 0.25 }, kumis(0.12), { item: 'sabre_moon', chance: 0.02 }, { item: 'bow_eagle', chance: 0.015 }],
  },
  ghost_rare: {
    name: 'The Rider Without a Face', archetype: 'ghostRider', tier: 'rare', level: 14, look: 'void',
    loot: [{ item: 'trophy_faceless', chance: 1 }, { item: 'pale_hair', chance: 1, min: 3, max: 4 }, { item: 'sabre_moon', chance: 0.35 }, { item: 'draught', chance: 0.6 }],
  },
  // once the storm is broken the Host rides in its strength (order 8.8: ground for a rider of 14 to 17 who hunts)
  ghost_vanguard: {
    name: 'Vanguard of the Host', archetype: 'ghostRider', tier: 'normal', level: 15, look: 'black',
    loot: [{ item: 'pale_hair', chance: 0.55 }, { item: 'grave_gold', chance: 0.3 }, { item: 'kumis_old', chance: 0.1 }, { item: 'boots_forty', chance: 0.02 }],
  },
  ghost_bek: {
    name: 'Kara Bek', title: 'Standard-Bearer of the Host', archetype: 'ghostRider', tier: 'elite', level: 13, look: 'black', hp: 2300,
    loot: [{ item: 'trophy_bek', chance: 1 }, { item: 'spear_bek', chance: 1 }, { item: 'boots_host', chance: 1 }, { item: 'pale_hair', chance: 1, min: 3, max: 4 }],
  },

  // ---------------------------------------------------------------- the barrow 16-18 (a level under the rider who meets them, as V1's; the Guardian at the rider's 17, as V1's at his)
  wight: {
    name: 'Barrow Wight', archetype: 'wight', tier: 'normal', level: 16, look: 'bone',
    loot: [{ item: 'bone_charm', chance: 0.5 }, { item: 'grave_gold', chance: 0.3 }, kumis(0.12), { item: 'sabre_barrow', chance: 0.03 }],
  },
  // the Forty's hounds (order 8.3): the hall's pack, buried with their riders; a wolf's mind, the dead's level
  grave_hound: {
    name: 'Hound of the Forty', archetype: 'wolf', tier: 'normal', level: 16, look: 'bone',
    loot: [{ item: 'bone_charm', chance: 0.35 }, { item: 'wolf_fang', chance: 0.3 }],
  },
  wight_archer: {
    name: 'Wight Archer', archetype: 'wightArcher', tier: 'normal', level: 16, look: 'bone',
    loot: [{ item: 'bone_charm', chance: 0.45 }, { item: 'arrowhead', chance: 0.6 }, kumis(0.12), { item: 'coat_scale', chance: 0.02 }],
  },
  wight_gilded: {
    name: 'Gilded Wight', archetype: 'wight', tier: 'normal', level: 17, look: 'gold',
    loot: [{ item: 'grave_gold', chance: 0.55 }, { item: 'bone_charm', chance: 0.3 }, { item: 'kumis_old', chance: 0.1 }, { item: 'axe_kings', chance: 0.03 }],
  },
  wight_archer_gilded: {
    name: 'Gilded Bowman', archetype: 'wightArcher', tier: 'normal', level: 17, look: 'gold',
    loot: [{ item: 'grave_gold', chance: 0.5 }, { item: 'arrowhead', chance: 0.5 }, { item: 'kumis_old', chance: 0.1 }, { item: 'charm_sun', chance: 0.02 }],
  },
  wight_rare: {
    name: 'Tolagai, One of the Forty', archetype: 'wight', tier: 'rare', level: 18, look: 'crowned',
    loot: [{ item: 'trophy_forty', chance: 1 }, { item: 'grave_gold', chance: 1, min: 3, max: 5 }, { item: 'spear_forty', chance: 0.4 }, { item: 'hat_forty', chance: 0.3 }, { item: 'draught', chance: 0.6 }],
  },
  wight_archer_rare: {
    name: 'Zhebe, Archer of the Forty', archetype: 'wightArcher', tier: 'rare', level: 18, look: 'crowned',
    loot: [{ item: 'trophy_forty', chance: 1 }, { item: 'grave_gold', chance: 1, min: 3, max: 5 }, { item: 'charm_sun', chance: 0.4 }, { item: 'jav_forty', chance: 0.3 }, { item: 'draught', chance: 0.6 }],
  },

  // ---------------------------------------------------------------- bosses
  storm_walker: {
    name: 'The Storm Walker', title: 'Who Walks Inside the Weather', archetype: 'giant', tier: 'boss', level: 16, look: 'storm',
    hp: 7500, damage: 44, armor: 0.2,
    loot: [{ item: 'trophy_storm', chance: 1 }, { item: 'jav_thunder', chance: 1 }, { item: 'charm_storm', chance: 1 }, { item: 'fulgurite', chance: 1, min: 2, max: 3 }],
  },
  tomb_guardian: {
    name: 'The Guardian of the Vault', title: 'Keeper of the Golden Key', archetype: 'guardian', tier: 'boss', level: 17, look: 'gilded',
    hp: 7000, damage: 44, armor: 0.25,
    loot: [{ item: 'trophy_guardian', chance: 1 }, { item: 'bow_forty', chance: 1 }, { item: 'grave_gold', chance: 1, min: 4, max: 6 }, { item: 'draught', chance: 1, min: 2, max: 2 }],
  },
  altyn_khan: {
    name: 'Altyn Khan', title: 'The Sleeper in Gold', archetype: 'khan', tier: 'boss', level: 20, look: 'gold',
    hp: 13000, damage: 50, armor: 0.25,
    loot: [{ item: 'trophy_khan', chance: 1 }, { item: 'hat_golden', chance: 1 }, { item: 'coat_golden', chance: 1 }, { item: 'grave_gold', chance: 1, min: 6, max: 9 }],
  },
};

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(
  Object.entries(specs).map(([id, s]) => [id, build(id, s)]),
);

/**
 * The barrow's dead after the Khan (order 8.7, "The summer goes on"): the barrow can be entered again and its dead
 * stand at level 20. Each is a twin of its own (`<id>_20`, `of` its id: a quest that asks for the one counts the
 * other), on the curve at 20 by the same build, with the same loot. spawns.ts puts them in once khan:fallen is set.
 */
export const BARROW_DEAD = ['wight', 'grave_hound', 'wight_archer', 'wight_gilded', 'wight_archer_gilded', 'wight_rare', 'wight_archer_rare'];
for (const id of BARROW_DEAD) ENEMIES[id + '_20'] = { ...build(id + '_20', { ...specs[id], level: 20 }), of: id };
/** The Storm Walker of the sixth call (order 8.7): he walks again after the Khan, at 20, a twin as the barrow's are. */
ENEMIES.storm_walker_20 = { ...build('storm_walker_20', { ...specs.storm_walker, level: 20 }), of: 'storm_walker' };
