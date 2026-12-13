# Choose: the screen (order 2.12)

## The brief

```
You are shown several unnamed versions of one thing from this game,
beside reference footage. Rank them from best to worst as a player
would meet them. For each, name its worst fault in one line. Do not
give scores and do not say how to fix anything.
```

## What you are shown

Three whole designs, **1**, **2** and **3**, of the screens a player meets:
the loading screen, the title, the quiet HUD on the open ride, and the HUD
in a fight with its five things under the right thumb. Each was drawn by the
running game in portrait (402 × 874), landscape (874 × 402) and desktop
(1440 × 900). The world behind them is the same in all three and is not
being judged; only what the screens draw on top of it, and the title and
loading screens themselves. Everything is in `docs/look/screen/`:

- `board-p.jpg`, `board-l.jpg`, `board-d.jpg`: the three side by side, per
  frame, at loading, title, ride and fight.
- `layout-<n>/board.jpg`: one design across all its screens.
- `layout-<n>/clip-p.mp4`: ten seconds in portrait, load, title, ride and a
  fight. Judge how it reads in motion and under a thumb.
- `layout-<n>/{loading,title,ride,fight}-{p,l,d}.jpg`: each still.

Reference footage of the games this is judged against is in `~/projects/game-demos/nalati-side/refs/`
(read its `INDEX.tsv`; look for HUD, title and menu stills). Open nothing
else in `docs/look/` (not `docs/look/screen/v1/`), `src/`, `tools/` or
`.claude/`. Extract frames with ffmpeg as you need.

## What you write

One file, `docs/look/gates/2.12-screen/answer-codex.md`. Say at its top
which model you are (codex). Then: the ranking (best first), and for each
of 1, 2 and 3 its worst fault in one line, with where (file and second, or
file and place in the frame) you saw it. Nothing else.
