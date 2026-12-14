# Gate 4, the controls again: three fights with six wolves (order 8.10)

This is one part of gate 4's acceptance brief: three plays of one fight,
and one bar of the plan's appendix B. Your task file names your model,
your browser session, the address of the build and your one answer file.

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

At this gate "our capture" is the game itself, played by you.

## What you have, and what you may not touch

- **The build**, served at the address in your task file. It is the
  game at one commit. Play nothing else.
- **A browser**: the agent-browser session named in your task file, at
  402 by 874 (device ratio 2). Every door is opened into it with one
  command, run from the repo root:

  ```
  export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
  node tools/fixtures/doors.mjs open <door> --url <address> --session <session> --warn body
  ```

  Always pass `--warn body`. It opens the game at `?warn=body`, the same
  for all three doors; you will see it in the address bar. Put no other
  query on the address yourself. The command puts the door's save in
  before the game boots and leaves the browser open on the game. On the
  title, choose "Ride on".
- **Real input only.** Drive the game with agent-browser's input
  commands on your session (`agent-browser --session <session> ...`):
  `keydown` / `keyup` (hold a key for as long as you mean to), `press`,
  `click`, `tap`, `mouse`, `scroll`. See with `screenshot` (read the
  picture; save each one you cite under a name you give in your answer).
  `agent-browser skills get core` tells you the commands.
- **One read-only look inside**, for writing down where a fault was:
  `node tools/fixtures/doors.mjs where --session <session>` prints the
  step, level, place (x east, z south, metres), hour, mount and play
  time. It writes nothing.
- **Never**: `agent-browser eval`, the console, any other query on the
  address, a write to `window.__game`, `localStorage` or
  `sessionStorage`, a debug step, or a reload of a control door (ctl-1
  to ctl-3). A door you want to play again is opened again with the
  command above.
- **The references**: `~/projects/game-demos/nalati-side/refs/`. Read
  `INDEX.tsv`; a bar's references are the rows whose `bars` column
  names it. Stills are `.jpg`, clips `.mp4` (extract frames with ffmpeg
  as you need).
- **Open nothing else** in `docs/`, `src/`, `tools/` (beyond running
  `doors.mjs`), `tests/` or `.claude/`, and nothing in
  `~/projects/game-demos/nalati-side/` but `refs/`. They would tell you
  what the builders think, or the answer to a control.

The machine is shared and slow. Judge a stutter only where it changed
what you could do.

## Part A: the controls

`ctl-1`, `ctl-2` and `ctl-3` open one door three times: chapter 2's six
wolves in the tall grass, on foot. Something about the game may differ
between them, or nothing may. Play each to its end (or to your death),
from a different approach each time if you like, and answer:

- For each: before each bite or lunge, did the wolf show what it was
  about to do? Say what you saw, with the second, and where on the
  wolf you saw it.
- Between the three: what differed in the game itself (not in how you
  played)? Name the door and the difference, or say "no difference".

## Part C: one bar

### B6 Intent above grass and in darkness

Judge it from the three fights you played, against the references whose
`bars` column names B6. Follow the brief's four steps.

## Your answer

One file, the one your task names: Part A (each control, then the
differences), then Part C (B6). Cite each screenshot by the name you
saved it under.
