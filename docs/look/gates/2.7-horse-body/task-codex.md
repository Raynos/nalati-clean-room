# Choose: the horse's body (order 2.7)

## The brief

```
You are shown several unnamed versions of one thing from this game,
beside reference footage. Rank them from best to worst as a player
would meet them. For each, name its worst fault in one line. Do not
give scores and do not say how to fix anything.
```

## What you are shown

Two unnamed versions, **A** and **B**, of the horse's new body, drawn by the
game itself with a rider seated, in the same light, place and lens. Both are
early block-ins of the same 45-bone skeleton; judge them as a player would
meet them now. For each, in `docs/look/gates/2.7-horse-body/A/` and
`docs/look/gates/2.7-horse-body/B/`:

- `turn-2m.mp4` / `turn-2m.jpg`: the horse standing, turned once on the spot,
  the lens 2 m off at a standing person's eye.
- `pass-walk-2m.mp4` / `.jpg`: walking past at 2 m.
- `turn-20m.mp4` / `.jpg` and `pass-walk-20m.mp4` / `.jpg`: the same at 20 m.

Reference footage of real and game horses, to judge against, is in
`~/projects/game-demos/nalati-side/refs/` (read its `INDEX.tsv`; horses at a walk and standing near
2 to 25 m, for example `rdr2/rdr2-horse-5m-day-grass-01.jpg`,
`rdr2/rdr2-horse-3m-walk-lake-01.jpg`, `film/film-wild-25m-walk-sage-clip-01.mp4`,
`photo/photo-horses-40m-slope-01.jpg`, `tsushima/tsushima-rider-4m-canter-clip-01.mp4`).
Open nothing else in `docs/look/`, `tools/horse/`, `public/horse/`, `.claude/`
or `src/`: they would tell you how each was made. Extract frames with ffmpeg
as you need.

## What you write

One file, `docs/look/gates/2.7-horse-body/answer-codex.md`. Say at its top
which model you are (codex). Then: the ranking (best first), and for each of
A and B its worst fault in one line, with where (file and second) you saw it.
Nothing else.
