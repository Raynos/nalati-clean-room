# Mark: the ewe that leaves the flock, shown twice (order 2.10)

## The brief

```
You are shown the same few seconds of this game twice, numbered 1 and 2.
A rider drives a flock of sheep and one ewe leaves it. In each, find the
first frame in which you can pick out the ewe that is leaving from the
rest of the flock, as a player holding a phone would see it. Give that
frame's number. Do not give scores and do not say how to fix anything.
```

## What you are shown

`docs/look/gates/2.10-quiet/1.mp4` and `2.mp4`. They are the same ride:
the same seed, the same rider, flock and camera, drawn by the running
game on the phone's frame (402 by 874 points, two pixels a point). Each
frame of a clip is one frame of the game's 60 Hz clock, so a clip plays
at half speed, and both have the same number of frames, counted from 0.
The two differ in how one layer of the land is painted and in nothing
else.

Take the frames out with ffmpeg into a folder of your own outside the
repository, for example
`ffmpeg -i 1.mp4 -start_number 0 <your folder>/1-%03d.jpg`, and step
through them in order. Judge each frame at the size a phone shows it
(402 points wide); do not enlarge it or change its levels.

Open nothing else in `docs/look/`, `src/`, `tools/` or `.claude/`; they
would tell you which clip is which.

## What you write

One file, `docs/look/gates/2.10-quiet/answer-codex.md`. Say at its top
which model you are (codex). Then, for each of 1 and 2: the number of
the first frame in which you can pick her out, where she is in that
frame (as parts of its width and height), and in one line what set her
apart. Then say which of the two shows her sooner and by how many
frames, or that they tie. Nothing else.
