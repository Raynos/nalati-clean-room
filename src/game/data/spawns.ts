// Where enemies live. Budget: at most ~42 always-on overworld enemies in any
// phase, plus one quest/happening group of up to 4. The barrow is counted
// apart (the presentation builds it only while the player is underground).

import type { SpawnGroup, TimePhase } from '../contract.ts';

const DAY: TimePhase[] = ['dawn', 'day'];
const LIGHT: TimePhase[] = ['dawn', 'day', 'dusk'];
const DUSK_NIGHT: TimePhase[] = ['dusk', 'night'];
const NIGHT: TimePhase[] = ['night'];

export const SPAWNS: SpawnGroup[] = [
  // ---------------------------------------------------------------- Wolf Meadows (1-4)
  // 61 m south of the story's wolves (they stood 12.8 m off and joined that fight at level 1: V2-PLAN Appendix A1)
  { id: 'wm_yearlings', enemy: 'wolf_yearling', count: 3, x: -90, z: 30, radius: 12, respawn: 90, phases: LIGHT },
  { id: 'wm_pack', enemy: 'wolf', count: 3, poi: 'wolf_meadows', radius: 18, respawn: 120 },
  { id: 'wm_hunters', enemy: 'wolf_hunter', count: 2, x: -150, z: 100, radius: 14, respawn: 120 },
  { id: 'wm_kokzhal', enemy: 'wolf_rare', count: 1, x: -170, z: 48, radius: 10, respawn: 900 },
  { id: 'den_guard', enemy: 'wolf_hunter', count: 1, poi: 'wolf_den', radius: 10, respawn: 180 },
  // the Grey Mother waits in her den for her own quest (a wolf cull before it left the den empty for 20 minutes),
  // and once she is avenged she comes back now and then as a rare
  { id: 'den_mother', enemy: 'grey_mother', count: 1, poi: 'wolf_den', radius: 4, respawn: 1200, whenStep: 'sq_grey_mother:0' },
  { id: 'den_mother_again', enemy: 'grey_mother', count: 1, poi: 'wolf_den', radius: 4, respawn: 1200, afterQuest: 'sq_grey_mother' },
  { id: 'pass_wolves', enemy: 'wolf_hunter', count: 2, poi: 'pass_shrine', radius: 14, respawn: 150 },

  // ---------------------------------------------------------------- marsh and poplars (4-6)
  { id: 'marsh_boars', enemy: 'boar', count: 3, poi: 'reed_marsh', radius: 16, respawn: 120, phases: LIGHT },
  { id: 'marsh_tuskers', enemy: 'boar_tusker', count: 2, x: 168, z: 188, radius: 10, respawn: 150, phases: LIGHT },
  { id: 'poplar_boars', enemy: 'boar', count: 2, poi: 'poplar_grove', radius: 14, respawn: 120, phases: LIGHT },
  { id: 'poplar_kaban', enemy: 'boar_rare', count: 1, x: -128, z: 182, radius: 8, respawn: 900 },

  // ---------------------------------------------------------------- roads (5-9), by day
  { id: 'kings_raiders', enemy: 'raider', count: 2, x: 142, z: 4, radius: 16, respawn: 150, phases: DAY },
  { id: 'cross_raiders', enemy: 'raider_rider', count: 2, x: 18, z: -26, radius: 12, respawn: 150, phases: DAY },
  { id: 'wolfroad_raiders', enemy: 'raider_rider', count: 2, x: -150, z: 4, radius: 14, respawn: 150, phases: DAY },
  // the riders in red opened the mounds for grave gold until chapter 13 (order 8.1): from then they ride with the valley
  // (and come once the Lotus Ride is run: before that they stood 43 m off chapter 1's pair of wolves, a level 7 by a level 1
  // fight that runs 20 m from its mark: tests/story-ground.test.ts)
  { id: 'mound_robbers', enemy: 'raider_robber', count: 2, poi: 'great_mound', radius: 20, respawn: 180, phases: DAY, unlessFlag: 'red:valley', afterQuest: 'mq_courier' },
  { id: 'plateau_thieves', enemy: 'raider_outrider', count: 2, x: 220, z: -150, radius: 14, respawn: 180, phases: DAY },
  // Shora keeps off the Kings Road on the flat below the old mound, 70 m inside the gate: clear of its keeper (gates.ts),
  // and out of a rare's sight (39 m) of the way down the Shepherds Ramp to camp, which a rider of level 4 takes in
  // chapter 4 (A3; at 202, 18 he was 24 m off it)
  { id: 'gate_shora', enemy: 'raider_rare', count: 1, x: 190, z: 44, radius: 8, respawn: 900, phases: DAY },
  // Karabas's camp at the Wolf Road gate and its guard are retired (order 6.5): he lives, and is met at the red camp

  // ---------------------------------------------------------------- crags (7-10)
  // three on the shelf the trail climbs to and the snow leopard apart by the tarn: the eyrie's four are met as a pack and then a duel, not five at once
  // chapter 6 (order 6.3): on the eyrie's shelf the leopards come one at a time, the next a few seconds after the last
  // falls; once the chapter is done the three roam the shelf together again
  { id: 'eyrie_leopards', enemy: 'leopard', count: 1, x: -121, z: -191, radius: 11, respawn: 5, whenStep: 'mq_eagle:1' },
  { id: 'crag_leopards', enemy: 'leopard', count: 3, x: -121, z: -191, radius: 11, respawn: 150, afterQuest: 'mq_eagle' },
  { id: 'crag_snow', enemy: 'leopard_snow', count: 1, x: -149, z: -200, radius: 4, respawn: 150 },
  { id: 'ledge_leopard', enemy: 'leopard_snow', count: 1, poi: 'lotus_ledge', radius: 10, respawn: 150 },
  { id: 'ledge_ak_bars', enemy: 'ak_bars', count: 1, poi: 'lotus_ledge', radius: 4, respawn: 1200 },
  { id: 'crag_smoke', enemy: 'leopard_rare', count: 1, x: -84, z: -220, radius: 8, respawn: 900 },

  // ---------------------------------------------------------------- Field of Kings (10-12; 17-18 late), dusk and night
  // once the gold is back in the mound the dead walk the field by night in their place, and after the meadow the gilded
  // dead at the mound (order 8.8: ground for a rider of 16 to 19 who hunts, inside the night's budget)
  // (the stones stand within 15 m of their waking stone: at 18 the way home from the Shepherds Ramp in chapter 4 ran
  // inside a level-10 stone's sight, A3)
  // the field's west four wake once the Lotus Ride is run (chapter 6, level 7, may meet them): their circle is 16 m from chapter
  // 1's pair of wolves, and seed 3 at hour 21 lost its level 2 rider to one at (114, 57) (tests/story-ground.test.ts)
  { id: 'field_stones', enemy: 'stone', count: 4, x: 130, z: 50, radius: 15, respawn: 150, phases: DUSK_NIGHT, unlessFlag: 'gold:lights', afterQuest: 'mq_courier' },
  { id: 'field_dead', enemy: 'wight', count: 3, x: 130, z: 50, radius: 18, respawn: 150, phases: NIGHT, whenFlag: 'gold:lights' },
  { id: 'field_stones_e', enemy: 'stone', count: 2, x: 204, z: 64, radius: 12, respawn: 150, phases: DUSK_NIGHT, unlessFlag: 'meadow:stays' },
  { id: 'mound_gilded', enemy: 'wight_gilded', count: 2, poi: 'great_mound', radius: 16, respawn: 180, phases: NIGHT, whenFlag: 'meadow:stays' },
  { id: 'field_spears', enemy: 'stone_spear', count: 2, x: 216, z: 96, radius: 10, respawn: 150, phases: DUSK_NIGHT },
  // the Captain's guard stands on the way in, not in his circle: you break them first, then meet him alone
  { id: 'ring_guard', enemy: 'stone_spear', count: 2, x: 166, z: 138, radius: 5, respawn: 900, phases: DUSK_NIGHT },
  // he wakes when the story calls him: felled earlier (riding through the field at step 1) he did not count and stood 20 minutes away from his own fight
  { id: 'ring_captain', enemy: 'stone_captain', count: 1, poi: 'stone_ring', radius: 3, respawn: 1200, phases: DUSK_NIGHT, whenStep: 'mq_stones:3' },
  { id: 'field_mossbeard', enemy: 'stone_rare', count: 1, x: 132, z: 118, radius: 8, respawn: 1200, phases: DUSK_NIGHT },

  // ---------------------------------------------------------------- ridges (12-15), night
  // the Host rides the ridge once the story reaches it: before that path 1 lies 28 m off the level 4 and 6 roads (A3)
  { id: 'ridge_host', enemy: 'ghost', count: 3, poi: 'riders_ridge', radius: 24, respawn: 150, phases: NIGHT, afterQuest: 'mq_stones' },
  { id: 'ridge_lancers', enemy: 'ghost_lancer', count: 3, x: -196, z: -80, radius: 18, respawn: 150, phases: NIGHT, afterQuest: 'mq_stones' },
  // the rim's riders come once the story reaches the Host: before that their path crosses the level 3 horse step (A3)
  { id: 'rim_host', enemy: 'ghost', count: 2, x: 170, z: -100, radius: 16, respawn: 150, phases: NIGHT, afterQuest: 'mq_stones', unlessFlag: 'storm:broken' },
  // once the storm is broken the Host's vanguard rides the rim in their place (order 8.8: ground for 14 to 17)
  { id: 'rim_vanguard', enemy: 'ghost_vanguard', count: 3, x: 170, z: -100, radius: 16, respawn: 150, phases: NIGHT, whenFlag: 'storm:broken' },
  // he rides only once the Host's horn is taken: three levels over the rider the elder sends up, he joined that fight uninvited and ended it
  { id: 'ridge_faceless', enemy: 'ghost_rare', count: 1, x: -214, z: -86, radius: 10, respawn: 1200, phases: NIGHT, afterQuest: 'mq_riders' },
  // like the Captain: he rides out when the story calls him (felled in the host fight at step 2 he did not count, and step 3 waited out his respawn or met him whole after a rest)
  { id: 'ridge_bek', enemy: 'ghost_bek', count: 1, x: -150, z: -62, radius: 6, respawn: 1200, phases: NIGHT, whenStep: 'mq_riders:4' },
  { id: 'ridge_bek_again', enemy: 'ghost_bek', count: 1, x: -150, z: -62, radius: 6, respawn: 1200, phases: NIGHT, whenStep: 'b_kara_bek:0' },

  // ---------------------------------------------------------------- the Barrow of the Forty (17-19)
  { id: 'b_ante', enemy: 'wight', count: 3, poi: 'barrow_door', room: 'antechamber', radius: 6, respawn: 300 },
  // order 8.3: each room asks its own: the hall a pack of the Forty's hounds; the bows are on the chasm's far ledge
  { id: 'b_hall', enemy: 'grave_hound', count: 5, poi: 'barrow_door', room: 'hall_forty', radius: 8, respawn: 300 },
  { id: 'b_ossuary', enemy: 'wight_gilded', count: 3, poi: 'barrow_door', room: 'ossuary', radius: 8, respawn: 300 },
  { id: 'b_tolagai', enemy: 'wight_rare', count: 1, poi: 'barrow_door', room: 'ossuary', radius: 4, respawn: 1200 },
  { id: 'b_chasm', enemy: 'wight_archer_gilded', count: 3, poi: 'barrow_door', room: 'chasm', radius: 10, respawn: 300 },
  { id: 'b_zhebe', enemy: 'wight_archer_rare', count: 1, poi: 'barrow_door', room: 'chasm', radius: 4, respawn: 1200 },
  // once he falls he stays down: a zone reset (falling in battle, climbing out) must not raise him between you and the khan
  { id: 'b_guardian', enemy: 'tomb_guardian', count: 1, poi: 'barrow_door', room: 'guardian_vault', radius: 3, respawn: 0, unlessFlag: 'barrow:guardian' },
  // The Sleeper wakes when the gold door opens and is gone once he falls.
  { id: 'b_khan', enemy: 'altyn_khan', count: 1, poi: 'great_mound', room: 'gold_chamber', radius: 3, respawn: 0, whenFlag: 'khan:wake', unlessFlag: 'khan:fallen' },

  // ---------------------------------------------------------------- story and happenings
  // chapter 1 (order 4.2): wolves at the flock in the corral, fought from Marat's mare on the short grass round it:
  // one south of the ring, then a pair on the flat to the north-east
  { id: 'ch1_wolf', enemy: 'wolf_yearling', count: 1, x: 62, z: 128, radius: 3, respawn: 30, whenStep: 'mq_arrival:4' },
  { id: 'ch1_pair', enemy: 'wolf_yearling', count: 2, x: 102, z: 72, radius: 5, respawn: 30, whenStep: 'mq_arrival:5' },
  // chapter 2 (order 4.3): on foot in the tall grass west of camp, one wolf just past the grass's edge, then three,
  // each back 40 s after it falls (four back every 25 s kept a level 1 rider in a fight he could not leave: A1); below
  // level 4 one comes at a time (ai/common.ts attackLimit)
  { id: 'q_wolves_one', enemy: 'wolf_yearling', count: 1, x: -58, z: 87, radius: 3, respawn: 40, whenStep: 'mq_wolves:1' },
  { id: 'q_wolves', enemy: 'wolf_yearling', count: 3, x: -62, z: 84, radius: 10, respawn: 40, whenStep: 'mq_wolves:2' },
  // in the open below the valley mouth, clear of the spruce: this fight is won from the saddle
  { id: 'q_courier_raiders', enemy: 'raider', count: 4, x: -20, z: -62, radius: 10, respawn: 60, whenStep: 'mq_courier:2' },
  { id: 'q_storm_walker', enemy: 'storm_walker', count: 1, poi: 'storm_ground', radius: 6, respawn: 0, whenFlag: 'storm:summon', unlessFlag: 'storm:broken' },
  // the sixth call (order 8.7): after the Khan the Storm Walker walks again on the Table, at 20
  { id: 'hap_storm_walker', enemy: 'storm_walker_20', count: 1, poi: 'storm_ground', radius: 6, respawn: 0, whenStep: 'hap_storm_walker:0' },
  { id: 'hap_wolf_raid', enemy: 'wolf', count: 4, poi: 'corral', radius: 14, respawn: 0, whenStep: 'hap_wolf_raid:0' },
  { id: 'hap_stampede', enemy: 'raider_rider', count: 3, poi: 'herd_range', radius: 24, respawn: 0, whenStep: 'hap_stampede:0' },
  { id: 'hap_caravan', enemy: 'raider', count: 4, x: 118, z: 2, radius: 12, respawn: 0, whenStep: 'hap_caravan:0' },
  // the Procession of the Dead is shadowed, not fought (order 5.4): its column is the call's own (src/play/calls.ts)

  // ---------------------------------------------------------------- the stolen mares, chapter 7 (src/play/mares.ts)
  // wolves that trailed the drive come for the tied mares; Karabas mounted at his camp (the red camp, 180, -12):
  // a raider is a rider (brains.ts), and he is met in the saddle
  { id: 'mares_wolves', enemy: 'wolf', count: 3, x: 196, z: -6, radius: 6, respawn: 0, whenStep: 'ch7_mares:4' },
  { id: 'mares_karabas', enemy: 'raider_bek', count: 1, x: 180, z: -14, radius: 2, respawn: 0, whenStep: 'ch7_mares:5' },

  // ---------------------------------------------------------------- what was taken, chapter 13 (src/play/gold.ts)
  // the dead ride after the gold across the Field of Kings; at the barrow door they come three times, each wave once
  // the last is laid down (gold.ts sets gold:wave<n>), the first when he is on his feet at the door
  { id: 'gold_dead', enemy: 'ghost', count: 4, x: 150, z: 20, radius: 16, respawn: 0, whenStep: 'ch13_gold:2' },
  { id: 'gold_wave1', enemy: 'ghost', count: 3, poi: 'barrow_door', radius: 12, respawn: 0, whenStep: 'ch13_gold:3', whenFlag: 'gold:wave1' },
  { id: 'gold_wave2', enemy: 'wight', count: 3, poi: 'barrow_door', radius: 12, respawn: 0, whenStep: 'ch13_gold:3', whenFlag: 'gold:wave2' },
  { id: 'gold_wave3', enemy: 'ghost_lancer', count: 3, poi: 'barrow_door', radius: 12, respawn: 0, whenStep: 'ch13_gold:3', whenFlag: 'gold:wave3' },

  // ---------------------------------------------------------------- the feast, chapter 9 (src/play/feast.ts)
  // the bout: Qaisar in the ring on the Table above the high camp (feast.ts FEAST.ring), on foot; he yields, and is gone
  { id: 'feast_champion', enemy: 'champion', count: 1, x: 184, z: -193, radius: 1, respawn: 0, whenStep: 'ch9_feast:2' },
];

// The summer after the Khan (order 8.7): the barrow can be entered again, and its dead are at level 20. Each of its
// rooms' groups gives way to a twin of itself on the dead's level-20 twins (enemies.ts BARROW_DEAD) once khan:fallen
// is set; the Guardian and the Khan stay down.
const BARROW_ROOMS = ['b_ante', 'b_hall', 'b_ossuary', 'b_tolagai', 'b_chasm', 'b_zhebe'];
for (const id of BARROW_ROOMS) {
  const g = SPAWNS.find((s) => s.id === id);
  if (!g || g.unlessFlag || g.whenFlag) throw new Error(`the barrow's group ${id} is not as the summer reads it`);
  g.unlessFlag = 'khan:fallen';
  SPAWNS.push({ ...g, id: id + '_20', enemy: g.enemy + '_20', unlessFlag: undefined, whenFlag: 'khan:fallen' });
}
