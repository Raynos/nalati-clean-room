# Choose: the horse's walk (order 2.8)

## The brief

```
You are shown several unnamed versions of one thing from this game,
beside reference footage. Rank them from best to worst as a player
would meet them. For each, name its worst fault in one line. Do not
give scores and do not say how to fix anything.
```

## What you are shown

Two unnamed versions, **1** and **2**, of the horse's walk: the same body,
ground, light and lens, drawn by the game itself, at 1.89 m/s. Only the motion
of the legs, body and neck differs. For each, in `docs/look/gates/2.8-horse-walk/1/`
and `docs/look/gates/2.8-horse-walk/2/`:

- `walk-side.mp4`: 6 s side-on, 8 m off his left, landscape.
- `walk-three-quarter.mp4`: 6 s from his front right at the riding camera's
  distance, portrait.

Reference footage of real and game horses walking and moving, to judge
against, is in `~/projects/game-demos/nalati-side/refs/` (read its `INDEX.tsv`), for example
`film/film-wild-25m-walk-sage-clip-01.mp4`, `rdr2/rdr2-horse-3m-walk-lake-01.jpg`,
`rdr2/rdr2-horse-3m-canter-clip-01.mp4`, `film/film-rider-12m-jog-arena-clip-01.mp4`.
Judge the walk itself: footfalls, how the legs fold and swing, how the body
and head carry. Open nothing else in `docs/look/`, `tools/`, `public/`,
`tests/`, `.claude/` or `src/`, and run no tests: they would tell you how
each was made. Extract frames with ffmpeg as you need.

## What you write

One file, `docs/look/gates/2.8-horse-walk/answer-codex.md`. Say at its top
which model you are (codex). Then: the ranking (best first), and for each of
1 and 2 its worst fault in one line, with where (file and second) you saw it.
Nothing else.
