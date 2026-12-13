# Comparison pages

The instrument for V2-BUILD.md section 8 (order 0.3): a local page that
shows two clips or stills side by side, unnamed and matched, with its
controls, and the tools that make the clips. Everything runs from the repo
root on Node 22+, with ffmpeg and agent-browser.

| File          | What it does                                          |
|---------------|-------------------------------------------------------|
| `page.mjs`    | Manifest to page folder and key                       |
| `serve.mjs`   | Serves a page, with the byte ranges seeking needs     |
| `capture.mjs` | One seeded capture of V1's horse at a walk            |
| `plant.mjs`   | The same capture twice: clean, and with one fault     |
| `ride.mjs`    | V1 at 402 by 874, in the saddle, for a reviewer's own |
|               | approach by real input                                |
| `walk.js`     | Page side: the walk scene, for the media kit's runner |
| `faults.js`   | Page side: the faults, set through `window.__game`    |
| `reviews/`    | One manifest a review                                 |

## A page

```sh
node tools/compare/page.mjs tools/compare/reviews/<review>.json
```

It writes `docs/look/gates/<review>/page/` (open `index.html`) and
`docs/look/gates/<review>/key.json`. The key is the lead's: the page never
names or loads it. Every side is encoded the same way (the manifest's frame
size, letterboxed, its rate and its length, muted, H.264), so the encoding
gives nothing away. Which pair comes first and which side is A are drawn
from the manifest's seed. File names are hashes. Our captures go to
`page/media/` and are committed; reference media from `~/projects/game-demos/nalati-side/refs` goes
to `page/refs/`, which git ignores, so the pack's media is never committed
(`.gitignore`). A page holding refs is complete only on a machine with the
pack.

On another machine, or after a worktree is gone, fill `page/refs/` again
from the pack without our raw captures:

```sh
node tools/compare/page.mjs tools/compare/reviews/<review>.json --refs-only
```

It replays the manifest's seeded draws, so it writes the same names the key
holds (it checks them against the key, and writes nothing if they differ),
and it never touches `page/media/`, `index.html` or the key. A full build
checks every source first and builds beside the old page (`page.new/`),
swapping it in only when whole, so a missing raw capture never costs the
committed page. A side of ours may name `copy`, its committed copy under
`docs/look/gates/<review>/captures/`, used when the raw capture under
`tools/compare/out/` is gone.

A pair may set its own `frame` (`width`, `height`, `secs`; the rate is the
page's), so a phone clip at 402 by 874 or a 7 s reference sits on a page of
960 by 540 clips at 8 s. A pair may hold a clip beside a still, for a
reference that exists only as a still: the page plays the clip and shows the
still. `bar` names the ledger row, for the key only.

To serve it: `node tools/compare/serve.mjs <review>`, which prints its
address (the first free port above 26184). It sends byte ranges, which a
video needs to seek; without them (python's `http.server`, the media kit's
`serve.mjs`) the frame slider sends every clip back to its first frame.

## Captures

`capture.mjs` opens a built game (default `dist/`; `--control` is untouched
V1 at the main checkout's `.control/dist`) under the media kit's `?media`
mode: a fresh save, a seeded `Math.random` and the fixed 60 Hz clock
(`tools/media/init.js`). It puts `walk.js` and `faults.js` into the page from
outside, through `window.__game`, as the lens assert does; nothing is added
to the game. The horse is V1's own, bare and loose as the film's horses
are, walking a straight line on the Kings Road by V1's own free-walk code at
V1's walk pace, with V1's gait rig. The lens tracks him at a fixed offset.

It records every simulation frame and resamples to the clip's rate by the
nearest frame (60 to 24 alternates 2 and 3 frames). Film is 24 fps, and
changing the game's clock to 48 Hz to land on 24 exactly would break the
rule that every machine runs on the 60 Hz clock.

Two takes of one scene are the same picture: the scene sets the shader
clock and the game clock to fixed values at staging, because V1's first
frame takes its length from the wall clock (`Game.start`). `plant.mjs
--repeat` checks it.

## Faults

`plant.mjs --fault <name>` takes the same seeded capture twice, clean and
with the fault, and writes where the two differ (`diff-<fault>.png`,
`plant.json`). The game draws the fault; no picture is touched, and film
never is.

| Fault    | What is wrong                                            |
|----------|----------------------------------------------------------|
| `sink`   | The horse drawn 5 cm low: hooves 5 cm into the ground    |
| `hoof`   | The left fore hoof plants 6 cm forward along its stride  |
| `shadow` | The horse casts no shadow                                |

`sink` lowers the horse for `Steed.update`'s call only, so physics and the
camera are untouched. `hoof` turns leg 0 at the hip in the vertex shader (V1
poses legs there, from one shared phase), in the colour and shadow shaders
both. `shadow` takes the horse out of the shadow pass.
