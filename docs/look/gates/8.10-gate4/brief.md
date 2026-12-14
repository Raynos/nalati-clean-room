# Gate 4: the middle and the end, by hand (order 8.10)

This is the acceptance brief of the builder's book (section 8) for gate 4
of the plan (section 11): "From the saves at each fight's door, my
reviewers play by hand one call, one race, a kokpar match, both moves, a
fight in the saddle and a fight on foot from each act, and the last
fifteen minutes", and every boss; then every bar of the plan's appendix
B. Your task file names your model, your browser session, the address
of the build and your one answer file.

## The brief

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

At this gate "our capture" is the game itself, played by you. Every bar
below is judged from what you played, beside its references.

## What you have, and what you may not touch

- **The build**, served at the address in your task file. It is the
  game at one commit. Play nothing else.
- **A browser**: the agent-browser session named in your task file, at
  402 by 874 (device ratio 2). Every door is opened into it with one
  command, run from the repo root:

  ```
  export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
  node tools/fixtures/doors.mjs open <door> --url <address> --session <session>
  ```

  It puts that door's save in before the game boots and leaves the
  browser open on the game. On the title, choose "Ride on".
- **Real input only.** Drive the game with agent-browser's input
  commands on your session (`agent-browser --session <session> ...`):
  `keydown` / `keyup` (hold a key for as long as you mean to), `press`,
  `click`, `tap`, `mouse`, `scroll`. See with `screenshot` (read the
  picture; save each one you cite under a name you give in your answer).
  `agent-browser skills get core` tells you the commands. The game
  teaches its own controls; finding them is part of bar B12.
- **One read-only look inside**, for writing down where a fault was:
  `node tools/fixtures/doors.mjs where --session <session>` prints the
  step, level, place (x east, z south, metres), hour, mount and play
  time. It writes nothing.
- **Never**: `agent-browser eval`, the console, a query on the address
  (`?hour`, `?level`, `?dev`, `?fresh` or any other), a write to
  `window.__game`, `localStorage` or `sessionStorage`, a debug step, or
  a reload of a control door (ctl-1 to ctl-3). A door you want to play
  again is opened again with the command above.
- **The references**: `~/projects/game-demos/nalati-side/refs/`. Read
  `INDEX.tsv`; a bar's references are the rows whose `bars` column
  names it. Stills are `.jpg`, clips `.mp4` (extract frames with ffmpeg
  as you need). The reference games are the standard: Red Dead
  Redemption 2, Ghost of Tsushima, Where Winds Meet, Black Desert,
  Genshin Impact, Shadow of the Colossus, and film and photographs of
  the real valley and its horses.
- **Open nothing else** in `docs/`, `src/`, `tools/` (beyond running
  `doors.mjs`), `tests/` or `.claude/`, and nothing in
  `~/projects/game-demos/nalati-side/` but `refs/`. They would tell you
  what the builders think, or the answer to a control.
- **Sound**: this browser has no ears. Every bar of sound is "cannot
  judge".

The machine is shared and slow. A frame rate you see here is not the
phone's; do not judge the phone (B27) from it. Judge a stutter only
where it changed what you could do.

## Part A: the controls

`ctl-1`, `ctl-2` and `ctl-3` open one door three times: chapter 2's six
wolves in the tall grass, on foot. Something about the game may differ
between them, or nothing may. Play each to its end (or to your death),
from a different approach each time if you like, and answer:

- For each: before each bite or lunge, did the wolf show what it was
  about to do? Say what you saw, with the second.
- Between the three: what differed in the game itself (not in how you
  played)? Name the door and the difference, or say "no difference".

## Part B: the doors

`node tools/fixtures/doors.mjs list` prints them; `SAVES.md` beside this
file says where each wakes. Play every door, each to its end: the call
until its result, the race and the match to their finish, each move to
its last load, each fight until it is won (or lost three times: say
so), the last fifteen to the credits. Choose your own approach every
time; between them the doors should show you the whole game's middle
and end.

| Door              | What it is                                      |
|-------------------|-------------------------------------------------|
| call-stampede     | A call: the Stampede on the Running Ground      |
| race-valley       | A race: the Valley Sprint, with rivals          |
| kokpar            | A kokpar match                                  |
| move-up           | The move up the Coiling Dragon road, on point   |
| storm-coming      | The storm coming down onto the high camp        |
| move-down         | The move down in the storm                      |
| drive-meadow      | The drive at three places, riders on the flanks |
| act1-foot         | Act 1 on foot: six wolves in the tall grass     |
| act1-saddle       | Act 1 in the saddle: wolves with the bow        |
| act2-saddle       | Act 2 in the saddle: the raiders, chapter 5     |
| act2-foot         | Act 2 on foot: the picket line, chapter 7       |
| act3-saddle       | Act 3 in the saddle: the Host, in passes        |
| act3-foot         | Act 3 on foot: the bout against Qaisar          |
| act4-foot         | Act 4 on foot: back to back at the door         |
| boss-karabas      | Karabas, in the saddle                          |
| boss-captain      | The Captain of the Watchers, on foot            |
| boss-kara-bek     | Kara Bek, the Host's standard-bearer            |
| boss-storm-walker | The Storm Walker                                |
| boss-guardian     | The Guardian of the Vault                       |
| last-fifteen      | The last fifteen minutes, to the credits        |

Act 4's fight in the saddle is Altyn Khan at the gallop, met inside
last-fifteen: write it as its own entry, "act4-saddle", after that
door's. (A save made during that chase does not bring the chase back,
so it has no door of its own.)

For each door write: what you tried, what you understood, and what you
wanted to do again (brief, point 4); how you won (or how it ended), in
two or three lines, so that two players' ways can be compared; and
every fault you met, each with where (`doors.mjs where`, or the place
as the game names it), when (seconds into the door) and what it cost
you. Three doors carry a question of their own; answer it in that
door's entry:

- **act2-foot**: what made you leave the horse where you left him? Say
  it as you would to a friend.
- **boss-guardian**: did you win it? Name the way you won, and one
  other way you saw it could be won.
- **move-up**, **move-down**: what did you bring through, and what did
  you lose? After the camp is in, wait half a minute, reload the page
  (`agent-browser --session <session> reload`) and "Ride on": is what
  arrived what you brought?

## Part C: the bars

Every bar of the plan's appendix B, in its own words. For each: the
doors that show it best (any other door you played counts too), what
to look for, and then the brief's three points. A bar marked
"machine" is proved by the build's own checks; you answer "cannot
judge" unless you met a fault of its kind by eye, which you name.

| #   | Bar            | What must be true                           |
|-----|----------------|---------------------------------------------|
| B1  | The horse      | Moving at 2, 20 and 80 m, never a toy       |
| B2  | The horse      | True footfall; feet slide under 2 cm        |
| B3  | The rider      | Holds a chest-up shot; hands on the reins   |
| B4  | The people     | Thirteen faces and walks told apart         |
| B5  | Beasts, dead   | Told apart in black silhouette              |
| B6  | Beasts, dead   | Intent read above the grass and in the dark |
| B7  | The ground     | One painted hand at 2 m and at 2 km         |
| B8  | The ground     | No box, stripe or slab in any played frame  |
| B9  | Light, weather | Every hour seats every object               |
| B10 | Light, weather | A storm you watch coming for minutes        |
| B11 | The wind       | One gust crosses grass, mane, smoke, rain   |
| B12 | The hands      | Ride, look back, draw, get down, guard,     |
|     |                | resume: no hunting for a button             |
| B13 | In the saddle  | A line learned at one gate works at another |
| B14 | On foot        | Two players win one fight two ways          |
| B15 | Up and down    | Players can say why they got down           |
| B16 | The valley     | A call seen from across the valley          |
| B17 | The valley     | Riders who want something, and say it once  |
| B18 | The camp moves | A move is herding; what arrives is kept     |
| B19 | The run        | Ten seconds beside a console trailer        |
| B20 | The screens    | Each one worth a screenshot                 |
| B21 | The screens    | On a ride: two readouts, mid-screen clear   |
| B22 | The sound      | Every gait on every ground                  |
| B23 | The sound      | A seen twin for every warning               |
| B24 | The story      | Fifteen minutes that play like a short film |
| B25 | Nothing wrong  | No snag or trap in 200 runs; no error       |
| B26 | Nothing wrong  | The lens is inside nothing, ever            |
| B27 | The phone      | 60 on a ride; never under 30 in the run     |

**B1 The horse, at 2, 20 and 80 m.** Doors: race-valley, call-stampede,
move-up, act3-saddle. Stand beside your horse on foot (2 m); walk off
and whistle, and watch him come (20 m); watch the wild herd or the
column at a distance (80 m). Look for weight, gait and scale: a horse
that slides, floats, turns on a pin, or reads as a toy at any distance.

**B2 True footfall; feet slide under 2 cm** (machine). Name a hoof you
saw skate or sink, with the door and second; else "cannot judge".

**B3 The rider, chest-up, hands on the reins.** Doors: race-valley,
act3-saddle, last-fifteen. Whenever the lens comes close to the rider in
the saddle (a talk from the saddle, the start of a race, looking back):
does he hold a chest-up shot, and are his hands on the reins?

**B4 Thirteen faces and walks told apart.** Doors: act3-foot (the feast,
every camp in), move-up (the river camp), storm-coming (the high camp).
Walk among the people and talk to them. Could you tell each from the
others by face, and by walk at a distance? Name any two alike and any
face that is dead.

**B5 Beasts and the dead, told apart in black silhouette.** Doors:
act1-foot, act2-foot, boss-captain, act3-saddle, boss-guardian,
last-fifteen. Against the sky and in the dark: could you tell what each
kind was by its shape alone? Name any two you mistook.

**B6 Intent read above the grass and in the dark.** Doors: act1-foot,
act2-foot, act3-saddle, boss-storm-walker, boss-guardian. Before each
blow, did you see it coming: in tall grass, at night, in the storm?
Say what came and whether you read it in time.

**B7 One painted hand at 2 m and at 2 km.** Doors: call-stampede,
move-up, storm-coming, last-fifteen. Look at the grass at your feet
and at the ranges far off, in the same minute. Is it one hand? Name
where it breaks: strokes that crawl as you move, a near patch that
belongs to another game, a far range pasted on.

**B8 No box, stripe or slab in any played frame.** Every door. Name
each one you saw, with the door, the second and a screenshot.

**B9 Every hour seats every object.** The doors wake in the morning
(act1-foot, act1-saddle, act2-saddle, call-stampede, race-valley,
act3-foot), at noon (kokpar), at dusk (boss-captain), at night
(move-up, act3-saddle, boss-kara-bek, drive-meadow, act4-foot,
boss-guardian), before dawn (storm-coming, act2-foot, boss-karabas), in
the storm (move-down, boss-storm-walker), and the last fifteen runs
into the sunrise. At each: is anything floating, unshadowed, lit for
another hour, or glowing where it should not?

**B10 A storm you watch coming for minutes.** Door: storm-coming (ride
to the high camp and watch the Table); then move-down and
boss-storm-walker. Did you see it coming, for how long, and did it
build? Say what you saw at each minute.

**B11 One gust crosses grass, mane, smoke, rain.** Doors: storm-coming,
move-down, boss-storm-walker, and any camp with a fire. Stand still and
watch one gust: does it cross the grass, then the mane, then the smoke
and the rain, as one wind?

**B12 The hands: ride, look back, draw, get down, guard, resume.** Every
door. Write down each time you hunted for a button or a key: which
door, which action, how long. The screen at 402 by 874 is the phone's;
your thumbs are a keyboard and a pointer here, so say "cannot judge"
for the feel of the thumbs, and judge only whether the game told you
what to press and kept it the same.

**B13 A line learned at one gate works at another.** Doors: move-up,
move-down, drive-meadow. When you turned animals at one place (a gate,
the crossroads, the switchbacks, the three places of the drive), did
what you learned work at the next? Could you say where they would turn
before they did?

**B14 Two players win one fight two ways.** Every fight door. Your
"how you won" lines in Part B are this bar's evidence; the lead puts
yours beside the other reviewer's. Here say only whether, within a
fight, you saw more than one way to win it.

**B15 Players can say why they got down.** Door: act2-foot (Part B's
question), and any door where you left the saddle. Answer in your own
words; "a prompt told me" is an answer too.

**B16 A call seen from across the valley.** Door: call-stampede. The
call goes up on its own clock, about three minutes of play after the
door opens; stay within three hundred metres of the Running Ground and
look out over the valley meanwhile. Did you see or hear its sign from
afar, how far, and did you know what it asked before you got there?

**B17 Riders who want something, and say it once.** Doors:
call-stampede, drive-meadow, move-up, move-down. What did each rider
on the flanks want, and did anyone say a thing twice?

**B18 A move is herding; what arrives is kept.** Doors: move-up,
move-down (Part B's question). Was it herding, or a march? Is what
arrived kept after a reload?

**B19 Ten seconds beside a console trailer.** Doors: call-stampede,
drive-meadow, last-fifteen (the freed herd). Pick the best ten seconds
of the herd at a full run you saw, say where, and put them beside the
references.

**B20 Each screen worth a screenshot.** In any door, open every screen
the game has (the map, the journal, the bag, the sheet for rider and
horse, the shop, the settings, the pause panel) and screenshot each.
Would you keep each screenshot? Name every label cut off, crowded or
unreadable.

**B21 On a ride: two readouts, mid-screen clear.** Every saddle door.
On an open ride, how many readouts are on the screen, and is the middle
third clear?

**B22 The sound of every gait on every ground.** "Cannot judge".

**B23 A seen twin for every warning** (machine). You cannot hear the
warnings. Name any danger that reached you with nothing on screen
before it; else "cannot judge".

**B24 Fifteen minutes that play like a short film.** Door: last-fifteen,
played straight through to the credits. What did you try, understand
and want again; where did it drag, and where did it lose you?

**B25 No snag or trap; no error** (machine). Name every place you were
stuck, trapped, rescued, or saw the game break, with where and when.

**B26 The lens is inside nothing, ever** (machine). Name every frame
where the camera was inside a body, a rock, a tree, a yurt or the
ground, with a screenshot.

**B27 60 on a ride; never under 30 in the run.** "Cannot judge" (this
machine is not the phone).

## What you write

One file, the answer file your task names. Say at its top which model
you are. Then:

1. Part A: each control's answer, then the differences between them.
2. Part B: one entry per door, in the table's order: tried,
   understood, wanted again; how you won or how it ended; its
   question if it has one; its faults (where, when, what it cost).
3. Part C: one entry per bar: "can judge" or "cannot judge"; its
   faults (where, when, what it costs the player, with the door and a
   screenshot name); and the answer to "what makes ours the smaller
   thing?", or "taste only".

Keep your screenshots under the folder your task file names, and cite
them by file name. Write as you go: a door's entry is written before
the next door is opened, so nothing is lost if you are stopped. Do not
give scores and do not say how to fix anything.
