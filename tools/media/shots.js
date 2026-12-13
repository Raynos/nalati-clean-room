// The still shot list for docs/media (see shoot.mjs and readme.mjs). Staged
// through adapter.js; the conventions (axes, yaws, camera holds) are written
// at its top. Captions: what is in the frame, where it is, and why.

/** staging helpers shared by shots.js and clips.js */
const MS = {
  /** body yaw facing from (x, z) toward (tx, tz) */
  ang(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); },
  /** camera yaw looking from (x, z) toward (tx, tz) */
  camYaw(x, z, tx, tz) { return Math.atan2(-(tx - x), -(tz - z)); },
  /** the rider at (x, z) looking toward (tx, tz), the game's camera behind, no enemies */
  async vista(M, A, x, z, tx, tz, o = {}) {
    A.clear();
    if (o.ride) A.ride(x, z, MS.ang(x, z, tx, tz));
    else A.place(x, z, MS.ang(x, z, tx, tz));
    M.cam({ yaw: MS.camYaw(x, z, tx, tz) + (o.turn ?? 0), pitch: o.pitch ?? -0.08, zoom: o.zoom ?? 1 });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
  /** a fixed lens from pos to at (y above the ground there unless o.abs), the rider at o.rider */
  async lens(M, A, pos, at, o = {}) {
    A.clear();
    const gr = (x, z) => A.g.world.ground(x, z);
    if (o.rider) {
      const [rx, rz, ry] = o.rider;
      if (o.ride) A.ride(rx, rz, ry ?? MS.ang(rx, rz, at[0], at[2]));
      else A.place(rx, rz, ry ?? MS.ang(rx, rz, at[0], at[2]));
    }
    const p = o.abs ? pos : [pos[0], gr(pos[0], pos[2]) + pos[1], pos[2]];
    const t = o.abs ? at : [at[0], gr(at[0], at[2]) + at[1], at[2]];
    M.cam({ pos: p, at: t, fov: o.fov });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
  /**
   * over the rider's shoulder: the rider at (x, z) facing (tx, tz), a fixed lens o.back metres behind
   * and o.up above, looking o.look metres past the rider (the rider stands in the lower third)
   */
  async over(M, A, x, z, tx, tz, o = {}) {
    A.clear();
    const gr = (px, pz) => A.g.world.ground(px, pz);
    const yaw = MS.ang(x, z, tx, tz);
    if (o.ride) A.ride(x, z, yaw); else A.place(x, z, yaw);
    const l = Math.hypot(tx - x, tz - z) || 1, dx = (tx - x) / l, dz = (tz - z) / l;
    const back = o.back ?? 6, up = o.up ?? 3, side = o.side ?? 0.8, gy = gr(x, z);
    const cx = x - dx * back - dz * side, cz = z - dz * back + dx * side;
    const cy = Math.max(gr(cx, cz) + 1.4, gy + up);
    const lk = o.look ?? 30;
    const lx = x + dx * lk, lz = z + dz * lk;
    M.cam({ pos: [cx, cy, cz], at: [lx, o.lookAbs ?? (gy + (o.lookY ?? up * 0.45)), lz], fov: o.fov });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
  /** the rider in a barrow room, looking toward (tx, tz) */
  async room(M, A, room, x, z, tx, tz, o = {}) {
    A.clear();
    A.room(room, x, z, MS.ang(x, z, tx, tz));
    M.cam({ yaw: MS.camYaw(x, z, tx, tz), pitch: o.pitch ?? -0.1, zoom: o.zoom ?? 1 });
    await M.secs(o.secs ?? 2);
    A.hideClutter();
  },
};

/** zone captions: [what, where, why] */
const ZC = {
  'the-ford': ['The rider at level 1 on the River Road, the Künes ford and its plank bridge ahead, poplars along the bank and the snow range beyond; the tracker reads "The Summer Road: Reach Aq Bulaq Camp".', 'The Ford (1.5, 226), the south road entrance; every new game starts here.', 'The road comes in from the lowlands across the river so the first view is up the valley to the peaks (ZONE-DESCRIPTION.md, Shape: four road entrances; the opening quest mq_arrival in src/game/data/quests-main.ts).'],
  'kunes-bridge': ['The rider standing in the shallows of the braided Künes under the timber bridge, bunting strung along its rail, poplars on the far bank.', 'Künes Bridge (0, 176), on the River Road between the ford and the camp; the rider stands at (-22, 168).', 'The braided river is the south edge of the steppe and the first water heard: its sound is mixed by distance to the braid (src/play/game.ts, the water loops; braidDist in src/world/layout.ts).'],
  'poplar-shallows': ['Tall poplars on a gravel island in the braided river, water running in sheets over the shingle, the rider at the edge.', 'Poplar Shallows (-150, 204), the river flats in the south-west; boars root here by day.', 'A biome of its own: river gravel, poplar and boar (spawn groups poplar_boars and poplar_kaban in src/game/data/spawns.ts).'],
  'heron-marsh': ['Reeds and cattails in still water, a heron pool below the bank, poplars and hills behind.', 'Heron Marsh (150, 208), the south-east river flats; the rider at (128, 214).', 'Herons flush from the reeds as the rider comes close (src/play/herons.ts); boars and the tusker live here by day (marsh_boars, marsh_tuskers in src/game/data/spawns.ts).'],
  'camp-from-the-road': ['Aq Bulaq from the grass south-west of it: the ribbon pole and its streamers, the cook shelter with its fire, white yurts, a quest-giver marked "!" and the snow peak behind; the rider and the golden eagle on the arm in the foreground.', 'Aq Bulaq Camp (36, 96), seen from (14, 132) off the River Road.', 'The herders\' summer camp is the hub: white felt yurts, a corral and a ribbon pole (ZONE-DESCRIPTION.md, In the zone; the camp\'s props in src/world/props.ts).'],
  'ribbon-pole': ['The ribbon pole with its fan of coloured streamers and bunting lines, camp people around it, Erbol the hunter marked with a "?" beside a yurt, the snow range behind.', 'The Ribbon Pole (34, 92), the middle of Aq Bulaq.', 'The camp\'s heart and a quest target: the side quest "Ribbons on the Wind" ends by tying found ribbons to it (sq_ribbons in src/game/data/quests-side.ts).'],
  'elders-yurt': ['Grandfather Sarybai standing outside his yurt with his name plate, a blue banner on a pole beside the door, the waterfall valley and the cliffs behind.', "The Elder's Yurt (46, 80) at the north side of Aq Bulaq.", 'The elder gives most of the main quest, so his yurt sits where the camp path and the north road meet (src/game/data/npcs.ts; quests-main.ts).'],
  'corral': ['A yurt and the timber corral with sheep and goats inside, the grassy slope above and the cliffs behind.', 'The Corral (70, 108), east end of the camp; Marat the shepherd keeps it.', 'The flock the wolves raid: the happening "Wolves at the Flock" spawns a pack here (hap_wolf_raid in src/game/data/quests-side.ts and spawns.ts).'],
  'camp-fire-dusk': ['The camp fire under its iron tripod at dusk, Saule the akyn sitting by it with her name plate, the ribbon pole and yurts behind under an orange and violet sky.', 'The Camp Fire (38, 100) in Aq Bulaq, 19:30.', 'Shadows go blue and violet at dusk, never grey (ZONE-DESCRIPTION.md, Look); the fire lights what stands round it (the fire slots in src/play/game.ts). Resting here passes the hours.'],
  'camp-at-night': ['Aq Bulaq at 22:30: lamplit yurts, the fire glowing at the foot of the ribbon pole, a dark blue sky over the cliffs.', 'Aq Bulaq Camp from the south-east, (50, 128).', 'At night the torches come on and the four nearest flames light their surroundings (src/play/game.ts, firelight); the camp plays its own score (setMusic \'camp\').'],
  'kokpar-field': ['The kokpar field: a red goal flag on a tall pole in long grass, the far goal flag and a rider at the far end, hills and spruce behind.', 'The Kokpar Field (-74, 108), west of camp; Batyr Nurlan runs it.', 'Kokpar, the mounted goat-grab game, is one of the zone\'s horse activities (ZONE-DESCRIPTION.md, In the zone; the kokpar activity in src/game/data/activities.ts, played in src/play/riding.ts).'],
  'valley-sprint-post': ['The Valley Sprint start: two posts with bunting across the trail, the race steward Zhanibek standing between them, the valley and the snow peaks beyond.', 'The Valley Sprint post (-9, 62), on the River Road north of camp.', 'The first of three horse races (race_valley in src/game/data/activities.ts); race medals win new tack (ZONE-DESCRIPTION.md, Quests).'],
  'crossroads-cairn': ['The stone cairn with prayer flags where the four roads meet, a wooden signpost on the left, spruce slopes and snow peaks to the north.', 'Crossroads Cairn (0, 0), the exact middle of the zone.', 'Every road starts here: the River Road south, the Panlong Road north, the Kings Road east and the Wolf Road west (ROADS in src/world/layout.ts; ZONE-DESCRIPTION.md, Shape).'],
  'wolf-meadows': ['The rider waist-deep in golden grass that runs to the hills.', 'Wolf Meadows (-120, 70), the wide meadow west of camp; the rider at (-96, 84).', '"Tall grass hides you from wolves" (ZONE-DESCRIPTION.md): crouched in it, wolves lose sight beyond a few metres (AiPlayer.concealed in src/game/ai/types.ts). The first main quest after arrival hunts here.'],
  'wishing-elm': ['A lone broad elm in golden grass with ribbons tied below it, the hills behind in late afternoon light.', 'The Wishing Elm (-128, 44), a landmark in Wolf Meadows.', 'A single tree on open steppe reads from far away and gives the meadow a place to ride to (POIS in src/world/layout.ts).'],
  'grey-mothers-den': ['A low rock den mouth among boulders in tall pale grass, a spruce copse on the green hill behind.', "Den of the Grey Mother (-200, 104), the far west of Wolf Meadows.", 'The wolf elite\'s lair: the Grey Mother waits here for her side quest and returns as a rare once avenged (den_mother in src/game/data/spawns.ts).'],
  'field-of-kings': ['A tall grassy burial mound crowned with standing stones, smaller stones in the grass at its foot, clouds over it.', 'The Field of Kings (150, 70), the mound plain east of the Mound Path; the rider at (118, 30).', '"Burial mounds of riders older than any song" (POIS desc in src/world/layout.ts): the kurgans are the zone\'s other set of heights, and the barrow and the final boss lie under them (ZONE-DESCRIPTION.md, Shape).'],
  'field-of-kings-dusk': ['At 19:20 under an orange sky, four stone warriors with clubs walk on the path at the mound\'s foot; the tracker reads "Balbals broken 0/5".', 'The Field of Kings, below the mound at (130, 60); the rider at (120, 44). Any evening.', '"At dusk the stone warriors wake" (ZONE-DESCRIPTION.md): the balbal groups spawn only at dusk and night (field_stones in src/game/data/spawns.ts).'],
  'circle-of-the-watchers': ['A ring of standing stones with a lintel and a fallen slab on a grassy rise, the open valley and poplars below.', 'Circle of the Watchers (190, 138), the arena east of the Golden Mound.', 'The arena of the main quest "When the Stones Wake": the Captain of the Watchers wakes here at dusk when the story calls him (ring_captain in src/game/data/spawns.ts).'],
  'barrow-door': ['A stone doorway set into a grassy mound, its slab carved with a gold sun disc, two stone bowls beside it, the snow range behind.', 'The Barrow of the Forty door (112, 64), on the small Dungeon Mound in the Field of Kings.', 'The mini dungeon sits physically inside the zone\'s cube, under the mounds (ZONE-DESCRIPTION.md, Shape; src/play/dungeon-plan.ts). The door opens only when the elder sends you with the seal.'],
  'golden-mound': ['The broad green flank of the Golden Mound rising to standing stones on its crown, a few small stones in the grass at its foot.', 'The Golden Mound (168, 88), the greatest kurgan; the rider at (122, 134) south-west of it.', '"The final boss sleeps in gold under the greatest burial mound" (ZONE-DESCRIPTION.md, Main quest): the gold chamber lies directly under its crown (src/play/dungeon-plan.ts).'],
  'crown-of-the-mound': ['Grey standing stones on the crown at 17:30, golden grass, the valley and the snow peak to the north-west.', 'Crown of the Mound (168, 88), a vista on top of the Golden Mound.', 'A vista: standing on it and pressing the prompt discovers it for XP (DISCOVER_XP in src/game/logic.ts; onVista in src/play/game.ts).'],
  'panlong-valley': ['A green valley floor between spruce slopes, the Panlong Road along its edge, the snow range filling the head of the valley.', 'Panlong Valley (-4, -100), on the Panlong Road north of the crossroads.', 'One of the four real places the zone must evoke (ZONE-DESCRIPTION.md: the Nalati Grasslands, the Sky Grasslands, Snow Lotus Valley and Panlong Valley).'],
  'coiling-dragon-climb': ['The rider on horseback on the dirt road between spruce, seen from above where the Coiling Dragon road turns; a dithered spruce in the foreground.', 'The Coiling Dragon Climb, the switchback road from (21, -140) up to the Sky Grasslands; the rider at (98, -86).', 'The hairpin road up to the sky meadow is how the rider first climbs to the herd, on foot (mq_horse in quests-main.ts; road \'sky\' in src/world/layout.ts). Weak: the near tree is dithered by the lens.'],
  'rim-of-the-sky': ['The whole lower valley from the rim: Aq Bulaq\'s white yurts on the plain, the river and its poplars, the road winding out, a spruce on the right; the rider at the bottom edge.', 'Rim of the Sky (112, -84), a vista at the top of the Coiling Dragon Climb.', 'The view the climb is for: "The whole valley below, the camp a scatter of white stones" (mq_horse, quests-main.ts).'],
  'sky-grasslands': ['The wild herd grazing on the track among bunting poles, bays, greys and duns, under a striped rock peak.', 'The Sky Grasslands (172, -150), the high meadow; the rider at (140, -118).', '"The wild herd: hundreds of horses running free" (ZONE-DESCRIPTION.md); the herd lives on the sky meadow (src/game/ai/herd.ts) and its size follows the quality tier.'],
  'horse-masters-yurt': ['A white yurt with a red door under a tall striped cliff, Kozhakhmet the horse-master in front, horses tethered to the right.', "The Horse-Master's Yurt (150, -150) on the Sky Grasslands.", 'Where the rider is sent to break a stallion and name him (mq_horse in quests-main.ts).'],
  'running-ground': ['A dozen wild horses grazing close by on the open slope, more on the hill, the cliff and spruce behind.', 'The Running Ground (186, -128), where the herd runs; the rider at (164, -108).', 'Ride into the stampede, pick one, tame it (ZONE-DESCRIPTION.md, In the zone; taming in src/play/riding.ts).'],
  'tengris-table-storm': ['Rain slanting across the plateau, the herd standing in it, a torch-lit post and the cliff behind gone grey.', "Tengri's Table (190, -184), the storm ground on the plateau; the rider at (172, -146). Staged: a storm cell forced over the table.", 'The storm on the table is where the Storm Walker is fought (mq_storm; QUEST_STORMS in src/play/skylife.ts). Storms here are placed cells with rain and lightning, not global weather.'],
  'eagle-rock': ['The whole east side from the rock at 16:00: green hills, a lone tree, the river winding through the valley; the "Look out from Eagle Rock" prompt above the rider.', 'Eagle Rock (230, -78), a vista on the east rim.', 'A vista (DISCOVER_XP in src/game/logic.ts); the prompt is the game\'s own (src/play/director.ts).'],
  'mirror-tarn': ['A small blue lake in a grassy hollow ringed by spruce, the rider on a boulder at its edge.', 'Mirror Tarn (118, -196) on the plateau; the rider at (110, -183).', 'The Sky Circuit race turns for home past the tarn through the wood south of it (TARN and the ride cut in src/world/layout.ts).'],
  'shrine-of-the-pass': ['A stone cairn shrine with prayer flags strung between posts beside the road, spruce on both sides, green slopes beyond.', 'Shrine of the Pass (6, -172), on the Panlong Road before the north pass.', 'A landmark on the way out north; wolves hunt the pass (pass_wolves in src/game/data/spawns.ts).'],
  'pass-of-winds': ['The road out north between bunting posts, a cairn beside it, the valley narrowing to the snow peak.', 'The Pass of Winds (0, -244), the north road entrance; the rider at (0, -206).', 'One of the four road entrances at the middle of each edge (ZONE-DESCRIPTION.md, Shape); past the edge a banner turns the rider back (src/play/game.ts).'],
  'snow-lotus-valley': ['A clear stream beside the Snow Lotus Trail climbing between cliffs and spruce.', 'Snow Lotus Valley (-62, -54), the trail from the Wolf Road north-west to the glacier lake.', 'One of the four real places (ZONE-DESCRIPTION.md); the courier ride runs up it to the eagle hunter (courier_lotus in src/game/data/activities.ts).'],
  'eagle-hunters-hut': ['A low stone hut with a turf roof among spruce, Old Bakyt the eagle hunter in front with a "!" over his name plate.', "The Eagle Hunter's Hut (-84, -108), up Snow Lotus Valley.", 'The berkutchi gives the eagle quest (mq_eagle in quests-main.ts); the eagle is the zone\'s third companion after the horse and the bow.'],
  'veil-of-the-snow-maiden': ['A tall waterfall pouring down a pale cliff into a stream, a boulder at its foot, spruce on the left.', 'Veil of the Snow Maiden (-138, -150); a secret, Behind the Veil, sits at (-140, -152).', 'The fall is heard before it is seen: its loop rises with distance (src/play/game.ts, waterfall). Secrets and vistas all over (ZONE-DESCRIPTION.md).'],
  'lake-of-the-sleeping-sky': ['A turquoise glacier lake below spruce slopes under a mackerel sky, the rider on its shore, the vista prompt showing.', 'Lake of the Sleeping Sky (-152, -176), a vista at the head of the Snow Lotus Trail.', 'The top of the west valley and a vista; the snow lotus for the healer\'s quest grows around it (sq_lotus; the pickups in src/play/placements.ts). Weak: in landscape and desktop the vista prompt and the bars sit over the rider.'],
  'leopard-crags': ['The crag shelf from above: a grassy slope between boulders and spruce, the eagle\'s eyrie on the rocks top left, the rider small in the middle.', 'Leopard Crags (-104, -196), above the glacier lake; the rider at (-121, -190). Staged with the leopards cleared.', 'Leopards on the crags (ZONE-DESCRIPTION.md, Enemies); the eyrie the eagle quest defends is here (mq_eagle). Weak: from this height the crags read as a slope.'],
  'ridge-of-riders-night': ['At 22:00 a pale ghost rider passes close on the right with his name plate, another rides further up the dark ridge.', 'Ridge of Riders (-150, -62), the west ridge; the rider at (-140, -50), at night.', '"At night ghost riders ride the ridges" (ZONE-DESCRIPTION.md); the host spawns only at night (ridge_host in src/game/data/spawns.ts). Weak: dark, as the night is.'],
  'kings-road-east': ['The Kings Road leaving east between two posts hung with bunting, a spruce valley ahead.', 'The Kings Road (244, 0), the east road entrance; the rider at (214, 4).', 'One of the four road entrances (ZONE-DESCRIPTION.md, Shape); raiders hold the road by day (kings_raiders, gate_shora in src/game/data/spawns.ts).'],
  'barrow-antechamber': ['Inside the barrow: brick walls with a red band, two torches, a gilded beam overhead and a flagstone floor, the rider at level 12.', 'Antechamber of the Forty (112, 46) at y -6, the first room through the barrow door.', 'Under the mounds there is no sky, torch light on every body and a low drone (src/play/game.ts, "under the mounds"); the rooms are pure data in src/play/dungeon-plan.ts.'],
  'barrow-hall-of-the-forty': ['The Hall of the Forty: red timber columns, torches, a dark doorway at the far end.', 'Hall of the Forty (133, 44) at y -7.', 'The biggest room, held by wights and wight archers (b_hall, b_hall_bows in src/game/data/spawns.ts).'],
  'barrow-chasm': ['A stone span across the dark chasm, a gilded beam ahead, walls falling away on both sides.', 'The Chasm (163, 44) at y -9; the rider on the west ledge at (151, 44).', 'The archers hold the far ledge so the span is crossed under fire (the chasm anchor in src/play/dungeon-plan.ts; b_chasm in spawns.ts).'],
  'barrow-gold-chamber': ['The Chamber of the Sleeper: two gold columns, a blazing gold sun disc on the far wall, a red and gold rug, fire bowls; the tracker reads "The Sleeper in Gold: Gold door opened".', 'Chamber of the Sleeper (168, 88) at y -10, under the crown of the Golden Mound.', 'The final boss "sleeps in gold under the greatest burial mound" (ZONE-DESCRIPTION.md, Main quest); this is where Altyn Khan wakes (b_khan in spawns.ts).'],
};

/** a fixed lens's wider fov for landscape and desktop, where 46 degrees (the wide default) cuts the rider off at the bottom */
const WIDE = { l: { fov: 60 }, d: { fov: 60 } };

/**
 * a zone still: the rider at (x, z) looking toward (tx, tz). o.lens: a fixed lens [pos, at] (y above the
 * ground), o.over: over-the-shoulder lens options, else the game's own camera held behind the rider. o.per:
 * per-view lens overrides (runner.js, M.lens), e.g. a wider fov in landscape and desktop so the rider stays in.
 * The main quest stands at "When the Stones Wake" (level 7, the horse named) unless o.quest says otherwise.
 */
const Z = (name, title, hour, x, z, tx, tz, o = {}) => ({
  id: 'zone/' + name, hour, title, weather: o.weather, natural: o.natural, lens: o.per,
  async setup(M, A) {
    if (o.quest !== null) A.progress(o.quest ?? 'mq_stones');
    if (o.storm) A.stormAt(...o.storm);
    if (o.room) await MS.room(M, A, o.room, x, z, tx, tz, o);
    else if (o.lens) await MS.lens(M, A, o.lens[0], o.lens[1], { ...o, rider: [x, z] });
    else if (o.over) await MS.over(M, A, x, z, tx, tz, o.over);
    else await MS.vista(M, A, x, z, tx, tz, o);
    if (o.after) await o.after(M, A);
  },
  what: (ZC[name] || [])[0] || '', where: (ZC[name] || [])[1] || '', why: (ZC[name] || [])[2] || '',
});

/**
 * a golden frame: a fixed lens, HUD off, in all three views. pos and at are [x, y above the ground there, z];
 * o.rider puts the rider (and o.ride his horse) at [x, z] facing o.face or the lens target. A tall phone frame
 * at the wide fov is a narrow slice, so portrait opens to o.pfov (72 degrees unless given); o.per: more per-view overrides.
 */
const GD = (name, title, hour, pos, at, o = {}) => ({
  id: 'golden/' + name, hour, title, hud: false, natural: o.natural, lens: { p: { fov: o.pfov ?? 72 }, ...o.per },
  async setup(M, A) {
    A.progress(o.quest ?? 'mq_stones');
    if (o.storm) A.stormAt(...o.storm);
    if (o.room) {
      A.clear();
      A.room(o.room, o.rider[0], o.rider[1], o.face ?? 0);
      M.cam({ pos: pos, at: at, fov: o.fov ?? 50 });
      await M.secs(o.secs ?? 2);
    } else await MS.lens(M, A, pos, at, { rider: o.rider ? [o.rider[0], o.rider[1], o.face] : [pos[0], pos[2] + 3], ride: o.ride, fov: o.fov ?? 46, secs: o.secs });
    if (o.after) await o.after(M, A);
  },
  what: (GC[name] || [])[0] || '', where: (GC[name] || [])[1] || '', why: (GC[name] || [])[2] || '',
});
const GC = {
  'valley-from-the-ford': ['The whole south of the zone from 22 m over the River Road: the braided Künes and its plank bridge, poplars, the yurts of Aq Bulaq on the right, the waterfall stream coming down from the cliffs and the snow range behind.', 'Lens at (8, +22, 250) over the south entrance, looking north; 09:00.', 'The first impression: river, camp, steppe and snow peaks in one view (ZONE-DESCRIPTION.md, Look: sky-blue haze layering the far hills, the snow range pale on the horizon).'],
  'camp-morning': ['Aq Bulaq from 30 m up at 08:30: eight white yurts round the trodden ground, the ribbon pole, the cook shelter with its red awning, the corral and its sheep, archery butts, the camp path and the stream, a lone elm on the far rise.', 'Lens at (96, +30, 136), south-east of the camp, looking at (34, 92).', 'The hub as a whole: a nomad camp of white felt yurts, a corral and a ribbon pole (ZONE-DESCRIPTION.md, In the zone).'],
  'camp-dusk-fire': ['The camp fire and its cooking tripod at 19:36, the rider and Saule beside it, the ribbon pole, two lit yurts and the bounty board under an orange and violet sky.', 'Lens at (48, +4, 112) looking at (36, 96).', 'Warm low sun, cool sky, shadows that go blue and violet, never grey (ZONE-DESCRIPTION.md, Look); firelight warms what stands round it (src/play/game.ts).'],
  'camp-night': ['The camp at 22:30 from 14 m up: lamplit doors on the yurts, the fire glowing under the ribbon pole, horses by the corral, the dark cliffs and the stream behind.', 'Lens at (70, +14, 140) looking at (34, 92).', 'Night is blue, not black: the moon and the fires carry the frame (src/world/sky.ts keys; the fire slots in src/play/game.ts).'],
  'wolf-meadows-afternoon': ['Waist-high golden grass in the foreground, green hills, a broad elm and spruce clumps beyond, the rider small in the grass between two quest flags.', 'Lens at (-80, +8, 96) looking west across Wolf Meadows; 16:00.', 'Grass in wind waving to the horizon (ZONE-DESCRIPTION.md); tall grass is a hiding place and its own colour band (src/world/grass.ts).'],
  'field-of-kings-golden-hour': ['A great kurgan crowned with standing stones at 18:36, a path at its foot with stone posts, the sky gold and violet.', 'Lens at (96, +12, 6) looking at the mounds round (168, 90).', 'The mound field at the hour the balbals wake; the light is the gouache warm-sun, cool-shadow grade (ZONE-DESCRIPTION.md, Look).'],
  'north-from-the-crossroads': ['The Panlong Road winding north from the crossroads across green meadow and a band of yellow grass, spruce on both slopes, the snow range at the head of the valley.', 'Lens at (4, +8, 24) just south of Crossroads Cairn, looking north; 10:30.', 'The zone\'s spine: the north road climbs toward the pass and the real Panlong Valley it evokes (ROADS in src/world/layout.ts; ZONE-DESCRIPTION.md).'],
  'coiling-dragon-from-above': ['The Coiling Dragon road from above: a dirt switchback through spruce on a steep green slope, the rider on horseback on the bend, the valley beyond.', 'Lens at (130, +40, -60) looking at (80, -115).', 'The climb to the sky meadow; trees between the lens and the rider dither away so the rider stays readable (the focus hole in src/gfx/materials.ts). Weak: one spruce mid-frame is half dithered.'],
  'rim-looking-down': ['From the rim at 09:30: the whole lower valley, Aq Bulaq\'s yurts beside the river, the roads, poplar lines and two spruce in the foreground.', 'Lens at (118, +6, -92) on the Rim of the Sky, looking south-west.', 'The payoff of the climb: the camp "a scatter of white stones" (mq_horse in src/game/data/quests-main.ts).'],
  'sky-meadow-herd': ['The wild herd grazing on the sky meadow, eighty or more horses in bays, blacks, duns and greys, signposts and a striped cliff behind, spruce and the snow range.', 'Lens at (150, +6, -100) looking at the Running Ground (195, -135); 15:00.', 'The wild herd: hundreds of horses running free (ZONE-DESCRIPTION.md); its size follows the quality tier (herd in src/core/engine.ts QUALITIES).'],
  'storm-over-tengris-table': ['Rain slanting hard across the plateau, the herd standing in it, signposts and a torch, the striped cliff gone grey; the rider on horseback at the bottom edge.', 'Lens at (176, +5, -150) looking at (200, -196), inside a storm cell forced over the table.', 'Storms are placed cells with rain and lightning (Weather.force in src/play/skylife.ts); Tengri\'s Table is where the Storm Walker walks. Weak: the rider is cut by the bottom edge.'],
  'snow-lotus-waterfall': ['Veil of the Snow Maiden: a white fall over a pale striped cliff into a stream, a spruce on the right and the snow line above.', 'Lens at (-118, +6, -128) looking at (-138, -152); 11:00.', 'One of the set pieces of Snow Lotus Valley (ZONE-DESCRIPTION.md: inspired by the real Snow Lotus Valley); its sound carries down the valley (src/play/game.ts).'],
  'glacier-lake': ['The turquoise glacier lake with its pale shingle shore and a wall of spruce under a mackerel sky.', 'Lens at (-150, +16, -164) looking at (-186, -198); 10:30.', 'The top of the west valley, a vista and the lotus ground (sq_lotus; POIS glacier_lake in src/world/layout.ts).'],
  'dawn-on-the-river': ['The plank bridge over the Künes at 05:48, bunting along its rail, the river grey-violet, the hills soft in dawn haze under pink cloud.', 'Lens at (-30, +6, 190) looking east along the river.', 'Dawn is its own phase with its own stinger (Sky.phase in src/world/sky.ts; the dawn cue in src/play/game.ts).'],
  'ridge-at-night': ['Three pale ghost riders on the dark slope and one close in the bottom right, the ridge black with spruce under a starry sky.', 'Lens at (-128, +6, -40) looking up the Ridge of Riders; 23:00.', 'At night ghost riders ride the ridges (ZONE-DESCRIPTION.md); their pale ghost look reads against the dark (the ghost looks in src/play/actorviews.ts).'],
  'hall-of-the-forty': ['The Hall of the Forty: red columns banded in gold, round shields on the walls, torches, a doorway at the far end, the rider in the middle of the flagstones.', 'Lens at (124, -5.2, 47) in the barrow, looking east.', 'Under the mounds: no sky, torch light on every body (src/play/game.ts); the room plan in src/play/dungeon-plan.ts.'],
  'gold-chamber': ['The Chamber of the Sleeper: two gold columns, a blazing gold sun disc, fire bowls, a red and gold rug, the rider\'s back in the foreground.', 'Lens at (168, -7.5, 76) looking north into the chamber.', 'The final boss sleeps in gold under the greatest mound (ZONE-DESCRIPTION.md, Main quest); gold here blooms (src/core/engine.ts bloom).'],
};

/** a HUD still, shot in every layout with that layout's HUD */
const HU = (name, title, setup, cap, o = {}) => ({
  id: 'hud/' + name, title, hour: o.hour ?? 10.5, keep: o.keep, titleCard: o.titleCard, weather: o.weather,
  async setup(M, A) { await setup(M, A); },
  what: cap[0], where: cap[1], why: cap[2],
});
const HS = {
  /** the HUD's usual place: Aq Bulaq seen from its south side, level 6, mid-story */
  async camp(M, A, quest = 'mq_stones') {
    A.progress(quest);
    await MS.vista(M, A, 30, 120, 36, 96, { pitch: -0.1 });
  },
  /** swing the sabre n times */
  async swing(M, A, n = 3) { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(20); } },
  /** wolves round the rider in Wolf Meadows, the rider swinging; the hero cannot die */
  async wolves(M, A, kind = 'wolf', n = 3) {
    A.progress('mq_stones');
    A.god(true);
    A.clear();
    A.place(-130, 70, -Math.PI / 2);
    const out = [];
    for (let i = 0; i < n; i++) out.push(A.spawn(kind, -135 - i * 1.2, 68 + (i - 1) * 2.5));
    M.cam({ yaw: Math.PI / 2 + 0.15, pitch: -0.32, zoom: 1.35 });
    await M.secs(1.2);
    await HS.swing(M, A, 2);
    return out;
  },
};

/**
 * a combat still. o: at [x, z] the rider's spot, foe [x, z], enemies [[kind, dx, dz], ...] relative to the foe spot,
 * hour, quest, room, weapon (an item id to equip), ranged (bow or javelins in hand), ride, act(M, A, foes),
 * cam { yaw offset, pitch, zoom, and p, l or d overrides of those for one view } or lens [pos, at] (y above the rider's feet)
 */
const CB = (name, title, o, cap) => ({
  id: 'combat/' + name, title, hour: o.hour ?? 11, weather: o.weather, shake: o.shake, keep: o.keep, natural: false,
  async setup(M, A) {
    const g = A.g;
    A.progress(o.quest ?? 'mq_stones');
    if (o.level) while (g.logic.level < o.level && g.logic.xpToNext > 0) g.logic.addXp(g.logic.xpToNext);
    for (const id of [].concat(o.weapon || [])) { g.logic.add(id); g.logic.equip(id); }
    if (o.storm) A.stormAt(...o.storm);
    A.god(true);
    A.clear();
    const [x, z] = o.at, [fx, fz] = o.foe;
    const yaw = Math.atan2(fx - x, fz - z);
    if (o.room) A.room(o.room, x, z, yaw);
    else if (o.ride) A.ride(x, z, yaw);
    else A.place(x, z, yaw);
    await M.frames(5);
    const foes = (o.enemies || []).map(([k, dx, dz]) => A.spawn(k, fx + (dx || 0), fz + (dz || 0), { room: o.room || '' }));
    if (o.lens) {
      const gy = g.player.pos.y;
      const [p0, p1] = o.lens;
      M.cam({ pos: [p0[0], gy + p0[1], p0[2]], at: [p1[0], gy + p1[1], p1[2]], fov: o.fov });
    } else {
      const c = M.lens(o.cam || {});
      M.cam({ yaw: Math.atan2(-(fx - x), -(fz - z)) + (c.yaw ?? 0.3), pitch: c.pitch ?? -0.1, zoom: c.zoom ?? 1.15 });
    }
    if (o.ranged) { await M.frames(10); await A.tap('swap', M); await M.secs(0.5); }
    await M.secs(o.wait ?? 1.2);
    A._foes = foes;
    if (o.track && foes[0]) { track(M, A, foes[0], M.lens(o.cam || {})); await M.secs(0.6); }
    if (o.act) await o.act(M, A, foes);
  },
  what: cap[0], where: cap[1], why: cap[2],
});
/** swing the camera round so the rider looks at actor a (offset yaw, pitch, zoom) */
const track = (M, A, a, c = {}) => {
  const p = A.g.player.pos;
  M.cam({ yaw: Math.atan2(-(a.x - p.x), -(a.z - p.z)) + (c.yaw ?? 0.2), pitch: c.pitch ?? 0.1, zoom: c.zoom ?? 1.3 });
};
/** the Storm Walker is a giant of rain and cloud some forty metres high: the rider rides 70 m off, the lens sits behind and looks up at him */
const walkerView = async (M, A, w) => {
  const g = A.g;
  const ux = -0.62, uz = 0.78;
  const rx = w.x + ux * 66, rz = w.z + uz * 66;
  A.ride(rx, rz, Math.atan2(w.x - rx, w.z - rz));
  await M.frames(4);
  const y = g.player.pos.y;
  M.cam({ pos: [rx + ux * 11 + uz * 2.5, y + 3.2, rz + uz * 11 - ux * 2.5], at: [w.x, y + 15, w.z], fov: innerWidth < innerHeight ? 66 : 52 });
  await M.secs(1.2);
};
const ACT = {
  swing: (n = 2) => async (M, A) => { await HS.swing(M, A, n); },
  skill: (i, pre = 0) => async (M, A) => { await HS.swing(M, A, pre); await A.tap('skill' + i, M); await M.secs(0.45); },
  draw: (secs = 0.9) => async (M, A) => { A.stick({ hold: ['fire'] }); await M.secs(secs); },
  loose: (after = 0.12) => async (M, A) => { A.stick({ hold: ['fire'] }); await M.secs(0.8); A.stick(null); await M.secs(after); },
  gallop: (secs = 1.5, then) => async (M, A, f) => { A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(secs); if (then) await then(M, A, f); },
};

/** a feature still: setup(M, A) does the work; o: hour, weather, keep */
const FT = (name, title, o, setup, cap) => ({
  id: 'features/' + name, title, hour: o.hour ?? 11, weather: o.weather, keep: o.keep, natural: o.natural,
  async setup(M, A) { A.god(true); await setup(M, A); },
  what: cap[0], where: cap[1], why: cap[2],
});
/** the four times of day from one lens over the camp */
const DAY = (name, title, hour, cap) => FT(name, title, { hour }, async (M, A) => {
  A.progress('mq_stones');
  A.place(60, 60, 0);
  await MS.lens(M, A, [96, 30, 136], [34, 2, 92], { fov: 50 });
}, cap);
/** stand by a world pickup with its side quest taken, so its prompt shows */
const PICK = (name, title, quest, x, z, lens, cap, o = {}) => FT(name, title, { keep: true, hour: o.hour }, async (M, A) => {
  A.progress('mq_stones');
  A.g.logic.accept(quest);
  A.quiet();
  A.hideClutter();
  A.place(x + 1.4, z + 1.4, Math.atan2(-1.4, -1.4));
  M.cam({ yaw: Math.atan2(1.4, 1.4) + 0.5, pitch: -0.3, zoom: 1.05 });
  await M.secs(0.8);
}, cap);

const MEDIA_SECTIONS = {
  zone: ['The zone, part by part', 'Every part of the 500 x 500 m valley, from the ford in the south to the Pass of Winds in the north, and the barrow under the burial mounds. Each shot three times, in portrait, landscape and desktop with that layout\'s HUD, by day unless the title says otherwise. Coordinates are game metres: x east, z south, y up (src/world/layout.ts).'],
  golden: ['Golden frames', 'Fixed cameras at fixed hours, HUD off, each in portrait, landscape and desktop (the portrait take opens the lens to a 72 degree field of view, so the tall frame is not a narrow slice): the frames every change to the look is measured against. Only the "now" column exists: there are no painted targets and no earlier baseline.'],
  hud: ['The HUD', 'The HUD in its contexts and every panel, in portrait, landscape and desktop (src/ui/hud.ts, src/ui/menus.ts, src/ui/front.ts).'],
  combat: ['Combat', 'Weapons, skills, the eagle, every enemy family, rares, elites and the three bosses. Staged: the rider cannot die and the camera is held.'],
  features: ['Features', 'One showcase per system: horses, races, kokpar, the eagle, weather, the day, the story, pickups and happenings.'],
  clips: ['Clips', 'Short gameplay videos, each 10 s or less, H.264 at 30 fps with no sound, frame-stepped on a fixed clock.'],
};

const MEDIA_SHOTS = [
  // ---------------------------------------------------------------- the south: the river and the road in
  Z('the-ford', 'The Ford, where the road comes in', 9.5, 1.5, 236, 0, 176, { quest: null }),
  Z('kunes-bridge', 'Künes Bridge over the braided river', 10, -22, 168, 20, 182, { pitch: -0.12 }),
  Z('poplar-shallows', 'Poplar Shallows', 11, -126, 214, -156, 200),
  Z('heron-marsh', 'Heron Marsh', 15, 128, 214, 156, 206),
  // ---------------------------------------------------------------- Aq Bulaq camp
  Z('camp-from-the-road', 'Aq Bulaq Camp from the road', 9, 14, 132, 38, 96, { over: { back: 7, up: 5, look: 22, lookY: 0.5 }, per: WIDE }),
  Z('ribbon-pole', 'The Ribbon Pole at the heart of the camp', 11, 26, 104, 34, 90, { pitch: 0.05 }),
  Z('elders-yurt', "The Elder's Yurt", 10, 52, 92, 46, 79, { over: { back: 5, up: 2.6 } }),
  Z('corral', 'The corral', 16, 56, 120, 72, 106),
  Z('camp-fire-dusk', 'The camp fire at dusk', 19.6, 46, 108, 37, 99, { pitch: -0.1 }),
  Z('camp-at-night', 'Aq Bulaq at night', 22.5, 50, 128, 36, 96, { pitch: -0.1 }),
  Z('kokpar-field', 'The Kokpar Field', 14, -48, 122, -78, 106),
  // ---------------------------------------------------------------- the middle steppe
  Z('valley-sprint-post', 'The Valley Sprint start post', 12, -10, 78, -9, 58),
  Z('crossroads-cairn', 'Crossroads Cairn, the middle of the zone', 13, 6, 24, 0, 0),
  Z('wolf-meadows', 'Wolf Meadows: grass taller than a saddle', 15, -96, 84, -140, 64),
  Z('wishing-elm', 'The Wishing Elm', 17, -110, 56, -128, 44),
  Z('grey-mothers-den', 'Den of the Grey Mother', 12, -182, 116, -200, 102),
  // ---------------------------------------------------------------- the Field of Kings
  Z('field-of-kings', 'The Field of Kings: burial mounds', 11, 118, 30, 168, 88, { pitch: -0.05 }),
  Z('field-of-kings-dusk', 'The Field of Kings at dusk, the balbals awake', 19.4, 120, 44, 132, 60, { natural: true, over: { back: 7, up: 3.5, look: 20, lookY: 1 }, secs: 3 }),
  Z('circle-of-the-watchers', 'Circle of the Watchers', 15, 170, 116, 190, 138, { over: { back: 8, up: 5, lookY: 0.5 }, per: WIDE }),
  Z('barrow-door', 'The Barrow of the Forty: the door in the mound', 14, 112, 80, 112, 62),
  Z('golden-mound', 'The Golden Mound', 16.5, 122, 134, 168, 88, { over: { back: 6, up: 3, look: 30, lookY: 5 }, per: WIDE }),
  Z('crown-of-the-mound', 'Crown of the Mound: the vista', 17.5, 166, 96, 150, 0, { over: { back: 5, up: 3, look: 60, lookY: -6 } }),
  // ---------------------------------------------------------------- the north: valleys and the sky meadow
  Z('panlong-valley', 'Panlong Valley', 10, -2, -58, -4, -110),
  Z('coiling-dragon-climb', 'The Coiling Dragon Climb', 11, 98, -86, 88, -108, { ride: true, lens: [[112, 18, -66], [80, 0, -118]], fov: 60 }),
  Z('rim-of-the-sky', 'Rim of the Sky: the whole valley below', 9.5, 112, -84, 50, 20, { over: { back: 5, up: 3, side: -1.2, look: 40, lookY: -9 }, per: WIDE }),
  Z('sky-grasslands', 'The Sky Grasslands', 13, 140, -118, 200, -170, { natural: true }),
  Z('horse-masters-yurt', "The Horse-Master's Yurt", 12, 138, -138, 150, -150),
  Z('running-ground', 'The Running Ground and the wild herd', 15, 164, -108, 190, -130, { natural: true }),
  Z('tengris-table-storm', "Tengri's Table under its storm", 14, 172, -146, 190, -184, { storm: [190, -184, 72] }),
  Z('eagle-rock', 'Eagle Rock, the east vista', 16, 228, -76, 120, -60, { over: { back: 5, up: 3, look: 60, lookY: -8 } }),
  Z('mirror-tarn', 'Mirror Tarn', 11, 110, -183, 118, -196, { over: { back: 6, up: 3.5, look: 14, lookY: 0 } }),
  Z('shrine-of-the-pass', 'Shrine of the Pass', 12, 10, -158, 6, -174, { over: { back: 5, up: 3, look: 16, lookY: 1.5 } }),
  Z('pass-of-winds', 'The Pass of Winds, the north road out', 13, 0, -206, 0, -250),
  // ---------------------------------------------------------------- the west: Snow Lotus Valley and the crags
  Z('snow-lotus-valley', 'Snow Lotus Valley', 10, -46, -36, -66, -70),
  Z('eagle-hunters-hut', "The Eagle Hunter's Hut", 12, -76, -98, -84, -110, { over: { back: 6, up: 5, look: 12, lookY: 1 }, per: WIDE }),
  Z('veil-of-the-snow-maiden', 'Veil of the Snow Maiden, the waterfall', 11, -130, -138, -138, -152, { over: { back: 6, up: 3, look: 16, lookY: 4 }, per: WIDE }),
  Z('lake-of-the-sleeping-sky', 'Lake of the Sleeping Sky', 10.5, -146, -166, -182, -194, { over: { back: 6, up: 5, look: 18, lookY: 0 }, per: WIDE }),
  Z('leopard-crags', 'Leopard Crags', 14, -121, -190, -121, -200, { lens: [[-112, 20, -168], [-121, 2, -198]], fov: 56 }),
  Z('ridge-of-riders-night', 'Ridge of Riders at night', 22, -140, -50, -152, -64, { natural: true, secs: 4 }),
  Z('kings-road-east', 'The Kings Road, the east road out', 9, 214, 4, 250, 0),
  // ---------------------------------------------------------------- under the mounds
  Z('barrow-antechamber', 'The barrow: Antechamber of the Forty', 12, 112, 51, 112, 40, { room: 'antechamber', quest: 'mq_barrow', zoom: 1.4 }),
  Z('barrow-hall-of-the-forty', 'The barrow: Hall of the Forty', 12, 126, 46, 142, 42, { room: 'hall_forty', quest: 'mq_barrow', zoom: 1.4 }),
  Z('barrow-chasm', 'The barrow: the Chasm', 12, 151, 44, 172, 44, { room: 'chasm', quest: 'mq_barrow', zoom: 1.5, pitch: -0.35 }),
  Z('barrow-gold-chamber', 'The barrow: Chamber of the Sleeper', 12, 168, 78, 168, 94, { room: 'gold_chamber', quest: 'mq_khan', zoom: 1.3 }),
  // ================================================================ golden frames
  GD('valley-from-the-ford', 'The valley from above the ford', 9, [8, 22, 250], [2, 4, 120], { rider: [1.5, 224], ride: true }),
  GD('camp-morning', 'Aq Bulaq in the morning', 8.5, [96, 30, 136], [34, 2, 92], { rider: [40, 110], ride: true }),
  GD('camp-dusk-fire', 'The camp fire at dusk', 19.6, [48, 4, 112], [36, 2, 96], { rider: [42, 104] }),
  GD('camp-night', 'Aq Bulaq at night', 22.5, [70, 14, 140], [34, 2, 92], { rider: [44, 112] }),
  GD('wolf-meadows-afternoon', 'Wolf Meadows in the afternoon', 16, [-80, 8, 96], [-150, 2, 60], { rider: [-96, 86] }),
  GD('field-of-kings-golden-hour', 'The Field of Kings at golden hour', 18.6, [96, 12, 6], [168, 12, 90], { rider: [110, 20], ride: true }),
  GD('north-from-the-crossroads', 'North from the crossroads to the snow range', 10.5, [4, 8, 24], [-4, 20, -150], { rider: [2, 10], ride: true }),
  GD('coiling-dragon-from-above', 'The Coiling Dragon road from above', 11, [130, 40, -60], [80, 0, -115], { rider: [88, -108], ride: true, fov: 52 }),
  GD('rim-looking-down', 'From the Rim of the Sky', 9.5, [118, 6, -92], [40, -20, 40], { rider: [112, -84] }),
  GD('sky-meadow-herd', 'The sky meadow and the herd', 15, [150, 6, -100], [195, 4, -135], { rider: [158, -106], natural: true, secs: 3 }),
  GD('storm-over-tengris-table', "In the storm on Tengri's Table", 15, [176, 5, -150], [200, 4, -196], { rider: [182, -158], ride: true, storm: [192, -180, 80], secs: 3 }),
  GD('snow-lotus-waterfall', 'The waterfall at the head of Snow Lotus Valley', 11, [-118, 6, -128], [-138, 10, -152], { rider: [-126, -136] }),
  GD('glacier-lake', 'Lake of the Sleeping Sky', 10.5, [-150, 16, -164], [-186, 0, -198], { rider: [-152, -172] }),
  GD('dawn-on-the-river', 'Dawn on the Künes', 5.8, [-30, 6, 190], [40, 4, 170], { rider: [-20, 184], ride: true }),
  GD('ridge-at-night', 'The Ridge of Riders at night', 23, [-128, 6, -40], [-160, 10, -72], { rider: [-134, -46], natural: true, secs: 4 }),
  GD('hall-of-the-forty', 'The Hall of the Forty', 12, [124, -5.2, 47], [142, -6, 42], { room: 'hall_forty', rider: [130, 45], face: Math.PI / 2, quest: 'mq_barrow' }),
  GD('gold-chamber', 'The Chamber of the Sleeper', 12, [168, -7.5, 76], [168, -5, 96], { room: 'gold_chamber', rider: [168, 80], face: 0, quest: 'mq_khan' }),
  // ================================================================ the HUD
  HU('explore', 'Exploring on foot', async (M, A) => { await HS.camp(M, A); },
    ['The rider on foot at Aq Bulaq: level badge, health and stamina bars top left, the main quest tracker under them, the round minimap with the clock top right and the menu column below it; NPC name plates over the camp. On a phone, the floating stick bottom left and the action pad bottom right; on a desktop, a hotbar of keys at the bottom instead.', 'Aq Bulaq, the rider at (30, 120); mid-story (level 6, "When the Stones Wake").', 'One DOM tree, three layouts chosen from the window and (pointer: coarse) (Hud.relayout in src/ui/hud.ts); landscape follows Genshin Impact, desktop the big PC MMOs (README.md, Platforms).']),
  HU('gallop', 'At a gallop', async (M, A) => {
    A.progress('mq_stones');
    A.ride(-30, -2, -Math.PI / 2);
    M.cam({ yaw: Math.PI / 2, pitch: -0.12 });
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(3);
  }, ['The rider at full gallop on the Wolf Road: the horse\'s stamina bar (blue) joins the rider\'s under the health bar, the horse\'s name beside it, a wider field of view and a radial speed blur at the edges; the pad swaps to mounted actions.', 'The Wolf Road west of the crossroads, from (-30, -2) heading west.', 'A land lived on horseback: the gallop widens the lens and streaks the edges (tpFov in src/core/camera.ts; fx.speed in src/play/game.ts); the horse bar is in src/ui/hud.ts.']),
  HU('bow-aim', 'The bow drawn, first person', async (M, A) => {
    A.progress('mq_stones');
    A.clear();
    A.place(22, 96, Math.atan2(8.8 - 22, 90.6 - 96));
    M.cam({ yaw: Math.atan2(-(8.8 - 22), -(90.6 - 96)), pitch: -0.02 });
    await M.secs(0.5);
    await A.tap('swap', M);
    await M.secs(0.6);
    A.stick({ hold: ['fire'] });
    await M.secs(0.9);
  }, ['First person with the recurve drawn at the camp\'s straw butts: the bow and the drawing hand in the foreground, the crosshair ring closing as the draw fills, the HUD stripped back to bars, minimap and the fire and aim buttons.', 'The shooting line at Aq Bulaq (22, 96), aiming at the middle butt (8.8, 90.6).', 'With a ranged weapon in hand the game goes first person, like PUBG Mobile (README.md, Camera); the switch is one eased move (CameraRig.fp in src/core/camera.ts), the view model is src/actors/viewmodel.ts.']),
  HU('combat', 'In a fight', async (M, A) => { await HS.wolves(M, A, 'wolf', 3); },
    ['Three Steppe Wolves round the rider mid-swing: red name plates with level and health over each wolf, damage numbers, the attack and skill buttons lit.', 'Wolf Meadows, the rider at (-130, 70). Staged: three level 2 wolves spawned; the rider cannot be hurt.', 'Enemy plates keep out from under the minimap and the menu column (floaters.safeTop in src/play/game.ts; src/ui/floaters.ts).']),
  HU('boss', 'A boss fight', async (M, A) => {
    A.progress('mq_storm');
    A.god(true);
    A.clear();
    A.ride(160, -150, 0);
    const w = A.spawn('storm_walker', 196, -186);
    await M.secs(2.5);
    await walkerView(M, A, w);
  }, ['The Storm Walker, a giant of rain and cloud with lightning in his veins, striding across Tengri\'s Table; the boss bar across the top with his name, title and phase pips, the rider on horseback watching from 66 m.', "Tengri's Table (196, -186), at the main quest \"Tengri's Table\". Staged: the walker spawned, the lens held behind the rider.", 'A giant walks inside some storms, fought only from the saddle (ZONE-DESCRIPTION.md, In the zone); the boss bar takes the top of the screen and plates step down under it (src/ui/hud.ts, src/play/game.ts).'], { hour: 15 }),
  HU('dialogue', 'A conversation', async (M, A) => {
    await HS.camp(M, A, 'mq_stones');
    A.place(48, 86, Math.atan2(45.26 - 48, 81.19 - 86));
    await M.secs(0.5);
    A.g.director.talkTo('elder');
    await M.secs(3);
  }, ['Talking to Grandfather Sarybai: the camera frames him over the rider\'s shoulder, his name and title and the typed line in the panel at the bottom, the rest of the HUD hidden.', "The Elder's Yurt (46, 80) in Aq Bulaq.", 'A conversation frames the speaker over the rider\'s shoulder (talkCam in src/play/game.ts); the panel is src/ui/menus.ts.'], { keep: true }),
  ...[['bag', 'The bag', 'The bag: gear slots for weapons, clothes and tack, the stacked inventory with rarity colours, and the selected item\'s card.', 'The bag button in the menu column, or I/B on a keyboard.', 'Gear, tack and consumables, sorted by kind and rarity (Logic.list in src/game/logic.ts; the panel in src/ui/menus.ts).'],
      ['quests', 'The quest log', 'The quest log: the main quest and side quests with their steps, the tracked one marked.', 'The scroll button in the menu column, or J/L on a keyboard.', 'An epic quest line in many steps plus side quests, bounties and happenings (ZONE-DESCRIPTION.md, Quests; src/game/data/quests-main.ts).'],
      ['map', 'The map', 'The zone map: the painted terrain with roads, rivers and lakes, discovered places named, the rider\'s arrow and the quest marker.', 'The map button in the menu column, or M on a keyboard.', 'The whole 500 x 500 m zone on one page (paintMap in src/ui/mappaint.ts).'],
      ['pause', 'The pause panel', 'The pause panel: volume, look sensitivity, invert, the Graphics tier and the new-game button.', 'The cog in the menu column, or Esc/P on a keyboard.', 'Settings sized for a thumb; the Graphics tier picks sharpness, shadows and glow (QUALITIES in src/core/engine.ts).']].map(([n, t, w, wh, y]) =>
    HU(n, t, async (M, A) => { await HS.camp(M, A); A.openPanel(n); await M.secs(0.8); }, [w, wh, y], { keep: true })),
  HU('shop', 'Trading with the smith', async (M, A) => {
    await HS.camp(M, A);
    A.place(29, 113, Math.atan2(26.74 - 29, 110.81 - 113));
    A.g.director.talkTo('smith');
    await M.secs(0.3);
    A.g.director.choose('vendor');
    await M.secs(1);
  }, ['Temirkhan\'s shop: Buy and Sell tabs, his stock with prices in tenge, the purse at the top.', 'Tack & Blades (26, 112) in Aq Bulaq: talk to the smith and pick Trade.', 'Tenge from fights and quests buys gear and tack (Logic.buy in src/game/logic.ts; npcs.ts vendor lists).'], { keep: true }),
  HU('bounty-board', 'The bounty board', async (M, A) => {
    await HS.camp(M, A);
    A.place(22, 92, Math.atan2(20 - 22, 90 - 92));
    A.g.director.board = true;
    await M.secs(1);
  }, ['The bounty board: three bounties posted with their targets, levels and rewards, and Accept buttons.', 'The Bounty Board (20, 90) at the west edge of Aq Bulaq.', 'A bounty board (ZONE-DESCRIPTION.md, Quests); three at a time, active ones stay (Logic.bountyBoard in src/game/logic.ts).'], { keep: true }),
  HU('title', 'The title card', async (M, A) => { await M.secs(2); },
    ['The title card: "Nalati Grasslands" over the rider and the valley in a slow drift, the line "A herder, a horse and an eagle. A king who sleeps in gold under the hill.", the Ride Out button. Weak: in landscape and desktop the camp poplars hide most of the rider.', 'The first screen of every session.', 'The card lifts and the camera settles behind the rider with no cut (Front.showTitle in src/ui/front.ts; the title camera in src/play/game.ts).'], { titleCard: true, keep: true }),
  HU('name-the-horse', 'Naming the stallion', async (M, A) => {
    A.progress('mq_horse', 3);
    await MS.vista(M, A, 146, -144, 150, -150);
    A.g.menus.askName(['Aqboz', 'Tulpar', 'Saryala'], () => {});
    await M.secs(0.8);
  }, ['The naming panel: "Name your stallion", a line about what a name means, the name field and three suggestions.', 'After breaking the stallion on the Running Ground, back at the Horse-Master\'s Yurt (the quest "A Horse Is the Wind", step 4).', 'Break a wild stallion and name him; whistle and he comes (ZONE-DESCRIPTION.md, In the zone; Menus.askName in src/ui/menus.ts).'], { keep: true }),
  HU('fallen', 'Falling in battle', async (M, A) => {
    await HS.wolves(M, A, 'wolf', 3);
    A.god(false);
    const p = A.g.player;
    A.g.combat.hitPlayer({ amount: p.hp + 10, fromX: p.pos.x - 1, fromZ: p.pos.z, knock: 1, unhorse: false, blocked: false });
    await M.secs(2.2);
  }, ['The fall: the screen drained to grey and darkened over the fallen rider, wolves standing over him, the death card.', 'Any fight lost; here Wolf Meadows.', 'Falling in battle is a breath of grey, then you wake by the camp fire (deadT in src/play/game.ts; Front.death in src/ui/front.ts).'], { keep: true }),
  HU('low-health', 'Low health', async (M, A) => {
    await HS.wolves(M, A, 'wolf_hunter', 2);
    A.god(false);
    A.g.player.hp = A.g.player.maxHp * 0.18;
    A.god(true);
    A._godFloor = 0.18;
    await M.secs(1);
  }, ['Under a fifth of health: the health bar short and pulsing red, a Grey Hunter closing on the right, and the "Discovered: Wolf Meadows" banner from riding into the meadows.', 'Wolf Meadows (-130, 70). Staged: health set to a fifth, two Grey Hunters spawned (one is hidden in the grass).', 'Low health is felt as well as read: a pulsing bar, a red edge and a heartbeat loop (hp.low in src/ui/style.ts; heartbeat_low in src/play/game.ts).'], { keep: true }),
  HU('discovered', 'A place discovered', async (M, A) => {
    A.progress('mq_stones');
    await MS.vista(M, A, -118, 52, -128, 44);
    A.g.bus.emit('discover', { poi: 'lone_tree' });
    await M.secs(0.6);
  }, ['The "Discovered" banner across the middle: "The Wishing Elm" over the tree.', 'Riding into a place not yet found; here the Wishing Elm (-128, 44). Staged: the discover event raised by script.', 'Secrets, vistas and places all over, each announced once (ZONE-DESCRIPTION.md; the discover handler in src/play/game.ts).'], { keep: true, hour: 17 }),
  HU('level-up', 'Level up', async (M, A) => {
    await HS.camp(M, A);
    A.g.logic.addXp(A.g.logic.xpToNext);
    await M.secs(0.7);
  }, ['Level 7 reached: the badge turns to 7, +2000 XP rises over the rider and lands in the feed, and the level\'s new bow skill is announced across the middle: "New skill: Eagle\'s Eye" with its one-line how-to.', 'Any time XP crosses a level; here at Aq Bulaq. Staged: XP added by script.', 'Levels 1 to 15, levelled by fighting (ZONE-DESCRIPTION.md); each new skill is told the moment it unlocks (unlockLevel in src/game/data/skills.ts).'], { keep: true }),
  HU('underground', 'In the barrow', async (M, A) => {
    A.progress('mq_barrow');
    A.god(true);
    A.clear();
    A.room('hall_forty', 126, 46, Math.PI / 2);
    A.spawn('wight', 134, 45, { room: 'hall_forty' });
    A.spawn('wight_archer', 138, 42, { room: 'hall_forty' });
    M.cam({ yaw: -Math.PI / 2, pitch: -0.12, zoom: 1.3 });
    await M.secs(2);
  }, ['In the Hall of the Forty with a Barrow Wight and a Wight Archer closing: torchlit stone, their plates, the HUD unchanged.', 'Hall of the Forty, in the barrow (133, 44). Staged: two wights spawned.', 'Under the mounds the steppe falls silent and the light is torch only (src/play/game.ts); the barrow is levels 12 to 14 (src/game/data/spawns.ts).']),
  HU('race', 'In a race', async (M, A) => {
    A.progress('mq_courier');
    A.clear();
    A.g.riding.start('race_valley');
    await M.secs(4.5);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(3);
  }, ['The Valley Sprint under way: the race timer and checkpoint count, the next ring ahead on the course, rival riders.', 'The Valley Sprint, from the post at (-9, 62).', 'Horse racing is a required feature (ZONE-DESCRIPTION.md, Features); the race HUD is in src/play/ridingviews.ts.']),
  HU('ending', 'The ending card', async (M, A) => {
    A.finishAll();
    await MS.vista(M, A, 30, 120, 36, 96);
    await M.secs(2);
  }, ['The last card after the final quest: the tale\'s end with a tally of level, tales told, places found and keepsakes.', 'After the elder\'s last words once Altyn Khan has fallen.', 'Done when you can play from level 1 to beating the final boss (README.md); Front.showEnd in src/ui/front.ts.'], { keep: true }),
  // ================================================================ combat
  // ---- weapons and skills
  CB('sabre-string', 'The sabre: a three-cut string', { at: [-130, 70], foe: [-136, 70], enemies: [['wolf', 0, -1.5], ['wolf', 0, 1.5]], act: ACT.swing(3) },
    ['The rider mid-string with the iron kylysh among two Steppe Wolves, a white slash arc, hit sparks and damage numbers.', 'Wolf Meadows (-130, 70). Staged: wolves spawned, the rider cannot be hurt, the camera held.', 'Every swing has weight: a three-step string with hit-stop on contact (SWINGS in src/actors/player.ts; hitStop in src/play/game.ts).']),
  CB('steppe-whirlwind', 'Skill: Steppe Whirlwind', { at: [-130, 70], foe: [-134, 70], enemies: [['wolf', 0, -2], ['wolf', 1, 2], ['wolf_yearling', -2, 0]], act: ACT.skill(1) },
    ['Steppe Whirlwind: the rider spinning with the sabre out, a ring of cuts round him, three wolves thrown back.', 'Wolf Meadows. Skill slot 1 with a sabre, from level 2.', 'Two skills per weapon class beside the attack button (src/game/data/skills.ts; the moves in src/play/skills.ts).']),
  CB('lance-at-the-gallop', 'The spear becomes a lance at the gallop', { at: [-26, -38], foe: [-20, -62], ride: true, weapon: 'spear_courier', enemies: [['raider', 0, 0], ['raider', 3, 2]], wait: 0.4, act: ACT.gallop(1.3, ACT.swing(1)), cam: { yaw: 0.35, pitch: -0.08, zoom: 1.2 } },
    ["The Courier's Naiza levelled from the saddle at full gallop into raiders at the mouth of Snow Lotus Valley.", 'Below Snow Lotus Valley (-20, -62), where the courier ride\'s raiders wait. Staged: raiders spawned.', 'A spear that becomes a lance at the gallop (ZONE-DESCRIPTION.md, Weapons): mounted hits scale with speed (HitInfo.gallop in src/play/encounter-types.ts). Weak: the horse has not reached the gallop or the thieves yet.']),
  CB('impale', 'Skill: Impale', { at: [128, 214], foe: [132, 212], weapon: 'spear_courier', level: 6, enemies: [['boar', 0, 0]], act: ACT.skill(1) },
    ['Impale: the spear driven through a charging Reed Boar in Heron Marsh.', 'Heron Marsh (128, 214). Skill slot 1 with a spear, from level 5.', 'The spear\'s first skill (sk_impale in src/game/data/skills.ts).']),
  CB('mound-breaker', 'Skill: Mound-Breaker with the axe', { hour: 19.6, at: [126, 50], foe: [130, 54], weapon: 'axe_bronze', enemies: [['stone', 0, 0], ['stone', 2, 2]], act: ACT.skill(1) },
    ['Mound-Breaker: an overhead axe blow splitting stone off a Balbal Warrior at dusk, chips flying.', 'The Field of Kings (126, 50) at dusk. Bronze Aybalta equipped; skill slot 1 with an axe.', 'Axes break stone (sk_cleave); the balbals wake at dusk (field_stones in src/game/data/spawns.ts).']),
  CB('bow-shot', 'The bow: a shot in first person', { at: [142, 14], foe: [142, -6], ranged: true, enemies: [['raider', 0, 0]], track: true, act: ACT.loose(0.1), cam: { yaw: 0, pitch: 0.02, zoom: 1, p: { yaw: 0.4 } } },
    ['First person a heartbeat after the loose: the arrow in flight toward a Horse Thief on the Kings Road, the bow arm out, the crosshair on him.', 'The Kings Road (142, 4).', 'With a ranged weapon in hand the game goes first person (README.md, Camera); arrows are real projectiles (Encounters.fire in src/play/encounters.ts). Weak: the thief is at the left edge, not under the crosshair.']),
  CB('horse-archer', 'Horse archery at the gallop', { at: [-40, -2], foe: [-100, -6], ride: true, ranged: true, enemies: [['raider_rider', 0, 0]], wait: 0.3, act: ACT.gallop(1.4, ACT.draw(0.8)), cam: { yaw: 0, pitch: 0, zoom: 1 } },
    ['First person from the saddle at a gallop, the bow at full draw on a mounted raider ahead, the horse\'s ears and mane below and the speed blur at the edges.', 'The Wolf Road (-40, -2), riding west.', 'Every weapon works from the saddle: turn and shoot like the old horse archers (ZONE-DESCRIPTION.md, Weapons). Weak: the raider ahead is small and far.']),
  CB('parthian-fan', 'Skill: Parthian Fan', { at: [142, 14], foe: [142, 0], ranged: true, enemies: [['raider', -3, 0], ['raider', 0, -2], ['raider', 3, 0]], act: ACT.skill(1), cam: { yaw: 0, pitch: 0.02, zoom: 1, p: { yaw: -0.45 } } },
    ['Parthian Fan: a fan of arrows loosed at once at three Horse Thieves.', 'The Kings Road (142, 4). Skill slot 1 with the bow, from level 3.', 'The bow\'s first skill (sk_volley in src/game/data/skills.ts). Weak: only one or two of the three thieves are in frame, and the arrows are hard to see against the grass.']),
  CB('javelin-throw', 'Javelins', { at: [-150, 210], foe: [-150, 196], weapon: 'jav_iron', ranged: true, enemies: [['boar', 0, 0]], act: async (M, A) => { await A.tap('fire', M); await M.secs(0.42); }, cam: { yaw: 0, pitch: 0.02, zoom: 1 } },
    ['First person mid-throw with Iron-Tipped Javelins: the arm forward, the javelin leaving the hand toward a Reed Boar in the shallows.', 'Poplar Shallows (-150, 210). Iron-Tipped Javelins equipped.', 'Throwing javelins, a committed overhand throw (the javelin branch of Player.ranged in src/actors/player.ts).']),
  // ---- the enemy families
  CB('wolf-pack', 'Wolves', { at: [-140, 96], foe: [-150, 100], enemies: [['wolf_hunter', 0, 0], ['wolf', 2, 3], ['wolf_yearling', -2, -2]], wait: 1.8, cam: { yaw: 0.6, pitch: -0.05, zoom: 1.3 } },
    ['A Grey Hunter, a Steppe Wolf and a Yearling Wolf circling the rider in the tall grass, plates up.', 'Wolf Meadows (-140, 96), levels 1 to 4.', 'Wolf packs (ZONE-DESCRIPTION.md, Enemies); they circle and dart in rather than queue (the wolf brain in src/game/ai/beasts.ts).']),
  CB('reed-boar', 'Boars', { at: [-140, 196], foe: [-150, 200], enemies: [['boar', 0, 0], ['boar_tusker', 3, 2]], wait: 1.5 },
    ['A Reed Boar and an Old Tusker charging across the gravel of Poplar Shallows.', 'Poplar Shallows (-140, 196), levels 3 to 5, by day.', 'The river flats\' danger: boars charge in a line (the boar brain in src/game/ai/beasts.ts).']),
  CB('mounted-raiders', 'Raiders on horseback', { at: [-150, 10], foe: [-160, 0], ride: true, enemies: [['raider_rider', 0, 0], ['raider_rider', 4, -3]], wait: 2, cam: { yaw: 0.5, pitch: -0.08, zoom: 1.3 } },
    ['Two Barymta Raiders on horseback wheeling round the mounted rider on the Wolf Road.', 'The Wolf Road (-150, 4), levels 4 to 7, by day.', 'Enemies worthy of mounted combat (ZONE-DESCRIPTION.md, Features); raider riders are drawn on horses (Actor.mounted in src/game/ai/types.ts; src/game/ai/riders.ts).']),
  CB('crag-leopards', 'Leopards on the crags', { at: [-114, -186], foe: [-121, -191], enemies: [['leopard', 0, 0], ['leopard_snow', 3, -2]], wait: 1.5, track: true, cam: { yaw: 0.3, pitch: -0.12, zoom: 1.3 } },
    ['A Crag Leopard and a Snow Leopard stalking low across the crag shelf toward the rider.', 'Leopard Crags (-121, -191), levels 6 to 8.', 'Leopards on the crags (ZONE-DESCRIPTION.md, Enemies; src/game/ai/beasts.ts). Weak: only the Crag Leopard is in frame.']),
  CB('stone-warriors', 'Stone warriors at dusk', { hour: 19.6, at: [124, 48], foe: [132, 58], enemies: [['stone', 0, 0], ['stone_spear', 2, 2], ['stone', -2, 3]], wait: 2, track: true, cam: { yaw: 0.3, pitch: -0.08, zoom: 1.3 } },
    ['Balbal Warriors and a Balbal Spearman, carved stone men with clubs and a spear, advancing at dusk under a violet sky.', 'The Field of Kings (132, 58), levels 7 to 9, dusk and night only.', 'At dusk the stone warriors wake (ZONE-DESCRIPTION.md); by day they stand as balbals (src/game/data/spawns.ts phases). Weak: only one warrior is clear in the dusk.']),
  CB('ghost-riders', 'Ghost riders at night', { hour: 22.5, at: [-140, -52], foe: [-150, -64], ride: true, enemies: [['ghost', 0, 0], ['ghost_lancer', 4, -2]], wait: 2, cam: { yaw: 0.4, pitch: -0.06, zoom: 1.3 } },
    ['A Rider of the Host and a Lancer of the Host, pale ghosts on pale horses, riding at the rider on the dark ridge.', 'Ridge of Riders (-150, -62), levels 9 to 11, night only.', 'At night ghost riders ride the ridges (ZONE-DESCRIPTION.md); they fight mounted, lancers with a couched spear (src/game/ai/riders.ts).']),
  CB('barrow-wights', 'Wights in the barrow', { quest: 'mq_barrow', room: 'hall_forty', at: [126, 46], foe: [134, 44], enemies: [['wight', 0, 0], ['wight_gilded', 2, 2], ['wight_archer', 6, -3]], wait: 1.6, cam: { yaw: 0.3, pitch: -0.1, zoom: 1.3 } },
    ['A Barrow Wight and a Gilded Wight closing in the Hall of the Forty, a Wight Archer drawing behind them.', 'Hall of the Forty, in the barrow, levels 12 to 14.', 'The restless dead (ZONE-DESCRIPTION.md, Enemies); the gilded ones are the deeper rooms\' guard (src/game/data/spawns.ts). Weak: the archer is out of frame.']),
  // ---- rares
  CB('rare-kaban-ata', 'Rare: Kaban-Ata, Father of the Marsh', { at: [-120, 186], foe: [-128, 182], enemies: [['boar_rare', 0, 0]], wait: 1.4, track: true, cam: { yaw: 0.3, pitch: -0.25, zoom: 1.4 } },
    ['Kaban-Ata, a huge moss-backed boar, lowering his tusks at the rider in Poplar Shallows.', 'Poplar Shallows (-128, 182).', 'The boar family\'s rare (poplar_kaban in src/game/data/spawns.ts). Weak: the boar is half hidden in the grass.']),
  CB('rare-faceless', 'Rare: The Rider Without a Face', { hour: 22.5, at: [-204, -80], foe: [-214, -86], ride: true, enemies: [['ghost_rare', 0, 0]], wait: 1.8, track: true, cam: { yaw: 0.3, pitch: -0.06, zoom: 1.3, p: { yaw: -0.2 }, l: { yaw: 0.15 }, d: { yaw: 0.05 } } },
    ['The Rider Without a Face, a void-dark ghost on a pale horse, charging on the ridge at night.', 'Ridge of Riders (-214, -86), at night, after the Host\'s quest.', 'The ghost riders\' rare (ridge_faceless in src/game/data/spawns.ts).']),
  // ---- elites
  // order 6.5: he lives, and his camp at the Wolf Road gate is retired; he is shot at the red camp, on foot by his tent
  CB('elite-karabas', 'Elite: Karabas, Bek of the Stolen Herds', { hour: 22, at: [170, -6], foe: [180, -14], enemies: [['raider_bek', 0, 0]], wait: 1.6, cam: { yaw: 0.4, pitch: -0.06, zoom: 1.3 } },
    ['Karabas in his wolfskin, the raiders\' bek, on foot at the red camp by night.', 'The red camp (180, -12), chapter 7 "Riders in Red".', 'The raiders\' elite, met in chapter 7 (mares_karabas in src/game/data/spawns.ts).']),
  CB('elite-ak-bars', 'Elite: Ak Bars, the White Leopard', { at: [-204, -144], foe: [-212, -150], enemies: [['ak_bars', 0, 0]], wait: 1.4, cam: { yaw: 0.4, pitch: -0.08, zoom: 1.2 } },
    ['Ak Bars, the white snow leopard, crouched to spring on Lotus Ledge.', 'Lotus Ledge (-212, -150), high in the west crags; the side quest "The White Leopard".', 'The leopards\' elite (ledge_ak_bars in src/game/data/spawns.ts; sq_ak_bars).']),
  CB('elite-captain', 'Elite: the Captain of the Watchers', { hour: 19.8, at: [182, 128], foe: [190, 138], enemies: [['stone_captain', 0, 0]], wait: 1.8, cam: { yaw: 0.4, pitch: -0.04, zoom: 1.3 } },
    ['The Captain of the Watchers, an ember-veined stone giant of a man, striding out of the Circle at dusk.', 'Circle of the Watchers (190, 138), at the main quest "When the Stones Wake".', 'The stone warriors\' elite, woken by the story (ring_captain in src/game/data/spawns.ts).']),
  CB('elite-kara-bek', 'Elite: Kara Bek, Standard-Bearer of the Host', { hour: 22.5, at: [-140, -52], foe: [-150, -62], ride: true, enemies: [['ghost_bek', 0, 0]], wait: 1.8, cam: { yaw: 0.4, pitch: -0.06, zoom: 1.3, p: { yaw: 0.15 } } },
    ['Kara Bek, a black-armoured ghost with the Host\'s standard, riding down on the rider at night.', 'Ridge of Riders (-150, -62), at the main quest "The Host on the Ridge".', 'The ghost riders\' elite (ridge_bek in src/game/data/spawns.ts).']),
  // ---- bosses
  CB('boss-storm-walker', 'Boss: the Storm Walker', { hour: 15, quest: 'mq_storm', at: [160, -150], foe: [196, -186], ride: true, enemies: [['storm_walker', 0, 0]], wait: 2.5, act: async (M, A, f) => walkerView(M, A, f[0]) },
    ['The Storm Walker, a giant of rain and cloud some forty metres high with lightning in his veins, striding across Tengri\'s Table past the herd; the rider on horseback small below; the boss bar with his title "Who Walks Inside the Weather".', "Tengri's Table (190, -184), the main quest \"Tengri's Table\", level 12.", 'A giant walks inside some storms, fought only from the saddle (ZONE-DESCRIPTION.md; the giant brain in src/game/ai/bosses.ts).']),
  CB('boss-guardian', 'Boss: the Guardian of the Vault', { quest: 'mq_barrow', room: 'guardian_vault', at: [168, 58], foe: [168, 66], enemies: [['tomb_guardian', 0, 0]], wait: 2.2, cam: { yaw: 0.3, pitch: 0.05, zoom: 1.4 } },
    ['The Guardian of the Vault, a gilded armoured giant, before the gold door; the boss bar reads "Keeper of the Golden Key".', 'Vault of the Guardian (168, 64), the barrow\'s last room before the gold door, level 13.', 'The mini dungeon\'s boss (b_guardian in src/game/data/spawns.ts; the guardian brain in src/game/ai/bosses.ts).']),
  CB('boss-altyn-khan', 'Final boss: Altyn Khan in his chamber', { quest: 'mq_khan', level: 15, room: 'gold_chamber', at: [168, 82], foe: [168, 90], enemies: [['altyn_khan', 0, 0]], wait: 5, track: true, cam: { yaw: 0.3, pitch: 0.06, zoom: 1.4 } },
    ['Altyn Khan, the Sleeper in Gold, risen in the Chamber of the Sleeper under the gold disc; the boss bar with three phase pips.', 'Chamber of the Sleeper (168, 88), the main quest "The Sleeper in Gold", level 15.', 'The final boss sleeps in gold under the greatest burial mound; the fight bursts out of the tomb onto the steppe and ends at a gallop (ZONE-DESCRIPTION.md, Main quest; the khan brain in src/game/ai/bosses.ts).']),
  // ================================================================ features
  FT('gallop-with-the-herd', 'Galloping with the wild herd', { hour: 16 }, async (M, A) => {
    A.progress('mq_stones');
    A.ride(176, -112, Math.PI * 0.85);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(3);
    const p = A.g.player.pos;
    M.cam({ yaw: A.g.player.yaw + Math.PI + 0.9, pitch: -0.08, zoom: 1.5 });
    await M.secs(1);
  }, ['The rider at full gallop on the sky meadow among the wild herd, dozens of horses running the same way, the snow range behind.', 'The Running Ground on the Sky Grasslands, from (176, -112) south-west.', 'Hundreds of horses running free (ZONE-DESCRIPTION.md); the herd flees, flocks and runs with a rider (Herd in src/play/riding.ts; herd size per quality tier).']),
  FT('breaking-the-stallion', 'Breaking the stallion', { hour: 15, keep: true }, async (M, A) => {
    A.progress('mq_horse', 2);
    await M.secs(0.5);
    const t = A.g.riding.taming;
    A.place(t.x + 2, t.z + 2, Math.atan2(-2, -2));
    await M.frames(3);
    t.canLeap = true;
    A.g.riding.leap();
    await M.secs(1.6);
    M.cam({ yaw: t.yaw + Math.PI + 0.6, pitch: -0.1, zoom: 1.3 });
    await M.secs(0.6);
  }, ['On the back of the wild stallion as he bucks: no saddle, the rider leaning to hold on, the balance bar and grip meter on the HUD.', 'The Running Ground (195, -135), the main quest "A Horse Is the Wind", step 3.', 'Break a wild stallion (ZONE-DESCRIPTION.md): lean against each buck until he calms (Taming in src/play/riding.ts).']),
  FT('whistle', 'Whistling for the horse', { hour: 9.5 }, async (M, A) => {
    A.progress('mq_stones');
    A.place(-10, 40, Math.PI);
    const st = A.g.steed;
    st.x = 10; st.z = 72;
    await M.frames(3);
    await MS.lens(M, A, [-26, 2.6, 30], [0, 1, 58], { fov: 52 });
    await A.tap('whistle', M);
    await M.secs(2.4);
  }, ['The rider with fingers to mouth, Aqboz cantering in across the meadow toward the whistle.', 'The valley floor north of the camp, (-10, 40).', 'Whistle and he comes (ZONE-DESCRIPTION.md, In the zone; the whistle in src/play/game.ts). Weak: rider and horse are both small and far apart.']),
  FT('race-coiling-dragon', 'Race: the Coiling Dragon Run', { hour: 10 }, async (M, A) => {
    A.progress('mq_storm');
    A.clear();
    A.g.riding.start('race_dragon');
    await M.secs(4.5);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(3.5);
  }, ['The Coiling Dragon Run under way: the timer, gate count and medal times at the top, the next gate ring ahead on the switchback.', 'The Coiling Dragon road, from its post at the foot of the climb.', 'Three horse races, each with bronze, silver and gold (src/game/data/activities.ts; the race in src/play/riding.ts).']),
  FT('race-sky-circuit', 'Race: the Sky Circuit', { hour: 14 }, async (M, A) => {
    A.progress('mq_storm');
    A.clear();
    A.g.riding.start('race_sky');
    await M.secs(4.5);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(3.5);
  }, ['The Sky Circuit: rival riders alongside on the high meadow, the gate ring ahead, the race HUD at the top.', 'The Sky Grasslands circuit, from its post on the meadow.', 'The hardest of the three races, on the plateau (race_sky in src/game/data/activities.ts).']),
  FT('kokpar', 'Kokpar', { hour: 12, keep: true }, async (M, A) => {
    A.progress('mq_storm');
    A.clear();
    A.g.riding.start('kokpar');
    await M.secs(6);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(2.5);
  }, ['A kokpar match: riders crowding the goat carcass on the field, the score and clock at the top, the goal marker.', 'Kokpar Field (-74, 108), west of the camp.', 'Kokpar, the steppe game of the goat, is a required feature (ZONE-DESCRIPTION.md, Features; KokparMatch in src/play/riding.ts).']),
  FT('courier', 'The courier ride', { hour: 9 }, async (M, A) => {
    A.progress('mq_courier', 1);
    A.clear();
    A.g.riding.start('courier_lotus');
    await M.secs(4.5);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(4);
  }, ['The Lotus Ride: the courier timer at the top, the rider galloping the road west with the message.', 'From Aq Bulaq toward Snow Lotus Valley, the main quest "The Courier\'s Road".', 'A timed ride that carries the story (courier_lotus in src/game/data/activities.ts; mq_courier).']),
  FT('rain-on-the-camp', 'Rain on the camp', { hour: 13, weather: 'rain' }, async (M, A) => {
    A.progress('mq_stones');
    await MS.lens(M, A, [52, 6, 120], [34, 1, 94], { rider: [44, 110, Math.atan2(-10, -16)] });
    await M.secs(1);
  }, ['Rain over Aq Bulaq: the yurts dark with wet, puddled ground round the fire, the rider in the rain.', 'Aq Bulaq, (44, 110).', 'Weather is placed cells of rain and storm drifting over the zone (Weather in src/play/skylife.ts).']),
  DAY('dawn', 'Dawn', 5.9, ['Aq Bulaq at dawn from above: pink and violet sky, the yurts pale, the corral and the fire ring still dark.', 'A lens 30 m up at (96, 136), south-east of the camp; 05:54.', 'The day turns in four phases, each with its own light and stinger (Sky.phase in src/world/sky.ts).']),
  DAY('midday', 'Midday', 12.5, ['The same view at noon: clear light, short shadows, the snow range sharp.', 'A lens 30 m up at (96, 136), south-east of the camp; 12:30.', 'Day is the long phase, 07:00 to 19:00 (src/world/sky.ts).']),
  DAY('dusk', 'Dusk', 19.7, ['The same view at dusk: an orange sky, lamps coming on at the yurt doors, long violet shadows.', 'A lens 30 m up at (96, 136), south-east of the camp; 19:42.', 'Dusk is when the stone warriors wake and the music turns (ZONE-DESCRIPTION.md; src/play/game.ts).']),
  DAY('night', 'Night', 23, ['The same view at night: a blue moonlit valley, the fire and lamps warm at the camp.', 'A lens 30 m up at (96, 136), south-east of the camp; 23:00.', 'Night is blue, not black, and brings the ghost riders out on the ridges (src/world/sky.ts; ZONE-DESCRIPTION.md).']),
  FT('hiding-in-the-grass', 'Hiding in the tall grass', { hour: 16 }, async (M, A) => {
    A.progress('mq_stones');
    A.clear();
    A.place(-130, 70, -Math.PI / 2);
    A.stick({ hold: ['crouch'] });
    await M.secs(0.6);
    const w = A.spawn('wolf', -140, 64);
    A.spawn('wolf', -142, 67);
    await M.secs(1.4);
    track(M, A, w, { yaw: 0.5, pitch: -0.32, zoom: 1.3 });
    await M.secs(0.4);
  }, ['The rider crouched low in the waist-high grass of Wolf Meadows, two wolves spawned a few metres off.', 'Wolf Meadows (-130, 70).', 'Crouch in tall grass and you are hidden (the pause panel\'s controls; concealed in src/play/riding.ts and the beast brains). Weak: the wolves are lost in the grass, which is the point, but the frame does not show them.']),
  PICK('lost-lamb', 'A lost lamb', 'sq_lambs', -22, 122, [[-15, 2.6, 128], [-22, 0.3, 122]],
    ['A lost lamb lying in the grass under a soft glow, the rider beside it.', 'The valley floor (-22, 122), one of six lambs; the side quest "Lambs Scattered".', 'World pickups that quests count (PICKUPS in src/play/placements.ts).']),
  PICK('petroglyph', 'A petroglyph stone', 'sq_petroglyphs', 18, -12, [[25, 2.4, -5], [18, 0.6, -12]],
    ['A petroglyph stone, ibex and riders pecked into dark rock, glowing in the grass by the road.', 'Beside the Panlong Road (18, -12), one of eight.', 'The Saka-era rock art of the region, collected for a side quest (sq_petroglyphs; PICKUPS in src/play/placements.ts).']),
  PICK('snow-lotus', 'Gathering snow lotus', 'sq_lotus', -133, -165, [[-126, 2.4, -158], [-133, 0.4, -165]],
    ['A snow lotus glowing white among the spruce above the glacier lake, the rider on the path below.', 'The cirque of the Lake of the Sleeping Sky (-133, -165).', 'The flower the valley is named for (sq_lotus; PICKUPS in src/play/placements.ts).']),
  PICK('raider-hoard', 'A raider hoard', 'sq_vistas', 140, 40, [[147, 2.4, 47], [140, 0.5, 40]],
    ['A raider hoard, a chest glowing among the stones, and the "Discovered: Field of Kings" banner from walking in.', 'The Field of Kings (140, 40), one of fifteen hoards across the zone.', 'Hoards hide tenge and gear all over the map (cache in PICKUPS, src/play/placements.ts).']),
  FT('camp-life', 'Morning in the camp', { hour: 8.5 }, async (M, A) => {
    A.progress('mq_stones');
    await MS.lens(M, A, [48, 2.4, 110], [34, 1.4, 93], { rider: [42, 104, Math.atan2(-8, -11)], fov: 52 });
    await M.secs(0.5);
  }, ['Aq Bulaq at 08:30 from among the yurts: the camp people at their places, the ribbon pole and its streamers, smoke from the cook fire, the rider walking in.', 'The middle of Aq Bulaq, (48, 110) looking north-west to the ribbon pole.', 'The hub: a nomad camp with its people, each at a fixed place with a job (NPC_SPOTS in src/play/placements.ts; npcs in src/game/data/npcs.ts).']),
  FT('vista-rim-of-the-sky', 'A vista found: the Rim of the Sky', { hour: 9.5, keep: true }, async (M, A) => {
    A.progress('mq_stones');
    A.place(109, -81, Math.atan2(-60, 120));
    await MS.lens(M, A, [118, 6, -92], [70, -14, -40], { fov: 55 });
    await M.secs(0.3);
    A.g.bus.emit('discover', { poi: 'sky_rim' });
    await M.secs(0.6);
  }, ['The "Discovered" banner for the Rim of the Sky and the "Look out" prompt, the lens looking down past two spruce to the roads and the camp far below.', 'The Rim of the Sky (109, -81), one of five vistas. Staged: the discover event raised by script.', 'Vistas all over (ZONE-DESCRIPTION.md); finding them is the side quest sq_vistas (VISTAS in src/play/placements.ts). Weak: the prompt covers the rider and the spruce block the view.']),
  FT('vista-eagle-rock', 'A vista found: Eagle Rock', { hour: 17.5, keep: true }, async (M, A) => {
    A.progress('mq_stones');
    A.place(230, -78, Math.atan2(-100, 80));
    M.cam({ yaw: Math.atan2(100, -80) + 0.25, pitch: -0.15, zoom: 1.3 });
    await M.secs(0.3);
    A.g.bus.emit('discover', { poi: 'eagle_rock' });
    await M.secs(0.6);
  }, ['The "Discovered" banner for Eagle Rock in late light, the rider on the rock and the zone falling away below.', 'Eagle Rock (230, -78), the zone\'s east edge. Staged: the discover event raised by script.', 'One of the five vistas (VISTAS in src/play/placements.ts).']),
  FT('the-barrow-door', 'The door into the barrow', { hour: 16.5 }, async (M, A) => {
    A.progress('mq_barrow');
    A.g.world.props.setBarrowOpen(true, true);
    // a tall frame turns a little toward the rider and opens up, or he falls off its right edge
    const k = M.lens({ at: [112, 1.5, 66], fov: 52, p: { at: [111, 1.5, 69], fov: 64 } });
    await MS.lens(M, A, [104, 3, 80], k.at, { rider: [111, 72, Math.PI], fov: k.fov });
    await M.secs(0.5);
  }, ['The way into the Golden Mound, the rider before it.', 'The barrow door at the foot of the greatest mound, (112, 68).', 'A mini dungeon under the mounds (ZONE-DESCRIPTION.md); the way in opens with the main quest "The Barrow of the Forty" (setBarrowOpen in src/world/props.ts).']),
];
