// The clip list for docs/media/clips. Same shape as shots.js plus secs, act(M, A)
// (runs while recording, two simulation frames per video frame at 30 fps) and
// poster. shots.js is loaded first in the same scope: CB, FT, HS, MS, ACT,
// walkerView and track come from there.

// clips stay landscape unless they name their views; the stills these helpers make are shot in all three
/** a combat clip: CB's staging without its action; act runs on camera */
const CC = (name, title, o, secs, act, cap) => {
  const it = CB(name, title, { ...o, act: null }, cap);
  it.id = 'clips/' + name;
  it.views = o.views ?? ['l'];
  it.secs = secs;
  it.act = act;
  return it;
};
/** a feature clip: setup stages, act runs on camera */
const FC = (name, title, o, secs, setup, act, cap) => {
  const it = FT(name, title, o, setup, cap);
  it.id = 'clips/' + name;
  it.views = o.views ?? ['l'];
  it.secs = secs;
  it.act = act;
  return it;
};
const hold = async (M, A, secs) => { await M.secs(secs); };
const gallop = (secs, then) => async (M, A) => { A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(secs); A.stick(null); if (then) await then(M, A); };

const MEDIA_CLIPS = [
  FC('gallop-the-wolf-road', 'A gallop down the Wolf Road', { hour: 17.5 }, 8, async (M, A) => {
    A.progress('mq_stones');
    A.ride(-20, -2, -Math.PI / 2);
    M.cam({ yaw: Math.PI / 2 + 0.35, pitch: -0.1, zoom: 1.2 });
    await M.secs(0.3);
  }, gallop(8),
  ['Eight seconds at full gallop west on the Wolf Road in late light: the lens widens with speed, the edges streak, the grass streams past.', 'The Wolf Road from (-20, -2) heading west.', 'A land lived on horseback: the gallop is the feel of the game (tpFov in src/core/camera.ts; fx.speed in src/play/game.ts).']),
  FC('run-with-the-herd', 'Running with the wild herd', { hour: 16 }, 8, async (M, A) => {
    A.progress('mq_stones');
    A.ride(176, -112, Math.PI * 0.85);
    A.stick({ moveY: 1, hold: ['sprint'] });
    await M.secs(1.5);
    M.cam({ yaw: A.g.player.yaw + Math.PI + 0.9, pitch: -0.08, zoom: 1.5 });
  }, gallop(8),
  ['The rider galloping among the wild herd on the sky meadow, the horses breaking round him and running alongside.', 'The Running Ground on the Sky Grasslands, from (176, -112).', 'Hundreds of horses running free (ZONE-DESCRIPTION.md; Herd in src/play/riding.ts).']),
  CC('sabre-against-wolves', 'The sabre against a pack', { at: [-130, 70], foe: [-135, 70], enemies: [['wolf', 0, -1.5], ['wolf', 0, 1.5], ['wolf_yearling', -2, 0]], cam: { yaw: 0.25, pitch: -0.3, zoom: 1.35 } }, 8,
    async (M, A) => { for (let i = 0; i < 4; i++) { await HS.swing(M, A, 3); await A.tap('dodge', M); await M.secs(0.4); } await A.tap('skill1', M); await M.secs(1.2); },
    ['Three wolves round the rider in the meadow grass: sabre strings, a dodge between them, then Steppe Whirlwind.', 'Wolf Meadows (-130, 70). Staged: wolves spawned, the rider cannot be hurt.', 'Every swing has weight and hit-stop; wolves circle and dart rather than queue (SWINGS in src/actors/player.ts; the wolf brain in src/game/ai/beasts.ts).']),
  CC('horse-archer', 'Horse archery at the gallop', { at: [-60, -2], foe: [-110, -6], ride: true, ranged: true, enemies: [['raider_rider', 0, 0], ['raider_rider', 4, 3]], wait: 0.3, cam: { yaw: 0, pitch: 0, zoom: 1 } }, 8,
    async (M, A) => { A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(1.5); for (let i = 0; i < 3; i++) { A.stick({ moveY: 1, hold: ['sprint', 'fire'] }); await M.secs(1); A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(0.9); } },
    ['First person from the saddle at the gallop: three arrows drawn and loosed at mounted raiders ahead on the road.', 'The Wolf Road (-60, -2), riding west.', 'Turn and shoot like the old horse archers (ZONE-DESCRIPTION.md, Weapons; the bow in Player.ranged, src/actors/player.ts).']),
  CC('eagle-strike', 'The eagle strikes', { at: [-130, 70], foe: [-140, 68], enemies: [['wolf_hunter', 0, 0]], wait: 0.4, track: true, cam: { yaw: 0.45, pitch: -0.28, zoom: 1.6 } }, 6,
    async (M, A) => { A.g.eagle.strike(A._foes[0]); await M.secs(6); },
    ['The eagle called down onto a Grey Hunter: the stoop, the strike, the wolf staggered, the eagle climbing away.', 'Wolf Meadows (-130, 70). The eagle unlocked with "Wings Over the Field".', 'Mark prey and strike (ZONE-DESCRIPTION.md; Eagle.strike in src/play/skylife.ts). Weak: the eagle shows only in the first second, at the top edge, and the strike lands off to the right; the wolf stays hidden in the grass.']),
  FC('the-storm-walker', 'The Storm Walker crosses the Table', { hour: 15 }, 9, async (M, A) => {
    A.progress('mq_storm');
    A.ride(160, -150, 0);
    const w = A.spawn('storm_walker', 196, -186);
    await M.secs(2.5);
    await walkerView(M, A, w);
  }, async (M, A) => { await M.secs(9); },
  ['The Storm Walker striding across Tengri\'s Table, rain hanging off him and lightning running through, the herd scattering below, the rider watching from the saddle.', "Tengri's Table, at the main quest \"Tengri's Table\". Staged: the walker spawned.", 'A giant walks inside some storms (ZONE-DESCRIPTION.md; the giant brain in src/game/ai/bosses.ts).']),
  FC('riding-into-the-storm', 'Riding through a storm', { hour: 15, weather: 'storm' }, 8, async (M, A) => {
    A.progress('mq_stones');
    A.ride(-20, 40, -Math.PI / 2);
    A.stormAt(-60, 40, 90);
    M.cam({ yaw: Math.PI / 2 + 0.3, pitch: -0.05, zoom: 1.3 });
  }, gallop(8),
  ['A gallop into a storm on the valley floor: dark sky, rain slanting across the river and into Wolf Meadows; a stroke hits the rider in the first second (the red flash and the 23).', 'The valley floor (-20, 40), a storm cell forced ahead.', 'Storms with rain and lightning, dangerous to a rider in the open (Weather in src/play/skylife.ts).'], ),
  FC('valley-sprint', 'Race: the Valley Sprint', { hour: 11 }, 9, async (M, A) => {
    A.progress('mq_courier');
    A.clear();
    A.g.riding.start('race_valley');
    await M.secs(4.2);
  }, gallop(9),
  ['The start of the Valley Sprint: the countdown ends, the rider and rivals break, the first gate rings ahead on the course.', 'The Valley Sprint, from its post at (-9, 62).', 'Horse racing, a required feature (ZONE-DESCRIPTION.md; the race in src/play/riding.ts).']),
  FC('kokpar', 'Kokpar', { hour: 12, keep: true }, 9, async (M, A) => {
    A.progress('mq_storm');
    A.clear();
    A.g.riding.start('kokpar');
    await M.secs(4.5);
  }, async (M, A) => { A.stick({ moveY: 1, hold: ['sprint'] }); await M.secs(9); },
  ['A kokpar match from the saddle: the score and clock at the top, riders converging on the goat across the field.', 'Kokpar Field (-74, 108).', 'The steppe game of the goat (KokparMatch in src/play/riding.ts). Weak: the script only gallops straight, so the rider leaves the field and the match ends ("The ride is over").']),
  FC('breaking-the-stallion', 'Breaking the stallion', { hour: 15, keep: true }, 8, async (M, A) => {
    A.progress('mq_horse', 2);
    await M.secs(0.5);
    const t = A.g.riding.taming;
    A.place(t.x + 2, t.z + 2, Math.atan2(-2, -2));
    await M.frames(3);
    t.canLeap = true;
    A.g.riding.leap();
    await M.secs(0.4);
    M.cam({ yaw: t.yaw + Math.PI + 0.6, pitch: -0.1, zoom: 1.4 });
  }, async (M, A) => { for (let i = 0; i < 8; i++) { A.stick({ moveX: i % 2 ? 1 : -1 }); await M.secs(1); } },
  ['On the wild stallion bareback in the herd, the LEAN bar up; he throws the rider inside the first second, the herd runs on and the "Thrown: Get up" banner tells him to come at the stallion again.', 'The Running Ground, the main quest "A Horse Is the Wind".', 'Break a wild stallion; he will throw you, get up (ZONE-DESCRIPTION.md; mq_horse in src/game/data/quests-main.ts; Taming in src/play/riding.ts). Weak: the script leans the wrong way, so the ride lasts under a second.']),
  FC('whistle', 'Whistle and he comes', { hour: 9.5 }, 7, async (M, A) => {
    A.progress('mq_stones');
    A.place(-10, 40, Math.PI);
    const st = A.g.steed;
    st.x = 14; st.z = 80;
    M.cam({ yaw: Math.atan2(-24, -40) + 0.5, pitch: -0.08, zoom: 1.4 });
  }, async (M, A) => { await A.tap('whistle', M); await M.secs(6.9); },
  ['The rider whistles; Aqboz lifts his head and canters in across the meadow to stand beside him.', 'The valley floor north of the camp (-10, 40).', 'Whistle and he comes (ZONE-DESCRIPTION.md; src/play/game.ts).']),
  CC('stones-wake-at-dusk', 'The stones wake at dusk', { hour: 19.6, at: [124, 48], foe: [130, 54], weapon: 'axe_bronze', enemies: [['stone', 0, 0], ['stone_spear', 2, 2], ['stone', -2, 3]], track: true, cam: { yaw: 0.3, pitch: -0.1, zoom: 1.3 } }, 8,
    async (M, A) => { for (let i = 0; i < 3; i++) { await HS.swing(M, A, 3); await M.secs(0.3); } await A.tap('skill1', M); await M.secs(1.5); },
    ['Axe against stone at dusk: Balbal Warriors closing, the Bronze Aybalta chipping them, then Mound-Breaker.', 'The Field of Kings (124, 48) at 19:36.', 'At dusk the stone warriors wake (ZONE-DESCRIPTION.md); axes break stone (sk_cleave in src/game/data/skills.ts).']),
  CC('ghost-riders', 'The Host rides at night', { hour: 22.5, at: [-140, -52], foe: [-152, -66], ride: true, enemies: [['ghost', 0, 0], ['ghost_lancer', 4, -2], ['ghost', -4, -3]], wait: 0.6, track: true, cam: { yaw: 0.3, pitch: -0.06, zoom: 1.4 } }, 8,
    async (M, A) => { await M.secs(3); await HS.swing(M, A, 3); await M.secs(2); },
    ['Pale riders of the Host charging the rider on the dark ridge, their lance lanes glowing on the grass, sabre swings from the saddle.', 'Ridge of Riders (-152, -66), at night.', 'At night ghost riders ride the ridges (ZONE-DESCRIPTION.md; src/game/ai/riders.ts).']),
  CC('barrow-wights', 'Wights in the Hall of the Forty', { quest: 'mq_barrow', room: 'hall_forty', at: [124, 46], foe: [134, 44], enemies: [['wight', 0, 0], ['wight_gilded', 2, 2], ['wight_archer', 6, -3]], cam: { yaw: 0.3, pitch: -0.1, zoom: 1.3 } }, 8,
    async (M, A) => { await M.secs(1.5); for (let i = 0; i < 3; i++) { await HS.swing(M, A, 3); await A.tap('dodge', M); await M.secs(0.3); } },
    ['Torchlit stone and red columns: wights closing, an archer\'s shot, the rider cutting and dodging.', 'Hall of the Forty, in the barrow.', 'The mini dungeon under the mounds (src/play/dungeon-plan.ts; wights in src/game/data/spawns.ts).']),
  FC('a-day-over-the-camp', 'A day over the camp', { hour: 4.5 }, 10, async (M, A) => {
    A.progress('mq_stones');
    await MS.lens(M, A, [-6, 16, 150], [36, 0, 96], { rider: [10, 132, Math.atan2(26, -36)], fov: 50 });
  }, async (M, A) => { const sky = A.g.world.sky; for (let f = 0; f < 300; f++) { sky.hour = (4.5 + f * 0.08) % 24; await M.frames(2); } },
  ['A whole day over Aq Bulaq in ten seconds, 04:30 round to 04:30: night, dawn, day, dusk, the lamps and fire, night again.', 'A lens at (-6, +16, 150) over the camp. The hour is wound on by script.', 'The day turns in four phases, each with its own light (Sky in src/world/sky.ts).']),
];
