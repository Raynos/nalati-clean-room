You write one round's gap list for a game's look loop. This is a read-only task with one exception: you write one file, `GAPS.md`, in this folder. Work only inside this folder. Start no agents. Never use `git -C`. Do not run the game, start servers or browsers, install anything, commit or push.

## What is here

Five fixed cameras of one place in a three.js game: a river corner of a painted steppe (Nalati, Xinjiang, in summer), at 13:00, HUD off. The cameras never move.

- `<cam>-capture.jpg` (2560 x 1440): the game's own frame from that camera, as the game draws it now.
- `<cam>-target.jpg` (2560 x 1440): the same frame redrawn by an image model as the finished version of itself, with the same lens, layout and silhouettes.
- `<cam>` is one of `A1`, `B1`, `C1`, `D1`, `E1`.
- `HAND.md`: the page that says what the game's hand is (its painted look: the brush, the values, the edges, how each thing is treated). Read it first.
- `PREVIOUS.md`, if it is here: the last round's gap list.

## What to write

For each camera, the list of what the target has that the capture lacks. At most five items a camera, the most important first: form before material, material before density, density before dressing and composition.

Rules for an item:

1. It is a thing to build: in geometry, in a material, in density, in dressing or in composition. It is never a colour, an RGB, luma or saturation value, a light, a fog, an exposure or a grade change, and never a camera move. The target's colour and light are never read at all.
2. It is sized in screen pixels of the 2560 x 1440 frame, and placed as a box in percent of the frame (x from the left, y from the top).
3. It says what the target shows there and what the capture shows there, in plain words, so that a builder who sees only the capture knows what to make.
4. It does not ask for what `HAND.md` says to leave in a target (the image model's bristle and canvas tooth; blades drawn all the way down a bank and pebbles dabbed to a far bank, which make the ground the busiest layer; colour), nor for anything `HAND.md` rules out (an ink line, blur standing in for distance, detail finer than its brush table allows at that distance). Where the target itself breaks `HAND.md`, say so in one line under that camera and leave it out of the list.
5. People, animals, paths and buildings the target added are never items. A small natural thing the target added (stones on a gravel bar, a tuft at a trunk's foot) may be an item of dressing if the place would have it.

Also run `HAND.md`'s "Three checks for a gap list" (brush, values, squint) on each capture and give each check's result in one line a camera. You may use `magick` for them; write any working files only inside this folder, with names that start with a dot.

If `PREVIOUS.md` is here: before the new list, go through every item of the last round's list and judge it from this round's capture and the target alone. Give each one of: `cleared`, `partly`, `not cleared`, and a few words on what you see now. An item that is not cleared, or only partly, and still matters may be listed again under its old id. New items get new ids.

## The file

Write `GAPS.md` in this shape (the round's number is given at the end of this brief):

```
# Corner look loop, round N: gap list

## Last round's items            (only if PREVIOUS.md is here)

| Item | Now | What the capture shows |
|------|-----|------------------------|
| rM-A1-1 | cleared | ... |

Cleared this round: X of Y.

## A1

Checks. Brush: ... Values: ... Squint: ...

1. **rN-A1-1** (form) x 10-45%, y 55-90%, about 900 x 500 px. Target: ... Capture: ... Build: ...
2. ...

Left out: ... (where the target breaks HAND.md, or a thing that is only colour or light)

## B1
...
```

Keep table lines under 80 columns where you can. Keep every item to three or four sentences. Do not score the game, do not give a number out of ten, and do not comment on anything but the five cameras.

When `GAPS.md` is written, stop.
