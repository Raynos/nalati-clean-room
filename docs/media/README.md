# Nalati Grasslands media library

Pictures and short videos of the game as it is, organised so an agent
arriving cold can see what the game is, how it looks and plays, and why
it is built that way, before reading any code.

## The game in one paragraph

Nalati Grasslands is a single-player game that plays like one zone of
an MMO: a 500 x 500 m high Tian Shan valley, a Kazakh herders' steppe
that climbs from a braided river past the camp of Aq Bulaq to a
grassland in the sky under snow peaks, with burial mounds and a mini
dungeon under them. The hero is a young herder of Aq Bulaq who breaks
a wild stallion, carries a golden eagle, levels from 1 to 15 through
an eleven-quest main story, and ends it by beating Altyn Khan, the
Sleeper in Gold. It is phone first (portrait and landscape touch HUDs)
with a full desktop HUD, third person with first person for ranged
weapons, and is built in TypeScript with three.js and Rapier, no
server. The brief is `README.md` and the zone spec is
`ZONE-DESCRIPTION.md` at the repo root.

## How it is organised

Each folder has a README that shows its pictures inline. Every caption
says what is in the frame, where it is in the game (a place,
coordinates, or how to reach it) and why it is like that, pointing at
the doc or code that holds the reason. Where something is weak, the
caption says so and starts "Weak:".

| Section                         | What is in it                         |
|---------------------------------|---------------------------------------|
| [zone/](zone/README.md)         | Every part of the map                 |
| [golden/](golden/README.md)     | Fixed golden frames, HUD off          |
| [hud/](hud/README.md)           | The HUD in three layouts; every panel |
| [combat/](combat/README.md)     | Weapons, skills, enemies, elites      |
| [features/](features/README.md) | One showcase per system               |
| [clips/](clips/README.md)       | Gameplay videos, 10 s or less         |
| [trailer/](trailer/README.md)   | Two trailers, landscape and portrait  |

In all: 128 stills, each shot in portrait, landscape and desktop, so
384 takes (zone 44, golden 17, HUD 21, combat 25, features 21), 15
clips with their posters and 4 trailers, about 99 MB.

## What is not here yet

- The eagle in flight and its marks: the eagle is small at any
  distance the rider's camera can hold, and a lens aimed at it from
  the ground showed only sky. Two features stills and the combat
  still of the strike were dropped; the strike clip is kept but marked
  Weak.
- Lightning: the bolts fall on their own clock and none landed in
  frame within 30 s of game time, so the lightning still was dropped.
  Storms and rain are here (zone, golden, clips).
- Happenings (wolf raids, stampedes, ambushes): starting one by script
  did not stage it within the shot, so it was dropped.
- Four combat stills were dropped because the foe was hidden in tall
  grass or out of frame: Falcon's Riposte, the eagle strike, the Grey
  Mother and Kokzhal. The Grey Mother and Kokzhal are only reachable
  in Wolf Meadows' tall grass, which hides them by design.
- The zone's Lotus Ledge: a rock filled the frame from every lens
  tried.
- A clip of the Guardian of the Vault: his vault is small and the
  camera is pulled in against its walls, so twice the frame was only
  his legs. The still is in combat/.
- Sound in the clips: clips are silent by spec. The trailers carry the
  game's own score and effects, rendered offline.

## Below the floor

None. Every section is at or above its floor.

## Hooks added

None. Everything is driven from the page through the game's own
handle (`window.__game`) and its `?shots` capture flag, which already
existed: it turns off dynamic resolution and skips the title card and
does not change play. The patches the adapter makes (keep the hero
alive, stop natural spawns, phone pointer for touch layouts) are
page-side, in `tools/media/adapter.js`. `?dev` was never used.

## How it was shot

The portrait stills were shot from the production build of commit
`62b9bfe`, served locally, on 2026-12-01. Its game code is that of
`d3f733e`, which the clips and trailers were shot from on 2026-11-30.

**Shot again at ship 1 (2026-12-13), from the build of `56de194`.**
V1 stretched the frame on every screen that was not a phone's
(fixed in order 2.1a), so every landscape and desktop still (256
takes), all 15 clips and the four trailers were shot again from that
build with the same lists, `--view l,d` for the stills, and the
portrait stills were kept. A portrait still is therefore of `62b9bfe`
and the rest of `56de194`. The game's look has not changed beyond
what stage 1 and the stage-2 fixes on main changed (the gait model's
horses, the one wind, the talk camera, the slide on steep ground).
The captions were written for V1's frames and were not rewritten: a
caption that names a pixel or a pose may be a little off.

- **Stills** are shot three times, once per layout, each with that
  layout's own HUD: 402x874 portrait and 874x402 landscape (both
  rendered at device ratio 2 and scaled down), and 1440x900 desktop,
  JPEG quality 80. Golden frames keep the HUD off in all three. Each
  section README shows a shot's three takes in one row; click a take
  for its full size. Where a lens framed for one shape lost the rider
  or the foe in another, the shot carries a per-view override in
  `tools/media/shots.js` (a wider field of view, or the camera turned
  toward the subject).
- **Clips** are frame-stepped: the page runs on a fixed 60 Hz clock
  (`tools/media/init.js`), the shooter freezes the game every two
  simulation frames, takes a screenshot and thaws it, and ffmpeg
  assembles the frames at 30 fps (libx264, CRF 28, `+faststart`, no
  audio). CSS animations are paused with the game between frames.
- **Trailers** are recorded the same way at 1920x1080 and 1080x1920
  with the HUD off, cut to the beat of the game's own score, and
  scored offline from the game's audio code
  (`tools/media/trailer/audio.ts`).
- Every shot starts from a fresh save with `?media&shots` and the
  phone quality tier (`q=medium`; trailers `q=high`), a seeded RNG,
  natural spawns off. Most stage the scene directly: the story is
  stepped to the right quest, the hero is teleported, the hour and
  weather are set, enemies are spawned, the hero cannot die and the
  camera is held. That is staging, not play: the frames show what a
  player would see at that moment, but the moment was set up by
  script.

## Re-shooting it

The scripts are in `tools/media/` (its `README.md` lists each file).

```sh
# 1. build a committed HEAD in a scratch copy, outside the repo
mkdir -p "$TMPDIR/media-build"
git archive HEAD | tar -x -C "$TMPDIR/media-build"
ln -s "$PWD/node_modules" "$TMPDIR/media-build/node_modules"
(cd "$TMPDIR/media-build" && npx vite build)
node tools/media/serve.mjs --dir "$TMPDIR/media-build/dist" \
  --out "$TMPDIR/media-frames" --port 5211 &

# 2. shoot (one agent-browser session, closed at the end)
node tools/media/shoot.mjs list            # every id
node tools/media/shoot.mjs zone/ hud/bag   # sections and/or ids
node tools/media/shoot.mjs --view d zone/  # one view of a section
node tools/media/shoot.mjs all             # everything

# 3. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs

# 4. trailers: record both aspects, the card, the sound, then cut
node tools/media/trailer/shoot.mjs l all
node tools/media/trailer/shoot.mjs p all
node tools/media/trailer/shoot.mjs l --frames "$TMPDIR/media-frames" card
node tools/media/trailer/shoot.mjs p --frames "$TMPDIR/media-frames" card
node tools/media/trailer/render.mjs
node tools/media/trailer/cut.mjs "$TMPDIR/media-frames" docs/media/trailer

# 5. check, then clean up
node tools/media/check.mjs
kill %1; rm -rf "$TMPDIR/media-build" "$TMPDIR/media-frames"
```

`trailer/render.mjs` starts a Vite dev server with its cache under
`node_modules/`; run it from the scratch copy (with `node_modules`
holding links to the repo's packages) to keep the repo's own
`node_modules` untouched.

Judge every picture before committing it: reject a black or loading
frame, a clipped hero, debug overlays, or a frame that does not show
what its caption says.

Sizes: this folder is in git, so keep stills at their layout's CSS size (JPEG
q80), clips under about 3 MB each, trailers under 15 MB, and the whole
folder under 120 MB. Shoot in runs of under 40 stills: a long run
stalls.
