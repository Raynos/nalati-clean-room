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
- 2026-12-12 · lead · Order 2.4 (gait model) starts beside stage 1:
  it is code and node tests in files no stage-1 machine touches, and it
  lands only through `pnpm gate`. The control is fixed at v1-control, so
  1.12's record of V1's red is untouched by it.
- 2026-12-12 · 1.11 · Fourteen probes, one per item A1–A17 a machine can
  see; each judge has synthetic cases run by the gate's self-test. A3,
  A4 and A17 have no outside stand-in (said in their files). A12 counts
  only a screen shown before the game exists. A16 fits V1's best scale
  for the shader strength; 7.3's builder points the shader at one wind.
- 2026-12-12 · 1.11 · A check past its limit fails as `<check>:timeout`,
  which no expected-red line can cover and --record refuses. The gate
  runs non-browser checks beside the browser ones on one preview server:
  22 checks in 3m42s (was 10 in 4m00s).
- 2026-12-12 · 1.11 · A1's red line is "no full quick swarm yet", not a
  proven fault. 1.12 records A1 from a real quick swarm; if V1 has no
  death before level 3 there, the line is dropped and that is written
  here as "V1 does not fail A1".
- 2026-12-12 · 1.4b · Swarm runs repeat: frame pump held until the bot
  starts, virtual clock at zero, 16 sim frames per animation frame
  (--steady), silent audio. Seed 1 and seed 3 each matched to the sim
  frame twice. The bot's barrow door gap is now 40 game s (was ~12).
- 2026-12-12 · 1.11b · The gate runs the tests first and alone (about
  30 s), so V1's timing budgets (ai-herd, ai, physics, skylife) are
  never measured beside the stuck scan. Gate: 22 checks in 3m29s.
- 2026-12-12 · 1.12 · The quick swarm is recorded before the gate's
  record, not after: the A1 probe reads the newest whole quick swarm,
  so recording the gate first would file "no swarm yet" as V1's red.
  Its seed lines (swarm-v1-red.json) are folded into v1-red.json by
  hand, once, the same as the swarm's own --record would.
- 2026-12-12 · 1.12 · V1 does not fail A1: in its recorded quick swarm
  (quick-control-20261212-224302) no run died before level 3. The A1
  probe stays; it judges each build's own newest quick swarm, so main
  runs `pnpm swarm quick` once before its expected red is copied.
- 2026-12-12 · 1.12 · V1's quick swarm: 1 of 5 passed (seed 3). Seeds
  1, 2, 4 and 5 end in the game's own unstuck rescue: wedged at
  (-101,45,-211); wedged at (156,30,-80) and (154,33,-81) on the side
  runs, by the hoards' caches; buried at (36,1,99), seed 5 also dying
  five times. NEXT.md knows none of them. All are V1's, filed under A5
  (the stuck scan finds only (-48,-202)), and go on the work list for
  2.1's A5 order. The bot is not tuned.
- 2026-12-12 · 1.12 · The gate leaves seed lines (swarm:<seed>) to the
  swarm: it runs no swarm, so it drops them when it compares.
- 2026-12-12 · 0.9 · All eight reviews pass their controls. On the
  people-beasts planted pair (windups removed) both reviewers found the
  pair differs in the wolves, from about frame 40, without naming the
  windup: the control asks that the planted change be found where it is,
  and it was. 232 faults filed by bar in docs/look/gates/0.9-FAULTS.md.
  The ledger's State cell reads "open F" (faults filed) or "open N"
  (V1 has none) to keep the table within 80 columns.
- 2026-12-12 · 1.9 · The five set pieces are the five of V2-PLAN 7, the
  door fixtures of kind "set piece": wild herd, stones, host, giant,
  sunrise. A clip starts on its fixture's first frame and is driven by
  the game's own input (input.script, a drag's camera yaw), not keys,
  so a phone's touch prompts stay. 30 fps: two 60 Hz frames a frame.
- 2026-12-12 · 1.9 · An event before the first frame does not count.
  So the stones start at 18.9 h (19.05 woke them in the set-up), the
  herd's stampede runs on camera at 0.5 s, and the Khan starts at 1%
  (at 4% the sabre takes longer than ten seconds). The host's appear
  cue moved between runs (6.2 s, 7.3 s): fast-pump wall-time drift.
- 2026-12-12 · 1.9 · The host clip's event fired at 7.28 s in one run
  and 6.23 s in the next (the other four repeat). Clips are not in the
  gate and both fired inside ten seconds; the ship lane notes it if it
  moves out. Ship 0 waits for 1.12, so the A1 line on main cannot flip
  while ship 0's gate runs.
- 2026-12-12 · lead · Stage 2's first fix-first orders (2.1a A13, 2.1b
  A14) start while 1.10a finishes; ship 1 ships whatever main holds
  then, and its report says which stage-2 orders were already in.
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
- 2026-12-12 · 1.10a · The first load is four gate checks, one a figure of
  7.18 (first-load, -bytes, -memory, -return), sharing one measurement in
  tools/gate/first-load.mjs: V1 fails memory, and one listed check would hide
  a new break in time, bytes or the return.
- 2026-12-12 · 1.10a · Riding is timed from navigation to the first frame
  mounted and in control; the story is moved to V1's horse by the game's own
  debugStep (the load is timed, not ten minutes of chapter one). The opening
  that lands Marat's mare changes `toSaddle`.
- 2026-12-12 · 1.10a · The line: 10 Mbit/s down and up, 40 ms more a request,
  cache and service workers bypassed. MB is 10^6 bytes, on the wire. A load
  stall is a frame gap tied to a fetch landing (or a decode in flight) once
  playing; the machine's own debugStep jump is not counted.
- 2026-12-12 · 1.10a · Page memory is the OS footprint (macOS `footprint`,
  phys_footprint, iOS's measure) of the renderer plus the GPU process's growth
  over a blank page (read once it has drawn one WebGL frame; a blank page
  after the game keeps what the game freed, so it is no base); the script heap
  leaves out textures and is reported only.
- 2026-12-12 · 1.10a · The background: headless Chromium has no hidden tab and
  will not freeze a visible page, so the page is told hidden from outside and
  its main thread stopped 60 s by the debugger. Back to play is by a tap on
  the panel's button: V1's Escape closes its pause panel and opens it again.
- 2026-12-12 · 1.10a · The first load is timed as the gate serves it (vite
  preview, compressed as a host would: V1 is 2.2 MB on the wire, 6.0 MB
  without) and alone, after every other lane (`alone` in gate.mjs): beside the
  stuck scan V1's title read 4.9 s, alone 3.0-3.7 s. So the title is not V1's
  red; uncompressed (tools/media/serve.mjs) it reads 7.1-7.7 s.
- 2026-12-13 · lead · Jake offered to pick between candidates himself.
  The book's rule stands as the default: the two reviewers choose blind
  and nothing waits for Jake. Each candidate set also goes to Jake as
  progress photos; if his pick arrives before the winner is finished,
  his pick wins and is filed as his.
- 2026-12-13 · 1.13 · Ship 1's end proof failed: gate and control pass,
  but the quick swarm on main (93c27a9) passed 0/5 where V1 passed 1;
  seed 3 now wedges at (104,37,-96). Per section 5 the fault is fixed
  on main ahead of other work: no src/ merges (A6 waits) until a
  core-fix lane finds whether the stage-2 merges changed behaviour or
  only the order of random draws. The link still shows stage 0.
- 2026-12-13 · lead · Jake asked whether the hands P and Q exist in the
  engine; they did not (0.6 chose on paper). A look-lane slice draws both
  behind `?hand=p|q` on the corner's cameras and a ride, boards P | Q |
  target (no V1), for the choices page. 0.6's choice stands unless the
  slice or Jake's pick says otherwise.
- 2026-12-13 · Jake · The hand (0.6) is reopened: P won on mockups, and
  a look is chosen on what the engine draws in a playable slice, never
  on painted targets or image-model frames. The P/Q engine slice
  decides it, with Jake's pick. The rule holds for every look choice
  after it: candidates are put in front of the judges as in-engine
  images and video. Targets stay as the aim, not as a candidate.
- 2026-12-13 · Jake · Spend the week's Fable before the weekly limit:
  ending the week at 100% weekly with 80–100% Fable is the aim; reaching
  100% weekly with Fable unspent is waste. At 51% weekly and 33% Fable
  (2.7 days left), lanes the book gives Opus high (machines, core-fix,
  build, feel, instrument, sound, words) go to Fable high while Fable
  lags, and the cap of two Fable sessions at once is lifted to the
  five-session cap. Sonnet lanes stay Sonnet. The lead reads
  `python3 ~/.claude/usage-active.py` at each merge and steers by it.
- 2026-12-13 · 2.1g · The phone tier exists and a phone gets it (A17
  passes), but page memory on the proxy phone stays near 1,000 MB:
  it lives in synthesised sound (59 MB of buffers), geometry, script
  heap and the GPU process's own heaps, none of which a graphics tier
  sets. The first-load-memory line stays red; getting under 600 MB is
  owed to an order on game data and sound (filed for stage 2's end).
- 2026-12-13 · 2.7 · The horse's body is A, built in code (lofted
  rings): the reviewers tied on ranks and faults, and A costs less to
  draw (10,212 against 12,384 triangles). Watch items: the mane's flat
  saw-toothed strips; the near hind thigh swallowing the hock in swing.
  Jake may overrule from the choices page until A is finished.
- 2026-12-13 · 1.13 · Seed 3's new wedge is draw order only (core-fix
  lane): the gait model's pose textures draw 16 random numbers at load
  (three.js ids), so the seeded stream shifts and the run meets V1's
  own snag at (104,37,-96), a slope steeper than the rider can stand on
  with a ghost pinning him; movement code and the bot are unchanged
  and a replay of the same input matches V1 bit for bit. Every fresh
  stream tried on V1 ends in a rescue: seed 3's pass was one stream's
  luck. The hold on src/ merges lifts. Per section 5 the fault is
  fixed on main ahead of other work: order 2.1e (A5, the snags) runs
  now, first, and ship 1 runs again after it. Risk filed: any change
  that draws differently reshuffles every seed, so swarm lines will
  move until the snags are gone.
- 2026-12-12 · 2.7 · The horse's body, first half. Both routes build
  the same horse on one skeleton (`tools/horse/skeleton.json`, 45
  bones as 7.2 lists them, the 45th a rib bone for his breath), a
  Kazakh horse of 1.44 m at the withers, and each ends as a GLB of
  one layout written by `tools/horse/pack.mjs`, so the game loads
  either by one loader and the file does not say which route made it.
- 2026-12-12 · 2.7 · Blender route, approach 1: his masses laid in as
  solids by script (ribcage, shoulder, haunch, neck, jowl, each leg's
  muscles and joints), joined by a voxel remesh, smoothed, cut to the
  triangle count, weighted by Blender's bone heat; hooves, eyes, ears,
  mane and tail are separate crisp shells.
- 2026-12-12 · 2.7 · Code route, approach 1: lofted rings in three.js
  geometry (`tools/horse/code/`): one loft from croup to muzzle, a
  loft a leg whose top spreads into the shoulder or the haunch and
  lies on the trunk, weights worked out from the rings.
- 2026-12-12 · 2.7 · The body takes the gait model's pose as the
  model's footfalls: where each sole is, down or up, and how the hoof
  is turned, with the trunk's bounce, pitch, flex and nod. Each leg
  reaches that by its own joints: the shoulder blade turns and glides
  on the ribs (the hip bone on the croup), the heel leaves the ground
  late in the stance, and no bone lengthens. The gait model is given
  a rig made from the new body's joints.
- 2026-12-12 · 2.7 · Vertex colour is not a colour: red is coat,
  green the points, blue white, alpha the kind (coat, long hair,
  horn, eye, leather, cloth), so one body takes any coat. The boards
  are shot in V1's bay.
- 2026-12-12 · 2.7 · The two candidates are named A and B. The letters
  were dealt at random by `tools/horse/make.mjs --key <file>`; the key
  is outside the repo and nothing in it, or in a candidate's folder,
  file or commit, says which route made which. `?horse=a` or `b` wears
  one (`Steed.wearBody`); without it the game is as it was.
- 2026-12-12 · 2.7 · A hoof just off the ground (under 10 cm) may
  still be rolled over its toe to reach where the model has it, as a
  planted one may: at toe-off the model's foot is behind the leg's
  reach for a few frames, and a real hoof is on its toe then.
- 2026-12-12 · 2.7 · The turntable takes `--variant` (a candidate's
  letter) and `--session`; a body's setup may be awaited. The body
  file `horse-body` seats a stand-in rider on the candidate (the
  player stands at the lens), dressed as the player, in the game's
  riding pose.
- 2026-12-12 · 2.7 · `tests/horse-body.test.ts` holds each candidate
  to the shared skeleton, to 14,000 triangles, and to the walk: every
  leg reaches its footfall and a planted sole stays within 45 mm of
  it (the roll onto the toe moves the sole's middle that much). The
  canter and gallop are not held yet: there the legs fall short by
  up to 16 cm, which is the second half's work.
- 2026-12-12 · 2.9 · The people and the animals, approach 1: each body
  is built in code from lofted rings by a script in `tools/bodies/`
  (the horse's kit, `tools/horse/code/loft.mjs`, on a skeleton of its
  own), written as a GLB of the horse's layout into `public/bodies/`,
  and read by the horse's reader. No mesh is generated. A person keeps
  V1's eighteen joints where V1 has them, so V1's own motion (walk,
  stances, blows, the ride) drives the new body bone for bone, and
  adds a jaw, eyes, lids, a brow, fingers, toes, coat skirts and a
  braid. In the saddle the seat, the feet and the hands are placed,
  not posed: the pelvis on the horse's seat, the boots in the
  stirrups, the hands at the reins' ends, the joints between solved.
  The sheep and the wolf stride by a clock of their own (they are
  not horses: `tests/gait-clock.test.ts` lists it) with feet that
  stay where they land, each leg reaching by its own joints.
- 2026-12-12 · 2.9 · The horse's body lives on an unmerged branch
  (`worktree-agent-a39d8fec879d9cac1`); 338f3c9 of it is merged into
  this lane so riders sit on candidate A. None of its files is
  changed here. Until the horse's tack lands, a rider brings his own
  saddle, stirrups, headstall and reins (`src/actors/tack.ts`), hung
  on the horse's bones from outside.
- 2026-12-12 · 2.9 · Order 2.3's job is not built, so the corner's
  cast stands behind `?cast=corner` (off by default, as `?horse=a`
  is): Marat at the fold, the rider on the far bank, twelve sheep,
  the wolf in his grass, the player in the new rider's body on the
  lent mare. Their minds are 2.3's; here each only does what its
  body must show.
- 2026-12-12 · 2.9 · A person keeps V1's eighteen joints, first and
  in V1's places, so V1's animator moves the new body and the
  player's new body shadows the figure the controller already moves
  (the controller is another lane's). V1's own figure is hidden while
  the new one is worn, except in first person.
- 2026-12-12 · 2.9 · A vertex's colour says what its surface is (its
  alpha: pelt, wool, skin, horn, hair, eye, dyed cloth, leather,
  metal, cloth), and one material lights them all. A loft holds one
  kind only; a second kind is a second loft.
- 2026-12-12 · 2.9 · The mare's ears and head are turned from outside
  her body, on her bones after her own pose (`Cast.heed`), because
  the horse's body is the horse lane's. When that lane gives her a
  heed of her own, this one goes.
- 2026-12-12 · 2.9 · The sheep and the wolf keep a stride clock of
  their own (listed in `tests/gait-clock.test.ts`): the gait model
  is the horse's measures, and a sheep is not a small horse.
- 2026-12-12 · 2.9 · The wolf-and-mare clip uses the game's own
  camera at the player's nearest zoom, held to her off side, with the
  HUD hidden and V1's meadow wolves cleared, in V1's wolf meadow (the
  corner's grass is order 2.2's). Far forms (levels of detail) are
  not built in this order.
