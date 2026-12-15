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
  ~/projects/game-demos/nalati-side/keys/ (outside the repo) until both answers are filed, then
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
- 2026-12-13 · 0.6 reopened · Both hands run in the engine behind
  ?hand=p and ?hand=q (merged; no flag draws as before, shader text
  byte for byte). P vs Q goes to the reviewers by the choosing brief
  on engine boards and rides only (docs/look/gates/0.6b-hand-engine),
  and to Jake on the choices page; his pick overrules theirs.
  Measured: neither adds frame time; Q's ground flickers about six
  times the plain game on a ride, P's about the same.
- 2026-12-13 · 2.12 · The screen is put up as three whole designs,
  each one idea carried across the HUD, the things under the thumb,
  the title and the loading screen, in the game's own UI code
  (src/ui/screen) behind `?layout=1|2|3`; with no `?layout` the game
  keeps V1's HUD and title until one is chosen. 1 Felt: stitched felt
  patches in the corners, a fan of medallions round the strike. 2
  Brass: no plates, hairlines and type, the buttons on the two edges
  with their words beside them. 3 Tack: one leather strap swung from
  the corner with horn toggles, the way on a tag at the foot, the sky
  empty. The styling is the screens' own (three skins in css.ts, one
  painted still drawn in code in still.ts) and takes nothing from
  either hand candidate, so the hand can be re-chosen under it. The
  loading screen is in index.html at first paint and is dressed by
  the layout, so A12 passes with any layout and with none. The quiet
  rule is one test (tools/screen): on an open ride two readouts, and
  nothing the screens draw in the middle third of the long side. The
  controller is not this order's (2.11a): burst, ease, the saddle
  whistle and the stance are bound to V1's nearest verbs in the HUD
  alone. Risk filed: the three are candidates, and the two not chosen
  are to be deleted with the switch when the choice is made.
- 2026-12-13 · 0.6 reopened · The engine choice tied (Codex P, Opus Q,
  one fault each); P wins on cost to draw and is provisional until
  Jake picks. Both reviewers named P's flat vector-fill ground: the
  look loop (2.10) takes it as P's first gap.
- 2026-12-13 · 2.1e · The snags are fixed in the controller, not in the
  watch and not in the bot (core-fix lane; the approach, named before
  its first try). Every wedge in the swarm is one fault: on ground
  steeper than the controller stands on, the push up is refused, the
  way down is refused by the horse's own brink sense, and nothing
  slides, so a held stick goes nowhere with no footing. So: ground too
  steep to stand on slides the body down it, on foot and mounted (7.17
  asks it; 2.2a adds the roll and the cost); the stick cannot push up
  it and no enemy's body holds a sliding rider. The horse looks ahead,
  by his length, for a rise he cannot stand on and a gap under his
  width, and holds as he does at a brink. A trunk never holds a horse
  already inside it. The horse is mounted only where his body fits (the
  burial at (36,1,98) is the death respawn standing him in the camp
  fire's log seat). Judged by the stuck scan, a ride at every snag
  place under the unstuck watch, 7.11's gap test, and a quick swarm
  with no rescue.
- 2026-12-13 · 2.1e · What the snag fix decided (core-fix lane; the
  numbers are in FEEL.md, "A5's fix"). The slide is the controller's
  own, on foot and mounted, wherever the body stands; while it slides
  on the ground nothing presses it down (V1's 3 m/s press jammed a
  sliding body into the trunk below it). Held from below, it slips
  sideways along the slope, then the other way; shut both ways, the
  trunk parts, as trunks part for a wedged horse. No world change was
  needed: the wedges "by the hoards' caches" are steep ground on the
  hoards' route, no cache or prop, and the pocket at (-228, -158) is
  ended by the slide, not by moving its spruce. The horse's capsule
  stays his footing; his length is a chest and a croup ball, narrower
  than his barrel (0.4 against 0.62 m), kept out of walls, rocks and
  rails but not trunks (they part), bodies or ground. He looks ahead
  for walls, rocks and rails only; he holds, without rearing, and a
  narrow thing met square on he bears off round. Rises he cannot stand
  on he refuses; a steep way down short of a brink he takes, sliding.
  A horse asked on and going nowhere, though not holding, counts as
  wedged whatever his step. He is mounted on the nearest ground his
  body fits within 6 m, and called, woken and stood there too. The
  bot is unchanged: nothing it does had to learn a new step.
  `src/core/unstuck.ts` is untouched. One game commit holds the slide,
  the look ahead and the long shape together, since they share the
  mounted step in one file.
- 2026-12-13 · 2.7 · The turntable drew the candidate boards 2.17
  times too wide (aspect 1 on an 874 by 402 frame); the stage is
  fixed and the final boards are true. A and B were stretched alike,
  so the choice stands; "the long face" was partly the stretch. V1's
  old turntable boards stay stretched and are not reshot (never shown).
- 2026-12-13 · 2.7, 2.9 · Two tacks: 2.9 hung stand-in tack and the
  mare's ear turn on the horse from outside (src/actors/tack.ts,
  src/play/cast.ts); 2.7's finished body brings its own tack. 2.9 is
  merged after 2.7 by a reconciling lane that drops the stand-in tack
  for the body's own and keeps the riders' seat IK on it.
- 2026-12-13 · usage · Weekly 67%, Fable 56%, 2.6 days to the reset,
  burning about 5 points an hour: at most two helper lanes at a time
  (Fable), reviewers only when a choice or gate needs them, until the
  burn fits the days left. Critical path first: ship 1, the horse,
  the bodies' reconcile.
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
- 2026-12-12 · 2.7 · Second half. A, the code body, is the game's
  horse and the only one. B, its Blender script, the packer, the
  dealing script and the `?horse` flag are dropped (B's maker is in
  history at `40ce014`). The body is three files that
  `tools/horse/code/build.mjs` writes and the game fetches as it
  starts: `horse.glb`, `horse-mid.glb`, `horse-far.glb`.
- 2026-12-12 · 2.7 · The counts are the files' own, read by
  `tests/horse-body.test.ts`: 14,010, 3,954 and 886 triangles. A
  file's triangles run body, then tack, then reins laid to the
  pommel, and the file says how many of each, so a bare horse draws
  the first run only. The steed draws its reins from the bit to the
  rider's hands itself (near level); herds and the far levels wear
  the laid ones.
- 2026-12-12 · 2.7 · The legs. When blade, glide and hoof roll are
  spent the long bones lengthen, to at most 1.17 of themselves
  (`REACH.stretch`): 7.1's canter and gallop cover more ground in a
  stance than a horse of his height has leg for. This takes back
  "no bone lengthens" of the first half. The most used is 1.107.
- 2026-12-12 · 2.7 · The gait model's rig for this body hangs each
  leg from its top pivot (shoulder blade, hip bone) and its hock is
  put 7 cm out, so its two-bone leg reaches as far as the body's
  three. Without that the model lifted a planted hind foot early at
  the canter on a 15 degree slope, 4 mm short.
- 2026-12-12 · 2.7 · A planted hoof is held by the part of it on the
  ground: the toe while it rolls over the toe, the heel while it
  lands on the heel, else the sole. The test holds that part within
  2 cm (worst 1.9 mm). The motion board follows the toe; `--variant
  sole` follows the sole's middle, which the roll carries forward.
- 2026-12-12 · 2.7 · White and the accent. Blue in the mask is the
  order of a marking (star, blaze, snip, hind sock, fore sock); a
  coat's `white` and the horse's seed set the mark above which white
  shows. The accent is his eye, which catches the sun; the bit is
  dull iron.
- 2026-12-12 · 2.7 · Mane, forelock and tail are one piece each, not
  cards, and have no bones of their own: the mask says how free a
  hair is, root to tip, and the vertex shader streams it by wind,
  speed and the stride. Jaw, ears and ribs are bones and are driven.
- 2026-12-12 · 2.7 · The face is 0.86 of its first length. The first
  half's boards were stretched 2.17 times sideways (the stage kept
  the game camera's aspect of 1 on a frame of 874 by 402), so the
  long face was judged longer than it was. The stage now restores
  the aspect.
- 2026-12-12 · 2.7 · A leg's skin takes the trunk's normal where the
  two skins cross, and its own 6 cm either side, so the crease where
  the two lofts meet does not catch the light. Skin deep in the
  trunk keeps its own normal: a swinging leg brings it out. The
  trunk's rear closes to a point under the dock.
- 2026-12-12 · 2.7 · Grazing, the neck turns down from its root and
  the head opens from it, so the muzzle is at the grass a hand ahead
  of the fore feet. V1's carriage alone left it 0.87 m up on this
  body.
- 2026-12-12 · 2.7 · Herds are instances (`horse-herd.ts`): bones
  come from a table of 32 poses a gait and lead that the gait model
  bakes, looked up by stride phase. A horse whose model plants its
  feet (a rival's, a foe's) is solved within 90 m into a row of the
  herd's own texture, so a rider sits a true back. Sixty horses are
  6 draws with shadows.
- 2026-12-12 · 2.7 · Looked up, a planted hoof is within 30 mm of the
  same hoof solved, and a swinging one within 17 cm at the gallop
  (3 cm at the walk). A pose between two of the table's 32 is their
  blend, which cuts the corner where a hoof lands or lifts; at the
  gallop a planted hoof passes 20 cm between two poses. Left so: a
  horse changes from one to the other only at 90 m.
- 2026-12-12 · 2.7 · V1's `HORSE` spec and its posed shader path
  stay in `quadruped.ts`, drawn by nothing in the game:
  `tests/gait.test.ts` strides V1's rig, and wolves, boars and
  leopards share the file.
- 2026-12-13 · 2.12 · The screen is 2 Brass, provisional: Codex 1>2>3,
  Opus 2>1>3, tied on faults; Brass costs least to draw. Finishing it
  starts with its named fault (whose health is whose in a fight), and
  deletes layouts 1 and 3 with the switch once Jake has had his say.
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
- 2026-12-13 · 2.1e, 2.7 · The two orders passed alone and broke
  together: a Steed cannot be made before the horse's files are read,
  and the mounted body's test and the stuck scan make one under node.
  Approach, named before its first try (core-fix lane): the node side
  reads `public/horse/` from disk once and hands it to the game's own
  loader (`tests/horse-fixture.ts`; the scan's world reads the folder
  of whichever tree it scans, none on the control). The game's code
  has no node path. The new body changed nothing the snag fix
  measured: the scan finds 0 traps and the 39 checks pass. The gate's
  "commit 7ec4cde is not HEAD" was main's head moving under a running
  gate, not a fault: the same check passes on a still tree.
- 2026-12-13 · 2.9, 2.7 · The two tacks are one (reconciling lane;
  approach named before its first try: merge 2.9, make the horse's
  body the thing a rider is placed by, delete the stand-in). The
  body says where its saddle's top, each iron's tread and a seated
  hand's hold on its rein are (`HorseBody.seat`, `stirrup`, `rein`),
  so it is a `Mount` as it stands; `src/actors/tack.ts` is deleted.
  The tread is the iron's mark less the hoop's radius, a number kept
  beside the body's reader and checked against the file's own skin by
  `tests/bodies.test.ts`, so the files are not rebuilt for it. A
  rider standing in the stirrups carries his own hands on from the
  seated hold. The body's reins run to the rider's fists, both to the
  left when the game's rider has his right hand armed, as V1's do.
- 2026-12-13 · 2.9, 2.7 · The mare's heeding is her body's own
  (`HorseBody.attend`), as 2.9 said it would be once the body could:
  it has ear and neck bones, and turned from outside her reins left a
  bit that had moved. 2.9's numbers are kept. Its ear flick back to
  the rider is not: the body's own idle flick stands in for it. Her
  head eases back along the bearing it last had; 2.9's snapped.
- 2026-12-13 · 2.9, 2.7 · Reshot on the finished horse: the riders'
  boards (rider, rider/stand, far-rider, far-rider/stand) and the
  wolf-and-mare clip, by the same tools at the same distances, gaits
  and lengths. Marat, the sheep, the wolf and the rider on foot have
  no horse in them and are not reshot.
- 2026-12-13 · 2.2 · The corner's ground. Approach, named before its
  first try (build lane): the ford, its ramps and the fold are data
  in `src/world/layout.ts` (`FORD`, `DROVE`, `FOLD`, `WOLF_GRASS`),
  and the land is cut in the zone's bake after the roads are, on the
  2 m grid every reader already shares (the mesh, the physics, the
  water's depth, the scan, the sites sheet). The ramps are straight
  grades between the land's own heights at their ends. The ford's bed
  is raised under the two channels and the bars' edges are cut back
  to the same grade, so the bars stay bars. The fold is hurdles in
  `src/world/props.ts`, built last so no V1 prop's tone or place
  moves. The tall grass is a patch in the surface the grass, the
  player's hiding and the flora already read.
- 2026-12-13 · 2.2 · The ramps run from the ford's bed, with no
  landing on a bar. The first cut stood each ramp on a dry bar and
  left one in three on the north ramp's flank: from the bed (-7.9) to
  the gate (-2.3) is 5.6 m of rise in 26 m, so one in four holds only
  if the whole run is ramp. Each ramp is one straight grade from the
  bed to the land's own height at its top, about one in 4.9, and no
  ground on the way is left steeper than one in 4.4 (`FORD.grade`).
  The bar between the two channels is kept, low. The water over the
  ten metres is 0.28 m at its deepest.
- 2026-12-13 · 2.2 · The north ramp ends on the River Road at the
  gate, so it regrades the road's last twenty metres up to the bend.
  That climb was V1's, up to 52% over 11 m; it is now up to 41% over
  5 m (`docs/look/sites.md`). The gate's sill falls 0.2 m from its
  east post to its west. The control's mounted ride
  (`tools/replay/rides/river-road.json`) goes faster up the gentler
  climb and is up to 1.5 m off its recorded places from 13 s on (it
  was 0.005 m off on the tree before; its events already differed on
  V2). The gate's notice check rides it and passes. Leaving the road
  as V1 cut it and still reaching the gate under one in four needs a
  ramp with a bend in it; that was not tried.
- 2026-12-13 · 2.2 · The fold. The gate is at the road's own bend
  point (-5, 142), three metres clear between two posts, facing along
  the road. The road is 5.2 m wide, so each wing's last metre or two
  stands on the road's edge; by its track the control's ride, which
  keeps east of the road's middle, now meets the east wing and is
  turned through the gate. The west wing is turned 50 degrees out, to
  the ramp; the east 25, just clear of the road from the bridge. The
  gate's leaf is two hurdles stood open against the west wing and is
  not solid: a leaf that shuts is the job's (2.3). The pen is a ring
  of hurdles at (7, 140), five metres in radius, its mouth 2.4 m wide
  to the west. Posts, wings and pen are solid.
- 2026-12-13 · 2.2 · The cast's places (`SITES`, corner-cast.ts).
  The flock starts round (-14, 219), on dry turf above the south
  ramp; it stood at (2, 206), on the road. Marat stands by the
  gate's east post, between the gate and the pen. The far rider is at
  (18, 169.6), two metres east of the sheet's (16, 170), on gentler
  shingle (11.6 degrees against 16.7), two metres from the water and
  in view from the start. The wolf lies at the middle of his grass.
  A sheep's body is `SHEEP_BODY`: a capsule 0.3 by 0.8 m, a step of
  0.25 m, V1's slope for a sheep, wading to 0.35 m. The test walks
  that body from the flock to the gate; the job's flock takes its
  numbers from there.
- 2026-12-13 · 2.2 · No poplar stands within 3.5 m, and no boulder
  within 2 m, of the drove way, the wings, the pen or the wolf's
  grass (`nearCorner`). Flora is placed by hash, so no other tree
  moved; two poplars now stand where the cut made room for them, at
  (-18.4, 148.4) and (-9.0, 207.4), off the way. The world's stamp
  changed with the land: a save from before wakes at the camp fire
  (docs/SAVES.md).
- 2026-12-13 · 2.2 · The five targets are not made again. They are
  paintings a Codex worker's built-in image generator made over V1's
  frames (`docs/look/corner/targets/REPORT.md`), a tool this lane
  cannot run, and it starts no agents. The cameras are pinned again:
  anchor B stands 0.84 m lower, on the ramp, and C moved 3 cm, so
  B1's target was painted from the old, higher eye. The photos are in
  `docs/look/corner-ground/` (plain, hand-p, cast, and two boards).
  The sites sheet's two ford routes follow the drove way.
- 2026-12-13 · 2.2 · Owed and not run by this lane: the quick swarm
  the book asks of an order that changes solid ground.
- 2026-12-13 · 2.2 · The corner's targets are not remade with the cut
  ground: they were paintings made over V1 frames by a Codex worker's
  image tool. Cameras are re-pinned; anchor B stands 0.84 m lower, so
  B1's target is from the old eye. Its remake is owed to the first
  round of the look loop (2.10), by the same means as 0.6.
- 2026-12-13 · 2.3 · The job, rough. Approach, named before its
  first try (build lane): three modules with no three.js in them,
  run under node by the tests. `src/game/notice.ts` is 7.6's one
  service (distance, cover, wind, noise, light; 0 to 1 a pair).
  `src/game/pressure.ts` is 7.4's field (sources, the shoulder,
  flocking, panic, the gate) and reads only the service to know who
  presses. `src/game/drive.ts` is 7.14's drive: a named set, a gate,
  a count that passes, with the beat's start kept for the retry. The
  corner's job (`src/play/corner-job.ts`) is the field on the solid
  ground of 2.2, with a sheep's body (`SHEEP_BODY`) on the game's own
  character controller, and it takes over the minds of the cast of
  2.9. The order says V1's bodies; the corner's new bodies are merged
  and drawn, so the job uses those. It is reached by a door fixture
  (`corner-job`) through `Game.startJob`, and by nothing else: with
  no fixture the game is main's.
- 2026-12-13 · 2.3 · How 7.4 was read. "Grows by an eighth per m/s"
  is the speed the source is coming on at (toward the animal), not
  its ground speed: a rider going by adds nothing. The shoulder is a
  say in her turning, not the way of the push: a source within 0.5
  rad of dead behind turns her not at all, the say rises to full at
  the shoulder, and she leans (0.9) to the heading of a source coming
  on behind. Pushes straight away from the rider alone sent a driven
  flock off his line (32 m in 90 s on the first tries). An animal
  with no neighbour within 12 m is out of touch and stands. The first
  to notice a wolf inside his reach breaks, and one beside her if she
  is within 0.5 m of that distance; her alarm tells the rest within
  40 m, who give ground without the fright. A wolf's scent is 10 m in
  still air, so one lying 20 m off is unnoticed under any wind.
- 2026-12-13 · 2.3 · Four things 7.4 does not ask for, added because
  the job could not be done on the real ground without them (a
  careful bot got 0 to 9 through in 480 s). The flock knows the way
  home: a pressed ewe within 16 m of it leans along it (0.8) beside
  what the rider turns her (`Field.way`, `WAY_HOME`; not set in 7.4's
  four tests). A ewe takes water only at the ford, and neither takes
  the bridge nor goes under its deck (one wedged under its north
  end). The flock stands 20 s before the beat, to close up from the
  cast's spots of 2.9, which are wider than a flock stands. The beat
  starts on the road at (2, 228), 18 m from the flock: at (-2, 226)
  the nearest ewe was inside the mare's nine metres.
- 2026-12-13 · 2.3 · The lent mare's nose for wolf is 2.2 times a
  horse's (`JOB.mareNose`). Test 4 of 7.4 pins a horse's nose for a
  man, and test 3 a wolf's scent under 12.5 m; with those alone the
  mare, behind the flock, heeded him 0.9 s after he showed. Now her
  ears go to him 5 to 6 s before he shows from the south, and about
  50 s before from the fold. It is still the one service: only her
  senses differ.
- 2026-12-13 · 2.3 · The drive passes at nine and goes on counting
  to twelve. It fails at 480 s, or when more than three are lost (150
  m from the gate); then the beat begins again as it was: the field,
  the wolf, and the rider on the mare at the start. It is paid once,
  and the pay is a banner only: no flag, no reward, nothing in the
  save. Order 4.2 makes it chapter 1's step. The wolf takes no
  sheep: he shows, looks four seconds and goes. A ewe that crosses
  the gate still in her fright is counted panicked; nothing reads
  that count yet.
- 2026-12-13 · 2.3 · The mare is lent: while a job is on, the rider
  can sit her, the HUD names no horse, and the prompt reads "Mount
  Marat's mare". The job uses the game's own steed as her body, as
  the cast of 2.9 does. Words written by the build lane and owed to
  the words lane: the tracker's "Work", "Marat's flock", "Bring the
  flock through the gate of the fold", "The flock is in the fold";
  the banners "Work done", "The light is going", "The flock is
  scattered", "Begin again".
- 2026-12-13 · 2.3 · The bot's two approaches. `south`: from the
  beat's start on the south bank. `fold`: over the bridge to the
  fold's gate first, then back over the ford to come up behind the
  flock. Its herding is `tools/job/herder.js`, the same file under
  node (`tests/corner-job.test.ts`, a rider with no horse) and in the
  browser (`tools/job/job.mjs`, the lent mare by the game's stick).
  It leaves a stray that has not come 2 m nearer in 40 s. The same
  seed gave the same result twice in the browser, with the mare's
  heed a frame or two apart: the cast's bodies load by a dynamic
  import, so the run is not frame-exact.
- 2026-12-13 · 2.3 · Not done by this order: V1's own wildlife and
  enemies near the corner are not cleared when the job begins; the
  job has no sound; and the other 53 door fixtures were not verified
  again one by one (the gate's checks ran).
- 2026-12-13 · 2.3 · The clip `docs/look/job/drive.mp4` is four
  cuts from one ride of 86 s (`node tools/job/job.mjs --clip`, south,
  seed 2, build cfc2dbc): the flock in the ford, the one that breaks
  away, her return, the gate. The camera is the game's own, held
  behind the mare; the HUD is on, so the tracker's count is in the
  picture. The wolf is not in it: he stands west of the frame when
  she breaks. Seen in it and not mended here: a driven flock closes
  into a rank abreast of the rider.
- 2026-12-13 · usage · Jake overrules the throttle: "do not take fewer
  turns to fit in the week; keep going until 100%". Back to full rate,
  up to five sessions besides the lead, Fable for Opus-tier lanes.
- 2026-12-13 · lanes · Jake: at most 2 Fable helpers and 5 helpers in
  all (1 Fable + 4 Opus, or 2 Fable + 3 Opus). Five Fable lanes had
  been started; 2.8, 2.11 and 2.12 (no commits yet) were stopped and
  started again on Opus. Fable keeps 2.5/2.6 and 2.10.
- 2026-12-13 · 2.7 · Jake approves horse A ("Horse A approved"): the
  provisional choice is final, and B's maker stays only in history.
- 2026-12-13 · 1.10a, 7.18 · Jake: the page memory cap is 1,200 MB,
  not 600 MB ("iPhone 17 Pro allows up to 2 GB and iPhone 13 up to
  1.5 GB"). The check's budget, its self-test and the book's line are
  changed; the game measures about 1,000-1,045 MB, so the
  first-load-memory line leaves expected-red.json. 2.1g's "owed order
  on game data and sound" is no longer owed.
- 2026-12-13 · 2.12 · Jake keeps 2 Brass ("Keep 2 brass"): final.
  Layouts 1 and 3 and the `?layout` switch are deleted in the finishing
  order now running.
- 2026-12-13 · 0.6 · Jake: "Let's go with style P, put all the effort
  into that." P is final. The look lane makes P the default and deletes
  Q and the `?hand` switch; the look loop runs on P with no limit but
  the book's clock.
- 2026-12-13 · lanes · Jake: no worktrees unless for a specific
  reason; helpers work on main together and commit only their own
  files with `git commit -- <paths>`. The helper worktrees are merged
  and removed; .control/ (V1's control) stays.
- 2026-12-13 · 2.5 · The approach. The horse carries what he holds
  (`Steed.holding`, `cap`, `reach`); the rider's body reads three
  asks each frame in `Player.moveMounted`: the stick's rim, the
  burst and the ease. Two new buttons, `burst` and `ease`, are bound
  on keys, on a pad, on V1's HUD and on the three screens. The rule
  is tested under node on the real Input, Player and Steed
  (`tests/line-gait.test.ts`); the order's four replays are rides
  of device input recorded by the replay tool and read frame by
  frame by `tools/replay/line-gait.mjs`.
- 2026-12-13 · 2.5 · How the plan's words were read. The rim asks
  for the gallop once each time the thumb comes to it; he then
  holds it at any tilt while a line is given. A thumb lifted for
  0.4 s loses nothing; let go for longer, the reins are slack: he
  holds nothing and stands, as V1's horse does. The plan says
  "until you ease him back"; letting the stick go was kept as a
  second way down because a phone's stick floats and a horse that
  runs on with no thumb on him in 500 m is a fault. The burst under
  the gallop asks for the gallop and costs nothing; at the gallop
  it is the surge and his wind pays. So keys and a pad, which have
  no rim, reach the free gallop by the same button, and one rule
  holds on all three.
- 2026-12-13 · 2.5 · Ease, below the gallop. Out of the gallop he
  comes to a canter wherever the relaxed thumb lies, and that tilt
  is a canter's from then on (`reach`, never under 0.3), so the
  thumb drawn in from there slows him and one ease is one gait.
  Each ease after that caps him a gait lower: trot, walk, stand.
  The cap and the reach last until the stick is let go, the rim or
  the burst. On keys that gives W a trot and a walk, which V1's
  keys never had. Ease held at a stand as "get down" (7.16) is not
  built here; getting down is still V1's key.
- 2026-12-13 · 2.5 · The mare. `Steed.gallops` is false while she
  is lent (a job on and no horse owned). The rim and the burst ask
  her nothing, no wind is spent, and the burst's place is dim.
- 2026-12-13 · 2.5 · The pad. V1 has none; this order reads the
  first pad's left stick as the line (its edge is a canter, not the
  rim) and A and B as burst and ease in the saddle, jump and dodge
  on foot. The right stick and the rest of 7.16's table are order
  2.11a's. No pad was to hand: the pad is proven by the node test
  alone, with a pad object as the browser hands one over.
- 2026-12-13 · 2.5 · V1's HUD. In the saddle the dodge's place is
  the ease (its sign changes) and a burst place is added left of
  it; on foot both are as V1 had them. The three screens' burst
  and ease press the real verbs; the burst's place is lit while he
  holds the gallop. The desktop bar of the three screens gains
  "Ctrl Ease".
- 2026-12-13 · 2.5 · Shift and Ctrl press two things each (run and
  burst, dodge and ease). The body takes the one that is his now.
  V1's keys are kept: Space still jumps the horse, E gets down.
- 2026-12-13 · 2.5 · The bot. It asked for the gallop by holding
  sprint and got a canter by letting go. Now it taps ease when it
  stops asking (`tools/bot/bot.js` applyCtl); by thumbs the ease
  is the dodge's place. The media kit's scripts that hold sprint
  still get the gallop, since a held sprint is the rim.
- 2026-12-13 · 2.5 · Not done by this order: the burst has no
  sound and no sign on the horse's body; V1's races and the courier
  ride were timed for a rationed gallop and are easier now (their
  orders retime them); `Steed.winded` now only says his wind is
  short of one burst.
- 2026-12-13 · 2.6 · The approach. The riding camera is the rig's
  own third-person pose with the rider up (`src/core/camera.ts`,
  `RIDE`): the boom and the lens follow his speed, the rise is set
  so the horse's middle sits at a fixed height of a portrait frame,
  and with the look thumb at rest the lens is carried round behind
  his heading and a little ahead of it into a turn, which puts it on
  the outside. With a bow or a javelin in hand in the saddle the rig
  takes a second pose, close over the right shoulder, in place of
  first person. The check is a probe in the running game
  (`node tools/camera/ride.mjs`) on a horse that gallops and a rider
  given a bow, and the lens assert put over the job bot's ride
  (`node tools/job/job.mjs --lens`).
- 2026-12-13 · 2.6 · The stick is still read against `rig.yaw`,
  which drifts behind his heading as V1's does (same rate, same
  wait) while the thumb gives a line, so the turning he answers
  with is V1's. Only the picture (`rig.view`) is carried further
  round. In a turn the picture therefore leads the frame the stick
  is read in, by his turn rate times about a second at most: stick
  straight up straightens him a little wide of where the picture
  points. One yaw for both would put the lens outside only by
  making a lean of the thumb turn him three times as hard as V1's;
  that was not taken. When the thumb gives no line the frame is
  brought round to the picture, and when the look thumb is touched
  the frame is the picture from that frame on, so a push from rest
  and a look by hand both go where the picture points. The
  reviewers judge the turn by hand at gate 1.
- 2026-12-13 · 2.6 · "A herd pulls the camera wide": the flock of
  the corner's job does, when it is ahead of the rider. V1's wild
  herd is not wired to it; the herd at a run is a later order's.
- 2026-12-13 · 2.6 · Over the shoulder is in the saddle only. On
  foot a bow or a javelin is first person still, as V1 has it; P5's
  orders decide that view. The arrow leaves from the rider's eye
  toward what the mark in the middle of the frame is on.
- 2026-12-13 · 2.6 · "The lower third" is where the middle of his
  trunk is drawn (0.73 of the way down, by his own bones), not his
  whole body: his head and the rider stand above it. "Low behind at
  a walk" is 5.3 m back and 2.7 m up; nearer than that his hind
  feet leave the bottom of an upright picture. The lens looks
  level, so the land's line is at the picture's middle and the sky
  has the top half over flat ground; under a slope it has less.
- 2026-12-13 · 2.6 · The boom is now cast along its own line (the
  pivot to where the lens will be) for rock and walls. V1 cast it
  straight back and then moved the lens up and aside unchecked. On
  foot the lens stands where V1's stood whenever nothing is in the
  way. Squeezed in on the horse, the lens goes over the rider's
  head (3.1 m up) and does not enter him.
- 2026-12-13 · 2.6 · The HUD's aiming look (the mark, Loose and
  Steady) now also shows over the shoulder. The minimap and the
  bearing of a blow turn with the picture, the sound's ear too. The
  rider's head turns where the picture looks, into a turn.
- 2026-12-13 · 2.6 · A burst opens the lens by its speed and a
  4 degree kick. The camera is not told of the burst otherwise.
- 2026-12-13 · 2.6 · The job's bot is steered against the frame, and
  the frame now comes round to the picture when the bot's stick is
  slack, so its rides differ a little from 2.5's (both approaches
  pass). `--lens` leaves the pitch and the boom to the game; the
  job's clip still sets its own (-0.3, 1.5), as it was filmed.
- 2026-12-13 · 2.6 · The four line-and-gait rides were recorded
  again on this camera. Their positions had not moved (0.000 m),
  but a blow in passing came out two points lighter: under ?media
  what is drawn spends the seeded dice, so a new picture shifts
  them. Enemies are now kept out of those rides (the scripts stop
  the spawn scan), as they are out of the camera probe. The gate's
  two recorded rides (first-minute, river-road) play back the same
  as before and were not touched.
- 2026-12-13 · 2.6 · Not done by this order: the wide screen is set
  by eye, not measured; the rider's drawn bow is hard to see from
  behind him (his body's draw is V1's, made for first person: P5's
  orders); the wild herd does not open the camera; the camera does
  not look ahead down a slope or lift over a rise.
- 2026-12-13 · 2.6 · From the saddle the shot is zeroed on what the
  mark is on: the ground or a thing within forty metres down the
  lens's line, else forty metres as V1 has it. The lens stands
  half a metre to one side of him, so V1's fixed forty would have
  put a near shot wide of the mark.
- 2026-12-13 · 2.12 · Jake keeps 2 Brass ("Keep 2 brass"). Felt, Tack
  and the `?layout` switch are deleted, and with them V1's HUD
  (`Hud` in `src/ui/hud.ts`, `src/ui/style.ts`) and V1's title
  markup: nothing reads them any more (the gate's checks read the
  game, not V1's HUD; the bot reads `hud.el.prompt` and `hud.el.map`,
  which the quiet HUD has). V1's own screens are still seen on the
  control (`.control/dist`) and in `docs/look/screen/v1`.
- 2026-12-13 · 2.12 · The approach for Brass's named fault (the
  rider's own health read as the enemy's): whose health is whose is
  said twice, by place and by word. The enemy keeps the top centre
  with its name; the rider's health leaves it in a fight and goes
  where the rider's own things are, named with V1's words ("Rider of
  Aq Bulaq", `src/ui/hud.ts`) and his numbers as V1 writes them
  ("56 / 100"): low on the left above the stick on a phone upright,
  the top left corner on its side (the way's place, which a fight
  clears), above the bar on a desktop. A test in the screens' replay
  reads both plates in every fight and fails when either is unnamed
  or the two stand together. Then the polish, by eye on the three
  views and at an iPhone's insets.
- 2026-12-13 · 2.11 · Approach A for the corner's sound, named before
  its first try: all of it made in code, on V1's synth and engine, no
  recorded file. Nobody can hear a recording to choose it, CLAP is not
  installed to score one, and a decoded recording costs page memory
  the same per second as a synthesised buffer (DECISIONS 2.1g's 59 MB).
  So no file is added, none is credited and 7.12's sound line is not
  exercised. Each hoof is played from the gait model's own footfall
  event (Steed.onFootfall), at that foot, on the ground under that foot
  (grass, gravel, road, the ford's water, the bridge's boards), shaped
  by the gait at play time, so twenty gait-and-ground pairs cost five
  buffers and one new recipe (gravel). The dombra's part is played on
  footfalls while he is ridden, from note buffers the score already
  has. A warning is a play call that names its warning; the same call
  puts its seen twin on screen, a mark at the edge toward its source.
  A recorder outside the game logs every call of a ride frame by frame,
  and the engine renders that log offline for a clip with sound.
- 2026-12-13 · faces · Approach 1 for the people's faces (Jake: "faces
  are absolute trash"): the head and neck are one surface, a signed
  distance field written in code (skull, brow, cheekbones, nose, lips,
  jaw, chin, sockets, hair, beard, folds) sampled along rays from the
  neck's axis and the skull's middle into one grid, its normals the
  field's own gradient (no facets, no seam at the neck), its creases
  darkened by the field's own occlusion. Eyes, lids that blink, ears
  and the mouth's inside are separate parts; the lids are cut to the
  skin they continue. Hats are fitted to the skull by the same field.
  Expressions are bones (two brows, two mouth corners, the lid, the
  jaw). No mesh is read from anywhere. Boards under `?hand=p`.
- 2026-12-13 · 2.12 · At a phone's insets (checked at an iPhone 16 Pro's,
  `--safe`), the insets eat the thumb table's own margin before they
  lift it: the table is laid out in px from the insets `relayout`
  measures through env(), so the gait's word ends on the inset's edge.
  Upright, the column over the strike is then drawn a little smaller
  (0.935 at a 34 px foot) when it would reach the middle third. On its
  side, the outer button on the foot rises 14 px and its word stands
  over it, so no word reaches the middle third when 62 px side insets
  move the arc in. The plates' left edges take max(inset, margin), and
  a phone's fight plate is 170 px wide (the enemy's line 32% on its
  side), so the two stand 65 px apart at the insets.
- 2026-12-13 · 2.12 · The polish: the loading screen's picture and
  caption are one group, centred upright in what the insets leave; the
  title's rule stops short of the rider (48 px from the middle on a
  phone on its side, 90 px on a desktop); the bare loading screen in
  index.html, the page's colour, theme-color and the manifest wear
  Brass's indigo (#131935) with the name in brass capitals.
- 2026-12-13 · 2.12 · Left as it is: upright, the rider's fight plate
  (low left, above the stick) can cross the rider's body when the lens
  stands to his side. Lower would put it under the left thumb, and the
  top would put it beside the enemy's. Gate 1's reviewers may judge it.
- 2026-12-13 · 2.10 · The look loop's rounds are filed in
  `docs/look/corner-loop/` (its README says how a round is made; a
  round is a board, the other hours, the phone frames and the gap
  list). Each round's gap list is written by a fresh Codex process
  (`codex exec`, gpt-6.2-astra) from `BRIEF.md` there, which is its
  whole task: it sees the captures, the targets, the hand's page and
  the last list, and nothing of what the lane built. A1's target was
  made again from the hand's capture (the drove road was not in V1's
  frame); C1 and D1 keep theirs.
- 2026-12-13 · 2.10 · Round 1's list has 22 items. The approaches,
  named before their first tries. Water (W1): three flat values in the
  water's own fragment (jade, the bar seen through, the low sky), the
  edge between two values moved by dabs that lie along the flow and
  travel with it; glints from the round dabs, bunched; a pale line at
  the waterline from the depth's own screen derivative; the wet band in
  the ground's fragment, by height above the river over the bank's
  slope. No screen pass and no depth read. Stones (S1): a second tile
  made in code (a stone's number and its domed height), read twice,
  here and a little toward the sun, in the ground's fragment (bible
  4.3), at two sizes; no meshes. Grass (G1): the same instanced blades,
  reshaped in the vertex shader (a leaf's outline, an arc), the wind as
  the lean, a clump's blades rooted in a ring so they fan, values laid
  blade by blade; seed heads on the flowers' quads. Crowns (T1): lobes
  set off from the trunk in the trees' own geometry. The far range
  (R1): gullies and shoulders in the far mesh's own heights.
- 2026-12-13 · 2.10 · `pnpm gate` could not be run by this lane after
  33bdf91: a gate hangs in its own self-test
  (`tools/gate/self-test.mjs:57` starts child gates without
  `--self-test`, and each waits on the lock its parent holds,
  `tools/gate/gate.mjs:89`). Not the look lane's files; left as found
  and reported. Until it runs, the lane's commits are checked by the
  tests, the type check of its own files, a build and a shoot with no
  page error, and say so.
- 2026-12-13 · 2.11 · The corner's sound, done by approach A (no
  second approach was needed). Each hoof is played from its own
  footfall (`tests/corner-sound.test.ts` 6 of 6; in the running game,
  `node tools/sound/sound.mjs`, the job by the fold over the bridge,
  seed 2: 425 footfalls, each heard on its own frame at that foot, on
  grass, gravel, road, the boards and the ford; 9 of 9 checks). The
  dombra is the ridden horse's in the day's, dusk's, night's and the
  camp's music only; the gallop's own tune is pulled to his first foot
  instead, and a fight, a boss, the storm, the barrow, the title and
  the win keep theirs. The mare blows 1 s after her ears go to the
  wolf (0.98 s measured), and not again for 20 s; the wolf growls as
  he stands; a breakaway ewe cries. A warning outranks every voice and
  is never the one stolen. The listening check hears all 171 sounds.
- 2026-12-13 · 2.11 · The clip with sound is made, not recorded: a
  recorder outside the game logs every call on the audio engine frame
  by frame, and the listening page renders each cut's log on an
  OfflineAudioContext with the game's own engine, four seconds of run-in
  first (`src/audio/ride.ts`). The clip is brought up as one by 15.3 dB
  to a -3 dBFS peak: the game's mix peaks near -18 dBFS in the corner,
  and in it the wind and the river lie as a steady bed a few dB under
  the hooves. Left as is for gate 1's reviewers to judge by ear;
  `docs/look/sound/corner.mp4`.
- 2026-12-13 · 2.11 · Memory, measured, not estimated: the corner's own
  sounds (five grounds' hooves, snort, growl, bleat, the flock's
  wading) take 2.00 MB on a phone with every variant rendered at
  48 kHz; the new gravel 0.08 MB (0.17 MB was written before it was
  measured). The dombra's part adds no buffer. The engine held
  16.6 MB in all over the clip's cuts, inside its 64 MB budget.
- 2026-12-13 · 2.11 · `pnpm gate` gave no verdict on this lane's work.
  The first run (before 33bdf91 reached it) lost its preview port
  26186 to another gate, and every browser check failed to connect;
  the second waited behind gate pid 77031, which is held by the
  self-test deadlock the 2.10 lane reported
  (`tools/gate/self-test.mjs:57`, `tools/gate/gate.mjs:89`). It was
  stopped. Checked instead: the listening check (171 of 171), the
  browser test, the type check of this lane's files, and 30 of 31
  tests (the one failing, `tests/horse-walks.test.ts`, is another
  lane's untracked work).
- 2026-12-13 · 2.8 · The lead's provisional cut, which Jake may
  overrule: of the plan's routes for the horse's motion, the bake-off
  tries only two. Route C uses captured or hand-keyed gaits from a
  free, openly licensed library, retargeted to Horse A. Route E reads
  motion from film: Muybridge's public domain plates are traced into
  joint angles frame by frame and fitted to Horse A. The walk comes
  first. Canter, turn and stop wait for the run-off, and the other
  gaits after it.
- 2026-12-13 · 2.8 · Route C's source is Quaternius's "Horse" (CC0),
  its `Walk` clip, the best of the free libraries in
  `docs/look/sourcing/horse-motion.md`. One stride of its joints is
  read off its own skeleton (`tools/horse/motion/library.mjs`). It has
  no pastern, so the hoof's turn is its lower bone's. It is scaled
  0.597 m a unit, by the knee's and hock's heights against ours. Its
  in-place walk slides its feet a little, so its stride reads 2.07 m.
  Only the place along the swing is taken, so the slide does not
  reach the game.
- 2026-12-13 · 2.8 · Route E is plate 574 (a horse walking free, 24
  frames side-on), traced by hand. The pose model was tried first:
  ViTPose++ base with AP-10K's keypoints. It lost or doubled the far
  legs, as the plan warned, so its points were not used. Each point
  (withers, croup, poll, nose; each leg's knee or hock, fetlock and
  toe) was set by eye on frames enlarged 1.5 times with a pixel grid.
  The plate is a little under one stride (a stride is 29 frames by
  the fit). The walk is taken as the same on both sides half a stride
  apart, so the two sides fill one stride between them. Each curve is
  smoothed to six harmonics of the stride, and the trunk's to its
  second, fourth and sixth. The elbow and stifle are hidden under the
  skin: each is placed once and carried with the back. The hoof's
  turn is the fetlock-to-toe line. The sole's middle is carried on
  the hoof from where it lies when planted.
- 2026-12-13 · 2.8 · One fitting for both routes
  (`tools/horse/motion/fit.mjs`), into a new hook of the gait model
  (`GaitSource`; `setGaitSource`):
  - The table's footfalls and duty stay 7.1's. The source's trunk is
    slid, piece by piece, so its four footfalls fall on the table's.
  - Each swing is taken in its own time, with the source's body travel
    put back.
  - The hoof's turn is counted from mid-stance and brought flat over
    the last third of the swing.
  - The fold is counted past its mean at lift-off and landing. The
    body takes it in place of its own fold rule (knee by the hoof's
    turn, hock by the lift).
  - A foot is down while its lowest point is within 4 cm of the
    ground, and the stance is the longest such run. At lift-off, a
    sole already raised because its hoof rolled over the toe keeps
    that height.
  - The trunk's flex stays 0. The neck's swing is given as the nod
    (V1's neck takes 1.4 of it).
  Without `?walk=` the game is as it was.
- 2026-12-13 · 2.8 · The candidates are named by number only. `?walk=1`
  and `?walk=2` read `public/horse/walk-1.json` and `walk-2.json`.
  `make.mjs` dealt the numbers at random. The key is kept outside the
  repo, in `nalati-side/keys/2.8-horse-walk.json`. `make.mjs --check`
  compares the two files as a set, so the test runs without the key
  and does not tell which is which.
- 2026-12-13 · 2.8 · The clips' lens:
  - Both clips are shot on the dirt track at (160, 0), where tall
    grass does not hide the hooves (the open lane at (100, 0) does),
    at 10:30 on a clear day.
  - Side-on: 8 m off his left side, at 1.1 m, with a 28 degree field
    of view, landscape. The camera's aspect is held to the page, so
    he is not stretched as 2.7's first boards were.
  - Three-quarter: the riding camera itself, carried 135 degrees round
    him to his front right after it has updated, portrait. Turning the
    rig's yaw instead turned the horse too, because the stick is read
    in the camera's frame.
  - The HUD is hidden.
- 2026-12-13 · 2.8 · Walk reviewers split (Opus 1>2, Codex 2>1); the
  tie rule does not separate them. The lead takes 1, route C (the free
  motion library), provisionally: its faults are fixes within the route
  and the library carries every gait, where film needs a traced plate
  per gait. The run-off is dropped (the same two routes again). Fixes:
  a level croup, more fold in the swing. Jake can overrule.
- 2026-12-13 · 2.8 · Jake: "walk 1 is fine but ... the way the legs
  move and the muscles pop and bounce around it needs a lot of polish
  to be a smooth animation without leg or muscle or bone deformation."
  Walk 1 (route C) is final. Deformation polish comes first, measured
  (stretch, joint volume, vertex jerk per region), before the other gaits.
- 2026-12-13 · faces · How the head is built (tools/bodies/head.mjs),
  for the rider, Marat and the far-bank rider:
  - The skin is sampled by rays, not level slices: rows look out from
    the skull's middle over the crown, lean down the face, and turn
    under the jaw, so the chin, the nose's underside and the crown get
    rows of their own. The mouth's row is bent onto the parting and cut
    there: its upper edge goes with the head, its lower with the jaw.
  - The eye's opening is not carved. The grid's skin is sunk behind the
    ball there, and a ring of skin on the shut-lid field lies over it;
    its inner edge is the lash line. A lid shuts by turning that ring
    about the line through both eyes.
  - An eye's corners are told in millimetres from its middle and stop
    where the skin leaves the ball. Told as angles, Marat's inner
    corners landed on his nose and drew a line across the bridge.
  - Scalp hair and brow edges are painted as skin kind in hair's colour.
    Kinds are not blended inside a triangle: skin (0.7) to hair (0.5)
    would pass through horn (0.6) in the shader's bands.
  - The scalp under the hair is cut out, to keep a body under 14,000
    triangles (13,169 to 13,377 now).
  - The old `face` numbers in LOOKS are gone; a face is a row of FACES
    in head.mjs. The single `brow` bone is now `browL` and `browR`, and
    `lidLow`, `cornerL`, `cornerR` are new. V1's eighteen are untouched.
- 2026-12-13 · faces · The face boards (tools/bodies/faces.mjs,
  docs/look/faces/) use the talk camera's lens, 30 degrees, for every
  shot, on the turntable's stage. The talk shot is staged from the talk
  camera's own numbers; it is not a conversation, because the game has
  none with the rider or the far-bank rider.
- 2026-12-13 · faces · A person has a mood (calm, warm, stern, worried)
  and lids that can be held shut, through the cast (`mood`, `shut`).
  Nothing in play sets them yet.
- 2026-12-13 · faces · Not done: the valley's thirteen named people
  still wear V1's heads and bodies (src/play/people.ts). The three
  faces do not yet stand beside the references; each note in
  docs/look/faces/ lists what is still wrong.
- 2026-12-13 · 2.10 · Round 2 of the look loop (build a8e22a1 with the
  lane's work, commit 9d69285): Codex counts 3 of round 1's 22 cleared,
  and lists 22. What round 1's approaches came to: W1, S1, G1, T1 and
  R1 are all in, each a first pass. Two things learnt on the way. A
  stream's strokes cannot be laid in the world's coordinates turned to
  its flow: its way turns, and at 150 m from the origin a turn of two
  degrees shears every stroke across the water; they are laid in the
  ribbon's own run (metres along, and a new attribute, metres across).
  And the prop kit's one run of random numbers places everything built
  after the bridge: a new prop that draws from it moves a boulder
  somewhere else, so new dressing takes its numbers from its own place
  (`hash2`) or is built inside `Kit.aside`.
- 2026-12-13 · 2.10 · The lane checks its own work apart from the
  shared tree: `git archive HEAD` into a scratch folder with only the
  lane's changed files laid over it, tests and build run there. Two
  test failures seen in the shared tree this session
  (`tests/gait-clock.test.ts`, `tests/false-rescue.test.ts`) were each
  another lane's uncommitted edit, and passed there.
- 2026-12-13 · 2.10 · The quiet variant: the busiest layer is taken to
  be the grass (it alone lays a light, a dark and an ear blade by
  blade over most of a phone frame of the drive). `?grass=quiet` holds
  it down: one value a clump to a light tip, no ears, no stalks gone
  to seed, one flower in three; nothing else differs.
  `tools/look/breakaway.mjs` replays the job's seed-2 breakaway (the
  ewe leaves at 38.5 s) a frame a picture from a build in the lane's
  own folder, once for each. The reviewers' step stops for the lead.
- 2026-12-13 · 2.10 · Approaches named for round 2's list. Seams (M1):
  a dab's sides wander at its own size, in the dab texture, so no
  patch of ground has a ruled side. The cut bank (B2): within the
  river's reach a slope steeper than about 20 degrees is a patch of
  its own value. The fall (F2): the ribbon's drawn heights are eased
  over a lip and its width fanned at the foot of a drop. Stones proud
  of the bar (S2): a few real half-buried stones by the bridge, no
  colliders. The fir (T2): one poplar of the drove road's row is drawn
  as a fir, as solid as before. Posts (P2): a seat block on the
  rail's line in a tapered six-faced post. Stalks (G2): a seed stalk
  bows inside a wider strip, in the fragment.
- 2026-12-13 · horse · Jake: the horse is remastered in its own clean
  room (~/projects/game-demos/nalati-horse-clean-room, Fable high), in
  Blender by bpy script, "fully scripted, I think a generated mesh will
  end up as trash": no image-to-3D. Tools allowed: blender-skills and
  blenderwright (MIT, cloned to nalati-side/blender-tools). The rider
  gets a Blender clean room the same way when the faces lane reports.
- 2026-12-13 · gate · deep-water (A15) passes since 14e92d7 and leaves
  the expected red. replay is red since the same commit: the recorded
  minute splits at its dismount (frame 1072); 14e92d7^ plays it at
  0.000 m. Logged as an expected red owed by 2.2a, which is paused for
  the horse; it fixes or re-records the ride when it resumes.
- 2026-12-13 · 2.11a · The approach for the hands, named before its first
  try: one input, three means. Every line of 7.16 is a button the game
  reads (`src/core/input.ts`), and a phone's place, a key and a pad's
  button each press that same button. The taps and holds (Q, Y, the
  badge, the one button) are timed by the input on its own clock at the
  start of a frame. The rider's own holds (the ease at a stand, the
  dodge) are timed in his body. So no verb can work on one means and not
  on another. The check is a replay in the running game that does each
  line on each means and reads what the game did
  (`node tools/hands/hands.mjs replay`: 25 lines, phone 25, keys 25, pad
  25), and a node test of the input (`tests/hands.test.ts`). No second
  approach was needed.
- 2026-12-13 · 2.11a · The corner's verbs are every line but two. The
  fight's lines are counted, because gate 1's hand check of 7.16 asks for
  a fight. The two that are not the corner's are placed, and on each
  means their button reaches the game: casting the eagle (6.3; its hold
  to mark is 6.3's) and a gesture (5.1; its hold, the four gestures and
  the riders' answers are 5.1's). The stance and the weapon wheel work
  now by V1's stand-ins: V1's two moves, and blade for bow. Orders 3.4
  and 4.7 bring the real ones. For these lines the replay's rider is
  given level 6, a bow, kumis and the eagle, as 2.6's rider was given a
  bow.
- 2026-12-13 · 2.11a · In the saddle the whistle is a whistle: it is heard
  (`Game.whistled`), and it no longer gets you down as V1's did. What
  answers it in the saddle (the flock, a rider at a call) belongs to
  later orders. You get down by holding the ease 0.42 s while he is at a
  stand (under 0.4 m/s), on all three means. At a stand the prompt also
  offers "Get down", and E still gets you down (V1's key). On foot
  beside him the whistle still swings you up. The bot now gets down by
  holding the ease. The compare scene tries V1's whistle first, then the
  ease.
- 2026-12-13 · 2.11a · Keys. 1 is the weapon's move: the move of the stance
  on the arc (`move`), not always V1's first skill. 2 and 3 stay V1's. A
  tap of Q is the stance and a hold is the wheel. With only one move, a
  tap swaps blade for bow as V1's Q did, so a rider with one move loses
  nothing. The swap now comes as Q comes up, not as it goes down. G is a
  gesture and Tab is the next enemy. Tab, like a lone modifier, does not
  turn a phone's prompts into key names (A14). Holding Ctrl on foot also
  stays low; C stays V1's.
- 2026-12-13 · 2.11a · The pad uses the standard mapping, as 7.16 sets it
  out. View is the one button: it opens the map, then the bag, then the
  song, then shuts. Clicking RS is the next enemy. The right stick looks
  at 2.6 rad/s across and 1.6 up and down. On foot the left stick's edge
  is a run; in the saddle it is not the rim (2.5). No pad was to hand, so
  the replay holds one as navigator.getGamepads hands it over (2.5's
  way). While a pad is being played, the desktop bar and the prompt name
  its buttons by 7.16's names (RT, LT, RB, A, B, X, Y, the arrows).
  Order 4.7a draws its own glyphs and takes it into the menus.
- 2026-12-13 · 2.11a · The next enemy is Tab, RS, or a flick of the looking
  thumb (down and up inside 250 ms, at least 60 px apart). It picks the
  next of the enemies turned on the rider, nearest first, and the plate
  names it. Keeping it in the camera is 3.3's. A gesture is G, Right, or
  a tap on a person's name over their head. A name takes a finger while
  it is near and shown; a faded one takes none (before this fix, an
  unseen tag could catch a touch). For now the gesture is V1's wave.
- 2026-12-13 · 2.11a · The phone's places are 2.12's and none moved: the
  arc, the badge, the flask by it, the prompt above the arc, the eagle
  badge and the one button. The middle third and an iPhone's insets are
  as the screens lane left them
  (`node tools/screen/screen.mjs replay --safe`: 5 of 5). The pause
  panel's guide and key list now say 7.16's places.
- 2026-12-13 · 2.11a · Not done by this order: keys that can be changed,
  and the pad in the menus (both 4.7a). `tools/bot/touch.js` still names
  V1's HUD and was left as found. The pad's places are proven on a pad
  object, not on a pad in a hand.
- 2026-12-13 · 2.8 polish · The walk's motion is made smooth at its
  causes, not by a filter over the whole leg: splines through the poses,
  lift-off carrying the stance's pace, soft limits, a sprung hoof roll. A
  standing hoof's roll keeps 8 ms (fore) and 15 ms (hind) behind its need;
  the leg lengthens up to 1.2% for it (was 0.1%).
- 2026-12-13 · 2.8 polish · Pops are measured as steps in pace at 960
  steps a second (`tools/horse/deform.ts`): limits 30 mm/s a vertex,
  0.3 rad/s a joint. The motion now passes both everywhere. The skin's
  stretch, girth and jerk still fail; they are the clean room's (mesh and
  weights), measured by the same tool.
- 2026-12-13 · 2.8 polish · The library walk keeps a third of its trunk
  pitch (a level back), and a source with no pastern gets the fetlock's
  swing fold from plate 574 (fore 1.0, hind 0.8 of the knee's or hock's).
- 2026-12-13 · 2.10 · Round 3 of the look loop (commit d1b128f): Codex
  counts 2 of 22 cleared (the fir in A1, the fork in C1) and lists 21.
  Of round 2's approaches: T2 (the fir) and the fork cleared their
  items; M1, B2, F2, S2, P2 and G2 are in and each moved its item to
  partly. P2's seat blocks read as blocks at every size tried (three
  tries: a collar, a block the post's width, a flat flush with its
  face), so that approach is dropped for P3.
- 2026-12-13 · 2.10 · A tree's limbs were wound to face inward (V1's
  `limb`, the Wishing Elm's and now the poplars'): on a two-sided
  material a face seen from behind has its normal turned, so a limb
  took the light of its far side, and a poplar's fork was pale above a
  ruled line where its bole was in shade. Found from round 3's new
  item (a seam across C1's trunk); `limb` now winds outward, and the
  elm's boughs are lit from the right side with it.
- 2026-12-13 · 2.10 · Approaches named for round 3's list. Trunks
  (K3): each side of a bole is a flat face of its own tone, so the
  light turns down a trunk at an edge. Posts (P3): a hewn six-faced
  tapered post with flat faces of differing tone and no joint
  hardware; the rails run to its heart. The far range (R3): a gully
  takes the dark value of its ground and a spur the light, in the
  range's own fragment, so folds show with the sun on both sides.
  Verge (V3): the earth beside a track shows in scoops (a noise moves
  the edge between 0.47 and 0.58 of the track mask) and not as a
  strip. Seed heads (G3): the stalk leans over at its top and the head
  is one blunt shape, full on the side it hangs to. Boughs (T3): a
  dark heart inside each poplar lobe; a first try at three quarters of
  the lobe's size read as stacked balls and is at 0.56. Stones (S3):
  the bar's stones stand a tenth of their size proud and tilted, the
  first of them 0.3 m. The fall (F3): the ribbon is eased upward only,
  so its lip keeps its height.
- 2026-12-13 · 2.10 · Round 4 of the look loop: Codex counts 2 of 21
  cleared (the gravel tongues and flecks in B1, the long runs in C1)
  and lists 21, two new. Rounds 2, 3 and 4 each cleared something, so
  the loop's clock has not started. P3 moved the posts to partly
  ("rails meet the posts cleanly; posts are square prisms"); K3 moved
  the trunk's seam to partly ("ruler-even").
- 2026-12-13 · 2.10 · The quiet variant, corrected. The line of this
  order that named the grass was written before the replay was seen.
  On the job's seed 2 the ewe leaves the flock across a bar of
  shingle with no grass under her, so the layer held down for the
  comparison is the bar's stones: `?stones=quiet` draws no stone in
  the gravel and lays no second dab over it (its two values, wet band
  and waterline stay). The replay's pictures are shot with the HUD
  hidden, since the HUD badges a stray. `?grass=quiet` is still in
  the build, unused by the comparison; it goes with the other when
  the lead's reviewers have answered. The pair is filed blind in
  `docs/look/gates/2.10-quiet/`; the key is outside the repository.
- 2026-12-13 · 2.2a · Deep water floats the one capsule. Over the
  chest (1.3 m, the same for rider and horse) the player's own Rapier
  capsule floats with its feet 1.3 m under the surface, the snap off;
  he swims at 1.25 m/s on foot and 1.9 m/s mounted, and leaves the
  swim 0.08 m shallower than he entered it. There is no second body
  and no rescue: V1's water rescue (unstuck's `water` hold) is gone,
  and the stuck watch skips its crease, wedge and falling reads while
  he swims. The river is never more than 1.24 m deep, so only the
  Lake of the Sleeping Sky is swum.
- 2026-12-13 · 2.2a · Wading keeps V1's own line: half speed at
  0.8 m on foot, 0.62 of it at 0.9 m mounted. A new curve tried first
  moved first-minute.json 9.24 m off its ride, and V1's line already
  slows him more at the chest than at the knee, as 7.17 asks. In the
  chest band he cannot block, strike, loose or dodge, and the bow is
  put away; only a swimmer cannot jump. He cannot dismount while
  swimming.
- 2026-12-13 · 2.2a · Falls are measured from his highest point since
  he last stood. Over 3 m he rolls (0.75 s, carried on at 3.2 m/s) and
  loses 15% of his health at 3 m to 65% at 8 m; over 8 m he takes the
  game's own death flow ("You fell", he wakes by the fire). Water over
  his knee takes the whole fall.
- 2026-12-13 · 2.2a · The horse's swim is data, for the remastered
  horse (2.8's winner) to replace: `SWIM_STROKE` in
  src/actors/swim.ts holds the four legs' offsets, their reach, lift
  and fold over a stroke, and the trunk's bounce, pitch and flex.
  `paddle()` lays it over the gait model's own step (feet free, as in
  the air), read off the gait's phase, so no clock of its own is
  kept. Each half-stroke plays the ford's `hoof_water` (order 2.11)
  at 0.55. The riding camera is kept as it is over water.
- 2026-12-13 · 2.2a · The burst and ease replays were re-recorded,
  not for deep water: their scripts touched V1's HUD places, which
  the Brass screen moved (b8d8354, 5ea53bd), so since then the burst
  and the first ease were never pressed. They now touch the Brass
  Burst (351, 672) and Ease (351, 726) keys, and line-gait passes
  both. river-road.json was already 1.54 m off at 9d10e5e, its own
  recording's commit, and is recorded again. All six rides play at
  0.000 m, and `replay` leaves the expected reds.
- 2026-12-13 · 2.10 · Round 5 of the look loop starts with the light,
  at the lead's word, before the list's items. Law 3 stands: no
  target's colour, fog or exposure is read or matched (the lead first
  asked for a match by region means and withdrew it before anything
  was built on it). What the frame lacks is judged against the Nalati
  photographs in the side folder's refs (nalati-valley-2km-peaks-01,
  nalati-hills-300m-green-01, bayinbulak-valley-2km-river-01,
  nalati-herd-35m-rider-snowpeak-01) and put right in the light model.
  Approaches named. Air (L1): the haze is thin near the eye (its path
  is d*d/(d+140 m), the bible's 3.2) and its airlight over a thin path
  is the fog's colour turned blue, paling to the fog's own colour as
  the path thickens; one function in every material, and the sky's
  band is untouched, so the far land still welds to it. Far shadows
  (L2): past the one shadow map's 42 to 56 m no tree cast a shadow at
  all, which is a bug (the bible's 2.1 asks for tiers). The far tier
  is the standing trees' shadows drawn on the ground from where they
  stand, into one mask over the zone, drawn again when the light has
  moved two degrees, and read by the ground and the grass where the
  map has faded. Fill (L3): the grey fill is for green things (2.10);
  bark and wood keep the sky's own fill on their shade side. Water
  (L4): the channel takes a deep value where its bed is deep. The
  sun's height and bearing at each hour stay as they are: the day's
  light is Jake's to move.
- 2026-12-13 · 2.8 · The trot, canter and gallop come from the same
  library as the walk, which has only a walk and a gallop (on the
  left lead). The gallop is the library's, mirrored to the right lead
  (the gait model mirrors it for the left). The canter is the same
  gallop with its trunk slid onto the canter's three beats, at 0.4 of
  its pitch and 0.6 of its rise (more had a hind leg run out of reach
  and lift early). The trot's legs are halfway, curve by curve,
  between the library's walk and gallop; its back is the walk's at
  twice the rise, a third of the pitch and half the nod. The library's
  gallop is a slow one (3.2 m a stride against our 6.4), so the quick
  gaits' hoofs go over the ground at the row's own stride, off an
  even pace by the library's own metres, never past where they land;
  their swings are blurred over 0.04 of themselves. In the body, a
  leg's joints in the air follow its solve as sprung weights (12 ms
  behind, back to the solve's own by landing), the fore knee unfolds
  softly before the long bones must lengthen, and the lengthening's
  start is joined to second order. The footfalls are true at every
  gait on flat ground and 15 degree slopes (horse-walks). Pops on
  tools/horse/deform.ts --gait: walk 24.9 mm/s (passes); trot 130,
  canter 1703, gallop 4758 against 30 (the old procedural gaits on
  the same solve: 4887, 9273, 22200). What is left is at lift-off and
  in late stance, where the table's stance outreaches the leg (k up
  to 1.17 at the canter and gallop): not yet within the limits.
- 2026-12-13 · 2.10 · Round 5 of the look loop is filed: a round of
  light, and the Codex worker counts none of round 4's twenty-one
  items cleared (its list is form, material, density and dressing).
  That is the first of the two rounds that stop the loop, so round 6
  is all items. Approaches named for round 6. Crown (T4): a poplar's
  two lowest bunches hang either side of its fork and clear of the
  wood, the rest overlap up the leader, and the top one is a point of
  small leaves. Fir (F4): the lowest tier's boughs spread and are
  narrow, so the shaft is bare under them. Bark (K4): the edge between
  two bark faces wanders ring to ring, and the bend has a ring of its
  own. Post (P4): eight unequal hewn faces and a slanted cut top.
  Leaf (G4): a grass leaf leaves its root steeply and bows over, the
  outer leaves of a fan lowest; a blade's values end in points down
  its middle; ears are few; a seed stalk bows and its head is short,
  tapered and hung to one side. Bank (B4): the brow's swath rolls down
  the cut bank in one piece, earth shows only where the face is
  steepest, and the bar's gravel stops at the face's foot. Cascade
  (W4): the stream's ribbon has rows between its points where the bed
  drops, and lies over the highest ground under it. Range (R4): a
  massif at the head of the north road's valley, side ranges whose
  height goes with the square of the ridge, snow in a gully's bed in
  its shade value, far fir belts kept to their spurs with lower
  teeth. Stones (S4): the big stone on the bar's crest under the
  rail, cobbles fewer, the shallows a waterline.
- 2026-12-13 · people · The player's rider may use up to 28,000
  triangles at LOD 0 (he is always close; the rider clean room needs
  about 27,600 for a face and coat that hold at 0.8 m). LOD 1 and every
  other person stay under 14,000. tests/bodies.test.ts takes the rider's
  cap when his build is ported.
- 2026-12-13 · 2.10 · Quiet variant: both reviewers saw the stray ewe
  at the same frame in both clips (Codex 88/88, Opus 99/99). The busy
  layer does not hide her; the full look stays and the quiet flags go.
- 2026-12-13 · 2.8 · The quick gaits' pops were fixed at their cause
  and the limit was kept. At the canter and gallop the trunk goes
  28 and 20 cm lower and the legs bend through stance, so the table's
  stance is within reach (most stretch 1.07 and 1.10 on the flat,
  from the 1.17 cap); the hock's fold is soft-capped at 0.6 and the
  hind swing lifts 0.55. A leg leaving the ground hands its place,
  pace and turn on to the swing (the stance roll had been counted
  twice, the hind's jump at lift-off), and the body takes the swing's
  own hoof place, not the gait rig's limited sole. The smoothing
  widens with the gait (stretch ease 0.02 at the walk, unchanged; x3
  at the gallop). Pops on tools/horse/deform.ts --gait: walk 24.7
  mm/s, 0.14 rad/s (passes); trot 109, 0.61; canter 336, 1.52;
  gallop 319, 1.16. Scaled by the gait's speed over the walk's these
  are 2.4x, 5.1x and 4.4x the limit, so the speed-relative limit was
  not adopted: deform.ts prints that figure beside the raw one and
  judges by 30 mm/s and 0.3 rad/s. What is left is the fore's stance
  end at the canter and the hind's late swing and pastern at the
  gallop. The gait clips are filmed westward from x 240, z 0 (the
  zone ends at x 250 to the east).
- 2026-12-13 · push · Jake: finish V2 in 24 hours with 5 lanes;
  stages overlap, one gate and one ship at the end; each order meets
  its own Done-when only (no bake-offs, look loops capped, reviewers at
  the final gate). Refocus on the ten items in docs/PUSH-24H.md; lanes
  finish their current work gently first.
- 2026-12-13 · horse · Jake on the clean room's round-3 horse: "that
  horse is beter lets go". Two rounds on the head, neck, coat, hair
  and tack, then it is ported into the game.
- 2026-12-13 · 2.10 · Round 6 of the look loop is filed: the Codex
  worker counts 4 of 23 cleared (the fall's one sheet, the stones
  under the rail, the foliage either side of E1's cropped fork, the
  gravel strip to the deck), so the loop's clock is back at nought.
  Six of its 22 items are one fault, a patch that ends in a square
  corner; two rounds of bending a dab's sides did not clear them, so
  that approach is dropped. Approaches named for round 7. Dab (D5):
  a long dab is a lozenge, its rows laid like bricks, so a patch
  tapers into the next. Crown (T5): three low bunches close about a
  poplar's fork, longer than wide, come up under the leader's first
  lobe. Bark (K5): one face in two swells round the bend and is drawn
  in toward the fork. Fir (F5): the crown starts over a quarter of
  the way up and the lowest boughs do not fold down over the shaft.
  Leaf (G5): no blade splays against the wind; a blade's colour runs
  down its middle to its root and a fan's roots stand closer; no
  blade is an ear; a seed stalk bows and its head hangs from the tip,
  stepped on its outer side. Drove (V5): the drove way to the ford is
  bare earth down its trodden middle and the fans beside it stand
  low. Bank (B5): no rock on the cut bank's face, and the gravel's
  top edge on it wanders. Shallows (W5): the bed's depth is read a
  little wide, so the shallows' edge rounds the bed's facets. Range
  (R5): the massif narrower and lower, the side ranges lower where
  the river's valley runs out, the far country's rings close to
  3.6 km, a far rock face two tones either side of its fold, fir
  belts' teeth lower at a belt's edge. Post and pennant (P5): a
  post's faces alternate in tone and narrow more to the top; a
  pennant's fold runs obliquely and its point hangs out of the
  cord's plane. And the two quiet flags leave the build with this
  round's code, at the lead's word: the comparison was a tie.
- 2026-12-13 · 3.1 · The run's size is 160 horses with no cut, a first
  figure, proxy only (headless Chromium, 402 by 874 at 2, the
  processor slowed four times): over ten minutes on the Running
  Ground, no second under 57 frames in three runs. 60, 90, 120 and
  240 also held. Triangles are over the phone's 1.5 M budget from 90
  up (2.0-2.25 M at 160, 5.4 M at the worst second), which a proxy
  cannot judge; the device figure and 7.4's run decide. `docs/FEEL.md`.
- 2026-12-13 · 3.1 · A probe, off by default: `?run=N` makes the wild
  herd N horses, draws every one, has its running horses kick dust
  from the one effects pool and opens the riding camera on it;
  `?rundust=0` and `?runnear=<m>` are section 6's first two cuts
  (`HorseHerd.near`, 25 m unless set). The game's defaults are
  unchanged: without `?run` the herd is V1's 300 and the phone draws
  120.
- 2026-12-13 · 3.1 · agent-browser on this machine holds every page
  to 30 frames a second (its config's fps-30 init script), so a
  frame count read through it is capped at the 7.8 bar itself.
  `tools/load/run.mjs` opens its session with the fps-60 script and
  refuses a page held to less; every agent-browser call to that
  session must name the script, or the browser is relaunched at 30.
- 2026-12-13 · 2.10 · Round 7 of the look loop is filed: the Codex
  worker counts 2 of 22 cleared (the fir's bare shaft, the pennants'
  oblique fold), so the clock stays at nought; rounds 5, 6 and 7
  cleared 0, 4 and 2. The lozenge dab (D5) is one try in: the worker
  still reads short blunt ends in the road's patches, so it has two
  tries left before the brush's cell is changed again. The hand's
  frame at A1 is now level with the plain look's to 0.9 ms over it
  (it was 0.2 to 0.6 ms under at round 4); what rounds 5 to 7 added
  to the ground's fragment is the first place to look. The quiet
  flags are out of the build (3972987). The lane reports to the lead
  here, as asked, before a round 8.
- 2026-12-13 · 2.10 · The corner's look loop is closed at round 7, at
  the lead's word for the 24-hour push: its returns were down to 0, 4
  and 2 items a round, though the book's clock had not stopped.
  docs/look/corner-loop/r7/board.jpg is the corner's last board, and
  the 22 items of r7/GAPS.md stay listed there for later. There is no
  round 8. The look lane goes on to the hand's frame cost, then 4.8a
  across the valley, then 4.8's places at two rounds each.
- 2026-12-13 · 3.3 · Attack turns are one board for every enemy near
  the rider, not one per spawn group (`src/game/ai/common.ts`). Below
  level 4 one enemy attacks at a time; from level 4 two on foot and
  three in the saddle, as V1 allowed per group. A turn is held from
  the windup to the blow, and while an archer's shot is in the air.
  Bosses still take none. With the wolves, the yearlings and the
  raiders beside a level 3 rider for 90 s, never two at once.
- 2026-12-13 · 3.3 · The camera on foot in a fight turns, once the
  look thumb has rested 0.35 s, just far enough to keep the nearest
  enemy that has turned on him (the one winding up first) inside the
  middle 55% of the upright frame, out to 16 m. Its boom is cut by
  tree trunks always, and on foot by bodies too. In the saddle it is
  as it was.
- 2026-12-13 · 3.3 · Guard, flinch, stagger and fall are one set for
  the player, the riders, the raiders and the dead
  (`src/game/fight-body.ts`), on V1's enemy numbers: a stagger is
  0.25 + 0.25 × force s (to 0.5, more if unseen), a knock-down 1.3 s.
  So the player now staggers when struck on foot, for the knock's
  length as force (knock / 5), and a flinch is the same 0.35 s on
  everyone. The motion itself stays V1's until 3.4a.
- 2026-12-13 · A1/A3 · The roaming yearlings stand at (-90, 30), 61 m
  from the story's wolves (they were 12.8 m off). The story's wolves
  come three at a time, each back 40 s after it falls (four, every
  25 s, before); six still end the step. A happening rolls only at or
  under the rider's level (one over, before), so the level 2 wolf raid
  waits for level 2. The Host's riders (the rim's two, the ridge's
  host and lancers) come once mq_stones is done, when the Host's
  chapter opens; before, they rode 0 to 28 m off the level 3, 4 and 6
  roads. The gate's overlevel check is green and left the expected
  red. Four bot runs on a fresh save, at hours 7, 11, 16 and 21 (a
  snapshot of 38f2db5, not the swarm), lived through level 1: no
  death, 27 to 49 damage taken, mq_wolves:0 done in 73 to 80 s.
- 2026-12-13 · 4.9 · Below level 4 every windup an enemy begins lasts
  at least 0.7 s (bosses aside); from level 4, V1's own lengths. A
  wolf gathering to spring now lifts its head and sinks its haunches
  (it lowered its head into the grass: Appendix A2).
- 2026-12-13 · 4.9 · Wolves, leopards and boars within 40 m of the
  rider press the grass where they run, a print each 0.7 m, standing
  again over V1's 45 s. Two of the grass's four pushers go to the
  beasts: the one coming at him first (1.9 m wide), else the nearest
  on the move (1.25 m). The rider and his horse keep the other two.
- 2026-12-13 · 4.9 · An attack begun from more than 10° past the edge
  of the picture, within 24 m, is heard the moment it begins (growl,
  snarl, grunt, rattle, wail; cloth for a man) and its twin goes up:
  the wolf's for a wolf, a new "blow" twin, a curved blade, for any
  other. The ground warning's depth pull is 2.4 m, not 0.9, so grass
  taller than a saddle does not bury it.
- 2026-12-13 · 7.2 · The horse is the one built in Blender by script
  (tools/horse/room/, rounds 0 to 5 of its own room:
  docs/look/horse/ROUNDS.md): 13,915, 3,945 and 865 triangles, with
  two textures of his skin (relief; tone, shade, dark skin and the
  hair's cut-out). Horse A's builder stays in the tree, unused. The
  board of him ridden is docs/look/horse/in-game.jpg.
- 2026-12-13 · 7.2 · His files carry 58 bones: the skeleton's 45,
  then 13 helpers, one at each leg joint from the elbow and the
  stifle down and one at the poll. A helper stands at its joint and
  takes half its turn; the rule rides in the file and horse-body.ts
  poses them last, after the idle pose. On the game's walk 9 of 36
  regions of the deformation check are within their limits and none
  pops (Horse A: 10 of 45): the shoulder, the hip and the stifle
  still slide more than weights can hold. Sliding helpers there are
  the next step, not built.
- 2026-12-13 · 7.12 · Blender cannot run in a test, so the horse's
  test no longer rebuilds the files: the build records each file's
  sha256 in tools/horse/room/files.json and the test holds
  public/horse/ to that record.
- 2026-12-13 · 7.2 · The long hair lags the trunk's bounce about
  where the trunk rides at the gait, followed at 3 a second. The
  canter's and the gallop's sources carry the trunk 0.28 m and 0.20 m
  low the whole stride, and the old rule lifted the mane and tail by
  1.2 times that: the mane stood over the neck as a comb.
- 2026-12-13 · 2.8a · The horse off the gait is data and a mind.
  The body takes HorseIdle (a hind leg rested on its toe and its hip
  dropped, the weight's sway, the tail at flies, drinking, patted,
  the startle's crouch); play/horse-mind.ts says what he does. Loose
  he stands, grazes a step at a time on dry ground, and goes to water
  within 25 m to drink at the edge, his muzzle over it. He notices a
  wolf lying up at 30 m (50 m in sight; the corner shows it the rider
  at 15), a rider at 80, the herd at 120, a strike at 400; his ears
  go first, his head after, and he shies only 0.45 s after his ears
  (V2-PLAN 3: "his ears go forward before he shies"). Loose he then
  bolts 22 m and stands to watch it; ridden, the shy is a swing of
  0.55 rad and a check to a walk. He refuses a brink and the plunge
  under the fall (water over his chest within 14 m of its foot is
  the water he cannot swim; the lake and river he swims, 7.17). He
  jumps by himself, at a trot or faster, a thing met square on whose
  top is under a metre, with room beyond; his body goes over by the
  jump's own arc. The call (Appendix A3 as the push names it): V1's
  placing him 38 m behind the camera is gone. He comes from where he
  is by a 2 m grid search kept 0.35 m clear of any solid, round
  banks steeper than 35 degrees and the plunge, its corners pulled
  tight only where there is 1.2 m either side; he follows it by a
  point ahead of him and slows for each corner, walking the tight
  parts. A rider in a thicket is come to at its edge. The gesture
  button beside his neck (or up, at a stand) is a pat.
- 2026-12-13 · 7.2 · The rider's horse is a bay: coat 0x4d2614,
  points 0x120d0b, white 0.9 (steed.ts), the coat he was built and
  judged in against photographs of real bays. He came out near-black
  in play because the steed's coat was still V1's brown-black,
  0x2a1c16; the skin's textures were not the cause.
- 2026-12-13 · 7.2 · The skin's baked tone is centred on its own
  middle (0.416), so a horse's coat comes out the colour the game
  gave it; before, it darkened every coat by a tenth.
- 2026-12-13 · 7.2 · On horses the sky's edge on the shade side is
  only on what the sky can see (none under the belly, half on an
  upright flank) and is the coat's answer to the sky (0.05 + the
  coat's colour, 0.2 at most). It was a fixed uAmbSky * 0.2, which
  drew a blue line round a dark horse's belly, chest and legs. The
  one body and the herd share the rule (HORSE_LIGHT_GLSL).
- 2026-12-13 · 2.10 · The hand's cost on the phone's frame, profiled at
  A1 with the GPU's own timer and one build for each read switched off
  (45 minutes, the machine under the other lanes' load, so it reads to
  about 0.3 ms). The dearest thing rounds 5 to 7 added was the ground's
  read of the far tree-shade mask, about 0.6 ms of a 3 ms frame: every
  ground pixel read it at the mask's full size, and far pixels lie
  metres apart on it. Approach: the ground reads it only past the shadow
  map's reach, at the mip its marks are the size of, and on the high and
  ultra tiers only (uFarShade, engine.ts); below them the ground does
  not read it and the grass alone carries the far shade. The drove way's
  two noise reads are made only near its line, and the gravel hem's
  wander rides the gravel's own noise read. Nothing else those rounds
  added measured above the noise.
- 2026-12-13 · 3.4 · The first four stances are data
  (`src/game/data/stances.ts`), and a kind is read from what an enemy
  is doing (`src/game/ai/kinds.ts`): charge (a charge, a leap, a run
  in to bite, a rider bearing down within 0.5 rad at 7 m/s), then
  blade (raiders, the armed dead, ghost riders, the khan), then pack
  (a beast within 3 m), then many (a beast beyond). Stone warriors,
  the giant and the guardian read as stone. A stance's blow is at
  least 0.85 on its own kind and at most 0.45 on the rest, so V1's
  heavy spear finisher is now light off its kind. A boss of its kind
  takes 1.25 times the damage.
- 2026-12-13 · 3.4 · The strikes: Falcon's cuts hit one foe (1.3 rad
  arc). Whirlwind's hit up to three (2.8 rad, 0.2 m more reach).
  Impaler's thrust reaches 1.2 m further at 0.6 rad. Herder's sweeps
  hit up to four at 2.4 rad and push each 2.5 m (the push replaces
  the stagger's own slide).
- 2026-12-13 · 3.4 · The guards: Falcon's parry stands if the guard
  was pressed 0.18 s or less before the blow; the striker staggers
  0.7 s and a riposte (2.8 m, power 1.8) cuts at once. Whirlwind's
  press is a 0.24 s step at 9 m/s, at right angles to the nearest foe
  and away from the side it circles to, ending squared to it.
  Herder's is the same step straight back, facing as he was. Each
  holds a block if the guard stays down. Impaler's held guard stops
  any rush within 3.6 m and the 30° cone with a power 2.2 heavy blow
  and a 0.9 s stagger, once each 1.2 s. The stance is the weapon's
  chosen skill slot. Until that skill unlocks, the weapon fights as
  in V1, and stances are on foot only.
- 2026-12-13 · 4.1 · The chain is arrival, wolves, horse, bow, courier.
  Levels by section 6: the bow chapter takes the horse's 3 (V1 had
  2); the rest keep V1's. The bow is the bow chapter's: Erbol hands
  over his own at its first step (a new `give` on a step, which never
  gives a thing the save already holds), and `unlock:bow` is set
  there. The hand-off lines are stand-ins for the words lane (rule
  7), as few as the order needs: Sarybai sends you to Erbol for the
  herd; Kozhakhmet sends you down to the butts and gives his word
  about the storm when you name the horse; Erbol says he gives you
  his first bow; Erbol sends you on to Sarybai for the courier. The
  7.13 carry is in logic.load(): a main chapter in hand whose
  chapters before it are not all finished is put down, and the
  first unfinished chapter is taken up at its first step; a save in
  order is not touched. The save fixtures' load check expects the
  carry; `fixture.mjs play-all` plays a bot on from each fixture.
  V1 could not boot a save made during the naming; it now boots.
- 2026-12-13 · 7.2 · Sliding helper bones for the blade, the elbow
  and the stifle were built, fitted twice and left out. In a walk the
  blade glides 0.23 m over the ribs, the elbow travels 0.54 m and the
  stifle 0.40 m. Six helpers that hung from the trunk, never turned
  and went half the joint's way changed nothing that can be measured:
  over every edge of the hide the stretch at 99 in 100 was 0.50
  without them and 0.49 and 0.51 with them, and edges over 0.25 went
  from 9.6% to 10.2%. Two bones already share a vertex's travel, so a
  bone half way adds no freedom. The number is held up by the travel
  the gaits give those joints over the skin there is to spread it on.
  The horse stays at 58 bones.
- 2026-12-13 · 7.2 · tools/horse/deform.ts prints a line for the
  whole hide (every edge of the coat, whatever bones carry it), so two
  weightings can be set side by side; --worst lists a failing line's
  worst edges and --dir checks bodies in another folder.
- 2026-12-13 · 4.8a · The valley's shared layers go round the look loop
  as one pass of at most two rounds. Twelve anchors
  (docs/look/cameras/valley.json): one on each of the four roads, one at
  each of the opening's five places, and the vista from the Rim, the
  reeds and the poplar shallows; the first camera of each is shot at the
  four hours. The Codex worker makes six targets (the vista, the camp,
  the reeds, the River Road, the Wolf Meadows, the crossroads) and
  writes each round's gap list. Form, material, density and dressing
  come from the targets; light, haze, mist, rain and night come from the
  light model, judged against the real photographs (law 3). What the
  valley lacks is built new: morning mist, ground that stays wet after
  rain, and bushes.
- 2026-12-13 · look · Jake on the corner in play: face, trees and wolf
  are "trash"; "trees are far too thin". The horse room builds the
  wolves and the opening's beasts in Blender by script; the look lane
  takes the trees first, full crowns and thick trunks against real
  photos, in Blender if the generator can't reach it; the rider's face
  is rebuilt to read at 2-6 m in the painted look (lead's call, Jake
  may overrule); the gaits go back to the motion lane.
- 2026-12-13 · look · Jake, seeing the five targets beside the game: the
  generated mockups "look like paintings, they don't look like in game
  screenshots of a game with a painterly shader"; the look to aim at is
  Clair Obscur's art style and shaders. The generated targets are retired
  as look targets. The bar is stylized realism: real geometry and
  proportions, painted-detail materials, strong cinematic light and
  atmosphere, judged against screenshots of that kind of game (private
  reference, never committed) and real photos of Nalati. Its approach and
  finish only; no asset, character or place of it is copied.
- 2026-12-13 · remaster · Jake: remaster everything in the zone, every
  square metre, breadth first, the ten biggest things first. The ten,
  their lanes and the rules are in docs/REMASTER-ZONE.md. Faces start
  from Pine Hollow's techniques (Jake).
- 2026-12-13 · 1.8 · A save fixture's place check follows the save rule.
  When the save's world stamp is not the build's (and its core stamp
  neither), logic.load() drops its place by design and the game wakes
  the rider at the chapter's safe place (Game.homeSpot: the road in
  before the arrival, the camp fire after). `fixture.mjs load-all`
  then checks he woke within 10 m of that place; with a stamp that
  matches it still checks 10 m from the saved place. On today's
  build all 23 control fixtures are from another world, and all 23
  pass (7ee9c15).
- 2026-12-13 · A9 · One Escape closes every panel, conversation and
  shop at once, running each conversation's ending, and the pause its
  key also asks for is held off for 250 ms after. With nothing open,
  Escape still pauses.
- 2026-12-13 · A8 · "Right-click aim: click to aim, click again to let
  go" is a pause-panel setting, off by default and saved with the
  others. It changes the aim only; the guard on the same button stays
  a hold.
- 2026-12-13 · A4 · The tracker's waymark is the Coiling Dragon's only
  (`WAYMARK.roads` in src/play/waymark.ts). Within 30 m of the climb's
  road, the tracker points 16 m along the way to the goal, over 2 m
  cells counted as the bot counts them, aligned to the bot's grid. The
  distance shown stays the goal's. The ground is read as he comes
  within 90 m (five rows a look, about 8 s), or all at once if he is
  put down on the climb; until then, the goal. At bend (88,-108) of
  the horse chapter's second step, the way back over the rim and the
  way down the road cost about the same, so the gate's 60° holds there
  by a narrow margin (47° worst).

- 3.2, the flock (40923e8): the mare is kept with the flock
  (Animal.herd). She has the flock in sight out to 45 m and makes for
  its middle, as a foal does for her mother. A foal in a fright runs to
  her mother. Herding the mare as her own animal at her 14 m reach
  failed four times: a wolf's alarm scatters her farther than the ewes,
  and a herder fetching a lone mare only pushes her on. The drive
  passes at nine of the dozen plus the mare and foal (Drive.must). The
  wolf lopes at 5.5 m/s, under the pace that scatters stock, and rushes
  only the last 10 m. Not reached: the browser bot playing the
  flock-job door fixture to the end. tools/job/job.mjs has no flock
  support yet.

- The horse's call (2e11518): when the near search finds no way, the
  horse looks wider (110 m, then 200 m, then any ground he fits on), and
  near either end he may squeeze through ground he only fits on. A call
  that needs the wide boxes costs up to 83 ms in one frame. Not reached:
  spreading that search over frames. The bot's mountUp only walks to a
  horse within 14 m (tools/bot/bot.js, not this lane's). A horse that
  truly cannot reach the rider still leaves the bot waiting.

- The gaits' capped pass: no change was kept. Measured with
  tools/horse/deform.ts at all four gaits, whole hide 99-in-100 and the
  worst pop (mm/s):

  | gait   | before      | upper travel cut | fold smoothed |
  |--------|-------------|------------------|---------------|
  | walk   | 0.50 / 25   | 0.51 / 24        | 0.50 / 1170   |
  | trot   | 0.71 / 110  | 0.73 / 110       | 0.71 / 1106   |
  | canter | 0.92 / 339  | 0.91 / 293       | 0.92 / 912    |
  | gallop | 1.14 / 319  | 1.23 / 496       | 1.14 / 923    |

  The travel cut lowered the blade turn from 0.55 to 0.4 (max 0.5 to
  0.35), the glide from 0.12 to 0.07 (share 0.25 to 0.15) and the hip
  from 0.3 to 0.22. Less upper travel leaves the lower leg to lengthen
  and roll more. The whole hide is set by joint stretch at the stifle,
  hock, knee and fetlock: skin weights, not travel.

  The corners in the knee, hock and droop formulas are never reached by
  the four sourced gaits, which give their own swing fold. The fold's
  0 clamp is not hit either: each curve ends flat at 0. Smoothing them
  only added a step at lift-off.

  The pops are elsewhere. Not reached: finding them.
- 2026-12-13 · light · The look lane's approach to the zone's light
  (docs/REMASTER-ZONE.md, thing 1): one light that shades by the
  surface's normal, in src/gfx/light.ts, spliced into GLSL_LIGHT so every
  material has it. A material fills a `Surface` (albedo, normal,
  roughness, wrap, thin, sheen, ao, shadow) and calls `lightSurface`.
  Its terms: a Lambert key wrapped by `wrap`, sun through thin things
  from behind, a sky and ground fill cut by occlusion, a bounce from the
  sunlit land, a rim, a highlight from roughness, firelight. Normals
  come from a map with no tangent attribute (screen derivatives), from a
  world-projected map, or from a height. The interface is written down
  in docs/look/LIGHT.md. `paintLight(Paint)` stays as an adapter, so
  every old material that is not the hand's land takes the new light at
  once. The hand's two-value land light stays on each kind of land until
  that kind's own pass replaces it, then the hand is deleted.
- 2026-12-13 · 4.8a · The valley targets of b5d6135 are retired with the
  look reset; no target was used. The valley camera file stays. The zone
  board takes its place: tools/look/zone-board.mjs with
  docs/look/cameras/zone.json, twelve cameras at noon and in the evening,
  the desktop at the high level and the phone on the phone tier. The
  board before any pass is docs/look/zone/before/.
- 2026-12-13 · zone 4 · The ground pass, first (docs/REMASTER-ZONE.md,
  thing 4; the bible 4.2 to 4.6; the receipt in docs/LOOK.md; 9627f53). Two maps
  are made at load in src/world/ground-paint.ts. One is a 256² soil tile
  of mottle, height and stones, read at 4.5 m and 23 m. The other is a
  1024² map over the grid: the distance to a road's line, to a trail's,
  and to the water's edge. A cart road is two packed ruts with a grass
  crown, dust and stones to the sides. A trail is one trodden line, and
  a camp is trodden all over. Paths come from authored lines, never
  noise (4.4). Earth, scree and rock take three dark, quiet colours each
  from the mottle. Rock loses its level bands, which read as contour
  lines; its strata wait for pass 5's meshes. Scree lies only where the
  rock mask reaches. Stones fade from 8 m before they read as an even
  dotting.

  Wetness darkens the ground and holds its hue. Its sources are the wet
  meadow, rain on bare ground, puddles in the ruts in rain, and the
  water's edge. By the lakes, the tarn, the river and the stream the
  edge is a thin silt band under about 1 m, then damp to about 3.6 m,
  driven by distance to water (by the lead; the motion lane had no
  water-distance source and keeps its own edge in the water shader).

  The ground fills a detail normal and a wetness for the new light
  (src/gfx/light.ts). Until the ground is moved onto it, the hand's
  one-step light keeps the flat normal, because under it a fine normal
  draws black rims. The stones' lit and shaded sides are painted into
  the colour instead. The bake costs about 0.3 to 0.5 s at load on this
  Mac, in steps that yield.
  Its frame cost, proxy (this Mac, three rounds each, 200 draws timed to
  the GPU's end): the phone tier 6.0 ms against HEAD's 6.0 (rounds
  5.6 to 6.4 against 5.9 to 8.1); the desktop 10.9 ms against 10.3
  (9.8 to 12.2 against 9.5 to 11.2). The board is
  docs/look/zone/ground-pass1/.
- 2026-12-13 · trees · The look lane's approach to the zone's trees, pass
  1 (docs/REMASTER-ZONE.md, thing 3; Jake: "trees are far too thin"):
  every tree is rebuilt in Blender by script (tools/flora/, bpy and
  numpy, run headless), not by the in-engine generator. A branching
  skeleton per kind; wood as tapered tubes with a root flare and bark
  maps; foliage as leaf-card clusters whose colour, coverage and normal
  maps the script draws leaf by leaf; occlusion baked into the vertices
  by depth in the crown; three levels of detail, the far one a few big
  cards. Written to public/flora/ and drawn by flora.ts's chunks with a
  leaf and a bark material that feed `Surface`. Poplars get a broad
  crown near half their height wide on a thick trunk; spruce get
  drooping boughs in whorls round a dark core; the lone elm is rebuilt
  the same way. The wind stays: the trunk bends, limbs sway, leaves
  flutter. Judged against real photographs of Tian Shan spruce and of
  poplars, not against any generated picture.
- 2026-12-13 · zone 4 and 5 · The ground moved onto the light that
  shades by the normal (550dfde, by the lead), the zone's first land to leave
  the hand's two-value light. Its relief and its wet gloss read now. On
  the phone tier (uDetail 0) it has no relief, so the stones' lit and
  shaded sides stay painted into the colour there. The soil tile's
  relief stays off the rock ground, where its stones read as dents in a
  sheet. The rain's own darkening of open ground is the light's.
- 2026-12-13 · zone 5 · The rock pass, first (ccb5ac4; the bible 5.6 to 5.8;
  the receipt in docs/LOOK.md; the board docs/look/zone/rocks-pass1/).
  - Three rocks (a boulder, a block and a slab) are built in Blender by
    script: tools/rocks/build.sh writes public/rocks/rocks.bin, 226 KB.
    Each is a rounded box cut by eight fracture faces. Its beds dip 5 to
    13°, each stands out or steps back, and there is a groove where two
    part. Each comes at three levels: 1,600, 360 and 72 triangles.
  - They replace the old icosahedron rocks in the flora's three rock
    scatters, so no draw is added for them. Only the nearest 14 within
    24 m come from the near build, and none on the phone.
  - Their paint is the ground's soil tile laid on three planes, so a
    rock and the rock ground under it are one stone. Blender's measure
    of each place's openness to the sky is its occlusion.
  - Outcrops are runs of 2 to 4 blocks on rock walls over about 36°, off
    crests (5.8): 136 blocks over the zone, in the same scatters, each
    with a ball collider as the boulders have.
  - Without the file (in a test, or if the fetch fails) the old rocks
    stand and there are no outcrops.
  - Cost, proxy (this Mac, three rounds, main against main plus the
    rocks): phone tier 3.5 ms against 3.4 (rounds 2.8 to 3.5 against
    2.8 to 3.4), 6 more draws and 35k more triangles at the corner
    camera; desktop 5.9 against 5.8.
  - Not yet: the terrain's cliff faces themselves (the Veil, the big
    grey walls) are still smooth heightfield. Real cliff meshes over 60°
    (the bible 5.13) are owed. Scree is still painted only, with no
    stones as meshes.
- 2026-12-13 · zone 9 · The water pass, first (docs/REMASTER-ZONE.md,
  thing 9; c2d267f, 087778f, e19f99b). Checked against real Tian Shan
  photos (the Kunes at Gongnaisi, the Chilik, Kolsai, Big Almaty) and
  the painterly game's shores. The hand's water dabs are gone.
  - Colour, by body: the river is the Kunes' milky grey jade and hides
    its bed within about half a metre. The cirque lake is dark and
    clear. The tarn is glacial turquoise. The stream is a paler grey
    jade. The fall's shadow is grey-green, not blue.
  - The body: the bed shows through by depth (1 - e^(-depth x k), k per
    body). The water's own colour runs from shallow to deep. It is lit
    as a Surface under lightSurface, so rain, firelight and lightning
    reach it from the light, and the water adds none of its own.
  - The skin: three octaves of ripple ride the flow, the finest only
    near and only on the desktop. Schlick's Fresnel is capped, so broken
    water at a low angle keeps its colour. Long streaks run down the
    flow. The glint is scaled by lightKey.
  - The mirror: the sky, the clouds where the reflected ray meets their
    deck, and the land. The land is found by marching the reflected ray
    over the height map: 4 steps on low, 7 on medium, 9 on high, 10 on
    ultra. The phone mirrors the sky alone. A bank shows its grass, or a
    wood as a dark mass 14 m tall.
  - White water, from the bed's shape: riffles where the bed rises
    downstream, the shallow braids broken bank to bank, the running
    edge, ropes on the stream, and white water at its drops and aprons.
  - Edges: a still edge fades into the bank. The ground's silt and damp
    band is the fight lane's (ground-paint.ts) and sits just above the
    waterline.
  - Cast shadow on the water is the desktop's only. The phone takes
    the clouds' shadow alone.
  Frame cost (proxy, this Mac, render plus finish, median of rounds):
  - The pass's colour, mirror and foam, 6e9fb37 against c2d267f, 3
    rounds:
    - the river camera: phone 5.6 to 5.5 ms, desktop 11.5 to 11.8;
    - the tarn camera: phone 4.1 to 3.9, desktop 7.0 to 6.5.
  - The move onto the light, 963cd1c against e19f99b's water, river
    camera, 5 rounds: phone 4.1 to 4.4 ms, desktop 8.2 to 8.2.
  All are within the rounds' spread. The board is
  docs/look/zone/water-pass1/, beside ground-pass1. Its phone frames
  were shot at 087778f, before the phone's cast-shadow cut.
  Not reached:
  - The ford's own stones and a plunge pool's churn under the fall
    (the fall's sheet is unchanged in shape).
  - Moving the mirror's march to the ground's water-distance map.
- 2026-12-13 · people 7 · The rider's face pass (docs/REMASTER-ZONE.md,
  item 7), on the road Jake named: real proportions, painted finish,
  strong light. The board is docs/look/rider/face.jpg: 1 m through the
  talk camera's lens, the sun at his side and behind him, 3 m on the
  phone's frame, and the Pine Hollow hunter's face beside his.

  Taken from Pine Hollow (docs/LOOK.md 7.1 to 7.12, src/chars/head.ts
  and material.ts; the same owner, a sibling room). Techniques and
  measured values only, no code and no mesh:
  - skin brought toward its own rose-grey, so the warmth comes from the
    light and not from the paint (Pine Hollow 34 %; here 30 %);
  - shade in skin is red, never grey: its painted shadows' colour, here
    the tint the baked occlusion takes in the shader;
  - painted nostrils, a dark lash line at the lid's edge, lips that end
    at the corners, cheeks and nose ruddier, the forehead paler;
  - the eye: whites held well under white, a dark iris, a small hard
    glint toward the sun, the lid's shade on the top of the ball;
  - its measured proportions as a check on the sculpt: eyes one eye
    width apart, the eye's half width and lid heights, the mouth's
    place and width.
  The room's own sculpt is kept (a numpy field under a quad cage); Pine
  Hollow's per-vertex region masks became texture paint in the bake.

  The figure material (src/actors/figure-material.ts) is on the one
  light (src/gfx/light.ts): it fills a Surface from its maps and calls
  lightSurface. Skin 0.35 wrap and 0.1 sheen, cloth 0.2 and 0.1, hair
  0.3 and 0.15, roughness and occlusion from the maps. After the light
  come a person's own terms: red in skin's occlusion, the red join at
  the edge of the key (a band of lightKey), the sun through an ear
  (red; the light's own thin term is a leaf's yellow, so skin leaves
  `thin` at 0), a wide rim against the sun, a strand's highlight, and
  the cornea's glint scaled by lightKey. moonRim stays.

  Three things the figure does against the light's defaults, each in a
  comment there, for the look lane to take into the light or refuse:
  - skin, hair and the eye turn 80 % of the light's sky edge into an
    edge of their own colour. On a face the sky edge is a blue line
    under the nose, at the mouth's corners and along the jaw, and it
    turns a black braid violet;
  - hair's roughness is held at 0.72 or more, or black hair mirrors the
    sky;
  - skin takes a warm bounce of its own on what faces down (his coat
    and chest in the sun), or the nose's underside is the dark smudge
    Jake named.

  The shut lid: one bone turns the lid, and the skin from its edge up
  into the fold under the brow is drawn out over the ball. That skin
  carried the fold's baked shade and down-turned normal, so a shut eye
  was a dark lens. The bake now marks that skin (a half in the map's
  thin channel) and the shader, told how far the lid is down (`uLid`,
  from figure.ts), lets go of the baked shade and takes the normal of
  the ball beneath. The lining under the lid's edge is painted dark,
  and is the lash line of the open eye.

  At play distance the eye is darkened (the cornea's reflections fade
  out between 1.4 and 3 m, the ball goes to 60 %), because an eye a few
  pixels wide must read as the dark of its iris and lashes.

  Marat, the far-bank rider and the valley's people come onto the one
  light when their mapped bodies land (the people pass): every mapped
  body is drawn by this material. The bodies built in code keep the
  body material until then.

  The coat check: a bought coat is on the rider's body (the cloth's
  colour map painted for that coat, SkinBody.wear), and the check reads
  the map's file as well as vertex colours. It passes on a build of
  c9b7ca8; tools/gate/expected-red.json still lists it (the lead's
  file). A fresh save starts in the white felt coat, so the everyday
  rider is white until he buys the blue.

- 2026-12-13 · zone 8 · The wolf and the yearling, first pass (a62cf00; the
  boards docs/look/beasts/wolf.jpg and yearling.jpg).
  - The wolf is built in Blender by script, as the horse was:
    tools/beasts/room/build.sh wolf --bake --lods writes
    public/bodies/wolf.glb (13,760 triangles), wolf-mid.glb (3,998) and
    wolf-far.glb (690), and three maps in public/bodies/wolf/. Judged
    against the two wolf photographs in the reference set; never against
    the generated targets.
  - It keeps the joints of order 2.9's wolf by name and order, so
    BeastBody poses it unchanged. Their places are new: the old body was
    a fifth too long. The lower jaw is a part of its own, with gums, a
    tongue and teeth.
  - The coat is about 3,000 cards of fur rooted on the hide. A card has
    two texture places: its lock in the fur map, and where it is rooted
    on the hide, so it wears the coat painted there. No map holds a
    colour: the coat map holds shares of four colours a look names
    (coat, dark, pale, warm), so one body wears every look in the enemy
    list.
  - Its light is the zone's (docs/look/LIGHT.md): a Surface with wrap,
    sheen, and thin at a lock's tip along the outline the sun sees. The
    eye's glint is added after, by the key.
  - The yearling is the same build carried through one change of shape
    (tools/beasts/room/pack.mjs: longer in the leg, the brisket not let
    down, narrow, big ears; 0.86 the size), with a paler coat. It shares
    the wolf's maps.
  - Enemy wolves are drawn by BeastBody now (src/play/actorviews.ts),
    with the fight's poses added to it: gathered to spring, the bite,
    the leap, the howl, fallen on its side. A wolf whose body has not
    come, or fails to load, is drawn as V1 drew it. Boars and leopards
    are still V1's until their pass.
  - The fore leg's top joint glides with its foot (the blade's swing),
    and the trunk sinks at most 6 cm into a stride. Without these the
    new, straighter legs put the wolf on its belly at a run.
  - The phone tier draws the middle level as its nearest.
  - tools/beasts/deform.ts is the skin's check: twelve shows, the hide's
    edges against their rest. Its limits are what this pass reached. The
    worst is the run: the web of the flank is drawn out 8 cm.
  - Not yet: a measured cost on the phone; the face and lower legs have
    no locks, only the hide's grain; the fur does not move in the wind.

- 2026-12-13 · zone 8 · The wolf's head and coat, after the lead's look at
  2 m (f786165).
  - The head is a wedge in its measures (anatomy_wolf.py): the skull's top
    3 cm higher, a station for the brow and one for the foot of the stop,
    and a muzzle that narrows from 9.4 cm to 6.2 cm across and slopes to
    the nose. The nose is a pad that stands 2 cm off the muzzle's end. The
    lower jaw is narrower than the lips over it and stops short of the nose.
  - The muzzle is painted by how far a place lies under its own bridge
    (ochre on top, pale below, a thin black lip), not by its height.
  - The fur's rule gives a length, a lift and a width for each place. A
    summer coat: 2.6 cm and nearly flat on the sides, the back and the
    upper legs; 6 to 8 cm in the ruff, which runs out over the shoulders.
  - Two masks carry it to the shader. A card's blue says how close its hair
    lies; the hide's green says how deep it lies under its coat. Only hide
    under long locks is darkened as their roots.
  - The zone board (docs/look/zone/beasts-pass1/) has no wolf in it: none
    of the twelve cameras holds one.

- 2026-12-13 · people 8 · The people pass, breadth first: everyone the
  zone shows wears a body built in Blender by script from the rider's
  base. Marat, the far-bank rider, the thirteen people of the valley,
  the raiders and the riders he races. The sheets are
  docs/look/people/sheet-1..4.jpg.

  Two fixes went into the shared face base first (the lead's order):
  - Back-lit, the face was flat grey-blue. The figure material's
    back-light rim is wider and brighter (exponent 1.6, gain 3.0, the
    cast shadow held to a half at the rim), and skin's shade takes a
    warm bounce of the sun's colour. Both are the material's own terms
    after lightSurface.
  - The skin was too smooth and even. The colour map has a hue mottle
    (warm against sallow, two scales), fine strokes, blood blotches on
    cheek, nose and chin, and pores on the brow, nose and cheeks. The
    head's field has four more planes: the cheekbone's crest, the
    hollow under it, the temple and the jaw's angle.

  The light's edge field: the look lane took my sky-edge correction
  into the light as `s.edge` (94bd0de). figure-material.ts now sets
  `s.edge = 0.8` on skin, hair and the eye, and my own correction is
  deleted. Hair's roughness floor, skin's bounce and the ear's red stay
  the material's own terms.

  Raiders and rivals: V1 made each from a look (humanoid.ts). Each is
  still V1's figure and animator; a built body is fetched and follows
  the figure joint for joint, and V1's mesh is hidden (figure.ts,
  `dress`). If the file cannot be read, V1's figure stays.
  - Raiders: three bodies for six looks. `raider` (fur hat) is brown,
    and its cloth is painted again for red and wolfskin; `raider-hood`
    (cowled) is black, and again for dust; `raider-helm` is the scarred
    chief. Wired in src/play/actorviews.ts (RAIDER_BODY).
  - Rivals: red wears the kokpar judge's body, gold the steward's,
    black the cowled raider's; blue and white wear a new `racer`, white
    by its second cloth map. Wired in src/play/ridingviews.ts
    (RIVAL_BODY).
  - Wights, ghost riders, the guardian and the khan stay V1's figures:
    they are not built yet.

  Under a scarf or a cowl no ears are built: they stood out through
  the cloth. NPC bodies are fetched within 36 m of the lens and let go
  past 190 m.

  Not done: no body has its own animation beyond V1's joints; the
  wolfskin raider has no pelt collar; the scarred raider's helmet is a
  cap in iron's colour, not a helmet; the cowl does not cover the
  mouth as V1's did.
- 2026-12-13 · bot · The bow chain no longer stalls in the river
  (a163446; swarm seed 4 at 90e2875, "BLOCKED mq_bow:2"). Two causes:
  - The bow's stand-off walked straight at a sleeping wolf_hunter
    62-77 m off, across the river; the horse will not enter deep
    water, so the bot stood still for 900 s. Past 44 m the bow now
    travels by the nav grid to within 34 m, and a target that neither
    moves nor is hit for 30 s is avoided for 60 s.
  - The game equips the first ranged item picked up, so a javelin
    held the ranged slot and its kills did not count as bow kills.
    equipBest and bestUpgrade now put any bow over a non-bow there.
  The test: run.mjs gains `--place x,z` and `--ranged ID`. From
  mq_bow:2, placed mounted in the river at -177,163 with jav_iron:
  the old bot is BLOCKED at 400 s, the new one has three bow kills in
  30 s. Seed 4 at a163446 passed mq_bow:2 in 17 s.
- 2026-12-13 · zone 10 · The camp pass, first (docs/REMASTER-ZONE.md,
  thing 10; acacef8, board 5647075 in docs/look/zone/props-pass1/).
  The camp's built things are made in Blender by script
  (tools/camp/blender/camp.py, run by tools/camp/build.sh) into
  public/camp/camp.bin, like the rocks: yurt, summer yurt, post, rail,
  lash, stake, hurdle, arba, balbal and trough, each in a near build
  and a lite one. Per vertex the file carries sky occlusion (cast in
  Blender, the ground blocking), a material id and wear.
  - src/world/camp-kit.ts draws them on surface()/lightSurface with
    painted detail by material: felt mottle, seams, dirt and roof
    smoke, the lattice's diamonds through the felt; the ornament band's
    sawtooth in the band's colour; wood grain and edge wear; twisted
    rope; lichen on stone; the reed screen's wool diamonds. One height
    feeds nrmHeight, faded past 18-45 m; uDetail 0 on the phone.
  - props.ts places them, one mesh an area (camp, kings, landmarks,
    fold) so each is culled. The old painted builds still run, into a
    builder that is thrown away, so the colliders, the smoke and the
    random numbers everything after them draws stay as they were.
    Without the file the old builds stand.
  - One yurt in three (by place) is the summer one, its lower felt
    rolled up over a patterned reed screen. The phone gets the lite
    builds: cut detail by tier, never the thing.
  Frame cost, before and after, 3 rounds: 01-camp phone 4.3→4.8 ms,
  desktop 8.3→8.3; 11-yurts phone 3.9→4.1, desktop 9.4→9.2.
  Not done: tethers and a foal line, saddles on the rail, hay, the
  bridge, the ribbon pole and the drying line are still the old
  painted builds; the arba's bed planks read small.

- 2026-12-13 · zone 8 · The boar, first pass (da4c6c4; the board
  docs/look/beasts/boar.jpg).
  - The boar is built by the wolf's build on the wolf's bones by name, so
    BeastBody moves it: tools/beasts/room/build.sh boar --bake --lods. Its
    own are three files: its measures, its flesh, its coat.
  - What differs between beasts is said in those files, not in the shared
    ones: the fur's rule and the tail's brush (coat_<beast>.py); feet as
    paws or hooves, the nose a pad or a disc, tusks, the eye's colours
    (anatomy_<beast>.py). A new beast is three files and a kind in
    src/actors/beast-body.ts.
  - It is 0.99 m at the withers, V1's size, so its reach and its hits
    stand as they were.
  - No photograph of a boar is in the reference set. Its measures are what
    a boar is known to be. It is owed a look against real photographs.
  - The hide's check allows a taller beast as much more draw as it is
    taller than a wolf (tools/beasts/deform.ts).

- 2026-12-13 · people 9 · Thing 7's last group: the barrow's dead, the
  riders of the host, the Guardian of the Vault and Altyn Khan wear
  built bodies from the rider's base (docs/look/people/sheet-4.jpg,
  sheet-5.jpg). Four bodies for nine of V1's looks; the other ranks
  wear a second cloth map. They are on the one light with moonRim, as
  every figure is.
  - The room has two new hats: a helmet of beaten metal and a crown.
    The scarred raider wears the helmet too.
  - Each is built at a man's height. The game gives V1's sizes, so a
    built fighter's size is V1's scale times the height his file names.
  - The fire in their eyes is V1's colour for the look. The eye gives
    it off by itself (figure-material.ts, uGlow; Figure.glow).
  - A ghost rider is seen through by the body's own fade, a stipple at
    V1's 0.62.
  - The stone warriors and the Storm Walker are not people: V1's stay.

  Not done: no armour, capes or mantle; the helmet is a plain dome; the
  wight is not yet a corpse; the dead's skin still takes the living
  skin's red in its shade.

- 2026-12-13 · zone 8 · The leopard, first pass (aff32f4; the board
  docs/look/beasts/leopard.jpg).
  - Every leopard is a snow leopard, built by the wolf's build on the
    wolf's bones: tools/beasts/room/build.sh leopard --bake --lods. The
    four looks are one body and one coat map in four sets of colours.
  - Its rings are laid on the hide in two measures (along him, round him),
    not as shells in space about it: a ring in space is cut wherever its
    middle is off the hide.
  - Its gallop's stride is 2.4 m with a quarter less bend in the back than
    the wolf's. A longer stride drew the flank's web past the hide check's
    limit and lifted a planted foot 3.8 cm.
  - It is 0.72 m at the shoulder, V1's size, so its reach and its hits
    stand as they were.
  - No photograph of a snow leopard is in the reference set. It is owed a
    look against real photographs: the paws and the face first.

## The load budget (load lane, 2026-12-13; 9ad4f11)

The gate at 90e2875 had two budget reds: memory at 1,200.4 MB and the
title at 5.2 s. Current main was worse: the camp's 2.27 MB file sat on
the title's path (7-8 s), and memory was 1,175-1,285 MB. Figures and
the per-lane budget are in docs/FEEL.md, "The load budget".

- The phone's scene target loses its MSAA, and the final pass smooths
  edges with FXAA (a uniform, on only for the phone tier with msaa 0).
  It is the one cut that changes the look. It frees about 95 MB on the
  proxy, and nothing else that size could go without touching other
  lanes' looks. The device figure (7.4) decides whether MSAA comes
  back: a tiled phone GPU pays less for it.
- The camp is one file a level (camp-near.bin, camp-lite.bin), and a
  tier fetches the one it draws. tools/camp/build.sh writes both. The
  new files are byte for byte the old camp.bin's two halves.
- The horse's skin is lossless WebP, and the phone has its own 1024
  relief map. tools/horse/room/pack.mjs makes them with cwebp and
  ImageMagick and records them in files.json. Note for the horse lane:
  the pack step also rewrites the bodies from build/horse.json, and
  this machine's build/ is older than main's bodies. I put the bodies
  back as main has them; repack from a full build.
- index.html preloads what the title waits for. An inline script
  picks the phone's files by the same order as pickQuality: ?tier,
  ?q, the setting, then the device. A new file on the title's path
  must be added there.
- A MeshBuilder or CampBuilder is let go once built
  (`MeshBuilder.clear`). The props' scratch builder is cleared, not
  just reset.
- Not cut, for the lanes that own them: the music cache (23 MB), the
  wolf's 1.37 MB PNG normal map (fetched after the title; it held a
  frame 383-550 ms twice), and geometry's script copies (three.js
  rebuilds a lost context from them, and the gate tests that).
- 2026-12-13 · zone 2 · The grass pass, first (docs/REMASTER-ZONE.md,
  thing 2, taken from the look lane on the lead's order; c790275,
  board f325746 in docs/look/zone/grass-pass1/, against beasts-pass2).
  Checked against the painterly-game meadows and glades.
  - The blades (src/world/grass.ts) are lit by surface()/lightSurface:
    rough 0.6, wrap 0.6, thin 0.7, sheen 0.2. The normal leans to the
    ground's, so the meadow is one soft mass. ao runs from 0.22 at a
    blade's root to 1 at its tip, and the key is cut to half at the
    root. The hand's three flat values are gone; its grass pieces left
    hand.ts, whose handGrass now gives the ground only the range (60 m).
  - Colour: the ground's green, desaturated 18% and darker. Each clump
    has its own hue between yellow-green and blue-green, and its own
    value. 3-35% of blades are straw (more in tall grass, dry turf and
    thin cover). Tips are lighter and warmer.
  - Shape: blades are thinner and thicker on the ground (150 a m² near,
    clumps of 8-14), with a few broad leaves. Tussocks a pace across
    and drifts with hollows give the height its variation. Seed heads
    are slimmer.
  - Flowers stand in drifts: cells of about 11 m, two in three holding
    a drift, one kind to a drift (buttercup, cranesbill, aster, poppy,
    gentian, lousewort), with strays between. Each is a head on a stalk
    cut from one quad, its petals by its kind.
  - The ground under the sward is as dark as a root (the load lane's
    4e1de34, at my ask).
  - Bushes and the wood's floor (src/world/bushes.ts, built in Blender
    by tools/bushes/blender/bushes.py into public/bushes/bushes.bin,
    249 KB, no texture): creeping juniper, broadleaf shrub, fern and a
    round-leaved herb, each with a near build and a lite one. Leaves are
    cards whose outline the shader cuts from the uv. Sky occlusion is
    cast in Blender; under a crown the sky is cut again by where the
    cover stands. Placement: juniper where rock is a few metres off and
    on steep alpine slopes; shrubs by one tree in five at the wood's edge
    and on wet ground; ferns and herbs under every spruce and poplar.
    In all: 551 juniper, 755 shrub, 9812 fern, 4173 herb. One instanced
    draw a piece and level, rewritten only when the lens moves a metre
    or the chunks in view change. Juniper and shrub cast shadows.
  - The phone gets lite builds only and shorter reaches: bushes 100 m,
    ferns 26, herbs 18 (desktop 170, 48, 36). No new texture.
  Frame cost against main, 3 rounds, phone then desktop:
  02-wolf-meadows 2.9→3.1, 10.0→10.0 ms; 07-forest-edge 2.7→3.7,
  8.4→9.5; 03-dragon-road 3.8→5.0, 7.7→9.4 (before the phone's reaches
  were cut).
  Not done: bushes in the far tier past 170 m (they shrink away); the
  grass under a tree's crown still sees the whole sky; tall grass reads
  flat khaki at noon; no berries, catkins or blossom on the shrubs.

- 2026-12-13 · people 10 · Face pass 2 on the shared base, from the
  lead's read of sheet 1. One round each; everyone is rebuilt.
  - Skin was orange and even. The base colour is quieter (46% toward
    its own grey, was 30%) and darker. Cheekbones, nose and brow are
    sun-dark and browner on every face, more with `weather`. Under
    the jaw the skin is paler. The blood in the cheeks is a darker
    red, not a brighter one.
  - Beards and moustaches looked pasted on. They are still shells of
    strands over the skin (a hair card's job, rooted where it grows).
    Now the shells thin to single hairs over a wide ragged edge, the
    outer shells first. Hair is in locks wide enough to see across a
    yard, dark at the root, with a crest that catches light. Grey hair
    has yellowed and ash locks. The skin under a beard is skin in
    shade with roots in it, no longer the hair's colour laid flat.
  - The healer's hood was a flat white shell with a red line. It has
    a thickness (5.5 mm, a rolled rim), crossing folds where it
    hangs, painted folds and creases, washed linen for paint white,
    its own shade where it turns in to the face, and two rows of
    stitches for the line. The cowled raider wears the same.
  - Eyes read painted on. From within 3 m the upper lid's shadow lies
    on the ball (figure-material.ts, the socket term), and a thin wet
    line of light runs along the lower lid. Both fade out by 3 m, so
    the eye at play distance is unchanged.

  Texture memory, for the load lane. A body's maps per tier:
  - anyone but the player: skin colour, skin relief and hair colour
    at 1024; the other six at 512; the eye's three at 256. About 26
    MB on the card with mips, uncompressed, a body.
  - the player (and Marat): nine maps at 1024, the eye's at 512, and
    one more 1024 per coat worn. About 55 MB.
  - at most five NPC bodies are held at once, three on a phone
    (people 11): about 130 MB, or 80 MB. Not measured on the card;
    these are sums of sizes.

  Not done: no hair cards beyond the shells; the moustache is still
  dense and dark at its middle; the hood's folds are soft, not
  creased cloth; the eye has no depth of its own (the iris is not
  parallaxed under the cornea).

- 2026-12-13 · people 11 · The people against the load budget
  (docs/FEEL.md, 9ad4f11), on the lead's order.
  - One set of maps for the dead: the riders of the host and the
    Guardian are the wight's body in their own cloth map. Their own
    bodies (ghost, guardian) are gone. A ghost's skin, hair and eyes
    take V1's colour for his look in the figure's shader (a uniform,
    no new program), so the four ghost looks differ again.
  - At most five built NPC bodies are held at once, three on a phone.
    They are let go past 70 m, was 190 m.
  - Every map is lossless WebP. A body with its maps is 2.1 to 3.0 MB
    to fetch, was 0.9 to 1.0 MB lossy; the rider's is 6.5 MB, was
    1.95 MB. Memory on the card is the same.
  - The figure's code is fetched when a body is first needed; the
    riding views no longer import it at the top.
  - Face pass 2 adds no map: the same twelve a body as before.

- 2026-12-13 · zone 8 · The horse and the herd on the zone's light, and
  what the beasts cost to load (3c7b630, 8204b56; the pictures
  docs/look/horse/herd-night.jpg and docs/look/zone/horses-pass1).
  - horseLight is now surface() and lightSurface() (docs/look/LIGHT.md) for
    the rider's horse and the herd alike. Its own fill ignored the hour's
    measure of the light, which is why the herd was lit as at noon at
    21:30.
  - The coat is rough 0.8 to the light, wrap 0.2, edge 1. A smoother coat
    mirrored the sky as a blue line round a dark horse; the coat's broad
    shine stays the body's own term (horseSheen).
  - By day a flank is now lit by the sun's true share of it, a little
    deeper than the old join gave. Not retuned: the horse sits in the same
    light as the grass and the rider.
  - A beast's body is fetched when the first of its kind is given a view,
    not as the page loads (ActorViews.fetchBody). The boards call
    fetchBodies().
  - The beasts' maps are lossless WebP, made in tools/beasts/room/pack.mjs
    from the bake's PNG. The fur's locks are one shared file,
    public/bodies/pelt-f.webp, named by a body's `pelt.fur`.
  - Not done: a half-size relief and coat map for the phone. Each beast
    met costs about 19 MB on the graphics side at 1024.
- 2026-12-13 · trees · What the trees' pass 1 settled as it was built
  (src/world/trees.ts, tools/flora/; the approach is above):
  - A tree's normal rounds its whole crown, not each card. So the light's
    sky edge would blue all its shade: a leaf's edge is its own colour
    (`Surface.edge` 1), and a bole's mostly (0.6).
  - A leaf reads its cast shade from a place toward the sun, 0.13 of the
    tree's height off (a spruce 0.1). The shadow map cannot tell a
    crown's sunward leaves apart, and the lit half went black in blotches
    without it. A crown's own shade is never shut: 0.22 of the sun still
    comes down through the leaves (a spruce 0.3).
  - A tree's far level is crossed cards that wear a picture of its own
    near level, drawn by the script from the same limbs and cards. The
    middle spruce wears that picture too, with a third of its boughs.
  - The load budget (docs/FEEL.md). The title waits for the far level
    and the colour maps only: 11 KB and, on a phone, 233 KB of maps at
    half size. The middle level (206 KB) and then the near one (1.3 MB)
    are fetched after it and stood in as they land. The normal maps
    (1.2 MB) are fetched only by a tier that reads them, never by a
    phone. Every leaf is one shader program and every bole another, the
    spruce's differences in uniforms: the build has one program fewer
    than before the trees.
  - On the phone tier the near build is kept for four trees of a kind
    and the middle spruce gives way to the far one at 43 m (62 m by the
    tier's 0.7). Cut detail, not the thing.
  - The old generator stays in flora.ts for where the files are not
    there: the tests build the world without them.
  - Not done in pass 1: a willow and a birch (the river's trees are all
    poplars and the one elm); bark that reads less like a drawing; the
    middle spruce's boughs, which show as fronds.

- 2026-12-13 · people 12 · The dead's and the khan's headgear, on the
  lead's read of sheet 5 ("toys").
  - The wight's body, which the dead, the host and the Guardian
    share: a helmet of riveted plates drawn to a point with an
    aventail of small plates, and a dead face (grey skin, dark
    hollows for eyes, sunken temples and cheeks). Sharing one body
    keeps one set of maps, so the Guardian has the wight's face.
  - Altyn Khan: a tall headdress of red felt sewn with plaques of
    beaten gold and a neck guard of gold plates, in the spirit of the
    Issyk Golden Man. The reference is one public-domain photograph
    from Wikimedia Commons (File:Issyk Golden Cataphract Warrior.jpg,
    by Idot), kept in nalati-side/refs/museum and credited in that
    folder's index. Nothing is copied from it.
  - Gold is hammered in the colour and relief maps. The figure's
    shader has no metal, and none was added (a new program is about
    4 MB against the load budget).
  - Seven 512 px cloth maps for the motion lane's riders of order
    5.1, on the racer's, far rider's, kokpar judge's and steward's
    bodies. No new body file.
  - docs/look/people/face-pass2.jpg is pass 1 beside pass 2 at 1 m.
    Pass 2 is a modest step, not a new look.

- 2026-12-13 · zone 8 · A horse is solid, and the herd keeps off faces
  (06ab241, 679d28e; the pictures docs/look/horse/herd.jpg,
  herd-night.jpg and docs/look/zone/horses-pass2).
  - The dither through horses 9 m off was not a near fade. It was V1's
    window: any beast between the lens and the rider opened up, 2 to 3 m
    wide at that range. The horse and the herd no longer have it. A horse
    between the lens and the rider hides him.
  - A horse dissolves only within 1.5 m of the lens, gone inside 0.5 m.
    The grain is interleaved gradient noise, computed in the shader. It
    is not a blue-noise texture: the game has none, and one would be a
    new sampler in every body's shader.
  - People, the beasts and the trees still open a window to the rider
    (body-material.ts, figure-material.ts, pelt-material.ts,
    materials.ts). Not changed here.
  - The game's blocked ground starts at 51 degrees (combat.ts). The herd
    has its own stricter rule in herd.ts: no horse on ground over 35
    degrees (a rise of 0.7 in 1, across 3 m), at the spawn, in the choice
    of a grazing spot, in the look ahead and in each step.
  - A horse at a brink may step only to less steep ground. Stepping down
    a face is allowed only from well out on it (over 40 degrees), for a
    horse put there with nowhere better found.
  - The staged lens of the boards turns the near dissolve off (game.ts),
    so no board shows it. Not photographed.

- 2026-12-13 · zone 8 · The rider's window, narrow (faeb4ce; the picture
  docs/look/horse/rider-window.jpg). The lead's rule: a small hole on the
  rider beats losing him behind a herd horse.
  - A cone from the lens to the rider, 0.6 m wide and 0.9 m tall where he
    is (his head and trunk), so the hole is his own size on the screen
    and smaller in the body it cuts. Open in its middle, soft over the
    outer 45 percent.
  - It opens only in what covers him, never within 1.7 m of him (his own
    horse), and never in a staged shot (it is gated by uNearFade, which
    game.ts sets to 0 when the lens is staged).
  - The horse, the herd and the pelt (wolf, boar, leopard) share the rule.
    The pelt holds its own copy of the code, kept alike by hand.
  - From the saddle the game's lens looks over a herd horse's back, so a
    horse on level ground covers only the legs of his own horse and no
    window opens. It opens on foot with the lens low, or on a slope.
  - People and trees keep V1's wide window: other lanes' files.

- 2026-12-13 · order 5.1 · The ten riders (37f009d; the pictures
  docs/look/riders/board.jpg, row.jpg, row-34.jpg and day.jpg).
  - Ten named riders in src/game/data/riders.ts, written as one batch:
    each with his road, his horse (its own coat, points and white), his
    work, his race heat, his four answers and his line at a call.
  - Bodies: the rider lane's built bodies with their own cloth maps,
    512 px, no new full-size map. Racer: own blue, coat_white,
    rider_teal, rider_rust. Far-rider: own red, rider_black. Kokpar:
    rider_ochre, rider_sheep. Steward: rider_green, rider_plum.
    rider_crimson (in main) is unused: it read as the far-rider's red.
  - Within 40 m a rider always wears his built body. One is fetched at
    a time from 62 m and let go past 95 m. V1's figure is only for far
    riders. The horses are the clean-room herd with coat variants.
  - The day (55 s a game hour): in by his road from 6:30, the board,
    work, the races at 11:00 and 15:00 (two heats), work, the fire at
    18:48, out by his road from 22:24. The paths keep to open ground:
    a grid search around anything shut, laid at load 3 ms a frame.
  - A call (a happening): the nearest rider within 300 m, not racing,
    rides to the flank opposite the player, 16 m out, and back into his
    day when it ends.
  - Gestures: a tap of the gesture button, or on a name, greets; a hold
    turns through thanks, point and the raised whip. The nearest rider
    in 30 m, or the one named, turns and answers. A greeting near your
    horse with no rider in reach is still a pat.
  - Told apart: a test checks that every pair differs by more than 20 in
    Lab, in coat or horse, or by hat.
  - Gaps: the tack colour is shared; no whip in the hand; a call at
    night pops a rider from his fire seat to the picket; the stampede
    flank is fixed, not the live herd's heading; at the fire the name
    tags crowd; with ?cast=corner Erzhan is drawn by the cast, not here.

- 2026-12-13 · zone 5.13 · The cliffs and the scree (c76c849; the board
  docs/look/zone/cliffs-pass1 against grass-pass1).
  - Walls cover every face over 52 degrees, not only those over 60. The
    Veil's wall beside the fall is 52 to 60 degrees in places, and left
    as heightfield it was the same smooth sheet.
  - A wall is laid on the face, leant a quarter of the way to upright
    and 0.6 m proud of it. The heightfield stays behind it in the hill.
    Spaced in three dimensions, so an upright face is as covered as a
    leaning one. 1,373 walls.
  - A wall's foot is kept off a way only where it comes down on ground
    you can walk (under 40 degrees). A pad's margin had kept the whole
    wall behind the fall bare. The cave behind the Veil stays open.
  - The walls have no colliders. They stand on faces no one can climb.
  - Scree: 481 patches where the ground paints scree, on gentler rock
    ground, and at the foot of half the walls. The phone draws no far
    scree (58,000 triangles for a few pixels each). The board's phone
    sheets were shot before that cut, so they still show it.
  - Wet under the Veil and streaks down steep faces are in the rocks'
    one material, so the boulders by the fall are wet too.
  - Load (proxy, 3 runs each against the same build without them):
    - first-load memory 1,134 to 1,178 MB against 1,107 to 1,123
      (about +30 MB); the title 5.8 to 6.2 s against 5.8 to 5.9 s.
      HEAD was already over the 5.0 s title and the 1,100 MB target
      before this, from the trees.
    - frame: phone +0.1 to +0.5 ms, +14 draws, +230,000 to 330,000
      triangles (1.68 to 1.85 million at the cliff views, over the
      1.5 million budget); desktop within noise, +20 to 24 draws.
  - Tried and dropped: the far walls split into nine meshes over the
    zone to leave those behind the eye undrawn. It cost more draws and
    saved no triangles.
  - Not done: the far walls are the same 140 triangles everywhere. A
    lighter phone level would win back most of the triangles.

- 2026-12-13 · zone 8 · The sheep and the flocks (41f69b1, d5800db,
  91b58bc; the pictures docs/look/beasts/sheep.jpg, sheep-fleeces.jpg,
  flock.jpg, flock-wild.jpg, flock-wild-phone.jpg).
  - The sheep is a Kyrgyz fat-tailed ewe in fleece, 0.70 m at the
    withers, built by script like the other beasts on the wolf's 32
    bones. It replaces the code-built sheep.glb: `sheep` is now in
    PORTED in tools/bodies/make.mjs, so the code builder leaves it be.
  - Four fleeces (cream 46 percent, rust-pointed 24, russet 18, black
    12) by a sheep's own number. The job's flock and the valley's
    grazing flocks both use them.
  - The fleece hangs from the trunk: the trunk's hide keeps three tenths
    of the legs' pull (FLEECE in the anatomy). Without it the wool tore
    at a gallop.
  - Her gallop's stride is 1.6 m (was 2.0) and her jaw stays shut at a
    run. Her grazing neck turns were retuned for the new joints.
  - The grazing flocks: a sheep near the lens takes one of a pool of
    bodies (14 inside 70 m on the desktop, 5 inside 32 m on the phone,
    nearest first); the rest stay V1's instanced blocks in the same
    fleeces. A body is its own draws, so 34 of them is too many.
  - Their files are asked for once the rider has left the place he was
    first seen at, so nothing is on the title's path. skyviews.ts cannot
    see the title card, and game.ts is not this lane's.
  - The phone's maps: every beast's relief and coat are also written at
    512 (each channel halved alone) and the phone tier loads those. By
    the load budget's rule (twice the raw size) that is 4 MB a beast
    against 17 MB; not measured. Files: sheep 325 + 154 kB, wolf
    335 + 168, boar 260 + 186, leopard 343 + 224.
  - Not done: the sheep's head is plain (no Roman nose, little
    modelling), her wool's cards read as flakes close to, and she has
    no lamb. The near level of 14 sheep at once is 191,000 triangles.
    No phone frame or page-memory figure was taken.

- 2026-12-13 · trees · After the first zone board of the trees: the
  rider's window, and the spruce at 30 m and beyond (dcccbf5, 9c3d935;
  the pictures docs/look/trees and docs/look/zone/trees-pass1).
  - A tree opens the same window to the rider as the horse and the
    beasts (zone 8, faeb4ce): a cone from the lens, 0.6 m wide and 0.9 m
    tall where he is, soft over its outer 45 percent, and none in a
    staged shot. The trees hold their own copy of the code in
    src/world/trees.ts, kept alike by hand. The zone 8 line that says
    trees keep V1's wide window is out of date.
  - One difference, on purpose: a tree opens right up to the rider (a
    bole he stands behind, a bough across his chest). A body leaves the
    last 1.7 m alone for his own horse.
  - The dissolve's grain in the trees is the horse's (interleaved
    gradient noise), for the window, for leaves against the lens and for
    a spruce's parted boughs.
  - The middle spruce is its far picture on three crossed cards, with
    crossed curtains of branchlets for a third of its boughs. It has no
    flat bough tops: from the side each was a paddle. Two cards are 70
    percent of the crown's width from the diagonal; three are 87.
  - The far picture is of the tree stood straight, with its trunk only
    at the foot and one point of needles for a crown. The cards lean as
    the trunk does.
  - This was found on the phone sheet of the zone board at full size,
    not on the trees' own board: the trees' cameras stand too near or
    too far to show the middle level on a phone. A phone crop at full
    size is now part of checking a tree.
  - Not done: a near spruce is still tier on tier of one curtain; the
    spruce's point is a feathered bough, not a leader.

- 2026-12-13 · post · The look lane's approach to the post stack (zone
  thing 2 of its list; docs/REMASTER-ZONE.md).
  - The scene target gets a depth texture, and everything after the
    scene reads it. New passes live in src/gfx/post.ts; the engine keeps
    its bloom chain and its final pass.
  - Occlusion from depth at half size (a few taps round each point, then
    a blur that stops at depth edges), multiplied into the scene before
    bloom, fading out with distance so it never darkens haze.
  - Light shafts at quarter size: the bright sky round the sun, smeared
    away from the sun's place on the screen, added in the sun's colour.
    Off when the sun is behind the lens or down.
  - The tone curve keeps the game's shoulder and its mid-grey, and adds
    contrast about mid-grey in scene light. The grade loses the violet
    lifted into the darks and the paper tooth: both were the painting.
    Shade is cooled by a multiply, never a lift.
  - Each level sets its tap counts. The phone has every pass at fewer
    taps. Cost against the load budget is two small targets and three
    programs, to be measured.
  - `?post=old` draws the old final pass, for boards beside the new.
    It goes when the new look passes.
  - P's brush is not a screen pass. `?hand=plain` is V1's ground and
    grass, not the new ground without dabs: the dabs live in the ground,
    grass and terrain materials of other lanes. So this lane cannot
    delete the brush by a switch. It builds the stack; the lead has the
    list of hooks.
  - Depth of field comes after this, on its own strength setting, off
    in ordinary play.

- 2026-12-13 · post · The post stack's first pass as built (ebc77d7,
  412bcb5, b8b6f61; the pictures docs/look/zone/post-pass1).
  - Occlusion reaches 0.7 m, is strongest within 15 m and is gone by
    110 m. Its strength in the final pass is 0.9; a bright lit face
    keeps a little over half of itself. Its bias grows with distance
    (0.02 m plus 0.012 of the distance), which is what ends it far off.
    Its reach on the screen is held under a sixth of it; the sum is
    weighed by the reach as held, and there is none within 0.3 m of
    the lens. Weighed by the full reach, a rock a pace off went dark
    in bands: the first board showed it.
  - Shafts: only sky within about a third of the screen's height of the
    sun is a source, and the sky's own brightness is the measure, so a
    cloud over the sun dims them. Strength 0.45 of the sun's colour.
  - Contrast about mid-grey is 1.1. Colour is raised 12 percent only
    where it is weak. The shade's cool fill is a multiply of
    (0.95, 0.985, 1.045) at black, none by 0.42.
  - Taps: phone and low 6 and 12, medium 8 and 16, high 12 and 24, ultra
    16 and 32.
  - Depth of field is engine.fx.dof and engine.fx.dofFocus. Soft from
    twice the distance held sharp, and nearer than half of it. Its soft
    copy is made by the bloom's downsample and only while it is on.
    Nothing in the game sets it yet.
  - Haze was not changed. The shared haze (globals.ts, applyHaze) is
    already thicker low down, bluer over a short path and warm toward
    the sun.
  - Not measured: a real phone's frame, and page memory. By the budget's
    arithmetic the phone pays three programs and three small targets,
    about 12 to 15 MB.
  - The brush's hooks, for the lanes that own them: hand.ts's chunks are
    read by materials.ts (HAND_LAND, HAND_PAINT_*, HAND_HAZE_AT),
    grass.ts, terrain.ts, ground-paint.ts, quadruped.ts, horse-body.ts,
    body-material.ts and skyviews.ts; engine.ts makes the dab and stone
    textures; world.ts makes the press. `?hand=plain` is V1's ground,
    so the brush cannot go by that switch.

- 2026-12-13 · people 13 · Face round 3, on the lead's order: proved
  on the rider and Marat (cf7a898; docs/look/people/face-round3.jpg,
  pass 2 beside round 3 in three lights, with Pine Hollow's hunter),
  then rolled to the other nineteen on the shared base (da0e250), with
  sheets 1 to 4 reshot (c86635d). The builder's side is the rider clean
  room's 4225757.
  - Faces are judged with the sun at the side and behind as well as
    before them. Every earlier board was shot with the sun nearly on
    the face, which hides form.
  - The normal map was not the limit. At strength 0, 0.8 and 1.6 the
    rider's face was nearly the same at 1 m: the map held only pores
    and lip lines, and the forms themselves were shallow. It now runs
    at full strength (was 0.8).
  - The head has two fields. The mesh lies on the plain one. The maps
    are baked from a fine one whose folds are 2.5 times a living
    face's depth, because the sun throws no shadow of a brow or a nose
    on the face itself: a fold must turn far enough to shade itself.
    No sculpt pass in Blender was needed; the field holds a crease.
  - A face's values hang on baked occlusion (the orbit, the nose's
    root and underside, the folds, under the lip), down to 0.36 where
    it was 0.6. The shader takes it as grey shade. The red it put back
    into every hollow is under a third of what it was, the body's own
    warm bounce a half to two thirds, the red at the light's edge under
    a half. That red and bounce were the orange.
  - The skin's base colour is a fifth darker and less saturated (58%
    toward its grey, was 46%), its patches and mottle quieter. Lips are
    the skin's colour with more blood in it, not paint.
  - The eye is 1.17 times its size in pass 2, set 1.2 mm deeper, the
    pair 2.4 mm further apart. The lids open and shut through the same
    angle. The white is a warm grey, darker to each corner. The lids'
    shade is baked into the eye's own occlusion as the eye looks
    straight out, and is taken off the sun's light too; the shader's
    socket shade is kept at about half for when the eye turns.
  - Children and the akyn keep a full cheek: the base's cheekbone and
    hollow are a grown man's.
  - No new map and no larger one: the same twelve a body, at the sizes
    of people 10. Triangles are unchanged (rider 27,938).

  Not done: brows and lashes are still cards of painted hairs; beards
  are the shells of pass 2 (a pale lock of Marat's moustache lies in
  the parting of his lips, and a bearded man's lips are a pink shape
  in a dark beard); the front-lit face is still the flattest view, and
  sheets 1 to 4 are shot that way; the iris has no depth under the
  cornea; skin has no light through it but the ear's.

  The post stack of ebc77d7 landed during this round. The sheets are
  shot with it; face-round3.jpg was shot before it, both columns
  alike. With it a face has more contrast and holds, but an ear seen
  past the cheek at 1 m goes near black: occlusion from depth, which
  is the post stack's to tune, not the figure's shader.

- 2026-12-13 · order 4.7 · The screens, one Brass layout each (1558785,
  8bd5c18, b11441b; boards docs/look/screen/all/board-{p,l,d}.jpg).
  - Brass skins Menus' own panels (src/ui/screen/panels.ts): a frame
    with ram's-horn corners, brass caps titles, diamonds for toggles.
    The stances and the burst and ease buttons stay where Brass put
    them.
  - The journal has two tabs, Tales and Lessons. A verb is written in
    Lessons the first time it is used (flag verb:<id>; 17 lessons in
    src/game/data/lessons.ts), with how to do it on phone, keys, pad.
  - A tap on the map sets a pin; a tap near it takes it up. The pin is
    a brass post in the world, on the minimap and the map; it is saved,
    and taken up when the rider comes within 6 m.
  - The rider and horse sheet opens on K or the menu's Rider button:
    level, stats, gear; the horse's wind, gaits and tack.
  - A side job or a bounty is offered and paid on its own card; a tale
    keeps the old banner.
  - The held badge (Q, Y) is a weapon wheel of every weapon carried; the
    lit one goes round, a tapped slice wins, letting go takes it. A tap
    still turns the stance; with one weapon the hold swaps as before.
  - Chat: a rider's answer to a gesture is said in it. A desktop keeps
    six lines; a phone shows the newest.
  - A phone has a small minimap at camp and on foot, gone on an open
    ride (the quiet rule).
  - 102 items, 102 icons drawn in code (src/ui/item-icons.ts); a test
    keeps two from being alike to the eye.
  - The replay (tools/screen/all.mjs) opens, uses and closes each of 25
    screens on each of p, l and d: 75 of 75. A8, A9, A10 pass on it.
  - Not reached: the phone's chat line and the job card share the top
    left with the feed and the discovery banner, and can overlap them.
- 2026-12-13 · The yellow lumps in the camp's fold (f0a6aea, e841a97).
  - They were three V1 straw balls inside the corral by the gate, which
    the flock grazed into. They are three haystacks outside the ring on
    the east now.
  - A grazing sheep inside the bodies' range is never V1's block: she
    has a body or is not drawn. The desktop has 18 bodies, the camp's
    flock. The body is fetched as the rider moves off; boards wait.
- 2026-12-13 · trees · The phone picks a tree's build by the tree, not
  by the chunk (the load lane's ask: the flora at 09-cliff to 350k
  triangles or less, from 538k).
  - Measured first (tools/look/shoot-cameras.mjs --cost): of the 538k,
    287k are in view and the rest is the shadow pass. A chunk within
    43 m drew every spruce in it from the middle build, in the scene
    and again in the shadow map, out to 200 m.
  - Approach: on the phone a stand's chunks hold the far build only.
    The middle build is a pool of the nearest trees within 43 m, as the
    near build already is of the nearest 4. Only the pools cast shadow.
  - The desktop keeps its chunks: it has the room.
- 2026-12-13 · post · The occlusion near the lens (b8abcf7), after an
  ear went near black at 1 m.
  - Reach by distance: 4 cm at 1 m, 18 cm at 3 m, 0.7 m from 7 m.
  - A tap counts by the angle it stands at, at most once. The first
    form weighed it by one over its distance, which has no ceiling.
  - Strength 35 percent within 1.5 m, all of it from 8 m. Gain 4.
  - The numbers in the entry above (bias 0.02 m, strength by reach)
    are out of date where they differ.
- 2026-12-13 · The board's dry-stone walls and the load budget's sweep
  (e6178cf, 38e346b, d13e3d9, dd58e3d; docs/FEEL.md "The sweep").
  - A cliff wall stands only where the steep band through it rises
    18 m or more (src/world/cliffs.ts steepBand). The Veil's is 23-25
    m; the banks on the meadows' and the camp's hills are 10-15 m, and
    they read as stacked blocks. Walls went from 1,373 to 966.
  - Outcrops are broken and half buried: a third of each run missing,
    every block sunk 0.4 m and 25-45% of its height, leant 5-14°.
  - The phone's far cliff wall is its own 56-triangle build.
  - The physics' WebAssembly ships as physics/rapier.wasm, not as
    base64 inside the game's script (a build plugin in
    vite.config.ts; the dev server keeps the inline copy). The host
    must serve .wasm; on a wrong type it still loads, only slower.
  - The cliffs, scree and tuft are cliffs.bin, fetched after the
    title; rocks.bin holds only what the world waits for.
  - The horse's mask map is lossy WebP at 92 with exact alpha.
  - On the phone a body's normal and ORM maps are half size, and every
    body map's decoded picture is closed after upload. If a context is
    lost, a body's maps do not come back on the phone.
  - Figures are proxy; 7.4 takes them on a device.
- 2026-12-13 · The top of the screen is one stack (689b099).
  - The feed, a phone's chat line, a job's card and the banner each
    take a slot under the one before, laid out ten times a second
    (src/ui/screen/quiet.ts stack). One that would meet the minimap or
    the target frame goes below it. In a fight the way gives the top to
    the target frame; a phone's minimap stands under the way's lines.
  - The screens replay looks ten times a second for any two of these
    boxes over one another (two looks running) and fails the screen.
- 2026-12-13 · The riders and the props on the phone's budget (c9dabdb,
  7498d60). Measured at four places at 10:30, phone tier:

| Place         | Riders tris | Riders draws | Props tris in view |
|---------------|-------------|--------------|--------------------|
| Crossroads    | 78k         | 7            | 19k                |
| Camp          | 26k         | 3            | 65k                |
| East, 150,20  | 11k         | 2            | 113k               |
| West, -120,-60| 11k         | 2            | 4k                 |

  - Past 40 m (phone) or 160 m (desktop) a rider is his far figure:
    all ten one draw, 1968 triangles. On the phone the riders' horses'
    near level is inside 12 m.
  - Not reached: at the crossroads three riders stand within 40 m in
    their built bodies (52k triangles, 4 draws), over the 50k budget.
    Pulling the far line to 25 m would meet it at the cost of the built
    faces at 25 to 40 m.
  - The props are 64 m chunks that cull: 75 meshes, a view draws 12-21.
- 2026-12-13 · A body's maps after a lost drawing context (013eecf). This
  replaces the line above that said they do not come back.
  - The phone keeps each body map's file bytes and decodes them again
    on webglcontextlost. On restore the maps upload as they were.
  - Tested with WEBGL_lose_context on the phone tier while riding.
    Before, the rider came back black; now he comes back whole.
- 2026-12-13 · The valley's deer (9e85d70, d891095, eabb578, ef1ec22).
  - The deer is a maral stag, built as the other beasts are on the
    wolf's 32 bones: 10,324 / 3,494 / 877 triangles, maps 1024 (512 on
    the phone). DEER in beast-body.ts holds his gaits: walk 1.3, trot
    3.6, gallop 10.5 m/s, the critters' own speeds.
  - Antlers are tubes on the head's bone (ANTLERS in a beast's
    measures). The builder writes them last in each level and the file
    says how many triangles they are (pelt.crown), so a hind is the
    stag's file drawn short: BeastBody.setCrown(false). No second file,
    no second set of buffers.
  - He is sleek: locks only on the neck and the tail. On a short coat
    the locks read as stamps and a woolly fringe, and the bake's hair
    grain as wood grain; his trunk's grain is a tenth of the wolf's.
    His form is in the game mesh (shoulder, ribs, flank, haunch), with
    the coat lighter on the swells and darker in the hollows.
  - Sky views: one pool of bodies a kind (WORN in skyviews.ts). Deer:
    the desktop gives all fifteen a body within 150 m, since they are
    seen from far off and bolt at 32 m; the phone gives six within
    44 m, at the middle level. One in three is a stag, a hind is 0.92
    of his size beside his 1.06.
  - If a kind's body cannot be fetched, that kind stays V1's blocks at
    every distance. Before, a sheep near the lens was then not drawn.
  - The zone board has a seventeenth camera, 17-deer.
  - Not done: a hind has the stag's neck and mane; no calf; no velvet.
    Locks in a beast's own shade take the sky's blue (the pelt's
    sheen): seen on the mane's shaded side, and true of every beast.
    Cost by the budget's rule, not measured: 16 MB of maps on the
    desktop, 4 MB on the phone.
- 2026-12-13 · trees · The phone's flora by the tree, as built
  (50569c2).
  - Pools on the phone: 48 a spruce kind within 43 m and 14 a poplar
    kind within 63 m from the middle build; 32 rocks a kind within
    49 m; 48 reeds within 29 m. The near build stays the nearest 4.
  - The phone's grid is 4 chunks across. Measured at 2, 3, 4 and 8:
    4 has the fewest triangles; 2 has 35 fewer draws at the corner
    and 35k to 55k more triangles, which 04-rim and 08-lake-shore
    have no room for.
  - 09-cliff: flora 538k to 237k triangles, draws 124 to 95. Most
    draws at any zone camera: 241 to 179. 04-rim (1.53 M) and
    05-running-ground (3.7 M, the herd) are still over 1.5 M, and
    not from flora.
  - A cut not taken: the near build's shadow from the middle build's
    mesh, about 48k at the corner.
  - Not checked: a desktop frame by eye, and the rider moving through
    a wood on the phone.

- 2026-12-13 · people 14 · Face round 4, on the lead's order, on
  everyone (7fb06f6; docs/look/people/face-round4.jpg, round 3 beside
  round 4 at 1 m for the rider, Marat, the smith and the far-bank rider,
  the post stack on). The builder's side is the rider clean room's
  0ddb413.
  - Every hair is a drawn stroke, root to a pointed tip, from one
    rasteriser. Brows, lashes and beards were noise before.
  - A beard is cards rooted in the skin, not shells of the skin: roots
    scattered where the beard grows, flat locks on the skin and longer
    ones over them that stand off it, each lock growing the way hair
    does there and moving with the skin under its root. A lock on the
    upper lip ends at the lip's red, so the lips are clear. A
    moustache's ends are long locks swept out and down; the tufts hung
    under the mouth's corners, and the bar, are gone.
  - The brow lies on the ridge over the orbit, found on the head, and
    is 430 hairs. Lashes are 52 to a lid, shorter, in tufts.
  - The iris is a bowl in the eye's relief, matt, in a wider dark ring.
    The eye's catch of light is the cornea's alone.
  - The head's occlusion also holds the shade of a high sun before the
    face (under the brow, the nose and the lower lip), for the view
    with the sun in front.
  - The dark upper half of every ear was paint, not the hat's shadow:
    the hair's colour was laid on the skin above the hat's line, ears
    included. An ear is bare now. The shadow map is 1 all over an ear.
  - The locks are paid for in the body's level of detail, which holds
    at 13,900 triangles: a bearded man under a fur hat has about 13
    percent fewer triangles of skin and coat (the hunter's skin 3,935,
    a beardless man's 4,542). No new map and no larger one.

  Not done: sheets 1 to 4 are not reshot on round 4. A beard's edge is
  blocky at full size on the 1024 hair map, most on Marat's white
  beard. A long beard still hangs as pass 2's two lofted sheets under
  the new locks. Hats' fur, the hair under the hat and the sideburns
  are still painted noise. Everyone has the same brow. There are no
  lower lashes. The iris has no refraction. The clothes pass (folds
  baked into the cloth's relief) is not started.
- 2026-12-13 · 5.7 · The board and the days of the clock (e1e1491).
  - The valley counts days: the game gives logic.clock() the sky's hour
    each frame, and an hour earlier than the last is the next day (past
    midnight, or a sleep to dawn). Debug and staged hours count too.
  - A result is kept in the save for 24 hours of the clock a day
    (logic.keep / kept). It is for the calls (5.4) and the rivals (5.5).
  - The board deals three a day from one pool: V1's bounties near the
    rider's level, and twelve everyday jobs (src/game/data/jobs.ts) at
    any level once their chapter is reached. Taken jobs stay over the
    night. A job done that day is not put up again that day.
  - Proof: tests/board.test.ts, seven days at three points of the story,
    three seeds each.
  - Not done: the riders reading the board do not take its jobs. The
    board's screen is the existing one, unchanged.
- 2026-12-13 · 4.9b · The sound of the opening is one table,
  src/play/opening-sound.ts, that combat.ts and game.ts play from. For
  each body (wolf, boar, man) it holds the warning, the cry and the
  last sound. It also holds the blow on each body, each enemy blow,
  the foot on each ground (snow added), the camp by the hour, the
  screens, and what the story tells the player.
  - The man in red has a voice, made in code with no words: man_grunt
    as he gathers for a blow (it was the rustle of cloth), man_hurt,
    and man_fall. All three are in VOICE_IDS, so the voices setting
    sets them.
  - A boar's hide takes every cut as the heavy one. A man's coat lays
    cloth under the cut. A blow on a man's guard is steel on steel
    (it was a flesh hit).
  - The camp has its own bed, camp_life: voices too far to make out, a
    churn and an axe. It plays 0.35 at dawn, 0.7 by day, 0.55 at dusk
    and 0.12 at night, among the yurts and to 40 m past them. The
    steppe's birds and crickets stay under it everywhere.
  - Nothing played a sound for a quest begun after the first, a quest
    step, a quest done, an item or money gained. StorySound now plays
    one: a stinger holds the next 1.2 s and a small sound 0.25 s, so a
    quest's reward is not heard over its stinger.
  - Proof: tests/opening-sound.test.ts walks 14 enemies, the sabre and
    the bow, 7 strike kinds read from the minds' files, 7 grounds, 4
    hours, the screens and the story's events on a real bus. It renders
    the four new sounds: each peaks under -1 dBFS and the loop has no
    step at its seam. tools/gate/listen.mjs on the build passes with
    all 175 heard.
  - Not done: no score was written for the first act. The opening plays
    the director's existing states, and the ride is the dombra's beat
    (2.11, tests/corner-sound.test.ts). No sound is recorded or
    generated, so nothing needs a credit. Nobody has heard the new
    voices; Jake can overrule them on the listening page.

- 2026-12-13 · 4.4 · Chapter 3: choosing him, the whistle, the framed
  view (4ea02ff, e5ad856).
  - Three stallions run in the herd: Kara, the dark bay with the blaze
    (bold); Boz, the grey (proud); and Sary, the dun with the dark
    stripe (shy). Each has his own manner: how wary he is, his pace,
    and how long he looks back. A stallion looks back and stands while
    you are on foot 4 to 45 m off. You choose one by leaping onto him.
    The other two bolt and are gone. The one you chose wears his coat
    for the rest of the game (flag horse:coat:<id>). An old save is the
    bay.
  - The horse chapter has a new last step. You walk away from him,
    whistle, and swing up as he comes. Coming to the whistle, he can be
    taken from 5 m at more than a walk (3.2 m standing). He keeps his
    pace for 1.5 s, and a gallop stays held, so he never stops. The
    objective is mount with run: it needs him moving faster than
    2 m/s.
  - The first time you reach a vista, the camera holds for 6.5 s over
    the land it is for. The rider stands at the foot of the frame, and
    the lens stands on a side clear of trees. Walking 4 m ends the shot
    early (src/play/vista.ts). This replaces V1's banner.
  - Proof: tests/riding.test.ts has three stallions looking back, two
    of them chosen, broken and coated. tests/logic.test.ts walks the
    chapter. A bot run from mq_horse:0 to mq_bow:0 had every step done
    and 0 deaths; the whistle took 21 s. The A3 and A4 machines passed
    on a scratch build. tools/clips/whistle.mjs timed his neigh at
    1.2 s, saw him at 2.9 s and mounted on the run at 7.1 s.
  - Not done: the three coats use the existing horse body and its
    coat colours; Fable builds any new look. The other four vistas'
    look points are set but not shot.
- 2026-12-13 · 5.4 · The five calls (14713fd).
  - V1's happenings are calls: src/play/calls.ts, which has no three.js.
    Each call puts up a sign that carries 300 m: horn, dust, smoke or
    birds. Happenings start within 300 m of the rider (it was 170).
  - Each call asks its own thing: stay between wolves and flock, turn
    the herd's front before the brink, keep the camels walking and meet
    raiders, lead the foals in, shadow the column unseen.
  - The result is kept for 24 hours of the clock: whole/short,
    turned/over, through/robbed, in/out, followed/seen/lost.
  - Well answered, the call sets its quest's flag. The wolves' quest is
    still done by its four kills. Badly answered, the quest goes.
  - The procession is no longer a fight; its ghost spawn group is gone.
  - Proof: tests/calls.test.ts, a scripted bot rider at the horse's
    paces, well and badly for each call. Its wolves and raiders are a
    stand-in for the encounter sim.
  - Not done:
    - The browser bot does not play the calls.
    - The riding herd is not steered by the stampede's front.
    - Nothing draws the signs, camels, foals or column. The spec is
      handed to the Fable lane.
    - The kept results do not yet change what is drawn.
    - The wolves' lamb count is keyed by the live wolves' order, so it
      can be off by one when a wolf falls.
- 2026-12-13 · 5.13b · The valley's air by place and hour is one
  table, src/play/valley-sound.ts. game.ts sets six beds from it once a
  frame.
  - Places: the camp, Heron Marsh (its reeds, then 50 m past), the
    ridge, and the meadow. The ridge goes by the ground's height: none
    under 20 m, all of it from 60 m. The meadow takes whatever share
    the others leave.
  - Two new loops, made in code: marsh (seven frogs over the hiss of
    the reeds) and meadow_insects (grasshoppers' rasps). The marsh is
    at 0.2 by day and 1 at night. The meadow sings in the sun and has
    crickets at night. The ridge has wind_high, a loop that nothing
    played before.
  - The camp at night goes from 0.12 to 0.3, a few voices low at the
    fire. At 0.12 it sounded like the open meadow at night, and the
    test caught it.
  - Proof: tests/valley-sound.test.ts. Four real places at the four
    hours: none is silent, and no two have the same leading beds. The
    new loops peak under -1 dBFS with a clean seam.
  - Not done in 5.13b: each call's sign heard from 300 m (the calls of
    14713fd draw signs but play no sound), the races and kokpar beyond
    the sounds they already had, people at their work away from the
    camp, the greetings (people keep text), and a score for the open
    valley.
- 2026-12-13 · 5.5 · The races (fa8df38).
  - Each route's three rivals are named riders of the ten. They keep
    V1's paces (beat silver, scrape bronze, between gold and silver),
    less 1.2% for each day of the clock, down to 88%. The player's
    best does not stand for ever.
  - His best run is his ghost. It is kept in the save as a sample every
    0.2 s (a blob per race) and rides from the line on the next ride.
  - V1's medals and their tack rewards are unchanged.
  - Proof: tests/races.test.ts. The bot rides each route, and on the
    second ride the ghost is there. The first rival's time has fallen
    by day 3.
  - Not done:
    - The ghost is drawn as an ordinary rider. Its look is with the
      Fable lane.
    - The race board does not show the rivals' times or the ghost's.
    - The browser bot was not run.
- 2026-12-13 · 5.13b, 4.9b · The rest of the valley's sound is in
  src/play/valley-sound.ts (8dcd878).
  - Each call's sign is played where the call is now, as it goes up
    and again while it is up. The horn (the wolves, the storm) every
    20 s. For the stampede, the herd's thunder (the stampede loop,
    which nothing played before) as a bed by distance, and a far
    whinny every 9 s. For the ambush, the caravan men's shout every
    12 s. For the procession, crows rising every 14 s.
  - Bar: at 300 m each sign is no fainter than a wolf's howl from
    there, by the engine's own falloff (now exported as falloff).
  - The races and kokpar go through RideSound, named as RidingHost's
    callbacks. The countdown ticks; a course starts on the horn and
    kokpar on the whistle. Checkpoint and finish have their own
    sounds. A medal brings the crowd. Grab and steal play
    kokpar_grab; a goal plays kokpar_score and the crowd. Before
    this, kokpar_grab, kokpar_score, crowd_cheer, checkpoint, finish
    and countdown were never played.
  - Greetings: a rider who answers a gesture is heard as a voice, not
    a word. There is a new man_greet ("hey-o", "hey", "mm-hm"), and
    the raised whip plays man_call. The words stay as text: section
    6's speech measures (a TTS plus UTMOS) are not on this machine,
    only whisper-cli.
  - The score has an act: music.ts THEMES. The first act's score is
    the rider's: dombra-led, on a motto that rises a fourth and a
    fifth, and the horse's feet play that motto. It plays until
    chapters 1 to 4 are done. Then comes the open valley's score:
    flute-led, long notes, one phrase in three left silent, and the
    feet walk down the scale. The theme sets explore_day's phrases,
    the gallop's kobyz cry and the hoofbeat tune. It rides on
    setMusic's third argument.
  - Three new sounds, made in code: man_call, crow_flock and
    man_greet.
  - Proof: tests/valley-sound.test.ts (9 tests). tools/gate/listen.mjs
    passed: all 180 heard on a build of HEAD.
  - Not done:
    - A rider who takes the flank at a call shows his line but is not
      voiced.
    - The people at their work away from the camp have no sound.
    - Dusk and night keep one score for both acts.
    - Nobody has heard the new sounds. They are on the listening page
      for Jake.
- 2026-12-13 · 4.7a · The settings, the pad and the save (3860f4c;
  load lane).
  - The settings live in src/ui/settings.ts and are kept in
    nalati.settings. The older names (look, inv, aim, vol, gfx) are
    still written beside the new ones, so an older build on the same
    origin reads its own. A new journey never clears them.
  - The four volumes are music, sound, voices and the world. Voices
    are the calls of people and beasts (VOICE_IDS, 9220703).
  - Look speed is set three times, for touch, mouse and pad. The pad's
    is a multiplier on its right stick.
  - Keys: 21 things can be rebound (BINDABLE). A key given to one thing
    is taken from whatever had it, including the arrows and the other
    second keys. Escape stays the pause and can't be given away, so a
    player can't lock himself out. The mouse buttons aren't rebindable.
  - The left-handed layout mirrors the whole thumb cluster into the
    bottom-left corner, along with the horse's box. In a fight on a
    phone held upright, the rider's plate moves to the right. The stick
    goes under the right thumb.
  - Button size is 0.85, 1 or 1.2. Text size zooms the HUD's words and
    the panels: 1, 1.15 or 1.3.
  - The pad has its own glyphs, drawn in CSS: the four face buttons in
    their colours with their letters, the bumpers and triggers as tabs,
    the cross as an arrow.
  - Every colour that carries meaning also has a shape:
    - An item's worth has marks (◆ to ◆◆◆, ★ for legendary).
    - A crit's ticks are longer, a head shot has a dot, a kill a ring.
    - Low wind shows ▲ by the gait.
    - On the minimap an enemy is a triangle, the herd a square and the
      horse a ringed dot.
  - There are five graphics levels, the phone tier included as
    "Light".
  - The save's second copy is nalati.save.v2.b. It is the save that was
    there before each write, if that save read whole. A save that is
    cut off or spoiled (it says no version) is put back from it. One
    that an older or newer build wrote keeps its own rules. A new
    journey clears both.
  - The journey file is the save's envelope marked
    nalati: "nalati-journey". A page that has read one saves nothing
    more, so a save on leaving can't write over it, and the page then
    starts again from the file.
  - No probe flag. The "every setting the other way" run writes OTHER_WAY
    into the page (tools/hands/hands.mjs --other).
  - Proof:
    - tests/settings.test.ts (7 tests).
    - hands --other: all 25 of 25 lines on the phone, keys and pad, and
      the same as the settings begin.
    - tools/saves/journey-file.mjs: a journey written in Chromium from
      the pause panel is read in WebKit from its pause panel, with
      level, tenge, kumis and flag the same. A spoiled save comes back.
    - The screens replay: 75 of 75.
  - Chapter 1 isn't built yet (order 4.2). The hands table, all 7.16
    verbs on the courier's ride, stands in for it. 4.2 should run the
    pad and --other on chapter 1 when it lands.
  - The hands replay had been broken since 8f0178b: G.calling went
    into the horse's mind. tools/hands/page.js now reads
    horseSense.mind.coming.
- 2026-12-13 · 5.6 · Kokpar (2f3b321).
  - The snatch: the rider picks up the goat at up to 12 m/s (a fast
    canter), within 2 m. V1 needed under 8.6 m/s. Taken above 8.6 m/s,
    no rival is near enough to start a tug.
  - The shoulder: hold pressed, beside a rival carrier and no more
    than 1.5 m/s slower than him, knocks the goat loose. V1's pull
    and tug to steal still works.
  - The second match is kokpar_naiman: the Naiman, four named riders
    in black. It is offered at the far end of the field once the
    camp's match has a rank. They play differently: all four hunt,
    none guards the kazan, and they never tug. A Naiman beside the
    carrier for about half a second shoulders the goat loose, unless
    the rider holds (braces).
  - The lost lambs of sq_lambs are snatched from the saddle by the
    same snatch (riding.ts snatchLamb, director.snatch). It works at
    a canter, not at a gallop. On foot the walk-up take is unchanged.
  - V1's ranks stay (6/4/2). Every rank of both matches now wins
    tack: the camp's bronze adds the studded bridle; the Naiman give
    the red tekemet, the silver bridle and the embroidered blanket.
  - Proof: tests/kokpar.test.ts. The bot wins both matches at six
    seeds, and an unbraced carrier loses the goat 7 times to the
    Naiman against 3 to the camp. A lamb is snatched at 8.6 m/s and
    missed at 14.8 m/s.
  - Not done:
    - Nothing draws the shoulder or the reach down for a lamb. The
      spec is in notes-for-fable.md.
    - The HUD has no prompt for the shoulder or the brace.
    - The browser bot was not run.
- 2026-12-13 · 5.6 · Kokpar's shoulder and brace prompts (6009cb2).
  - They are the HUD's one prompt, with its brass look unchanged.
    Beside a rival carrier at his pace it says "Shoulder him". Carrying
    with a Naiman close, it says "Brace".
  - The prompt shows the hold's key: the dodge key on a desktop (Ctrl)
    and LT on a pad. A prompt with btn 'block' presses block.
  - On a touch screen, a tap of the prompt holds for 0.6 s, which is
    long enough to brace through a barge. This applies only in a match.
  - Proof: tests/kokpar.test.ts. Both matches offer the shoulder; only
    the Naiman match offers the brace.
  - Not done: no frame was shot in the browser.
- 2026-12-13 · 5.2 · The chat is src/play/chat.ts. Each line has a
  condition, asked of the valley in the frame it is said. Its words
  are made from that same valley (ChatWorld, filled by game.ts
  chatNow).
  - The lines, first true first:
    - a call within 300 m, in its own words;
    - the storm on us;
    - a storm building, named by its compass quarter, when its edge
      is within 900 m;
    - who beat your time today, and his time (I beat it, if it is the
      speaker);
    - that you won;
    - what a call left behind, while the valley keeps it;
    - the named place the wild herd is near (never a secret, a barrow
      door or a yurt);
    - a rider's own race still to come, at eleven or three;
    - dawn, dusk away from the fire, and the fire.
  - Who talks: the nearest rider in the valley within 45 m who is not
    racing. A line comes every 24 s at most; a call or the storm on us
    may come 6 s after the last line. The same words are not said
    again within 5 minutes. Nobody talks during a conversation or
    under the mounds.
  - The riders' gesture answers obey the same rule. Eight answers
    claim the hour, the road, the mounds, the water or a race to
    come. Each is given only while its claim is true, and a plain
    "Salem." / "Rakhmet." / "I see it." / "Ha! Another day." is given
    otherwise. valley-riders.ts takes an answerLine hook for this.
  - It shows in the HUD's chat from order 4.7: one line that fades on
    a phone, a panel on a desktop.
  - Proof: tests/chat.test.ts (13 tests). Every line's condition is
    asked both ways, with its words checked. Every claiming answer is
    checked both ways. Any answer whose words claim the hour, day,
    road or place must have a check. A thousand random valleys
    produced 10 kinds of line, and every line said was true where it
    was said.
  - Not done:
    - Riders do not talk to each other.
    - The thirteen people of the camp are not in the chat.
    - No line says what the eagle, the board or the kokpar did.
    - Not seen in the browser.
- 2026-12-13 · 4.8a · The valley's light, pass 1 (baa254d, 94c09d5).
  Board: docs/look/zone/light-pass1 (hero.jpg looks toward the light).
  - The bar is Jake's: stylized realism, a warm key and a cool shade,
    air in layers, clouds as masses. Judged against real photographs
    and the reference frames' approach; never against a painting.
  - The stopped look lane's palette patch is taken and carried on. No
    violet in the land's shade or in the air: a blue-grey haze, an
    olive bounce from the ground, a three-stop sky. The evening's key
    is gold (0xffb468 at 3.6) and the evening is exposed 1.18.
  - Clouds are two kinds. The deck over the valley is the old sheet,
    drawn only where the eye looks up. Low in the sky stand banks,
    laid on the sky by bearing and height, their billows lit from the
    sun's side. A marched slab was tried first and dropped: at twelve
    steps it was grain and curtains, and more steps cost a phone too
    much.
  - A clear day's cover is a third of the sky, not half. One function
    (cloudThreshold) turns the weather's cover for the sky and for the
    ground's cloud shadows, so they still agree.
  - The hand's hard step between two grounds is a blend (HQ, 0.09 of
    the value's range). The far land read as cut shapes of flat paint;
    it is lit ground now. A far drift of flowers is a tint.
  - Shafts: each ray opens into a fan, so a trunk's edge is soft; they
    are up to 2.2 times stronger with the sun low.
  - Cost: nothing new is drawn, fetched or compiled. The sky reads its
    one cloud map up to 20 times a pixel where a bank is, 6 elsewhere.
    Phone tier at the zone's cameras: 176 draws and 1,333k triangles
    at most.
  - Not done: clouds that lie in the hollows, moss, the far ground's
    detail, the ranges' facets, noon's flat sheets overhead. A real
    phone's frame is not measured.
- 2026-12-13 · look · Jake on five before/after mockups: "Any of the five
  is good what do you think is most possible to achieve". Claude: day is
  look 4 (bright alpine noon), evening look 3 (golden hour); both sit on
  the light model's own day and evening and light pass 1 is most of the
  way. The shared work is trees, ground cover and moss; look 2's shafts
  in the woods if usage allows. Mockups judge light and mood, not finish.

- 2026-12-13 · 4.5 · Chapter 4: the still moment, the reins dropped,
  the long lane (fa19f7e).
  - The still moment is a bonus, never a penalty (src/play/bow.ts). A
    shot loosed at the gallop with no hoof down, or within 0.06 s of
    the last one leaving, gets power x1.3, speed x1.2 and knock x1.4.
    A "Still moment" floater says so. The aim uses the shot's own
    speed, so on the beat and off it the shot comes down where it was
    aimed.
  - Chapter 4 now runs: the butts, the reins, the lane, wolves from
    the saddle, then Erbol's javelins.
    - The reins: at a canter or more, put up the bow and let the
      stick go. He holds his line for 4 s within 0.2 rad. This is
      his first: from the lesson on, the bow up and the stick let go
      keep his pace instead of going slack (player.reinsFree).
    - The lane: seven marks 9 m off the long lane by the cairn,
      (10,-20) at yaw π/8. Five hits at the gallop are needed, on the
      beat or off it.
    - The wolves now count only from the saddle.
  - Saves made in the chapter before these steps go on by two at load
    (logic STEPS_ADDED), and keep his first.
  - On a phone, with a bow or javelin raised, the look thumb slows to
    0.4 dead on a beast, and the lens keeps 0.7 of a running beast's
    bearing. It never moves the aim by itself (bow.ts AIM_HOLD).
  - Proof: tests/still-moment.test.ts. The gait model's own window is
    tested, and real arrows flown by Encounters at a wolf 29 m off
    scored 16 on the beat against 12 off it. Shots at four ground
    marks came down within 0.3 m on and off the beat. The chapter's
    bot run did the butts, the reins (second try) and the lane (5
    hits in 15 s).
  - Not done:
    - The bot cannot yet shoot wolves from the saddle. It fought them
      on foot and blocked at mq_bow:4.
    - The first-person arms, bow and javelins, and the bow's draw
      ahead and behind in the saddle, are spec'd for the Fable lane
      (scratchpad notes-for-fable.md). The view is the existing one.
    - The lane marks use the butts' mesh.

- 2026-12-13 · 4.5a · The pass (fa19f7e).
  - One system (src/play/pass.ts). A blow from the saddle goes to the
    side the nearest foe is on. Its force is the weapon's own, plus
    what the speed adds, times how well the line fits:
    - the lance: head on;
    - the sabre and the axe: the flank, from shoulder to quarters;
    - the bow: any line;
    - the javelin: ahead.
    The spear at a gallop is the lance.
  - A pass that strikes nothing at a canter or more carries him on
    his line for 1.3 s, turning at a quarter of his rate.
  - A blow of 0.85 or more throws a rider.
  - Wolves come for the hocks: 1.9 m behind the rider and 1.3 m out,
    on the side they are on. They keep 4 m wide while ahead of him,
    so they never cross his front.
  - Proof: tests/pass.test.ts rides each weapon's pass at each gait
    past a post. The force rises with speed, and the lance head on at
    a gallop (1.25) is the heaviest. The sabre at a canter is 0.72,
    so its own pass lands heavy. On the real Encounters, a wolf
    reaches the hocks and is stopped by the sabre and by the bow on
    each side. tools/clips/hocks.mjs replays it in the game: stopped
    on his right with one cut, on his left with two (the first cut
    landed mid-snap).
  - Not done:
    - An enemy rider is not yet thrown. Only the player is, and his
      fall is still the riders' own roll in riders.ts.
    - A heavy cut does not break a wolf's bite already begun.
- 2026-12-13 · 5.3 · The people's days are src/play/people-days.ts.
  Each of the thirteen has legs from 4 to 4 by the sky's hour, plus
  a storm place. personAt(id, hour, storm) depends on those alone, so
  a person keeps no time of their own.
  - The camp's day:
    - asleep in their yurt (the five camp yurts of props.ts, the
      Elder's and the healer's);
    - a chore at first light (the pole, the corral, the butts, the
      hearth);
    - their post from 7 (V1's NPC_SPOTS, so the story finds them
      there);
    - the midday meal and the evening meal on the fire's outer ring
      (5.4 m; the riders hold the inner 3.3 m);
    - the evening at the fire, and to bed between 20.5 (the children)
      and 23 (Saule).
  - The far ones:
    - the Kokpar Master walks out to his field and back to the fire;
    - the Steward comes in to eat;
    - the Horse-Master and the Berkutchi keep their own doors.
  - In a storm (the cell within its radius + 30 m of their post):
    - Marat, Timur and Erbol hold the corral;
    - the smith and the trader cover their goods;
    - the healer waits at her door;
    - the Elder, Saule and Aruzhan go under felt;
    - the Horse-Master watches his herd.
  - The walks are A* on a half-metre grid over open ground, with half
    a metre of room each side, then pulled straight. They are laid in
    the game 2 ms a frame. A walk off the day (to the storm, or after a
    rest moves the clock) hurries at 2.1 m/s; further than 60 m, the
    person is put there.
  - The story comes first. Anyone with a mark, or the giver of a
    chapter that can be taken up, keeps to their post, awake. Someone
    spoken to stops where they are. Someone inside is not drawn, but
    their talk spot stays at their door: spoken to there, they come
    out. This keeps every quest and shop open at any hour.
  - The director's talk spots are moved with them. director.ts is
    untouched.
  - Proof: tests/people-days.test.ts (8 tests, the real world). It
    checks:
    - each of the thirteen at 2, 10 and 20 and in a storm at four
      hours;
    - the same hour gives the same place;
    - no one moves further than a walk in any minute of the day;
    - every place and every walk is open ground;
    - each seat at the fire is held by one person only, and the seats
      are clear of Saule and of the inner ring.
    In the browser, a build of HEAD with the clock set to 12.5 and to
    2.5 had them walking to the fire and to their yurts, with no
    errors.
  - Not done:
    - Sitting, eating, sleeping and carrying use the four loops there
      are (sit, stir, hammer, guard). New motion is 5.3a, the look
      lane's.
    - No sound for the people at their work.
    - Their walks do not step round each other or the riders.
    - 7.9's board and save parts are not part of this order.
- 2026-12-13 · 5.8, 5.11, 4.7b · Your name and your yurt as systems,
  tack, and photo mode (36dce97, c554825; load lane). The looks are
  the Fable lane's, specced in its notes.
  - The names, in src/game/home.ts:
    - You arrive as Kenzhe's child.
    - The One Who Stayed On, when chapter 3 (the stallion) is done.
    - Bringer of the Mares, when chapter 6 is done. Chapter 7, which
      brings the mares home, isn't built, so 6 stands in for it.
    - Storm-Rider, when chapter 12 is done.
    - Each name is a flag, name:1 to name:3. A later beat gives every
      name before it. On load, a save from before the names comes up
      to where its chapters stand.
    - The names are mine, written in the game's voice. The words
      people can change them.
  - What each name opens:
    - The first: the elder offers "Sit at the elder's fire", the rest
      the bard already gave.
    - The second: the feast (chapter 9, not built yet). opens('feast')
      is ready for it.
    - The third: the smith sells the Silver-Bossed Saddle. Vendor
      entries now take a flag, and an entry with one stays out of
      stock until the rider has that flag.
    - The horn at the end (not built) gets 3, 5, 8 or 12 riders, by
      the name's rank.
  - The yurt:
    - It is raised when chapter 6 is done (7 when it exists), at home
      at (26, 116) in the camp's ring, its door toward the fire.
    - It is one save blob, 'yurt': raised; where it stands, or null
      while struck; the chest (anything but quest items); the rack
      (tack only); the wall (trophies only).
    - On foot beside it the prompt "Your yurt" opens its panel: sleep
      until dusk, night or dawn (the game's rest), the chest, the rack,
      the wall, and striking it.
    - Struck, it is pitched again from the bag where the rider stands.
      The ground has to be dry, under 0.2 rad, and clear of the camp's
      seven yurts.
    - Nothing is drawn yet: the bodies are the Fable lane's.
  - Tack: each piece changes one number, by 0.02 (common) to 0.05
    (epic).
    - A saddle changes his wind, a bridle his speed, a blanket how
      fast his wind comes back. The blanket's horseRecover is new.
    - This replaces V1's two numbers a piece, which ran up to +11%
      speed and +20% wind. With full epic tack he is now 5% faster,
      not 27%, so the races lean on riding more.
  - Photo mode:
    - The world stands still. Its sky follows the hour chosen, and the
      hour is put back on leaving.
    - The lens turns round a point that can walk up to 12 m from the
      rider. It is kept out of rock, trunks and the ground by a sphere
      cast, and out of the rider, both ends of his horse and every live
      foe by balls.
    - Not covered by the balls: the herd, the wildlife and the ten
      riders. The lens assert passes at a gallop on the Wolf Road and
      among three wolves. A herd close by is the case not yet tested.
    - The picture is a PNG of the canvas, with the bar lifted while it
      is taken.
  - Proof:
    - tests/home.test.ts (9).
    - lens/photo-gallop and lens/photo-fight, both clean.
    - In the built game: the yurt's prompt, panel, wall, strike and
      pitch, and photo mode's drag, wheel, hour, save and hide.
- 2026-12-13 · 5.12 · Reward and falling (7268cd3).
  - The valley's other work pays. Every ride to a medal pays a share
    of the level in hand, every time: 1/12 at gold, 0.8/12 at silver,
    0.6/12 at bronze (progression.ts ridePay). The medal's own reward
    is still paid once. The herding calls pay their quest rewards,
    as before.
  - Proof: tests/reward.test.ts. A rider who only races to gold and
    herds (a stampede or a storm after every four races) gains a level
    in 4 to 5 rides and 1 call at levels 3, 8 and 13.
  - Enemy names are coloured by level against the rider
    (progression.ts levelTone): grey 5 or more below, green 2 to 4
    below, even within 1, orange 2 to 3 above, red 4 or more above.
    The colour is on the plate's name and level; rare and elite keep
    their name colour.
  - A fall wakes the rider at the nearest fire, with his horse beside
    him. That is the camp's fire or one of eight herders' fires
    (falling.ts HERDER_FIRES). Before the camp, the road in.
  - Measure: the fall's 3.6 s plus the ride back at a canter. The
    dearest fall in the valley is 24.7 s, at (-240, -240).
  - Not done:
    - The herders' fires have no look; the spec is in
      notes-for-fable.md.
    - The fires are not rest spots; they are only where he wakes.
- 2026-12-13 · gate · The lens assert names a person by their built
  body (caf7748).
  - The red: people who wear a built body are drawn by the figure's
    meshes, and the assert named only their stand-in human's mesh. A
    lens inside the smith read as "human", not "person".
  - The fix: every skinned mesh under a person's body is named as that
    person, wherever their day has taken them.
  - Proof: tools/gate/lens.mjs passes all ten scenarios on a scratch
    build.
- 2026-12-13 · 5.4a · V1's side quests on V2's systems (fdb063e).
  - Kept: Five Lost Lambs and the Grey Mother. "No count to fill" is
    read as no count on the screen: the lambs' line is done or not,
    and the riders' chat says where one bleats.
  - A kept quest, finished, is kept under side:<id> for 24 h. The
    Grey Mother dead holds Wolves at the Flock for that day: her pack
    scatters, as Marat says it will.
  - Folded quests are no longer offered by their givers. A save that
    has one running keeps it to the end.
  - Pelts and tusks go to the board. Tusks for Handles is a new job:
    two tusks, 220 xp. The race and kokpar debuts are their
    activities.
  - Ribbons, petroglyphs and feathers are open finds, as caches
    always were. The high places are the vistas.
  - Caches, lotus and Ak Bars are offered as V1 had them until 8.5
    and 8.6 build their stories.
  - The folded quests' XP is gone. The full playthrough still reaches
    level 15 at the barrow, on the board's jobs.
  - Their gifts (the tumar, the bronze axe, the iron javelins, the
    eagle bow, the birch bow) are still sold or dropped.
  - Not done: tools/bot/side.js still lists the folded ones; it gives
    each up when no giver offers it.
  - Proof: tests/side-quests.test.ts (4), with the lambs on the
    director's real finds and the real snatch, the Grey Mother's kill
    a stand-in. Also chat.test.ts (14) and logic.test.ts.
- 2026-12-13 · 3.6 · The stolen mares, rough (0fa8d2b).
  - It is a quest of its own, ch7_mares, of kind side with no giver.
    It is not a link of the main chain: order 6.5 joins it, by 7.13.
    It starts by its horn: at night, once mq_eagle is done.
  - The name Bringer of the Mares and the yurt stay on mq_eagle
    (home.ts YURT_BEAT) until 6.5 moves them to this chapter.
  - The drive uses the one pressure field: the raiders are riders
    behind the nine. A mare is turned 14 m behind their line or 34 m
    from all of them, and the camp's riders take her.
  - The Kings Road for the drive is x 168, short of the red camp
    (180, -12, from 0.5's sites). The raiders trot at 2.6 m/s, so a
    drive left alone reaches it in about 24 s.
  - A failed drive starts again from its start (rule 6). The bot's
    first try turned 3, its second 8.
  - A save keeps the beat, not the drive. Loaded after the drive, all
    nine non-tied mares count as kept, since nothing says which were
    turned.
  - Karabas is raider_bek, as V1 has him. At half his strength his
    actor is despawned; there is no horse or whistle yet.
  - The wolves fight the rider, not the tied mares.
  - Drawn: V1's herd horse for the mares and the raiders' horses
    only. The riders in red, the tents, the picket line and the plaque
    are specified for the graphics lane.
  - Proof: tests/mares.test.ts (3), with the fights as stand-ins, and
    the horn and the drive seen in a built game.
- 2026-12-13 · 4.2-4.5 · The opening, bot end to end (f0ba02a).
  - At mq_bow:4 the bot keeps the saddle. It rides a ring round the
    wolf at a canter, with the stick on the reins and the look free.
    It gallops clear of a wolf under 9 m and shoots back.
  - With two weapons or more, a tap of swap takes the wheel's next
    slice, not the bow. The bot now takes the bow's own slice.
  - One run from a new save to mq_courier:0: 359 game seconds, 0
    deaths, 113 damage, level 4 (run-2026-12-13T18-28-21.log).
  - Gap: Erbol walks his day now (5.3). At mq_bow:0 the bot looked
    for him at his post five times before it found him.
- 2026-12-13 · gate · first-load-return and replay (8e65b73, a6a7a31).
  - The new settings pushed the pause's Ride on below a phone's
    screen. Ride on, Save now, Unstuck and Photo mode now stand above
    the tabs. Start a new journey stays at the foot.
  - The replay drift is the trees (d2bf64f). A trunk stands within
    reach of the walker 15 s in. He slides 0.33 m and brushes the
    hunter's yurt at 50 s. The ride is recorded again on V2 (HEAD
    5e137b9); V1's replay was already in v1-red.json.
  - dde4524 does not change either check.
- 2026-12-13 · 4.9a · Blow and tell mechanics (5e137b9).
  - Hit-stop is the graphics book's 9.7: light 50 ms, heavy 90, kill
    80, a boss's last 260, a crit 30 more, a far shot 25. Heavy is
    the fighting body's force of 0.7. The couched lance is heavy.
  - No foe but a boss winds up for less than 0.35 s. Below level 4
    none winds up for less than 0.7 s, as before. The wolf's run-in
    bite and the mother's combo set their windup directly; they now
    go through the same rule.
  - The look of a blow and of a tell is the graphics lane's.
- 2026-12-13 · 6.2 · Chapter 5 and his first (296e6cb).
  - Green means he walks; there is no shy or refusal. Before the first,
    in water over 0.25 m (half his knee) or on ground steeper than 0.3
    rise over run, his top speed is a walk, at any gait asked.
  - The grade is measured over his last 1.5 to 6 m on the ground, so
    a jump does not count.
  - The first is set when the ride's step ends, so it cannot be
    missed. The rider's line says he checked at the stream and on the
    steep path, and not again.
  - Chapters 3 and 4 now ride green too: a gallop through the river
    braid or up a bank is a walk until chapter 5. The gate's earlier
    bot runs are the check on that.
  - Kozhakhmet's word about the storm is not in V1's data. It is not
    added here and is owed to the words session.
  - The journal does not show the firsts yet. FIRSTS holds their
    words for it.
  - Proof: tests/firsts.test.ts (4), and the browser bot through
    chapter 5 (143 s, no deaths; the ride slowed about 19 s on the
    steep climb).
- 2026-12-13 · 4 (opening lane) · Riders thrown, bites broken (1852d26).
  - A raider is thrown by a blow of force 0.7 or more. It must be
    struck from the saddle, or meet him in his charge (a set spear).
    A man on foot does not cut him out of the saddle otherwise, so
    Falcon's riposte still staggers him.
  - Normal and rare raiders can be thrown. Elites (Karabas) hold
    their seat, and so does a rider on the anti-stun-lock armour.
  - Thrown, he lies 1.8 s and slides 5 m/s off the blow. Then he
    fights on foot: a 0.5 s windup, then a sabre cut.
  - Gaps: riders of the Host are not thrown (they fade). His horse
    vanishes from the view at once; the fall and the runaway horse
    are specified for the graphics lane.
  - A heavy cut on a small beast in its leap or strike puts it down,
    so the lunge's bite never lands. Elites and bosses are spared.
  - Proof: tests/thrown.test.ts (4). stances, fight-body, fair, pass
    and mares still pass.
  - The chained opening on 296e6cb (the horse green in water and on
    steep ground): 376 s against 359 s, 0 deaths, 186 damage. No beat
    of chapters 3 and 4 stalled.
- 2026-12-13 · 4.8a · The trees, pass 2 (d2bcb99). Board:
  docs/look/trees/pass2 (hero.jpg first).
  - The look Jake picked (day 4, evening 3) has full trees on thick
    trunks with dense clumps of leaf, and his complaint was that ours
    are far too thin. So a poplar's crown is three quarters of its
    height across where it was half, and its bole 1.2 m through.
  - A broadleaf's leaves stand in clumps at the ends of its branches
    and limbs, each clump lit and shaded as a mass of its own. Before,
    cards followed every branch and the crown was one even texture.
  - The spruce is a third of its height across at the foot. Real
    Schrenk's spruce is a quarter to a third; the fuller end is taken,
    on Jake's complaint, and it stays a spire.
  - What hangs under a spruce bough looks down and is in shade, near
    and in the far picture, so a spruce is lit tops over dark hollows.
  - Cost goes down: the near file is 998 KB from 1,314, and the phone
    tier's worst zone camera is 1,295k triangles from 1,333k.
  - Lone white-hot pixels stood in the new spruce. The light's
    sun-through-a-leaf term now floors the albedo above zero. The
    cause is inferred and not proven: any change to the leaf shader
    also removed them in three trial builds.
  - Not done: rounder near sprays, the spruce's square branchlets at
    30 to 90 m, a bole's solid 0.15 m thinner than the bole drawn.
- 2026-12-13, order 6.3 (chapter 6, the eagle): the eagle is the guide once `unlock:eagle` is set. The minimap's quest diamond is not drawn after that point, and the tracker's name and distance stay. A cast sends her to the tracked goal; she is capped at 150 m from the rider by EAGLE.aimMax. With nothing tracked she flies 60 m ahead as before. After 2 s of circling above 18 m, the camera takes her view for 4.5 s, once per cast, looking down on the goal. The goal's pick-out is a placeholder sparkle, specced for Fable. The eyrie's leopards come one at a time (`eyrie_leopards`, 1 at a time, 5 s apart) during mq_eagle:1; the pack of three returns after the chapter. Not done: the climb, because 6.1 climbing is unbuilt, and Impaler's shown (no stance-showing hook exists).
- 2026-12-13 · 5.9 · Things to find (0d47e6e; director.ts as 64f7851).
  - Every one of V1's finds has a meaning and at least two ways to be
    found (src/game/data/finds.ts FIND_KINDS). The meaning shows on
    the first find of each kind.
    - Grave gold: walk, horse, eagle.
    - Ribbons: walk, snatch.
    - Petroglyphs, a line of the old song: walk, sun, eagle.
    - Lambs: walk, snatch, horse.
    - Feathers: snatch, eagle, climb.
    - Snow lotus: walk, climb.
    - Vistas: climb, saddle.
  - Each way is made true:
    - The snatch takes a lamb, ribbon, feather or wall thing from the
      saddle at a canter (finds.ts snatchFind; game.ts each frame).
    - The horse turns his head to grave gold, a lamb, a wall thing or a
      tune within 30 m, once each (FindSense; said in the HUD's line).
    - The eagle marks grave gold, the petroglyphs and the feathers on
      the map as it soars over them (skylife world marks).
    - Three wall things are seen only from the saddle (FINDS_SADDLE).
    - Three petroglyphs are read only in the low sun, 05:00-08:30 and
      17:00-20:30 (FINDS_LOW_SUN).
  - Two new kinds, open to all:
    - 8 things for the yurt wall ('wall').
    - 7 tunes Saule does not know ('tune'), a herder on a stone with
      a flute.
    - They are placed a few metres off the roads, where the rides went
      longest with nothing to notice.
  - In line with 5.4a's SIDE_FATES, ribbons, petroglyphs and feathers
    are open finds (no quest needs to be on). Ribbons are no longer
    saddle-only, so the tie-back test still walks up to them.
  - Proof:
    - tests/finds.test.ts covers the meanings, the ways and the gates.
    - tools/notice/roads.mjs records a ride of each of the 11 roads at
      a canter (the stick aimed 6 m on along the road, through the
      camera) and plays it under the noticing recorder. Results:
      the longest gap on each road at a canter is River Road 10.8 s,
      Panlong Road 22.1 s, Kings Road 22.3 s, Wolf Road 15.2 s, the
      Coiling Dragon Climb 12.7 s, the Snow Lotus Trail 10.6 s, the Camp
      Path 11.0 s, the Mound Path 13.0 s, the Shepherds Ramp 10.4 s, the
      Herd Track 5.3 s and the Hunters Trail 16.2 s. Every ride reached
      within 7 m of its road's end. The bar is 40 s.
  - Not done:
    - The wall things and tunes have no look; the spec is in
      notes-for-fable.md.
    - A wall thing taken is only counted; it does not hang in the yurt
      yet (5.8a).
    - A tune taken is only counted; the song is 5.10.
- 2026-12-13, order 6.4 (the camp as sites): `src/game/site.ts` holds the one current site, kept in the save
  (`keep('site')` for good) and the river camp until the camp moves.
  - Who reads it: Director.setSite moves the fire, the board, the pole and the camp's people (elder, smith, healer,
    trader and the rest whose POI is the camp's) each frame it changes. People live their day round it. campWake
    and markerPos read it.
  - The layouts: the high and road camps place the camp's eight POIs by hand round the move's middles, taking
    the households from docs/look/sites.md. The high camp's fire stands east of the Horse-Master. Things stand
    near their POI at scale 0.9 (high) and 0.6 (road).
  - Not done: the valley riders still sit at the river camp's fire and board (valley-riders.ts FIRE_SEATS);
    the yurts and props drawn at a site are the move's and Fable's.
- 2026-12-13 · 5.12a · Mending and gathering (56c9626).
  - Five kinds are gathered from the saddle by the snatch, at up to a
    fast canter: wormwood, wild thyme, sea-buckthorn, black currant
    (6 spots each, 3 to 12 m off the roads, data/gathering.ts) and the
    eagle feathers. Each puts its item in the bag.
  - Apa Gulzhan takes them when he next talks to her and makes
    draughts: one for 3 wormwood, and one for 2 of the other kinds.
    Her stock of draughts grows by that much.
  - The camp's mares at the mare line (52, 92) are milked once a day
    for 2 kumis ('Milk the mares').
  - V1's kumis and food stay, drunk from the flask. The flask's choice
    is now mending.ts flaskPick, as before: what heals most.
  - Proof: tests/gathering.test.ts.
    - A bot at 8.6 m/s, 1.3 m off, snatches 3 of each of the five
      kinds.
    - Her draughts go from 3 to 8.
    - The mares give 2 kumis, then nothing the same day.
    - A rider at 30 HP drinks kumis and is at 65.
  - Not done:
    - The herbs, berries and the mare line have no look; the spec is
      in notes-for-fable.md.
    - The mare line does not move with order 6.4's camp sites.
- 2026-12-13 · 5.12a on 6.4 · The mare line follows the camp (9beb529).
  - It moves from (52, 92) to (78, 102), 10 m north-east of the river
    corral.
  - It is placed through site.ts onSite with the corral as its
    anchor, so it stands by the corral at the high camp (153, -169) and
    at the road camp (47, 233).
  - All three spots are flat and dry.
  - tests/gathering.test.ts milks it at each site.
- 2026-12-13 · graphics · Jake, with Fable at 69% of its week: "with the
  remaining fable we want to go BREADTH first on all the graphics work".
  The one Fable lane gives every graphics item one pass (faces on the
  shared builder for everyone, ground cover, the opening's bodies, the
  look of a blow, gear, tack and yurt, every placeholder in the specs,
  cliffs, gaits, later ground) before any item gets a second; Opus
  carries on from its handover when Fable runs out.
- 2026-12-13, order 6.5 (chapter 7 joins the chain): ch7_mares is a main chapter between mq_eagle and
  mq_stones (CHAIN_INSERTS in quests-chapters.ts).
  - No giver: it is taken up as chapter 6 ends and waits on a new first step for the night, when the horn sets
    mares:horn. Its level is 7, so levels never fall before mq_stones; order 8.8 sets the final 8.
  - His first: the chase sets first:night. Until then the horse goes no faster than a canter at night
    (player.nightShy).
  - Karabas lives:
    - b_karabas is retired from the board; a save that holds it is paid and has it closed on load.
    - karabas_camp and karabas_guard are removed.
    - His brand no longer drops.
    - The media shot moves to the red camp.
  - 7.13 saves: a save already past chapter 7 gets it done with a clean run's flags (all twelve mares home) and
    no rewards; a save at chapter 7's door takes it up.
  - Not done:
    - The words session for his lines (with chapter 13's) is not run; the lines stay 3.6's.
    - The brand's handover waits for chapter 13.
    - The red camp's tents and the opened mound at (176, 22) are specced for Fable.
- 2026-12-13 · 6.1 · Climbing on marked ledges (ee3972a).
  - A new system: src/game/climb.ts (pure), src/play/climbing.ts (the
    body, the marks, the lens, the step), routes in
    src/game/data/climbs.ts. Player.climb is a hook: on the wall the
    climb places the body; nothing else in player.ts moves.
  - Only the routes' ledges can be held (findGrab reads only them).
  - The verbs: jump to a lip, edge along it, leap to the hold the
    stick points at (2.6 m, 0.42 s), pull up over a lip with a top
    (0.9 s). Crouch or dodge lets go. The prompt's button is the jump
    on the wall and springs him to a lip above him.
  - The lens: square to the wall, him and the next hold in a box at
    least 0.62 as wide as tall, fitted to the lens (climbFrame).
  - The step (7.14): paid once on the top (flag climb:eyrie, for
    chapter 6's step to wait on); a fall over 2.5 m fails it; the
    retry, 2.5 s on, puts him where he last stood, as he was.
  - The first route is the eyrie crag on the Leopard Crags, its glade
    side. Its solid now reaches 4 m into the slope (props.ts).
  - Proof: tests/climb.test.ts (8); the stuck scan's ledge pass (14
    holds on 4 ledges and the top, 0 traps).
  - Not done:
    - The crag's drawn blocks do not match its solid: he hangs half
      inside them. The marks and pose are stand-ins. All specced for
      Fable.
    - A blow does not knock him off the wall.
    - Chapter 6's step still says reach; the story lane can wait on
      the flag.
- 2026-12-13 · 5.10 · The song (fc2a4b5).
  - The journal has a Song page beside Tales and Lessons. It is
    Saule's song: a verse for each chapter done (play/song.ts
    CHAPTERS, all 16 written), and a line for each deed, sung into
    the chapter it was done in.
  - The deeds sung, each once:
    - a medal in a race or a kokpar
    - a call answered well: the flock whole, the herd turned, the
      caravan through, the foals in, the dead followed unseen
    - a rare or elite beast brought down
    - the first find of each kind, and each tune
    - each side quest seen through
    - each of the horse's firsts, in the chapter that taught it
  - Once every built chapter is done, deeds go in a last verse, "The
    Summer Goes On".
  - The lines are kept in the save (blob 'song'). Chapters are found
    by their titles, so chapters 9, 11, 13 and 14 sing as soon as
    they are built.
  - Proof: tests/song.test.ts. A bot plays the chain to chapter 12
    with seven deeds between, saves and reloads. The song has the 10
    built chapters' verses, each deed's line in its own chapter, the
    firsts in theirs, and nothing more.
  - Not done: the Song page uses the Lessons rows' look. Saule
    singing it at the end is the last chapter's.
- 2026-12-13 · 5.10a · His firsts (35b1138), on the story lane's
  play/firsts.ts. Chapter 7's 'night' is the story lane's (3af55c3).
  - 'dead': set by chapter 10's fight with the Host. Before it, a
    rider of the Host within 30 m makes him shy, ridden or loose.
    After it, he stands, his head on them.
  - 'thunder': set by chapter 12's Storm Walker. Before it, a strike
    within 60 m startles him at once. A sound is heard in one frame,
    so a startling sound no longer waits for his ears; before this,
    thunder never made him shy. After it, he stands for thunder. Any
    other startling sound still startles him.
  - 'herd': chapter 14 is not built. Its quest id is 'ch14_meadow',
    and the order that builds it sets first:herd. Before it, whistled
    with the wild herd within 60 m, he trots to the herd for 4 s
    first. After it, he comes straight to you.
  - Proof: tests/firsts-mind.test.ts. For each, the behaviour is there
    before and gone after; chapters 10 and 12 are played through the
    logic. Each has its line in the song.
- 2026-12-13 · Item icons (c5460db). The four herbs and berries of
  5.12a have colours of their own, and the icon test counts 106.
- 2026-12-13, order 6.6 (the move up): src/game/move-up.ts, wired in by src/play/move-up-job.ts.
  - Start: it begins when mq_stones is done (the Captain's fall) and runs alongside chapter 9's start.
  - The route: 585 m from the river camp, by the River Road to the crossroads, then the North Road, the Coiling
    Dragon Climb and the plateau road to the high camp.
  - The flock: Marat's 14 sheep follow the route as a Field way, pressed from their rear quarters by the camp's
    two riders. At the crossroads a sheep with no rider within 16 m is pulled down her own road.
  - The string: the loads go at 1.2 m/s. They wait up to 90 s for the flock, then go on, and the riders go with
    them once the flock is 70 m back.
  - What is lost: a sheep panicked within 6 m of the brink, or left 80 m behind the last rider, or still out
    120 s after the string is in. Each has its sign first.
  - Saves: the blob 'moveUp' is kept every 3 s. At the end the game keeps moveUp:arrived and moveUp:lost and
    calls setSite('high').
  - Node bots: riding well brings 12 of 14 up and riding badly 0; a half-way save resumes.
  - Not done: the door fixture in tools/fixtures (the test starts from a logic save at the Captain's fall);
    camels and bodies are placeholders (Fable spec); the brink is never reached by the bad bot.
- 2026-12-13 · load lane · Trees at bridge ends, the first load's
  garbage, and the phone's draws (47e066e, c4b62a4, b9d9bae).
  - Trees keep their clearance from road centrelines, bridges
    included. The terrain grid's road distance leaves a bridge's span
    out, so a poplar stood in the River Road at (3.39, 210.9). Four
    trees go, all at the bridge's ends; the first minute's replay is
    unchanged.
  - The page memory figure is noise-led. One build read 1,173 and
    1,243 MB (full gate measure); 9047550 read 1,267 and 1,266. The
    live heap after a collection is 175-177 MB on both ends of the
    range. What moved is garbage: the people's walks (46b12e2) added
    0.42 GB of allocations before riding.
  - So the walks wait 20 s into play, then lay at 1 ms a frame.
    insideMesh asks the broad phase before casting rays, and the A*
    heap is typed arrays. The ways come out the same, point for
    point. Fixed build: 1,183 and 1,181 MB (two runs, proxy phone).
  - Open for the lead: a gate reading taken after a forced
    collection (HeapProfiler.collectGarbage) would judge what is
    held, not when V8 collects. Not changed here.
  - Phone draws: HEAD's worst zone camera was 206 (12-river-reach,
    evening). The flora did not move; people and finds did. On the
    phone a person is drawn within 80 m (was 150) and a find's mesh
    within 70 m (beam and glint still show it). Worst now 170. The
    desktop tiers are unchanged.
- 2026-12-13 · 6.1a · The four puzzles (e56dad6).
  - src/game/puzzles.ts (pure), src/game/data/puzzles.ts (places,
    prizes), src/play/puzzles.ts (prompt, button, save, stand-ins).
  - Shadows: three Watchers on the circle's west rim, each a hand
    held out 2.2 m at 0.8 m. Its shadow must fall within 0.8 m of
    its mark. Laid for 19.3: it opens in dusk only, about 10 s real.
    Of the 512 turnings only one opens it, at any hour.
  - Wind: three holed stones on the crags. The crag bends the wind at
    each (+0.75, -0.55, +0.1 rad). A stone sings with its hole within
    0.45 rad of the wind's line and a gust over 0.45. Three within
    1.6 s of one another open it, after a stone has been turned.
  - Water: the basin drains only with the spout to the channel, the
    channel out and the plug drawn (about 30 s). Every other setting
    holds it or fills it.
  - Stones: a 5x4 floor, one broken flag, two stones, two marks; 4
    pushes at the least. A stone goes away from where he stands.
  - Each pays once: flag puzzle:<id> and an item. The save keeps the
    arrangement (blob 'puzzles').
  - Read "wind on the crags" as the Leopard Crags' holed stones, and
    "water in the cave" as the Veil's basin; chapter 11's gust-timed
    climb behind the fall is the story lane's, on the 6.1 climb.
  - Proof: tests/puzzles.test.ts (8). A bot solves each by pressing
    the prompt at each part, reading only what the world shows.
  - Not done:
    - All drawn as stand-ins with no colliders (spec for Fable).
    - No sound for a singing stone; no chapter waits on the flags yet.
    - The reviewers' cold five minutes is the gate's.
- 2026-12-13 · graphics lane · Ground cover, pass 1 (771adce).
  - The floor between the grass's fans was the grass's green at a fifth
    of its value, smooth: it read as dark paint. It is now a short turf:
    dabs a finger apart, lit ones and shaded ones, inside 26 m
    (src/world/ground-paint.ts, `turfK`, `floorK`).
  - Flowers are two thirds the size and stand thicker in a drift
    (src/world/grass.ts: `hw`, GRASS_LODS flowers 12 and 3.8).
  - Phone at the zone's worst camera: 1.19 M triangles, 178 draws.
  - Board: docs/look/zone/ground-cover1/board.jpg.
  - Not done: flowers are still one flat head on a stalk (no spikes or
    umbels); no moss on the meadow's boulders beyond the rocks' own; no
    ferns outside the woods; the far ground is unchanged.

- 2026-12-13, order 8.1 (chapter 13, What Was Taken; endgame lane): ch13_gold is a main chapter between mq_storm
  and mq_barrow (CHAIN_INSERTS; quests.ts INSERTED). Beats in src/play/gold.ts, staged by src/play/endgame-job.ts;
  bot: tests/chapter13.test.ts.
  - No giver: taken up as chapter 12 ends. Level 12 (between 11 and 13); order 8.8 sets the final 16.
  - mq_storm's last line no longer sends you to the barrow; it sends you for the gold.
  - The parley's words are built from the save: the move down's blob `move` (phase done, `mares`). With no move
    in the save all eight of the camp's mares count as come down. The four offered are not taken out of the
    camp's herd (nothing reads a herd count yet).
  - The hour is set to dusk as the carry begins (the parley "went on until the sun was low"), so no wait.
  - The door: the first wave comes only once he is on foot within 16 m; each wave is let in by a flag when the
    last is dead. Karabas strikes the nearest of them within 3.5 m every 1.8 s for a third of its strength.
  - The riders in red ride with the valley: flag red:valley. The mound robbers (raider_robber) stop then. The
    generic road raiders (barymta) stay; they are not the riders in red.
  - Not done: the lights on the ridge are a banner; Karabas has no walk or fight clip on foot (the cast's person
    is placed); the gold on the saddles and Sarybai laying it down are not drawn (notes-for-fable).
- 2026-12-13 · 6.4b · Riders against riders (d0efdb0).
  - A rider at 6 m/s or more, 9 to 40 m off, his line within 0.35 rad
    of a raider, is met: the lance lowered at once, turned onto him.
    He no longer rides alongside one who comes straight at him.
  - The raider's lance throws the rider when the closing speed is
    14 m/s or more: his gallop (11) and the rider's speed toward him.
    So a trot or faster straight at it throws; standing, a walk or a
    crossing does not. Before, it was 35% at any angle. The Host's
    charge keeps its old chance.
  - The player's lance at a gallop is couched: from 0.3 to 0.9 of the
    thrust it strikes the first frame a foe is in reach (5 m). That
    is about 7 m of closing, not one frame. Its miss costs the turn
    only at the end of the hold.
  - Proof: tests/joust.test.ts (4). tools/clips/joust.mjs replays
    both passes in the running game: thrown at 5.2 m and up on foot;
    the rider thrown at 3.2 m when he did not strike.
  - Not done: the lowered lance, the couched lance and the falls are
    the old poses (spec for Fable).
- 2026-12-13 · graphics lane · What a blow looks like, pass 1 (4.9a).
  - A thrown rider's horse no longer vanishes: it runs on 3.4 s (about
    30 m), veering off, then shrinks and is freed. The rider goes over
    backward from the saddle's height in 0.34 s and lands with the
    step's sound. View only: src/play/actorviews.ts `runOff`, `fallT`.
  - A beast put 'down' from 'leap' or 'strike' comes down out of the air
    over 0.32 s and is carried on half a length (`cutT`).
  - tools/look/shoot-cameras.mjs: a camera may carry `blow` (kind
    'throw' or 'cut', `after` seconds) to stage either for a board.
  - Board: docs/look/zone/blows1/board.jpg.
  - Not done: no dust or thud of its own at the landing (it uses the
    step's sound; the wiring is in src/play/combat.ts, which another
    lane holds); the hit flash, shake and punch are untouched; the
    runaway horse has no AI and can run through a rock.
- 2026-12-13 · 6.8, 7.8 · The axe's stances, and the bow's and the
  javelin's: skipped.
  - Both are built only if gate 2 filed the four stances as carrying
    over. No gate 2 filing exists: the push runs one gate at the end,
    and LEDGER B14 (two players win one fight two ways) is unfiled.
  - So the axe keeps V1's two skills, and so do the bow and javelin.
    If the final gate files the four as carrying over, both orders
    come back as written.
- 2026-12-13 · 6.9a · The sound and score of the signs (6844a6a).
  - One file for the later acts: src/play/act-sound.ts. The cue
    table moved there from combat.ts (cueSound); combat plays it.
  - The act's score plays while one of its chapters is active; the
    open valley's between chapters (actTheme over scoreTheme).
  - Chapter jobs are heard through JOB_SOUND, keyed by the event's
    name before ':'. The test reads each job's events from source, so
    a new event without a sound fails it.
  - Chapters 5, 6 and 8 have no job of their own: they are heard
    through StorySound, the eagle's and the call signs, and combat.
  - The string of the move up is horses until the camel is made
    (5.13a); it is heard with camels already.
  - New cues found silent and given sounds: thrown, winded.
  - Proof: tests/signs-sound.test.ts (7); listen.mjs on a dev server
    (not dist): all 183 heard.
- 2026-12-13, order 8.2 (chapter 14, The Empty Meadow; endgame lane; 0aa7024): ch14_meadow is a main chapter between
  ch13_gold and mq_barrow (CHAIN_INSERTS). Beats in src/play/meadow.ts, staged by src/play/endgame-job.ts; bot:
  tests/chapter14.test.ts. first:herd is set as the horse stops at the mound's door (firsts.ts: ch14_meadow step 3).
  - The drive runs down the Shepherds Ramp to the door along a known way (the pressure field's `way`); the Host
    of the Forty presses from behind, and a mare or foal is turned when it falls behind the Host, strays loose of
    it, or comes within 9 m of a flank rider. At most four are turned at each of the three places, so the turning
    is spread down the road and not all done at the first; once a place has its four, the Host calls strays back.
  - Six turned of ten is a pass. Fewer at the door and the drive starts again from the Running Ground, at once.
  - The flank riders are the camp's ten, and Karabas and his two with red:valley. They are placed, not steered.
  - xp: chapter 13 lowered to 1600 and chapter 14 is 1200, so level 15 still comes after them; order 8.8 lifts
    the cap and sets the real numbers.
  - V1's wild herd on the range is not hidden during the drive. The Host, the herd and the flanks are placeholder
    HorseHerd bodies (meadow-view.ts); the look is specced for the Fable lane.
  - The beats of chapters 13 and 14 have no sounds yet: act-sound.ts JOB_SOUND reads mares and moveUp only.
- 2026-12-13 · graphics lane · Faces, round 5, on all twenty-one
  (4156e3b; the rider room 9a7f7e8).
  - Why: round 4's head was still an egg in clay: balls run together, a
    bag of a jaw, a tube of a nose, a chin 2 cm behind the lips.
  - The head's field is written again on planes, as a carver blocks a
    head in: a front, a plane to each cheek, the jaw's side and lower
    border, the floor under the chin; the nose is a wedge with a tip and
    wings; the chin stands forward; the jaw has an edge over the neck.
  - Skin keeps four fifths of its own hue (it was 42%, grey-violet); a
    young face is clear, the mottle is a weathered or old skin's; in the
    game's light its shade is its own blood's colour and smooth skin has
    a second tight highlight (src/actors/figure-material.ts).
  - Brows are thick, low and straighter (grey ones thinner); the eye is
    narrower; the fur hat sits 12 mm lower.
  - Rider 27,938 triangles, every LOD 1 under 13,900: unchanged.
  - Board: docs/look/people/face-round5.jpg (round 4, round 5, the
    targets; play distance; all eighteen others).
  - Not done, plainly: it is not the targets' finish. The nose's tip is
    a ball, the mouth is a pout with dark corners, lids have no crease,
    the fur is round 4's shells, skin has no pores that read at 1 m, and
    the clothes are untouched (cpair-3's folds, seams, embroidery).
    Sheets 1 to 4 in docs/look/people still show round 3.
- 2026-12-13 · load lane · The built files go gzipped (9735cf0).
  - Why: the gate on e56dad6 read the phone's title at 5.3 s, over 5 s.
    Before the title it fetched 4.6 MB, and the .glb and .bin files
    (camp, horse, bushes, rocks, trees) went as plain bytes: vite
    preview compresses only text, script, JSON and wasm, and a host may
    do no better.
  - The build gzips each .glb and .bin in its output in place (when that
    saves a tenth); the game's loaders unpack a file that begins 1f 8b
    into one buffer of its trailer's size (src/core/packed.ts). public/
    and the dev server keep them plain, and a plain file reads as before.
  - Slow line, load 10-18: 5.1 s median plain, 4.8 s packed (4.5-4.9);
    memory unchanged (1,045-1,167 MB); bytes to the saddle 10.0 MB.
  - Tried and dropped: the cliffs' fetch put off to the 30th frame made
    the title later (5.3-7.5 s).
  - Not done: the 4.5 s margin the lead asked for is reached on a quiet
    machine only; the rest is the CPU's work before the title.
- 2026-12-13, order 6.7 (chapter 8, When the Stones Wake; story lane): mq_stones keeps V1's id and title (92200f4),
  with four changes and the move up as its end. Rules in src/play/stones.ts; tests/chapter8.test.ts; the browser
  bot (tools/bot/bot.js) plays it from the axe to the yurt.
  - Seven steps: Temirkhan's axe (talk smith, gives axe_bronze; a copy the save holds is not given again), the
    circle (flag puzzle:circle, 6.1a's shadow puzzle; it takes the place of V1's "wait for dusk", as it opens only
    as the sun goes down), the five balbals, the Captain on foot, the seal to the elder, the move up (flag move:up),
    and your yurt pitched at the high camp (flag yurt:high).
  - A save in V1's chapter 8 moves one step on (STEPS_ADDED mq_stones at 0): waiting for dusk becomes the circle.
    ring_captain wakes at mq_stones:3.
  - The move up now begins at the chapter's move step (move-up-job.ts MOVE_UP_STEP 5), or for a save that had the
    chapter done before. At its end your yurt is struck (it came up on the camels); pitched from the bag within
    2.5 site radii of the high camp, the chapter is done. A yurt never raised completes the step at once.
  - The Captain on foot: in his step the horse refuses the circle from outside, as he refuses a brink
    (player.noSwimAt), and a banner says to get down. One already inside may ride out.
  - Stone is a wall: an awake balbal square ahead (2.2 m plus 0.12 s of speed, 1.15 m off the line) checks the
    horse as a brink does, and over 7 m/s he rears with a shake. Stones are no longer trampled. The axe's slow
    pass is 4.5a's (pass.ts PASS.axe); nothing new was needed.
  - Browser bot (scratchpad story/bot-ch8-a.log, bot-ch8c-ch9.log): the axe, the circle opened at dusk, five
    balbals, the Captain on foot, the seal; then, from the move's step, the move up (11 of 14 ewes came up in one
    run) and the yurt pitched on the third spot tried (the first two too steep).
  - Not done: the axe's own motion (V1's swing; notes-for-fable). The bot breaks the balbals with the sabre and
    the lance, as its gear picker chooses, not the axe. No single run played the whole chapter: the first stuck
    on a ewe it could not reach in the river camp (since fixed: it leaves a stray after 12 s).
- 2026-12-13 · graphics lane · Tack on your horse and your own yurt,
  pass 1 (5.11, 5.8; 87febcc).
  - Tack is paint, not new meshes: the horse's baked tack is told apart
    in the shader by its material (felt, leather, rein) and by where it
    lies at rest (leather ahead of z 0.62 m is the bridle), and each
    slot takes a look's colours. src/actors/tack-looks.ts holds the
    thirteen looks. Cost: no triangles, no draws.
  - The blanket's border is the pad's outer 4 cm by rest position; the
    baked field lies wholly under the saddle and never showed.
  - Your yurt is the camp kit's yurt, built when its place changes
    (src/play/home-view.ts): a teal band edged gold, a blue door, a
    hitching post. One draw and one shadow caster.
  - tools/look/shoot-cameras.mjs: a camera's `stage` (wear, yurt,
    show, ride) stages either for a board.
  - Board: docs/look/zone/home1/board.jpg.
  - Not done: the yurt's inside (bed, chest, rack, wall of trophies);
    the struck yurt's roll behind the saddle; race ribbons; herd and
    NPC horses still wear the baked tack; nothing of 5.11a (weapons,
    coats, hats, charms as bodies).
- 2026-12-13, order 7.1 (chapter 9, Feast of Four Roads; story lane): ch9_feast is a main chapter between mq_stones
  and mq_riders (3178d30, 732efbd; CHAIN_INSERTS and quests.ts INSERTED). Beats in src/play/feast.ts;
  tests/chapter9.test.ts plays them under node; the browser bot plays them (tools/bot/bot.js).
  - No giver: taken up as chapter 8 ends (with your yurt pitched at the high camp). Level 8; order 8.8 sets 11.
  - Eight steps, each by its flag or talk: the camps in (feast:in, 40 s of play, each road's riders of riders.ts
    named), Marat (talk; his words are the save's move up: all, so many of fourteen, or none), the bout (feast:bout),
    the council (talk elder; three named elders argue and the vote is to leave at the summer's end), down to the
    kokpar field in the saddle (reach), the match (feast:host), the bolt (feast:round), Sarybai ("Someone has to").
  - The bout: Qaisar of the Naiman (enemy `champion`, raider, elite, level 7, no loot) spawns in a ring by the high
    camp's fire (feast_champion) and is set on foot as a thrown rider; he yields at 35% and is gone.
  - The match is V1's kokpar (riding.start('kokpar')): the hour is put on to 20.4 if it is day (the clock only goes
    forward); 35 s in, night (21.1) and the Host: the match is aborted with no result.
  - The bolt: he holds 12 m/s and is pulled back to the line away from the ridge at 0.7 rad/s; turned more than
    2 rad off it and held 2.5 s, he is brought round; after 30 s he runs himself out. (A pull in proportion to the
    angle could never be beaten by the rein: tried first, he ran to the zone's edge.)
  - Browser bot (scratchpad story/bot-ch9.log, bot-ch9b.log): the camps in, Marat, the bout (Qaisar yields), the
    council, the ride down, the match broken off at nightfall, the bolt brought round in 6 s, Sarybai.
  - Not done: the guests are not drawn at the fire (banners by road), nor the forty in the far level of detail, the
    ring, or the other riders bolting; the council is a talk, not a walk with Sarybai (notes-for-fable). Karabas's
    riders in the match are V1's kokpar team.
- 2026-12-13, order 8.3 (chapter 15, The Barrow of the Forty; endgame lane; in 3178d30, swept into the story lane's chapter 9 commit while staged): mq_barrow's steps are now
  one per room's ask: the door; the hall (a pack); the ossuary (the stones); the chasm (the jump and the archers);
  the Guardian. Bot: tests/chapter15.test.ts.
  - The hall's dead are the Forty's hounds (grave_hound: a wolf's mind at the dead's level 12; data.test's wolf
    band lets this one id through). Its two wight archers are gone: the bows are the chasm's.
  - The ossuary's puzzle (6.1a's stones) is a step, and opens the way: until puzzle:barrow a grille bars the
    chasm stair. The grille is a placeholder: walking past it fades you back a step with a toast (director.ts).
  - The chasm step asks for the jump and for the three archers on the far ledge laid down.
  - The Guardian's two kinds (kinds.ts): in phase 1 a blade, his shield bash a charge; in phase 2 a charger
    while a run is on him (windup, run and stop), stone between. Phase 2 is a new brain: he backs off to 4.5-9 m
    and gores (13 m/s, 1.3 s); whirls only on one within 4.5 m; pillars as before. A missed gore leaves him
    winded 2.6 s (cue 'winded', which already has its sound). The shield bash is also his shove at close range.
  - Won two ways by the bot, two seeds each, from the vault's door at level 13 with the Batyr's crescent and Kara
    Bek's lance: the stances (Falcon's parry, then Impaler's set spear) in about 2.5 min; the feet (out of every
    blow, cut between them and while he is winded) in about 6 min. The feet way is slow: phase 2 is stone between
    runs, so only his runs and winded stands are worth cutting. Left so; the reviewers' hands are the test.
  - ai.test no longer asks for the whirl from its circling player (who never hugs him in phase 2);
    chapter15.test sees every move.
- 2026-12-13, order 8.4 (chapter 16's end; endgame lane; c81553e): src/play/sunrise.ts, staged by endgame-job.ts; the
  Khan's brain gains the South Road (bosses.ts KHAN_SOUTH, khanToFord / khanWheel / khanAtBay). Bot:
  tests/chapter16.test.ts.
  - The horn is the act button, mounted, in mq_khan's last ride, with horn_host in the bag. Its riders are
    hornRiders(L) (3, 5, 8, 12 by your name's rank): Karabas and one in red first if red:valley, then RIDERS.
  - The freed herd (10 mares, 4 stallions) stands on the river flats at (-42, 128). Placed, not steered, the
    riders hold its flanks; when you are within 24 m of it they close round it and it goes to the ford
    (pressure-field Animal.to), so it is the player who brings it. Six of fourteen within 13 m of the ford's end
    of his run (-3, 160) turn him.
  - He decides within 16 m of it. Missed: he wheels back onto the loop at its nearest point and is sent again 16 s
    later. Turned: he circles at bay at (-3, 150), r 7, at 55% pace, to be broken at the gallop as before.
  - When khan:fallen comes after the horn, flag camp:stays is set: the camp unloads. Nothing draws it yet (the
    road camp's loads are the load lane's move-job view); specced for the Fable lane and named for the load lane.
  - The herd and the riders are placeholder HorseHerd bodies (MeadowView.show).
- 2026-12-13, order 8.4a (the end and the credits; endgame lane; e02a448): the last card keeps V1's four counts and
  adds your name (calledName) and the riders at the horn (hornRiders). Closing it rolls the credits: Saule's song
  (Song.verses(): each chapter done, its verse and its sung lines), then docs/CREDITS.md, imported whole as text
  (src/ui/credits-md.ts, vite ?raw) and laid out by src/ui/screen/credits.ts: headings, paragraphs, and table
  rows cell by cell, markdown marks stripped. The title has a Credits button at all times (not only after the
  end), opening the same roll over the title. Test: tests/credits.test.ts reads the roll's text, not a browser.
  The roll's look is a plain scrolling card; specced for the Fable lane. "Over Saule's song" is her words: no
  sung music plays under it.
- 2026-12-13 · load lane · 7.5 the move down and 7.6 its weather (faf3548).
  - The herd is the camp's eight mares by name (Kerqula, Marat's old
    mare, first; Aqbas, Qaraqasqa, Sarytory, Torybie, Kokbie, Ala,
    Qasqa), four with a foal at foot. The loads are ten, one to a
    beast, on V1's horses as stand-in pack animals until the camel
    (5.13a).
  - The herd walks on the ground's own heights, as the move up's flock
    does, not on the physics' character bodies: on the climb's shelves
    a body slid off the road's edge and stood pressed against a bank it
    could not climb. A step is closed where the water is over a mare's
    knee (0.6 m), the ground rises more than 1.26 in 1, or falls more
    than 0.9 in 1 (the brink's cliff, a bank, the deck's edge). Beside
    the deck the way is back to its end. Her speed is what she makes
    over the ground, so one held by a bank does not carry the others.
  - The herd beds on the Herd Track out of the high camp, ahead of the
    loads. It knows the route as a way, 2.2 times the field's lean, and
    is placed along it near where it was: on to a leg farther on when
    it cuts a hairpin, back to an earlier one only when plainly on it.
  - Asan and Bolat rope at the camp (16 s a load: the two cannot rope
    all ten in the 90 s, so a player who ropes none loses one), then
    hold the herd's flanks at its rear quarters. When the herd is 15 m
    ahead of the string's lead they drop back to the string's tail: a
    rider who follows a herd drives it.
  - The string waits for a herd 45 m behind it, at most 90 s, then goes
    on until the herd is up with it. At the road camp the camp draws
    the herd in within 45 m of the route's end. Once the string is in,
    one still out is named at 90 s and lost behind at 120 s (the last
    call, as the move up's).
  - Thunder falls every 24-40 s beside the herd and scatters at most
    the two nearest, a foal first; never near the brink, nor within
    120 m of the river. Three ways to be lost, each signed first: a
    panic within 6 m of the brink (the herd within 30 m is the sign);
    80 m behind the last rider (the sign at 60); not gathered when the
    string reaches the river (named 120 m before it).
  - On arrival the camp's site is the road camp (site.ts setSite and
    Director.setSite, the one mechanism of 6.4/6.6).
  - 7.6: the storm stands over the rider while the camp is loaded and
    on the road (source 'move', in at full strength, no ramp); once it
    has arrived, over the high ground north of z 105 until the Walker
    falls, the road camp under clear sky; within 60 m of Tengri's Table
    the quest's own storm takes over with no gap; after the kill no
    storm forms for 1,800 s.
  - Checks: tests/move.test.ts 9 of 9 (bridge 11 of 12 arrived, dry;
    ford 11 of 12, wet; across seeds 1-8, 11-12 of 12 by each);
    tests/move-weather.test.ts; the browser bot tools/move/move.mjs:
    bridge pass (12 of 12, 9 dry, the door left unroped), ford pass
    (11 of 12, 9 wet), the road camp the same after a reload.
- 2026-12-13 · graphics lane · The herders' fires and the finds with no
  body, pass 1 (5.12, 5.9, 5.12a; c0d4ebe).
  - Each of the eight fires (src/play/falling.ts) is a stone ring, a pot
    on three sticks, a felt lean-to with a red ridge, a bedroll and a
    log, with a fire and a smoke (src/world/props.ts `herderFires`).
    The grass is trodden to earth 3.4 to 6.4 m round each: a pad in
    src/world/layout.ts `surfaceAt`, so the ground paints it too.
  - 'wall', 'tune', 'wormwood', 'thyme', 'buckthorn', 'currant' have
    bodies (src/play/worldviews.ts `foundGeometry`). They are built in
    code, as the pickups before them are, not in Blender. Small things
    stand on a boulder and herbs are drawn 1.3 to 2.2 times life, since
    a find under 0.6 m is lost in the meadow's grass.
  - Board: docs/look/zone/finds1/board.jpg.
  - Not done: the tune's herder himself (only his stone, felt, flute and
    cap); no pluck pose; the fires' smoke was not checked from 150 m;
    thyme in the tall wolf meadows did not show in its frame.
- 2026-12-13, order 8.5 (the Forty; endgame lane; 99c9f65): src/play/forty.ts, staged by endgame-job.ts; test
  tests/forty.test.ts.
  - Every 'cache' pickup (15 placed; the hoards quest asks 12) holds one small mound's gold: the eight small
    mounds of the Field of Kings in turn. Found, it is carried; within 5 m of that mound's edge the act button
    puts it back (flag forty:<hoard id>). No item is carried: the pickup and the flag are the state.
  - The Forty in the last chase are the Khan's mounted summons (phase 2, once): ceil(6 x (12 - returned) / 12),
    6 with none back, 0 with twelve. The game sets khan.mem.forty each frame; with no game (ai.test) he calls
    V1's two. His summons now spread in pairs, 4 m further back for each.
  - Not a journal quest: the banner says how many still ride as each goes back. The trader's hoards quest
    (sq_caches) is unchanged.
- 2026-12-13 · graphics lane · Face round 6, the nose only (715fa88;
  the rider room 799fd0c). Jake on round 5: "better and worse. The nose
  looks really bad and blocky".
  - The nose's wedge of planes is gone: a narrow round ridge on a fatter
    slope that runs out into the cheek, joined to the face over 10.5 mm;
    a tip wider than high; wings 1.7 mm further in; a soft warm shade
    under the tip. Round 5's jaw, cheeks, skin and brows are unchanged.
  - Board: docs/look/people/nose-round6.jpg. Faces are left here: Jake
    said "that's enough face rounds".
- 2026-12-13 · graphics lane · Finds, fixes after the lead's look: the
  lean-to's two ends are closed with felt (side-on it was the sheet's
  edge and read as a bare frame), the horn cup lies on its boulder's
  crown, the tune's felt lies into a flat-crowned stone with its ends
  hanging. Board redone: docs/look/zone/finds1/board.jpg.
- 2026-12-13 · graphics lane · Cliffs, pass 3 (b53aee5): paint only.
  - Steep rock ground is darkened to 0.46 (src/world/ground-paint.ts),
    so the gaps between a face's blocks are recesses in one face and
    not a tan slope behind piled boulders.
  - The beds run through every wall from the world's height, dipping
    0.11 east and 0.05 south: bands 0.8 to 1.16 of the stone's tone and
    a dark parting about every 3.2 m (src/world/rocks.ts `dipY`).
  - Board: docs/look/zone/cliffs-pass3/board.jpg.
  - Not done: the blocks are still rounded pillows. That is the mesh
    (tools/rocks/blender/rocks.py `cliff()`): it wants flat-faced,
    square-jointed slabs with ledges, set close with no gaps.
- 2026-12-13 · graphics lane · Cliffs, the mesh (5e714d0). The lead on
  pass 3's paint: "still pillow boulders".
  - Why they were pillows: a 26 cm swell over metres on every block,
    three rounds of smoothing, and coarse levels decimated from that
    with normals gathered over 0.4 to 2.4 m.
  - Now: the swell is 5 cm and one round of smoothing; joints stand
    nearly plumb, three or four a wall; a bed keeps the depth of the
    bed under it 55 times in 100, so a face runs through two or three
    beds and then steps at a ledge; beds are 1.1 to 3.6 m.
  - The middle, far and phone levels are built from the slabs
    (`slab_level`): front, top where the bed above is set back,
    underside where it overhangs, ends; flat normals; 11 cm bevels at
    the middle level. The full build is decimated with sharp arrises.
  - Cost a wall: 148 to 232, 76 to 120 and 24 to 34 triangles (were
    900, 140, 56 to 90). Phone zone cameras after: worst 180 draws,
    1158k triangles.
  - Judged from what jointed granite and bedded limestone do, not from
    a photo on file: the refs folder has no Tian Shan rock face.
  - Board: docs/look/zone/cliffs-pass3/board.jpg (redone).
  - Not done: where walls overlap, slab ends cross at odd angles; no
    fallen blocks or talus at a ledge; evening and the phone tier were
    not shot.
- 2026-12-13, order 7.2 (chapter 10, The Host on the Ridge; story lane; a865bb8): his first before the fight.
  - mq_riders gets a step 2, "The Host rides past along the ridge: hold him beside it" (flag riders:beside), which
    carries setOnDone first:dead; the fight is step 3, Kara Bek 4 (ridge_bek whenStep mq_riders:4), Saule 5.
    STEPS_ADDED mq_riders at 2, n 1, past first:dead: a V1 save at the fight or past it keeps its step and has his
    first. Door fixtures ch8-host and ch8-kara-bek move one step; set-host-ridge moves to the fight (step 3), as its
    proof (a ghost 'appear' cue) only fires once the Host fights.
  - The beat (src/play/host-ridge.ts, staged by src/play/seals-job.ts, which chapters 11 and 12 will join): on the
    ride up and the ride past, by night, riders.ts HOST.passing keeps the Host within 120 m of the ridge on its line,
    as the standard-bearer's duel does (a rider struck still fights). In the saddle within 22 m of a rider of the
    Host on its line for 12 s in all: about one pass of the file. Then every rider of the Host within 90 m is
    provoked: the Host turns.
  - The dead unhorsed are laid: ghostRider.hit is throwOff (heavy blow from the saddle or into his charge, not the
    elite Kara Bek), and encounters.ts hurt kills a rider of the Host the frame he is thrown, so a pass counts as
    one unhorsed. A gallop pass with the lance (1.25) or sabre abeam (0.95) throws; a canter sabre pass (0.68) not.
  - The javelin's pass (pass.ts javelinForce, combat.ts playerShoot): mounted, its force is passForce('javelin')
    of the horse's speed plus the mark's speed toward the thrower along the throw, at the throw's bearing off the
    horse. Ahead at a gallop 0.80, into a 12 m/s charge from a stand 0.72: both throw (heavy 0.7); abeam at a
    gallop 0.32 and from a stand 0.40 do not. On foot it stays V1's 0.8.
  - Proof: tests/chapter10.test.ts (8: steps, node bot of the beats, the real ghost brain keeping its line and
    turning, a lance pass and a fired javelin each unhorsing and counting, saves, all 23 fixtures to the end);
    tools/clips/host.mjs (both passes in the running game); the browser bot played mq_riders:0 to mq_storm:0 in
    214 s game time, no deaths (the ride past 36 s, five unhorsed in 29 s).
  - Not done: the look of a laid rider and the javelin thrown from the saddle (notes-for-fable); no door fixture
    for the ride past.
- 2026-12-13 · graphics lane · The stallions' coats, pass 1 (4.4; f39602f).
  - A grey is dappled and a dun has a dark stripe from withers to tail,
    in the body's shader (src/actors/horse-body.ts `coatMarks`). Which
    he is, is read from the coat colour itself (linear): pale and under
    0.14 saturation is a grey, pale and over 0.5 a dun. No new uniform,
    so every body-drawn horse of those colours gets it.
  - Board: docs/look/zone/coats1/board.jpg.
  - Not done: the herd's shader (src/actors/horse-herd.ts, which another
    lane holds) has no marks, so the two stallions drawn as herd slots
    are still plain; no leg bars on the dun; the "looks back" pose.
- 2026-12-13, order 8.6 (The Leopard and the Snow; endgame lane; b658ebe): src/play/snow.ts and snow-view.ts,
  staged by endgame-job.ts; the climb is data/climbs.ts's second route, 'snow'; test tests/snow.test.ts.
  - One side story, sq_snow (SIDE_STORIES in quests-side.ts, not one of V1's thirteen), from Apa Gulzhan after
    chapter 6: the goat track to Lotus Ledge, Ak Bars, the Snow Crag, the lotus on its crown, back to her. V1's
    Flower of the Snow and The White Leopard get a new fate, 'story' (ref sq_snow), and are no longer offered;
    their pay is the story's (2200 xp, 180 tenge, the same items), so the playthrough's totals are unchanged.
  - The Snow Crag: a solid cylinder r 3.2 at (-213, -157), its foot on the ledge's shelf (84 m), crown 24.1 m
    over it (108 m: over every view by 40 m, and where the ground's snow begins). Eleven arc ledges, 2.1 m apart,
    each 70 degrees long, each starting 5 degrees short of where the last ends: caught at one end and edged to
    the other, round the rock once and a half. The bot tops it in 26 s, 20 of them edging along. The climb code
    is the eyrie's, unchanged; the stand-in look and the collider are in props.ts (no random draws).
  - The crown is known from x, z alone (the solid fills its round). There the act button picks the lotus while
    the quest is active (flag snow:lotus), and coming up says what you see (banner, the dawn sting). The cirque's
    eight snow lotus pickups are now anyone's (PICKUP_QUEST undefined).
  - The browser bot's --side agenda plays sq_snow in place of the two (tools/bot/side.js climbSnow); not run in
    the browser yet. The view clip (1.9's check) is the graphics lane's (notes-for-fable "the Snow Crag").
- 2026-12-13 · graphics lane · The halted stand (8b91fef). The lead on the
  coats board: the three "sit back on their hocks with their forehand
  up, like the start of a rear".
  - Cause: the board stood him on a steep meadow, and his body took the
    whole slope's pitch (up to 0.5 rad) with his hocks hidden in grass.
    On flat ground he stood square already.
  - Now: at a halt he takes 0.55 of the slope and all of it from
    2.5 m/s up (src/actors/steed.ts). His legs still find the ground.
  - Board: docs/look/zone/stand1/board.jpg.
  - Not done: his neck is carried high and stiff at a halt; no resting
    hind leg, no shift of weight; herd horses are unchanged.
- 2026-12-13, the sound of chapters 13 and 14 (endgame lane; 0582013): act-sound.ts JOB_SOUND gains gold, meadow,
  sunrise, forty and snow; endgame-job.ts makes its own ActSound and hands each job's events to it (game.ts is not
  touched: the host's audio is the engine). A row is found by the whole event first ('done:horn'), then by its name
  ('turned' of 'turned:m3'). Existing sounds only; the stingers endgame-job.ts already plays are not doubled.
  tests/gold-sound.test.ts reads each job's events from its source (literals, done('x'), the numbered waves and
  layings, the beat types) and fails on a silent one. Chapter 15 has no job: its sounds are its enemies' (cueSound,
  VOICE), which are 8.9a's.
- 2026-12-13 · graphics lane · The eagle's goal mark, pass 1 (6.3; 57456b9).
  - What she has found is lit on the ground under her view: a warm pool
    12 m across at 60 m (it grows with the lens's distance, 0.55 to 1.8
    times), two rings going out from it, a 30 m shaft over it. Worn by
    the world, not the HUD; up in 0.5 s, out in 0.4 s with the view.
  - src/play/goal-mark.ts, one additive draw, hidden outside the view.
    The pool's points are laid on the ground's height once a showing.
  - The look tool can hold it lit for a board: stage.mark, markDist.
  - Board: docs/look/zone/goal-mark1/board.jpg (32, 52 and 127 m).
  - Not done: shot staged, not from a real cast of the eagle; evening
    and the phone not shot; no wing-edge frame on her view; under trees
    the pool is hidden by the crowns and only the shaft shows.
- 2026-12-13 · graphics lane · The gaits as seen: the board, and what
  reads wrong (47a7309). No gait is changed by this entry.
  - Board: docs/look/horse/gaits.jpg, walk, trot, canter and gallop,
    three frames a stride side on and one from three quarters ahead.
  - Walk and trot read right. At the canter and most at the gallop he
    runs crouched: his belly a hand over the grass, his legs reaching
    flat. A real galloper's back stays near its standing height.
  - The rider sits bolt upright at the gallop, with no forward seat.
  - Not done: the trunk's drop (it comes from the gait library, with
    the leg's reach limit of 1.17), the forward seat, and the skin's
    pops the deform check finds at trot, canter and gallop (110, 339,
    319 mm/s against 30).
- 2026-12-13 · mechanics lane · Clip QA A1 and 2: the stretched horse,
  and a machine that catches a stretched body (3083934, 855c6fa).
  - Cause: every herd's near horses were solved on one shared
    skeleton, which carries each leg's last poses on. One horse's legs
    drove the next one's (a scapula 333x, a leg 28x). Each solved horse
    now has his own; a leg first posed in the air starts from itself.
  - A horse's long-bone length is clamped to 1..1.17: it had been
    carried on like a joint, 2.8x in a hard turn (QA A3's hocks).
  - tools/gate/stretch/watch.js: each bone against its rest length, over
    the skeleton's median, every frame; past 1.3x fails. Glides
    (scapula, blade, upper_f) and root-hung hips are left out.
  - In the gate (checks/stretch.mjs: joust, ride, a caught test), the
    swarm (cause 'stretch') and the bot's runs (STRETCH FAIL, exit 1).
  - Not done: expected-red and v1-red are the lead's; V1 not run.
- 2026-12-13 · graphics lane · The far ground, pass 1 (67c0507). The look
  lane called it the largest gap in the open frames: hard-edged yellow
  shapes on flat green.
  - Past half the grass range the tall grass and turf masks are washes
    broken by noise at 0.7 strength, not cut shapes; the two greens of
    a swath blend; the flower tint falls to 0.4.
  - The meadow has a grain at every distance, the same in the blades
    (grass.ts) and the ground (ground-paint.ts): swaths of 30 to 60 m
    from 0.72 cool to 1.16 warm, tussocks 0.88 to 1.08.
  - Far off a flank away from the sun is 0.78, toward it 1.08.
  - Board: docs/look/zone/far-ground1/board.jpg.
  - Not done: roads and rock patches still have stair-stepped edges
    (the masks' texels cut hard); the evening is still lilac (the look
    lane's light patch is not applied); the phone tier and its cost
    were not measured; no far trees' or clouds' form.
- 2026-12-13 · endgame lane · The sound and score of the seals, order
  7.9a (2783ee8), on the mechanics lane's sounds (ef4ffec).
  - Every event of chapters 9, 10 and 11 is in JOB_SOUND: feast (game.ts),
    ridge and verse (seals-job.ts). The test reads them from the sources.
  - The Host is heard riding: ghost_gallop_far every 6 s from the nearest
    of its riders within 220 m, and none when none is near.
  - An aimed bolt's warning plays bolt_warn as Weather.addBolt pushes
    its ring, in the same frame.
  - herd_run follows the count of the wild herd at a canter or more
    within 150 m, full at 60. It reads the herd directly, as
    herd-run.ts counts it; herdRun.thunder can replace it once that file
    is committed. Only one of them may set the loop.
  - VOICE: a rider of the Host dies with spirit_release, and the Storm
    Walker with giant_slam.
  - ACTS.seals is ch9_feast, mq_riders, ch11_verse and mq_storm. The
    seals score plays while one of them is active. The test checks the
    day and the gallop: by night, at dusk and in camp every act plays
    one shared score.
  - Checks: seals-sound 7, signs 7, gold 3, opening 10; tsc 0; listen
    gate PASS, 186 heard, peak -1.8 dBFS. Gate owed.
- 2026-12-13 · graphics lane · What your yurt holds, pass 1 (5.8a; a43eddc).
  - The yurt has no inside to walk into, so what it holds stands
    outside it: a red chest banded in brass left of the door (a felt
    bundle on its lid past six kinds of thing), a rack right of the
    door with each tack id of the rack hung in its look's colours, and
    each trophy of the wall on the felt either side of the door (pelt,
    tusks, standard, or a thing on a board), by the item's icon.
  - src/play/home-view.ts `furnish`: one draw, no shadow, rebuilt when
    the rack, wall, chest or place changes. Read from the save, so it
    shows after a reload.
  - Board: docs/look/zone/home2/board.jpg.
  - Not done: a real inside; the struck yurt's roll behind the saddle;
    the forms are plain and built in code, not in Blender; pitched in
    tall grass the chest's foot is hidden; phone cost not measured.
- 2026-12-13, order 7.3 (chapter 11, The Verse No One Sings; story lane; f4f1868): Saule across, the Veil, the verse.
  - ch11_verse is a main chapter between mq_riders and mq_storm (CHAIN_INSERTS, quests.ts INSERTED), with no giver:
    Saule's intro is said as chapter 10 ends, and mq_storm requires it. Her V1 line "Go up to Tengri's Table" moves
    from mq_riders' end to its end. Steps: nightfall; Saule to the Veil (verse:across); the climb behind the fall
    (climb:veil); the verse read (verse:read); back down to her (verse:sung). Reward 500 xp, so chapter 12 is still
    met at level 13 in the full playthrough (order 8.8 sets the curve).
  - The escort (src/play/verse.ts, staged in seals-job.ts): she waits by the camp's fire until you come within
    10 m, then rides 5 m behind you at up to 11 m/s. A third of the way, three Riders of the Host (group
    verse_outriders) are spawned 45 m ahead of her and provoked. One within 3.5 m of her for 1 s throws her, and
    the escort starts again from the fire. They ride at the rider, not at her (the brain has one target): she is
    reached when they reach the two of you.
  - The climb: a 'veil' route in climbs.ts, 12 lips laid at the face's own contour behind the fall (x -140.9 to
    -139.1), from the cave floor (45.3) to the shelf's edge (70.2). climb.ts Ledge.gust and WATER.parted: the first
    hold of each reach (veil-1, 5, 9) is taken (grab, leap, or the Climb prompt) only while the wind's gust at the
    Veil is over 0.3. The gust front depends only on the wind's angle and clock, so this holds in game: about
    every 14 s for 3.7 s, never shut over about 30 s. Hanging below a shut hold, wayUp waits.
  - The verse (CUT_VERSE) is read on foot at the stone at the top for 2 s, and song.ts sings its four lines into
    chapter 11. The way down is east along the shelf and down a slope of at most 42 degrees (VERSE.down).
  - Saule's body is a placeholder: the cast's bard on a cast horse, so there are two of her during the escort. The
    water parting, the stone and the path are specs in notes-for-fable.
  - Proof: tests/chapter11.test.ts (8 tests) covers the chain; a node bot of the beats with the outriders met;
    her throw and the restart; the gust gate and the real climb to the top waiting for gusts, both on the real
    Player and solid world; the wind's gust duty; V1 saves past it and before it; and 23 fixtures played to the
    end. The logic.test playthrough and data.test MAIN are updated. The browser bot played ch11_verse:0 to
    mq_storm:0 in 142 s game time with 0 deaths, 3 outriders laid and Saule never thrown.
- 2026-12-13 · graphics lane · The stolen mares, pass 1 (3.6; bef597d).
  - The raiders' three horses carry men in red (Human 'raider_red',
    the built body 'raider' in its red cloth), seated by the herd's
    seat as the race's rivals are. Their horses are black and dark bay,
    saddled.
  - The twelve mares are a herd of their own with no tack. Ak Bie is
    grey; the rest are bays, chestnuts and liver chestnuts.
  - Cost while the chapter runs: one herd draw more and three riders
    of about 13.8k triangles each. Not measured on the phone.
  - Board: docs/look/zone/mares1/board.jpg, staged by the look tool
    (stage.mares), not shot from the chapter itself.
  - Not done: halters on the mares, Ak Bie's age, the red camp's
    tents, the picket line and its ropes, the grave-gold plaque.
- 2026-12-13 · graphics lane · The long lane's marks, pass 1 (4.5; 7becfc0).
  - Each of the seven is a round of white felt with a red ring and a
    dark eye, edged in red, on one pole 2.5 m over its middle, with a
    red pennant 1.2 m long at the pole's head and two tassels under.
    The camp's butts keep their straw.
  - Same face width as the butt (0.63 m), so the collider and the
    shot are unchanged. One shared geometry, seven draws as before.
  - Board: docs/look/zone/lane-marks1/board.jpg.
  - Not done: the pennant does not move in the wind; at 45 m the
    mark is still small on the screen; built in code, not in Blender.
- 2026-12-13 · load lane · The body warmed before it is drawn (2458d90).
  - The 567-650 ms stall after Ride out was the rider's own body. All
    its maps went to the GPU in one frame when it was first drawn, and
    its shader compiled in the same frame. The coat_white fetch was
    only the last load in flight.
  - Every body the cast adds (the rider, cast.person, dress) now sends
    one map per frame, then compileAsync, before it joins the scene.
  - Slow line: stall 0-50 ms. Gate owed.
- 2026-12-13 · load lane · camp:stays (e3b5c4c): when the move is done
  and the flag is set, the road camp's pack horses lose their tack
  (placeholder) and the site is the road. Visuals: notes-for-fable.
- 2026-12-13 · load lane · 7.4 the run (de696f6).
  - The wild herd is 160 everywhere, every one drawn (it was V1's 300
    with 120 drawn on the phone). ?run=N still sets it.
  - The Stampede call drives the real herd: each frame it gallops to
    22 m ahead of the front. Turned, it turns; when the call ends it
    is let go and settles by its own rules.
  - The camera opens on the herd's shape when 12 or more run within
    150 m. The dust is 3.1's stand-in, now always on; ?rundust=0 cuts
    it. The thunder bed is the sound lane's (act-sound.ts).
  - Phone triangle budget for the herd: 420k a frame with shadows.
    Over it, the level edges come in by a quarter the next frame;
    well under, they ease back out. 550k was tried and peaked at
    1.57 M in the scene.
  - Figure (proxy, storm, 10 min): fewest 48 a second, max 199
    draws, max 1.35 M triangles, 1,054 MB. FEEL.md.
  - The run is a clip (clips.json `run`): the call goes up on camera
    (a new `happening` drive).
- 2026-12-13 · endgame lane · The sound and score of the gold, order 8.9a
  (f541935). Chapters 13 to 16 meet 4.9b's bar.
  - The fire tune (music.ts FIRE_TUNE): sixteen notes, four a bar, two
    quick and two held. Saule plays it at the fire, in the camp score
    every act, one phrase in two on the dombra.
  - ScoreTheme 'gold' on ACTS.gold (ch13_gold, ch14_meadow, mq_barrow,
    mq_khan). Its motto, its cry and its feet are the fire tune.
  - The last chase: from the last ride's start to the Khan broken
    (sunrise.ts chase, ford, again, bay), the game holds the gallop
    score at full, before the boss score. Under 'gold' the strum plays
    the fire tune in order, untransposed. The test hears it whole 13
    times in 40 s, and never in the seals' gallop.
  - The chase is in the gallop's Dorian and the camp is in Mixolydian.
    The two share a contour, with the third a half step apart.
  - VOICE rows:
    - wight and wightArcher: rattle, rattle, moan
    - guardian: snort, spirit_release
    - khan: khan_roar for his warning and his last
    The game already adds gold_shatter and the victory stinger as the
    Khan falls.
  - The barrow's air:
    - Doors play door_stone instead of stone_slam.
    - The Khan's eruption plays mound_burst instead of giant_slam.
    - PuzzleRoom tells the game when a part is worked and when a puzzle
      is solved. The ossuary plays stone_step for a stone set down, and
      lever plus door_stone when solved. The other three puzzles play
      quest_tick when solved.
  - The sunrise: unload adds the dawn stinger to the camp's cheer.
  - Not done: the camp's own M_CAMP phrases step outside the camp's
    rendered range (flute 57 and 60; dombra 79 and 83). That predates
    this order; the gold test checks the fire tune's notes only.
  - Checks: gold-sound 7, seals 7, signs 7, opening 10, valley 9,
    corner 6, puzzles 8, gait-clock ok; tsc 0 on HEAD plus these;
    listen PASS, 186 heard, peak -1.5 dBFS. Gate owed.
- 2026-12-13 · mechanics lane · Clip QA: A3, the thrown rider's horse,
  and the gaits board's two faults (334ba1a, 7ed75a4).
  - A3 (hocks clip, the hind leg drawn long in a lean): the long-bone
    clamp of 855c6fa. Rerun with the stretch watch: 0 of 880 frames
    stretched, worst 1.17x.
  - Thrown: the fall frightens his horse (horse-mind's shy and bolt).
    5.5 s after, he is 28.4 m off the rider; 11.4 m before, standing
    over him first.
  - Gaits: the quick gaits' trunk carried higher (canter low 0.06, was
    0.28; gallop 0.12, was 0.2). Withers vs the stand: canter -6.1 cm
    (was -28.1), gallop -11.7 cm (was -19.7). Higher at the gallop, a
    hind leg on a 15 degree slope falls short just after lift-off.
  - The forward seat (figure.ts FORWARD_SEAT): from about 10 m/s the
    seat up 5 cm, the trunk 0.42 rad forward, the head up.
  - Not done: the gallop's withers are 3.7 cm past the 8 cm aim; the
    raider's mounted horse still bucks (rear -0.3) when hit.
- 2026-12-13 · graphics lane · The Naiman's dress, pass 1 (5.6; d3bd285).
  - The second kokpar side has a look of its own, 'naiman': the
    kokpar rider's body in its ochre cloth (rider_ochre), on dark bay
    and black horses. Before, they were the hooded black raiders' set.
  - src/play/riding.ts line "k.view.look" names it for the barging
    side (the mechanics lane's file; one word changed, tests pass).
  - Board: docs/look/zone/naiman1/board.jpg. The board's third horse
    is the liver chestnut tried first; it is black in the commit.
  - Not done: the four are one body and one face; the shoulder's bump
    and the stagger; the snatch's reach from the saddle.
- 2026-12-13 · graphics lane · First-person arms and bow, pass 1 (4.5;
  900acad).
  - The view model already had a recurved horn bow that flexes, the
    string, the arrow and both hands. Its sleeves were V1's blue with
    gold cuffs; they are the rider's pale felt (0xe2d8c0) with a dark
    red cuff (0x8e2a22), as his body wears.
  - Held at full draw (over 0.97) past 1.5 s the bow trembles, up to
    1.9 mm, growing over 1.2 s. No number reads it.
  - Board: docs/look/zone/bow-arms1/board.jpg (stills: the tremble
    does not show in them and was not filmed).
  - Not done: the draw hand at the cheek is out of the frame at full
    draw; the arrow's side for the thumb draw was not checked; the
    javelin's arm; the bow in the saddle and the twist behind (7.10);
    the still moment's look.
- 2026-12-13 · graphics lane · The red camp, pass 1 (3.6, 6.5; fad7f50).
  - At (180, -12), where there was bare meadow: Karabas's ridge tent
    at (176, -6), 5.2 m long, with a black horsetail standard; three
    smaller tents with their doors to a cold fire ring; a log.
  - The picket line: five stakes from x 184.6 to 208 at z -18.6, a
    rope with a sag, a tie at each of the twelve places (the mares
    stand at z -20 facing it), boulders behind at z -24.
  - The ground is trodden to earth round the tents and under the rope
    (layout.ts surfaceAt). Places are written as numbers in props.ts,
    after src/play/mares.ts MARES_AT: move both together.
  - Board: docs/look/zone/red-camp1/board.jpg.
  - Not done: the felt is one flat red with no seams or wear; no
    colliders on tents or rock; the mound across the road is not dug
    open (trench, spoil, dark mouth); the grave-gold plaque; night
    and the phone not shot; the mares not shown tied on the line.
- 2026-12-13 · graphics lane · The puzzles' stand-ins, pass 1 (6.1a;
  b0f5954). Forms only, in src/play/puzzles.ts; no number of a puzzle moved.
  - A Watcher: a balbal, a slab narrowing to the shoulders, a head
    with brow, nose and moustache, a belt, a cup at the chest, and a
    spear levelled to PUZZLE.hand.out at PUZZLE.hand.h. One mesh for
    the three (was nine draws, now three). His mark is a small pale
    stone with a ring cut on it.
  - A holed stone: a weathered upright ring 1.4 m tall with a red rag
    in the hole, on a rough foot.
  - The Veil's basin has a worn lip and its three parts are stones;
    the ossuary's blocks have a sunk panel a side and the Forty's
    ring on top; the floor marks are a ring and a bar.
  - Board: docs/look/zone/puzzles1/board.jpg (the circle and the
    crags only; the Veil's alcove and the ossuary were not shot).
  - Not done: the hand's real cast shadow doing the work; the rag
    and any sign of the wind or of a stone singing; water pouring at
    the Veil; the niche and the cache that open; colliders; built in
    code, not in Blender.
- 2026-12-13 · graphics lane · The move up, pass 1 (6.6; 7ec6af9).
  - The flock: a fat-tailed ewe (pale lumpy wool, dark face and legs)
    drawn 14 times as one instanced mesh, nodding as she walks. Not
    the flocks' built sheep (their drawer in skyviews.ts is tied to
    the wild critters).
  - The loads: a pack horse of the herd's body under each, saddled,
    with the load at his seat: felts rolled either side, the folded
    lattice across the top, roped. Camels wait on 5.13a.
  - The two riders: mounted on a bay and a grey, the racer's built
    body in teal and in rust. Each horse's way and pace are read from
    how it moved, since MoveUp gives only places.
  - Cost while the move runs: four draws more (sheep, loads, two
    herds) and two riders of about 13.8k triangles. Not measured on
    the phone.
  - Board: docs/look/zone/move-up1/board.jpg, at the start only.
  - Not done: seen on the road and climbing; a lost ewe; the dusk
    light that grows as you climb; the sheep's legs do not step.
- 2026-12-13 · load lane · The phone's draw sweep (de5e004, 359ac17).
  - Past 25 m on the phone, an enemy, and a raider of the stolen
    mares, is V1's figure, not his built body (four draws and their
    shadows each).
  - Flora's phone grid is 3 across, not 4. Two of the camp's people
    wear built bodies at a time on the phone, not three.
  - Proxy phone, draws median/max, triangles max, after:

    | Spot                     | Draws   | Tris max |
    |--------------------------|---------|----------|
    | the stolen mares' drive  | 195/222 | 1.49 M   |
    | (96,50), no chapter      | 181/186 | 1.33 M   |
    | the river camp (36,122)  | 199/207 | 1.14 M   |
    | the ford                 | 174/180 | 1.04 M   |
    | the feast ring           | 166/171 | 1.16 M   |
    | the move up at the camp  | 200/223 | 1.31 M   |

  - Not enough yet: the camp and the move up sit at 200, with
    one-second peaks to 223. The gate has no draw check.
- 2026-12-13 · graphics lane · The feast, pass 1 (7.1; 9fdf697).
  - The ring: 18 stakes at FEAST.ring's radius, a rope sagging
    between them, a ribbon a stake, two horsetail standards at a
    gate; the grass inside is trodden to earth (layout.ts).
  - On the camp's side of it: felts to sit on, a white cloth with a
    red edge, and on it bowls, bread, dishes of meat, fried dough
    and skins of kumis; quilts under the three elders.
  - The guests: the ten riders and three elders in a row, elders in
    the middle; of the forty, ten carry the row on, twelve stand
    behind, fourteen stand round the rope, four sit at the fire.
  - Each guest has a plain figure in his own colours (long coat,
    sash, sleeves, head, hair, hat); all 53 are one mesh, about
    37k triangles by my count, not measured. A named guest is his
    built body, sitting, within 45 m of the camera (14 m and four
    at once on the phone).
  - Shown from the feast beat to the chapter's end; the guests only
    through the feast, the bout and the council.
  - Found and not mended: the ring as feast.ts places it has the
    high pasture's herders' fire and lean-to inside its rope (it is
    8 m from the ring's middle), and the Running Ground's herd
    stands in and round it.
  - Not done: Qaisar's own body; the guests moving to watch the
    bout; the council in the elder's yurt; the match's riders and
    the Host; the valley's ten still ride their day at the river
    camp meanwhile; built in code, not in Blender.
- 2026-12-13 · graphics lane · The move down, pass 1 (7.5; c40465f).
  - Each of the ten pack beasts carries its load, by what the load
    is in move.ts LOADS: felts rolled either side and on top; the
    lattice folded on each flank with the roof poles long past the
    tail; the door, its posts and the crown ring upright; the
    smith's anvil and hafts in two panniers; two painted chests
    under a rolled carpet. All are roped over a pack pad.
  - A load is one mesh hung on its beast's body at his seat
    (src/play/pack-loads.ts), read once as he stands: it does not
    ride the back's rise and fall. Ten draws more while the move
    runs; not measured on the phone.
  - The loads come off with the tack when the camp stays.
  - The eight mares and their foals wear a coat by name; Ala, the
    piebald, is pale with black points, since the body has no
    patched coat. The pack beasts have five coats down the string.
  - Board: docs/look/zone/move-down1/board.jpg, at the high camp
    in the move's storm, so it is dim.
  - Not done: camels; a wet load darker; a lost load left lying;
    the lead rope from beast to beast; foals at a foal's build;
    Asan and Bolat as herders; the bolt and scorch of the thunder;
    the road camp's yurts after; built in code, not in Blender.
- 2026-12-13 · levels lane · Levels to 20 (8.8; 4a23db9).
  - The curve is the order's; only rewards are tuned. The main
    story's xp is set by a node playthrough (tests/levels.test.ts)
    that kills only what each step asks; every chapter is met
    0 to +0.18 of a level over its arrival level.
  - The story's pull now aims at the arrival level of the chapter
    in hand, not its level, so a rider on the story alone gets no
    pull; a laggard is still lifted. With the story told it pulls
    nothing (V1 pulled to the cap, which lifted test saves).
  - Old saves: one without the flag levels:20 is carried once. It
    keeps its level and xp, and is lifted to its chapter's arrival
    level if that is higher (a finished story to 20). A new game
    starts with the flag. Chosen over a save version bump, which
    would need a migration and new fixtures.
  - Bosses: as V1, each is met at about the rider's level. The
    Guardian is 17, the rider's arrival, not his chapter's 18; at
    18 the bot lost the fight on foot 3 times in 3. The barrow's
    dead are 16 to 18, one under the rider, as V1's 12 to 14 were
    under 13. The Storm Walker is 16 (chapter 12's test wins at 14).
  - Hunting past 14 needed ground: three night groups swap in as
    the story moves (wights on the Field after the lights, gilded
    wights at the great mound after the herd stays, a new Vanguard
    of the Host, L15, on the rim after the storm). Night stays at
    39 live.
  - Gear: weapon damage keeps V1's share of a same-level foe's
    health (about a fifth); armour hp scales with enemy damage.
    Three new pieces fill the last band (Darts and Helm of the
    Forty, Grave-Rider's Boots), dropped by the Forty's rares and
    the Vanguard. The smith's stock opens at the camp's names 2
    and 3.
  - Stance moves open by the arrival level of the chapter that
    shows them (Whirlwind 2, Impale 6, Sweep and Riposte 7).
  - Raider Outrider stays 6: at 7 it was 4 over chapter 3 beside
    its route (A3, checked by a straight-line node pass; the
    browser gate is owed).
- 2026-12-13, order 7.7 (chapter 12, Tengri's Table; story lane;
  8876da3): the move down, then V1's Walker beaten by passes.
  - mq_storm gains two steps before V1's. Step 0: the storm comes
    onto the high camp and the elder asks the way over the river.
    The crossing is a dialogue choice at him ('choice' options
    via:bridge / via:ford: slow and dry, or quick and wet). The
    game then begins the load lane's MoveDown by that crossing
    (table.ts moveWant); a reload in mid-move resumes the kept blob
    and starts no second move. Step 1 is done when the move is
    (move:down), and his first, standing for thunder, comes then.
    Steps 2-5 are V1's: Kozhakhmet, the Table, the Walker, Sarybai
    and "They were already broken." ch13_gold follows as before.
  - The Walker in passes (table.ts WALKER): a blow at a canter or
    more tells; one within 3.4 m of his middle tells 1.6 times as
    much; at a stand a blow glances (0.15). His collider is a 0.5 m
    post between his legs, so a rider goes in under him. Proof on
    the real Encounters: killed in 173 s in 16 passes, 0 strokes
    reached the rider; a blow at a stand is 8 against 96 in a pass.
  - Old saves: a V1 save on chapter 12 moves on two steps with the
    move and the first set (STEPS_ADDED).
  - Browser bot, mq_storm:0 to ch13_gold:0 by the bridge: the move
    734 s (lead 703 m, 1 of the herd lost), the Walker killed in
    165 s of passes, 0 deaths. Gate owed.
  - Not done: the Walker's stride (legs apart for a horse under
    him), the strokes read at a gallop, and crossing icons are
    specs in notes-for-fable. --via ford was not bot-run.
- 2026-12-13, chapter 11's escort, two fixes (story lane; 86c0bc7,
  5caa7f0).
  - The outriders ride for Saule: brains.ts WARD gives a brain with
    mem.ward her place as its player while the escort is on;
    struck, it rides for the striker 6 s, then goes back for her.
  - One Saule: people.ts away hides the fire's bard and takes her
    out of talk while Saule rides with you.
  - The bot's escort follows the nav path to the Veil (the straight
    line left it balking at a drop after a fight with night ghosts,
    blocked 900 s on both the tree and HEAD). Rerun: ch11_verse:0
    to mq_storm:0 in 222 s, 0 deaths, 3 outriders laid, the fire's
    bard hidden for the whole escort.
- 2026-12-13, chapter 9's ring, a fix (story lane; ee1bc72; asked
  by the lead from the feast board).
  - FEAST.ring moves from the high camp + (16, 18), which stood on
    the high pasture fire and its lean-to, to (184, -193) on the
    Table's flat: its rope 19 m and more from any prop, fire or
    yurt, 0.14 m of rise. Qaisar's spawn and the trodden circle in
    layout.ts move with it. It is 54 m from the camp's fire.
  - While ch9_feast is active the Running Ground herd's home and
    range are (205, -100): simulated on the zone, its nearest horse
    stays 42 m off the rope (40 asked).
- 2026-12-13 · graphics lane · Chapter 13, pass 1 (8.1; 0fa0b5d).
  - Karabas: the raider's body in its red cloth, on a black horse.
    He was the brown raider on a bay. He has no body of his own
    yet: he differs from his riders only by his horse.
  - The gold: two woven saddle-bags behind the saddle, a gold
    plaque under each flap, on Sarybai's horse and on Karabas's,
    shown through the carry only.
  - The lights on the ridge: fourteen pale points along
    GHOST_PATHS[0], a rider's hand above the ground, each a set
    size on the screen (5 px). Lit and wavering through the door
    beat, out one after another through the ridge beat's 6 s.
    One draw.
  - Board: docs/look/zone/gold1/board.jpg. From the door at 21:00
    about six of the fourteen show past the ground between.
  - Not done: Sarybai kneeling and the plaques laid at the door;
    Karabas's walk and blows at the door; the companions on foot
    have no walk; built in code, not in Blender.
- 2026-12-13, order 8.9b, the gameplay half (story lane; 225dc15):
  a rider at each gate turns you back with a line of his own.
  - src/play/gates.ts: Rakhimzhan (South Road), Old Tursyn (Pass of
    Winds), Zhaksylyk (Kings Road), Bekzat (Wolf Road). Each stands
    on the road at his gate. Read along the road, not as a circle:
    within 16 m of the gate (and 30 m of the road) he rides out to
    you, up to 6 m and never nearer than 4 m, and faces you; within
    8 m he says his line in a banner, once, until you have been
    40 m back in. At the map's edge by a gate the 25 s edge word is
    his; elsewhere it is V1's.
  - Why along the road: the game begins at the ford, 18 m inside
    the South Road's gate. A circle would have turned every new
    game back at its first step.
  - Drawn as a placeholder: the far-rider's body on a cast horse.
    His look and the place boards are the graphics lane's.
  - Proof: tests/gates.test.ts (4); in the browser at the ford
    nothing is said, and at 239 on the South Road and 238 on the
    Kings Road each man's banner came and his body stood on the
    road facing the rider.
  - Not done: the raider spawn gate_shora (226, -12) stands beside
    the Kings Road's man and attacks there; the men do not fight.
- 2026-12-13, gate_shora moved (story lane; 960afdd): from (226, -12),
  beside the Kings Road's gate man, to (202, 18) below the old mound,
  46 m inside the gate, flat, 20 m and more off the road, 40 m from the
  Kings Road fire and 37 m from the red camp. Shora's fight is his own;
  the bounty's words and the door fixture's facing follow him.
- 2026-12-13 · graphics lane · Chapter 14, pass 1 (8.2; ba2f9f4).
  - The Host's four: a small herd of their own drawn in the
    ghosts' spirit light (pale, lit from within), a pale rider on
    each. They were plain dark horses with no riders.
  - The flanks: each rider sits his horse as a far figure in his
    own coat, sash and hat, found by his id; Karabas and his two
    in red with black hats. They were riderless.
  - All seventeen riders are one draw (far-riders.ts), about 300
    triangles each; the Host's herd is one herd more. Not measured
    on the phone.
  - A mare turned carries her head up.
  - Chapter 16's freed herd and the horn's riders are drawn by the
    same view, so the horn's riders gained their figures too. Not
    shot.
  - Board: docs/look/zone/meadow1/board.jpg, the drive's start at
    18:30 and at 22:00.
  - Not done: the dead as built bodies (the far figure is boxes
    inside 10 m); bone horses; a mare fading into the mound; the
    held look back at the door.
- 2026-12-13 · graphics lane · The barrow's grille, pass 1 (8.3;
  01d392f). A bronze grille stands across the chasm stair's mouth
  (x 145.8, z 42.5 to 45.5, the hall of the Forty's east door):
  eleven upright bars to spear points, three bands, the Forty's
  ring and bar three times on the middle band. It grinds up into
  the roof over some seconds once the ossuary is solved, and is up
  already on a later load. One draw, drawn by the puzzle room
  (src/play/puzzles.ts). Board: docs/look/zone/grille1/board.jpg.
  Not done: a collider (the director still turns you back with a
  toast while it is down); dust and a sound as it rises; the
  hounds' bone look (enemies.ts holds another lane's hunks); the
  Guardian's second phase; built in code, not in Blender.
- 2026-12-13 · load lane · The phone's draw sweep, pass 2
  (f163337).
  - A rider's slings are put into the mesh of the scabbard, quiver
    or bow case they hang (one material): six draws, three now.
    On the phone what he carries casts no shadow (under a texel).
  - Props: a chunk under 400 triangles joins its largest
    neighbour; the cloth is one mesh (3,500 triangles valley-wide);
    the camp kit's areas are chunked too (the kings' mounds were
    one 96k mesh drawn in scene and shadow from the drive).
  - Flora's phone grid 2 across. The camp's butts one instanced
    mesh a kind. The eagle's feet and wing tips cast no shadow on
    the phone. The move down's horses past 18 m are the herd's
    instanced body on the phone (a far pack horse bare); the move
    up's two riders V1's figure past 25 m, as the raiders.
  - Proxy phone, scratchpad load3/spots.sh, draws median/max and
    triangles max, before (this morning's tree) and after:

    | Spot                 | Before        | After         |
    |----------------------|---------------|---------------|
    | the drive            | 208/229 1.53M | 173/185 1.40M |
    | (96,50)              | 180/185 1.29M | 152/160 1.24M |
    | the river camp       | 208/216 1.17M | 178/185 1.23M |
    | the ford             | 182/188 1.07M | 134/146 1.13M |
    | the rim / the lake   | -             | 119 / 117     |
    | the feast ring       | -             | 122/130 1.03M |
    | the move up          | 209/231 1.33M | 175/179 1.28M |
    | move down, climb     | 193/198 1.53M | 163/173 1.39M |
    | move down, crossing  | 202/208 1.35M | 179/191 1.37M |

    (After: run D, and the gate check's run on the final build for
    the move up and the move down.)
- 2026-12-13 · load lane · The phone's draw check (7d4b8b7).
  - tools/gate/checks/phone-draws.mjs: one phone page, the story
    stepped forward, ten places, the engine's counts every fourth
    frame; fails at 200 draws or 1.5 M triangles in any frame.
    Real clock, not ?media: the media kit's still world drew some
    20 fewer than the game. ~3 min. On V1 it cannot step the story:
    it is V1 red.
- 2026-12-13 · load lane · The summer goes on, part 1 (8.7).
  - The herd's pasture by the hour after khan:fallen (summer.ts):
    the tarn at dawn and dusk, the Running Ground by day, its north
    edge at night; the game sets the herd's home and range from it.
  - The barrow's dead at 20: level-20 twins (`<id>_20`, `of` the
    original, same loot, enemies.ts build), each barrow room's group
    giving way to its twin on khan:fallen. A kill of a twin counts
    for a quest asking for the original (logic.ts), so the Forty's
    Tolagai can still be laid after the end.
  - The board, the rivals and the calls already go on after the end
    (tests/summer.test.ts finds them over three clock-days).
  - Owed: the camp's moves between the road camp and the high
    pasture with the player on point; the Storm Walker's call.
- 2026-12-13 · graphics lane · The Snow Crag, pass 1 (8.6; 09e23a0
  and 1779999).
  - The tower: a wall of 40 by 52 quads drawn inside the climb's
    solid round (src/world/snow-crag.ts): seven upright ribs that
    wander as they rise, hollows up to half a metre deep and dark,
    a bed joint each 2.1 m, one split up the south-east side. It
    was six grey drums.
  - A shelf of rock under each of the ten ledges below the rim,
    its lip a hand's breadth out of the round, pale on top and
    dark beneath, so the spiral of the climb reads from below.
  - Frost in the hollows from half way up and a mantle of snow
    hanging from the crown; the cap and the solid are unchanged,
    and no random numbers are drawn, so no other prop moved.
  - The snow lotus: a rosette of dark leaves, three rings of pale
    green-cream bracts closing to a globe, dark flower heads in
    its open top, frost round it (src/play/snow-view.ts).
  - Board: docs/look/zone/snow-crag1/board.jpg.
  - Not done: the tower does not lean back into the bluff; the
    crown's mantle and the view from the crown were not shot; the
    props' paint still reads it tan, not granite grey; built in
    code, not in Blender.
- 2026-12-13 · graphics lane · The cliffs' slabs closed (5cac5e3).
  A fault of this lane's own mesh pass (5e714d0), found at the bluff
  behind the Snow Crag: a slab of the middle, far and lite levels
  had no back, and no top or underside where the next bed covered
  its middle, so from above, behind or along a wall only some faces
  drew and hung in the air as loose plates.
  - Each slab is closed on all six sides and runs back to the
    wall's own back, where the slabs abut; a dark core stands
    behind each bed's joints, so a joint is not a slit of sky.
  - A wall costs more: middle 186 to 288 triangles (148 to 232),
    far 114 to 176 (76 to 120), lite 36 to 48 (24 to 34).
  - Phone, the zone's 17 cameras after: worst 160 draws and 1,226k
    triangles (budget 200 and 1,500k).
  - Board: docs/look/zone/cliffs-pass4/board.jpg.
  - Still wrong: walls set on steep ground stand at odd angles to
    each other, so whole blocks jut where plates hung.
- 2026-12-13 · graphics lane · A slip to know: the commit
  "Decisions: the Snow Crag, pass 1" also carried the load lane's
  own uncommitted lines of this file ("The phone's draw sweep,
  pass 2"), committed by path with mine. Nothing was lost.
- 2026-12-13 · mechanics lane · Clip QA B: bodies keep apart.
  - A horse is a capsule along his heading (src/game/bodies.ts),
    in the fight, in the wild herd and as the rider's own horse,
    standing or ridden. The fight clears off the rider after he
    moves; the herd pushes its horses off each other (6 passes,
    12 with the rider in the press) and off every horse that
    does not give way. The butts and lane marks are solid to the
    ground, and the fight keeps 1.3 m off them.
  - Machine check: tools/gate/bodies/watch.js, in the bot and the
    swarm (cause 'bodies'): horses 0.3 m, a man on foot 0.15 m.
    Bot runs before: 1889 of 49962 frames bad; after: 29 of
    41915, all herd against herd in one 3 s press, worst 0.92 m.
  - Not done: those 29 frames, so the check still fails a run
    that meets a herd press; herd horses held on a steep bank are
    left overlapping rather than pushed onto it. The herd costs
    1.12 ms CPU a step at 300 horses (HEAD 0.49). ai-herd's bound
    is 0.4 m (now 0.33; the commit says 0.26, an earlier pass).
  - Saves from before wake at the camp fire (the stamp changed).
    Gate owed.
- 2026-12-13 · graphics lane · The cliffs' walls on the rock's
  joints (c9e4d25). The lead's note: at the bluff behind the Snow
  Crag walls stood at odd angles to each other and whole blocks
  jutted. Each wall took its bearing, its lean and its beds' dip
  from the metre of ground under its middle.
  - A wall now stands near plumb (0.05 rad back, 0.14 on ground
    under 63 degrees) on one of twelve bearings 30 degrees apart,
    read from the ground over its own 8 m, and as its nearest
    neighbour stands where it nearly can. Beds dip as one slow
    fold over the land, whatever dip the wall's kind was built
    with. So tops are level benches and faces are parallel.
  - On ground that lies back, a wall is set into the hill until
    its top's back is in the ground: its upper part is a step.
    No wall's end hangs over a drop, none stands over the brink
    above it, none stands out through the Veil's falling water
    (9 did).
  - Measured: 620 of 957 walls face exactly as their nearest
    neighbour (80 of 953 before); mean lean 0.11 rad (0.36).
    tests/cliffs.test.ts holds both, 7 pass. Meshes unchanged.
  - Phone, the zone's 17 cameras: worst 160 draws, 1,237k
    triangles (unchanged). Gate owed.
  - Board: docs/look/zone/cliffs-pass5/board.jpg.
  - Still wrong: a strip of the bare ground sheet shows beside
    the Veil's water where walls went back; the nearest walls
    are large plain faces; no talus on the benches.
- 2026-12-13 · mechanics lane · Saves keep their place where the
  land round it is the same (6cc35c3). The lead: saves from before
  00ba803 woke at the camp fire, and ship 1 is live.
  - Found: ship 1's saves (56de194, and ship 0's, 9613381: one
    core stamp) differ from today's world in the land as well as
    the solids, in 9 of 400 terrain tiles near x -62..31, z
    124..248. So "colliders alone" is judged per place, not per
    world.
  - A save keeps its place when the 31 m terrain tiles within
    12 m of it hash as they did when it was written (where.land,
    written from now on), or for a ship's save as the ship's land
    kept in src/game/shipped-lands.ts. Then resumeAt: a new solid
    there puts him on open ground within 10 m.
  - Measured: of 3,636 open 8 m spots a ship-1 save could hold,
    3,416 keep their place, 220 go home. The 23 control save
    fixtures in the browser: 21 wake 0 m from their place, 2 at
    the road in. 8 of them fail on chapter or level read back,
    not on place (a dev build of the shared working tree; this
    change does not touch them; not looked into).
  - Gate owed.
- 2026-12-13 · graphics lane · The Snow Crag is jointed granite
  with lying snow (f5c4638). The lead: it read as a smooth tan
  column under a flat cream plane.
  - Built in Blender by script (tools/rocks/blender/crag.py):
    82 blocks cut on a joint grid, a block under each ledge of
    the climb, a drifted snow cap. One mesh in the rocks' paint,
    which gains a granite palette and snow from the build's
    colour alpha. Every other rock is painted as before.
  - The shaft does not lean. The climb's solid is a plumb
    cylinder that tests/climb.test.ts pins, so the lean is in
    the rock's fabric: joints and sheeting tipped 0.1 rad north,
    into the bluff. A leaning shaft needs the solid changed.
  - The code-built tower (src/world/snow-crag.ts) and its cream
    cap are gone; the solid stays in src/world/props.ts.
  - Cost: 1,914 triangles on the phone and far off; 17,200
    inside 46 m on the desktop; one draw and one shadow draw.
    Phone, the zone's 17 cameras: worst 160 draws, 1,237k
    triangles (unchanged).
  - Found, not from this change: on the phone's tier a camera
    on Lotus Ledge facing the crag draws 1,992k triangles (163
    draws), over the 1.5 M budget. None of the gate's cameras
    stands there.
  - Checks: climb 8, snow 5, cliffs 7 pass; tsc clean. Gate owed.
  - Board: docs/look/zone/snow-crag2/board.jpg.
  - Still wrong: the ledge blocks' tops read as thin pale
    plates; the snow is a plain white dome with little relief;
    the block faces are large and plain from near.
- 2026-12-13 · graphics lane · The Forty's hounds wear the
  dead's look (01ccc13). They were the steppe's grey wolves.
  - A wolf coat 'bone': the wights' pallor (an ashen grey-green),
    no warmth in the legs or ears, and the wights' eye colour as
    a light of the eye's own. A pelt may now carry an eye glow;
    no other beast has one.
  - Shot at the barrow's door in the open, day and night. The
    hall itself is not shot: hounds the camera tool spawned in
    the room did not show in three tries, so the torchlit read
    is unjudged.
  - Checks: data, chapter15 4, director 16, bodies, gait pass;
    tsc clean. No mesh or draw changed, so the phone cost was
    not measured again. Gate owed.
  - Board: docs/look/zone/hounds-bone/board.jpg.
  - Still wrong: the body is a living wolf's (no ribs, no torn
    hide); a blow on a hound still throws a living beast's
    blood, not bone dust.
- 2026-12-13, the 9.1/9.2 rehearsal (chain lane; 1400ef0, c18be42,
  0007d98, 70fe292, 799bc28): the browser bot plays the main story
  from a new game to the credits.
  - Chapter 7: cutting a mare loose and searching the tent now show
    their prompt (on a phone the prompt is the only interact button);
    the mares led home keep 2.4 m apart (they closed on one spot).
  - The bot had no plan for chapters 7, 13 and 14 and still played
    chapter 15's pre-8.3 steps; it now plays each job's beat, the
    ossuary by solveStones, and reads the end card and credits.
  - run.mjs keeps the game's saves at a run's end; --load carries a
    later run on from them (no debugStep), as the chain did.
  - Karabas (raider_bek) comes mounted in chapter 7 although mares.ts
    says on foot; the bot meets him in the saddle. Left for the lead.
- 2026-12-13 · mechanics lane · The herd's cost (09a0e08). The lead:
  00ba803 took the herd from 0.49 to 1.12 ms a step at 300 horses;
  toward 0.7.
  - Kept bit for bit: every horse ends where 00ba803 put him (300
    horses, a ride through and a stampede, all positions equal), so
    the overlap bounds are unchanged (ai-herd 0.33 m, rider 0 m;
    the probe's gallop max 0.36). A pair is looked at again only
    when one of the two moved since; pairs whose centres are
    further apart than their bodies are passed over; headings are
    read once a step; the pairs are found without the other half.
  - Measured (best of 7, interleaved; the machine was loaded): ride
    1.57 -> 1.17 ms, stampede 1.05 -> 0.74, calm 0.61 -> 0.45;
    pre-B 0.51, 0.46, 0.33. About a quarter off; not 0.7.
  - Tried and dropped: extra passes only near the rider (gallop max
    0.36 -> 0.78 m, ai-herd 0.69), 4 passes (more frames over 0.3
    m), relaxation 1.5 (p99 up). Float32 headings broke the bound
    by chaos alone (0.47): the herd is chaotic, so any change that
    is not exact must be judged over many seeds.
  - What is left is the ground check in each nudge (half the
    work in a press) and the pass loops; neither shrinks without
    moving horses.
- 2026-12-13 · mechanics lane · The save fixtures (60aaab8,
  278566d). On HEAD's own build 15 of 23 failed; the lead asked
  which are expected.
  - 14 expected: levels:20 lifting a save to its chapter's
    arrival level (8 saves), a chapter put in later (ch7_mares)
    being behind a save past it (7.13), and steps put in since
    (STEPS_ADDED). fixture.mjs now reads these from the game's
    tables; 22 of 23 pass on HEAD's build.
  - 1 real: mid-tame froze the page at boot. 00ba803's far check
    asks the herd's grid who is near the rider before the herd's
    first step; an unbuilt grid held zeros and the query looped on
    horse 0 for ever. Any save loaded over 230 m from the herd's
    unplaced middle near a horse froze. Not in ship 1 (56de194 is
    before 00ba803). Fixed: the grid starts empty; mid-tame loads
    at its place, mq_horse:2 L3. tests/ai-herd.test.ts holds it.
- 2026-12-13 · graphics lane · A rider of the Host laid as he is
  thrown comes apart in the air (d409645). The story lane's note:
  his horse vanished at the blow and he lay like any dead man.
  - He goes over backward and is gone in 0.7 s, before he is
    half way down; a pale light goes out and mist rises 1.5 m
    (fx.laid). His horse runs on and thins out of the world
    over 2 s (HorseHerd.setShare, the screen-pattern dissolve
    the herd's levels already use). Nothing lands: no thud.
  - View only. tools/clips/host.mjs still passes both rides
    (thrown, laid, counted 1).
  - Staged for the board by a new blow kind 'lay' in the camera
    tool, which lays him without a hit: the board shows no hit
    flash or death burst, which the game adds.
  - Checks: chapters 9, 10, 11 and 13 to 16, ai, director, data
    pass; tsc clean. No mesh or draw added. Gate owed.
  - Board: docs/look/zone/host-fall/board.jpg.
  - Still wrong: his sabre stays bright for half a second as he
    fades; not shot by day or on the phone's tier.
- 2026-12-13 · load lane · The summer goes on, part 2 (8.7).
  - The camp moves with the grass: a day at each camp. At dawn
    of each day after the one it came in it goes to the other
    (road camp <-> high camp), by the move down's route either
    way (move.ts Trip; the up way is the route reversed), calm:
    no thunder, and the river takes no one (summer.ts campWant).
  - On point: told to the elder (choices point:on / point:off),
    the camp waits for him at dawn until 11 and sets out when he
    is within 60 m of it; he ropes the loads and drives the herd
    as on the move down. Without him (or he did not come) it is
    staged in at the other camp, pitched, while he is 160 m from
    both, and the site moves there.
  - What sets out is what came down in chapter 12; what a
    summer's move leaves behind comes in by itself (the next
    sets out whole again). Its own blob, 'summerMove'; chapter
    12's 'move' blob is kept as it was. Each staged move puts
    away the one before it, so the camp's beasts stand once.
  - The sixth call, hap_storm_walker (after mq_khan, level 16,
    420 s, any hour): the Storm Walker at 20 (storm_walker_20,
    a twin) on the Table in a forced storm; up to four of the
    ten gather on a ring 30 m round him (valley-riders.ts
    gather); his kill finishes it ('felled'), else 'walked'.
  - V1's rares: unchanged from V1 (same groups, same respawn
    900 and 1200, same encounter respawn); the barrow's two at
    20 after the Khan. Nothing to do.
  - tests/gait-clock.test.ts had failed since f163337 (the
    moves' far HorseHerds): it now lists move-job.ts and
    move-up-view.ts and checks move-job's herd is posed by each
    cast horse's own gait model.
  - The bot (tools/summer) over three clock-days saw the camp
    move each dawn (day 1 on point, ridden in by the drover in
    713 s with no thunder; days 2 and 3 on their own), the board
    deal 3 a day, the rivals faster each day, five calls with a
    rider on the flank, the Walker at 20 with four riders 30 m
    round him and 'felled', the barrow at 20, V1's four rares on
    their places, and no page error. Not yet seen whole: on
    point the drover brought the string in but none of the herd
    (twelve fell behind on the way up; the node test brings all
    eleven in); the wild herd 109 m short of its dawn pasture
    on day 1, after the ride.
  - Lotus Ledge on the phone: the gate's phone-draws check has a
    tenth place there (the graphics lane's camera C1, the lens
    held on the Snow Crag at 13h): 138 draws, 1.09 M triangles on
    the phone's tier. The 1,992k first reported there was read by
    tools/look/shoot-cameras.mjs, whose phone frame is the
    desktop's high tier at the phone's size (?media&q=high&shots;
    the file's queryPhone is not used). Culling instanced trees
    and walls by instance, for the lens and the shadow box, was
    tried: 1,992k to 1,240k on that frame and 1,035k to 813k on
    the phone, the picture the same; not kept, as the phone is
    under its budget there (the patch is in the load lane's
    notes for the graphics lane).
- 2026-12-13 · chain-fix lane · What the rehearsal's bot found,
  fixed in the game.
  - Chapter 7: Karabas is met mounted, not on foot as V2-BUILD's
    chapter 7 beat 6 and mares.ts had him (the lead's call:
    riders against riders is the act's theme; a raider is a
    rider in brains.ts). The step reads "Karabas rides out of
    his camp: meet him in the saddle"; the picket line's banner
    sends you to your horse; at half his strength he wheels his
    horse away. On foot the bot landed no blow in 400 s; in the
    saddle, 8 blows in 16 s.
  - Chapter 5: the elder walked his evening day home while the
    step waited on the Lotus Ride, which only he starts. A
    person who hosts an activity an active step wants now keeps
    to his post with a '?' over him (people.ts).
  - Chapter 13: the dead at the door press the attack on a man
    on foot (riders.ts PRESS: in to 2.6 m and the sabre, no long
    pass, no leash). The door took 305 s with the fight 120 m
    off; now about 40 s at the door.
- 2026-12-13 · pacing lane · Side work pays in step with the
  story (8.8; c464d0e).
  - While a chapter is in hand, side work's xp is paid in full
    until the rider is half way into the chapter's level, and
    a tenth past it (progression.ts sideCap, sidePay). Chosen
    over gating jobs behind chapters: one rule covers every
    kind of side work, repeats and old saves, with no new save
    state. The story is set to carry a rider from each
    chapter's level to the next's, so the cap lands him at the
    next one at its level or one over.
  - Side work: non-main rewards, medals and ride pay (not the
    Lotus Ride in chapter 5), discovery, pickups, kills a side
    job asks for, and rares, elites and bosses the story does
    not ask for. The story's fights and plain hunting pay
    whole; with the story told nothing is cut. Coin, gear and
    unlocks are paid whole: they are the other half of reward.
  - The board, journal and job card show what a job pays now.
  - Node rider doing every job as soon as open (repeatables
    each chapter): before, chapter 4 at 12.3 and 20 by
    chapter 10; after, every chapter at its level or one over
    (worst +1.38). The story alone is unchanged.
  - Swarm, side yes (quick-c464d0e-20261213-223509): seed 1
    took up chapters 1 to 12 each at its exact level (before:
    chapter 4 at 9, 5 at 9, 6 at 10, 7 at 12). Seed 2 took up
    chapters 5 and 6 a level under (4, 6), then 7 at 8; its
    browser crashed at 3084 s.
  - Not done: seed 2's shortfall is the bot's side agenda
    (tools/bot/side.js AGENDA waits for levels 5 to 7 that
    side work now brings more slowly, so little is taken while
    chapter 5 is in hand). The quiet screen's "Quest Complete"
    banner for a call still shows the full xp.
- 2026-12-13 · graphics lane · A hoard's gold put back in its
  mound is seen (8.5; forty-view.ts). Before, a banner only.
  - At the rider's feet, 1.9 m toward the mound's heart: the
    turf opens on dark earth (the grass parted by a pusher),
    seven pieces of gold fall from his hand, sink 0.2 m under
    a gold light, and the turf closes by 4.6 s.
  - A breath: the grass is pressed outward in a ring that
    widens to 11 m over 1.6 s (World.press, so it stands again
    in the press's own time, up to 28 s) and chaff flies.
  - One of the Forty on a pale horse, 2.6 m beside the crown
    (a small mound's stele stands on the crown itself), in
    the wight's body and the Host's cloth. He is seen from
    0.5 s, turns away at 3.1 s and is gone by 5.9 s. He casts
    the Host's light, carries no gear, and makes no sound.
  - Chosen over the plan's "three discs and a far figure":
    the far figure is boxes at 12 m, and discs under 0.6 m
    grass do not show without the turf opened.
  - Nothing is built until the first hoard goes back. While
    it plays, on the phone's tier: 10 draws and 35k triangles
    more, for six seconds (143 to 153 draws, 1,116k to 1,151k
    triangles, the rider and his horse shown, from behind him
    at the mound at (84, 62)).
  - Corrected: this entry first said that camera drew 273
    draws and 1,812k triangles on the phone. That was the
    desktop's tier at the phone's frame size: the camera tool
    loaded the desktop's query for phone frames until it was
    fixed the same day. On the phone's tier it is in budget.
  - Staged by stage.forty in the camera tool. Checks: forty 3
    pass, tsc clean. Gate owed.
  - Board: docs/look/zone/forty-gold/board.jpg.
  - Still wrong: at night the man is dim on a bright horse;
    the horse's bow hardly reads; the stele is a plain box.
- 2026-12-13 · graphics lane · The horse's check at a waking
  stone is seen (6.7).
  - When the horse is stopped by a stone that is awake, his
    forefeet throw clods and a low dust at the stone's foot
    and press the grass forward, and grit sifts down the
    stone's face. From a canter he rears; when the forefeet
    come down, 0.72 s on, the ground is thrown again.
  - How hard it is thrown goes by his speed (1.2 to 8.2 m/s).
    On a road, gravel, rock or a pad there is more dust and
    less turf in the clods than in a meadow.
  - It fires once a check: again only after 0.6 s clear of
    the stone. `Fx.check` and `Fx.sift` in src/gfx/fx.ts,
    `foreDust` and `stoneWall` in src/play/combat.ts.
  - Cost: particles in the pool already drawn. No new draw
    and no new mesh. Not measured on the phone's tier.
  - Staged by stage.check in the camera tool. A stone is a
    statue by day: give the camera an hour from 19.
  - Checks: chapter8 7 pass, encounters 22 pass, tsc clean
    on src. Gate owed.
  - Board: docs/look/zone/stones-check/board.jpg.
  - Still wrong: the clods are lost in a metre of grass, so
    in a meadow only the dust reads, and at dusk it takes the
    sky's pink. No sound of its own. The trot's check is
    faint.
- 2026-12-13 · mechanics lane · The lens (9262fe6, 71a21d3; clip
  QA C). The camera must not end up in a trunk or the hillside.
  - Where the lens ends up, the ball reaching its near plane's
    corners is tested against land, rock, walls and trunks; if it
    is in one, it is drawn in toward the pivot to the last clear
    place. A pivot in it takes the line from his eye; failing
    that, a step aside round a ring.
  - tools/gate/lens/watch.js fails a bot or swarm run on a frame
    with the lens in the land or a trunk (LENS FAIL, cause
    'lens').
  - Bot route mq_horse:0 to mq_wolves:0: HEAD 88 of 49108 frames
    in a trunk; now 0 of 52026. Board:
    scratchpad mech/qa/c-board.jpg (lent to the lead).
  - Still wrong: backed onto a trunk, the lens comes so near
    that the rider fades out (as at the boom's 0.5 m floor).
    Leaves are not in the check: the crowns' shader already
    opens the cards within 1.2-3 m of the lens.
- 2026-12-13 · mechanics lane · The spear on foot (3884d37; clip
  QA D1). It was held at the hip with its point in the grass.
  The on-foot stance now cocks the wrist back 38 degrees: point
  forward and up, butt behind. The grip already sat a third of
  the way up the shaft, so the mesh is unchanged. Board:
  scratchpad mech/qa/d1-board.jpg.
- 2026-12-13 · mechanics lane · The flock test's red seed 2
  (846797f). The lead asked for a bisect.
  - Cause: 00ba803's butt stands reaching the ground. With the
    old floating box put back, 00ba803 passes again. The drive
    runs through the archery range, and before that commit both
    seeds passed with 0-4 s to spare under 600 s.
  - Two herder changes failed and were dropped: giving up a
    pinned ewe in 10 s, and a way-on shy of solids.
  - So the bot's drive gets 720 s (the lead's fallback). Both
    seeds pass with 11 of 12 through. The game's limit stays
    600 s.
  - Still wrong: the bot's drive is slow and chaotic. It is a
    herder job, not a bodies one.
- 2026-12-13 · mechanics lane · The bodies watch and the herd
  (efd5153). The lead's call: two of the wild herd fail a run
  only at 1.0 m into each other, or the same two over 0.3 m for
  more than 2 s. Less is a warning count. All else stays at
  0.3 m and 0.15 m.
  - 1.0 m is the most this measure gives two grown horses (their
    spines crossing), so the rule reads "at 1.0 m", not "over".
  - Bot route: bodies ok, 0 faults, 34 frames warned (to
    0.69 m). Under the old rule every run failed, 13-89 frames.
- 2026-12-13 · budget lane · The phone at the Forty's mound,
  with the rider shown (9d0a81b, 4294092, ea083ca).
  - The gate's phone-draws check now reads every place with
    the rider and his horse in the lens, and fails a place
    read without them. Ten places had them already. Lotus
    Ledge did not: the held lens C1 stood 12-25 m over the
    ground. It is now read from the game's own lens behind
    the rider.
  - New place `mound`: ch9_feast:1, the rider at (84, 74.5)
    facing the mound, the game's lens, the gold put back, read
    for the whole 6 s moment. It is read before the move down
    is staged: a staged move (string and herd at the high
    camp, 280 m off) adds 28 draws and 116k triangles there.
  - On the phone's tier in the running game, HEAD 4e1b133:
    mound 204/206 draws (median/most), 1.44 M. Over. The
    graphics lane's 143/153 was a ?media frame, which clears
    the story's world. The crossing read 200 draws once.
  - Brought under by the load lane's instance cull
    (src/core/instance-cull.ts): woods, tree pools and cliff
    walls draw only the instances in the lens and in the
    shadow box. Mound 189/192, 1.29 M; all 12 places pass.
    Cost: about 0.5 ms a frame over 11,500 instances.
  - Frames before and after (phone and desktop, three mound
    cameras): the differences are no larger than between two
    shots of the same build (wind, clouds).
  - The look tool's phone frames now load queryPhone (ea083ca).
  - Gaps: the mound has 8 draws to spare. The staged move's
    far members are drawn 280 m off. Gate owed.
- 2026-12-13 · chain-fix lane · The rest of the rehearsal's
  faults.
  - The move down (2c7cba7): the string waits 20 s for the
    herd, not 90 (MOVE.waitMax). One left 30 m behind its last
    beast, out of the herd's body or behind a string done
    waiting, walks on by herself along the way the herd knows;
    so do the last few once most of the herd is in. Chosen
    over a longer wait: one mare should not hold ten loads.
    Both bot drives now bring 12 of 12 in (a foal was lost on
    the climb's bank or beside the bridge); the game's ford
    and bridge runs 12 of 12, no stall.
  - The whistle at the road camp did reach the horse: unhorsed
    by a raider north of the river, he came 250 m in 45 s. The
    bot gave up at 40 s; it now waits by distance, and remounts
    on the move rather than walking it (4a6600f).
  - Fights ride no farther out than 238 m (common.ts
    FIGHT_EDGE), and a body pushed off the rider slides along
    a wall (0740eb3). Kara Bek: bodies 0.21 m, was 0.91 m.
  - Chapter 9's wedge at 88,-70 and chapter 14's "below the
    ground" were the bot's: a 40-55 degree bank its plan ran
    along, and the bridge's box marked as deck where it is
    river (998b5ed). No hole and no bad collider.
  - A call's Quest Complete banner shows the xp it paid.
- 2026-12-13 · graphics lane · The inside of your yurt (5.8a,
  pass 2).
  - While the "Your Yurt" panel is open the lens stands in the
    room, a step inside the door, turning slowly. Closing the
    panel gives the lens back to the rider.
  - The room is one piece built in Blender
    (tools/camp/blender/inside.py, tools/camp/build-inside.sh):
    the lattice and its felt, the woven band, the roof poles
    to the crown's ring, the rugs, the hearth and cauldron,
    the chests and quilts at the place of honour, the bed, the
    table, the tack rail, the door. 10.2k triangles; 4.5k on
    the phone.
  - Its light is its own (src/play/yurt-inside.ts): the sky
    through the ring, the sun's patch, the hearth, and what
    the room throws back. The ring and the hearth are baked
    per vertex. The fire is higher at night.
  - The sun's patch goes by the hour as if the door faced
    south, whichever way the yurt is pitched, so it crosses
    the place of honour in the eye's sight. The sun's height
    is the world's.
  - It is drawn last over a cleared depth, so nothing of the
    world outside shows in it. The world is still drawn
    behind it.
  - On a screen 900 px wide or more the panel's sheet keeps
    to the right (540 px) and the scrim is light with no
    blur. On a narrower screen the sheet covers the room.
  - Cost: one draw. Fetched when the panel first opens, not
    at the start: 192 KB packed (90 KB on the phone). With
    the panel open on the phone's tier: 114 draws, 985k
    triangles.
  - Staged by stage.inside in the camera tool. Checks: home
    9 pass, tsc clean on src, the panel opened and closed in
    a browser. Gate owed.
  - Board: docs/look/zone/yurt-inside/board.jpg.
  - Still wrong: the rack's tack and the wall's trophies are
    not in the room (they still stand outside); on a phone
    the sheet hides the room; the hearth has coals but no
    flame or smoke; the quilts, bed and chests are boxes; the
    sun's patch takes no shadow from the furniture.
- 2026-12-13 · budget lane · The move's far riders on the phone
  (508bea1, the lead's call). Past 120 m the camp's two riders
  are their horses in the far herd's tacked body, and the
  riders are not drawn. The pack horses and the herd were
  already that body past 18 m.
  - Phone tier, move staged, the Forty's moment at the mound:
    183/201 draws, 1.45 M before; 175/185, 1.40 M after.
    Crossing: 176/192 to 160/174.
  - At 120 m a rider is a few pixels. No frames shot.
  - tests/gait-clock.test.ts fails on HEAD: it does not list
    src/play/forty-view.ts (c22323f) among the files that draw
    horses. That is the graphics lane's to fix.
- 2026-12-13 · graphics lane (Opus) · The Forty's pale horse in the
  gait test (0e557cb). It was already stepped by the gait model;
  the hand-off now reads as the test looks for it, and the lead's
  line names forty-view.ts among the files that draw horses.
- 2026-12-13 · graphics lane (Opus) · Cliffs, pass 6: the near faces
  and the fallen blocks (a50e2d4).
  - Near a wall the face read as dirt. Its relief, lichen and
    stains came from the ground's soil tile: its pebbles showed as
    dents, and its stones' crowns as ochre blots a hand wide, all
    on one plain plane.
  - Now the stone has joints at a second scale
    (src/world/rocks.ts, `joints`). Each bed splits into blocks of
    0.4 to 1.1 m, each a plane leaning its own way.
  - Half the joints are shut. The rest are hairlines or open 1 to
    2.5 cm, with their arrises worn round. One block in four has
    lost a corner. A bed's cross joints slant together.
  - The joints are read on the plane the face faces, and fade out
    from 12 to 28 m.
  - The soil's height is no longer the bedded stone's relief.
    Lichen rosettes read the tile at 0.9 m, a few cm across.
  - The Snow Crag's granite is unchanged. The scree has no second
    joints (`rockMaterial(0, 0)`).
  - Two tries were thrown out as brick walls: one in even courses
    with every joint open, and one where the pattern still showed
    at 30 to 50 m.
  - Fallen blocks (src/world/cliffs.ts, `talusPlaces`): two to
    five from every wall over 4 m, 0.85 to 2.1 m across, sunk a
    quarter.
  - Each rests on the first ground under 35 degrees within 9 m of
    its wall's foot, rolled on a little and to one side. None lies
    on a way, in water or inside a wall.
  - 663 blocks, in the 'block' rock's middle build. The nearest
    within 55 m are drawn: one draw, and none where no wall is
    near. They cast shadows on the desktop only.
  - Phone, the gate's phone-draws check against HEAD alone on the
    same machine: mound 189/194 against 189/193, crossing 169/177
    against 167/175, ledge 125/127 against 125/126. Green; at most
    2 draws and 0.02 M triangles where walls are near.
  - Checks: tests/cliffs.test.ts, 8 pass. A new test: every block
    is sunk on every side, on ground it can rest on, off the ways
    and the water, and by a wall. tsc is clean on src. Gate owed.
  - Board: docs/look/zone/cliffs-pass6/board.jpg.
  - Still wrong: thin contour-line stars on near faces. They were
    there before. They come from none of the mottle, the sun
    shadow, the partings or the bed bands: the source is not
    found.
  - Still wrong: at 5 m one wall (N1) still leans toward coursed
    masonry. The joints do not break a wall's outline, which is
    still ruled. Blocks below walls high on a face lie out on the
    floor, up to 10 m from the wall they came off.
- 2026-12-13 · graphics lane (Opus) · Cliffs, pass 6's fix (66ea454,
  the lead's note: at 5 and 10 m the joints were a mason's wall).
  - A bed's line wanders and steps by up to a hand every metre or
    so. Its split opens and pinches out along its length, so no
    joint runs straight for more than a block or two.
  - Two blocks in five split again across, at their own height:
    a bed's blocks are not all its height.
  - A bed's cross joints lean together, 10 to 30 degrees one way
    or the other. Most are shut or hairlines; one in twelve is
    open. The joints' dark is 0.5, down from 0.6.
  - Judged beside a real photo of the Tian Shan gorge, which is
    not committed. It is now bedded rock, not coursed. Real rock
    still has bigger planes and stronger light and shade than
    these smaller blocks.
  - Paint only: no draw, no triangle.
  - Board: docs/look/zone/cliffs-pass6b/board.jpg.
- 2026-12-13 · gate-prep lane · Gate 4's saves at the doors and its
  briefs (8.10, 9.1; 35eab4c).
  - The doors are real saves, not door fixtures: the bot plays a
    new game on a snapshot of HEAD (9381461) and the game's own
    save writer keeps each door's step; where a door needs a
    spot or an hour, the game's travel moves the rider there and
    the save writer writes it again. A save keeps no fight or
    barrow room, so a barrow door wakes outside the barrow.
  - 21 doors (tools/fixtures/doors.json, saves door-*.json). Two
    beyond 8.10's list: storm-coming (B10) and drive-meadow (B13,
    B17). The call is the Stampede at level 6, 150,-190: the only
    call that can go up there, about 3 min after the load.
  - Checks: `doors.mjs check` 21 of 21 at 402 by 874 on 9381461
    and b088dfb; `fixture.mjs load` 21 of 21; the bot plays on
    from boss-guardian and last-fifteen to their ends.
  - Controls: ctl-1..3 are act1-foot three times, one with
    `windup` planted (tools/compare/faults.js). The key is
    nalati-side/keys/8.10-gate4.json, read by `doors.mjs open`.
  - The bot from a new game blocked in chapter 14's drive (900 s,
    six still driven); played on from the drive's door save, it
    passed. The barrow and ending saves come from that run.
  - Fault, for the lead: a save made during the Khan's chase
    (mq_khan:2 or 3) wakes with him back asleep, whole, in the
    gold chamber (his carry out of the mound is in memory only,
    src/play/encounters.ts carryAbroad). The bot finds no Khan in
    900 s. door-act4-saddle is kept as the repro; act 4's saddle
    fight is played inside last-fifteen.
  - tests/chapter10 and chapter11 fail on HEAD 9381461 on the
    horse ("he is ahead, coming", "he rides to her") before their
    fixture test. The other fixture tests pass with 44 saves.
- 2026-12-13 · graphics lane (Opus) · The far ground, pass 2, and
  the evening's air (257ed1b).
  - The cut, stair-stepped edges of roads and rock patches came
    from the brush: each dab read the ground's masks a dab's width
    to its own side, and past 30 m a dab is a metre and more.
    That offset now fades out from 16 to 40 m. Beyond it the masks
    are read through the ground's own noise at two sizes (about
    13 m and 3 m, up to 2 m off).
  - A road's cut and an outcrop's take a second, finer break. Far
    off, a road's verge softens; an outcrop's edge stays crisp.
    Scree lies in tongues, not a ring round the rock.
  - The meadow's tussocks run 0.8 to 1.12, both in the blades
    (grass.ts) and in the ground.
  - The light re-key patch the plan names was already taken in
    baa254d. This pass re-keys 18.6 and 19.7 h only. The air
    toward the sun is gold, not peach: peach mixed with the blue
    haze made mauve. The haze, the shade's fill and a cloud's
    shade carry no red.
  - Judged by colour picked from real photos (refs, not
    committed). The rim's far ridges at 18:30 now read
    (112,127,141) against a dusk photo's (125,136,146); they were
    (112,125,150). The far vista's hills toward the sun read
    (146,138,128); they were a pink-grey (147,134,133). The 08:00
    and 13:00 far ridges already matched (115,133,142), so those
    keys stay.
  - Shader and palette only: no draw, no triangle. On the phone
    tier, 89 to 107 draws and 792k to 860k triangles on the far
    cameras. Three more noise reads in the ground's fragment.
    Checks: tsc clean; tests corner-ground 9 and puzzles 8 pass.
  - Still wrong: a paint-only rock patch on a meadow hill (the
    wolf meadows) is a flat grey stain with no relief, an issue of
    form, not edges. The camp's east hill shows mid-level cliff
    walls as stacked cubes. The evening change is small at half
    size; the far vista shows it most.
  - Board: docs/look/zone/far-ground2/board.jpg.
- 2026-12-13 · gate · The tests that stood a fight at (2000, 2000)
  to keep the valley's groups away (chapter 10's Host, chapter 11's
  outriders, the joust) stand it at (0, 100), inside the fight's
  zone, where no group of the night or day is near. Since 0740eb3 a
  rider's marks are held inside FIGHT_EDGE (238 m), so out at 2000 m
  every rider turned for the middle and never met the rider. The
  game is right (the zone ends at 246 m); the tests' ground was
  stale. Their figures are 998b5ed's to the digit.
- 2026-12-13 · A4 · The tracker's waymark counts a bank near the
  horse's limit (over 0.85 m in a metre) 8 dearer a metre and a cell
  off its foot 2 dearer, as the bot's nav has since 998b5ed. At the
  Coiling Dragon's bend at (88, -108) it pointed back up the climb
  (171 degrees off the way down the road); it now points down it.
- 2026-12-13 · A3 · Since 998b5ed the way home in chapter 4 comes
  down the Shepherds Ramp and along the Kings Road. Shora waits at
  (190, 44), radius 8, on the flat below the old mound, 47 m off
  that way (a rare sees 39 m); at (202, 18) he was 24 m off. The
  Field's four stones stand within 15 m of their waking stone, not
  18: the way passed 14 m off a level-10 stone. The door fixture
  rare-shora stands and spawns him at his place.
- 2026-12-13 · save-fault · A save made in the Khan's chase wakes
  to the chase. The save keeps his health while he rides the
  steppe (blobs.khan, no SAVE_VERSION bump: blobs are free-form).
  Loaded with khan:phase2 set and khan:fallen not, he comes back
  out on the broken mound, mounted, at the saved health held under
  his phase's line (60%, or 28% once khan:phase3 is set), so phase
  3 follows from the health. A save without the blob (older) wakes
  at that line: the chase's start. Horn blown and turned, he is
  held at bay at the ford; horn blown, not turned, he goes for the
  ford again. The door act4-saddle, re-made on d98c032, wakes with
  him 61 m off at 2,743 hp; the bot breaks him in 24 s (before: no
  Khan in 900 s). Tests: encounters (save round trip, old saves,
  the cap), chapter16 (the last ride from a save, at bay).
- 2026-12-13 · graphics lane (Opus) · The rider from behind,
  clothes pass 1 (5dd0df4; rider room 79674b0).
  - From behind at 4 m the coat's back was a flat column ruled by
    dark, even quilting lines. The plan's folds at the hem, the
    elbow and the sash's knot were already built, so this pass is
    the back.
  - In garments.py, paint only (no mesh, chart or triangle):
    - two or three drag folds a side run from the shoulder blades
      down and in to the small of the back, each side its own and
      each coming and going along its length;
    - a seam runs down the middle of the back;
    - the cloth bloused over the sash is in its shade;
    - the quilting on the body, sleeves and skirts is a faint line
      that bends with the cloth: 8 to 12% dark, from 22%.
  - The rider's five coats are painted again and ported. Everyone
    else wears the same garments.py and takes it at their next
    rebuild (rider-tools/rollout3.sh, about 9 min).
  - The rider stays at 27,938 triangles; tests/bodies.test.ts
    passes (14 ok). No draw is added.
  - Still wrong:
    - Through a close lens the change reads, at 18:30 most; at the
      play lens's 4 m it is small.
    - From behind the biggest faults are form, not paint. The
      sleeve heads are puffed like a blouse's. The torso is a
      straight tube with no taper to the waist. The braid's tip
      breaks into dots.
  - Board: docs/look/zone/rider-back1/board.jpg.
- 2026-12-13 · save-fault · Chapter 14's drive that blocked the
  bot from a new game was the game's fault. No state from earlier
  chapters was involved: every drive starts fresh in setDrive. The
  fault was chance. The last driven pair (a mare and her foal) ran
  in a panic before a rider pressing them. The Host and the flank
  riders follow the herd's middle, so the pair was never out of
  reach and never at the door, and the drive ran 900 m west off
  the map and never ended. The test's own bot policy got stuck in 4
  of 40 simulated drives. Now a mare or foal more than 60 m wide of
  the way is ridden back to it by the Host (as a stray is) until
  she is within 24 m: 0 of 160 stuck, all pass on the first try.
  Proof: run.mjs --load of the chain lane's ch7:7 save on c91b23d
  played into chapter 14 and through the drive (8 of 10 turned,
  try 1, 139 s) to mq_barrow:0, with no BLOCKED. Test: chapter14,
  "a drive pressed wide of its way" (fails on the old meadow.ts).
- 2026-12-13 · gate time · The gate's last run stopped its tests at
  chapter 10 (28 s); all 96 files take about 280 s one after
  another. tools/gate/tests.mjs runs the 18 that read the clock
  (or import a module of the game that does) one at a time and
  alone, then the other 78 four at once beside the machines (40 to
  60 s, then 77 to 140 s). phone-draws opens its page at 60 frames
  a second, where agent-browser held it to 30. Its settles stay
  1 s and 3 s; at 1.5 s the mound read 202 draws, at 3 s 194:
  209 s became 106 s. The gate's preview passes --bypass-lock. One
  gate on the working tree at load 13 to 14 took 11m00s, every
  check but first-load-memory green (1245 MB, with other lanes'
  uncommitted graphics in the tree). The browser checks, one at a
  time, are 450 to 510 s of it. Nothing else could be cut without
  reading less; the limit stays.
- 2026-12-13 · hill outcrops (3b) · The stacked cubes on the
  camp's east hill were the cliffs' walls on a hill: plumb 8 m
  faces with level tops and 3 m box ends, and at 200 m the far
  level drew every block with a dark joint, a mason's grid. Now
  there are two kinds of piece. A wall (cliff-a, cliff-b) keeps
  its ends, rolls its top back a metre, and at the far level shuts
  its joints, so a far cliff is long beds. An outcrop (cliff-c,
  cliff-d) has thinner beds that pinch out, and its ends and top
  turn back into the slope. cliffs.ts picks the outcrop where the
  ground rises under 1.75 in 1 and the steep band is under 34 m
  (the east hill), and on a bank of 7 to 18 m (the Wolf Meadows'
  grey stain), which had no rock at all. A wall whose end hangs
  over 3.1 m is sunk up to 2.4 m, or dropped. Walls: 968 to
  1,316, 599 of them outcrops. The phone builds every outcrop
  from one piece, to save a draw. Phone, same check on HEAD and
  after: mound 196 and 196 median (197 at most), climb 167 to
  170, triangles at most 1.32 M. cliffs.bin +62 KB,
  rocks-near.bin +170 KB. Tried and dropped: turned-in ends on
  every piece (dense cliffs lost their cover), one outcrop piece
  (a row of the same hut). Board: docs/look/zone/outcrops1.
- 2026-12-13 · the rider's form (3c) · From 4 m behind he read as
  a box with a ball at each top corner. The cause was not the
  sleeve head's size alone: his arms hang outside the coat's
  shoulder (the rig's arm joints are 21 cm off the spine, the
  coat's shoulder ended at 20), so any sleeve head showed as a
  puff beside a square corner. Lowering the head alone left a
  notch. The coat's shoulder now falls from the neck and runs out
  over the head of the arm to 21.5 cm (a dropped shoulder, as a
  chapan is cut), and the sleeve begins 1.4 cm lower, inside it.
  The waist is 13.6 cm half wide where it was 14.6, the skirt's
  top follows, and the blades are 5 mm fuller. The braid's tuft
  is one closed tapered loft of 64 triangles, opaque, where four
  alpha cards broke into dots; its tie is a third wider so it
  shows. No joint moved. 27,938 to 27,914 triangles, the next
  level 13,786; no draw more. Game 3a339b8, rider room 4064344.
  Honest size: plain in the 4 m crop and the close lens, small
  in the whole play frame. Board: docs/look/zone/rider-form1.
- 2026-12-13 · the rider's form (3c), a figure put right · The
  line above gives the arm joint as 21 cm off the spine. rig.py
  has it at 20 cm (armL at 0.2, 1.45). The 21 cm is the sleeve's
  centre line (20.7 to 20.9), and its outer edge is at 25.4 to
  25.8. The coat's shoulder ended at 20.2 to 20.8, on the arm's
  centre line, so half the arm hung outside it. The reasoning
  and the change stand.
- 2026-12-13 · banners as cloth (Gate 4, B8) · The "blank cream
  banner slab" the Gate 4 player met by the camp road is one of
  the kokpar field's 18 pennants: Cloth.ribbon in props.ts drew
  every flown banner as a flat rectangle of two rows of
  vertices in one colour. ribbon now hands any banner that
  flies level and is 0.3 m or more wide to a new `banner`: ten
  columns, a swallow tail, a sag of 17 to 27% of its length,
  folds aslant with their own normals, a hem (red on pale
  cloth, the dye deepened on dyed). Hanging tails and the
  bunting are as they were. The first try drew grey: the
  triangles were wound against the vertex normal, and the
  two-sided cloth material turned the light round. No draw
  more; about 2,500 triangles in the one cloth mesh.
  phone-draws not rerun (no draw added). Game 1e6b3b9. Board:
  docs/look/zone/banners1.
- 2026-12-13 · the stream as water (Gate 4, B8) · The "flat
  white sheets on the ground by the path" are the Snow Lotus
  stream where it meets the camp road at (-32, 88), on both
  tiers. Three causes in water.ts. The river's riffle rule
  (bed rising 0.012 to 0.09 over 2.2 m) fired everywhere on the
  stream, since the height map's grain alone is that much: for
  the stream it is 0.07 to 0.3, the shallow term 0.22 not 0.6,
  the edge's foam 0.4 of the river's, and short of a true drop
  foam is capped at lace (want 0.42). A drop counted where the
  bed fell away under a level surface (below the road): it now
  needs water under 0.3 to 0.55 m deep. The ribbon was 1.5 m
  half wide at bed + 0.5 m, but the banks reach that height
  2 m out, so its edge hung in the air: it is 2.4 m on level
  reaches (1.5 down drops) and its alpha fades at the
  waterline. The Veil and its cascade look as before. Tests
  deep-water 10 and cliffs 8 pass. Game 7659162. Board:
  docs/look/zone/stream1.
- 2026-12-13 · the strike's arc (Gate 4, B8) · The "white solid
  wedges" at a strike are fx.arc's fan (src/gfx/fx.ts): its
  light ran from 0.1 to 0.95 of the fan's depth, so the whole
  fan from hand to point was white, and its head was a square
  cut. Now the light is the blade's last third only (from 0.62,
  narrowing to 0.9 down the tail), the tail falls off faster
  (5.5, was 3.4), the head and the rim are soft, and the whole
  is 1.5 bright (was 2.3). The same fan, the same eight arcs,
  no draw more. Judged on the shader's formula drawn from above
  at three moments and on one arc held in the engine at
  mid-swing; not seen in a fight, and no gate check reads it.
  Game 5e9ccbb. Board: docs/look/zone/strike-arc1.
- 2026-12-13 · the opening (4.2, 4.3) · Chapters 1 and 2 were
  V1's (walk to the camp; six wolves) in V2's chain. Now chapter 1
  is Marat on the south bank lending his old mare, the drive of
  the twelve over the ford, through his fold and into the corral
  (nine or more), Sarybai's welcome with the sabre handed up, and
  a wolf and then a pair from the saddle. Chapter 2 is the ride
  west, getting down at the grass, one wolf and then three on
  foot with Whirlwind shown, and Marat taking his mare back. The
  drive is the corner's job played onward (one job, two gates),
  not the corner's job followed by the flock job: one drive, one
  HUD, and a herder that already passes it. The lent mare is the
  game's one steed (no second horse body). Old saves map by
  logic.ts STEPS_REMADE: V1's chapter 1 goes back to Marat, V1's
  chapter 2 goes back to the ride west with the mare lent and the
  kills toward six dropped, and a save past chapter 2 is
  untouched. Chapter 1's xp went from 350 to 320 to keep chapter
  2's arrival at 2.23. The staging kit (4.1a) was never built,
  so the beats are plain talks; Marat sitting with the ewe and
  the sabre handed up are placeholders (notes for Fable). Game
  2c81581, bot bb0da67. Board: docs/look/opening.
- 2026-12-13 · the hit's flash (Gate 4, B8, B9) · The "whole
  screen washed orange at a hit" is engine.fx.flash, added to
  every pixel in the last pass (src/core/engine.ts): red
  (0.55, 0.06, 0.04) for a blow taken, gold (0.5, 0.4, 0.15)
  for a level. A flash whose brightest channel is under 0.7 is
  now 0.6 of itself at the frame's edges and 0.12 in the
  middle; from 0.7 to 1.2 it eases back to the whole frame, so
  lightning (1.6 to 2.0) is as before. The callers are
  untouched. Seen held in the engine at all three strengths.
  Game 90fb48c. Board: docs/look/zone/hit-flash1.
- 2026-12-13 · the moves start, the saddle is kept (Gate 4, B13,
  B18, B25) · "No move or drive ever started": the move up ran on
  its own clock from the step's first frame, so a player at the
  fire never saw it go; the move down's door was already past the
  elder's question, so he offered no answer and nothing said what
  came next; the drive ran but its line ("Six in ten turned") and
  mark (the far end of the road) told no one how. Now the move up
  waits, the flock grazing on the road out, until the rider is in
  the saddle within 30 m of it (UP.takeR), and goes with a banner
  and the men's call; the tracker's line and mark (move-guide.ts)
  are the one thing to do now: the flock, the point ahead of it,
  the next load to rope, the stray, the mare to push out to a
  flank. The elder answers a told crossing. A load's banners wait
  for the title card. The save keeps the saddle
  (blobs.where.mounted), so a save made mounted wakes mounted;
  Gate 4's eight saddle doors were re-made seated (doors.json
  wake). A move-up save without `going` goes on if over 30 s old.
  Game e10becf.
- 2026-12-13 · the ground warnings (Gate 4, B8) · The "hard
  glowing slabs" (charge and throw lanes, the slam's ring) are
  TEL_FRAG in src/gfx/fx.ts. Three causes: an even fill (0.2,
  0.5 once filled) cut square; a last moment that turned the
  whole shape 0.7 white at 1.6 strength, which is the white
  slab "standing" by the horse; and the same strength at night
  under a raised exposure. Now the fill is 0.1 and 0.34 times a
  dry brush's strokes (two octaves of value noise, 0.4 to 1,
  stretched down a lane), the edges feather over 0.3 m, the
  line is 0.5 on the long sides only, the last moment pales the
  line and the front and lifts the fill by a quarter, and by
  night (ambient sky green under 0.04) all of it is 0.34. They
  are how a player reads an attack, so the line and the moving
  front keep their strength by day. Seen held in the engine by
  day and night; not seen in a fight. Not solved: a warning is
  drawn up to 2.4 m nearer than it lies so tall grass does not
  bury it, and so it still tints the rider's legs. Game a23ae4f.
  Board: docs/look/zone/warnings1.
- 2026-12-13 · a talk card holds the fight and the keys (Gate 4,
  B12) · E both talks and gets down, and with a card up the game
  saw no prompt, so E at a talk put a mounted rider on the ground;
  Escape shut the card and the same press opened the pause; foes
  engaged and struck under the title and under a card (act3-foot:
  Qaisar's first blows, a life). Now a card swallows E while it is
  up and on the frame it shuts, and Escape that shuts a card opens
  nothing; under a card or the title no foe engages and no blow
  lands (combat.carded); the fight starts when the card is gone.
  Right-click aim stopped the horse: the bow's line is the stick
  and the thumb let go slackens the reins, so an aim held without
  a key put him at a stand with no word. Now an aim held in the
  saddle keeps the pace he has; let go, he stands as before. The
  mouse is asked back for the lens as a panel or the title shuts
  (input.relock, only with the click or key that shut it in hand,
  so a refusal is not taken for a browser that never locks); a
  browser driven over the protocol cannot grant it, so that part
  is unseen. Game a0c8e40.
- 2026-12-13 · the red camp's tents (Gate 4, B8) · The "card
  wedges" are `tent` in `redCamp` (src/world/props.ts): four
  flat quads a tent. Each slope is now a grid (17 by 9) that
  hangs in from the ridge by 0.08 of the half width and up to
  0.085 more half way between two of its five pegs, with the
  foot drawn in between the pegs; the ridge dips 5% at its
  middle. Colour by vertex: three sewn widths (a dark seam at
  each third), bleached at the ridge, darker to the foot, the
  dark band kept along the hem. The door's flaps are 6 by 6
  with two folds; the back wall hangs in 0.12 with a seam down
  it; a guy rope and peg behind. The ridge stands at the height
  of the ground under the tent's middle and only the hem follows
  the ground. Same solid mesh, no draw more, about 6,600
  triangles for the four. tsc clean; phone-draws not rerun.
  Still wrong: the stones on the skirts and the picket's rocks
  are faceted blobs; the lesser mound is not dug open. Game
  930c97c. Board: docs/look/zone/red-tents1.
- 2026-12-13 · the barrow's rooms (Gate 4, B8, B9) · "One brick
  and a red stripe through every room, one even torch tan", in
  src/world/barrow.ts. The stripe was painted by `wall` on every
  wall alike: now `LOOKS` gives each kind of room its stone and
  its frieze (antechamber red and ochre; hall blue-black and
  ochre, with its shields; ossuary and chasm bare; vault a red
  0.6 worn; gold chamber ochre and gold), and a hash wears the
  paint off 12 to 60% of a frieze's stones. The masonry was one
  1 m block in a half bond: each course now has its own block
  length (0.7 to 1.5 m) and start, one stone in seven is darker,
  and wide damp stains (0.74 to 1.08) lie over it. The light:
  the baked torch term is raised to the power 1.9 and times 1.5
  (a pool at each flame, a tenth of the old light 8 m off), and
  the rider's lamp falls off at 0.16 d squared (was 0.09). No
  draw more, no triangle more. tsc clean. Still wrong: courses
  are all half a metre high; the pools are modest and no pillar
  casts a shadow; the chests are cubes and the door three
  blocks (not started). Game 5407e57. Board:
  docs/look/zone/barrow-rooms1.
- 2026-12-13 · the lens is inside nothing (Gate 4, B26, ctl-1
  to ctl-3) · The camera kept out of colliders only, and a
  banner, its pole, an awning, a tent, a lit stone, a cliff's
  rock and a tree's crown have none. Its boom also stopped
  0.12 m off what it met. Now whatever is drawn and holds still
  becomes the lens's own solid (play/lens-solids.ts, GROUP.LENS,
  which only the camera queries). It is cut into 12 m squares
  near him, time-sliced. A crown is a shell round its leaves.
  The lens is kept 0.24 m off what stands. On foot, drawn in
  close, it goes over his head and looks down at him. It is
  lifted over a body. A staged shot (a talk's) is kept out the
  same way: the swarm's r002 had the lens 4.65 m inside a hill.
  The stick drawn back turns the picture round behind him. The
  foe the camera keeps is held 2.5 s, so a circling pack no
  longer swings it. One mouse event looks 120 px at most, so a
  lock no longer tips the picture at the sky. The lens watch
  now tests drawn triangles and bodies' bones. Door sweeps
  (poses with the lens in or against something drawn, HEAD to
  fix): race-valley 47 to 1, act2-foot 372 to 0, karabas 119
  to 0, kokpar 19 to 0. Still wrong: about 150 poses at each
  of kara-bek and the drive's meadow, under a spruce's low
  skirt where his own pivot is in the leaves. That needs the
  leaves to dissolve near the lens (asked of Fable). Game
  ba9726d, 80be56c, af77d15, b2dfb64. Board:
  docs/look/gates/8.10-gate4/fixes-lens.
- 2026-12-13 · kokpar says where the field stops (Gate 4, B25) ·
  The match was lost 58 m from the field's middle. The only ring on
  the ground, the pennants, stands at 29 m, and nothing said a word
  before the match ended. Now 4 m past the pennants the referee
  whistles and a banner says "Off the field: turn back, 26 m on and
  the match is lost", once each time he goes out; the match goes on.
  A match lost by riding off says "You rode off the field". The line
  is not drawn on the ground: the pennants are the field's edge, and
  the warning is said where they are passed. Game 12e3c47.
- 2026-12-13 · the staging kit (4.1a) · One kit stages every talk
  (src/play/staging.ts, stage-shots.ts). Four shots: two people,
  over his shoulder, over the speaker's, wide. A staged beat names
  a shot a line (chapters 1 to 4: eleven beats); every other talk
  is the two-shot. A shot is searched round the pair on the side
  of the line the beat began on, and taken only when the lens is
  in no land, prop, body or horse, both faces are in frame above
  the card, and no solid, horse's neck (Gate 4 B3) or other head
  is between it and a face; a two-shot or wide keeps 1.3 m off
  posts. Failing that: the two-shot, the wide, the other side,
  then the game's own lens. A far voice inside a staged talk
  holds the shot. On foot he turns to the speaker and the speaker
  to him. Skip: the card's button, to the answers, else the end.
  The journal's tales replay the beats heard. No talk is offered
  with a foe turned on him within 11 m or a blow in the last
  2.5 s; one under way breaks off. Lines in the saddle above a
  walk, or in a fight, are said on the move: low on the screen
  over the highest thumb they would cross, 1.4 s + 0.42 s a word.
  Proved at 402x874 with the lens watch: 17 beat passes, 72 lines,
  each skipped and replayed, 0 bad frames; a line read at 8.6 m/s
  under no thumb; the first minute plays back the same. Not made:
  the ewe across Marat's knees, the sabre handed up, Marat leading
  the mare away (placeholders, specs in notes-for-fable.md). Wide
  shots hold small faces on a phone. Game 68b3007. Board:
  docs/look/opening/staging/board.jpg.
- 2026-12-13 · the storm seen coming (Gate 4, B10) · Chapter
  12's first step says the storm is coming down off the Table,
  and no storm cell is on until the step that reaches the
  Table, so the door's sky was clear. Now the weather keeps a
  storm front (src/core/storm-front.ts: x, z, k): while
  mq_storm waits before its reach step, k is 0.35 at the first
  look and 1 after 240 s of play, and the front stands 300 m
  beyond the Table (away from the valley's middle) coming in to
  60 m as it builds; any other lightning cell seen from outside
  it is a front at its own place. The sky draws it as a mass
  260 m high and 190 m across seen from the lens: a top line
  in wide heads bitten by billows, a lit crown a quarter deep,
  a slate body in rolls, rain under, a flicker inside; the far
  haze under it goes to its rain; a sun behind it loses its
  disc and shafts and 0.65 of its key. A module in core holds
  it, not a line in game.ts, because game.ts held eight hunks
  of other lanes. Two tries dropped: noise along the horizon
  alone drew the crown as upright streaks; lighting billows by
  the noise's slope cut it into white chips. Still wrong: the
  land under it is not shaded where it stands, only when the
  sun is behind it; the grass's wind does not rise with it.
  Not seen in the door itself, only held by the camera tool's
  new `stage.front`. Tests skylife 19 pass (one new). Game
  4b04a73. Board: docs/look/zone/storm-front1.
- 2026-12-13 · the storm's shade on the land (Gate 4, B10) · The
  lead's note on the first pass: the sky went slate and the
  camps stayed in full sun. A global uniform `uFrontShade` (the
  front's x, z, the reach of its shade, how far built) is read
  by `cloudShadow` in GLSL_COMMON, which every lit surface
  already calls: the sun's light is cut by up to 0.8 within
  0.45 of the reach, thinning to nothing at 1.1 of it; the
  reach is 180 m at k 0 and 480 m at k 1. The sky also drops
  the whole valley's key by 0.4 times k to the power 1.5 and
  the sky's and ground's ambient by 0.12 and 0.15 times k (the
  high cloud that runs ahead of a storm). Fires and lamps keep
  their light, so they show in the shade. Tests: wind 's shader
  text test not rerun (it reads GLSL_COMMON's wind only);
  tsc clean. Game 91189bf. Board: docs/look/zone/storm-front2.
- 2026-12-13 · the storm's sky (Gate 4, B9) · In a storm at
  dawn or dusk the clouds were the hour's pink and gold, blue
  showed between them at every hour, and the sun's key kept its
  hue, so the cliffs were lit ember red in the rain. In
  src/world/sky.ts `update`, by the storm's strength st: the
  sun's colour, the zenith, the clouds' lit and shade colours
  each go to a slate of their own brightness (0.88, 0.8, 0.92,
  0.85 of the way), the horizon goes 0.9 to the storm's fog
  (was 0.7), and the deck's density is raised to full by 0.9 st
  so no blue stands between its masses. Still a little mauve in
  the palest cloud at 06:12 and 18:30. tsc clean. (Correction
  to the entry above: the wind test was run after it was
  written, 4 passed.) Game 4383ab6. Board:
  docs/look/zone/storm-sky1.
- 2026-12-13 · the step's mark under the mounds (Gate 4,
  boss-guardian, last-fifteen) · A barrow group's place was its
  POI, the door in the field (the Sleeper's, the Golden Mound's
  crown), so below ground the distance ran to a point on the
  grass and rose going on into the next room, and the arrow was
  hidden besides: the eagle guides once she is his, and she
  cannot go under the earth. The reviewer went into the ossuary
  (a dead end once its stones are set) and never found the way
  east to the chasm. Now src/play/barrow-way.ts runs the way over
  dungeon-plan's floors and doors (and the span's ends and gap)
  to the step's room: its anchor, or for the hall its east door,
  since that step is to cross it. The mark is the farthest door
  on the way in clear sight with 0.35 m either side, so it never
  leads across a jamb or off the span; the distance is the way's
  length (it may rise a few tenths at a jamb; the readout is in
  5 m). The grille counts as shut until the ossuary's stones are
  set. The arrow is shown below ground whether or not the eagle
  is his. On the grass a barrow step marks the barrow's door and
  its distance runs on down to the room. Also the hall's horse
  burials lie against their walls (z 37.8 and 50.2, from 38.2 and
  49.8): 0.66 m from a post and 0.4 m from the wall they left a
  notch narrower than the rider, where he froze at 125.4, 48.7
  with the hounds circling; a test now holds every gap in a room
  shut or 0.9 m open. The ossuary corner (139.7, 21.3) was not a
  trap on HEAD: he walks out of it every way but into the walls,
  in the controller headless and in the built game with the
  wights there; the reviewer was looking for the way on. Tests
  barrow-way 6 pass (new). Game 64b7575.
- 2026-12-13 · gate lanes · The browser checks that judge only
  state (aim-toggle, aspect, coat, deep-water, escape, overlevel,
  stretch, tier, touch-keys, tracker, wind: `pair`) run two at a
  time, each on its own page and preview server. One shared page
  was refused: a check's state would leak into the next. Every
  check that measures (frame-log, lens, listen, loading, notice,
  phone-draws, replay) runs after them one at a time, with no
  browser beside it; the first-load family stays `alone`. On a
  clean clone of ba9726d it took 9m50s, against 11m06s one at a
  time (--one-lane), with every verdict the same, and the
  measuring figures the same within the noise (phone-draws 107.5
  and 107.2 s, first-load-memory 1197.5 and 1176.9 MB). Gate
  e202280.
- 2026-12-13 · bodies on a bank · The swarm on 3ea8a13 failed four
  runs on bodies. The rider's horse stood up to 1 m into ghost,
  ghost_lancer, ghost_bek and raider_outrider, and his standing
  horse into Kara Bek. Each place was beside ground steeper than
  1.25 m in a metre: the Ridge of Riders and the plateau's rim.
  The kinds were not missed. The fight's push off the rider gave
  up whenever its target was blocked, and Combat.blocked counts
  such a bank shut, so the man stayed in the horse. Now he slips
  aside along the hold; failing that he is pushed onto the bank
  anyway (EncounterHost.shut: blocked less the cliffs), since the
  rider's horse stands on it. Deep water, the zone's edge, a butt
  and a room's walls stay shut. Test: encounters, a rider into
  each kind held on a bank, 0.00 m (0.67 to 0.70 m without).
  Karabas spawning into the rider on foot at the red camp (0.68 m,
  ten frames, flat ground) did not come again in a bot run through
  the beat; it is not explained. Game 5f4301f.
- 2026-12-13 · night light (Gate 4, B9) · Measured on the
  reviewer's shots: by the camp's fire the horse was 78% bright
  on ground at 14%; in the wood the ground was 2 to 6% and the
  rider 1%. Three changes, all in the shared light. (1)
  src/core/engine.ts, the final pass: `fx.night` (the world
  sets it from the stars, 0 under a mound) lifts what is darker
  than 0.03 of white by `(l / 0.03) ^ -0.4`, four times at
  most; a power, so tones keep their order. (2)
  src/gfx/light.ts `lightFill`: by night occlusion cuts half
  of what it did. (3) src/gfx/globals.ts `fireLight`: the
  fall is `f / (1 + 1.2 f)`, and ground that faces up below
  the flame takes 0.62 of the light whatever its angle. In the
  wood the trees went 3% to 8% and the horse 6% to 9%; by the
  fire at 8 m the rider's shirt to the dirt went 2.4 to 1.8
  times. Not tried: a body nearer the fire than 8 m, a storm
  at night, the phone tier. tsc clean; no test reads these.
  Game 6856f64. Board: docs/look/zone/night-light1.
- 2026-12-13 · the lens check's self-test · 80be56c keeps every
  held shot out of the land and what stands, as the boom is. The
  lens check proves it can fail by holding the lens at a boulder's
  heart, so it read "a lens pushed into a rock: NOT caught". The
  game was right. A held shot may now be `raw` (rig.cine.raw, from
  M.cam's raw: true): put exactly where it says. Only the three
  must-be-caught scenarios (rock, body, animal) use it. Every
  talk's, vista's and eagle's shot is still kept out (lens-solids
  5 pass). Game 4c5faa0.
- 2026-12-13 · stuck-scan's time · On ba9726d the scan ran past
  its 420 s (62 s on 5b56421). Its stand-in rig has no moveYaw,
  which ba9726d's player.ts read, so every try drove the rider
  with NaN and none gained ground. 4a5906e's fall back to rig.yaw
  made it 115 s at load 33 on 4c5faa0, 0 traps.
- 2026-12-13 · memory in the runs · r004 of the swarm on 3ea8a13
  ended "target crashed" at 20:35 wall, with no figure to read.
  A bot or swarm run now logs `mem:` once a minute: the script
  heap, the renderer's geometries, textures and programs, and the
  fight's actors (tools/bot/mem.mjs). One evaluate a minute, no
  heap snapshot. Tools 8158012.
- 2026-12-13 · wolves in the grass (Gate 4, B5) · The Wolf
  Meadows' grass is taller than a saddle and a yearling is half
  a metre at the shoulder; a push lowered the grass under a body
  by 0.45 at most, so the wolf was a name plate. The grass is
  not made shorter (the place is its tall grass) and the wolf is
  not drawn through it. `World.push` takes `low` (a beast's):
  the width goes to the shader negative, and under such a push
  the grass drops by a further 0.4 times k squared (0.15 of its
  height at the middle) and is 0.3 darker. src/play/combat.ts
  passes it for fair first's two pushes; the rider's and his
  horse's are as they were (tried for all pushes first: the
  horse stood in a mown ring). Shot in a live fight, six wolves
  provoked by a script, so before and after are not matched
  frames. Left: only two beasts have a push, so a third wolf is
  still a name; past 6 m the grass in front hides the hollow.
  Tests: fair 3 pass; tsc clean. Game 07c08d5. Board:
  docs/look/zone/wolves-grass1.
- 2026-12-13 · the HUD clear of the rider and the ride (Gate 4,
  B20, B21, B23) · Causes. (1) quiet.ts stack() never placed the
  rider's plate (.q-me), so on a phone the step's lines and chat
  landed on his name. (2) The race box sat at st+138 on a dark
  plate. (3) xp and tenge floated over the horse in the saddle.
  (4) The title used a nowrap ellipsis. (5) Map names were drawn
  centred, with no edge clamp and no collisions. (6) Bag cells
  were icons only. (7) A phone layout played on keys showed no
  keys. (8) fair.ts heard blows within 24 m; the Storm Walker
  strikes from 40 m. Now the plate is first under the step, and
  upright the stack keeps to the top third, dropping the feed,
  then the chat. The race readout takes the step's place (top
  left on desktop and landscape), its middle third measured
  empty. The title wraps to two lines. Steps name their key
  (stepVerb in logic.ts), and phone buttons show keys when
  played by keyboard or pad. On desktop the prompt sits above
  the plate. Map names are placed by map-labels.ts, and a name
  that can only overlap is left out (4 of 33 on a phone). Bag
  items are named. Bosses are heard to 90 m (edge mark seen).
  Chat lines are held through a fight or bout, and a fight
  clears the shown line. Tests: map-labels, step-keys, fair;
  pnpm test and tsc clean. Game e5eeca1. Board:
  docs/look/gates/8.10-gate4/fixes-hud. Gate owed.
- 2026-12-13 · the riders' chat true and once (Gate 4, B17) ·
  Causes. (1) No-repeat was keyed by text, but the herd line
  names the place, so each rider re-said it. (2) The storm line
  took any cell in range; quest and move cells stand still.
  (3) FindSense had no cool-down. Now each line has a fact key,
  spent five minutes for every speaker, and a call is said once
  each time it goes up. The storm line needs a cell closing on
  the speaker at 0.5 m/s or more. The horse turns his head once
  in 240 s at most. Not changed: game.ts does not pass Chat its
  busy flag (the HUD holds lines instead), and a wolves call can
  go up during mq_khan (Happenings, not chat). Tests: chat,
  finds. Game e2ee803.
- 2026-12-13 · wolves in the grass, pass 2 (Gate 4, B5) · The
  first pass's hollow shows only from within about 3 m: from
  the play lens (2.3 m up) at 6 m the line to a wolf's back
  passes under the top of 1.3 m grass until 2 m short of him,
  so no hollow a wolf's width across can show him. Round a
  beast's push the grass now also bows in a wide dish: to a
  half at 0.8 of the push's width, whole again at 2.8 of it
  (1 m and 3.5 m for a wolf). The grass's pushers go from four
  to six and fair first's share from two to four
  (FAIR.pushers), so a pack of four all show. Tried first: four
  hollows with no dish, which was no better than two. Cost: no
  draw; two more turns of the grass vertex shader's push loop,
  not timed on a phone. The comment at the head of
  tests/fair.test.ts still says "the two pushers" (the test
  reads FAIR.pushers, 4 pass). Game acaa8ef. Board:
  docs/look/zone/wolves-grass2.
- 2026-12-13 · the horse's way on the high ground (Gate 4,
  act3-saddle, move-up, storm-coming) · Causes. (1) A rise too
  steep to stand on was a refusal at any angle, so at the knoll
  by (-106, -66) he stood dead. Now met over ~10 degrees aslant
  (LOOK.riseSquare 0.985) he goes across it along the contour;
  met square he holds and says so, in a fight too. The step's
  mark there points west over flat ground, so it was left. (2)
  The look-ahead left trunks out, so in the spruce at (66,
  -128) and (67, -216) he hit each one square and wedged. Now
  a trunk within nose + 0.45 s of pace is borne round, to the
  first side clear past it. One ~0.5 s check stays in the
  densest stand (trunks 2.1 m apart on a sidehill). (3) The
  waymark followed the climb only within 30 m of its line, so
  from the valley under the cliff at x 70 it pointed up the
  rock. Now 90 m (margin 80, warm 140; first look about 30 ms,
  ~16,000 cells), and a cell shut in by trunks takes the
  nearest cell's way. Tests: mounted-body, waymark (marks from
  three valley points reach the camp, never up the rock).
  Doors check 7 of 7. Game 0a89305; the balk line's game.ts
  hunk is in 80f4a68.
- 2026-12-13 · falls at the circle and under the mounds, the
  barrow's dead in the save, the race's cairn (Gate 4,
  boss-captain, last-fifteen, race-valley) · A fall at an
  arena the step marks wakes him 3 m outside its ring, on the
  side furthest from the spawn groups, facing in (falling.ts
  arenaWake); seen in game at (209, 138). Under the mounds no
  whistle is offered, and a press says why. A fall in a room
  names it, and a fall into the chasm says so. The barrow's
  dead are kept as an id list (blobs.barrowDead). On load they
  stay down a full respawn from the load, not what was left of
  it. Old saves fill the rooms. The cairn's three gates are now
  17 to 19 m apart, from 11 m. The bot still rides to gold in
  35.2 s. Checked, not changed: Wolf Meadows yearlings asleep
  at 13:00 wake for a rider within 9.9 m or a blow. A man
  standing still on foot in tall grass is hidden until 3.5 m
  (since 6cca31f). Tests: reward, encounters, riding. Game
  80f4a68, 39c3220. Gate owed.
- 2026-12-13 · cliffs as masses, not a quilt (Gate 4, B7) ·
  Cause: each 8 m wall was beds of 1 to 3.6 m cut every 2 m by
  plumb joints, every block at its own depth, lean and tone,
  each face lit by its own flat normal, and each wall one shade
  by a hash of where it stood. A face of many walls was a grid
  of near-square tiles with a pale lip on each. Now
  (tools/rocks/blender/rocks.py `cliff`): beds break in
  packages of one to three; joints run up a package at a
  slant; each mass is one face turned 8 to 15 degrees, near
  plumb (leant back 11 degrees they were pale shingles), its
  top corners rising on their own. `slab_level` blends each
  face's normal toward the wall's (SLAB_FLAT: mid 0.6, far and
  lite 0.45; bible 5.7). src/world/rocks.ts: `own` is a slow
  field over the land (uCloudTex at 0.0035), not a hash per
  wall; the build's tone weighs 0.45 of what it did. Walls
  mid 84 to 124 triangles (was 186 to 288), far 36 to 60.
  No draw added; phone-draws not rerun. Ledge tufts on the
  two cliff walls 2 to 0. Still wrong: the walls stacked up a
  face still read as a stair of 8 m steps (W3 from below);
  each piece's outline is ruled. Next: lean walls to the face
  where neighbours are near, or larger walls on big faces.
  Game dd0fb3f. Board: docs/look/zone/cliffs-quilt1.
- 2026-12-14 · 8.10 Gate 4 · Both reviewers missed the control (ctl-2, every
  beast's windup taken out): Opus read the badge and the ground arc, Codex saw
  the yearlings rise in all three and found no difference. By the book's rule
  the B6 comparison has not worked. Change 1 (of at most two): the game's wolf
  windup is made to read on the body (graphics lane), then the three control
  doors are played again by a fresh reviewer with the beasts' HUD warnings
  (badge, ground arc) hidden in all three, so only the body can tell. Codex's
  other faults were played on 63df8ba, before the lens, input, HUD, save and
  trap fixes: each is reproduced on HEAD first (codex-faults lane).
- 2026-12-13 · the dead by kind (Gate 4, B5 part 2) · Cause: every
  one of the dead wears one mesh (public/bodies/wight.glb) and a
  look only swaps its cloth map, so Barrow, Gilded and crowned
  Wights, and a Host rider and a lancer, were one outline. Now
  gear by kind, built in code beside the shield and the weapons
  (src/actors/gear.ts deadHeadMesh, cloakMesh; HumanGear head,
  cloak; actorviews.ts DEAD_HEAD): the bone look a ragged hood
  with a cape, gold a crimson horsetail over a mail neck-guard,
  crowned seven tall gold points; the Host's riders a long pale
  cloak, a lancer a swallow-tailed pennon under his lance's head
  (spear_ghost, merged into the lance: no draw). Rigid, on the
  head or chest bone, so the built body takes them with the rest.
  Not in tools/bodies/make.mjs as briefed: its bodies are skinned
  GLBs, and a rigid piece built where the gear is built costs no
  file to load. ghost.glb and guardian.glb untouched. Cost: one
  draw (and a desktop shadow) a wight or Host rider in view; no
  gate phone place has one, so phone-draws not rerun. The camera
  tool's stage.hold stands spawned kinds still and risen.
  Still wrong: the pennon is edge-on from the front; the Host by
  day shows only faintly; the hood's cape is a stiff cone; the
  cloak is rigid on a galloping horse. Game cc142db. Board:
  docs/look/zone/dead-kinds1.
- 2026-12-13 · the wolf's windup on its body (Gate 4, B6, change
  1) · Cause: a windup was a third of an alert stand with a
  quarter crouch, and the haunches sank only as the spring came
  (rear followed poseT), so for most of it a wolf stood with its
  head up like one watching. Now (src/play/actorviews.ts
  `bodied`): crouch 1, rear -1, snarl 1, alert 0, reached at a
  damping of 24 (a tenth of a second) and held to the spring;
  src/actors/beast-body.ts: the gather sinks 0.11 (was 0.07),
  pitches 0.1 (was 0.15) and takes the trunk 0.1 back over the
  hind feet. Head low under the shoulders, ears flat (snarl).
  Holds by attack: lunge 0.5 s, mother's combo 0.4, bite 0.35,
  snap at the horse 0.3, the combo's next bites 0.28. Fight
  timing unchanged (src/game/ai/beasts.ts untouched); the last
  two are under the asked 0.4 s and lengthening them is the
  lead's call. Leopard and other bodied beasts share the case.
  Board from the riding lens over a mounted rider, wolf 4 and
  8 m off in the Wolf Meadows' tall grass, 13:00 and 23:00. The
  camera tool's stage.pose holds a spawned beast in a pose.
  Still wrong: at play size (a wolf 30 px tall at 1280) the
  crouch is a smaller, lower blob; head-on the change is the
  head going under the shoulders. Game e892ae0. Board:
  docs/look/zone/wolf-windup1.
- 2026-12-13 · the wolf's windup, pass 2 (Gate 4, B6) · Cause:
  the lead read pass 1's board as "the wolf went away": the
  crouch sank it into the stems at 4 m by day, nose first
  (crouch, carry and gather summed put the muzzle 0.5 rad down).
  Now: src/play/fair.ts pushWindup 3.0 (attack 1.9) for a beast
  in its windup; src/world/grass.ts, under a beast's push the
  flat middle is 0.45 of its width (was 0.3) and the dish is
  sized on at most 2.2, so the pan is ~2 m flat and dark and no
  crop circle. src/actors/beast-body.ts GATHER [-0.35, -0.1,
  0.23] (was [0.06, 0.04, 0.16]): the head forward at the
  shoulders, muzzle level; blades rise with the gather 1.2 (was
  0.5). Shared by every bodied beast's gather (and a stagger at
  0.6 of it). Not done: a ridge of hackles; the body has no fur
  to raise and a ridge is geometry. No draw added. Game 072130f.
  Board: docs/look/zone/wolf-windup2.
- 2026-12-14 · Codex's Gate 4 faults 1-5, reproduced on HEAD first
  (codex-faults lane) · 1 (B23, call-stampede (46,-251), 210 to 11
  health, no source): reproduced. Walking down the escarpment west
  of the Running Ground (about 50 degrees) he leaves the slope in
  hops of 5-7 m, each a fall from its top: three took 210 to 1. A
  fall is now no deeper than the most his feet were over what was
  under them (one ray down a frame in the air); a drop off a ledge
  costs as before (5d95d50, deep-water test). 2 (kokpar, E after a
  steal put him down): reproduced; E never gets him down from a
  match's or a race's countdown to its card, the ease held at a
  stand still does (9ab1233). 4 (move-down, no crossing choice):
  the door's save has the bridge told already; since e10becf the
  elder says so. The step's own line ("Rope the loads") was never
  shown on a load: the way's lines now open when their words are
  new and are not spent under the title (13dce18); the door's
  brief says the bridge is told. 5 (act2-foot, no Cut at
  the picket): on HEAD Cut comes up in a fight within 2.2 m of a
  mare's middle, her head 1.4 m from it; 2.8 m now, the nearest
  mare is cut, and with its wolves down the step counts the mares
  and its mark is on the nearest tied (4e740da). 3 (B12 wheel):
  reproduced; the look (locked mouse, pad stick) aims the wheel
  and a free pointer over a slice lights it (d06afee).
- 2026-12-14 · First load's memory and title (7.18, loose-ends
  lane) · Nothing on the GPU grew since 5b56421: the same 44
  programs, 64.8 MB of textures, 29 MB of buffers. The riding
  figure is mostly when V8 collects: a forced collection at riding
  drops the renderer 145-210 MB, and clean HEAD builds read 1108 to
  1225 MB and the title 4.8 to 6.2 s on the same line. Cuts: the
  programs link side by side before the first frame (2ec5117; the
  title's link wait 0.3 to 0.1 s), the map is painted in slices
  after the title (15a89a9), the trees' far shadow mask is one
  channel (36f70b1, 4.2 MB). Not cut: the sounds of the Khan, the
  dead and the ghosts stay warm, as they warn.
- 2026-12-14 · Codex's Gate 4 screens, B20 and B12 (loose-ends
  lane) · The shop's pane covers no row: the list scrolls under
  a hard edge. Every panel's list now fades where it runs on, and
  ends clear of the sheet's horns. Graphics' choices take their
  own line; notes, stat lines and hints are brighter; Keys opens
  with Left and Right mouse as rows. The map's names, on HEAD
  with all 44 places found, cross nothing (map-labels.ts landed
  after Codex's build); its legend is centred off the horns.
  Not done: the pause's settings block is still the screen's
  bulk, a layout call. aeb4900; board in
  docs/look/gates/8.10-gate4/fixes-screens.
- 2026-12-14 · stuck-scan's guard · When every try drove with
  NaN, the scan ran out its 420 s with no word. Its self-test
  now first rides north on open level ground in each mode. If
  the rider is at NaN, or gains less than a trial's gain, the
  scan stops in seconds with "SELF-TEST FAILED, no scan" and the
  reason. On a ba9726d tree it read "the rider went 0.00 m in a
  4 s try" in 2.2 s. Tools 12f6669.
- 2026-12-14 · warn=body (Gate 4, B6) · `?warn=body` hides the
  beasts' warnings in all three control doors: their threat
  badge, and their ground arc and charge lane. The rider's own
  HUD and the warnings for men stay. Without the flag nothing
  changes. tools/fixtures/warn-body.mjs proves it on act1-foot.
  As the game is, 313 of 371 samples drew a lane and the badge
  was up in 28. With the flag, 0 of 382 and 0. Game 5ee8c69.
- 2026-12-14 · the first load on a median of three · One clean
  build read riding memory 1108 to 1225 MB and the title 4.8 to
  6.2 s, by when V8 ran its full collection. A single reading
  passed or failed on noise. The slowed line is now loaded three
  times, and the title, riding and memory are judged on the
  median, with all three readings printed. No collection is
  forced: the peak is what kills a phone's tab. Loads two and
  three run on their own browsers while the first is stopped in
  its minute in the background. The family took 99 s, against
  95 s for one load. The open line's memory is reported, no
  longer judged: it is one reading with the same noise. Three
  runs on HEAD at load 17-30 gave medians of 1197, 1168 and
  1205 MB, so the budget stays close. Tools 1dc1776.
- 2026-12-14 · 8.10 Gate 4 · B6 rerun (fresh Opus, ?warn=body, key re-dealt:
  ctl-3 planted) answered "no difference" again. Its answer shows why, and it
  is the game, not the comparison: the only cue it saw in all three doors was
  a quarter-second rear with the muzzle up just before contact; the new
  crouch showed three times in about 25 bites and each time sank into the
  grass, sat behind the rider or under the right thumb's buttons. So the
  comparison stays as it is (no second change spent); B6 fails on the game.
  Lead's call on timing, to make a tell a player can answer: a wolf's windup
  holds at least 0.6 s for a first bite or lunge and 0.45 s for a combo's
  next bite. A B6 lane reworks the tell (stare with the head up over the
  grass, a coat that reads against it, windups where the lens can see them)
  and proves the plant removes it; then the same three doors are played
  again by a fresh reviewer.
- 2026-12-14 · 8.10 Gate 4 · Codex play faults, items 6-8 and B6 fault 7
  (codex-faults lane) · 6 (move-up, Pitch found only in the bag,
  "Not in a fight" for minutes): reproduced. The plateau's outriders
  roam 40-80 m off and turn on a rider at the high camp's edge. On
  the high camp's ground at chapter 8's last step the world offers
  "Pitch your yurt here"; only a foe turned on him within 15 m
  stops it (065a809). With it, lightning: the camp's shelter stood
  at the river after the camp moved, and a rider standing to pitch
  took 73 health a bolt; the camp where it stands now shelters
  (76f17d6). 7 (B16, no sign of the call from afar): no view drew a
  call's sign. A stand-in column of dust or smoke from the effects
  pool now rises at the sign, about 36 m (770cbf4); the real sign
  is the graphics lane's. Below the escarpment, where the reviewer
  was, the cliff hides any sign under about 140 m: there the call
  is heard and spoken, not seen. 8 (B25 stuck spots): the banks at
  (200,-36), (219,-51) and (193,-86) are drops of about 7 m that the
  horse rightly holds at, but the balk was silent in a fight; the
  brink now speaks in a fight as the steep rise does (c37dc62).
  (-127,-23) is the steep rise said since 80f4a68; the chasm fall
  says so since 80f4a68; the vault corner is item 10's.
  B6 rerun fault 7 (keys flip in a pack fight): S turned him round
  to walk at the viewer. With a foe held in the picture, S backs
  him off at a walk facing it (202172f).
- 2026-12-14 · 8.10 Gate 4 · Item 3, pass 1 (graphics lane, fe17fe8): the
  stone warriors, the ossuary's coffins and push stones, the barrow's door.
  The four stone kinds were V1's box figure; they now wear the helmed
  raider's built body as one carved stone (figure-material.ts uStone,
  Figure.stone, STONES in actorviews.ts): no new mesh or map, the cloth's
  pattern kept faintly as low relief, grain and weather by the body's own
  chart so nothing swims. Grey granite with a little lichen, the spearman
  yellow-crusted, Moss-Beard green on what faces up, the Captain basalt
  with fire in his gold trim and a few cracks. Eyes at half V1's glow
  (folds in Codex B9's "eyes too bright under trees"). The door's three
  stones, the ossuary's two push stones and its four coffins are built
  from src/world/rough-stone.ts (a box worn at its edges, lumped, chipped
  in flat facets, chiselled flat-shaded); each coffin is a cist of four
  slabs under a capstone, the two on the south levered open on bone.
  Phone-draws on the stage: green, the mound 196 (as before). A stone
  warrior near the lens adds the built body's draws, as a raider's does;
  past 25 m on the phone he is V1's figure again. Board
  docs/look/zone/stone-warriors1/board.jpg. Still wrong: the lichen reads
  as a camouflage pattern at 9 m; the Captain's face reads as a dark skull;
  his fall-back far figure on the phone is still V1's boxes; the door has
  no turf over its lintel; the push stones are pale and soft-looking; the
  Captain's white hit flash (B9) is the next item's.
- 2026-12-14 · First load's memory (memory lane) · What the phone's page
  holds at riding is mostly load garbage the collector has not taken:
  a heap snapshot keeps about 40 MB of script objects and 153 MB of
  array data (sounds 62 MB, geometry copies 52 MB), while the script
  heap reads 190-340 MB and V8's pages 340-440 MB. Cut 1 (bafc4ee):
  MeshBuilder and CampBuilder fill typed arrays, not pushed number
  arrays (100 + 26 MB of the 190 MB the old generation collected to
  riding). The same meshes, bit for bit. Family medians of 3 on one
  HEAD: 1234 and 1183 MB (at the title) before, 1110 and 1119 MB (at
  riding) after.
- 2026-12-14 · 8.10 Gate 4 · B7 near trees, pass 1 (graphics lane, 6a5ca22):
  under a low bough the crown read as flat cards. Found on the Wishing Elm
  (the poplars' crowns stand over the lens): cards seen edge on were smears
  of stretched leaves and combs out of the crown's rim. In the leaf
  material (src/world/trees.ts), within 9 to 16 m of the lens a card thins
  out by the dissolve's grain as it turns its edge (its facing from the
  screen derivatives), and within 4 to 12 m the leaf map's tilt counts
  twice (desktop tiers; the phone reads no leaf normals). Tried and put
  back: the near cut widened to 2 and 4.5 m (the plan's step 2): a stipple
  ghost hung over the lens at 7 m. Shadows unchanged; no geometry, no draw.
  Board docs/look/zone/near-trees1/board.jpg. Still wrong: a big spray
  seen face on is still one plane with one shade; the real fix is the
  flora kit's near tier (smaller, more cards at the crown's underside and
  rim, plan B7 step 3). A bough's cut end shows as a black spike.
- 2026-12-14 · 8.10 Gate 4 · B9 night, pass 2 (graphics lane, 17bae0c): the
  trees had no moonlit side (moonRim is on bodies only). The leaf material
  (src/world/trees.ts, every level, the far stands too) adds a cold light
  on the crown's moon side (the key is the moon by night, so uSunDir):
  0.5 of (albedo 0.8 + 0.012) in the moon's blue, a 0.2 rim on that side,
  by uWeather.z (the stars), half in cast shade, times the crown's
  occlusion. Seen at 23:00 (gfx/cams-night.json), at 20:30 and on the
  phone tier. Board docs/look/zone/night-trees1/board.jpg. Not tried: a
  storm at night. The bark has no moon side yet (dark trunks between lit
  crowns read well, so left).
- 2026-12-14 · 8.10 Gate 4 · B10 the storm coming, pass 2 (graphics lane,
  5456146): a second roll in the sky shader (src/world/sky.ts, inside the
  front block, no draw): 0.34-0.52 of the shelf's height, as wide as the
  shelf's middle, a lit lip, a slate face in long bands, a dark gap above
  it. The wind (src/play/skylife.ts): stormFront.k adds 2 m/s to the
  base and 0.3 to the gust gain, faded out as storm goes 0 to 0.3 so it
  hands over with no step. Seen on gfx/cams-storm.json (F, N, E, M).
  Board docs/look/zone/storm-roll1/board.jpg. Still wrong: the shelf's
  own underside is the old quilt of arcs; the roll does not move.
- 2026-12-14 · First load's memory, cut 2 (memory lane, cb76d7d) ·
  The horse's skin maps and the trees' four colour maps let their
  decoded pictures go once uploaded (src/gfx/held-maps.ts, as
  skin-body.ts does for the bodies), keeping the files' bytes to
  decode again on webglcontextlost. The horse's maps were images
  Blink kept decoded; as ImageBitmaps (no premultiply, no colour
  conversion) they read back the same bytes. Family medians of 3 on
  one HEAD: 1172 and 1136 MB before, 1120 and 1080 MB after; the lost
  context is rebuilt. Single loads still range 1055-1338 MB: when V8
  last collected is most of the spread.
- 2026-12-14 · 8.10 Gate 4 · B11 one gust, pass 1 (graphics lane, 4bd4991):
  the rain (src/play/skyviews.ts) leans each drop by windAt() where it
  falls (WIND_GLSL in its vertex shader) with a 0.8 m/s jitter, falls at
  0.82-1.18 of 19 m/s, streaks 0.04-0.065 s of its fall, is 0.45-1 bright
  (most faint), fades within 0.7-2.2 m of the lens and to 0.6 by 34 m, and
  is coloured from uFogColor; a third of the drops wrap in a box 2 x 1.5 x
  2 (52 x 27 x 52 m). Same 4400 drops, same one draw. The ridden horse's
  mane (src/actors/horse-body.ts) takes windSpeedAt() at the horse (as
  the shaders' windLevel, x 1.6: a calm day as before, a gale's gust 3.6
  times it), not the gust gain uWind.w. Board docs/look/zone/rain1/
  board.jpg (gfx/cams-stormw.json). Not changed: the smoke (it already
  leans by the wind where it leaves); the rest line in src/play/
  director.ts says "The smoke goes straight up" in any weather (play
  lane's); the herd's manes (horse-herd.ts) still take uWind.w. The mane
  change is not seen in a still.
- 2026-12-14 · 8.10 Gate 4 · B8 warnings, pass 2 (graphics lane, f9aed24):
  the warnings' 2.4 m depth reach (TEL_VERT) tinted bodies standing in
  them. src/gfx/body-stencil.ts: BODY_STENCIL (write 1 where seen) on
  figureMaterial, horseMaterial, peltMaterial, bodyMaterial and the
  quadruped's; OFF_BODIES (draw where not 1, write nothing) on the
  warnings in src/gfx/fx.ts. src/core/engine.ts: the scene target has a
  stencil buffer, its depth texture is DepthStencil/UnsignedInt248 (24
  bits of depth as before), and the frame clears stencil. Not marked: V1
  humanoids and the herd (horse-herd.ts), a weapon or tack. Seen held
  (gfx/tel/shoot.sh) day, night and phone; not seen in a fight or on a
  charging wolf. Board docs/look/zone/warn-legs1/board.jpg.
- 2026-12-14 · the first minute ridden again · The replay check
  failed 39.0 m from first-minute.json, at event 139 (50 s). The
  bisect put it on 0a89305: at a gallop the horse bears round a
  trunk on his line. From 28 s the mare, turned west along the
  bank, keeps going past a trunk where she stood at it. The
  change is meant, so the ride was recorded again (8ca1077). It
  has the same story events (Marat, the mare lent, the whistle,
  two steps, the saves) and ends 39 m from the old ride. On
  80368e1's build it plays back 0.002 m from the ride with the
  same 169 events, alike in all three plays at once at load 88.
  Not 0.000 as before: since bafc4ee, a recording on HEAD is
  0.002 to 0.006 m off its playbacks (once 8 m on 17bae0c), and
  the commits between are shader-only. So something in the game
  waits on the real clock while recording, likely compiles or
  loads finishing on different frames. Playback alone is exact,
  so the check holds. The recording's real-clock wait is not
  found.
- 2026-12-14 · 8.10 Gate 4 · B26 camera, items 1-3 and the storm
  bank (camera lane, 33be1fa) · Barrow exit: the swarm's 30.5 m
  frame was its clock firing the travel's timer after a frame, so
  no frame was drawn with the lens left in the gold chamber; the
  lens is still put with him at every teleport over 2.5 m or into
  or out of a room (Player.onPlaced, rig.snap), so no reader of
  the lens, and no frame skipped under a menu, can see it behind.
  Head: a tree's crown no longer shortens the boom under 2.6 m.
  The lens goes into the leaves instead, which treeHole does not
  draw within 1.2 m. Crowns get their own group, LEAVES, beside
  LENS. Grass: the lens keeps over the blades (0.42 to 1.2 m by
  `tall`, times 1.15, plus 0.15). A look up that would sink it is
  given back, so in tall grass the look up stops at about 0.2
  rad. On foot in a fight the look up stops at 0.35 rad. The
  body-behind cast is kept: a floor of 1.5 m put the lens into
  the Captain's torso. Cliffs: lens squares are measured from
  their triangles' reach, and a teleport builds them at once.

- 2026-12-14 · 8.10 Gate 4 · B8 bank and rock slice, pass 2 (graphics
  lane, 413d72d): src/world/water.ts, a stream's drop and apron are broken by
  two noises (ropes down the flow at vAcross*2.6, a lip noise), and its
  foam over a drop greyed to 0.55 where thin. src/world/ground-paint.ts,
  steep rock ground (N.y 0.62 to 0.38) carries ledges every ~1.8 m up the
  fall line (lip x1.65, under x0.6) and fractures down it; the recess's
  base dark is 0.5 (was 0.46). Cameras gfx/st/cams-bank.json and
  cams-rock.json. Board docs/look/zone/bank-rock1/board.jpg. Still wrong:
  the ribbon's ends at a causeway are straight cuts, with no culvert or
  ford stones; the ledges are evenly spaced.
- 2026-12-14 · 8.10 Gate 4 · B9 hit flash, pass 2 (graphics lane, ab6240a):
  in figure-, body- and pelt-material the flash was mix(col, uTint.rgb,
  w), a flat white figure at w 1. It is now mix(col, col * 1.7 +
  uTint.rgb * (0.06 + 0.5 * rim^2), w), rim = 1 - |N.V|. The flash's
  timing (actorviews.ts, 1 decaying at 7/s; beast-body.ts at 0.7) is
  unchanged. Seen held (gfx/st/flash.sh) on a Captain and a wolf by day.
  Board docs/look/zone/hit-flash2/board.jpg. The V1 humanoid and the
  quadruped's own flashes (far tiers) are unchanged.
- 2026-12-14 · 8.10 Gate 4 · B6 the wolf's tell (B6 lane, f9f302b) ·
  Cause, logged frame by frame in act1-foot: the reviewers' "rear,
  muzzle up" was the lunge's leap (head 0.5 to 1.7 m, muzzle 20 to 35
  degrees up), not the windup. The windup was 0.7 s (FAIR_WINDUP at
  level 2) of the same crouch the wolf circles in, with its head 0.44 m
  up in grass whose median top is 0.8 m. It was never above the grass,
  and it was behind the rider in 43% of lunges' windup frames and 90%
  of close bites'. Now a wolf's windup is a stare (beast-body.ts STARE,
  actorviews `stares`): it stops, its head comes up level over the
  grass on him (0.81 m), ears up, haunches down, in the windup pan.
  Its windup holds WOLF_TELL 0.6 s (a combo's next bite 0.45). fair.ts
  marks a beast the picture hides (off it, behind the rider, under
  FAIR.thumb), and the wolf circles to FAIR.open first, or waits
  WOLF_LENS.wait 3 s. Coat: grey and yearling are darker, with a
  near-black saddle and a paler face, ruff and legs (colours only). The
  plant also draws its one frame as the stalk. In browser runs a windup
  as it is showed the stare for 15 to 22 frames, and planted it showed
  none. Fight, 2 x 80 s, a standing rider at HEAD against this: 19.5
  and 20.5 windups, 77 and 73 hp lost; a rider who guards while a
  windup is in the picture lost 58.5 and 52.5. Fight length was not
  measured, as the scripted cuts did not land. Leopards and boars keep
  the old gather. warn-body.mjs passes. Board
  docs/look/gates/8.10-gate4/b6-tell (42bb5fd). Still wrong: from in
  front the stare reads as a wolf standing tall; the leap still rears
  nose up; at 6 m a yearling is 25 px tall.
- 2026-12-14 · 8.10 Gate 4 · B26 camera, item 4: the kara-bek
  wake (camera lane, 9803def) · The Lotus herders' fire puts him
  with his back to a pine (-131.2,-94.2), so the lens stood in
  its boughs and the brown planes. A cut now turns the lens to
  the nearest side, in eighths, with 3 m of room behind him. It
  does not move the wake spot, which is the camp's own. A waking
  and the Unstuck button are cuts however short the move. The
  Captain's coat at melee: 0 to 5 of 57 frames, all inside the
  watch's margin only, left as is.
- 2026-12-15 · the swarm's limits on V2 · V1's 2600 and 7300 game
  s cut V2's longer story short. Five quick seeds on 9bcf0e1, cap
  lifted, two at once at load 17 to 88: main finished in 5011,
  4466 and 4483 s; side in 7174 s; seed 4 looped on the Butts and
  ran out 150 wall min. None was clean (a body frame and lens
  frames in each). So, as V1's side limit, 1.5 times the slowest
  to finish: main 7520, side 10770. The wall guard is now 1.25
  game s a wall s (101 and 144 min), not 2. Runs went 1.32 to 1.77
  game s a wall s two at once, so at 2 the wall cut runs still
  playing. FEEL.md "Time limits on V2". Tools 929cf29.
- 2026-12-15 · the lens watch's false positives · The camera
  lane found two. "flora": a tree's shader draws no leaf within
  1.2 m of the lens and no wood within 0.35 m (dissolved to 0.8),
  so the watch leaves a tree out within 0.8 m. "a body (head)"
  owned by "scene" was mostly the rider's own head. His body is
  the cast's (cast.worn), so the watch did not know it as his and
  counted it in first person. It is now his. Also, any body is
  left out while uNearFade dissolves it round the lens: the riding
  camera, not first person or a staged shot. The watch's test
  shows a head drawn whole caught and the same head dissolved
  not. Tools 30b8864. r001's 4770 flora and 1167 head frames were
  counted before this.
- 2026-12-15 · the feast's seating, pass 2 · The people's 'sit'
  loop is now cross-legged for everyone who uses it (the feast,
  the camp at its fire, the bard, the valley's riders, Marat):
  seat 0.18 m up, thighs out flat 45 degrees off the front and
  turned so the knee bends level, shins folded under. Ways by
  `sitWay`: hands on knees, leaning on the left hand, a bowl
  raised (a mesh on the hand bone, three draws at most while
  near), bent over the lap (Marat, for the ewe). Changed the one
  loop, not a new one, so the opening's sitting pose is done
  with it. The four guests left at the camp's fire 55 m off sit
  at the row's end. The grass beside the ring's camp side is
  grazed short (layout pad 0.55) so the felts lie on turf. The
  plain forty have eyes, brows, cheek shade, a mouth, a collar,
  cuffs, a hem band, folded arms or a bowl. Game 5001b6c, board
  docs/look/zone/feast-seat1. Still wrong: the built bodies'
  coat skirt follows the turned thighs and stretches into pale
  blades over the shins (a cloth-skinning fault: weight the
  front panels to the hips in the bodies' build); a raised-knee
  variant was tried and read worse; the standing forty's faces
  are dots at 7 m; the seated plain figures were not changed.
  Phone draws not measured; gate owed.
- 2026-12-15 · the Host's pale horses (Gate 4, B9) · A ghost's
  horse (HorseHerd, uSpirit) was 72% one flat glow; it is now lit
  from within as a pale horse by the moon: lit side to the hour's
  key, shade side, dim belly, rim brightest, tack a step under,
  the legs to a pale mist at the hooves. Each ghost's horse
  within 30 m takes a firelight slot the flames left empty as a
  cold light (a negative w, fireLight), a pool of 3.6 m at its
  feet; a mounted man's horse stands down into a steep bank up
  to 0.34 m so its downhill hooves reach. The camera tool's
  stage.pin holds the Host's riders, who rode 30 m off before.
  Game f3ca0b8, board docs/look/zone/host-glow1. Still wrong:
  on the bank the horse rears (the AI's pose) against a near
  cliff, a slope no horse would stand on; the pool shows on rock
  but is faint in tall grass; the ghosts are still the brightest
  thing at night, now with form; only four slots, so by a camp's
  fires the Host gets none; the riders' own glow (figure spirit)
  untouched. No draw added; phone and gate owed.
- 2026-12-15 · a coat's skirts on a sitting man · The blades over
  the shins of everyone sitting cross-legged were not a fault of
  the bodies' weights: each skirt has its own joint (skirtL,
  skirtR), and figure.ts gave it 0.6 of the thigh's whole turn.
  The seated thigh is turned over about its length as well as
  laid out, so the skirt was wrung. Fixed in the game, not the
  bodies' build (no body rebuilt): from 60 degrees of a thigh's
  lift on, its skirt goes where the thigh points and takes none
  of the turn, and the joint is drawn in (0.7 across, 0.92 long)
  so the bell it hangs in does not lie out as a board. Under 60
  degrees and in the saddle nothing changes. Game 1573a58, board
  docs/look/zone/sit-skirt1. Still wrong: a patch of trouser
  shows through the skirt at the hip from the side; the hem
  stands up a little at the knee; the seated thighs splay almost
  in one line (the pose). Found on the way: the hurt ewe of
  chapter 1 stands in front of Marat and hides him, since a
  sheep has no lying pose (SHEEP has no `lie`), and he sits in
  tall grass. No draw added; gate owed.
- 2026-12-15 · his back to a wall on foot (camera lane, B26
  item 5) · Drawn in all the way, the lens stood 0.6 m over his
  hat, inside the 1.6 m near fade, so he was dithered out and
  the picture was the floor (the vault's corner at 156,68; the
  Khan's fight at 164,75). It now goes up to 3.4 m over his feet
  and in over him (HEAD_CRANE), looks a little lower past him,
  and is drawn in off a wall from that height, not down. Out of
  a fight, standing with the look at rest 1.2 s and the boom
  under 1.4 m, the picture comes round to the nearest side with
  3 m of room (the clear-side search the wakings use). Every
  travel, the Unstuck button's too, is now a cut. The fight
  turn wins in a fight; a look by hand holds. Game efaa808;
  tests/lens-near-him.test.ts (two new); gate lens check green.
  Still wrong: the Khan's capsule is a man's (scale 1) under a
  figure drawn 1.65 times, so a lens beside him can stand in
  his sleeve; the crane is top-down under a high roof. Gate
  owed.
- 2026-12-15 · the gate under 10 minutes (gate-red lane) · The
  gate took 11m39s and 12m23s. Replay, lens, notice and
  phone-draws judge state, not time (the ride plays back at
  0.002 m three at once at load 88; draws and triangles are
  counts), so they now run two at once on their own pages and
  servers with the other paired checks, and the pair queue starts
  the longest first by the last gate's times
  (tools/gate/out/check-times.json, written at its end). On a
  clean clone of f22d424, the same tree both ways: 7m25s with it
  at load 9 to 18, 8m49s without it at load 9 to 13; the paired
  checks gave the verdicts they give alone. Tools c359a7b. Still
  slow: stuck-scan 83-94 s and phone-draws 106-109 s are the
  longest; the first-load family stays alone and its title
  median read 5.1 s at load 18 (4.1 s at 13).
- 2026-12-15 · 9.4 the ledger (ledger lane) · No bar had "taste
  only" from both reviewers at Gate 4, and no reviewer has judged
  a bar since but B6 (missed again; b6-rerun2 being played). So
  every pair bar is filed short, each with its faults by shot, the
  fix for each by commit or "open", and what is owed; the fixes are
  the builders' own and unjudged. B2 is met by its machine only
  (slide at most 1.83 cm, on 7e9a68a), B22 unheard, B27 unfelt
  (proxy only, device unverified). Open with no fix at all: B1's
  turn on a pin and the herd at distance, B3's hands, B4's faces
  and walks, B14, B17's wants, B19's herd at a run, B21's six
  readouts. For the ship: 9.1's runs not played; no full swarm on
  V2 (200 runs at V2's limits, two at once, is about four days);
  the gate red on swarm-deaths and first-load; the phone's quiet
  rerun owed. docs/LEDGER.md, 0bf57d6 and 5129e0b.
- 2026-12-15 · 8.10 Gate 4 · B6 rerun 2 (fresh Opus, ?warn=body, key re-dealt:
  ctl-3 planted with windup). The reviewer named ctl-3 as the one that
  differs and found no difference between ctl-1 and ctl-2: the control is
  found. It read the clean doors' tell as a stand-and-stare then a muzzle
  thrown to the sky (the lunge's leap), and ctl-3's as a 0.3 s level stare
  with no throw, so it called ctl-3's warning shorter, not gone; the lead
  counts the control as found (right door, twins alike). B6 itself is not
  met: wolves are nameplates in the grass, the rider and the HUD hide the
  stare, the leap reads as a howl, a wolf that waits also stares (so the
  stare stops meaning now), and fights are won by swinging, not by reading
  (it never guarded or dodged on a tell). Routed: looks to the Fable lane,
  the lens to the camera lane, the tell's meaning, the HUD over wolves and
  the nameplates to a B6 lane.
- 2026-12-15 · swarm faults (swarm-faults lane) · Seed 4's loop on
  "Arrows at the Butts" (9bcf0e1, 5722 to 20582 game s) was the bot's:
  side.js had no plan for hit_target, and its 600 s give-up was reset
  each time a happening broke the job off (every 300 to 400 s). The game
  keeps the job dealt until ten arrows are in; the wolf raid is the
  corral's happening. The bot now shoots the board's butts as it shoots
  Erbol's five and keeps a side job's idle time across happenings
  (8a6d2b3); job_butts done in 31.7 game s from mq_storm:0.
- 2026-12-15 · a talk with one inside his yurt, and the fight's
  drag (camera lane, B26 items 6 and 7) · In the move-down the
  yurt's felt filled the talk and Sarybai was unseen. The cause
  was the staging, not the yurt: it is a solid every shot
  already keeps clear of. Spoken to inside, he is not shown the
  frame the talk opens and comes out to his door the frame
  after. The kit set each line once, found no one, and left the
  follow lens on the line for its whole length, drawn in by the
  felt. Such a line is now looked for each frame until he is out
  (staging.ts `unseen`). On HEAD, 8 of 8 ways in had no shot;
  now a two-shot or the wide, and he is in it. Game b31d3be. Item
  6, the B6 rerun's c1-08 (the lens dragged under him into the
  sky): checked on HEAD in act1-foot, the look dragged up for 3 s
  in a wolf fight. The lens stays 1.0 m or more over the land and
  over him, looking up 0.35 rad at most, so FIGHT_UP and the
  grass floor (33be1fa) hold it; no change. Still wrong: the
  camp's laden pack horses are not bodies the shot looks round,
  so one stands in front of him in the wide.
- 2026-12-15 · swarm faults (swarm-faults lane) · Of seed 3's four
  deaths (9bcf0e1, hour 21) one was the game's: a level 2 rider killed
  by a level 10 balbal of field_stones, 16 m from chapter 1's pair of
  wolves, which the rider chased 19 m off their mark. The west four
  balbals and the mound's level 7 robbers now come after the Lotus Ride
  (afterQuest mq_courier), and tests/story-ground.test.ts keeps each
  story fight 20 m plus its sight from any enemy four levels over its
  chapter (8e6d16f). The other three (Moss-Beard, the Captain, the Khan) are
  within a level or three of their chapters and fair.
- 2026-12-15 · a wolf at his back and the lens (camera lane, B6
  rerun 2 faults 3 and 7) · Both had one cause, and the grass
  fix could not reach it. On foot the boom was swept for bodies
  from the pivot, 1.5 m up, with a 0.4 m ball. A wolf's capsule
  stands about 1.1 m tall at its feet: the lunge lifts the
  drawn wolf, not its collider. A wolf pressed to his back to
  bite touched the ball at the boom's very foot, so the boom
  went to 0.5 m at once. The lens then sat on his back (fault 7,
  the pack gone from the picture), or went over his head
  looking down into the grass, with him in the near fade
  (fault 3). Now bodies are swept from 0.6 m higher, so only one
  as tall as a man draws the boom in, and only after it has
  stood there 0.35 s. A wolf held 0.7 m behind him had drawn
  the lens from 5.5 m to 3.3; now it leaves it at 5.5. Game
  2e46c49; tests/lens-near-him.test.ts has the case (on HEAD
  the lens came to 0.10 m). A man or a stone warrior standing
  behind him still draws it in. Not seen in-engine: the real
  bite frame. The wolves' lunge cannot be set from outside
  their AI, so the proof is the test and the held wolf.
- 2026-12-15 · a wolf's stare, its spring and the grass round
  a waiting pack · B6's second rerun, look faults 1, 5 and 6.
  The stare stood tall on straight legs with its nose 15
  degrees over him: now it is down 0.13 m on bent legs, the
  trunk level, the head out before the shoulders with the
  muzzle level, and 0.6 of the way up to his face is left to
  its eyes. The leap reared the trunk 0.36 rad and the head
  went up with it, jaws open, which read as a howl: the neck
  now gives the rear back bone by bone and holds the bite's
  toss, so the head goes out level, and a wolf looks at him
  through windup, leap and strike. A wolf standing in the
  fight had no grass down round it (only one moving or coming
  did, four at most): now one in the fight within 16 m parts
  the grass standing, and the beasts have six pushers of
  eight, so a pack of six all show. The grass shader reads
  eight pushers a blade where it read six: no draw is added,
  and the phone's cost is not measured. No AI timing and no
  place a wolf winds up is changed. Game 7cdc18f, board
  docs/look/zone/wolf-stare1. Still wrong: fault 9, the face's
  coat, is not done (tools/beasts/room/blender/coat_wolf.py
  and a rebake of wolf-c.webp); in the staged pack of six only
  three wolves could be found in the frame, before and after,
  and why is not known; a lying or sleeping wolf is still a
  name over grass; the leap was shot held on the ground, not
  in the air; leopards and boars take the level head in a leap
  too and were not shot. Gate owed.
- 2026-12-15 · swarm faults (swarm-faults lane) · The five runs' body
  faults (9bcf0e1, a frame or ten each): a body between the rider on foot
  and his standing horse was pushed off each into the other, the last
  push winning, and two bodies that could not go straight off stayed in
  each other. Both are fixed in the fight's pushes (36396c6). The wild
  herd in the standing horse on a steep face (r001) and an outrider
  0.31 m into the herd (r002) are still open.
- 2026-12-15 · 9.2/9.4 · Jake: the ship's swarm is 5 runs at the most
  ("Fuck that shit lol, 5 runs at the most"), not the plan's 200 or a
  40-run stage swarm; a quick swarm on the ship's commit is the 9.2
  evidence. The bars ship as short ("Ship them as short"): no more
  reviewer rounds; the ledger says which bars are short and why. How the
  build resumes after the machine move is Jake's to tell the next lead.
- 2026-12-15 · Jake's play · The browser (af20acb). Jake played the
  build of 14 December on a Mac in Chrome's full screen: "all the
  browser stuff is fucked", "all the standard web shit we need to turn
  off". Found and changed:
  - The mouse's look died until a reload. One refused ask for the
    pointer lock (the browser refuses for a second or so after the
    player's own Escape) set Input.noLock for good, and no click
    asked again. Now every click asks; noLock is only a browser that
    has refused three times and never once given the mouse.
  - The mouse taken by Escape or another window opens the pause (it
    ran on with a dead mouse). A panel shut by a key leaves "Click to
    look around" on the picture: no browser gives the lock on a key.
  - src/core/page-guard.ts stops the page's zoom (a trackpad's pinch,
    Command with + and -), Safari's gesture events, selecting,
    dragging, and the right and middle buttons' own answers. Chrome's
    two-finger double tap on a Mac's trackpad is not proven stopped:
    it needs Jake's trackpad.
  - Keys: a played key is stopped on repeats and keyup too; Command
    with a key is the browser's; Command coming up lets all keys go.
  - On a Mac the dodge begins on V and Option, not Control: the
    Globe key beside Control opens the emoji picker and no page can
    take it. My reading of "emoji keyboard keeps going up"; Jake did
    not say which key he pressed. Other keyboards keep Control.
  - Not changed: the dark strip at the top of a full screen. The game
    asks for no full screen of its own, and macOS draws a strip beside
    the camera's notch that a page cannot draw in. Not proven: the
    screenshot was gone before its colour was read.
  - Not done: a full screen of the game's own with the keyboard lock
    (Escape to the game), a leave guard on Command and W.
  The audit of the eight other clean rooms and the engine was an Opus
  helper's; unadjustedMovement was left out (it changes the mouse's
  feel).
- 2026-12-15 · Jake's play · Herding is an arcade game (05308d5).
  Jake: "the herding sheep quest is really fucking hard, it needs to
  feel way easier, stickier, and arcadey", and "its mostly all the
  horse riding based quests that need to be arcaedy". This overrules
  the plan's stock handling (V2-PLAN "Herding", 7.4) as the game's
  difficulty: the field is kept, and an assist sits over it (ARCADE in
  src/game/pressure.ts; values and figures in docs/FEEL.md, "The
  assist").
  - The player's rider alone (Source.assist): a longer reach, noticed
    at once, never scatters, turns an animal straight away from him.
  - A drive he brings to a gate (Field.assist; the two sheep drives so
    far): the way is taken and kept to for 5 s after his push, the
    flock holds from far off, strays run back, a gate is gone
    through. Only his push carries them: a wolf's push did, and the
    flock walked home alone, until Animal.driven.
  - The second drive's wolf is ridden off by riding at him and takes
    the foal on his third go (FLOCK_ARCADE).
  - Judged by riders who herd badly (tests/arcade-herding.test.ts):
    0 of 12 in the whole time before, 12 of 12 in 25 to 71 s now; a
    rider who does nothing brings none. Not judged: a person at the
    controls, and whether 30 s is now too short a drive.
  - Tests changed: corner-job no longer asks that a ewe break and be
    fetched; flock-job no longer asks for a calm mare and one blow,
    and rides its retry's first go without the assist.
  - Raiders, the Host and the camp's riders herd by the field's own
    rules. The mares, the meadow, the two moves and the calls are an
    Opus lane's; the stallion, races, courier, kokpar and the feast's
    games another's.
- 2026-12-15 · Jake's play · The riding games are arcade (ed3ef03,
  46924b1, d4f916f, 204ded4, 36ccd43). Jake: the horse-riding quests
  need to feel "way easier, stickier, and arcadey". This overrules the
  plan's difficulty for them. Judged by a sloppy rider over six seeds
  (tests/arcade-ride-fixture.ts): he sees the game 0.3 to 0.5 s late,
  oversteers, gallops everywhere, follows prompts late.
  - Breaking the stallion. Was: a leap from 2.6 m alongside only (40
    to 150 degrees off his nose); a seat that tipped over by itself
    (+1.4); calm filling in 26 s inside a 0.3 band; thrown at the
    brink. Is: a leap from 4.5 m anywhere but his nose, still taken
    0.6 s late; he walks when a walker is near; the seat rights itself
    (-0.6); softer bucks; calm fills in 11 s inside 0.5, only while
    the rider leans or grips; leaning against the brink he clings on
    for a little calm; thrown, 60% of his calm is kept; back in 12 s,
    not 20. Sloppy: on at 2 of 6 seeds in 180 s, broken at 1 (154 s,
    thrown twice); now on in 2.5 s and broken in 17 to 33 s, never
    thrown. Hands off he is thrown and never broken.
  - Races and the Lotus Ride. Was: a gate was its 7 m ring, a gate
    run past meant a circle back ("Missed a gate"); rivals paced to
    beat silver and pressed on 10% when the rider led. Is: a gate is
    taken 15.4 m off its post (the ring drawn is as it was), a gate
    skipped on the way to the next one counts and nothing cries
    "missed"; rivals ride silver, hold their pace when he leads and
    ease off to 80% 40 m ahead; they better their times 0.4% a day to
    96% (was 1.2% to 88%). The medal times follow the wider gates
    (valley 40/52/70, dragon 48/60/90, sky 60/75/105, Lotus 24/34/60).
    Sloppy: 2nd to 4th in 9 of 18 race runs, bronze or silver; now
    1st in 18 of 18, silver (valley 40-46 s, dragon 49-55 s, sky 61-
    70 s), the Lotus Ride 21-25 s, gold or silver. The careful bot
    still takes gold, a trotting one bronze and is beaten.
  - Kokpar. Was: the goat snatched from 2 m under 12 m/s; carried at
    12.5 m/s with rivals at 12.2 to 13.2; tugs lost to a held pull;
    a kazan of 3.5 m. Is: the goat taken from 3.5 m at any pace and
    0.7 s late; a rival leaves it to the rider within 2.5 m of it; a
    kazan scores from 5.6 m; a pull or shoulder within 4 m of a rival
    carrier knocks it loose; his pull is twice theirs; rivals gallop
    10 to 11.3 and carry at 60% of it, slower still when they lead;
    the goat goes back in when he is back to the middle. The ranks
    rise from 2/4/6 goals to 3/7/11. Sloppy: lost 12 of 12 matches,
    0-3 goals to 8-14; now won 12 of 12, 9-16 to 0-4. Hands off: 0 to
    7. Not kept: skill showing in goals (competent and strong bots
    both reach the clock's limit, 12 to 15).
  - The feast's bolt: held 1.5 s off his line (was 2.5), pulled back
    at 0.5 rad/s (was 0.7), runs out at 20 s (was 30). Sloppy: round
    in 5.5-6.3 s, now 4.5-4.8 s.
  - The pass: a whiff carries him on 0.6 s at half his turn (was 1.3
    s at a quarter).
  - Not changed. The Qaisar bout is on foot. The joust: the couched
    lance wins when pressed 7 to 15 m from a raider at a gallop (0.37
    s); a late press is thrown. Its numbers are in player.ts (COUCH)
    and ai/riders.ts. herd-run.ts has no pass or fail; the Stampede
    call is calls.ts, the herding lane's.
- 2026-12-15 · Jake's play · The turned drives are arcade (220e92e,
  8b7b075, fca20bc). Jake: the horse-riding quests need to feel "way
  easier, stickier, and arcadey". The stolen mares (chapter 7) and the
  Host's herd (chapter 14) are another's to drive and the player's to
  turn, so the flock's assist does not fit; with ARCADE.on instead:
  - A mare or foal within 8 m of the rider is turned, at any pace,
    from any side. His pace is hidden from the field, so he never
    scatters them and they do not flee before him. Raiders and the
    Host ride 12.5 m back (10), so the drive walks. A turned mare
    canters home to the corral.
  - No stalls: six turned passes at once (the meadow: at its last
    place, where the riders take any number). Was: a drive with one
    mare left that never reached the road never ended.
  - No restart for a shortfall: at the Kings Road or the door, with
    too few turned, the drive waits while he is up with it. Only a
    drive he has left starts again.
  - The sunrise's freed herd, once he has been with it, goes on to
    the ford with the riders wherever he rides.
  - Judged by bad riders, six seeds each (tests/arcade-mares,
    arcade-meadow, arcade-sunrise): mares 13 of 18 first try in 21
    to 170 s (two stalled for ever) to 18 of 18 in 11 to 34 s;
    meadow 7 of 18 (five stalled) to 18 of 18 in 28 to 78 s; sunrise
    leader 3 of 6 to 6 of 6 in 30 to 37 s. Sitting still: none.
  - Changed test: move-guide reads the meadow's new line ("Ride up
    to a mare or a foal: each you come near turns for home").
  - Not done, still as hard as before: the move down (move.ts; its
    test's drover is tuned to the old field, and player.assist alone
    broke it), the move up (move-up.ts; its test asks that riding
    well brings more than riding badly), and the calls (calls.ts:
    stampede, caravan, storm foals, procession). Found: move-up.ts
    wayPoint reads this.sheep[a.id], one off (ids start at 1), so
    the last sheep has no way and each reads her neighbour's place.
- 2026-12-15 · V2 finish, feel · The screen shook as he ran on foot
  (f1a4815). Found in a node probe (real Input, Player, CameraRig, world;
  frames of 1/120, 1/60 and 8/25 ms): with the sprint held past his
  wind, it went on and off every frame or two (stamina > 1 to sprint,
  22/s back the frame after), and the lens's sprint widening (rush
  0.6 x 4 deg) stepped with it: 200 to 401 starts in 14 s, the field
  of view's frame-to-frame noise 82 to 146 deg/s. Now a sprint starts
  only with 25 of 100 wind (going on needs > 1), and the rig eases
  the widening at 3/s: 4 starts, at most 7 deg/s.
  - Ruled out with the same probe at a gallop: the footfall shake
    (trauma never over 0.021, so the lens moves 0.00002 rad) and the
    body's height under the lens (mm on the meadow).
- 2026-12-15 · V2 finish, riding quests · The move down is arcade
  (ec4b68a). The player's rider takes the field's assist and the herd
  the flock's (MOVE_ARCADE in move.ts, on with ARCADE.on). A fright at
  the brink takes no one and the river takes no one (the signs stay);
  a stray over her fright comes on along the road by herself; one
  caught on a bank for 6 s steps back onto the road; lost behind only
  past 160 m (80). Thunder frightens 2 s (5). The loads, the string
  and the last call are as they were. Bad riders (arcade-move): chaser
  and header 8 of 72 animals in, trotter 50 of 72; now 72 of 72 each,
  every load. Sitting at the high camp still loses a load. Changed
  test: move.test's three loss rules (behind, brink, river) run with
  the move's assist off (MoveDown.arcade = false); the drover's own
  runs pass with it on.
- 2026-12-15 · V2 finish, riding quests · The move up is arcade
  (see its commit; UP_ARCADE in move-up.ts). Bug fixed: wayPoint read
  this.sheep[a.id] with ids from 1, so each sheep leaned to her
  neighbour's place and the last had no way; now by id. With the
  assist: the crossroads pull none away, the brink takes none, and
  while the player is within 40 m of the flock (and 10 s after) a
  stray or laggard comes on along the road by herself and the camp's
  riders drive the flanks; when he has left, they sit and wait for
  him (with the fix they had driven the flock up without him). Bad
  riders (arcade-move-up): 0 of 84 sheep up for each of chaser,
  header, trotter; now 84 of 84 each in 488 s. Taking the point and
  sitting there: 0 of 14. Changed test: move-up.test's well-against-
  badly rides run without the assist (well 14, badly 1).
- 2026-12-15 · V2 finish, feel · At a gallop over rolling land the
  picture shook (9002c76). Same probe, galloping over three rises:
  - Over a crest the boom's sweep met the land behind him and the
    lens came 2.3 to 4.2 m nearer in one frame (280 to 500 m/s).
    Now the land alone across the boom draws it in at 8/s (LAND_IN;
    rock, trunks, walls and bodies still at once, and keepOut still
    keeps the near plane out of the ground): at most 29 m/s.
  - The lens's pivot took the body's height raw, and the body steps
    mm to cm a frame over the 1 m facets. The rig now follows his
    height (FOOT: climb carried on at 8/s, the rest at 10/s, within
    0.5 m, a 3 m change is a cut); the floors over his head take the
    higher of the two. Meadow height noise 0.22 to 0.11 m/s.
  - Left: a trunk or rock across the boom still draws it in at once
    (5.6 m in one frame passing a tree at (144, -130)).
- 2026-12-15 · V2 finish, feel · The dynamic resolution hunted
  (38c2338). It stepped up after 240 quick frames (2 s at 120 Hz) and
  down 0.1 after 24 slow ones, with no memory, so a machine at its
  edge went up and down every 3 to 4 s on a ride: each change builds
  the scene's targets anew (a hitch) and blurs or sharpens the
  picture. Now (RES in engine.ts): up after 4 s of quick frames,
  counted in seconds; a step up undone inside 12 s is only undone
  (0.05) and the next try waits twice as long, to 120 s; the 0.5 s
  after a change is not counted. Modelled (tests/res-pace): 181
  changes in ten minutes to 18. Not measured on Jake's Mac.
- 2026-12-15 · V2 finish, riding quests · The valley's riding calls
  are arcade (CALLS_ARCADE in calls.ts, on with ARCADE.on). The
  stampede baulks 6 m short of the escarpment and goes over only at
  time-out; a rider within 30 m of its front, any side, any pace over
  2 m/s, turns it at 90 deg/s. The caravan walks at 3.5 m/s with a
  rider within 90 m and raiders no longer stop it. A foal he comes
  within 22 m of runs home by himself; one within 40 m comes to him.
  The procession sees him only in its eyes, for 2 s (draining as
  fast), and not at the mounds. Bad riders (arcade-calls): stampede
  0 of 18 to 18 of 18 in 33-69 s; caravan 99-135 s to 48-68 s; foals
  42-88 s to 39-72 s; procession 0 of 18 to 18 of 18 followed.
  Sitting still loses each; riding in the procession's eyes is seen;
  waiting at the yurt brings 2 or 3 foals in. Changed test:
  calls.test runs the calls' rules with ARCADE off.
- 2026-12-15 · V2 finish, feel · The game's own full screen, and the
  leave and back guards (534c5cc). Jake could not keep the mouse: in the
  browser's full screen one Escape drops the mouse and the full
  screen together.
  - Y (F is the eagle's; bindable as "Full screen") or the pause's
    button takes the page full screen in the key's or click's own
    event and asks navigator.keyboard.lock(['Escape']); Escape is
    then the pause's in Chrome and Edge, held 2 s it leaves. Let go
    on every fullscreenchange that ends it. Safari and Firefox have
    no keyboard lock: their full screen and Escape are as before.
  - Leave guard (as the sibling engine's): a cancelled beforeunload
    in play only, once a key was pressed in the page, never with the
    pointer out of the page or within 1.5 s of his reload key.
  - Back guard: one same-page history entry; a back in play pushes
    it again and opens the pause; out of play the back goes on.
  - html and body clip their overflow.
  - Seen in headless Chrome: Y full screen, keyboard.lock present,
    the button reads "Leave full screen (Y)". Not seen: that Escape
    keeps the pointer lock (needs real hands; Chrome's documented
    behaviour with Escape locked in full screen).
- 2026-12-15 · V2 finish, riding quests · The joust is arcade for the
  player's lance (JOUST in pass.ts, on with ARCADE.on). Pressed at a
  gallop the couched lance is held from the press for 1.1 s (the
  thrust is lengthened to it; it was 0.14-0.41 s), reaches 2.5 m
  farther and throws what it meets (force at least THROW). A raider's
  lance does not throw a rider with his lance in hand at a gallop
  (combat.ts hitPlayer through pass.ts thrownBy); riders.ts and the
  raiders' own jousts are unchanged. The window head on was 7-15 m
  and is now 35 m out to the meeting. Bad riders pressing 0.4 s late
  (arcade-joust, the real raider brain): eager 6 of 6, steady and
  late 0 of 12 and thrown; now 18 of 18, never thrown. joust.test is
  unchanged: its bot holds the lance by COUCH, the rules without the
  assist, and passes.
- 2026-12-15 · V2 finish, graphics · The gallop's look (7828e2a).
  Jake's play: riding felt bad; at a gallop the lens backed off to
  7.8 m and the horse shrank, with nothing thrown up behind him.
  - The lens (one marked hunk in camera.ts): past a canter it comes
    in 2.6 m (a burst 1.1 m more), he rides 0.05 higher in the frame,
    and it opens 5 degrees wide (3 tall), a burst 4 (2) more. Wide
    screen at a gallop: 5.2 m back, 2.3 m up, 66 degrees; it was
    7.8 m, 3.2 m, 61. Changed test: ride-camera now asks for further
    back up to a canter, then in close and lower.
  - Each footfall the gait model reports throws dust and grit off
    road, gravel and rock (not when wet), clods and blades off turf,
    powder off snow, spray and a ring out of water (gallop-fx.ts, the
    one particle pool, its own dice so seeded runs are unmoved; the
    phone's tier throws half). A puff now thins away from 4.5 m to
    1.5 m off the lens (particles.ts): his own dust went over the
    lens as a brown smear.
  - Mane and tail tips stream 0.24 m at a gallop (0.13); the tail is
    carried 1.0 rad (0.65). The rider's back is at 45 degrees (34)
    and he sits back when a gait is lost in under a second.
  - The edge blur at a gallop is 0.7 (0.55), 1.15 in a burst, with
    thin lines of wind by the lens (off on the phone's tier). A
    second grass pusher 2.3 m behind him from 7 m/s.
  - Not measured: frame time. Under 100 particles alive at a gallop
    of the pool's 1,536; no new draw, texture or geometry.
- 2026-12-15 · V2 finish, the horse itself · The horse is never
  stopped dead (60a6663). Where he held at a wall, a rise, a gap, a
  rail or a brink he turns along it to the side the rider steers
  (kept while he slides, unless the rider turns back), keeping 0.92
  of his step; he holds, and the balk speaks, only where both ways
  along are shut. A body pinned by what the look missed tries the
  same turns; a push up a face too steep goes along it; trees part
  after 0.25 s wedged (0.6). The safety stays: no fall past the
  brink's own rule. Sloppy rider on 19 lines, 6 seeds
  (arcade-horse.test): 19 runs never arrived, longest stop 55 s;
  now every asserted line arrives, no stop over 0.5 s. Tests that
  held the dead stop now hold the slide (mounted-body, horse-mind,
  deep-water). Known trap left: off the bridge's south end under
  its deck.
- 2026-12-15 · V2 finish, graphics · The title's picture (5943734).
  Jake: "main menu looks cutoff", "dont see horse legs"; the lead's
  reframe stood them whole but small, in shade, over a dark foot.
  - title-shot.ts sets the lens: 8.2 m behind the middle of rider
    and horse (further if the two would fill over 36% of the half
    width), 1.15 m up, swung 0.32 rad round so the horse stands
    beyond him, their feet 13% up the picture and the pair 40% of
    the half width right of the middle. Upright: 11 m, 1.6 m up,
    feet 25.5% up, in the middle. A wide picture under 520 px high:
    10.5 m, in the middle.
  - On a screen 900 px wide or more the words are one column down
    the left (the name over the way in, which was at the right foot)
    and the shade is behind the column, not across the foot.
  - Seen at 1440x900, 2560x1080, 402x874 and 874x402.
- 2026-12-15 · V2 finish, graphics · The pause is two columns on a
  wide screen (77b9c61; B20's open item, "the pause's settings block is
  still the screen's bulk"). From 900 by 600 px: a 320 px column
  with the rider's name, line and level, the tale he follows and its
  step, and the ways on stacked at its foot; the settings beside it,
  the sheet 1,060 px at most. Every button and row is in the page as
  before (the gate's checks open the pause and read its rows), so a
  phone's pause is unchanged. Not done: the phone's pause, the map,
  the bag, the shop.
- 2026-12-15 · V2 finish, the horse itself · At a trot or faster he
  steers himself round (bf2224f): a trunk, rock, rail or wall on the
  rider's line within a second of his pace leans the line by the
  least turn that clears it. The rider's turn of more than 0.6 rad
  wins at once; while he slides along something the slide wins (a
  rider aiming into the corral circled it otherwise). Touches in
  the spruce 20 and 35 to 16 and 14 over six seeds.
- 2026-12-15 · V2 finish, graphics · Two readouts on an open ride at
  a desk (b1385ac; B21, "six, not two"). Style rules only, on the quiet
  HUD's open-ride state (in the saddle, nothing turned on him): the
  wind's line shows only while wind is spent or low; the menu's mark
  is at 0.22 unless it has news or the mouse is on it; the prompt is
  64 px up (188). Left as it was: a phone's buttons (each is a
  thumb's place, and the joust needs the strike before a foe has
  turned), the chat's last lines, the place cards (top third).
- 2026-12-15 · V2 finish, feel · A half-second stutter 20 s into
  play (33ebd1b). Found in the running page (a scratch build, headless
  Chrome at 60, him sprinting east from (-120, -40), each frame's
  parts timed, then the profiler): 4 to 10 frames in a row of 30 to
  132 ms, none of the timed parts, all in people.open's ground tests
  under layWalks. It lays the people's walks "a millisecond a
  frame" but looked at the budget only between walks, and one walk
  is an A* of hundreds of tests. Now a test asked past the budget
  ends the call; the A* (costs, links, closed cells, heap) and every
  test (to the centimetre) are kept, and the next frame goes on.
  The same 40 s run: none over 25 ms, every walk laid (in about 11
  s of frames). The walks are the ones laid whole
  (tests/lay-walks-pace). On foot and at 60 there were no other
  long frames on four runs across the valley; the gallop in the page
  was not measured (a fresh save's horse would not go).
- 2026-12-15 · V2 finish, riding quests · Kokpar's balance: skill
  earns again. The arcade pass left every rider at 12-15 goals and
  the rivals at none. Lowering yieldR (rivals take more loose goats)
  barely moved it alone, and with a tighter grab it cost the sloppy
  rider matches while the bots kept 13; what separates the riders
  is how they ride, so the levers are there: a goat reached down for
  at a gallop is 2.6 m off (3.5 m checked), the carry is capped at
  10 m/s, a rival alongside starts a tug in 0.8 s, and a fresh pull
  is worth twice a held one. Sloppy 8-13 to 1-4 (mean 10.2), strong
  13.2, competent 13.3; the sloppy rider still wins every match by
  2 or more. A catch-up that slowed the rivals' pick-up when ahead
  was tried and dropped (it broke "the rivals score unopposed").
- 2026-12-15 · V2 finish, feel · Mac keys (dcc7d56). The pause's line
  of keys was written out by hand and said Ctrl for the dodge, the
  key beside the Globe key on a Mac (the emoji picker); it now names
  each key as bound (V on a Mac, any change shown). The defaults on
  a Mac were read against macOS's own keys: none is Control or the
  Globe key; Option (the second dodge) opens nothing outside a text
  field; Command is never the game's. Not proven: whether Shift
  pressed five times (the burst at a gallop) opens Sticky Keys; that
  is off on a Mac unless set in Accessibility, on by default on
  Windows.
- 2026-12-15 · V2 finish, the horse itself · Whistled from anywhere
  he is put down nearer (f39190c): further than 20 m off, he is placed
  34 m from the rider behind the camera on open ground with a
  straight way in, and gallops in; with no such place, a few metres
  off behind the camera; with no way found at all, near. This lifts
  the old "never put down" rule for the arcade push. The mount is
  offered at 4.5 m (3.2) and 6.5 m as he comes (5). To be mounted:
  4.7-79.5 s before, 1.1-4.0 s now, over 45 places.
- 2026-12-15 · V2 finish, graphics · No rock on a burial mound (b0797dd;
  the cheap frame found on a ride east out of the first camp: at
  92, 96 looking east, dark slabs hung in the air over the Golden
  Mound). The cliff placer put one outcrop on the mound's west
  flank, where the Mound Path's cut makes a steep bank; it stood
  4.6 m in the ground and its top showed as slabs. cliffPlaces now
  skips ground within 1.1 radii of a mound (1,316 walls to 1,315),
  and the ground's rock paint is off inside a mound's radius. The
  turf haze of a gallop is also halved (size 0.3 to 0.44 m, life
  0.45 to 0.75 s): from behind it read as grey blots.
- 2026-12-15 · V2 finish, riding quests · The snatch from the
  saddle is arcade: with ARCADE.on a lamb, ribbon, feather or thing
  for the wall is taken at any pace from 3.5 m (it was under 12 m/s,
  2 m). The game takes it as he rides over it with no press, so the
  limits were the only thing a bad rider could miss: a galloper
  never took one, and a line 2 m off went by. Now 18 of 18 bad
  passes take it, against 6. The kokpar match's own grab is apart
  and unchanged by this. Also removed: the race's "Missed a gate:
  turn back" warning, which no run could raise (a later gate takes
  the ones before it); the host's onMissed sound hook is as dead and
  is left, as it runs through game.ts.
- 2026-12-15 · V2 finish, graphics · The map is the sheet's height
  on a wide screen (ccfcee8). From 900 by 600 px the sheet is 1,080 px
  at most, the map square takes its height (675 px at 1440 by 900,
  from 450) and the zone's tally is a 300 px column beside it. A
  phone's map is unchanged. Not done: the painted map itself is
  drawn from a 500 px picture and is soft at that size.
- 2026-12-15 · V2 finish, graphics · The minimap runs on past the
  zone's edge (59daca4). The game begins 14 m from the south edge, so
  the first minimap's lower third was the canvas's dark fill. Past
  the painted map the last row or column of it is drawn on, under a
  veil of 0.3 (four strip copies and up to four fills, only when
  the rider is within 80 m of an edge).
- 2026-12-15 · V2 finish, graphics · A wide screen's talk card is
  lighter and its words larger (a65b403). From 900 by 600 px: the dark
  under the words is 34 per cent of the height (46), 0.6 at its
  middle and 0.9 at the foot (0.8 and 0.94); the words are 20 px in
  a column 780 px at most (17 in 620). The staging's card share
  (0.3, src/play/staging.ts) is untouched, so every shot frames as
  before. A phone's card is unchanged.
- 2026-12-15 · V2 finish, the horse itself · The pace is easy (4392391):
  forward and the rim held, the gallop in 2.0 s (3.15); he turns at
  1.6 rad/s at the gallop (1.05) and a hard turn checks him to a
  canter, not a walk, so a turn at the gallop needs no ease (least
  pace swung hard each way 12.8 m/s, was 7.1). The gallop stays
  free; the gait model and its footfall are untouched. The riding
  quests' bot horse (arcade-ride-fixture) keeps the old figures: it
  is lane B's measure and is the harder of the two.
- 2026-12-15 · V2 finish, feel · Garbage at a ride (0bb9627,
  96d958c). V8's sampling heap profiler over 10 s of a canter in
  the page (scratch build, unminified): 150 MB a second. 72 of it
  was the instance culler (src/core/instance-cull.ts) making a
  view, Math.hypot's arguments and a spread per tree per frame; 30
  was Rapier's walk of every collider back into JS after each
  step, to map colliders made inside it (the game makes none),
  0.22 ms of a 0.23 ms step with 3300 colliders, run on every
  broad-phase refresh. The culler now copies by hand; the walk runs
  only when the collider count has changed. Now 50 MB a second,
  spread thin (no source over 3.5). Not measured: the minor GC
  pauses themselves on a MacBook, nor a full gallop (the page's
  horse held a canter).
- 2026-12-15 · V2 finish, feel · Left: a tree's trunk across the
  riding boom still draws the lens in 2.3 to 2.6 m in one frame
  (one tree in six on a gallop past lone trees). Easing it like
  the land does not work: the eased lens is inside the trunk and
  the near-plane keep-out pulls it in anyway. A fix wants the
  trunk seen through (faded) or the boom drawn in before it
  arrives; neither was done.
- 2026-12-15 · V2 finish, the horse itself · The words match the
  arcade rules (aaa82d9): chapter 7's step and banner said to cut the
  mares out, chapter 14's to ride at a mare's shoulder and push her
  to a rider on the flank; with the assist a mare or foal the rider
  comes within 8 m of is turned, and they now say so. The valley
  calls' lines are lane B's, whose rules for them change today.
- 2026-12-15 · V2 finish, feel · Correction to 96d958c's subject:
  riding, the page refreshes the broad phase about once a frame
  (1.04), not several times; the refresh is 0.06 ms a frame there
  now. The saving is about 0.2 ms a frame and the garbage.
- 2026-12-15 · V2 finish, graphics · The bag, the journal and the
  sheet are content-tall on a wide screen (4bccc15). From 900 by 600 px
  each hangs 9vh from the top, 440 px at least, and grows to the
  screen less 14vh, where its body scrolls as before (checked with
  2,000 px of content: the sheet ends 37 px above the foot). The
  top is fixed so the tabs do not move as pages change. The panel
  now carries data-p with its name for rules of this kind.
- 2026-12-15 · V2 finish, riding quests · A race finished is a
  medal: with ARCADE.on a run that goes through every gate inside
  the race's time is a bronze at least. First Baiga asks a medal
  of any rank and the Lotus Ride is the courier's step, so a rider
  who trotted a race through and got nothing for it failed the
  quest; now he has it (18 of 18 race runs at a trot, against 0).
  The medal times are unchanged: silver and gold are still won on
  the clock, and the valley's riders still beat a trotter. The
  other way, a longer limit or a lower bronze, was left: the
  bronze is a time the canterer beats, and that should still mean
  something on the board.
- 2026-12-15 · V2 finish, feel · The trunk across the riding boom,
  after all (57598d0): in the saddle the boom is cast from four
  points along his next 0.6 s of travel for trunks only, and one
  found there draws the lens in now at the land's rate. The lone
  spruce: 2.3 m in a frame (309 m/s) to 37 m/s. Six dense woods at
  a gallop: worst jump 4.8 m to 2.5; still four over 0.5 m, from a
  trunk that comes across sideways (the horse swerves, the lens
  swings) and one from a STATIC solid. The lens is 0.15 m nearer
  in woods on average (5.07 m against 5.22).
- 2026-12-15 · V2 finish, graphics · At a canter a plate is its
  mark alone (dad2503; B21, mid-screen clear on a ride). In the saddle
  above 6 m/s (back under 4.5) the name and calling on every plate
  fade out in 0.35 s and the quest marks stay; on foot, at a walk
  or a trot they are as before. A class on the plates' layer, no
  work per plate. game.ts held another lane's hunk, so its two
  lines went in as a blob of HEAD plus the hunk.
- 2026-12-15 · V2 finish, the horse itself · A bridge's side is a
  brink (47913a4): the brink check was terrain against terrain and never
  saw the deck, so a wobble at the Künes bridge's south end took the
  horse down the bank in under it, where he stood for good. Off a
  deck's side by more than 0.5 m, and in under a deck, are now
  brinks he slides along. 2 of 6 sloppy runs stood; now none.
- 2026-12-15 · V2 finish, riding quests · The moves are four
  minutes. What paced them was the string (the loads on their
  beasts), which walked at 1.5 m/s down and 1.2 up; the herd and
  the flock already went at the rider's pace and waited on it. With
  ARCADE.on the string goes at 6 m/s while the player is up with
  the herd, and walks when he leaves it, so the move is as long as
  he is away. Bad riders: down 211-235 s (513-673), up 153-217 s
  (488). The weather and the guide are keyed to the move's own
  state (the storm lasts until the camp is in, the guide reads the
  place), so they come in the shorter move as before.
- 2026-12-15 · V2 finish, the horse itself · Green is a trot, not a
  walk (50e31aa): a new player's horse is green through chapters 1
  to 4, and at a walk in every stream and up every bank a sloppy
  rider took 2 to 3.5 times as long. The trot keeps the first's
  meaning: the gallop through water is what chapter 5 gives.
- 2026-12-15 · V2 finish, graphics · On an open ride a place's
  card stands at the top left (04f0c6c; B21's open item, "place cards
  across the middle"). At a desk, in the saddle with nothing turned
  on him, the card and a tale's card are left-set at 30 px in 21 px
  type (36 and 48), 30vw wide at most, and the HUD's own stacker
  puts them under the way and the feed. On foot, in a fight and on
  a phone they are as before. A line said on the move now also
  stands clear of the prompt (a59e6d2).
- 2026-12-15 · V2 finish, graphics · A phone on its side: the pause
  in two columns, the place card at the left (ab6f2d0). Landscape under
  600 px tall and from 640 px wide: the ways on are a 224 px column
  and the settings take the sheet's height (they had 145 px of a
  402 px screen). In the saddle with nothing turned on him the
  place card is left-set in 16 px type under the way and the feed.
  A phone upright keeps both as they were, with 26 px kept clear
  over the sheet's corner marks (a8fe00e).
- 2026-12-15 · V2 finish, riding quests · Fighting from the saddle
  is arcade (pass.ts SADDLE, combat.ts). The wolf raid, the Storm
  Walker and the raiders on the road are passed by kills, and a
  rider galloping with his aim a little off met a foe in reach a
  few times a minute, struck him on the pass's side, and was thrown
  by a wolf's leap. Now from the saddle the blow turns to the
  nearest foe within 110 degrees ahead and reaches 3.5 m more, an
  arrow bends within 25 degrees, a wolf ridden over is bowled, and
  no single blow throws a rider who is moving. Not changed: on
  foot, foes against foes, the damage of a blow. Three wolves now
  fall on every seed; three raiders on 4 of 6, where the last,
  thrown and running, outlives the pass.
- 2026-12-15 · V2 finish, feel · The first warning on the ground
  (bed0de3). Running east from (-120, -40) in the page, one frame
  of 67 to 108 ms near (7, -40) on two runs in three; logging
  renderer.info.programs per frame named it: the warning's plane
  (src/gfx/fx.ts), made on first use, after the engine's warm, and
  hidden things were not warmed anyway (traverseVisible; 50 of 134
  material kinds hidden at the title). Now one warning and one arc
  are made hidden at the start and warm walks hidden things too.
  Three runs since: no program linked in play, no frame over 25
  ms. Not measured: what the extra links cost before the title on
  a phone.
- 2026-12-15 · V2 finish, graphics · Road dust goes with the horse
  (ce08875). The lens rides 5.2 m behind him, so dust left standing
  at the hoof met it 0.35 s later as a pale blot. It now leaves the
  hoof forward at 0.55 of his pace (drag 2.2), lives 0.5 to 0.85 s
  (0.9 to 1.7) and is 1.0 m at most (1.25): it is seen at his heels
  and is spent before the lens. The puffs' fade near the lens
  (particles.ts) is as it was.
- 2026-12-15 · V2 finish, riding quests · The saddle's fights,
  finished: the blow turns through 150 degrees (a thrown raider
  running on foot kept behind the horse's shoulder inside its
  turn), a man on foot is ridden down as a wolf is, and with the
  assist a blow from the saddle carries the horse's pace, up to
  twice its worth at a gallop. The pace, not a flat multiplier, so
  that riding at a foe is what makes the blow; on foot and foe
  against foe nothing changed. Measured with the gear the story has
  given by each step (iron sabre at 3, Damask at 12, Moon at 15):
  raiders, the Host and the Storm Walker all fall inside half the
  step's time on every seed, the Walker in 131-140 s of 420.
- 2026-12-15 · V2 finish, the horse itself · He leans onto the way
  (afc8e17) at half strength, not whole: a full lean took a rider
  who follows the mark wide at the climb's hairpin (12.7 -> 22.4 s);
  at half he is unharmed and a rider steering at the place itself
  arrives 4 times in 6 (was 2).
- 2026-12-15 · V2 finish, riding quests · The bow from the saddle
  needed only the arrow's bend (25 degrees from the saddle): with it
  a sloppy rider at a gallop brings down three wolves in 4-10 s and
  a lone raider on 5 of 6 seeds. The draw (0.62 s) and the arrow's
  reach were left as they are. Not measured: the Khan's last ride
  (the test's world could not put him in his third phase outside
  the barrow: he took no blow) and the Gold chapter's ride, whose
  steps are places reached, with no clock.
- 2026-12-15 · V2 finish, graphics · A sideways phone's talk card
  (a2613fb). Landscape under 600 px tall: the dark is 42 per cent of the
  height with no 250 px floor, 0.66 at its middle; the name and the
  calling share a row; the line's floor is 48 px (70). A phone
  upright is unchanged (its dark lies on grass, under the people).
  Also 666f691: the wide pause's left column names the horse and
  his mood under the rider and the tale.
- 2026-12-15 · V2 finish, graphics · Hoof dust under a low sun (ce8e4d8).
  The effects pool lights every puff with 0.42 sun + 0.75 sky and
  knows no shade. gallop-fx.ts now scales what it emits (dust, turf
  haze, snow, the water's puff) so the sun's share falls to a fifth
  between a sun 26 degrees up and one 7 degrees up. The pool's own
  light (smoke, combat dust) is untouched. Shaded grass in the first
  frame was measured, not changed: about 19 per cent of sunlit.
- 2026-12-15 · V2 finish, feel · The gallop in the page at 60
  (scratch build, headless Chrome, 1280 x 800). Two things to know
  for any such probe: the lent mare does not gallop (game.ts sets
  `gallops` off while she is lent; the probe forced it on), and
  after closeTitle an opening shot held the lens at (0, 0.9, 232)
  until the rig's cine was taken off. With both: the rolling route
  from (0, -120) at a canter, the lens steady (largest step 0.02 m
  a frame); two woods at 14.8 m/s, frames all under 25 ms but one
  of 36 ms, the lens jumping 2.6 m in a frame twice at (-45, 121)
  and (-39, 122). 9cb0d12 draws in early for a solid coming at the
  boom from the side as well: in node, six woods, one jump over
  0.5 m left (1.0 m, a trunk crossing within a metre of him), the
  lens 0.2 m nearer there on average. In the page after it, a
  canter into the wood at (-74.5, 193) still jumped 4.0 m once at
  (-50, 201), and the drawing in itself runs at 0.5 to 0.6 m a
  frame at 60 when the gap is 4 m (LAND_IN 8). Not done: canter
  woods in node, and a cap on the rate.
- 2026-12-15 · V2 finish, feel · What warming hidden things costs
  at the start: the phone view (402 x 874 at 2, touch, CPU slowed
  4x, open line), three loads each: title at 5.64 s median without
  (5.28 to 5.66), 5.83 s with (5.80 to 5.92). About 0.19 s, under
  the quarter second: it stays before the title.
- 2026-12-15 · V2 finish, feel · The trackpad's zoom on a Mac, for
  Jake, plainly:
  - Pinch, Chrome: reaches the page as wheel events with Control
    down; the page cancels them (page-guard.ts, not passive).
    Shown in headless Chrome: a synthesized touchpad pinch came as
    24 such wheels and the page's scale stayed 1. Stopped.
  - Pinch, Safari: comes as Safari's gesture events (and a wheel
    with Control); the page cancels both. Not run here (no Safari
    in the kit). Stopped by every account; not shown.
  - Two-finger double tap (smart zoom), Chrome and Safari: the
    browser's own gesture; no event the page can cancel reaches it
    (no wheel, no gesture event, no double click). The viewport
    tag (user-scalable=no) is honoured on phones, not on a Mac's
    browser as far as is known. Not shown either way: no script
    here can make the gesture. If it zooms, Command and 0 or a
    second two-finger double tap undoes it; macOS can turn it off
    (System Settings, Trackpad, Scroll and Zoom, Smart zoom).
  - The game's own full screen does not change any of these: the
    keyboard lock is for keys only.
- 2026-12-15 · V2 finish, riding · What a rider does from the
  saddle (director.ts SADDLE_REACH, with the assist): every
  interactable but a door into the ground is offered in the saddle
  from 4.5 m at any pace. A door is offered too, and pressing it
  gets him down (DirectorHost.getDown); the gold's door gets him
  down as he rides in (EndgameHost.getDown). Only the six places
  steps ask him to ride to take the 15 m ring; a climb's top keeps
  its own edge, on foot. Tried and dropped: holding the last prompt
  0.6 s after he passes it. It added nothing (595 of 606 either
  way); the 11 left are the crowd round the camp fire. Not
  measured: the stolen mares' and the gold parley's own act
  (mares.ts, endgame-job.ts) keep their reach and pace rules.
- 2026-12-15 · V2 finish, riding · The arrow's order from the
  saddle (pass.ts saddleRank, Encounters.aimTarget's rank): the
  step's named foe (its kill objective's group), then a foe that is
  aggro, then any. "Never a rider who is not his foe": the valley's
  own raiders are foes too, so they are put last rather than left
  out. Within 15 m with nothing in the cone, the arrow bends through
  1.6 rad: the lone raider fell on the last seed only with this.
- 2026-12-15 · V2 finish, riding · The Khan "inside the barrow":
  his last ride (phase 3, KHAN_PHASE.ride) is out on the steppe on
  his route, not in the barrow. Measured there, from khanAbroad at
  just under 28 in 100: the saddle's assist already does it (23-29
  s of 600). The chamber's phase 1 sleeps (invulnerable) until
  woken: that is why the first measure showed no damage.
- 2026-12-15 · V2 finish, the horse itself · Left as they are: a
  foe's body needs no change (328ec74: 24 of 24 ridden past, never
  stood; ALONG slides him by). The gap in a close wood, ROUND made
  to want 0.3 or 0.5 m more room, was tried and dropped: the Lotus
  spruce's glances 20 -> 23, 20 (they come in his slides along the
  trunks, where ROUND is off). The test horse (BotHorse) stays at
  the old pace (80db5f7): at the new, two asserts break; the lead's.
- 2026-12-15 · V2 finish, feel · The saddle's draw-in is capped
  at 28 m/s (467cf96): 0.47 m a frame at 60, 0.23 at 120; while it
  catches up the lens passes through what is across the boom (no
  keep-out) rather than snapping in. Canter woods (6.5 m back) are
  in tests/run-steady beside the gallop ones: the wood at (-74.5,
  193) that jumped 4.0 m in the page, now 0.46 m at 60, 0.23 at
  120. Left: one gallop step of 0.42 m at 120 Hz in the poplar
  wood, (-38, 126), from the near-plane keep-out once caught up.
- 2026-12-15 · V2 finish, feel · The shot that held the lens at
  (0, 0.9, 232) is the title's own camera: only a script meets it,
  by calling front.closeTitle() without the ride button's
  `rig.cine = null` (my probes; tools/screen/all.mjs does the
  same); the button is the only way a player closes the title.
- 2026-12-15 · V2 finish, riding · The first two chapters' lines,
  read with the assist on: only Marat's "Ride up behind them" was
  out of date (a pressed ewe leans onto the road she knows from any
  side, pressure.ts ARCADE.way); it now says "from any side".
  Kept: chapter 2's "Ride west ... and get down" and its wolves on
  foot. That is the chapter's own scene (kill objectives `foot`,
  order 4.3), not a thing the saddle can now do. The thrown banner
  "Come at him from behind, slowly" is the taming's (chapter 3),
  outside this read; it is left. The race's missed-gate cry
  (RidingHost.onMissed, RideSound) is gone: nothing called it.
- 2026-12-15 · V2 finish, feel · The long frame in the wood ridden
  from (-74.5, 193): 24 to 36 ms, all in the render, at (-20, 211)
  on every run; no shader linked there, but 13 textures and a
  geometry were uploaded in that one frame (renderer.info.memory):
  something streamed in near the camp is drawn for the first time.
  Not fixed: its textures want uploading ahead (initTexture), a few
  a frame. In the page after 467cf96 the lens there moves at most
  0.47 m a frame (one 0.50 on a long frame), where it jumped 4.0 m.
  Note: my page figures before 15:58 (lists one and two, on foot
  and riding) were drawn from the title's shot, the lens held at
  (0, 0.9, 232) (above); the gallop probe's are not.
- 2026-12-15 · V2 finish, feel · Correction to the line above: not
  "before 15:58" but every page probe of mine except the gallop
  probe (hitch, ride-page, garbage, steps, pinch) was drawn from the
  title's shot. Their long frames (the walks, the warning's shader)
  and the physics figures stand; the garbage figures were with
  that view, not his.
- 2026-12-15 · V2 finish, graphics · The long hair's strands (5bc4a42).
  In the horse's fragment shader, under the define HAIR_STRANDS
  (off on the phone tier and in a pageless test): strands 17 mm
  wide by rest x and z, tone 0.58 to 1.48; strands dropped toward
  the tip (from 0.62 of the hair's freedom, 80 per cent at the end);
  a band of sun along the strand (power 18, 0.3). No texture, no
  new draw. Shots: tail-before-noon, tail-after-noon, and dusk.
- 2026-12-15 · V2 finish, riding · Riding lines reworded to the
  assist's rules (words only):
  - Thrown by the wild horse (game.ts): "Come at him from behind,
    slowly." -> "Come at him from any side but his nose, and leap."
  - Stampede step (quests-side.ts): "Ride at the herd's front on
    the brink's side and turn it" -> "Ride up to the herd's front,
    from any side, and turn it from the brink".
  - Storm Front step: "Ride near each foal so he follows, and lead
    them all to the Horse-Master's yurt" -> "Ride near each foal and
    he runs home to the Horse-Master's yurt by himself".
  - Move up guide (move-guide.ts): "... a ewe falling back, ride
    round her and bring her on" -> "... ride at her and she comes
    on".
  - Move down guide: "One is out of the herd: ride round her and
    bring her back behind the string" -> "... ride at her from any
    side and she goes back"; "Bring the herd down behind the string
    to the road camp" -> "Keep up with the herd: with you by it, the
    string makes pace to the road camp".
  - Move up banner (game.ts): "Lead them up the road at a walk" ->
    "Lead them up the road: near you they keep a good pace".
  - Gold door banner (endgame-job.ts): "Get down, and put your back
    to his" -> "Down at the door, and put your back to his".
  - Chapter 1, Marat (earlier today): "Ride up behind them and they
    will go." -> "Ride at them from any side: they go."
  Left, the old rule still holds: chapter 2's get down and wolves
  on foot; the feast bout's "Get down"; the circle of the Watchers
  on foot; the smith's balbal "close and slow" (the axe's pass is
  still slow and close, pass.ts); the Host's "passes at a gallop";
  the horse-master's "He will throw you" and his whistle lines;
  the move down's "stand at a load until it is tied" (not read
  against its rule); kokpar's hints (no pace in them); the Naiman's
  "Brace, or be thrown" (not read against its rule). No line found
  on the joust's couch, the snatch, or talking from the saddle.
- 2026-12-15 · V2 finish, graphics · A mounted fight's bar stands
  aside (c50c831). The HUD's root carries data-mounted; at a desk, in the
  saddle, the rider's bar and the row of moves are centred 250 px
  right of the middle (at 1440 wide: 790 to 1150, the horse 540 to
  690). On foot and on a phone nothing moves. The camera is not
  touched.
- 2026-12-15 · V2 finish, feel · The garbage on a ride, measured
  from behind him (the title's shot taken off): 48 MB a second at
  a canter, 10 s from (-60, 40); spread thin, none over 2.5 (three's
  per-draw uniforms, the horse's leg reach, the lens's solids
  cutting, a body file parsed as it streams in). The earlier 47 to
  50 stand.
- 2026-12-15 · V2 finish, feel · The 24 to 30 ms frame at (-20,
  211), not fixed: 101 to 103 texture uploads (13 textures and one
  geometry) inside the engine's render of that frame, every run;
  the object was not named (the stacks end in three's draw). The
  fix wanted: a few uploads a frame ahead of first draw
  (renderer.initTexture over what is in the scene but culled),
  under a millisecond or two.
- 2026-12-15 · V2 finish, graphics · The fir by the drove road is
  its poplar again (f137b72). The tree at (-9.0, 207.4) was drawn as a
  spruce for a generated painting target (retired). What is solid
  there is unchanged (it was always placed as a poplar). The title
  was reshot over it: the words read as before.
- 2026-12-15 · V2 finish, the horse itself · The riding quests are
  measured at the horse's pace in force (4b10abc), and tuned to it,
  not their asserts: a kokpar rival carrier rides 0.55 of his gallop
  (0.6), the Naiman's best is 0.85 (0.75), race_sky's third rival
  rides silver (0.96 of it). In a race the horse leans onto the next
  gate, not the tracked quest's mark (3f741c5).
- 2026-12-15 · V2 finish, graphics · Two limits on the last two. The
  mounted fight's shift is min(250 px, half the width less 403 px),
  so at 1024 wide it is 109 px and the row ends 20 px short of the
  gait. The long hair's band takes at most 0.45 of the hair's own
  colour, for a pale tail (capped by reasoning, not seen in a shot).
