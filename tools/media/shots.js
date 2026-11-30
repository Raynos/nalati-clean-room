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
  'lake-of-the-sleeping-sky': ['A turquoise glacier lake below spruce slopes under a mackerel sky, the rider on its shore, the vista prompt showing.', 'Lake of the Sleeping Sky (-152, -176), a vista at the head of the Snow Lotus Trail.', 'The top of the west valley and a vista; the snow lotus for the healer\'s quest grows around it (sq_lotus; the pickups in src/play/placements.ts).'],
  'leopard-crags': ['The crag shelf from above: a grassy slope between boulders and spruce, the eagle\'s eyrie on the rocks top left, the rider small in the middle.', 'Leopard Crags (-104, -196), above the glacier lake; the rider at (-121, -190). Staged with the leopards cleared.', 'Leopards on the crags (ZONE-DESCRIPTION.md, Enemies); the eyrie the eagle quest defends is here (mq_eagle). Weak: from this height the crags read as a slope.'],
  'ridge-of-riders-night': ['At 22:00 a pale ghost rider passes close on the right with his name plate, another rides further up the dark ridge.', 'Ridge of Riders (-150, -62), the west ridge; the rider at (-140, -50), at night.', '"At night ghost riders ride the ridges" (ZONE-DESCRIPTION.md); the host spawns only at night (ridge_host in src/game/data/spawns.ts). Weak: dark, as the night is.'],
  'kings-road-east': ['The Kings Road leaving east between two posts hung with bunting, a spruce valley ahead.', 'The Kings Road (244, 0), the east road entrance; the rider at (214, 4).', 'One of the four road entrances (ZONE-DESCRIPTION.md, Shape); raiders hold the road by day (kings_raiders, gate_shora in src/game/data/spawns.ts).'],
  'barrow-antechamber': ['Inside the barrow: brick walls with a red band, two torches, a gilded beam overhead and a flagstone floor, the rider at level 12.', 'Antechamber of the Forty (112, 46) at y -6, the first room through the barrow door.', 'Under the mounds there is no sky, torch light on every body and a low drone (src/play/game.ts, "under the mounds"); the rooms are pure data in src/play/dungeon-plan.ts.'],
  'barrow-hall-of-the-forty': ['The Hall of the Forty: red timber columns, torches, a dark doorway at the far end.', 'Hall of the Forty (133, 44) at y -7.', 'The biggest room, held by wights and wight archers (b_hall, b_hall_bows in src/game/data/spawns.ts).'],
  'barrow-chasm': ['A stone span across the dark chasm, a gilded beam ahead, walls falling away on both sides.', 'The Chasm (163, 44) at y -9; the rider on the west ledge at (151, 44).', 'The archers hold the far ledge so the span is crossed under fire (the chasm anchor in src/play/dungeon-plan.ts; b_chasm in spawns.ts).'],
  'barrow-gold-chamber': ['The Chamber of the Sleeper: two gold columns, a blazing gold sun disc on the far wall, a red and gold rug, fire bowls; the tracker reads "The Sleeper in Gold: Gold door opened".', 'Chamber of the Sleeper (168, 88) at y -10, under the crown of the Golden Mound.', 'The final boss "sleeps in gold under the greatest burial mound" (ZONE-DESCRIPTION.md, Main quest); this is where Altyn Khan wakes (b_khan in spawns.ts).'],
};

/**
 * a zone still: the rider at (x, z) looking toward (tx, tz). o.lens: a fixed lens [pos, at] (y above the
 * ground), o.over: over-the-shoulder lens options, else the game's own camera held behind the rider.
 * The main quest stands at "When the Stones Wake" (level 7, the horse named) unless o.quest says otherwise.
 */
const Z = (name, title, hour, x, z, tx, tz, o = {}) => ({
  id: 'zone/' + name, hour, title, weather: o.weather, natural: o.natural,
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
 * a golden frame: a fixed lens, HUD off, landscape. pos and at are [x, y above the ground there, z];
 * o.rider puts the rider (and o.ride his horse) at [x, z] facing o.face or the lens target.
 */
const GD = (name, title, hour, pos, at, o = {}) => ({
  id: 'golden/' + name, hour, title, views: o.views || ['l'], hud: false, natural: o.natural,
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

const MEDIA_SECTIONS = {
  zone: ['The zone, part by part', 'Every part of the 500 x 500 m valley, from the ford in the south to the Pass of Winds in the north, and the barrow under the burial mounds. Portrait, as a phone player sees it, by day unless the title says otherwise. Coordinates are game metres: x east, z south, y up (src/world/layout.ts).'],
  golden: ['Golden frames', 'Fixed cameras at fixed hours, HUD off, landscape: the frames every change to the look is measured against. Only the "now" column exists: there are no painted targets and no earlier baseline.'],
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
  Z('camp-from-the-road', 'Aq Bulaq Camp from the road', 9, 14, 132, 38, 96, { over: { back: 7, up: 5, look: 22, lookY: 0.5 } }),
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
  Z('circle-of-the-watchers', 'Circle of the Watchers', 15, 170, 116, 190, 138, { over: { back: 8, up: 5, lookY: 0.5 } }),
  Z('barrow-door', 'The Barrow of the Forty: the door in the mound', 14, 112, 80, 112, 62),
  Z('golden-mound', 'The Golden Mound', 16.5, 122, 134, 168, 88, { over: { back: 6, up: 3, look: 30, lookY: 5 } }),
  Z('crown-of-the-mound', 'Crown of the Mound: the vista', 17.5, 166, 96, 150, 0, { over: { back: 5, up: 3, look: 60, lookY: -6 } }),
  // ---------------------------------------------------------------- the north: valleys and the sky meadow
  Z('panlong-valley', 'Panlong Valley', 10, -2, -58, -4, -110),
  Z('coiling-dragon-climb', 'The Coiling Dragon Climb', 11, 98, -86, 88, -108, { ride: true, lens: [[112, 18, -66], [80, 0, -118]], fov: 60 }),
  Z('rim-of-the-sky', 'Rim of the Sky: the whole valley below', 9.5, 112, -84, 50, 20, { over: { back: 5, up: 3, side: -1.2, look: 40, lookY: -9 } }),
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
  Z('eagle-hunters-hut', "The Eagle Hunter's Hut", 12, -76, -98, -84, -110, { over: { back: 6, up: 5, look: 12, lookY: 1 } }),
  Z('veil-of-the-snow-maiden', 'Veil of the Snow Maiden, the waterfall', 11, -130, -138, -138, -152, { over: { back: 6, up: 3, look: 16, lookY: 4 } }),
  Z('lake-of-the-sleeping-sky', 'Lake of the Sleeping Sky', 10.5, -146, -166, -182, -194, { over: { back: 6, up: 5, look: 18, lookY: 0 } }),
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
];
