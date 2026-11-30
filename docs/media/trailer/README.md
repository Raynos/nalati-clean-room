# Trailers

Two cuts, 30 s and 15 s, each in landscape (1920x1080) and portrait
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

See "Re-shooting it" in `../README.md`, step 4. The shots are
recorded once per aspect; `cuts.json` takes frames from each by beat,
so a re-cut needs no new recording.
