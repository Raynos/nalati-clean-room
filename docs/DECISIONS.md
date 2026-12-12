# Nalati V2: decisions

Each choice the builder made, with its reason. Add only; never edit a
line once written. Approaches are named here before their first try.

- 2026-12-12 · 0.1 · Node is run from nvm's default (v24.18.1); the
  shell's PATH has no node, so every script prefixes that bin folder.
- 2026-12-12 · 0.1 · The build was started by Jake's line "Build Nalati
  V2 ... build the plan to completion, it's approved" in a fresh Opus 5.5
  session, which is taken as the approval the book asks for.
- 2026-12-12 · 0.1 · `agent-browser` is not installed on this machine;
  the chores lane installs it (order 0.1a) before any order that needs a
  browser session.
- 2026-12-12 · 0.5 · The Coiling Dragon brink measures 28 m, from
  (78, -126) to (84, -151), not the book's 44 m; the ends agree. The
  measured stretch is the one moves are built round.
- 2026-12-12 · 0.5 · The bridge deck counts as a second brink (17 m,
  railed). Its two banks are steep (to 61%) and uncut; order 2.2 and
  the moves must give the bridge's ends a road cut or route round them.
- 2026-12-12 · 0.5 · Red camp pad radius 12 m; the fold's pen 5 m.
- 2026-12-12 · lead · Two instrument orders (0.4a, 0.5) ran side by
  side; they touch disjoint files, which section 9 allows.
- 2026-12-12 · 0.4a · Places count 48, not 43: V1's POIS has 48, and
  the book's 43 leaves out five kind-npc homes. All 48 are owed.
- 2026-12-12 · 0.4a · The six side quests the book left open: Grey
  Mother kept with its story (P6 keeps her as a rare); pelts and tusks
  folded into the board's pool (5.7); the race into 5.5; kokpar into
  5.6; feathers into gathering from the saddle (5.12a). Herder's test:
  each becomes valley work a rider already does, with no count to fill.
- 2026-12-12 · 1.2 · Until order 1.12 copies v1-red.json into it,
  tools/gate/expected-red.json is kept by hand, holding only faults the
  machines found on the control and on main alike (now: stuck-scan, A5).
- 2026-12-12 · 0.6 · Five anchors (A to E, as the table has), so 45
  cameras and 60 frames. Camera 1 of each faces the anchor's way and is
  the one shot at four hours and given a target. Frames are JPEG q92.
- 2026-12-12 · 1.3 · The lens is a ball reaching the near plane's
  corners (~0.14 m). Trees are left out (V1 lets the lens pass them).
  In first person the rider's own body is left out mounted too, or every
  bow shot from the saddle would fail; the horse is never left out.
- 2026-12-12 · 0.2 · B15 (why a rider got down) has four references
  that show a rider stopped by a visible cause, not a dismount; kept as
  the nearest a picture gets. B13 and B24 are "not a picture".
- 2026-12-12 · 0.8 · V1's gaits are asked by stick tilt (no gait
  selector); its horse is unlocked by its own logic.debugStep() for the
  feel machines only. V1's camera never pulls back with speed; only the
  field of view widens (66 to 77 degrees on the phone).
- 2026-12-12 · 1.7 · Replays run with audio off (the audio engine
  draws from the seeded random on its own clock) and a virtual clock
  from zero. A fresh save has no horse, so mounted replays wait for the
  save fixtures of 1.8.
- 2026-12-12 · lead · Risk: under load the stuck scan timed out (300 s)
  inside a gate and still read as its expected red. Order 1.11 makes a
  timeout its own failure, never matched by an expected-red line.
- 2026-12-12 · 0.3 · A review's key is held by the lead in
  ~/nalati-keys/ (outside the repo) until both answers are filed, then
  copied into its gate folder. V1's keyboard cannot walk the horse (W
  canters), so walk captures use a half-tilt of the touch stick.
- 2026-12-12 · 0.6 · The hand is candidate 2 (docs/look/hand/HAND.md),
  won on the book's third tie rule (cost to draw) after a tie on ranks
  and faults. Its two named faults go to the look loop as watch items.
- 2026-12-12 · 0.3 · Play reviews run Codex without its sandbox (the
  sandbox forbids binding a port, so it could not serve the game). A
  page's reference media must be rebuilt from the pack on the machine
  that serves it; tools/compare must regenerate refs without the raw
  captures (owed by the instrument lane before order 0.9).
- 2026-12-12 · lead · The MacBook is shared with other sessions (load
  hit 47 at 16:22 and another session's commits failed). From here: at
  most three browser-heavy lanes at once, and the swarm's concurrency
  is capped at the figure order 1.4 measures, never above 4.
- 2026-12-12 · 1.5 · The noticing recorder reads the game's own lists
  (pickups, vistas, people, enemy bands, animal groups, the wild herd,
  birds aloft, herons, the layout's small named sights) and calls a
  thing noticed when it is on screen, within its kind's range, 4 px
  tall, out of tall grass if under 1.5 m, and two of three rays reach
  it, for half a second. Calls are the world's sounds within hearing.
  The River Road ride is mounted without waiting for 1.8: the ride
  file carries a setup that runs debugStep to the end of mq_horse.
- 2026-12-12 · lead · Helpers never kill by pattern (`pkill -f`): a
  1.5 helper's pkill killed another lane's gate shell. Kill only pids a
  helper started itself. Every brief from here says so.
- 2026-12-12 · 1.8 · V1 cannot load a save made while the horse is
  being named (game.ts builds riding before menus: "reading 'askName'").
  The save fixture mid-name_horse is kept as V1's expected failure; on
  any later build it must load. It goes onto the work list (order 4.1).
- 2026-12-12 · 1.10 · The gate is near its ten-minute limit under load
  (9m22s). Order 1.11 owes: a timeout is its own failure, never an
  expected red; and the gate back under seven minutes.
- 2026-12-12 · 1.4 · The swarm runs two at a time (three slows a run
  by about a quarter on this shared machine). Limits: 2600 game s main
  only, 7300 with side work, frozen at 1.12. Every V1 side run so far is
  rescued "wedged" near (155, 30, -80) by the hoards' caches: filed as
  V1's, nearest A5, and not tuned out of the bot.
- 2026-12-12 · 1.4 · The same seed did not repeat (seed 3 passed twice
  then died five times). 1.12 waits until seeds repeat; the swarm's
  lane owes that fix first.
- 2026-12-12 · 2.4 · The gait model, approach 1: one pure module
  (`src/actors/gait.ts`) keeps the stride clock, a per-foot schedule
  from 7.1's table, and solves each leg on the processor; horses are
  drawn from the pose it writes (a row of a small float texture an
  instance), so the shader holds no stride of its own. V1's swing,
  fold and trunk curves are baked into the first 32-pose table; a
  planted foot is held by the leg solve, not the table. Other animals
  keep V1's shader path.
- 2026-12-12 · 2.4 · A horse's gait is picked from his speed alone, in
  the model, with a band so it does not flutter (up at 0.05, 3.4, 6.9,
  12.3 m/s; down at 0.03, 2.9, 6.1, 11.1). The herd's and the rivals'
  own gait numbers no longer pick the stride.
- 2026-12-12 · 2.4 · Below the walk's speed the stride shortens to
  0.6 m at a stand; past the gallop's it lengthens at the gallop's
  beat (2.3 a second). The book's table gives neither end.
- 2026-12-12 · 2.4 · V1's leg (1.03 m) cannot span the table's stance
  (1.24 m of ground at the walk, 1.57 at the canter). Until the body
  of 2.7, the leg's top slides along the trunk (to 34 cm), the leg
  splays at the hip (to 0.5 rad) and lengthens (to 1.17 of itself,
  taken up below the hock). Canter and gallop use all of it.
- 2026-12-12 · 2.4 · A swinging foot goes beside the body as V1's
  did, eased, from where it left to where it would land now. A path
  eased over the ground was tried first and dropped: at canter and
  gallop the leg could not reach it.
- 2026-12-12 · 2.4 · A change of gait is a crossfade: the old gait's
  table keeps running beside the new one and fades out over one
  stride (by time when he stands).
- 2026-12-12 · 2.4 · The herd (300) and the debug line take the pose
  from the table alone, with no leg solve; their feet are not held to
  the ground. Every third horse of the herd starts on the left lead.
- 2026-12-12 · 2.4 · HORSE has no stride table now, and its type
  (QuadBody) has no place for one, so V1's stride clock does not
  compile for a horse. V1's unused hoof timers in quadruped.ts
  (legDown, gaitOffset, gaitParam) are removed.
- 2026-12-12 · 2.4 · Where the ground under a foot is more than
  0.5 m off the body's own plane (a ledge, a bridge's edge), the foot
  takes the body's plane, so a leg is not pulled down a drop.
- 2026-12-12 · 2.4 · The ridden horse's hoof sound is placed at the
  hoof. He raises no dust, as in V1; foes' horses do, from their fore
  feet's falls at the trot and up, as V1's did, now where the hoof
  came down.
- 2026-12-12 · 2.4 · The gallop tune beats once a stride of the horse
  under the rider, held to 1.6 to 2.6 strides a second (96 to 156
  beats a minute; V1's ran 112 to 156 by intensity, kept when there is
  no horse).
- 2026-12-12 · 2.4 · Mounted, the hands bob once a stride on the
  model's phase. The pressed grass's hook is Steed.onFootfall.
- 2026-12-12 · 2.4 · The legs no longer rise and fall with the
  breath: a planted hoof stays down.
- 2026-12-12 · 2.4 · On the turntable, the turn and the self-test's
  6 cm slide move the horse as one piece (the model's feet are warped
  with him), so the turn shows the body and the self-test still slides.
