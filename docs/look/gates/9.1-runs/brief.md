# Two runs by hand (order 9.1)

"Each reviewer, from its own new save, plays to `game:complete` at 402
by 874 with no debug step, and files every fault met." (V2-BUILD 9.1).
The plan's stage 9: "Two full runs by hand on a phone-sized screen from
a new save to the song." Your task file names your model, your browser
session, the address of the build and your one answer file.

## The brief

```
You are playing a game build from a new save to its end, by hand, as
a player would. You were not told what the builders think of it.

Play the whole story at 402 by 874 with real input, from the title's
"Begin a new journey" to the end card and the credits. Choose your own way through
it: what to do between the chapters is yours.

File every fault you meet, as you meet it: where, when, and what it
costs the player. A fault is anything a player would notice that is
wrong: a snag, a trap, a rescue, an error, the camera inside
something, a box or stripe or slab, a body through another, a thing
floating or sunk, a line said twice, a step that cannot be done or
cannot be understood, a screen cut off. Name it once, the first time,
and say if it came again.

Do not give scores. Do not say how to fix anything. Do not be kind.
The painted style is deliberate; judge finish, weight and life.
```

## How you play

- **The build** is served at the address in your task file. Play
  nothing else.
- **Start** with one command from the repo root:

  ```
  export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
  node tools/fixtures/doors.mjs open new --url <address> --session <session>
  ```

  It opens your browser session at 402 by 874 (device ratio 2) on the
  title, with no save. Choose "Begin a new journey".
- **Real input only**: agent-browser's input commands on your session
  (`agent-browser --session <session> ...`): `keydown` / `keyup` (hold a
  key for as long as you mean to), `press`, `click`, `tap`, `mouse`,
  `scroll`; and `screenshot` to see. `agent-browser skills get core`
  tells you the commands. The game teaches its own controls.
- **Where you are**, read only, for filing a fault:
  `node tools/fixtures/doors.mjs where --session <session>` prints the
  step, level, place (x east, z south, metres), hour, mount, play time,
  and `game:complete` once it is set. It writes nothing.
- **The game saves itself.** If you must stop or your browser dies,
  first run `node tools/fixtures/doors.mjs keep --session <session>
  --out <your folder>/kept.json` (the game's own save, copied), and go on
  later with `node tools/fixtures/doors.mjs open kept --from <your
  folder>/kept.json --url <address> --session <session>`. Choose
  "Ride on". Say in your answer each time you did this.
- **Never**: `agent-browser eval`, the console, a query on the address
  (`?hour`, `?level`, `?dev`, `?fresh` or any other), a write to
  `window.__game`, `localStorage` or `sessionStorage`, or a debug
  step. A run that used one is not a run by hand: if you did, say so.
- **Open nothing** in `docs/`, `src/`, `tools/` (beyond running
  `doors.mjs`), `tests/`, `.claude/` or
  `~/projects/game-demos/nalati-side/`. They would tell you what the
  builders think.
- **Sound**: this browser has no ears; file nothing about sound.
- The machine is shared and slow; a frame rate here is not the phone's.
  File a stutter only where it changed what you could do.

## What you write

One file, the answer file your task names. Say at its top which model
you are. Then, written as you go (a chapter's entry before the next
chapter begins, so nothing is lost if you are stopped):

1. **The run**: for each chapter as the journal names it, the play time
   it began (`where`), how long it took, and what you did between
   chapters.
2. **The faults**, in the order met, numbered. Each: the chapter and
   step, the place (`where`, or the place as the game names it), the
   play time, what happened, what it cost you (a second, a retry, the
   run), and a screenshot name. A fault met again is not filed again:
   add "again at ..." to its first entry.
3. **The end**: whether `game:complete` was reached (`where` says so),
   the play time, and the last thing on the screen.
4. **What you tried, what you understood, and what you wanted to do
   again**, for the whole run, in a few lines.

Keep your screenshots under the folder your task names and cite them
by file name. Do not give scores and do not say how to fix anything.
