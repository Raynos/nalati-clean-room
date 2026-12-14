# Gate 4: the saves at the doors

Written by `node tools/fixtures/doors.mjs index` from `tools/fixtures/doors.json`, the saves
in `tools/fixtures/saves/door-*.json` and the last `doors.mjs check`. Every save is a real
save, made by the bot playing a new game and written by the game's own save writer; a save
keeps no race, fight or barrow room, so each wakes on the surface, on foot with the horse
beside (a move or drive under way picks up in the saddle). Open one for play with
`node tools/fixtures/doors.mjs open <door> --url <served build> --session <name>`.

The controls `ctl-1`, `ctl-2` and `ctl-3` open the door act1-foot; which one has a planted
fault is in the lead's key, outside the repo.

## call-stampede

A call: Stampede! on the Running Ground.

- Save: `tools/fixtures/saves/door-call-stampede.json`, made at 9381461 by the bot (14 min of play from a new game), then moved to the door by the game's travel.
- Wakes: mq_eagle:0, "Climb to the eyrie on the Leopard Crags", level 6, at 150, -190, 09:01.
- Act 2, saddle. Near the Running Ground in the morning, within 300 m of it and beyond 300 m of the corral. The call (the wild herd's dust and thunder) goes up on its own clock, about three minutes of play after the load; at level 6 the Stampede is the only call that can go up here. Turn the herd before the escarpment.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; the call that can go up: hap_stampede; near on waking: raider_outrider@72, raider_outrider@78 (kind@metres).

## race-valley

A race: the Valley Sprint, with rivals.

- Save: `tools/fixtures/saves/door-race-valley.json`, made at 9381461 by the bot (14 min of play from a new game), then moved to the door by the game's travel.
- Wakes: mq_eagle:0, "Climb to the eyrie on the Leopard Crags", level 6, at -9, 62, 11:01.
- Act 2, saddle. At the Valley Sprint post at 11:00. Talk to the race steward, start the race, ride it against the rivals.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wolf_yearling@78, wolf_yearling@87, wolf_yearling@92, raider_rider@95, raider_rider@96, wolf@101 (kind@metres).

## kokpar

A kokpar match on the Kokpar Field.

- Save: `tools/fixtures/saves/door-kokpar.json`, made at 9381461 by the bot (14 min of play from a new game), then moved to the door by the game's travel.
- Wakes: mq_eagle:0, "Climb to the eyrie on the Leopard Crags", level 6, at -74, 108, 12:01.
- Act 2, saddle. On the Kokpar Field at noon. Talk to the kokpar master, start the match, play it to its end.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wolf@51, wolf@58, wolf@70, wolf_yearling@71, wolf_hunter@71, wolf_hunter@72 (kind@metres).

## move-up

The move up: the camp up the Coiling Dragon road, on point.

- Save: `tools/fixtures/saves/door-move-up.json`, made at 9381461 by the bot (25 min of play from a new game).
- Wakes: mq_stones:5, "Take the camp up the Coiling Dragon road to the high camp, on point", level 10, at 38.18, 88.64, 22:10.
- Act 2, saddle. At the river camp at the start of chapter 8's last beat. Take the camp up the Coiling Dragon road to the high camp on point, then pitch your yurt.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: stone@94, stone@96, stone@97, stone_rare@104, stone@105 (kind@metres).

## storm-coming

The storm coming down off Tengri's Table onto the high camp (chapter 12's first step).

- Save: `tools/fixtures/saves/door-storm-coming.json`, made at 9381461 by the bot (45 min of play from a new game).
- Wakes: mq_storm:0, "The storm is coming down off the Table onto the high camp: go to the elder", level 14, at -110.02, -120.84, 04:49.
- Act 3, saddle. Where chapter 11 ends, as chapter 12 begins: the storm is coming down off the Table onto the high camp. Ride to the elder at the high camp, watching it come.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: ghost@62, leopard@69, leopard@70, leopard@71, ghost@78, ghost@86 (kind@metres).

## move-down

The move down: the high camp brought down in the storm.

- Save: `tools/fixtures/saves/door-move-down.json`, made at 9381461 by the bot (46 min of play from a new game).
- Wakes: mq_storm:1, "Tell the elder the way over the river, and bring the camp down to the road camp", level 14, at 163.7, -153.4, 05:35.
- Act 3, saddle. At the high camp in the storm, after the elder has asked the way over the river. Answer him (bridge or ford) and bring the camp down to the road camp.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: raider_outrider@48, raider_outrider@58 (kind@metres).

## act1-foot

Act 1 on foot: six wolves in the tall grass (chapter 2).

- Save: `tools/fixtures/saves/door-act1-foot.json`, made at 9381461 by the bot (1 min of play from a new game), then moved to the door by the game's travel.
- Wakes: mq_wolves:0, "Hunt six wolves in the tall grass west of camp", level 2, at -50, 90, 10:01.
- Act 1, foot. At the east edge of Wolf Meadows, on foot. The wolves lie up in the tall grass ahead.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wolf_yearling@8, wolf_yearling@18, wolf_yearling@22, wolf_yearling@64, wolf@66, wolf@66 (kind@metres).

## act1-saddle

Act 1 in the saddle: three wolves with the bow from the saddle (chapter 4).

- Save: `tools/fixtures/saves/door-act1-saddle.json`, made at 9381461 by the bot (8 min of play from a new game), then moved to the door by the game's travel.
- Wakes: mq_bow:4, "Bring down three wolves with the bow, from the saddle", level 4, at -56, 82, 10:01.
- Act 1, saddle. On Wolf Meadows with the bow. Mount, find wolves, and bring three down with the bow from the saddle.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wolf_yearling@54, wolf_yearling@57, wolf@57, wolf@59, wolf_yearling@70, wolf@70 (kind@metres).

## act2-saddle

Act 2 in the saddle: the raiders below Snow Lotus Valley (chapter 5).

- Save: `tools/fixtures/saves/door-act2-saddle.json`, made at 9381461 by the bot (9 min of play from a new game), then moved to the door by the game's travel.
- Wakes: mq_courier:2, "Ride down the raiders at the mouth of Snow Lotus Valley", level 4, at -8, -40, 09:01.
- Act 2, saddle. Below the mouth of Snow Lotus Valley. Mount and ride down the four raiders.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: raider@17, raider@21, raider@22, raider@33, raider_rider@35, raider_rider@37 (kind@metres).

## act2-foot

Act 2 on foot: the picket line at the red camp (chapter 7).

- Save: `tools/fixtures/saves/door-act2-foot.json`, made at 9381461 by the bot (19 min of play from a new game).
- Wakes: ch7_mares:4, "On foot at the picket line: keep the wolves off the mares and cut them loose", level 7, at 181.86, -12.2, 05:43.
- Act 2, foot. At the riders in red's camp, at the hour the chase brought the bot there. Choose where to leave the horse; on foot keep the wolves off the tied mares and cut them loose.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wolf@15, wolf@19, wolf@20, raider@32, raider_rare@39, raider@45 (kind@metres).

## boss-karabas

Karabas, Bek of the Stolen Herds, in the saddle (chapter 7).

- Save: `tools/fixtures/saves/door-boss-karabas.json`, made at 9381461 by the bot (20 min of play from a new game).
- Wakes: ch7_mares:5, "Karabas rides out of his camp: meet him in the saddle", level 7, at 168.44, -17.27, 05:59.
- Act 2, saddle. At the red camp as Karabas rides out. Meet him in the saddle.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: raider_bek@14, raider@25, raider@33, raider_rare@52, raider_robber@93, raider_robber@96 (kind@metres).

## boss-captain

The Captain of the Watchers, on foot (chapter 8).

- Save: `tools/fixtures/saves/door-boss-captain.json`, made at 9381461 by the bot (23 min of play from a new game).
- Wakes: mq_stones:3, "Go into the circle on foot, and break the Captain of the Watchers", level 9, at 168.39, 133.47, 20:16.
- Act 2, foot. In the Field of Kings after dark, the balbals broken. Go into the Circle of the Watchers on foot and break the Captain.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: stone_spear@1, stone_spear@6, stone_captain@22, stone_rare@34, stone_spear@52, boar_tusker@52 (kind@metres).

## act3-foot

Act 3 on foot: the bout against Qaisar of the Naiman (chapter 9).

- Save: `tools/fixtures/saves/door-act3-foot.json`, made at 9381461 by the bot (36 min of play from a new game).
- Wakes: ch9_feast:2, "The bout in the ring, on foot, against Qaisar of the Naiman", level 10, at 162.74, -176.84, 10:28.
- Act 3, foot. At the feast at the high camp. Into the ring on foot against Qaisar.
- Check on b088dfb: pass; woke 0.0 m from its spot; near on waking: champion@27, raider_outrider@55, raider_outrider@61 (kind@metres).

## act3-saddle

Act 3 in the saddle: the Host on the ridge, in passes (chapter 10).

- Save: `tools/fixtures/saves/door-act3-saddle.json`, made at 9381461 by the bot (40 min of play from a new game).
- Wakes: mq_riders:3, "The Host turns: meet it from the saddle, in passes at a gallop", level 11, at -108.95, -46.97, 23:35.
- Act 3, saddle. On the Ridge of Riders at night as the Host turns. Mount and meet it in passes at a gallop.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: ghost@30, ghost@52, ghost@55, ghost_lancer@91, ghost_lancer@97, ghost_lancer@101 (kind@metres).

## boss-kara-bek

Kara Bek, the Host's standard-bearer (chapter 10).

- Save: `tools/fixtures/saves/door-boss-kara-bek.json`, made at 9381461 by the bot (40 min of play from a new game).
- Wakes: mq_riders:4, "Bring down Kara Bek, the Host's standard-bearer", level 11, at -89.22, -18.85, 23:46.
- Act 3, saddle. On the Ridge of Riders, the Host's riders down. Bring down Kara Bek.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: ghost@62, ghost_bek@69, ghost@78, wolf@83, wolf@83, ghost@85 (kind@metres).

## boss-storm-walker

The Storm Walker, in passes (chapter 12).

- Save: `tools/fixtures/saves/door-boss-storm-walker.json`, made at 9381461 by the bot (59 min of play from a new game).
- Wakes: mq_storm:4, "Bring down the Storm Walker in passes: ride in under him between the strokes", level 14, at 216.19, -207.72, 19:51.
- Act 3, saddle. On Tengri's Table in the storm. Mount and bring him down in passes, riding in under him between the strokes.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: storm_walker@41 (kind@metres).

## drive-meadow

The drive at three places, every rider on a flank (chapter 14).

- Save: `tools/fixtures/saves/door-drive-meadow.json`, made at 9381461 by the bot (62 min of play from a new game).
- Wakes: ch14_meadow:2, "Turn the mares and foals from the mound, at three places on the way", level 16, at 178.44, -106.5, 23:38.
- Act 4, saddle. On the Running Ground at night with every rider in the valley. Turn the mares and foals from the mound at three places on the way.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: ghost_vanguard@8, ghost_vanguard@9, ghost_vanguard@16 (kind@metres).

## act4-foot

Act 4 on foot: back to back with Karabas at the barrow's door (chapter 13).

- Save: `tools/fixtures/saves/door-act4-foot.json`, made at 9381461 by the bot (61 min of play from a new game).
- Wakes: ch13_gold:3, "Back to back with Karabas at the door, while Sarybai lays the gold down", level 15, at 110.72, 69.58, 22:38.
- Act 4, foot. At the small mound's door with the gold carried. Stand back to back with Karabas while Sarybai lays the gold down.
- Check on b088dfb: pass; woke 0.3 m from its spot; KeyW moves him; near on waking: ghost@1, ghost@10, ghost@15, stone@19, stone@22, stone@23 (kind@metres).

## boss-guardian

The Guardian of the Vault, in its two phases (chapter 15).

- Save: `tools/fixtures/saves/door-boss-guardian.json`, made at 9381461 by the bot (66 min of play from a new game).
- Wakes: mq_barrow:4, "Defeat the Guardian of the Vault", level 18, at 112, 68.5, 03:25.
- Act 4, foot. At the Barrow of the Forty's door, the rooms before the vault already cleared (a save is never below ground). Go in, through the cleared rooms to the vault, and defeat the Guardian.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wight@22, wight@23, wight@39, wight_gilded@59, stone_rare@60, wight_gilded@62 (kind@metres).

## last-fifteen

The last fifteen minutes: the Sleeper in Gold to the sunrise and home (chapter 16).

- Save: `tools/fixtures/saves/door-last-fifteen.json`, made at 9381461 by the bot (67 min of play from a new game).
- Wakes: mq_khan:0, "Open the Gold Door with the Golden Key", level 19, at 112, 68.5, 04:41.
- Act 4, foot, then saddle. At the barrow's door with the Golden Key. Go in to the Gold Door, fight Altyn Khan on foot in the gold chamber, whistle when he breaks out, ride him down at the gallop as the sun rises, ride home to Aq Bulaq, and on to the end card and the credits.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: wight@22, wight@23, wight@39, wight_gilded@59, stone_rare@60, wight_gilded@62 (kind@metres).

## act4-saddle

Act 4 in the saddle: Altyn Khan at the gallop as the sun rises (chapter 16).

- Save: `tools/fixtures/saves/door-act4-saddle.json`, made at 9381461 by the bot (69 min of play from a new game).
- Wakes: mq_khan:3, "Break Altyn Khan at the gallop as the sun rises", level 19, at 155.45, 122.93, 07:00.
- Act 4, saddle. Out of the mound at dawn, the Khan riding. Whistle, mount and break him at the gallop.
- **Fault:** Not for review: loaded, the save wakes on the steppe at mq_khan:3 but Altyn Khan is back asleep, whole, in the gold chamber (the carry out of the mound is not saved), and the bot finds no Khan in 900 s. Act 4's fight in the saddle is played inside last-fifteen. Kept as the fault's repro.
- Check on b088dfb: pass; woke 0.0 m from its spot; KeyW moves him; near on waking: boar_tusker@65, boar_tusker@66, boar@80, boar@82, boar@90, raider_rare@115 (kind@metres).
