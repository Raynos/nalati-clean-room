# Trailers

A polished 30 s cut (landscape, below), and two older cuts, 30 s and
15 s, each in landscape (1920x1080) and portrait
(1080x1920), H.264 at 30 fps with sound. Every shot is the game itself
with the HUD off, recorded frame by frame on the fixed clock; the edit
is cut to the beat of the game's own score at 150 bpm, and the sound
is the game's own music and effects rendered offline
(`tools/media/trailer/audio.ts`). The last four seconds are the title
card. Staging is the same as the stills: the story is stepped to the
right quest, foes are spawned, the hero cannot die, cameras are held.

| File                                                   | Length | Size      |
|--------------------------------------------------------|--------|-----------|
| [nalati-30s.mp4](nalati-30s.mp4)                       | 30 s   | 1920x1080 |
| [nalati-30s-portrait.mp4](nalati-30s-portrait.mp4)     | 30 s   | 1080x1920 |
| [nalati-15s.mp4](nalati-15s.mp4)                       | 15 s   | 1920x1080 |
| [nalati-15s-portrait.mp4](nalati-15s-portrait.mp4)     | 15 s   | 1080x1920 |
| [nalati-trailer-30s.mp4](nalati-trailer-30s.mp4)       | 30 s   | 1920x1080 |

## The polished 30 s cut (new)

[nalati-trailer-30s.mp4](nalati-trailer-30s.mp4): 1920x1080, 30 s,
about 11 Mbps, 43 MB, with sound. The newest cut; the four cuts below
are kept as they were.

![Poster, polished 30 s](nalati-trailer-30s-poster.jpg)

The valley in morning light, the waterfall, the kings' mound at
evening, the camp fire at dusk and the wild herd; then the Valley
Sprint, the stallion breaking, the sabre's whirlwind in a wolf pack,
the bow and the lance at the gallop, kokpar and the wights of the Hall
of the Forty; then the Storm Walker inside his
storm, Altyn Khan in his gold chamber, the mound bursting and the duel
in the saddle; then the title over the herd. The hero faces the lens
or is flanked at the gallop, every blow lands on a foe in frame, and
no marker, ring or number shows in the world.

- What: everything the zone is proud of in thirty seconds, cut to a
  120 bpm grid with the game's own score pinned to it, and a
  sound-design layer over it.
- Where: the storyboard, the pride list and the thirty-point bar it
  was held to are in [TRAILER-30.md](TRAILER-30.md); the edit is
  `trailer-30` in `tools/media/trailer/cuts.json`, the shots are the
  `t30-*` scenes in `tools/media/trailer/shots.js`.
- Why: the earlier cuts were shot from behind the rider and held some
  shots too long; this one shows the rider's face, cuts on the beat
  and shows the breadth of the zone (ZONE-DESCRIPTION.md).

## The 30 s cut

![Poster, 30 s](nalati-30s-poster.jpg)

Dawn over the valley from above the River Road, a sunset gallop down
the Wolf Road, the wild herd on the sky meadow, kokpar, the sabre in a
wolf pack, horse archery at the gallop, the stone warriors at dusk,
the ghost riders at night, the Storm Walker on Tengri's Table, the
wights of the barrow, and Altyn Khan in his gold chamber; then the
card. The score moves title, gallop, combat, boss, victory.

- What: the zone's arc in the order a player meets it, from the camp
  valley to the final boss.
- Where: every shot is a scene from `tools/media/trailer/shots.js`
  with its place and hour; the edit is `tools/media/trailer/cuts.json`.
- Why: a land lived on horseback, storms, the herd, the eagle and a
  king under the hill (ZONE-DESCRIPTION.md; README.md "The bar").

![Poster, 30 s portrait](nalati-30s-portrait-poster.jpg)

## The 15 s cut

![Poster, 15 s](nalati-15s-poster.jpg)

The valley, the gallop, the herd, the wolves, the ghost riders, the
Storm Walker and Altyn Khan, then the card.

![Poster, 15 s portrait](nalati-15s-portrait-poster.jpg)

## Re-cutting

The polished cut has its own steps (landscape only, then the sound
layer over the cut, then the outside check):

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

For the older cuts:

See "Re-shooting it" in `../README.md`, step 4. The shots are
recorded once per aspect; `cuts.json` takes frames from each by beat,
so a re-cut needs no new recording.
