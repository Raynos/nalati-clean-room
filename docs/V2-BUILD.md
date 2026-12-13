# Nalati V2: the build book

> Written by: Claude (Fable 5.2), for the builder, 2026-12-12.
> `docs/V2-PLAN.md` says what the game is and why. This book says how
> to build it, for a lead running on Opus 5.5 at high effort. On what
> the game is, the plan wins. On how to build it, this book wins.

## 1. Who builds

The plan was written by the game's director. You are the builder.
You run on Opus 5.5 at high effort. Fable runs in two lanes only,
the horse and the look (section 3). In the plan, "I" is the director
who wrote it. Wherever that "I" builds, tests, reviews or ships,
read it as you.

Three things follow from the builder not being the director.

- **The game is settled.** Sections 1 to 9 and 14 of the plan are
  not yours to reopen: the horse, the two crafts, the story, the two
  moves, the run, and Jake's 60 decisions. If something there looks
  wrong, build it as written and write the doubt in
  `docs/DECISIONS.md`.
- **The how is yours,** inside the orders in section 9.
- **Your eye is not the judge.** Sections 5 and 8 say what is.

You never ask Jake anything. You never use the showcase's reviewers,
procedure or rows, and you never open that folder. Rules for every
session are in section 15 of the plan.

## 2. Every session

**To start the build, or to start it again,** Jake types one line
into a fresh session on Opus 5.5 at high effort: "Continue the
Nalati V2 build from `docs/STATE.md`, by `docs/V2-BUILD.md`." That
line is his approval. Nothing more is asked of him.

**The first session.** If `docs/STATE.md` does not exist, the build
has not begun. Read the whole plan and this whole book once, then
start at order 0.1. You start with no memory of the talk in which
the plan was made, by Jake's choice. The files are the record.

**Every later session reads, in this order,** and nothing more until
an order sends it there:

1. `docs/STATE.md`: where the build is, and the next order.
2. The plan, section 1 (the game) and section 15 (the rules).
3. This book, sections 1 to 6.
4. The orders of the stage in hand, and what each order's "Read"
   names.

**Every helper reads** the plan's sections 1 and 15, this book's
sections 4 and 5, its own order, and what that order's "Read" names.
You paste those names into its brief; it is told nothing else.

**While working:** one order at a time in each lane. Small commits
whose subjects say what the game now does. Section 5 says what must
pass before a commit. Run plain `git` from inside the repo; never
`git -C`. Only you merge to main, one lane at a time.

**Pushing.** Jake's rule is to commit and push as early and as
often as the work needs. So you push main whenever an order is
merged and passes section 5, and the ship lane pushes at the end of
each stage. Nothing that fails section 5 is pushed. After a usage
limit the build waits for Jake to restart it; you set no timers.

**A missing tool blocks an order, not the build.** If something this
book counts on is missing, signed out or over its limit (Vercel,
Codex, a browser, a model), mark the order *blocked* in
`docs/STATE.md`, take the next order that does not need it, and try
again at the stage's end. The stage report lists what is blocked.

**Browsers.** The room's rule of one browser session, closed after
each look, is for looking. Machines are counted apart: each swarm
run and each shoot is its own agent-browser session, named
`nalati-bot-` or `nalati-media-` and a number, and every one is
closed when its machine ends. Ports 26183 and 26184 keep the
README's meaning. The control and the pages take any free port above
them, found at start and freed at the end.

**Decide small things once.** Where this book is silent on something
small, decide it, write one line in `docs/DECISIONS.md`, and go on.
Only what would change the game the plan describes is held to the
plan.

**At the end** of a session, or when two thirds of your context is
used: bring main to a state that passes section 5, update
`docs/STATE.md`, and commit. `docs/STATE.md` names the exact next
order, and a new session must be able to carry on from it.

**The files that carry the build** are made in order 0.1: five
files and one folder.

| File                | What it holds                                   |
|---------------------|-------------------------------------------------|
| `docs/STATE.md`     | Stage, orders done, order in hand, what is next |
| `docs/DECISIONS.md` | Each choice you made, with its reason; add only |
| `docs/LEDGER.md`    | One line a bar, with its evidence and its state |
| `docs/FEEL.md`      | Every tuned number, with its measured value     |
| `docs/CREDITS.md`   | Source and licence of every file not made here  |
| `docs/look/`        | Boards, targets, golden sets, gate answers      |

`docs/STATE.md` stays under sixty lines. It is the current state,
not a diary. Work packets, when an order needs to be cut smaller,
go in `docs/packets/` and never into this book.

## 3. Lanes and tiers

You lead. You hold the plan, the state and the decisions; you hand
out orders, and you run each order's check yourself before you mark
it done. You do not judge, and you build only what is too small to
hand out.

Every helper is started with its model and effort written into the
call. A lane runs at the tier of the hardest work in it.

| Lane       | Work                                    | Model, effort  |
|------------|-----------------------------------------|----------------|
| refs       | Fetch and cut reference stills, clips   | Sonnet, high   |
| instrument | Comparison page, controls, briefs, map, | Opus, high     |
|            | look cameras, planted faults            |                |
| feel       | V1's feel numbers; the frame log        | Opus, high     |
| machines   | Every machine of stage 1                | Opus, high     |
| fix-first  | Appendix A items 6, 13, 14, 15          | Opus, medium   |
| core-fix   | Appendix A items 5, 16, 17              | Opus, high     |
| horse      | The body, the bake-off, the gait model  | Fable, xhigh   |
|            | then the motion of people and beasts    |                |
| look       | Ground, grass, water, light, bodies,    | Fable, high    |
|            | screens, by the look loop               |                |
| sound      | Sound in code; the scoring script       | Opus, high     |
| build      | One system or one chapter               | Opus, high     |
| words      | All new lines of one chapter at once    | Opus, high     |
| data       | Board pool, rival ghosts, finds' places | Opus, medium   |
| sourcing   | Free motion, sound, weights, licences   | Sonnet, high   |
| takes      | Scoring generated takes by measure      | Sonnet, high   |
| gate-prep  | Assembling boards and pages from parts  | Sonnet, high   |
| measure    | Running a load test or a capture        | Sonnet, high   |
| ship       | One per stage; see below                | Sonnet, high   |
| chores     | Installs, weight downloads              | Sonnet, medium |
| targets    | Targets and gap lists, by the bible     | Codex; below   |
| reviewers  | Every gate, choice and place check      | See below      |

**The reviewers** are two sessions started fresh under `hc` each
time (run `hc --skill` for the commands): Codex on its default model,
`gpt-6.2-sol`, at high effort, run as `codex --no-daemon`; and
`claude-opus-5-5` at high effort. Every task given to Codex says:
read only, except one output file; start no agents; never `git -C`;
and do not run the game, unless the task is a play review. If
Codex's limit is hit, a second fresh Opus session stands in. The
answer is then filed as "one model only", and no bar is frozen as a
reference on it.

**Fable.** Jake has kept his rule that graphics work is Fable's. So the
horse lane and the look lane run on Fable 5.2, two sessions at most at
once, each started with its model and effort written into the call. The
horse runs at extra high effort: it is a bounded job where care in each
try pays most. The look runs at high: its loop has no limit of rounds,
and high buys more of them. They are among the five. Where an order asks
for competing candidates, each session makes one and the reviewers
choose blind. Nothing else runs on Fable: not you, not a reviewer, not
any other lane. If Fable is over its limit, the lane runs on Opus at
high effort, the stage report says so, and nothing waits. To read the
week's usage for all models and for Fable, run `tools/usage/probe.sh`
(see `tools/usage/README.md`). Jake's later rule (DECISIONS, 2026-12-13)
narrows this: one Fable lane at high or medium effort, owning all
graphics, breadth first.

**The Codex worker.** The graphics bible's section 11.10 gives
targets and gap lists to one Codex session under `hc`, on
`gpt-6.2-astra`, a new process each round. Keep that. The look lane
never writes its own gap list and never says an item is cleared: the
next round's list says so. That session is one of the five.

**Slots.** At most five sessions are open at once besides you, and
the two reviewers count. A session is closed as soon as its order is
done; an idle session still counts. While a gate runs, at most three
other lanes are open.

**The ship lane.** Each stage ends with a fresh ship lane, started when
the stage's last order is merged. It runs the stage's end proof (section
5), audits `docs/CREDITS.md`, deploys the link and checks it (section
6), and writes the stage report to `docs/reports/stage-N.md`: the
commit, what was built, what it cost, what was installed, which bars are
short, what is blocked, the clips, the boards and the link. It commits
and pushes that. You then put the file in front of Jake once, if your
session has a tool that sends him a file, and you do not wait for an
answer. If its proof fails it stops and hands back; it writes no fix. It
never carries on into the next stage.

**Handing back.** A Sonnet or medium lane that meets a choice this
book did not settle, a failure it cannot explain, or work outside
its order, stops and hands back to you. It writes no fix. You run
that order again one tier up: Sonnet at medium goes to Sonnet at
high, Sonnet at high and Opus at medium go to Opus at high. Above
Opus at high there is only the stuck rule.

## 4. Rules for a builder who is not the director

1. **Done is a check, never a feeling.** An order is done when its
   "Done when" is true: a machine passes, a count is met, a file
   exists with the named contents, or the reviewers have answered.
   "It looks right to me" finishes nothing. An order ends in one of
   three states, and `docs/STATE.md` says which: *done*, *short*
   (the fallback was taken; the ledger says what is missing, with
   its picture) or *blocked* (it waits on a named order).
2. **Never widen.** If an order seems to need something the plan
   and this book do not have, do not add it. Take the smaller
   reading and write the doubt down. Remaking what V1 already has
   is never widening: every line of the inventory (order 0.4a) is
   owed.
3. **Taste is chosen by the reviewers, not by you.** Where an order
   asks for a look, a motion or a layout, make the candidates it
   names (three, unless it names another number), and let the
   reviewers choose by section 8's choosing brief. Sound is the
   exception: nobody here can hear, so sound is chosen by the
   measures in section 6.
4. **Three clocks, and which one rules.**
   - *The stuck rule* counts approaches inside one order. Three
     tries at an approach, then change the approach. Two approaches
     failed, then take the order's "If stuck", mark it short, and
     move on. Where an order names no "If stuck", the fallback is to
     keep what V1 has.
   - *The look loop* turns inside one order for as long as it
     gains. It stops when two turns in a row clear nothing from the
     gap lists, five items a camera as the graphics bible says. Jake
     has put no limit on it.
   - *A gate* has five rounds. A round is one whole candidate put to
     the reviewers. The gate's count outranks the other two.
5. **A change lands whole.** A change to a chapter lands with its
   prerequisites, rewards, spawns, the bot's steps, the tests and
   the save migration in the same merge, and with a playable
   hand-off into the next chapter, even if that one is still V1's.
   A beat where people speak is staged: where each stands, what
   their hands are doing, where the camera sits, and how it comes
   back to the player. V1's talk camera is the floor, not the bar.
6. **Every new objective has one success, one failure and one
   retry.** Failing returns the player to the start of that beat
   with the world as it was then. Nothing is paid twice and no
   animal, load or line is doubled.
7. **Words come in batches.** New lines for a chapter are written
   in one sitting by the words lane with V1's script open
   (`src/game/data/quests-main.ts`), in V1's voice: short, dry,
   concrete, a herder's words. V1's lines that the new order has
   made untrue are moved or changed in the same batch. The reviewers
   read the batch by section 8's words brief before it lands.
8. **Numbers are measured.** Section 7 gives starting values. A
   tuned value goes into `docs/FEEL.md` with a replay before and
   after. Nothing is tuned by feel alone.
9. **Leave V1 alone where you are not replacing it.** No tidying,
   no renaming, no moving of files for neatness.
10. **One session builds, another judges.** Never both.
11. **Evidence, not memory.** `docs/STATE.md`'s line for a finished
    order quotes the command you ran and the last line it printed.
    The ledger links each answer file and paraphrases nothing. An
    approach is named in `docs/DECISIONS.md` before its first try,
    so that tries can be counted. A run that times out is not run
    again to see. Time limits and seeds do not change after order
    1.12.

## 5. What passes

**The control.** Before anything in `src/` changes, the head commit
is tagged `v1-control`. V1's own `tools/bot/snapshot.sh` builds that
commit, and bundles the bot with that commit's tables beside it. The
result is copied once to `.control/dist` (a folder git ignores) and
never built again. That is untouched V1, with a bot that can play
it. A machine that has to be shown V1 is pointed at it, served by
`vite preview`. Machines reach it as the bot does, through
`window.__game`, and put in from outside whatever they need that V1
lacks: the lens assert, a pen for a test, a door fixture. Nothing is
ever added to the control itself. A machine that reads the game's
source without a browser, such as the stuck scan, reads the same tag
from a git worktree at `.control/src`. The harness lives on main and
grows; the control never changes.

**Expected red.** V1 has known faults (the plan's appendix A), and
the machines are built to find them before they are fixed. So the
gate does not ask for green. It asks for exactly the red that is
expected.

- `tools/gate/v1-red.json` names the commit the harness was at in
  order 1.12, the checks that existed then, the swarm's seeds, and
  which of those checks untouched V1 fails, each with its appendix
  A item. `pnpm gate --control --record` writes it, once, in order
  1.12. It is never changed after.
- `tools/gate/expected-red.json` starts as a copy of it. A fix
  removes its own line in the same commit.
- `pnpm gate` passes when the checks that fail are exactly the
  lines of `expected-red.json`. A new failure fails the gate. So
  does a listed check that has begun to pass while its line is
  still there.
- `pnpm gate --control` runs the harness of that commit, kept as a
  git worktree in `.control/harness`, on `.control/dist` with the
  bot bundled there. It runs only the checks and seeds the file
  names, and passes when the failures are exactly the ones
  recorded. That is the failing control, and it is run at every
  gate. A check written later is never run on it.

**The gate is fast, and the swarm is not in it.** `pnpm gate` runs
the type check, the tests, the build and every probe, and must
finish inside ten minutes. The swarm is its own command, `pnpm
swarm quick`, `stage` or `full`, and runs only where the table below
asks. Its failures are held in the same two files, a line a seed,
each with its cause.

**Every machine is repeatable.** Read `tools/media/README.md` before
writing one. The media kit already shoots, pools browsers, benches
and checks, and its `?media` mode gives a fresh save, a seeded
`Math.random` and a fixed 60 Hz clock (`tools/media/init.js`). Every
machine, swarm run, replay and capture runs under it, and a new
machine is built on the kit.

**The swarm.** A run is one bot playing from a new save to the
game's completion flag.

- Each run has an id and a seed, its own agent-browser session and
  its own output folder, in Chromium as V1's bot runs. Every session
  is closed when the swarm ends. Order 1.4 finds how many can run at
  once without slowing any one by more than a quarter, and that
  number is used.
- The seed sets the hour the run starts at, whether it takes side
  work, and a small jitter on its routes.
- A run passes when the game sets `game:complete` with no page
  error, no rescue by the unstuck watch, no debug step and no skip,
  inside its time limit, with three deaths at most. A run that
  times out has failed; it is not run again to see.
- An order that adds or changes a step teaches the bot that step in
  the same merge.
- Three sizes: *quick*, 5 runs; *stage*, 40; *full*, 200. A full
  swarm runs on a snapshot of its gate's commit, so later merges
  cannot touch it, and work goes on beside it. The stage's ship
  waits for it. If it fails, the fault is fixed on main ahead of
  other work, and the full swarm runs again on the fixed commit.

**The proof owed, by stage.**

| Stage  | Before a commit to `src/` | At a stage's end            |
|--------|---------------------------|-----------------------------|
| 0      | Type check, tests, build  | The same; the link shows V1 |
| 1      | The same, and the gate as | Gate; control; quick swarm  |
|        | far as it exists          |                             |
| 2 to 8 | `pnpm gate`               | Gate; stage swarm; clips;   |
|        |                           | credits; saves              |
| 9      | `pnpm gate`               | Gate; control; full swarm   |

From stage 2 on, an order that changes a step, a save, an enemy or
solid ground also ends with a quick swarm, and each numbered gate
with a full one. "Saves" means that every save fixture kept from
earlier ships loads and can be played on (7.13). Clips and proof are
shot in the media kit's three views: a phone at 402 by 874,
landscape and desktop. Until order 2.1g lands `?tier=phone`, the
phone view is V1 as it serves a phone.

**Everything is remade.** A chapter may be built on V1's bodies,
sounds and ground, and takes the new ones when their orders land.
But a stage's gate is not put to the reviewers, and the stage is not
shipped, until every line of the inventory that belongs to that
stage reads remade, kept, retired or short.

**Who marks an order done.** You, after running its check yourself.
A helper's report that it passed is not the check. The reviewers'
answers are files in `docs/look/gates/`, and you quote them; you do
not sum them up from memory.

## 6. Settled choices

These were open in the plan. They are closed here so that you do not
have to choose.

**The link.** Vercel; its command-line tool is on this machine. The
ship lane owns it, and nobody else deploys.

- Before the first deploy it checks that it is signed in and that
  no project named `nalati-grasslands` already exists. If one does
  and it is not this game, the project is named
  `nalati-grasslands-v2`. It writes nothing about the account down.
- It deploys `dist` to production. The build stamps its commit into
  the page. Before it reports, the ship lane opens the live address
  for thirty seconds and reads back that stamp, and a frame count
  above zero from the frame log there.
- "What it cost" is the usage the tool reports for the stage's
  sessions, in dollars. What cannot be read is said to be unknown.
- Only the production address is written down or sent. A preview
  address carries the account's name and is never shared.

**The reference pack** lives in `~/projects/game-demos/nalati-side/refs/`, outside the repo,
and is never committed or shipped. Each reference is kept at its own
shape, with a phone-shaped crop beside it where the subject allows,
and clips are ten seconds or less. Its index gives, for each: the
source, the game, the subject, the distance, and the gait or speed.

| Reference              | It is the wall for                     |
|------------------------|----------------------------------------|
| Red Dead Redemption 2  | The horse: body, gaits, weight, tack   |
| Ghost of Tsushima      | Grass, wind, light, a quiet screen     |
| Shadow of the Colossus | Rider and horse as one figure; scale   |
| Genshin Impact         | A phone HUD and its screens            |
| Black Desert           | Bodies, faces and cloth close up       |
| Where Winds Meet       | Other people felt by one player        |
| Film of real horses    | Footfall and weight, above any game    |
| Photographs of Nalati  | The place itself: slopes, light, yurts |

A reference is kept if it shows the bar's subject at the stated
distance, sharp, with nothing laid over it. That is a checklist, not
taste. A reviewer may refuse a reference in any review, and it is
then replaced. The comparison is of finish, weight and life, never
of style: Nalati stays a painted steppe.

**Targets** for the look loop are made with Codex's image generation
from our own capture, using the prompt in the graphics bible
(`docs/HOW-TO-GRAPHICS-BIBLE.md`, section 11.9). If Codex's limit is
hit, use the local image model
(`~/projects/localai/docs/image-models.md`). Flip every target
against its capture before accepting it, and redo one that moved the
camera or added things.

**Video as motion capture.** Use the still-to-video model already on
this machine (`~/projects/weights/MODELS.md`, the video section).
Render our horse on flat ground against a plain background, from the
side and from three quarters. Three takes a gait, camera fixed. Read
each frame with a free animal-pose model; the sourcing lane finds
one, checks its licence and credits it. Accept a take only if the
order of the four feet matches section 7.1 and each contact falls
within one video frame of the table. If the pose model cannot tell
the near legs from the far, or no gait passes in two days of work,
drop the route and write it down. A route that passes for some gaits
only is used for those, and the rest come from the next best route.

**Models not yet on this machine.** Whisper, CLAP, UTMOS and an
animal-pose model are not installed. The chores lane installs each
when an order first needs it.

**Sound made by a model** is chosen by a script, never by ear.

- Thirty takes a sound. A take is thrown out if its true peak is
  above -1 dB, if its loudness by ffmpeg's EBU R128 meter is more
  than 2 LU from its target (-16 LUFS for a single sound, -20 for a
  bed or a loop), or, where it must loop, if the step across its
  seam is larger than the largest step inside it.
- Of the rest, the take whose content best matches its description
  wins, scored by CLAP, a free model that matches text to audio. The
  script records that score. If the best score is below the score
  of our own sound made in code for the same description, the sound
  made in code stays.
- Every sound kept is credited as generated, with the model's name.

**Generated voice** ships only if every shipped line reads back
through Whisper, a free speech-to-text model, with no more than one
word in twenty wrong, and scores 4.0 of 5 or better on UTMOS, a free
measure of how natural speech sounds. If either cannot be installed,
a free equal is used and named in `docs/DECISIONS.md`. Try short
greetings and calls only, in English like the game's text. If they
fail, there is no speech: people keep text, and get recorded human
sounds without words (a laugh, a call, a whistle). A setting turns
voices off.

**Music.** The score made in code stays the base, because it is what
lets the hoofbeat be the drum. A recorded dombra from a free source
is preferred to a generated one. Generated music is used only as a
layer, and only by the rule for sound above.

**The size of the run.** Section 7.8 gives the measure. Start at
sixty horses. If sixty holds, try 90, 120 and 160, and keep the
largest that holds. If sixty does not hold, cut in this order and
measure again after each: the dust, then the distance at which the
near body is drawn, then the count, to 45 and then 30. If thirty
does not hold, the run ships at thirty with those cuts and the
phone's bar is filed short. The size is measured twice: in stage 3
on a clear day, as a first figure only, and in stage 7 with the
finished body and motion and the storm on.

**Two tiers, four levels.** The desktop tier is the picture the look
loop works to. The phone tier is cut from it, never the other way
round. V1's four graphics levels stay as the setting: the two tiers
are its top and its phone level, and the two between are cut from
them by rule (resolution, grass distance, shadow size) for a weak
laptop or an older phone. A
place, a body or an effect is filed only when its last board has
been shot on both. On the desktop tier every clip holds sixty
frames a second at 2560 by 1440 on this machine.

**Phone figures are of two kinds, and are never mixed.** *Proxy* is
a headless Chromium at 402 by 874 with the processor slowed four
times. *Device* is a real phone in Jake's hand. Every figure in
`docs/FEEL.md` and the ledger says which it is. A proxy figure never
closes the phone's bar: without a device figure the bar reads
"proxy only, device unverified".

**The phone tier's starting budget:** 200 draw calls, 1.5 million
triangles, a pixel ratio of 2 at most. Tuned values go in
`docs/FEEL.md`.

**Places.** Coordinates are x and z in metres, as
`src/world/layout.ts` uses them; north is toward negative z, and the
river runs toward positive x. Every new site was sampled for height
and water at head. A new place may still shift up to fifteen metres;
order 0.5 checks each one again and writes where it landed. Each new
camp gets a levelled pad, as V1's camp has (`PADS` in
`src/world/layout.ts`), and all of it lies inside the play space.

| Place              | x, z      | Note                                |
|--------------------|-----------|-------------------------------------|
| The start          | 1.5, 226  | V1's "Ford": dry, on the south bank |
| The ford (new)     | -18, 182  | Cut through the bars; see below     |
| The bridge         | 0, 176    | V1; the road crosses here           |
| The bend           | -5, 142   | V1 road point; the fold's gate      |
| The fold's pen     | 7, 140    | Flat and dry, east of the road      |
| The corner's wolf  | -34, 150  | North bank; needs tall grass set    |
| The far-bank rider | 16, 170   | North shore, seen from the start    |
| River camp         | 36, 96    | V1's Aq Bulaq                       |
| The corral         | 70, 108   | V1; use its gate, not its centre    |
| The crossroads     | 0, 0      | V1; the move up's hard place        |
| High camp (new)    | 152, -146 | Round Kozhakhmet's yurt             |
| Road camp (new)    | 26, 232   | South bank, by the road out; small  |
| Red camp (new)     | 180, -12  | Level ground by the Kings Road      |
| The small mound    | 112, 64   | V1: door of the Barrow of the Forty |
| Kokpar field       | -74, 108  | V1; the one field                   |

- **The corner** is the ground within forty metres of the straight
  line from the start to the bend. That line is 84 m long; the way a
  flock travels it, by the ford, is about a hundred.
- **The ford.** V1's "Ford" is a name on dry ground, about thirty
  metres short of the water, and the road crosses by the bridge.
  Downstream of the bridge the river is one band over thirty metres
  wide and up to 1.2 m deep. Upstream, at about x = -18, it runs in
  two narrow channels (z 164 to 170, and 177 to 185) round gravel
  bars. The ford is cut there: the bed is raised across both
  channels until the water is 0.35 m deep at most, over a width of
  ten metres, with a ramp no steeper than one in four down each
  bank. Sheep will not take the bridge; they take the ford.
- **Marat's fold.** Its gate stands on the road at the bend, three
  metres wide, facing along the road, with a wing of hurdles eight
  metres long on each side to funnel a flock. Its pen is beside it
  to the east. Every flock coming up from the river is put through
  the gate. The corner's job ends there; in chapter 1 the flock goes
  through it and on to the corral.
- **The corner's wolf** shows himself once from the grass, and one
  sheep breaks away from him. He does not attack. The mare's ears
  find him first.
- **The far-bank rider** is one of the ten riders, watering his
  horse at the north shore, within two metres of the water. He is
  there to be seen across the river from the start.
- **The high camp** takes V1's pad at Kozhakhmet's yurt, widened to
  a radius of thirty metres. If the camp and the wild herd's running
  lines collide, move the herd's home east by no more than thirty
  metres, and move the taming, the race start and the quest marks
  with it. Never move the camp.
- **The road camp** stands on the south bank, at the valley's door.
  The camp crosses the river to reach it. It is a camp loaded to
  leave: the loads stay roped on the camels, and only the elder's
  yurt and yours are pitched, so it fits inside a radius of
  fourteen metres. Order 0.5 checks that its north edge has a clear
  line of sight to the ford, and shifts the site until it has.
- **The red camp** has a lesser mound in sight across the road
  (176, 22). Order 6.5 shows it dug open.

**The corner's cameras.** Four anchors, nine cameras at each, set as
the graphics bible's section 11.9 sets the nine. The eye is 1.6 m
above the ground, or above the deck on the bridge, with the lens the
game's own camera uses on foot.

| Anchor | Stands at | Faces                                   |
|--------|-----------|-----------------------------------------|
| A      | 1.5, 232  | North, down the bank to the river       |
| B      | -18, 204  | North, over the ford                    |
| C      | 5, 146    | South, from the fold to the river       |
| D      | 0, 176    | West, upstream from the bridge's deck   |
| E      | -34, 150  | East, from the wolf's grass to the fold |

D and E are the sets that look back, as the plan asks where a
subject stands 30 to 50 m off: D from the river at what A and B
see, and E from the wolf, which stands 39 m from C. Shoot all
forty-five at 13:00, and the first camera of each anchor
again at 08:00, 18:30 and 21:30, with the clock frozen. The cameras
are pinned again after order 2.2 changes the ground, and every
target is made again from the new frames.

**The graphics bible, and where V2 departs from it.** Look work
follows `docs/HOW-TO-GRAPHICS-BIBLE.md`, and the look's hands stay
Fable's as its 11.10 says. Four things differ, and on these this
book wins:

- No board goes to Jake (11.9), and no count of rounds ends the
  loop (11.5, 11.9). Rule 4's look clock decides.
- The critic's severity, 1 to 3, orders a list of faults. It is not
  a score of the game, is never summed and never enters the ledger.
- The Codex worker runs on `gpt-6.2-astra`, and the reviewers on
  `gpt-6.2-sol`.
- Faults left open at a stage's end go to the ledger, not to
  `NEXT.md`.

**The leader of the riders in red** is V1's own Karabas, Bek of the
Stolen Herds (`raider_bek` in `src/game/data/enemies.ts`). He rides
better than you and says so. He lives, and that changes four things
V1 has, all in order 6.5:

- his bounty comes off the board, and a save that holds it is paid
  for it and has it closed;
- his camp at the Wolf Road gate, and its guards, are retired;
- his brand, which V1 drops when he is killed, is handed over by him
  at the parley in chapter 13;
- the media shot of him is taken at the red camp.

Shora the Scarred stays a bounty: the riders in red do not own him.

**What "first put in the hand" means.** The story gives each weapon
at a set beat (section 10). That is a promise that the player has it
by then, not a lock. A shop or a side quest may put it in the bag
sooner, and nothing is ever taken away. A stance can be used from
the level at which V1 unlocks the skill it is named from
(`src/game/data/skills.ts`), or from the beat that shows it,
whichever the player reaches first. So nobody meets a lesson they
cannot use, and a player who hunted ahead may already have it.

**Levels.** Until order 8.8, every enemy and skill keeps V1's
level. A chapter keeps V1's level too, with one rule so that levels
never fall along the chain: a chapter that has moved, or is new,
takes the higher of its own V1 level and the level of the chapter
now before it. Order 8.8 cuts all of them to the plan's 1 to 20 at
once. The levels in section 10 are the final ones.

**Twelve mares.** In chapter 7, twelve mares are taken, each with a
name. Nine are driven; three are tied at the red camp, Marat's old
mare among them. Any of the nine that the player does not turn is
tied there with the three, and all that are tied are cut loose, so
all twelve come home. Each mare, each load and each household has an
id that the save keeps (7.7). Which of them live to the parley is
decided by the move down.

**Households.** There are three, from the thirteen people V1 has, and
order 0.5 gives each its place at every site: Marat's (the flock),
Temirkhan's (the forge, the heaviest load) and Apa Gulzhan's (the
healer's yurt). These are the yurts the player strikes, loads and finds
again.

## 7. Specifications

Starting values, to be tuned and recorded. Each ends with the check
that proves it.

### 7.1 The gait model

One module, `src/actors/gait.ts`, used by every horse. Scope: horses
only; nothing else keeps a stride.

| Gait   | m/s  | Strides/s | Stride m | Feet down at phase           | Duty |
|--------|------|-----------|----------|------------------------------|------|
| Walk   | 1.9  | 0.95      | 2.0      | LH 0, LF .25, RH .50, RF .75 | 0.62 |
| Trot   | 4.4  | 1.45      | 3.0      | LH+RF 0, RH+LF .50           | 0.42 |
| Canter | 8.6  | 1.75      | 4.9      | LH 0, RH+LF .28, RF .56      | 0.32 |
| Gallop | 14.8 | 2.30      | 6.4      | LH 0, RH .10, LF .32, RF .44 | 0.22 |

Duty is the share of the stride a foot stays down. Canter and gallop
are given on the right lead; the left lead mirrors them. At the
gallop no foot is down from phase 0.66 to 1.0: that window is the
still moment, and the bow's bonus. The speeds are V1's
(`src/actors/steed.ts:9`); the rest are choices to be checked
against film.

- **Phase follows the ground, not the clock.** Each step, phase
  advances by the distance covered divided by the stride length at
  that speed. A horse that slows mid-stride takes a shorter stride;
  his feet do not skate.
- **In:** the horse's place and heading, his speed, the distance
  covered this step, his turn rate, and the ground's height and
  slope under each foot. **Out:** gait, phase, lead, and
  footfall events, each a foot, down or up, and its place in the
  world.
- Stride length between the table's speeds is a straight blend. A
  change of gait blends the pose over one stride.
- The lead follows the turn, and changes only inside the suspension
  window. Backing is the walk run in reverse, and nothing faster.
- Pose: a table of 32 poses a stride for each gait and lead, from
  the bake-off's winner. A planted foot is held on its ground point
  by the leg, not by the table.
- Readers of the events: the animation, the hoof sound, the dust,
  the pressed grass, the camera's bob, the music's beat.

*Check:* a test steps each gait for ten strides on the flat and on a
15 degree slope and finds the order and the duty within 0.03 of the
table, and every planted foot within 2 cm of where it landed. A
search of `src/` finds no second stride clock for a horse.

### 7.2 The body

- A skeleton of about 45 bones: spine 5, neck 4, head, jaw, two
  ears, four legs of five bones each to the hoof, tail 6, and the
  rest for the shoulders and hips.
- Three levels of the same body: about 14,000 triangles inside
  25 m, 4,000 to 70 m, and 900 beyond. A change of level is hidden
  in a cross-fade of a quarter of a second.
- The herd is drawn as instances whose pose is looked up by stride
  phase from a baked table. Sixty horses cost eight draw calls at
  most.
- The rider's seat follows the back. The hands stay within 3 cm of
  the reins' ends, and the reins run from the bit to the hands at
  every gait and when he grazes riderless.
- **Off the gait.** He stands with his weight shifting, his ears and
  tail alive, and turns his head to a sound. He grazes, drinks,
  rears, bucks while he is being broken, jumps by himself what is
  under a metre, shies and bolts. He can be patted.

*Check:* the triangle and draw-call counts are read by a test. The
reviewers judge him still on the turntable and moving in a walk-past
clip, at 2 m, 20 m and 80 m, and cannot name what makes him a toy.
Thirty seconds of him standing, beside film of a standing horse,
draws no fault.

### 7.3 One wind

One function of place and time, written once and emitted for both
the processor and the shaders, so they cannot differ.

- A direction that turns slowly, a base strength, and a gust front:
  a band about 60 m deep that travels downwind at about 9 m/s.
- Readers: grass, trees, cloth, mane, smoke, rain, dust, the eagle,
  the wind's sound, and scent.

*Check:* a test samples a hundred points and times on both sides and
finds each pair within 0.01 m/s plus one part in a thousand. A clip
shows one gust cross grass, a mane and smoke in order.

### 7.4 The pressure field

One field over sheep and horses alike. Riders, wolves and the storm
are sources.

- **Only a noticed source presses.** An animal that has not noticed
  a source (7.6) feels nothing from it. That is how a herd is
  stalked through tall grass, and why a wolf lying still moves no
  sheep until he shows.
- Each animal has a distance at which a noticed rider starts to
  move it: sheep 9 m, a mare with a foal 14 m, a wild horse 30 m. It
  grows by an eighth for each metre a second the source is moving.
  Other sources reach farther: a wolf two and a half times as far,
  the storm four times. Several sources add as pushes, each away
  from its source.
- The shoulder decides the way. A source behind the shoulder sends
  the animal forward. A source ahead of it turns the animal away.
- Flocking: keep within 6 m of neighbours, no closer than 1.2 m, and
  lean toward their heading. The lead animal counts double.
- Panic: a source closing faster than 7 m/s inside half the distance
  scatters them for five seconds. They settle three seconds after
  the pressure falls.
- **A gate** is a line with a width and a facing. An animal is
  counted once, by its id, when it crosses the line the right way,
  and uncounted if it crosses back. Each counted animal is marked
  calm or panicked as it crossed.

*Check:* four seeded tests, ten runs each.

1. A rider at a walk 6 m behind twelve sheep drives them 40 m, and
   no sheep strays more than 6 m from the line.
2. The same rider at a gallop scatters them wider than 15 m.
3. A wolf lying 20 m off, unnoticed, moves nothing. When he stands,
   one sheep and no more than two break from the flock.
4. A rider on foot, crouched in tall grass with the wind blowing
   from the herd to him, reaches 15 m from a wild horse before it
   moves. Standing in the open, he moves it at 30 m.

### 7.5 Stances

A stance is data: its strikes, its guard, its own move, how it
moves, and the kind it is strong against.

**No new meter.** V1 already gives every hit a force, and treats a
force of 0.7 or more as heavy: a heavy hit breaks a windup and
knocks a small enemy down (`src/game/ai/common.ts:485-512`). A
stance's strikes are heavy against its own kind and light against
the rest. That is the whole of "strong against". V1's rules for
elites and bosses stand: a boss is not staggered. Against a boss, a
strong stance does a quarter more damage and nothing else.

**A kind belongs to what an enemy is doing,** not to the enemy. Each
attack and each waiting pose in `src/game/ai/` is tagged with one of
ten kinds, the ten the plan's table names, and the body shows it
with no icon. A boss changes kind with its phase. For the first
four, in this order of precedence:

1. *Charge:* anything in a rush, a leap or a run at you.
2. *Blade:* an armed man, or one of the armed dead, squared up.
3. *Pack:* any beast inside 3 m that is not rushing.
4. *Many, small:* any beast beyond 3 m that is not rushing.

So the same wolves ask for Herder's while they can still be held
off, and for Whirlwind once they are round you. That is the two good
answers the plan asks every fight to have.

The first four, built and proven before any other:

| Stance    | Strikes              | Guard                   | Strong against |
|-----------|----------------------|-------------------------|----------------|
| Falcon's  | Quick cuts, one foe  | Parry, then a riposte   | Blade          |
| Whirlwind | Wide arcs, hit three | A turning step aside    | Pack           |
| Impaler's | A long thrust        | Set the spear to a rush | Charge         |
| Herder's  | Sweeps that push     | A step back             | Many, small    |

- Each stance's own move is V1's skill of the same name, unchanged
  except where the plan says the guard is new.
- Falcon's: a guard pressed within 0.18 s before the blow lands is
  a parry, and the riposte follows it.
- Impaler's: holding guard sets the spear. A rushing enemy inside a
  30 degree cone takes a heavy hit and is stopped.
- Herder's: each sweep pushes what it hits back 2.5 m.
- Under the thumb: a tap on the weapon badge is the weapon's other
  stance. A hold opens the weapon wheel.
- The other six stances are written only if these four pass gate 2,
  one weapon at a time, in the orders that name them. Until then
  each of those weapons keeps V1's two skills as plain moves.

A switch turns every lesson prompt off. The reviewers play gate 2,
and every later proof of a stance, with it off.

*Check:* a test puts each stance a weapon has against each kind
built so far, and finds heavy hits on its own kind only. It is run
for the sabre and the spear here, and again for each weapon that
gains stances. Then gate 2.

### 7.6 Noticing

One service answers how far any creature has noticed any other, from
0 to 1, from distance, cover, wind, noise and light. At 1 it has
noticed.

- Cover: grass taller than the body hides it. Standing or riding
  shows above it.
- Scent: when the wind blows from a wolf toward a flock, the flock
  scents him at 1.6 times the still-air distance. When it blows from
  the flock toward the wolf, at 0.6 times.
- Noise by gait. Sight at night is 0.7 of the day's.
- Readers: every animal's and enemy's mind, the pressure field, the
  horse's ears and head (they turn to the strongest threat within
  40 m), the herd's alarm, the sound cues, and the few marks on the
  screen.

*Check:* a test walks a wolf toward a flock twice over the same
ground, once with the wind from him to them and once the other way,
and finds the flock alarmed at a greater distance the first time. A
second test finds the horse's ears turned to a wolf before any mark
for it is on the screen.

### 7.7 The camp and its moves

- **A site** is a layout: places for the yurts, the corral, the
  fire, the board, the ribbon pole and each trader. The game has
  one current site. Rest, the board, the pole, the shops, the
  elder's yurt, every quest mark that points at the camp, and where
  the player wakes after falling all read the current site. V1 fixes
  each of these to the river camp (`src/play/director.ts:158-160`,
  `src/play/game.ts:822-824`); none may stay fixed.
- **A yurt** is a kit: lattice walls, roof ring, poles, felts, door.
  It is struck in five steps and pitched in five, each step shown.
- **A move** is a route drawn once as a line, with loads, herds and
  people on it. Loads travel as a string of camels at a walk. Herds
  are driven through the pressure field. People walk or ride. The
  other riders hold the flanks the player leaves.
- **What is kept.** Each household, each load and each named animal
  has an id. The save keeps, for each load: dry, wet or lost; for
  each herd: which animals arrived. A move's state is its own blob
  in the save: which move, how far along its route, and each id's
  state. It is kept when the world stamp changes. A load in mid-move
  follows `docs/SAVES.md`: the player wakes on foot beside the lead
  camel, his horse beside him, and the column is where it was.
- **A load that fords the river is wet.** A load that takes the
  bridge is dry, and the bridge takes one camel at a time.
- **What can be lost, and how.** Nothing is lost by luck. An animal
  that scatters has left the route, and can be gathered back. It is
  lost for good by one of three things, each with a sign before it:
  it panics within six metres of a brink; it is left more than
  eighty metres behind the last rider; or, in the storm, it has not
  been gathered when the camp reaches the river. A load is lost only
  if it is not roped when the camp leaves.
- **A brink** is ground that falls more than three metres within six
  metres of the route. The move up has one: forty-four metres of
  the Coiling Dragon Climb round its second hairpin, from (79, -125)
  to (84, -151). Order 0.5 maps any other.
- **What reads it.** At the feast, the household whose flock came up
  whole or short says so. At the parley, the mares are offered by
  name. A lost load is a yurt that stands without its felt or its
  door at the next site.

*Check:* order 3.5. One yurt is moved across the river twice from
the same save, once by the bridge and once by the ford. After a save
and a reload at the far end, the first has a dry load and the second
a wet one, and a save made in mid-river resumes there. Two more
replays from that save show one sheep scattered and gathered back,
and one left behind and lost.

### 7.8 The run

The herd at a full run uses 7.1, 7.2 and 7.4 and adds three things:
a camera that pulls wide enough to show the herd's shape, one dust
system for the whole herd, and a layer of hoof thunder that grows
with the count.

*Check:* a scripted rider turns the herd once through the pressure
field on the Running Ground, for ten minutes, with the game's own
camera, bodies and dust. After the first sixty seconds, no one
second of the ten minutes holds fewer than thirty frames. The figure
is filed as proxy or device (section 6), and as a first figure until
it has been taken with the finished body and motion.

### 7.9 The clock

V1's sky clock (`src/world/sky.ts`) is the one clock. The people's
days, the herd's pasture, the board's day, the shadow puzzles and
the story's dusk, night and sunrise read it and keep no time of
their own. V1's clock knows the hour and not the day, so it gains a
day number, which the save keeps with the hour. A load puts back the
saved day and hour exactly. Only play, a rest, and a story's jump to
dusk or to night move the clock, and only forward. The board, the
rivals' times and what a call leaves behind read the day number.

*Check:* a test sets the hour and finds each reader in the state
that hour asks for; a rest past midnight, saved and loaded, gives
the next day's board; and loading one save twice gives the same day
and the same board both times.

### 7.10 The fighting body

The player, the riders, the men in red and the armed dead are V1's
one human (`src/actors/humanoid.ts`) with one set of guards, hits
and falls, read from the same data.

**Its motion is made new,** by the route the reviewers choose for
people (3.4a), from free and openly licensed motion or from film:

- On foot, for each stance: its strikes, its guard, its move, and
  how it stands and steps. A dodge and a jump. Three hits (a flinch,
  a stagger, a knock-down) and getting up. A death.
- In the saddle: the seat at each gait; a strike to each side; the
  lance couched; the bow drawn ahead and behind; the javelin thrown;
  being thrown; mounting at a stand and on the run.
- At rest: standing, walking, running, talking, sitting, working.
- Between: a start, a stop, a turn on the spot, a step up and down,
  and a blend between any two motions. Nothing pops.
- The face: a blink, eyes that go to who is speaking, brows, and a
  mouth that moves when he speaks. Hair and coat take the wind.
- The other things the hands do: getting down and swinging up, the
  snatch from the saddle, casting the eagle, the horn, the whistle,
  staying low, climbing, striking and pitching a yurt, eating and
  drinking, a greeting and three more gestures.

**A blow has weight.** A heavy hit holds the picture for a moment,
moves the body it lands on, and shakes the camera. V1's numbers
(`src/play/combat.ts:203,349`) are the start, tuned in
`docs/FEEL.md` beside the references. A setting turns the shake
off.

The sabre and the spear come first (3.4a). The bow, the axe and the
javelin get theirs in the order that puts each in the hand, whether
or not they get stances.

*Check:* a test plays guard, stagger and fall on the player, a
raider and a wight and finds the same poses and timings. Each motion
is on the motion board (1.6) with its planted feet inside 2 cm, and
the first frame of a strike shows inside a tenth of a second of the
press.

### 7.11 The mounted body

Mounted, the horse has a shape as long as he is, that turns with
him, and he looks ahead for footing, fences and brinks.

**The pass.** Fighting in the saddle is P4's table. The force of a
blow is the speed of the pass, each weapon has the pass it wants,
and a miss costs the turning circle. A hard blow can throw either
rider. The enemies answer as P4 says: wolves at the hocks, the men
in red on a line of their own, stone as a wall to ride outside of,
the Host beside you, the giant to pass under, and the Khan all of
it at once.

*Check:* the stuck scan, mounted, finds no trap on any rail, cart or
stone. A test rides him through a gap three metres wide and finds
him refused by one of 1.2 m. A test rides each weapon's pass at each
gait past a post and finds the force rising with speed, highest for
the lance head on at a gallop.

### 7.12 Files

Three lines, each with a script that can be run again: a Blender
script to a GLB to the turntable; motion clips to the gait model's
pose tables; sound to compressed files.

*Check:* a gate check fails if any file under `public/` that was not
made by a script in this repo has no line in `docs/CREDITS.md`. And
a test loads one body, one gait and one sound that came through
these lines, and finds each in use in the game.

### 7.13 Saves

Saves follow `docs/SAVES.md`. No save moves backwards.

- Each ship lane keeps a set of save fixtures from its build, one at
  the start of every chapter and one in the middle of every new kind
  of step. These are real saves, made by playing.
- A chapter put into the chain later is marked done for a save that
  is already past it, and its story is written in the journal. A
  reward the save already holds is not given again. Where a later
  beat reads what that chapter would have set, the save is given the
  outcome of a clean run: all twelve mares home, every load dry.
- When the chain's order changes, a save keeps every chapter it has
  finished and everything it holds. Its chapter in hand becomes the
  first one it has not finished in the new order, at that chapter's
  first step; if that was already its chapter in hand, its step is
  kept. So a V1 save in the middle of the bow chapter, with no horse
  yet, wakes at the start of the horse chapter with its bow.
- A *door fixture* is a different thing: a restore for review only,
  which sets the step, the place, mounted or on foot, the hour and
  the enemies, so that a fight inside the barrow or in the saddle
  can be begun at its door. A player's save cannot do that
  (`docs/SAVES.md`), and the game's own menus never offer one. On
  the control it is set from outside, with V1's `?hour`, its
  `debugStep` and writes through `window.__game`. A swarm run never
  uses one.

*Check:* every fixture ever kept loads in the current build, and a
bot plays on from it to the end.

### 7.14 New kinds of step

*Drive:* a named set of animals, a gate, and a count that passes.
*Move:* a camp move and what it keeps. *Climb:* a place reached by
marked ledges. Each obeys rule 6 of section 4.

*Check:* for each kind, a test fails the step and finds the world
as it was at the beat's start, and passes it and finds it paid once.

### 7.15 The enemies' bodies

V1 draws every enemy from a few shapes made in code. Each is remade
as a body of its own, by 7.2's method: a low mesh, a skeleton, three
levels of detail.

- **Ten bodies:** the wolf, the boar, the leopard, the man in red,
  the stone warrior, the rider of the Host, the wight, the Storm
  Walker, the Guardian and the Khan. V1 has thirty-five kinds of
  enemy among them (`src/game/data/enemies.ts`). A kind inside a
  body (a yearling, a hunter, a gilded wight) differs in size, coat,
  gear and marks, enough to be told at 20 m.
- **Budget, to start:** 8,000, 2,500 and 600 triangles at the
  horse's three distances; a boss up to 14,000 near.
- **Motion:** four-footed beasts run on the gait model (7.1) with
  tables of their own. Men and the armed dead use the fighting body
  (7.10). Each has a way of standing that shows its kind (7.5), a
  windup for every attack that shows above the grass, three hits and
  a death.
- **One thing only it does.** Every rare, elite and boss has one,
  written as a line in the inventory before it is built.
- **Riders.** A man in red or a rider of the Host who rides, rides
  the one horse (7.2) and can be unhorsed.

*Check:* for each body, a turntable and a walk-past (1.6) and a
board of its windups. Both reviewers, shown every kind in black
silhouette at 20 m, tell each from the others; and shown a clip cut
before the blow lands, say what was coming.

### 7.16 The hands

The plan gives five things under the right thumb. Everything else
the story asks of the hands has one place too, on a phone, on keys
and on a pad.

| What you do          | Phone                         | Keys    | Pad   |
|----------------------|-------------------------------|---------|-------|
| Strike               | Arc, the largest              | Mouse L | RT    |
| The weapon's move    | Arc                           | 1       | RB    |
| Guard, or draw a bow | Arc; hold strike and drag     | Mouse R | LT    |
| Dodge; stay low      | Arc: tap; hold                | Ctrl; C | B     |
| Jump                 | Arc, on foot                  | Space   | A     |
| Burst                | Arc, in the saddle            | Shift   | A     |
| Ease; get down       | Arc: tap; hold at a stand     | Ctrl    | B     |
| Whistle              | Arc in the saddle; the prompt | R       | Down  |
| Stance; weapon wheel | Badge: tap; hold              | Q       | Y     |
| What the world asks  | The prompt, above the arc     | E       | X     |
| Mend                 | Flask by the badge, when hurt | H       | Left  |
| Cast the eagle       | Her badge: tap; hold to mark  | F       | Up    |
| A gesture            | Tap a rider's name; hold      | G       | Right |
| Next enemy           | Flick the looking thumb       | Tab     | RS    |
| Map, bag, song       | One button, top corner        | M, B, J | View  |
| Pause                | The same button, held         | Esc     | Menu  |

- **The prompt** shows one thing at a time, the nearest in view, and
  names it: talk, pick up, snatch, mount, get down, climb, open,
  strike the yurt, blow the horn, and whistle when he is out of
  reach.
- On foot the stick at its edge is a run. The rider's breath shows
  when he spends it, as the horse's wind does.
- V1's keys are kept wherever V1 had the verb
  (`src/core/input.ts`). V1 has no pad; V2 does.
- These are places to start from. The reviewers settle them at
  gates 1 and 3.

*Check:* a replay does every line of the table on a phone, on keys
and on a pad. Both reviewers, by hand on a phone, get down, fight,
mend, whistle and swing up again, and neither reports hunting for a
button.

### 7.17 Water, falls and slopes

- **Water.** To the knee, wading slows you. To the chest it slows
  you more, and you cannot fight. Deeper, rider and horse swim: he
  swims with you on his back at a walk's pace, and on foot you swim
  at half a walk. Nobody drowns, and nobody walks on the bed. This
  takes the place of V1's rescue from deep water (A15).
- **Falls.** On foot, a drop of more than three metres ends in a
  roll and costs health, and one of more than eight wakes you at the
  fire. He will not go over a brink.
- **Slopes.** On foot, ground too steep to stand on slides you down
  it. He refuses it.

*Check:* a bot crosses the river below the bridge and goes into the
lake, mounted and on foot, and is never standing on the bed where
the water is over its chest. A test drop and a test slide end as
above.

### 7.18 The first load

V1 is 5.9 MB and loads no files. V2 adds bodies, motion and sound,
so it has a budget, measured on the proxy phone over a line slowed
to 10 megabits a second. These are starting figures.

- The title inside five seconds, and riding inside twenty.
- What the opening needs is under 25 MB. Each later act loads
  behind play, and no load holds the game for more than a quarter of
  a second.
- Page memory stays under 1,200 MB (Jake, 2026-12-13: an iPhone 13
  allows about 1.5 GB a tab and an iPhone 17 Pro about 2 GB; it was
  600 MB).
- A minute in the background returns to play, and a lost drawing
  context is rebuilt without a reload.

*Check:* a machine in the gate measures each, from order 1.10a on.

## 8. The judges

Three briefs. Each reviewer is a fresh session that sees only the
build, the reference pack and the brief for the job in hand.

**The acceptance brief** asks whether a bar is met.

```
You are reviewing a game build against reference footage. You were
not told what the builders think of it.

For each bar on the page you are shown our capture beside a
reference, matched for subject, distance and speed.

1. Say whether you can judge this bar from what you have. If you
   cannot (sound, touch), answer "cannot judge" for this bar and go
   on to the next.
2. Name every fault in ours that a player would notice: where, when
   (frame or second), and what it costs the player.
3. Answer one question: what makes ours the smaller thing? If the
   only differences left are taste or style, say "taste only".
4. Where the page gives you a job, do it by hand at 402 by 874 with
   real input, from an approach of your own choosing. Say what you
   tried, what you understood, and what you wanted to do again.

Do not give scores. Do not say how to fix anything. Do not be kind.
The painted style is deliberate; judge finish, weight and life.
```

**The choosing brief** picks between candidates and accepts nothing.

```
You are shown several unnamed versions of one thing from this game,
beside reference footage. Rank them from best to worst as a player
would meet them. For each, name its worst fault in one line. Do not
give scores and do not say how to fix anything.
```

The winner is the candidate with the lowest sum of the two ranks. On
a tie, the one with fewer faults named; still tied, the one that
costs less to draw. Winning a choice meets no bar.

**The words brief** reads a chapter's lines.

```
Here are the lines of the first version of this game, and a batch
of new lines for it. List every new line that does not sound like
the same writer: too long, too modern, too explaining, or a thing a
herder would not say. List every old line the new ones have made
untrue. Do not rewrite them.
```

**The controls,** on every acceptance page. The instrument lane
designs them; the gate-prep lane only assembles the page, from files
whose names give nothing away. The key is kept by the lead.

- one pair that is the same footage twice;
- one pair with a planted fault. The fault is planted in the game,
  not in the picture: the same seeded capture is taken twice, once
  with one known thing wrong, set from outside through
  `window.__game` (the horse sunk 5 cm, a hoof's plant moved 6 cm
  along its stride, a shadow off). Film is never altered;
- one approach or view the reviewer chooses for themselves. On a
  page of stills, that is one camera of the reviewer's own choosing.

A reviewer who finds a difference in the identical pair, or misses
the planted fault, has shown that this comparison does not work.
Change the comparison (the view, the distance, the speed, the
reference) and run it again with a fresh reviewer. Two changes at
most for one bar in one gate; after that the bar is filed as "cannot
be compared", with the reason.

**A bar is met** when its machines pass and both reviewers answer
"taste only". If one names faults and the other does not, it is not
met, and the faults are the next round's work. Every bar is filed
as one of these:

- *met*, and frozen as a reference;
- *short*, with its reference beside it and what is missing;
- *one model only*: met, but by two Opus reviewers. It is not frozen
  as a reference, and is put again to Codex at the next gate;
- *cannot be compared*, with the reason. It is tried again at the
  next gate with a new comparison;
- *unheard* or *unfelt*: only a person can judge it, and it carries
  the best measure a machine has.

The last gate has no next one. A bar still *one model only* or
*cannot be compared* there keeps that word in the final ledger.

**What is filed.** For every review, in `docs/look/gates/`: the
page, the key to its controls, each reviewer's answer as given, and
which model gave it.

## 9. Orders

Each order names its lane, what to read, what to do, the check that
ends it, and what to fall back to. "7.4" means section 7.4 of this
book; "P4" means section 4 of the plan; "A5" means item 5 of the
plan's appendix A. Orders run in order unless one says "beside".
Lanes that do not touch the same files may run side by side.

A chapter's order that names no check of its own is done when a bot
plays every beat section 10 gives it, its fixtures load and play on,
no beat plays a pose of V1's, and its set piece, if it has one, has
a clip that passes 1.9's check.

### Stage 0: the instrument

**0.1 State and control** (lead). *Do:* tag `v1-control`; run
`tools/bot/snapshot.sh v1-control` and copy `tools/bot/out/dist` to
`.control/dist`; add that tag as a git worktree at `.control/src`; add
`.control/` to `.gitignore`; make the five files and the folder of
section 2; put the plan's appendix B into `docs/LEDGER.md`, one line a
bar. *Done when:* the tag exists, `.control/dist/index.html` and
`.control/dist/bot/bot.js` exist, and `docs/STATE.md` names 0.1a.

**0.1a The tools run on this machine** (chores). V1's tools were
written on another machine. `tools/bot/run-webkit.mjs:18` loads
Playwright from a folder that is not here, and `tools/shot.sh`,
`shots.sh`, `poses.sh` and `play.sh` write to a scratch folder that
is not here. *Do:* add `playwright-core` to the project and load it
by name; send the four scripts' output to `shots/`, which git
already ignores. *Done when:* a ten-second WebKit run, and one still
from `tools/shot.sh`, each leave a file inside this repo.

**0.2 The reference pack** (refs). *Read:* section 6. *Do:* gather
stills and clips for every bar a picture can show (the rows of the
plan's appendix B judged by a pair), by section 6's checklist, with
the index. *Done when:* the index lists at least
three kept references for each such bar, each with its source,
subject, distance and gait or speed.

**0.3 The comparison page and its controls** (instrument). *Read:* P11
"Who judges"; section 8. *Do:* a local page that shows two clips or
stills side by side, unnamed, matched in size and speed. A tool that
plants a fault, as section 8 says. The first comparison: V1's horse at a
walk beside film. Run it with both reviewers. *Done when:* the filed
answers show that each reviewer found no difference in the identical
pair, found the planted fault, and judged one view of their own
choosing. *If stuck:* change the comparison, as section 8 allows; if the
walk cannot be compared at all, say so in the ledger and go on.

**0.4 The briefs and the ledger** (instrument). *Do:* save section
8's three briefs under `docs/look/`. For each line of the ledger,
name its machine, its comparison and its references. *Done when:*
every line names at least one way to be judged, or reads unheard or
unfelt.

**0.4a The inventory** (instrument). *Read:* all of `src/`; section
10. *Do:* a script that lists everything V1 has, from its own code
and data, not from four folders: every kind of enemy; every person;
every animal, the deer, ibex, marmots, small birds and herons among
them; every plant, prop and building; every weather and effect;
every weapon and thing worn, with its icon; every skill; every
chapter, side quest, happening, bounty, race, medal and rank; every
named place; every screen and setting; every sound; every button;
and every motion a body plays. A second part lists what V2 adds:
every motion a beat of section 10 asks for, and every thing this
book orders that V1 never had. It writes `docs/INVENTORY.md`, a line
a thing. Beside each line goes the order that remakes or builds it;
or "kept", with the reason; or "retired", with what takes its place.
*Done when:* the count of each kind equals the count in V1's code
(thirty-five enemies, thirteen people, forty-three places, thirteen
side quests and a hundred and two items among them), and no line is
without one of the three. A line that no order covers is given to
the stage whose chapters first use it.

**0.5 The ground and the map** (instrument). *Read:*
`src/world/layout.ts`; section 6, "Places". *Do:* a script that
samples height, slope and water under every place in section 6, the
line of sight from the road camp's edge to the ford, and the three
routes: the opening (start, ford, fold, corral), the move up (river
camp, crossroads, Coiling Dragon, high camp) and the move down (high
camp, crossroads, bridge or ford, road camp). Then one drawing of
the valley with all of it on, and the three households. Dry means
water under 5 cm. In view means that a straight line from eye
height, 1.7 m, clears the ground at every metre. A site that fails
shifts a metre at a time toward the nearest point of its road.
*Done when:* `docs/look/sites.md` has a line for each place; each new
camp's ground is dry, with less than eight metres of fall for its
pad to level, or has been shifted; the ford is wet between dry
banks; the far-bank rider stands within two metres of water and in
view from the start; the sightline is clear; and the map is filed.

**0.6 The look cameras** (instrument). *Read:* the graphics bible,
section 11. *Do:* the corner's camera file from section 6. Shoot V1
from all forty-five and at the four hours. The Codex worker makes
a target for the first camera of each anchor. The look lane writes
two pages that say what the hand is (the edges, the palette at each
hour, how far detail goes at 2 m and at 2 km), and the reviewers
choose one. *Done when:* sixty frames, five targets, the
first board of target over capture, and the hand page are filed.

**0.7 The frame log** (feel). *Do:* the build keeps its last ten
minutes of frame times and shows them on a page, with the build's
commit. *Done when:* a machine under `tools/gate/` opens the page in
a browser and finds the commit and a frame count above zero. V1's
tests run in node and cannot.

**0.8 V1's feel numbers** (feel). *Do:* scripts that measure, on the
control: the speed and stride of each gait, the turning circle at
each gait, the stopping distance, the time to a gallop, the camera's
distance and field of view at each gait, and the time from input to
first motion. *Done when:* each is in `docs/FEEL.md` with its unit
and its script, and three runs of each agree within one part in
twenty.

**0.9 V1 against the references** (gate-prep, then reviewers). *Do:*
shoot V1 for every bar a picture can show, matched to its reference
in subject, distance and gait, with the two controls; then the
acceptance brief on each. *Done when:* every such row of the ledger
has a filed page with both answers and its controls passed, or reads
"V1 has none". The faults they name
on the corner's ground are the corner's work list.

**0.10 Ship 0** (ship). The link shows V1 with the frame log, and
the page's commit matches. Push.

### Stage 1: the machines

*Read first:* `tools/bot/`, `tools/media/`, `tests/`, `NEXT.md`
section 3; section 5.

**1.1 The gate** (machines). *Do:* `pnpm gate` runs the type check, the
tests and the build, then every machine that exists, prints one line a
check, and exits with a failure as section 5 says; `--control` points it
at `.control/dist`. The swarm is not in it. *Done when:* a test gives it
one check that should fail and is listed, one that should fail and is
not, and one listed that passes, and it answers pass, fail, fail.

**1.2 The stuck scan** (machines). *Do:* from every two metres of
ground a player can reach, mounted and on foot, try to leave. A
place is a trap if no direction gains two metres in four seconds.
It runs without a browser, on the game's source; for the control,
on `.control/src`. *Done when:* it calls a pen built for the test a
trap and open ground free; and what it lists on the control is
filed in `docs/FEEL.md` as A5's places, which the plan left to be
confirmed.

**1.3 The lens assert** (machines). *Do:* each frame of a test
build, the lens is inside no rock, animal, building or body. In
first person the player's own body is left out; mounted, nothing is.
*Done when:* it is clean on a clear ride, on drawing the bow and the
javelin on foot, and on getting down beside a wall; and it fails on
a lens pushed into a rock for the test. On the control, where it
is put in from outside, it fails in a talk under cover, as A6 says.

**1.4 The swarm** (machines). *Read:* `tools/bot/run.mjs`; section
5. *Do:* the swarm as section 5 defines it, in its three sizes, with
one summary file. *Done when:* a quick swarm on the control ends
with five summaries in five folders; a run started with the skip
flag is counted as failed; and the time one run takes, and how many
can run at once, are in `docs/FEEL.md`.

**1.5 The noticing recorder** (machines). *Do:* on a recorded ride,
log each thing a rider could notice (a find, a creature, a call, a
view) and the seconds between them. *Done when:* on a ride up the
River Road on the control it lists what it saw, and three things
placed for the test are each in the list.

**1.6 The turntable and the motion boards** (machines). *Do:* a
page that turns any body at 2 m, 20 m and 80 m and walks it past at
each. A tool that cuts a motion into a strip of frames and gives, in
centimetres, how far each planted foot slides. *Done when:* a test
clip with a foot slid 6 cm on purpose measures between 5 and 7, and
V1's horse has both pages.

**1.7 Replay** (machines). *Read:* `src/core/input.ts`;
`tools/media/README.md`. *Do:* record real input and play it back
under `?media`. *Done when:* a recorded ride of a minute, played
back three times, is within half a metre of the first run at every
second and raises the same events in the same order.

**1.8 Fixtures** (machines). *Read:* `docs/SAVES.md`; 7.13. *Do:* a door
fixture for every fight and every set piece, and the first save
fixtures, made on the control. The list of fixtures names, for each, its
ground, the actors that must be there (enemies for a fight, the herd for
the wild herd) and the event that proves it. *Done when:* the first
frame of each door fixture is on its own ground with its actors there
and the player in control; and each save fixture loads.

**1.9 The clips** (machines). *Do:* a list of set pieces, each with
its save and the event that proves it happened; a ten-second
portrait clip of each, cut at every ship. The list starts with
V1's five. *Done when:* each clip is ten seconds long and its event
fired while it was shot.

**1.10 The listening page** (machines). *Do:* every sound in the
game, by name, playable. *Done when:* a test plays each entry and
finds it not silent.

**1.10a The first load** (machines). *Read:* 7.18. *Do:* the
machine that measures 7.18's four figures. *Done when:* V1's
figures are in `docs/FEEL.md`, and the gate fails a build that
breaks the budget.

**1.11 A probe for each fault** (machines). *Do:* one check for
each item of appendix A that a machine can see.

| Item | The check                                              |
|------|--------------------------------------------------------|
| A1   | No death before level 3 in a quick swarm               |
| A3   | No enemy four levels over the chapter beside its route |
| A4   | The tracker points within 60 degrees of the way to go  |
| A5   | The stuck scan                                         |
| A6   | The lens assert, in a talk under cover                 |
| A8   | A setting makes right-click aim a toggle               |
| A9   | One press of Escape closes every open panel            |
| A10  | A coat that is bought is on the body                   |
| A12  | A loading screen is shown before the first frame       |
| A13  | The camera's shape equals the window's, at three sizes |
| A14  | A stray key leaves a phone's prompts as touch prompts  |
| A15  | Ten seconds still in the deep lake brings no rescue    |
| A16  | The wind's test (7.3)                                  |
| A17  | `?tier=phone` exists, and a phone is given it          |

A15's lake is the Lake of the Sleeping Sky, the valley's deepest
water: 2.8 m near (-186, -194). V1's rescue needs more than 1.56 m
(`src/play/unstuck.ts:157-160`), and the river is never that deep.
A2 and A7 are judged by the reviewers at gate 3, and A11 by a test
in order 5.6. *Done when:* each check has a test that makes it fail
and one that makes it pass.

**1.12 V1 fails by name** (lead). *Do:* commit the harness. Add that
commit as a git worktree at `.control/harness`. Run `pnpm gate
--control --record`, which writes `tools/gate/v1-red.json` with that
commit's id. Run `pnpm swarm quick --control --record`, which adds
each seed's end to it. Copy the file to `expected-red.json`. *Done
when:* every failing probe is one of 1.11's fourteen, and every
swarm run that failed is recorded with its cause: a timeout, a
death, a rescue. Check each against `NEXT.md` before calling a
machine wrong. A fault of V1's goes into the file as V1's and onto
the work list; the bot is not tuned until the fault goes away. Any
of the fourteen that V1 does not fail has a line in
`docs/DECISIONS.md` saying why.

**1.13 Ship 1** (ship).

### Stage 2: the corner

*Read first:* P3, P4, P8; sections 6 and 7; the faults filed in 0.9.

**2.1 The seven faults.** Seven orders, each done when its check in
1.11 passes on main and its line, if it had one, has left
`expected-red.json`.

- 2.1a A13, the stretched frame (fix-first). Then the ship lane
  shoots the media again.
- 2.1b A14, key names on a phone (fix-first).
- 2.1c A15, the rescue from water: fixed by swimming, in order
  2.2a.
- 2.1d A6, the talk camera (fix-first).
- 2.1e A5, the snags, with the mounted body of 7.11 (core-fix).
- 2.1f A16, one wind, by 7.3 (core-fix).
- 2.1g A17, the phone tier (core-fix).

**2.2 The ground of the corner, rough** (build). *Read:* section 6,
"Places". *Do:* cut the ford and its ramps; stand the fold's gate,
wings and pen; set tall grass where the wolf lies. Then pin the
cameras again and make every target again. *Done when:* a test finds
the water over the ford's ten metres no deeper than 0.35 m, a bot
walks a sheep's body from the start to the gate, and the stuck scan
is clean on the corner.

**2.2a Deep water** (build; horse for the motion). *Read:* 7.17.
*Do:* wading, swimming for rider and horse, the fall and the slide.
*Done when:* 7.17's check passes and the check for A15 passes.

**2.3 The job, rough** (build). *Read:* 7.4, 7.6, 7.14. *Do:* the
pressure field and noticing, as far as the corner needs; twelve sheep,
the mare, Marat and the wolf in V1's bodies; the drive as a step. The
mare is lent: the player can ride her and does not own a horse. Until
order 4.2 puts it into chapter 1, the job is reached by a door fixture
and V1's chain is untouched. *Done when:* 7.4's four tests pass, and a
seeded bot does the job from two different approaches with nine or more
through the gate, one sheep having broken away and been brought back.

**2.4 The gait model** (horse). *Read:* 7.1. *Do:* the module, with
V1's motion as its first pose table, and every reader moved onto its
events. *Done when:* 7.1's check passes.

**2.5 Line and gait** (build). *Read:* P4;
`src/actors/player.ts:394-402`, `src/core/input.ts:236-242`,
`src/actors/steed.ts:78-88`. *Do:* he holds the gallop with the
thumb relaxed and it costs nothing; his wind pays only for the
burst; ease brings him back one gait. The lent mare will not gallop.
*Done when:* replays show a gallop kept for thirty seconds while
steering with his wind unchanged, a burst that spends it, an ease
that drops one gait, and the mare never above a canter.

**2.6 The riding camera** (build). *Read:* P4, "The camera rides
with him"; `src/core/camera.ts`, `src/actors/player.ts:372,538`.
*Do:* as the plan says. *Done when:* over the corner's job the lens
assert is clean; and on a test horse that can gallop, with a rider
given a bow for the test, the horse's middle is in the lower third
of a portrait frame at every gait, the camera is on the outside of a
turn, and the view is over the shoulder when the bow is drawn.

**2.7 The horse's body** (horse). *Read:* 7.2, 7.12. *Do:* the body
twice, once by a Blender script and once in code, each far enough to
turn and to walk past. The reviewers choose. Then finish the winner
to 7.2. *Done when:* 7.2's counts pass, and the choice is filed. *If
stuck:* the better of the two as it stands; file it short.

**2.8 The bake-off** (horse; sourcing beside). *Read:* P3, "Where
his motion comes from"; section 6, "Video as motion capture". *Do:*
the walk by each of the five routes on the body from 2.7, as five
unnamed clips beside film. The reviewers choose. Before a route is
taken, the best two go through the same canter, turn and stop with
the rider up, judged from the riding camera beside film of a ridden
horse. Then the trot, the canter and the gallop, on both leads, by
the winning route. *Done
when:* each gait and lead has a clip and passes 7.1's check. *If
stuck:* gaits keyed in scripted Blender over Muybridge's plates.

**2.8a The horse off the gait** (horse). *Read:* 7.2. *Do:* him
standing, grazing, drinking, shying, jumping, and patted; the rear
and the buck come with the taming in 4.4. *Done when:* the standing
clip of 7.2's check is filed with both answers.

**2.9 The people and the animals** (look). *Do:* the rider, Marat,
the far-bank rider, the sheep and the wolf. *Done when:* each has a
turntable and a walk-past, and a clip in which the wolf's showing
and the mare's ears turning to him can both be seen.

**2.10 The ground, the grass, the water and the light** (look).
*Read:* P8; the graphics bible, section 11. *Do:* the corner by the
look loop, from the cameras pinned in 2.2: board, list of what the
target has that the frame lacks, fix, shoot again. Grass in clumps
that take the wind and are pressed by hooves. The Codex worker
writes each round's gap list. Once, make a quieter variant with the
busiest layer held down, replay the same breakaway in both, and have
each reviewer mark the first frame in which they can pick out the
ewe; keep the one that shows her sooner. *Done when:* the look
loop's clock stops (section 4), and the last board is filed.

**2.11 The sound of the corner** (sound; takes beside). *Read:* P8;
section 6. *Do:* each gait on each ground the corner has; water,
wind, sheep, the wolf; the dombra taking its beat from the gait
model's events; a seen twin for each warning. *Done when:* a test
finds each hoof sound within one frame of its footfall event and
each warning's twin on screen in the same frame, and the listening
page plays every one.

**2.11a The hands** (build; look). *Read:* 7.16; P5, "Thumbs";
`src/ui/hud.ts:73-89`, `src/core/input.ts`. *Do:* the table of
7.16 on a phone, on keys and on a pad: the arc, the badge, the
prompt, the flask. *Done when:* 7.16's check passes for every verb
the corner has, and the rest are placed and pass in the order that
brings each.

**2.12 The screen** (look). *Read:* P8, "The screen"; P5, "Thumbs".
*Do:* the quiet HUD and the five things under the right thumb; the
title; the loading screen. Three layouts of each; the reviewers
choose. *Done when:* a replay runs title, load, ride and one fight
in portrait, in landscape and on a desktop; on the open ride a test
finds two readouts and nothing in the middle third of the screen;
and the check for A12 passes.

**2.13 Gate 1** (instrument, gate-prep, reviewers, lead). *Read:*
P11, gate 1. *Do:* each round is one build of the whole corner, put
to the reviewers by the acceptance brief on every bar the corner can
show, with a full swarm and the control. Both reviewers also do the
job by hand from an approach they choose. The corner's bars are the
ledger's rows for the horse, the rider, the ground, the light
without the storm, the wind, the screens, the seen twins and
nothing wrong; and, as far as the corner shows them, the people,
the beasts and the hands. Between rounds, a bar that is not met
changes its approach: the faults named say what was wrong, and the
next round makes that part another way, named in
`docs/DECISIONS.md`. Five rounds at most. A part that has passed is
frozen at its commit, and a later round may not make it worse: if it
does, the frozen commit's version of that part is put back. *Done
when:* every bar the corner can show is filed in one of section 8's
states, and round five's build, or the round that met everything, is
on main.

**2.14 Ship 2** (ship).

### Stage 3: three encounters and a load test

**3.1 The load test** (build, then measure; beside). Starts when 2.3 and
2.7 are done. It measures on V1's ground and ships nothing, so it does
not wait for the corner to be frozen. *Read:* 7.8; section 6, "The size
of the run". *Do:* the run of 7.8 on V1's Sky Meadow, at the sizes
section 6 gives. *Done when:* the size, the cuts made to reach it, and
whether the figure is proxy or device are in `docs/FEEL.md`, marked as a
first figure to be taken again in 7.4.

**3.2 The flock** (build). *Read:* P4, "Herding" and "The pass". *Do:*
the corral's gate as a second gate, come at from the north; a mare
and her foal; one wolf that does attack, stopped with one pass.
*Done when:* a seeded bot brings the mare and foal through calm and
stops the wolf, and 7.14's check passes for a drive.

**3.3 The fighting body and its turns** (build). *Read:* 7.10; P5, "Fair
first"; `src/game/ai/common.ts:302`. *Do:* attack turns shared by every
group near the player; one attacker at a time below level 4; and the
camera on foot in a fight, which keeps you and what you fight in a
portrait frame and is inside nothing. *Done when:* 7.10's check passes,
and a test with two groups beside a level 3 player never finds two
attacks in the air.

**3.4 Four stances** (build). *Read:* 7.5; P5, "Stances";
`src/game/data/skills.ts`, `src/play/combat.ts`. *Do:* the first
four, and the kinds on the wolves, the leopards and the raiders.
*Done when:* 7.5's test passes, and a replay shows each guard doing
what the table says.

**3.4a The fighting motion, sabre and spear** (horse; sourcing
beside). *Read:* 7.10. *Do:* one strike and one walk by the best two
routes of the bake-off; the reviewers choose, and that choice holds
for all people. Then the fighting body's motion on foot for the four
stances, with its dodge, jump, hits and death. *Done when:* 7.10's
check passes for the sabre and the spear, and a clip of each stance
is put to the reviewers beside its reference by the acceptance
brief.

**3.5 The yurt** (build). *Read:* 7.7. *Do:* one yurt of one
household, a dozen animals and two riders, moved across the river
from the fold to the south bank, by the bridge or by the ford.
Until the camel is made (5.13a) the loads ride on V1's horses. *Done
when:* 7.7's check passes.

**3.6 The stolen mares, rough** (build). *Read:* section 10,
chapter 7. *Do:* its beats on V1's ground with V1's bodies. *Done
when:* a bot plays it from the horn to the mares' return.

**3.7 The bow, looked at ahead** (measure). *Do:* the bow from the
saddle on V1's Khan chase, in portrait, shot twice: with sound and
without. Neither clip marks the still moment. A third, for the
record only, does. *Done when:* both reviewers have said, from the
two unmarked clips, whether and how they found the beat.

**3.8 Gate 2** (instrument, gate-prep, reviewers, lead). *Read:* P11,
gate 2. *Do:* the reviewers play the three encounters by hand. Their
page gives each one's situation and nothing else: no stance is named,
nothing tells them to get down, and the lesson prompts are off (7.5).
Each of the plan's questions is put, and each is filed as one of three
answers: *carries over*, *rework* or *owed* (the phone). A half carries
over only when both reviewers answer its question yes, in their own
words. "The ground would not take a horse" is a yes; "a prompt told me"
is not. *Done when:* all are filed. A half filed as rework is held:
nothing in stage 4 that leans on it starts, while the screens, the
ground and the people go on. Each round after that changes the approach,
not the polish. If five rounds do not carry it over, that half goes
forward in its fallback, the ledger files the plan's promise for it as
short, and the build goes on.

- *Herding's fallback: the animals follow.* On a drive they string
  out behind the rider at a walk and nothing scatters them. A drive
  step passes on arrival and cannot be failed, and nothing is lost
  on a move. Every drive in section 10 keeps its place and words.
- *The stances' fallback: V1's fighting.* Weapons keep V1's skills
  at V1's levels. A beat that would show a stance gives V1's skill
  of that name, in V1's words. No enemy asks for a kind.

A fallback is an order of its own, done when a quick swarm plays
every chapter built so far.

**3.9 Ship 3** (ship).

### Stage 4: the opening, and the screens

*Read first:* P7, "The first fifteen minutes"; section 10, chapters
1 to 4; what gate 2 filed.

**4.1 The chain** (build). *Read:* section 4, rule 5; 7.13;
`src/game/data/quests-main.ts`, `src/game/data/spawns.ts`,
`tools/bot/bot.js`, `tests/data.test.ts`. *Do:* the horse before the
bow, in data. The horse now follows the wolves; the bow follows the
horse; the courier follows the bow. The bow's unlock moves from the
wolves' reward to the bow chapter. Levels follow section 6's rule,
so none falls along the chain. Every spawn and bot step keyed to
a chapter's step follows it. A save at any V1 step is carried by
7.13's rule. *Done when:* the data tests pass on the new order, a
quick swarm passes, and every fixture from the control loads and is
played to the end.

**4.1a The staging kit** (build). *Read:* section 4, rule 5;
`src/core/camera.ts:181`. *Do:* one kit every talk is staged with:
a few shots (two people, over a shoulder, wide), who stands where,
a skip, and a replay from the journal. And talk on the move: a line
said by a rider beside you, shown low on the screen for as long as
it takes to read and never under the thumbs. *Done when:* every
staged beat of chapters 1 to 4 skips and replays with the lens
assert clean, and a line said in the saddle can be read at a canter
on a phone.

**4.2 Chapter 1** (build; words). *Done when:* a bot plays its four
beats, and the reviewers' page for gate 3 can start at the start.

**4.3 Chapter 2** (build; words). Whirlwind is shown here.

**4.4 Chapter 3** (build; words). *Read:* P3, "Choosing him" and
"Keeping him"; A3, A4, A7. *Do:* three stallions; the whistle, by
which he comes over the ground and can be mounted as he passes; the
framed view at the Rim. *Done when:* its beats play, the checks for
A3 and A4 pass, and a clip shows him heard, then seen, then mounted
without stopping.

**4.5 Chapter 4** (build; words). *Read:* P4, "The pass". *Do:* the bow
from the saddle over the shoulder; the still moment as a bonus; the
reins dropped; the bow's motion on foot and in the saddle (7.10); and
the first-person view on foot made new, its arms, its bow and its
javelins, with an aim a thumb can hold. *Done when:* its beats play, and
a test finds a shot loosed in the suspension window scored higher than
one loosed outside it, and both landing where they were aimed.

**4.5a The pass** (build). *Read:* P4, "The pass"; 7.11. *Do:* the
pass as one system: force from speed, a strike to either side, a
miss that costs the turn, a fall for either rider. The sabre's pass
and the bow's are built here; each other weapon's in the order that
puts it in the hand. Wolves that come for the hocks. *Done when:*
7.11's test passes for the sabre and the bow, and a replay shows a
wolf at the hocks stopped by a pass on each side.

**4.6 The people** (look; sourcing beside). *Read:* P3, the last
lines of "Where his motion comes from". *Do:* Marat, Sarybai, Erbol
and Kozhakhmet, bodies and faces, and human motion by the best of
the routes that worked for the horse. *Done when:* each has a
turntable, a walk-past and a clip of him speaking, chest up, with
his coat and hair in the wind; the reviewers name no dead face; and
their choice of motion route is filed.

**4.6a The beasts and men of the opening** (look; horse for the
motion). *Read:* 7.15. *Do:* the wolf in its five kinds, the Grey
Mother and Kokzhal among them; the boar in its three; the man in red
on foot, as horse thief and as grave robber. *Done when:* 7.15's
check passes for each, and each rare has its one thing.

**4.6b Who you are** (look; build; words). *Do:* at the title the
player chooses one of two riders, a man or a woman, and one of four
faces. The save keeps it. Every line that names the rider has both
forms. *Done when:* the choice shows in every staged talk of
chapters 1 to 4, on the sheet and on the title, and survives a
reload.

**4.7 The screens** (look). *Read:* P8, "The screen". *Do:* the map and
minimap, the journal, the bag, the sheet for rider and horse, the shop
and the settings; the talk screen, a job offered and handed in, the
board, the race and kokpar screens, the screen after a fall; the stance
badge and the weapon wheel; names over heads and the numbers a blow
raises; and the desktop's own set, a target frame, a bar with its keys,
chat and a tracker. Also a pause screen; a page in the journal that
lists each verb once it has been learned, so a lesson can be read again;
a pin set on the map that shows in the world; and an icon of its own for
every one of the hundred and two items. All in portrait, in landscape
and on a desktop. Three layouts of each; the reviewers choose. *Done
when:* a replay opens, uses and closes every one on all three, and the
checks for A8, A9 and A10 pass.

**4.7a Settings, the pad and the save** (build). *Read:* 7.16;
`src/ui/menus.ts:546-555`; `docs/SAVES.md`. *Do:* four volumes
(music, sound, voices, the world); look speed for touch and for the
mouse; invert; button size; a left-handed layout; text size; shake
off; a shape beside every colour that carries meaning; keys that
can be changed; the pad, with its own glyphs; the four graphics
levels. The save keeps a second copy, and can be written to a file
and read back. *Done when:* chapter 1 replays on a pad, and again
with every option set the other way; and a save written to a file
loads in another browser.

**4.7b Photo mode** (build). *Do:* from the pause screen: a free
lens, the hour, the screen hidden, a picture saved. *Done when:* it
opens at a gallop and in a fight with the lens assert clean.

**4.8 The ground of the opening** (look). *Do:* nine cameras and a
golden set at the camp, the Wolf Meadows, the Coiling Dragon road,
the Rim and the Running Ground, each by the look loop. *Done when:*
each place's last board is filed.

**4.8a The layers every place shares** (look). *Read:* P8; the
graphics bible. *Do:* by the look loop, from the opening's cameras:
the sky and its clouds; the far steppe and the ranges, painted in
layers out to twenty kilometres; the trees; the rocks; the yurts and
what stands round them; night. The ordinary weathers, clear, breeze,
rain and morning mist, with wet ground after rain and cloud shadows
crossing the valley. Flowers, reeds and bushes. Prints of hoof and
foot in mud and on the snow line. *Done when:* each has its last board
filed, and a reviewer shown thirty frames taken at random along the
four roads finds no box, stripe or slab in any.

**4.9 Fair first** (build). *Read:* P5, "Fair first"; A1, A2. *Do:*
windups that show above the grass, grass that parts where a wolf
moves, a blow from behind heard first. *Done when:* A1's check
passes.

**4.9a What a blow looks like** (look). *Do:* dust and turf from hooves,
spray at the ford, breath in cold air, the mark of a hit on each kind of
body, an arrow in flight, a blade's path. Painted, like the rest. Each
later weapon and each of the ten moves gets its own in the look order of
the stage that brings it. *Done when:* a clip of each is filed by the
acceptance brief, and the phone tier holds its frame time with all of
them on screen.

**4.9b The sound and score of the opening** (sound; takes beside).
*Read:* P8, "The sound"; section 6. *Do:* each strike, guard and hit
of the sabre and the bow on each kind of body the opening has; the
voices of wolf and boar; steps on each ground; the camp by the hour;
the screens; and the score of the first act, taking its beat from
the gait. *Done when:* a test finds no event of the opening without
a sound, each warning's twin is on screen in the same frame, and
the listening page plays every one.

**4.10 Gate 3** (instrument, gate-prep, reviewers, lead). *Read:*
P11, gate 3. *Do:* each reviewer plays the first fifteen minutes
alone, by hand, from a new save, and files what they tried,
understood and wanted to do again; then the acceptance brief on the
opening's bars, A2 and A7 among them. *Done when:* both are filed,
and whatever was named as below the corner has been worked again, in
five rounds at most.

**4.11 Ship 4** (ship).

### Stage 5: a valley that calls

*Read first:* P6.

**5.1 The ten riders** (build; words). *Do:* ten riders with names and
horses, written by the words lane as one batch, who come and go by the
four roads, take the board's work, ride the races, sit at the fire,
answer a one-tap greeting, and hold a flank at a call. Each is the one
human in a coat and tack of his own, on the one horse in a coat and
marks of its own, and the ten can be told apart at 20 m. The player has
four gestures (a greeting, thanks, a point, a raised whip), and a rider
answers each. *Done when:* over one day of the clock a test finds each
of the ten somewhere the plan says, and at a call one within reach takes
the flank the player is not on.

**5.2 The chat** (build; words). *Do:* one fading line on a phone, a
panel on a desktop. A line is said only if it is true as it is said.
*Done when:* a test of every line's condition passes.

**5.3 The people's days** (build). *Read:* 7.9. *Do:* thirteen days
off the one clock, and what each does in a storm. *Done when:* 7.9's
check passes for all thirteen.

**5.3a The other nine people** (look). *Do:* bodies, faces and
walks for the nine people order 4.6 did not reach, and the motion
their days need: sitting, working, carrying, talking. *Done when:* each
has a turntable and a walk-past, and both reviewers, shown the
thirteen walks unnamed, match each to its face.

**5.4 The five calls** (build). *Read:* P6, "Calls". *Do:* each with
a sign seen or heard from three hundred metres, its own ask, and a
result the valley keeps for a day. *Done when:* a bot answers each
both well and badly and a test finds the result kept.

**5.4a V1's side quests** (build; words). *Read:*
`src/game/data/quests-side.ts`; the inventory. *Do:* each of the
thirteen by its line in the inventory: kept with its story and no
count to fill, folded into a call, the board or a find, or retired.
*Done when:* a bot plays every one that is kept, and every other
line names what took its place.

**5.5 The races** (build; data beside). *Do:* three routes, named
rivals, your own best as a ghost, rivals who better their times a little
each day; V1's medals stay, and win tack. *Done when:* a bot rides each,
the ghost of its run is there on the second ride, and a rival's time has
fallen after three days of the clock.

**5.6 Kokpar** (build). *Read:* P4, "Races, kokpar and the courier
ride"; A11. *Do:* the snatch at speed, the carry, the shoulder, the line
to the goal; a second match against a team that plays differently; and a
lost lamb picked up by the same snatch; V1's ranks stay, and win tack.
*Done when:* a bot wins both matches and snatches a lamb at a canter.

**5.7 The board** (data). *Do:* three jobs a day from a pool. *Done
when:* seven days of the clock give no day with fewer than three and
no job twice in a day.

**5.8 Your yurt and your name** (build; words). *Read:* P6. *Do:*
the bed, the chest, the rack, the wall; striking and pitching it;
the three names and what each opens. Until chapter 7 is built, the
yurt is raised when chapter 6 is done. *Done when:* each name is
given at its beat and opens what the plan says, and the yurt
survives a save and a reload.

**5.8a Inside the yurts** (look; build). *Read:* P6, "Your yurt";
`src/world/props.ts:319`. *Do:* V1's yurts are closed shells. Yours,
the elder's, the healer's and the smith's can be entered, with a
camera that works indoors; yours has its bed, chest, rack and wall,
and the wall shows every trophy V1 gives for a rare or a boss.
*Done when:* the lens assert is clean in each, and each trophy is on
the wall after a reload.

**5.9 Things to find** (build; data beside). *Read:* P6, "Finding
things". *Do:* every one of V1's finds given its meaning and at
least two ways to be found; the two new kinds. *Done when:* the
noticing recorder, on a ride of each road, finds no gap longer than
forty seconds.

**5.10 The song** (build; words). *Do:* the journal as Saule's song:
a verse a chapter, a line a deed, and the horse's firsts. *Done
when:* a test finds a verse for each chapter done and a line for
each deed in a played save.

**5.10a His firsts** (build; words). *Read:* P3, "What he learns".
*Do:* each of the seven firsts changes one thing he does, for good.
*Done when:* for each, a test finds that behaviour absent before its
chapter and present after it, and the song has its line.

**5.11 Tack** (build). *Read:* P3, "Dressing him". *Do:* three
slots. Each piece changes one number of the ride by no more than one
part in twenty, and changes the look. *Done when:* each piece shows
on the horse, and a test reads its one number.

**5.11a What you carry shows** (look). *Read:* `src/game/data/items.ts`;
A10. *Do:* a body for every weapon, coat, hat, boot and charm, as 5.11
does for tack: in the hand, on the back, on the saddle, on the rider. A
drop lies in the world as the thing it is, and is picked up by the
prompt or the snatch. *Done when:* a test finds a body for every thing
that can be held or worn, and a turntable of each kind is filed.

**5.12 Reward and falling** (build). *Read:* P6, "Levels and
reward". *Do:* the valley's other work pays; names coloured by
level; falling wakes you at the nearest fire with your horse. *Done
when:* a bot that only herds and races gains a level, and a fall
costs under a minute.

**5.12a Mending and gathering** (build; words). *Read:*
`src/game/data/items.ts:299-327`. *Do:* how a rider mends: V1's
kumis and food stay, drunk from the flask (7.16), and Apa Gulzhan
sells and makes them. Mares are milked at the camp. Herbs, berries
and feathers are picked from the saddle with the snatch, and she
makes draughts of them. *Done when:* a bot gathers five kinds at a
canter, her stock changes with what it brings, and a hurt rider
mends from the flask.

**5.13 The ground** (look). *Do:* the valley floor, the river camp,
the marsh, the shallows, the crossroads, the kokpar field and the
Sky Meadow, each with its nine cameras and golden set, by
the look loop; then a place check: the acceptance brief on each
place beside the frozen corner. *Done when:* each is filed as met or
short.

**5.13a The other animals** (look; horse for the motion). *Do:* the
camel, the foal, the lamb, the heron and the eagle, and V1's deer, ibex,
marmots and small birds, and the camp's dogs that Marat speaks of, each
a body of its own, the four-footed on the gait model. *Done when:* each
has a turntable and a walk-past or a flight, and a camel carries a load
at a walk with its feet inside 7.1's check.

**5.13b The sound and score of the valley** (sound; takes beside).
*Do:* the air of each place by the hour, river, marsh, meadow and
ridge; the people at their work; the races and kokpar; each call's
sign, heard from three hundred metres; the greetings, as voices if
section 6's measures pass; the score of the open valley. *Done
when:* as 4.9b, for the valley.

**5.14 Ship 5** (ship).

### Stage 6: the signs

*Read first:* P7; section 10, chapters 5 to 8; 7.7.

**6.1 Climbing** (build). *Read:* P5, "Climbing and puzzles"; 7.14.
*Do:* jump, pull up, edge along, on marked ledges only, with a
camera that keeps the climber and the next hold in a portrait
frame. *Done when:*
7.14's check passes for a climb, the stuck scan covers the ledges,
and a test finds no ledge that is not marked.

**6.1a The puzzles** (build). *Read:* P5, "Climbing and puzzles".
*Do:* the four kinds the plan names, each made of what the valley
has: the hour and its shadows at the stone circle, wind on the
crags, water in the cave behind the fall, and the stones in the
barrow. Each has something at its end worth the trouble. *Done
when:* a bot solves each, and each reviewer, cold, solves each
inside five minutes or says where they stuck.

**6.2 Chapter 5** (build; words). His first is on the ride.

**6.3 Chapter 6** (build; words). *Read:* P4, "The eagle". *Do:* the
climb; the leopards one at a time; Impaler's shown; the eagle as the
guide, in place of the arrow on the screen. *Done when:* a bot casts
her; the view from her height shows what is sought picked out
below; she stoops on what is marked; and the arrow is gone from the
screen once she is yours.

**6.4 The camp as sites** (build). *Read:* 7.7. *Do:* the current
site, and everything that reads it; the high camp's site. *Done
when:* a test moves the current site and finds rest, the board, the
pole, each shop, the elder and the waking place all at the new one,
and none at the old.

**6.4a The beasts and men of the signs** (look; horse for the
motion). *Read:* 7.15. *Do:* the leopard in its four kinds,
Smoke-on-the-Rocks and Ak Bars among them; the men in red who ride,
Shora and Karabas among them; the stone warrior in its four,
Moss-Beard and the Captain among them. *Done when:* 7.15's check
passes for each, and each rare has its one thing.

**6.4b Riders against riders** (build). *Read:* P4, "The pass";
7.11. *Do:* the men in red ride the one horse, meet the player's
line with a line of their own, and fight on foot when they are
unhorsed. The lance. *Done when:* a bot unhorses a raider with the
lance head on at a gallop, a raider's pass throws a player who rides
straight at it, and both are in a replay.

**6.5 Chapter 7** (build; words; look). *Read:* section 6, "Twelve
mares" and the leader. *Do:* the chapter in full, the red camp and its
opened mound, and the four changes to Karabas. One words session writes
his lines for this chapter and for chapter 13 in one batch, and the
reviewers read the two scenes back to back before either is voiced. It
joins the chain by 7.13. *Done when:* its beats play, a save holding his
bounty loads with it paid and closed, and every earlier fixture still
plays to the end.

**6.6 The move up** (build). *Read:* P7, "The two moves"; 7.7. *Do:*
built and proved from a door fixture set at the Captain's fall: the
whole camp from the river to the high camp, with the player on
point and the riders on the flanks; the crossroads; the brink of
7.7.
*Done when:* a bot rides it well and badly, the two saves differ in
which animals arrived, each plays on, and a save made half-way
resumes there.

**6.7 Chapter 8** (build; words). *Read:* 7.9. *Do:* the axe and its
motion (7.10); the puzzle of shadows off the one clock; the stone
warriors as walls to ride outside of, and the axe's slow pass; the
Captain on foot in the circle. It ends in the move of 6.6, and lands
whole with it.

**6.8 The axe's stances** (build). Only if gate 2 filed the four as
carrying over. Breaker's and Uran, by 7.5. Otherwise skip, and say
so in the ledger. *Done when:* 7.5's test passes for the axe, and
both reviewers, playing a fight built round the axe with the prompts
off, can each say when changing stance was worth it. If they cannot,
the pair is withdrawn and the axe keeps V1's two skills.

**6.9 The ground and the clips** (look). *Do:* the Snow Lotus valley,
the crags, the lake, the Field of Kings, the circle and the high camp by
the look loop, with a place check; and what moves in them, the stones as
they wake and the dust of the camp's column. The stones waking and the
move up join the list of set pieces. *Done when:* each place is filed,
and both clips pass 1.9's check.

**6.9a The sound and score of the signs** (sound; takes beside).
*Do:* the leopards; the stones waking; the men in red; the lance and
the axe; the camp on the move, its camels, loads and riders' calls;
the score of the second act. *Done when:* as 4.9b, for chapters 5 to
8.

**6.10 Ship 6** (ship).

### Stage 7: the seals

*Read first:* P7; section 10, chapters 9 to 12; 7.7, 7.8.

**7.0 The dead who ride, and the giant** (look; horse for the
motion). *Read:* 7.15. *Do:* the rider of the Host in its four
kinds, the Rider Without a Face and Kara Bek among them, on the one
horse; the Storm Walker. *Done when:* 7.15's check passes for each,
and each rare has its one thing.

**7.1 Chapter 9** (build; words). *Do:* the feast at the high camp; the
household that says how its flock came up; the guests, who are the ten
riders, three elders who argue and a champion, each with a name and a
face, and forty more in the far level of detail; the bout; the council;
kokpar under truce on V1's field; the Host through the live match, which
closes as broken off, neither won nor lost, and hands the player the
reins. It joins the chain by 7.13.

**7.2 Chapter 10** (build; words). His first comes before the fight.
*Do:* the Host rides beside you along the ridge by night, and the
fight is passes at a gallop; the javelin's pass and its motion
(7.10). *Done when:* its
beats play, and a replay shows a rider of the Host unhorsed by a
pass and one stopped by a javelin thrown ahead.

**7.3 Chapter 11** (build; words). *Do:* Saule brought across the
valley by night; the climb behind the fall; the verse. It joins the
chain.

**7.4 The run** (build, then measure). *Read:* 7.8; section 6. *Do:*
the run at its size, in the Stampede call and in chapter 3, measured
again with a storm on. *Done when:* 7.8's check passes with the
storm, or the run is at thirty with every cut of section 6 made and
its shortfall is in the ledger; the figure is filed; and the run
joins the list of set pieces.

**7.5 The move down** (build). *Read:* P7; 7.7. *Do:* built and
proved from a door fixture, with the storm forced on: the high camp
loaded in the storm; the switchbacks; the river, by the bridge or
the ford; the road camp. *Done when:* a bot brings it down by each
crossing, the ford's loads are wet and the bridge's dry, what was
lost is missing at the road camp after a reload, and the mares that
arrived are named in the save.

**7.6 The weather of the move** (build). *Read:* P10, "The camp";
`src/play/skylife.ts:800,905,1021-1026`. *Do:* the storm begins with
the move down and lasts until the camp arrives. It comes again when
the player rides back up, and ends ten seconds after the Walker
falls, as V1. *Done when:* a test finds storm at every moment of the
move, clear sky never between the move's end and the ride back by
more than a minute, and no second storm after the kill.

**7.7 Chapter 12** (build; words). *Do:* V1's Storm Walker, as a
giant to pass under between strokes of lightning, each stroke shown
before it falls. *Done when:* its beats play, and a bot wins it by
passes alone.

**7.8 The bow's and the javelin's stances** (build). Only if the
four carried over. One weapon, then the other, each proved as 6.8
proves the axe's. Otherwise skip.

**7.9 The ground and the clips** (look). *Do:* the ridge, the fall
and the cave behind it, Tengri's Table, the tarn, Eagle Rock and the
road camp, with a place check; and the storm as a thing in the sky,
its cloud, its rain and its lightning. The host on
the ridge, the giant in the storm and the move down join the list of
set pieces.

**7.9a The sound and score of the seals** (sound; takes beside).
*Do:* the storm, its wind, rain and thunder, each stroke with a twin
you can see; the Host; the feast; Saule's verse; sixty horses at a
run; the score of the third act. *Done when:* as 4.9b, for chapters
9 to 12.

**7.10 Ship 7** (ship).

### Stage 8: the gold

*Read first:* P7, "The last fifteen"; section 10, chapters 13 to 16.

**8.0 The dead under the mound, and the Khan** (look; horse for the
motion). *Read:* 7.15. *Do:* the wight in its six kinds, Tolagai and
Zhebe among them; the Guardian of the Vault; Altyn Khan in each of
his phases, on foot and mounted. *Done when:* 7.15's check passes
for each, and each rare has its one thing.

**8.1 Chapter 13** (build; words). *Do:* the parley, with the mares
named from the save; the brand handed over; the gold carried; the
fight at the door. It joins the chain.

**8.2 Chapter 14** (build; words). *Do:* the drive at three places
with every rider on a flank. It joins the chain.

**8.3 Chapter 15** (build; words). *Read:* P5, "The barrow";
`src/play/dungeon-plan.ts`. *Do:* V1's barrow, its play made new as
well as its look: every room asks something of its own (a pack, a
puzzle, archers on a ledge, the jump). The Guardian's two phases are
given two different kinds. *Done when:* its beats play; and both
reviewers, by hand from the fight's door, each win it, and between
them name two ways it can be won.

**8.4 Chapter 16** (build; words). *Read:*
`src/game/ai/bosses.ts:399-413`. *Do:* the ending as section 10
gives it. V1's chase loops on the Field of Kings and never nears the
river. At the horn he leaves the loop for the South Road, by the
ford. If the herd is not across his path when he reaches it, he
wheels back onto the loop and comes for the ford again. *Done when:*
a bot plays a miss and then a turn, the horn brings as many riders
as the player's name allows, and the camp unloads.

**8.4a The end and the credits** (build; words; look). *Read:*
`src/play/game.ts:1260`; `docs/CREDITS.md`. *Do:* the last card,
with the summer's tally as V1's end card has it. Then the credits,
over Saule's song. They can be opened again from the title. *Done
when:* a test finds every line of `docs/CREDITS.md` on the screen.

**8.5 The Forty** (build; words). *Read:* P6, "Two side stories".
*Do:* each hoard put back in its mound; fewer of the Forty in the
last chase for each. *Done when:* a save with every hoard returned
meets fewer riders in the chase than one with none.

**8.6 The Leopard and the Snow** (build; words; look). *Read:* P6,
"Two side stories"; the two crag quests in
`src/game/data/quests-side.ts`. *Do:* V1's two quests on the crags
as one climb to the snow line: the White Leopard, the snow lotus,
and the highest view in the valley. *Done when:* a bot climbs it,
meets the leopard and finds the lotus, and the view is shot as a
clip that passes 1.9's check.

**8.7 The summer goes on** (build). *Read:* P6, the last
paragraph. *Do:* after the Khan: the herd's pasture by the hour, the
board, the rivals, the calls, and the camp moving between the bridge
and the high pasture with the player on point if they choose. And
things to fight again: the Storm Walker walks once more as a sixth
call that the riders gather for, V1's rares come back as they do
in V1, and the barrow can be entered again with its dead at level
20. *Done
when:* three days of the clock after the ending give each of them.

**8.8 Levels to 20** (build). *Read:* section 6, "Levels"; P6, "Levels
and reward"; `src/game/progression.ts:7`. *Do:* the cap, the curve in
five bands of four, every chapter's level as section 10 gives it, every
enemy's and every skill's; and the gear, which stops at 15 in V1
(`src/game/data/items.ts`): its steps to 20, the shops' stock, the
prices and the drops. The curve keeps V1's figures to level 13 and goes
on rising by 400 a level: 4,800 from 13, then 5,200, 5,600, 6,000,
6,400, 6,800 and 7,200 to reach 20. It is not tuned; rewards are. The
main story alone, its steps and the kills they ask for, brings a player
to chapters 1 to 4 at their level and to each later chapter one level
under it. So the main story's XP before chapter n is the curve's figure
for that level, give or take a quarter of the next level. Side work
makes up the rest. A run "with side work" is the bot's `--side` agenda
and the calls it passes, with no extra hunting. *Done when:* a swarm
with no side work arrives at each chapter as above; one with side work
arrives at its level or one over; a bot that only hunts crosses every
band; and a save from before the change keeps its level or gains.

**8.9 The ground and the clip** (look). *Do:* the red camp, the
Golden Mound, the barrow room by room, and the road camp at sunrise,
with a place check; and the gold, the torchlight and the sunrise
itself. The sunrise joins the list of set pieces.

**8.9a The sound and score of the gold** (sound; takes beside).
*Do:* the barrow's air; the wights, the Guardian and the Khan; the
horn; the last chase, to the tune Saule plays at the fire; the
sunrise. *Done when:* as 4.9b, for chapters 13 to 16.

**8.9b Every place left** (look). *Read:* the inventory. *Do:* every
named place whose line has no board yet (the four gates, the Panlong
road and its pass, the shrine, the cairn, the elm, and any other) goes
through the look loop, with a place check. At each gate the road goes on
into the painted country, and a rider there turns the player back in a
line of his own; V1 only says "turn back". *Done when:* no place in the
inventory is without a filed board.

**8.10 Gate 4** (instrument, gate-prep, reviewers, lead). *Read:* P11,
gate 4. *Do:* from the saves at the doors, each reviewer plays by hand:
one call, one race, a kokpar match, both moves, a fight in the saddle
and a fight on foot from each act, every boss, and the last fifteen
minutes. Then the acceptance brief on every bar. *Done when:* both are
filed, and what was named has been worked again, in five rounds at most.

**8.11 Ship 8** (ship).

### Stage 9: proof

**9.1 Two runs by hand** (reviewers). Each reviewer, from its own
new save, plays to `game:complete` at 402 by 874 with no debug step,
and files every fault met. *Done when:* both are filed.

**9.2 The swarm** (ship). A full swarm passes.

**9.3 The phone** (measure). The run with a storm on, ten minutes,
by 7.8. *Done when:* the figure is filed as proxy, and the ledger's
phone line reads "device unverified" unless Jake has given a figure
from his own phone.

**9.4 The ledger** (lead). Every line reads met, short with its
picture and reason, one model only, unheard, unfelt, or cannot be
compared. Every line of the inventory reads remade, kept, retired
or short. No line
is empty.

**9.5 Ship 9** (ship). The last report to Jake, with the ledger.
Then stop. The score is his.

## 10. The chapters, beat by beat

V1's chapters keep their steps and their lines except where a line
here changes them (`src/game/data/quests-main.ts`; V1's ids are in
brackets). New kinds of step are *drive*, *move* and *climb* (7.14).
Beats marked † are this book's own way of doing what the plan asks;
if one does not work in play, drop it and keep the plan's sentence.

**What the story puts in the hand, and where.** The sabre in
chapter 1; Whirlwind in 2; the horse in 3; the bow and the
javelins in 4; the spear, which is the lance, in 5; Impaler's and
the eagle in 6; Herder's and Falcon's in 7; the axe in 8.

**1. The Summer Road** [mq_arrival], level 1.
1. The start, on the south bank. V1's two opening lines. Marat has
   a hurt ewe across his knees and a saddled old mare. He lends her.
   Mount.
2. *Drive:* the twelve sheep over the ford, through the gate of
   Marat's fold, and up the road into the corral at camp. It passes
   with nine or more through the corral's gate. The wolf in the
   grass only watches.
3. Sarybai has watched you bring them in. His welcome, in V1's
   lines.
4. Wolves at the flock. Sarybai hands the plain sabre up to you,
   with V1's line for it. Fought from the mare: one wolf, in the
   open, then a pair.

**2. Grass Taller Than a Saddle** [mq_wolves], level 2.
1. Sarybai sends you west, in V1's lines: stay low, keep the wind in
   your face, let them come to you.
2. Ride to the edge of the Wolf Meadows and get down. A horse in
   tall grass tells every wolf where you are.
3. On foot: one wolf, then three, one attacker at a time. Whirlwind
   is shown here. V1 asked for six, and its lines that say six
   change.
4. Marat takes his mare back for the high pasture. "I have no
   horse, Grandfather", and Sarybai's answer, move here from V1's
   first chapter.

**3. A Horse Is the Wind** [mq_horse], level 3.
1. Erbol says where the wild herd runs, in V1's lines. Walk the
   Coiling Dragon road.
2. The Rim of the Sky: the framed view, and V1's line there.
3. Kozhakhmet, in V1's lines.
4. Come at the herd through tall grass with the wind in your face.
5. Three stallions look back. Choose one, swing up, stay on.
6. Name him. Kozhakhmet's son's saddle. His first: he comes to the
   whistle.

**4. The Still Moment** [mq_bow], level 4.
1. Erbol and the bow, with his lines changed: he gives it himself.
   Five arrows in the butts, on foot, in first person, as V1.
2. In the saddle, Erbol has you drop the reins. His first: he holds
   his line with the reins dropped.
3. Five hits on marks along the valley floor's long lane, at a
   gallop. The game says when a shot was on the still moment; it
   asks for five hits, on the beat or off it.
4. Three wolves with the bow, from the saddle.
5. Erbol's javelins, as V1.

**5. The Lotus Ride** [mq_courier], level 5. As V1: Kozhakhmet's
word about the storm, the balbals' faces, the elder's knot carried
up Snow Lotus Valley, the riders in red, four cut down from the
saddle, Old Bakyt and the lance. His first, on the ride: he takes
water and the steep path.

**6. Wings Over the Field** [mq_eagle], level 7. As V1, with one
change: the way up the Leopard Crags is a *climb*, the first in the
game, and V1's four leopards come one at a time on its ledges.
Impaler's is shown on the first of them. Then Aqqanat, the three
waking stones, and Sarybai's lines.

**7. Riders in Red** (new), level 8.
1. Night. A horn at the camp: twelve mares are gone, Marat's old
   mare among them.
2. Chase the drive east along the valley floor in the dark. His
   first: he runs at night.
3. *Drive:* cut the nine driven mares out and turn them west. It
   passes with six or more turned before the drive reaches the Kings
   Road gate. The riders of the camp take the ones you turn; the
   raiders keep the rest.
4. Follow the raiders to the red camp. The three, and any they
   kept, are tied on a picket line among tents and rock, where a
   horse cannot go.
5. On foot at the picket line: wolves that trailed the drive come
   for the tied mares†. Herder's is shown here. Cut them all loose.
6. Karabas, on foot. Falcon's is shown here. At half his strength
   he whistles up his horse and is gone. He has named the four you
   killed on the Lotus Ride.
7. In his tent, gold that came out of a grave. Take one plaque†.
8. Bring them home. All twelve are back. The camp raises your yurt
   and gives you your second name.

**8. When the Stones Wake** [mq_stones], level 10. As V1, with
four changes.
1. Temirkhan gives the axe before dusk. V1's five balbals are
   broken, from the saddle or on foot.
2. The circle is a puzzle of shadows at dusk: three stones are
   turned until their shadows fall the right way†, and the circle
   opens.
3. The Captain is fought on foot inside it, and leaves the Seal.
4. Sarybai takes the Seal's news at the camp, in V1's lines. Then
   the *move:* the whole camp up to the high camp, at dusk, with you
   on point. Pitch your yurt.

**9. Feast of Four Roads** (new), level 11.
1. Sarybai's knots go out by the four roads, and the camps come in.
2. The feast at the high camp. The household whose flock you
   brought up says how it came. Guests at the fire are riders you
   have been passing all summer.
3. The bout in the ring, on foot, against another camp's champion.
4. The council. Walk with Sarybai and hear it. The vote: the camps
   leave the valley at the summer's end.
5. Ride down with the camps to the kokpar field. Kokpar at dusk for
   Aq Bulaq, against Karabas and his riders, under truce.
6. With the match live, night falls and the Host rides off the
   ridge and through the game. The match is broken off, neither won
   nor lost. Every horse bolts, yours with you†. Ride it out and
   bring him round. Nobody can answer them.
7. Sarybai: someone has to.

**10. The Host on the Ridge** [mq_riders], level 12. As V1: night,
the ridge in the saddle, five ghost riders, Kara Bek, the Horn, and
Saule's lines about the last verse. His first, before the fight: he
stands when the dead ride past.

**11. The Verse No One Sings** (new), level 13.
1. Saule: the last verse is cut in the rock behind the Veil of the
   Snow Maiden. V1's line that sends you to the Table moves to this
   chapter's end.
2. Bring her across the valley by night. Three outriders of the
   Host come for her; keep them off her, from the saddle. If she is
   thrown, the beat starts again.
3. On foot, alone: *climb* behind the fall, in three reaches, each
   taken when a gust parts the water†.
4. Read the verse. The journal gains it.
5. Saule sings it. The locks hold only while the forty lie with
   their gold. You have seen grave gold, in a thieves' camp.

**12. Tengri's Table** [mq_storm], level 15.
1. *Move:* the storm comes onto the high camp at night. Load what
   can be reached and bring the camp down the switchbacks and over
   the river to the road camp. His first, on the way: he no longer
   shies at thunder.
2. Ride back up alone. Then as V1: Kozhakhmet's lines, the Storm
   Walker from the saddle, the Heart.
3. Sarybai, in V1's lines: "They were already broken."

**13. What Was Taken** (new), level 16.
1. Ride with Sarybai to the red camp.
2. The parley. Karabas refuses: the gold is their winter. Sarybai
   offers the river pasture, for good, and four of the mares that
   came down with the camp, by name. If fewer than four came down
   he offers those, and if none did, his own horse; the words lane
   writes each case. The four dead are spoken of. Karabas hands over
   his brand.
3. You and Karabas carry the gold across the Field of Kings at
   dusk, in the saddle, with the dead riding after it.
4. At the door of the Barrow of the Forty, on foot, back to back
   with him: the dead come three times†, while Sarybai lays the
   gold down.
5. Lights go out along the ridge. The riders in red ride with the
   valley from here.

**14. The Empty Meadow** (new), level 17.
1. Night. A horn from the Sky Meadow: the Host is driving the wild
   herd toward the Golden Mound.
2. Ride up with every rider in the valley; each takes a flank.
3. *Drive:* turn the mares and foals away at three places: on the
   Running Ground, on the Shepherds Ramp, and on the Field of Kings.
   It passes with six in ten of the mares and foals turned by the
   third. The stallions cannot be turned.
4. At the mound your stallion stops, looks at the herd, and comes
   back. His first: he chooses you.
5. They are alive under the mound until sunrise. You go down
   tonight.

**15. The Barrow of the Forty** [mq_barrow], level 18. As V1, and
on foot throughout: the Seal in the door, the hall, the chasm, the
Guardian, the Golden Key. One change. V1's Guardian has two phases,
and here each is a different kind, so that no one stance wins the
fight and each phase has more than one answer.

**16. The Sleeper in Gold** [mq_khan], level 20. As V1, from the
gold door and the key to the last lines, with these added.
1. On foot in the gold chamber, he uses every weapon.
2. He breaks out. Whistle. Your horse comes through the falling
   earth, and the wild herd comes out of the mound behind him.
3. The chase across the Field of Kings, as V1. Those of the Forty
   laid to rest by the side story do not ride in it.
4. The horn. The riders you helped answer it, the riders in red
   among them, and he breaks for the South Road. *Drive:* the freed
   herd across his path at the ford. If it is not across when he
   reaches it, he wheels back onto the field and comes again.
5. He is broken at the gallop as the sun clears the snow range, as
   V1; any weapon will do it.
6. The camp, loaded to leave on the bank above the ford, unloads.
   Sarybai's last lines, as V1, and Saule's song.
