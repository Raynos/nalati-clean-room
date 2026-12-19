# The trailer

![Poster: the valley in morning light](nalati-trailer-30s-poster.jpg)

## Nalati Grasslands in 30 s

A high green valley opens under the snow peaks, and you cross it on
horseback. Race the herders, break a wild stallion, fight with bow,
lance and sabre at the gallop, stand up to a giant inside his own storm,
and follow a king in gold out of his burial mound to a duel in the
saddle. Every shot is the game itself, cut to its own score.

## The files

| File                            | What it is               | Size    |
|---------------------------------|--------------------------|---------|
| `nalati-trailer-30s.mp4`        | The master, 1080p, sound | 43.3 MB |
| `nalati-trailer-30s-web.mp4`    | The same, for a website  | 23.3 MB |
| `nalati-trailer-30s-loop.mp4`   | 720p, silent, no card    | 7.8 MB  |
| `nalati-trailer-30s-poster.jpg` | Frame 0 of the master    | 0.4 MB  |

Watch [the master](nalati-trailer-30s.mp4), [the web
copy](nalati-trailer-30s-web.mp4) or [the
loop](nalati-trailer-30s-loop.mp4). All are H.264 High at 30 fps. The
loop is the shots before the title card only, so it crops cleanly on a
tall screen.

The loop stops one frame short of 26 s, at 779 frames. This master holds
899 frames, not 900, and its card comes up on frame 779, one frame
early. A loop of 780 frames would flash the card at its end, so do not
cut it again from this master at 26 s.

- What: 17 shots and a card in three acts: the world (the valley, the
  waterfall, the kings' mound, the camp at dusk, the herd), the play
  (the Valley Sprint, the stallion, the sabre, the bow, the lance,
  kokpar, the wights), and the bosses (the Storm Walker, then Altyn Khan
  in his chamber, out of the mound and in the saddle).
- Where: every shot is a scene in `tools/media/trailer/shots.js`; the
  edit is `trailer-30` in `cuts.json`, the sound design
  `design-30.json`, the card `trailer.cards.t30` in
  `tools/media/adapter.js`. The storyboard and the checks are in
  [TRAILER-30.md](TRAILER-30.md).
- Why: a land lived on horseback, storms, the herd and a king under the
  hill (ZONE-DESCRIPTION.md; README.md "The bar").
- How: the HUD is off and every frame is recorded on a fixed clock. The
  edit is cut on a 120 bpm grid. The sound is the game's own score and
  effects, rendered offline, over a layer of booms, risers and hits.
  Staging is the same as the stills: the story is stepped to the right
  quest, foes are spawned, the hero cannot die, cameras are held.

## Remaking it

```sh
node tools/media/trailer/shoot.mjs l t30-valley ... card-t30
node tools/media/trailer/render.mjs trailer-30
node tools/media/trailer/cut.mjs "$TMPDIR/media-frames" "$TMPDIR/cut" \
  trailer-30 --aspect l
node tools/media/trailer/polish.mjs \
  --video "$TMPDIR/cut/nalati-trailer-30s.mp4" \
  --score "$TMPDIR/media-frames/trailer-trailer-30.wav" \
  --design tools/media/trailer/design-30.json \
  --out docs/media/trailer/nalati-trailer-30s.mp4
node tools/media/trailer/review.mjs \
  docs/media/trailer/nalati-trailer-30s.mp4 --out "$TMPDIR/review" --card 26 \
  --cuts 2,4,5.5,7,8,11,13,14,15.5,17,18,20,21.5,22.5,24,25,26
```
