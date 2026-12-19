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
| [trailer/](trailer/README.md)   | The 30 s trailer, with sound          |

In all: 132 stills, each shot in portrait, landscape and desktop, so
396 takes (zone 45, golden 17, HUD 21, combat 26, features 23), 15
clips with their posters, and one trailer in three files (the master, a
web copy and a silent loop); about 151 MB.

## What is not here yet

- The eagle in flight and its marks: the eagle is small at any
  distance the rider's camera can hold, and a lens aimed at it from
  the ground showed only sky. Two features stills and the combat
  still of the strike were dropped; the strike clip is kept but marked
  Weak (shot again at V2 on the Kings Road, where the grass still hid
  the wolf).
- The caravan happening: started by script, no camels came into frame
  within the shot, so it was dropped. "Wolves at the Flock" is here
  (features/happening-wolves).
- Two combat stills are still dropped because the foe was hidden in
  tall grass: the Grey Mother and Kokzhal. Both are only reachable in
  Wolf Meadows' tall grass, which hides them by design.
- A clip of the Guardian of the Vault: his vault is small and the
  camera is pulled in against its walls, so the frame was only his
  legs. Not tried again at V2. The still is in combat/.
- Sound in the clips: clips are silent by spec. The trailer carries the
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

Every still, in all three layouts, and all 15 clips were shot again on
2026-12-15 from the production build of commit `ea626aa` (V2), with the
same lists, and every caption checked against its new frames and
rewritten where the frame had changed. The trailer was shot from commit
`3e6cf22` on 2026-12-18. V2 changed the game's look (the remaster), its HUD
(the quiet brass HUD in `src/ui/screen/`) and much of its story, so
the takes from `d3f733e` and `56de194` are all gone. Landscape and
desktop are not stretched (V1's bug, fixed in order 2.1a).

New at V2: zone/lotus-ledge, combat/falcons-riposte,
features/happening-wolves and features/lightning, all of them on the
old list of what was missing. The adapter gained `drawRanged` (the
swap button now opens a weapon wheel), `horse` (stands the steed at a
point), and clears the chat lines and the story's lines said on the
move from every take; the steed is set 3 m aside and 3 m ahead of a
rider on foot, so it stands beside him and no mount prompt shows.

Weak at V2 (each caption says why, after "Weak:"): corral,
lake-of-the-sleeping-sky, leopard-crags, ridge-of-riders-night (zone);
coiling-dragon-from-above (golden); bow-shot, horse-archer,
parthian-fan, crag-leopards, stone-warriors, barrow-wights,
rare-kaban-ata, elite-ak-bars (combat); whistle, kokpar, lightning,
hiding-in-the-grass (features); eagle-strike, horse-archer, kokpar,
barrow-wights (clips).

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
  assembles the frames at 30 fps (libx264, CRF 28, or 30 to 32 for the
  four busiest clips to stay under 3.5 MB, `+faststart`, no audio).
  CSS animations are paused with the game between frames.
- **The trailer** is recorded the same way at 1920x1080 with the HUD
  off, cut on a 120 bpm grid, scored offline from the game's own audio
  code (`tools/media/trailer/audio.ts`), and mastered over a layer of
  booms, risers and hits (`tools/media/trailer/design-30.json`). The
  first frame is the cover: no fade from black.
- Every shot starts from a fresh save with `?media&shots` and the
  phone quality tier (`q=medium`; the trailer `q=high`), a seeded RNG,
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
export MEDIA_URL=http://127.0.0.1:5211

# 2. shoot (one agent-browser session, closed at the end)
node tools/media/shoot.mjs list            # every id
node tools/media/shoot.mjs zone/ hud/bag   # sections and/or ids
node tools/media/shoot.mjs --view d zone/  # one view of a section
node tools/media/shoot.mjs all             # everything

# 3. captions: edit shots.js / clips.js after looking, then
node tools/media/readme.mjs

# 4. the trailer, all of it: records its 17 shots and the card, then the
#    score, the cut, the sound design, the review, the web copy and loop
AUDIO_PORT=5232 node tools/media/shoot.mjs --url http://127.0.0.1:5211 \
  --workers 2 trailer
#    again from the same frames, after a change to the edit or the sound
node tools/media/trailer/make.mjs --from "$TMPDIR/media-frames"

# 5. check, then clean up
node tools/media/check.mjs
kill %1; rm -rf "$TMPDIR/media-build" "$TMPDIR/media-frames"
```

`trailer/render.mjs` starts a Vite dev server with its cache under
`node_modules/`; run it from the scratch copy (with `node_modules`
holding links to the repo's packages) to keep the repo's own
`node_modules` untouched.

The trailer's files change only when its review passes; its strips are
in `tmp/trailer-make/review`. Add `--out tmp/try` to step 4 to try it
away from this folder.

Judge every picture before committing it: reject a black or loading
frame, a clipped hero, debug overlays, or a frame that does not show
what its caption says.

Sizes: this folder is in git, so keep stills at their layout's CSS size
(JPEG q80), clips under about 3 MB each, and the whole folder under
170 MB. The trailer runs at about 11 Mbps so grass, rain and dust never
block. `tools/media/floors.json` (`trailers.files`) caps the master at
45 MB, the web copy at 24 MB and the loop at 8 MB. Shoot in runs of
under 40 stills: a long run stalls.
