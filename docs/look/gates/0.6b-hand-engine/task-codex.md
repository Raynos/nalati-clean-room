# Choose: the painted hand, in the engine (order 0.6, reopened)

## The brief

```
You are shown several unnamed versions of one thing from this game,
beside reference footage. Rank them from best to worst as a player
would meet them. For each, name its worst fault in one line. Do not
give scores and do not say how to fix anything.
```

## What you are shown

Two versions, **P** and **Q**, of how the game paints its land, both drawn
by the running game at the same corner, the same cameras, hours and lens.
The thing being chosen is the hand: how the land, grass, trees and far
distance are painted. Near bodies, water, sky colour and props are the
same in both and are not being judged. Everything is in
`docs/look/hand-slice/`:

- `boards/A1.jpg` … `boards/E1.jpg`: P, Q and the target painting at 13:00,
  side by side, desktop frame. The target is the reference.
- `boards/A1-hours.jpg` … `boards/E1-hours.jpg`: P above Q at four hours.
- `boards/phone.jpg`: both on a phone frame (402 × 874).
- `ride-p.mp4`, `ride-q.mp4`: the same ride through the corner at a trot,
  portrait. Judge the motion too: crawl, flicker, swimming.
- `p/`, `q/`: every single frame.
- `watch/horses-p-20m.jpg`, `horses-p-40m.jpg`, `horses-q-40m.jpg`: horses
  at middle distance.

Reference footage of the games and places this is judged against is in
`~/projects/game-demos/nalati-side/refs/` (read its `INDEX.tsv`; open landscape and grass stills and
clips). Open nothing else in `docs/look/`, `src/`, `tools/` or `.claude/`;
they would tell you how each was made and which was chosen before.
Extract frames with ffmpeg as you need.

## What you write

One file, `docs/look/gates/0.6b-hand-engine/answer-codex.md`. Say at its top
which model you are (codex). Then: the ranking (best first), and for each of
P and Q its worst fault in one line, with where (file and second, or file and
place in the frame) you saw it. Nothing else.
