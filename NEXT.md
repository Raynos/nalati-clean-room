# Next: Nalati after V2, for whoever starts V3

Written 2026-12-15 at the end of the V2 build. Main is clean and pushed
at 50b2c19. Nothing below has been confirmed by a person playing: every
figure is from scripted riders, tests and screenshots.

## 1. Where V2 stands

- The whole game is built: chapters 1 to 16, the ending and the summer
  after, the side quests, the valley calls and the riding activities.
- Of the 27 quality bars in `docs/LEDGER.md` one is met (B2). The owner,
  Jake, ruled that the rest ship as short; the ledger says why, bar by
  bar ("Gate 4, bar by bar").
- V2 has not been shipped. Step 9.5 (ship) is Jake's call after he has
  played the build; `docs/LEDGER.md` "What the ship (9.5) still needs"
  has the checklist.
- The last day was a two-hour "V2 finish" push on Jake's own play
  feedback. The plan is `docs/V2-FINISH.md`; what it changed is in
  section 3 below.

## 2. Checks at 50b2c19

| Check          | Result                                   |
|----------------|------------------------------------------|
| Typecheck      | clean                                    |
| Test suite     | 133 of 133 files pass, about 5 minutes   |
| Gate           | 27 of 28 pass, about 7 minutes           |
| Gate, red      | `swarm-deaths` (old, see below)          |
| Memory, riding | 1,177 MB median, cap 1,200 (one 1,197)   |
| First load     | title 3.9 s, riding 4.8 s at 10 Mbit/s   |

`swarm-deaths` reads the last quick swarm on disk, which is from
2026-12-14 and holds one death that was fixed afterwards. It clears only
with a fresh quick swarm (5 runs at most, Jake's limit).

## 3. What the finish push changed (read before touching riding)

Jake's feedback was that riding was far too hard and the browser got in
the way. His words for the target: "way easier, stickier, and arcadey".

- **The arcade assist.** Every riding quest now passes for a deliberately
  bad scripted rider (sees the game 0.4 s late, one pace, rides straight
  at things) on six seeds, and still fails for a rider who does nothing.
  The switch is `ARCADE` in `src/game/pressure.ts`; `ARCADE=0` in the
  environment turns it off for a "before" figure. Each quest's values and
  before/after figures are in `docs/FEEL.md` (the sections from "The
  assist" on). The measure is `tests/arcade-*.test.ts` (17 files) with
  the shared riders in `tests/arcade-ride-fixture.ts`.
- **The horse itself.** It is never stopped dead (it turns along what it
  meets: `ALONG` in `src/actors/player.ts`), steers itself round trunks
  and rails (`ROUND`), leans onto the quest's way or a race's next gate
  (`WAY`), reaches a gallop in 2 s (`PACE` in `src/actors/steed.ts`), comes to a
  whistle within 4 s and is mounted from 4.5 m. Measure:
  `tests/arcade-horse.test.ts` (31 lines across the valley).
- **From the saddle.** Talks, hand-ins, finds and "ride to this place"
  steps are taken mounted (`SADDLE_REACH` in `src/play/director.ts`);
  swings, lances and arrows find the nearest foe (`SADDLE` and
  `saddleRank` in `src/play/pass.ts`).
- **The camera on a ride.** Low and close at a gallop (one marked hunk,
  "THE GALLOP'S LOOK", in `src/core/camera.ts`), with the draw-in capped
  at 28 m/s and a look-ahead for trunks. `tests/run-steady.test.ts`
  holds it.
- **The browser.** Pointer lock recovers after a refusal; pinch, zoom
  keys, selection, drag, context menu and middle click are stopped
  (`src/core/page-guard.ts`); the game has its own full screen on Y that
  asks for Escape (`src/core/fullscreen.ts`); dodge on a Mac is V, not
  Ctrl.
- **Screens.** Title, pause, map, bag, journal, talk cards and the ride's
  readouts were redone for a wide screen.

Old tests that check a rule the assist softened now run that check with
the assist off. Do not "fix" them by loosening the rule.

## 4. Open work, most useful first

1. **A person plays it.** Unproven by hands: whether the stutter is gone
   at 120 Hz on foot and at a gallop; whether Escape keeps the mouse in
   the game's full screen; whether the emoji picker still comes up on a
   Mac; a real phone (never done, see the V1 notes in git history of
   this file).
2. **One long frame near the camp**, 24 to 30 ms at about (-20, 211):
   thirteen textures upload in one frame when something streams in. The
   fix (upload a few a frame before first draw) is written up in
   `docs/DECISIONS.md`; the object was not named.
3. **The lens in woods**: one 0.42 m step at a gallop at 120 Hz remains,
   from the step that pushes the lens out of solids.
4. **The Coiling Dragon Climb**: a rider pointed straight at it from
   Panlong arrives on 4 of 6 seeds; two circle the spruce near
   (66, -144). The horse glances off trunks 2 to 4 times a run under the
   Lotus trail (the steer-round is off while it slides along a trunk).
5. **Kokpar is touchy**: small changes to the carry pace or the tug lose
   a seed. Retune with all of `tests/arcade-kokpar.test.ts`,
   `tests/kokpar.test.ts` and `tests/riding.test.ts` open.
6. **Upright phone**: the fight bar still lies across the horse; the
   gallop's dust, clods and hair strands were never timed on a phone.
7. **The replay recorder is not repeatable**: two recordings of one
   script ended in different places (a playback of a recording is exact).
   `tools/replay/rides/first-minute.json` and `river-road.json` were
   recorded again on the new movement; the other rides were not checked.
8. **The 24 short bars** in `docs/LEDGER.md`, and the work no lane held:
   faces alike (B4), two ways to win a fight (B14), flank riders who want
   something (B17), the herd at a run (B19).

## 5. Waiting on Jake

- May the lent mare of the first herding job gallop? She is set never to
  (`steed.gallops = !this.lentMare()` in `src/play/game.ts`, a story
  beat), and that job is the one he found too hard.
- Does the night canter before chapter 7 stay? Night rides are about
  half as long again until then.
- Commit 6845e4c put unfinished yurt work on main (nothing reads it); it
  was meant to stay on the branch `wip/fable-yurts`. Revert or leave?
- Sound (B22) and his phone (B27) are his to judge.
- A page cannot stop the Mac trackpad's two-finger double-tap zoom, in
  or out of full screen. System Settings, Trackpad, Scroll & Zoom turns
  it off; Cmd+0 undoes it.

## 6. How to work here

Every command needs
`export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH`.

- **Typecheck:** `npx tsc --noEmit`.
- **One test:** `node tests/<name>.test.ts` (seconds each).
- **The suite:** `npm test` stops at the first failure. To run every
  file and list the failures, use
  `~/projects/game-demos/nalati-side/v2-finish-2026-12-15/suite.sh`.
- **The gate:** `node tools/gate/gate.mjs` (builds `dist/`, takes a
  machine lock, one at a time). Never edit
  `tools/gate/expected-red.json` or `v1-red.json`.
- **Ports:** 26183 is the dev server (`npx vite`), 26184 serves `dist/`
  for Jake (`npx vite preview --host --port 26184 --strictPort`; rebuild
  with `npx vite build` and tell him to reload). Other work takes its
  own port and builds to its own folder, never into `dist/`.
- **Shots:** `tools/shot.sh <name> "<query>" [wait] [w] [h]` against the
  dev server. A headless page cannot take a real pointer lock: scripts
  set `game.input.locked = true` and drive `game.input.script`. To ride
  at a gallop in a script set the `lent:mare` flag and force
  `steed.gallops`; `unlock:horse` alone leaves the horse unable to move.
  A script that calls `front.closeTitle()` leaves the title's camera
  shot on the rig: take it off before measuring from behind the rider.
  `agent-browser` on this machine holds pages to 30 fps unless opened at
  60 as `tools/load/run.mjs` does.
- **Helpers on one checkout:** the rules every lane followed are in
  `~/projects/game-demos/nalati-side/lead-handover/notes/lane-rules.md`
  (commit by path, shared files by small edits only, no worktrees). The
  earlier lead's handover is `HANDOVER-LEAD.md` beside it.
- **Commits:** the subject says what the game now does or looks like;
  one trailer line `Assisted-by: Claude:<model id>`. A change of feel
  gets its values in `docs/FEEL.md`; a decision gets an entry in
  `docs/DECISIONS.md`, committed alone.
- **A safety hook (dcg)** blocks some shell forms: `mv` with a variable
  or home path, a redirect to a path held in a variable, `git checkout
  --`, `git -C $var`. Use literal paths and the edit tools; do not work
  round a block.

## 7. Where things are

| What                              | Where                             |
|-----------------------------------|-----------------------------------|
| The V2 plan and build orders      | `docs/V2-PLAN.md`, `V2-BUILD.md`  |
| The finish push                   | `docs/V2-FINISH.md`               |
| The 27 bars and what each is owed | `docs/LEDGER.md`                  |
| Feel values, before and after     | `docs/FEEL.md`                    |
| Every decision, dated             | `docs/DECISIONS.md`               |
| The graphics method               | `docs/HOW-TO-GRAPHICS-BIBLE.md`   |
| Side folders (never committed)    | `~/projects/game-demos/nalati-side` |

In the side folder, `v2-finish-2026-12-15/` holds the finish push's
before and after shots (117), the feel lane's page probes (a gallop in
the page, pinch, allocations, frame hitches), the last gate log and the
suite runner. `refs/` holds the look references. The look bar is
stylized realism against real photographs; the generated painting
targets are retired.
