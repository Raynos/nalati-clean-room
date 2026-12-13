# Stage 1 report: the machines

## The commit

`56de194a7b7299cdb7e1063348498611971fda90` (`56de194`), on main. The live page carries the stamp
`56de194` and it equals `git rev-parse --short HEAD` at the time of the
deploy. This report lands in the commit after it.

Ship 1 waited on order 2.1e (the snags): the first end proof, on
`93c27a9`, failed because the quick swarm passed 0 of 5 where V1 passed 1
(decision of 2026-12-13, "1.13 Ship 1's end proof failed"). 2.1e was run
first and this is the second ship. Stage-2 orders were already on main
when the stage's last machine landed, and they are in the game that is
shipped (see "What was built").

The stage's end proof (V2-BUILD section 5, stage 1: gate, control, quick
swarm), run again by the ship lane on this commit. The last line of
each:

    gate: pass: 26 checks, red exactly as tools/gate/expected-red.json (7); 5m06s
    gate: pass: 18 checks, red exactly as tools/gate/v1-red.json (13); 1m40s
    swarm: 5/5 passed in 23:07; tools/swarm/out/quick-5e41651-20261213-024342/summary.md

The swarm line is the lead's run, cited and not run again. It was
shot on `5e41651`, and `git diff 5e41651 56de194` touches nothing in
`src/`, `tools/`, `public/` or `index.html` (only docs), so it is the
same game. Its summary file (read by the ship lane) lists five runs,
five passes, no cause, no rescue:

| Run     | Seed | Hour | Side | Result | Game s | Deaths |
|---------|------|------|------|--------|--------|--------|
| r001-s1 | 1    | 11   | no   | pass   | 1719   | 2      |
| r002-s2 | 2    | 16   | yes  | pass   | 5553   | 0      |
| r003-s3 | 3    | 21   | no   | pass   | 1436   | 2      |
| r004-s4 | 4    | 2    | yes  | pass   | 4887   | 0      |
| r005-s5 | 5    | 7    | no   | pass   | 1449   | 2      |

The gate's own `swarm-deaths` line reads the newest quick swarm and
passes: "no death before level 3 in quick swarm
quick-5e41651-20261213-024342 (5 runs)".

Gate, in full, apart from the red: `tests` (15 passed), `typecheck`,
`gate-self-test`, `build`, `aspect`, `frame-log` ("PASS commit 56de194 =
HEAD"), `stuck-scan`, `lens`, `listen`, `loading`, `notice`, `replay`,
`tier`, `touch-keys`, `wind` and four first-load lines (`first-load`:
"title 3.2 s, riding 4.1 s on 10 Mbit/s"; `-bytes`: "2.3 MB to the
saddle"; `-return`) all pass.

## What was built

Stage 1 ships no new look. It ships the machines that say whether the
game is right, plus the fixes that the machines found first.

| Order | What it is                                                  |
|-------|-------------------------------------------------------------|
| 1.1   | `pnpm gate`: type check, tests, build, every probe; red as  |
|       | listed; `--control` on untouched V1                         |
| 1.2   | The stuck scan, on the source, no browser                   |
| 1.3   | The lens assert: no lens inside a rock, animal or wall      |
| 1.4   | The swarm: seeded bots, quick/stage/full, two at once       |
| 1.5   | The noticing recorder (what a rider sees, and when)         |
| 1.6   | The turntable and the motion boards (foot slide in cm)      |
| 1.7   | Replay: a recorded minute plays back the same three times   |
| 1.8   | Fixtures: 42 door fixtures, 23 save fixtures                |
| 1.9   | The set-piece clips (V1's five)                             |
| 1.10  | The listening page: all 150 sounds heard over -60 dBFS      |
| 1.10a | The first load measured on a 10 Mbit/s line, four checks    |
| 1.11  | A probe for each of V1's fourteen faults a machine can see  |
| 1.12  | V1 fails by name: 13 red, recorded, and the swarm's seeds   |
| 1.13  | This ship                                                   |

Stage-2 orders already on main and in the game shipped here:

| Order | What changed                                                |
|-------|-------------------------------------------------------------|
| 2.1a  | A13: the frame keeps the window's shape (no stretch)        |
| 2.1b  | A14: a phone keeps its touch prompts when a key is struck   |
| 2.1d  | A6: the talk camera stands clear of yurts, props and walls  |
| 2.1e  | A5: steep ground slides the rider; the horse looks ahead    |
| 2.1f  | A16: one wind for grass, trees, cloth, mane, smoke, dust    |
| 2.1g  | A17: a phone gets its own graphics tier; `?tier=phone`      |
| 2.4   | The gait model: every horse strides by one model, a planted |
|       | hoof stays where it landed, the hoof sounds where it lands  |
| 2.12  | The loading screen from first paint (A12 passes)            |

Behind flags, on main but not the default (with no flag the game is V1's
as before, byte for byte in the shaders):

- `?hand=p` and `?hand=q`: the two painted hands, drawn in the engine at
  the corner (`docs/look/hand-slice/`). The choice between them is open
  and is Jake's; P is provisional on cost.
- `?layout=1|2|3`: three whole screen designs (felt, brass, tack): the
  HUD, the things under the thumb, the title and the loading screen
  (`docs/look/screen/`). Two of the three are to be deleted when one is
  chosen.

Not in this game: the horse's body (2.7, chosen as A, built in code)
and the riders' tack (2.9) are still on lane branches and are not in
this deploy. The horses shown are V1's bodies on the new gait model.

## What it cost

Unknown in dollars. The only usage tool on the machine
(`~/.claude/usage-active.py`) reports shares of the week, not money. At
the time of this ship it read: "weekly 68%  fable 56%  resets in 2.6 d".
Nothing in the tools reports the stage's sessions in dollars.

## What was installed

| Tool            | Version / note                                      |
|-----------------|-----------------------------------------------------|
| agent-browser   | 0.45.0 (stage 0, order 0.1a)                        |
| playwright-core | ^1.66.0, a project dependency                       |
| WebKit          | playwright's own build, in its cache                |
| vercel CLI      | already on the machine; used for the link           |
| ffmpeg, ffprobe | already on the machine (clips, trailers, boards)    |

DECISIONS.md names no other install in stage 1. This lane ran
`pnpm install` in its worktree only to link the packages already in
`pnpm-lock.yaml` (three, rapier, vite, typescript, playwright-core).

## Which bars are short

The expected red, `tools/gate/expected-red.json`, is seven lines. Each
is a fault of V1's still open, and each is owed to a stage-2 or later
order:

| Check              | Fault | What it reads at 56de194                |
|--------------------|-------|-----------------------------------------|
| aim-toggle         | A8    | No setting makes right-click aim a      |
|                    |       | toggle                                  |
| coat               | A10   | A coat bought is not on the body        |
| deep-water         | A15   | 10 s still in 2.8 m: one rescue         |
| escape             | A9    | One Escape leaves the pause panel open  |
|                    |       | in 3 of 3                               |
| overlevel          | A3    | 5 enemy groups 4+ levels over, in 3 of  |
|                    |       | 11 chapters                             |
| tracker            | A4    | 1 of 11 bends 83 deg off (mq_horse:1)   |
| first-load-memory  | 7.18  | 1016.3 MB at riding, over 600 MB        |

Lines that left the expected red since 1.12: A13 (aspect), A14
(touch-keys), A6 (lens in a talk), A12 (loading), A16 (wind), A17 (tier),
and A5 (stuck-scan: it now prints "0 traps (foot 0, mounted 0) in 0
places", and the quick swarm ends in no rescue).
First-load-memory is the page memory on the proxy phone: the phone tier
did not move it (synthesised sound's buffers, geometry, heaps). It is
owed to an order on game data and sound.

Not bars of the 27-bar ledger: no ledger bar is met by stage 1. The
machines exist; the look is stage 2 onward.

Two things this lane found short and did not fix (it writes no fix):

- `docs/CREDITS.md` had no lines (see "The audit of credits"): the two
  icons have no generator in the repo, so their source is the commit
  that added them and nothing more.
- The media's captions (`docs/media/*/README.md`) were written for V1's
  frames; they were not rewritten when the landscape and desktop stills
  were shot again.

## What is blocked

Nothing. Vercel, the browser and the media tools were all available.
Not done, and not owed to this ship: the full-size 40-run stage swarm
(stage 1 owes the quick swarm only, section 5).

## The clips

The five set pieces of order 1.9, cut on the shipped build
(`node tools/clips/clips.mjs`), each ten seconds at 30 fps, portrait
402 by 874, and each event fired inside the clip:

| Clip         | Event fired at | ffprobe          |
|--------------|----------------|------------------|
| wild-herd    | 0.52 s         | 10.000 s, 300 fr |
| stones-wake  | 2.37 s         | 10.000 s, 300 fr |
| host-ridge   | 7.23 s         | 10.000 s, 300 fr |
| giant-storm  | 2.98 s         | 10.000 s, 300 fr |
| sunrise      | 8.18 s         | 10.000 s, 300 fr |

Last line: "clips: PASS 5 of 5 clips on dist: each 10 s long and its event
fired while it was shot". The host's appear cue is again late in its
window (7.23 s; it moved between 6.2 and 7.3 s in order 1.9) and is
inside ten seconds. The files are `tools/clips/out/*.mp4`, which git
ignores (cut at each ship, never committed); the contact sheet is kept:

![The five set pieces, ship 1](../look/clips/stage-1-contact.jpg)

The new wind clip (order 2.1f): one gust crossing grass, a horse's
mane and a yurt's smoke, in that order, at 2.38 s, 2.77 s and 4.10 s:
`docs/look/wind/gust.mp4`.

![One gust: grass, mane, smoke](../look/wind/gust-contact.jpg)

### The media library, shot again

Order 2.1 asked for the media to be shot again once the stretched frame
(A13) was fixed. From the build of `56de194`, with the media kit
(`tools/media/shoot.mjs`, `?media`, three browsers on one queue):

| What                          | Count  | Result                       |
|-------------------------------|--------|------------------------------|
| Stills, landscape and desktop | 256    | 271 jobs, 285 s, no errors   |
| Clips (landscape, 540 high)   | 15     | shot with the stills         |
| Trailers (30 s, 15 s, both)   | 4      | 24 jobs, 188 s, then cut     |
| Stills, portrait              | 128    | kept (never stretched)       |

`node tools/media/check.mjs`: "media check passed: zone 44 (132 takes),
golden 17 (51 takes), hud 21 (63 takes), combat 25 (75 takes), features
21 (63 takes), clips 15, trailer 4". The library is 104 MB (cap 120).
Checked by eye: `docs/media/zone/the-ford-d.jpg` (1440 by 900, the
rider is no longer drawn wide) and the 30 s trailer's poster. The
library's README says which frames are of which commit.

## The boards

All V2 work; no V1 comparison frame is in this report.

- The hand, in the engine, P | Q | target: `docs/look/hand-slice/` (read
  `README.md` there; boards `boards/A1.jpg` to `E1.jpg`, the hours
  boards, and `boards/phone.jpg`; rides `ride-p.mp4`, `ride-q.mp4`).

![P over Q on the phone, five cameras, 13:00](../look/hand-slice/boards/phone.jpg)

![A1, P | Q | target](../look/hand-slice/boards/A1.jpg)

- The three screen designs, side by side at three sizes
  (`docs/look/screen/board-p.jpg`, `board-l.jpg`, `board-d.jpg`; each
  layout's folder holds its stills and one clip):

![Screens 1, 2, 3: loading, title, ride, fight; portrait](../look/screen/board-p.jpg)

- The stuck-scan result after the snag fix (FEEL.md, "A5's fix"): "0
  traps (foot 0, mounted 0) in 0 places over 56618 foot and 55747
  mounted cells (0 more leave only by jumping); self-test passed; 71s".
  A ride at each of the 19 places a swarm run was rescued, some 4000
  rides: 77 rescues before the fix, 0 after. The quick swarm has no
  rescue in five seeds.
- The reviewers' files in `docs/look/gates/`: `0.6b-hand-engine`,
  `2.7-horse-body`, `2.12-screen` and the 0.9 faults (232).

## The audit of credits

`docs/CREDITS.md` was empty. `public/` holds three files: two icons and
the manifest, added in V1's `05f24a6`. No script that draws them is in
the repo, and the commit names no source; they are flat drawn art (a sun
over the mountains with a gold lozenge) and no photograph or outside
work was found in them. They now have two lines. The file also now
lists the two libraries that ship in the bundle (three 0.187.0, MIT;
@dimforge/rapier3d-compat 0.21.0, Apache-2.0).

Nothing else ships that is not made here: `src/` and the two pages hold
no image, font, sound, model or video file and fetch nothing from
another address (`grep` for a link or a media extension in `src/`,
`index.html`, `listen.html` found none). Every sound is synthesised in
`src/audio`; every picture is drawn in code; type names system fonts and
ships none. Nothing from `~/projects/game-demos/nalati-side/refs` is in the repo or in `dist`.
The one thing to watch: the icons' generator is missing, so if they are
ever redrawn they need a script or a source line.

## The link

https://nalati-grasslands.vercel.app/

Deployed to production to the existing project (made in stage 0) with
`dist` built from `56de194`. Read back from the live address for thirty
seconds with `tools/gate/frame-log.mjs` (agent-browser session
`nalati-ship-1`, closed after):

    frame-log: PASS commit 56de194 = HEAD, 566 frames in the log at https://nalati-grasslands.vercel.app/?media&q=medium&frames
