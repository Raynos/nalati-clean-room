# The two hands, in the engine: a slice of each

Order 0.6 chose between two pages for the hand, P and Q, on paper
(`docs/look/gates/0.6-hand/RESULT.md`). Neither was in the engine. This is a
slice of each in the game's own renderer, behind a flag, so they can be seen
standing and moving at the corner. It is a slice to look at. It is not the
finished look, and it meets no bar.

- `?hand=p` draws the corner by P (`docs/look/hand/candidate-2.md`, the page
  that won and is now `docs/look/hand/HAND.md`).
- `?hand=q` draws it by Q (`docs/look/hand/candidate-1.md`).
- With no flag the game is as it was. `tools/look/hand-same.mjs` builds the
  land's materials from the source before the slice and after it and finds
  all 16 sets of shader text, starting uniforms and grass blades the same,
  byte for byte.

To open one: `pnpm dev`, then `http://localhost:5173/?hand=p` (or `q`). All of
it is in `src/gfx/hand.ts`, spliced into the shared shader chunks and empty
when off (the graphics bible, 1.8b).

## What is here

| Path | What |
|------|------|
| `boards/<cam>.jpg` | P, Q and the target at 13:00, side by side |
| `boards/<cam>-hours.jpg` | P over Q at 08:00, 13:00, 18:30, 21:30 |
| `boards/phone.jpg` | P over Q on the phone, five cameras, 13:00 |
| `p/`, `q/` | the 25 frames of each hand |
| `ride-p.mp4`, `ride-q.mp4` | 8 s, 402 x 874, a trot through A1's view |
| `watch/` | three stills of the herd, for the far-body watch item |
| `engine-plain/` | the same build with no flag, for reviewers only |

The cameras are A1, B1, C1, D1 and E1 of `docs/look/cameras/corner.json`. Each
folder of frames has four desktop frames a camera (2560 x 1440) and one phone
frame at 13:00 (402 x 874 at 2), shot by `tools/look/shoot-cameras.mjs` on
build `d124609`. Each of the three runs ended `shoot-cameras: OK 25 of 25
frames` with no page error. The phone frames are a phone's window on the
game's `high`, as that tool takes them; the game has no phone tier yet. The
targets on the boards are `docs/look/corner/targets/<cam>-target.jpg`.

No board holds a frame of the plain build. `engine-plain/` holds its 25 frames
and the same ride (`ride-plain.mp4`), so a reviewer can tell what a hand
changed from what was already there.

The rides start at (1.5, 252) heading north at a trot, with the game's own
riding camera, at 13:00. They pass A1's place (1.5, 232) near the fourth
second and end at (1.5, 212). They are 30 frames a second from the 60 Hz
frames. `tools/compare/capture.mjs` made them and stops on a page error; it
met none.

## What `?hand=p` draws

P's rules, as its page states them, and how far the slice takes each.

| P's rule | In the slice |
|----------|--------------|
| Nothing finer than distance / 150 | Ground and far land: yes |
| Three values, the turn a step | Lit and shade; the accent is left out |
| The step jittered at each vertex | Ground, trees, rocks: yes |
| Edges found by the sun | Cast shadows cut clean at one edge |
| Haze in steps | A tree takes the air at its foot, as one |
| Grass: blades to 5 m | Yes, in clumps of 3 to 5 |
| Grass: one card a clump to 60 m | Yes, a toothed card of 3 or 4 points |
| Grass: beyond, the ground's swaths | Yes |
| Firs past 300 m are one belt | Yes, one dark value |
| Fill on leaves and grass greyed | Yes, by half |
| No normal maps on the land | Yes: the brush normal is off |
| A body under three strokes is cut | Horses past 28 m, sheep past 15 m |

The far body is P's one rule about bodies. A four-legged body past 26.6 times
its hip height, and a person past 23 m, is drawn as its own flat colours with
no light across it: no form, no sheen, no gloss. That distance is where the
body is about 50 px tall on a 402 x 874 phone. It is a fixed distance, not a
measure of the body on the screen, so on a desktop the cut comes while the
body is larger.

Left out of P:

- The hours' palette. Both hands keep the game's own colours, so the boards
  show the hand and not a colour change. P's olive grass and quieter sun are
  not here.
- The accent, the third value.
- Stepped haze on the ground and the far ranges. The ground's haze is still
  continuous, and the far ranges are one mesh, not three layers.
- The fringe of cards on a near crest, the rim of the hour's light at 08:00
  and 18:30, and terrace lines on a slope.
- Near bodies, the sky, water, yurts, the bridge, fences, pennants and
  particles are V1's.

## What `?hand=q` draws

| Q's rule | In the slice |
|----------|--------------|
| A stroke is one flat shape | Ground, far land, trees, rocks: yes |
| A hundredth of its distance wide | Yes, and four times as long |
| Its long side lies the way it goes | See the list below |
| Fewer values with distance | Three near, two past about 140 m |
| Edges hard or gone, never blurred | Yes on the land and the clouds |
| The turn takes a tenth of the form | A narrow half-tone band, near only |
| Grass in clumps of 5 to 9 | Yes, sharing root, height, lean, colour |
| Blades stop near 40 m | Yes; beyond, strokes on the ground |
| Clouds in two values | Yes, with a hard edge |

Where Q's stroke points:

- flat ground and roads: along the prevailing wind;
- a slope: down its fall line, in sixteenths of a turn;
- rock: along its bedding, level;
- a crown: down the hang of the twig, wrapped round the tree;
- a far slope's face: the fall line, or the bedding where it is rock.

Strokes are fixed to the world, so they ride with the ground and do not swim
across it. They double in size with distance, and each coarse stroke changes
over whole at its own distance, not all on one line.

Left out of Q:

- The hours' palette, as for P.
- The live wind. A stroke's direction on open ground is a fixed bearing
  (0.8, 0.6), so strokes never turn. The wind code is read and not changed.
- One value a plane at 2 km: the far land stops at two.
- Bodies. Q has no rule that changes them, so people and animals are V1's.
- Water, yurts, the bridge, fences, pennants and particles are V1's.

## Frame time

The media kit's bench (`tools/media/bench.mjs`) times the phases of a shoot,
not a frame, so it cannot answer this. The figures below are from
`tools/look/hand-bench.mjs`: camera A1 at 13:00, staged and frozen through the
media kit, then 200 frames drawn back to back, each timed through
`gl.finish()` (the graphics bible, 1.8d). Six rounds with the order turned
each round; the figure is the median of the rounds' medians. Desktop, this
machine (a shared Mac, headless Chrome). It is not a phone's time.

| View | Build | Frame | Range | Draws | Triangles |
|------|-------|-------|-------|-------|-----------|
| Phone, 643 x 1398 | plain | 2.2 ms | 1.9 to 2.8 | 170 | 1,426,606 |
| Phone, 643 x 1398 | P | 1.9 ms | 1.7 to 2.3 | 169 | 1,269,979 |
| Phone, 643 x 1398 | Q | 1.9 ms | 1.7 to 2.1 | 169 | 1,286,704 |
| Desktop, 2560 x 1440 | plain | 4.7 ms | 3.9 to 4.8 | 265 | 1,810,257 |
| Desktop, 2560 x 1440 | P | 3.3 ms | 2.9 to 3.9 | 264 | 1,411,327 |
| Desktop, 2560 x 1440 | Q | 4.0 ms | 3.0 to 4.2 | 264 | 1,453,445 |

The phone view is the kit's (402 x 874 at 2, the game's `medium`, which caps
the pixel ratio at 1.6). The desktop is the look cameras' (`high`).

Neither flag costs frame time here: P is 0.3 ms under plain on the phone view
and 1.4 ms under on the desktop, Q 0.3 ms and 0.7 ms under. Read that with
care. Both hands draw far less grass than V1 (blades stop at 60 m and 40 m,
where V1's go to 120 m on `medium` and 150 m on `high`), which is 140,000 to
400,000 fewer triangles, and that saving hides what the new fragment work
costs. Q's fragments look dearer than P's: over the six rounds Q was 0.7 ms
over P on the desktop with 3% more triangles. A later single round on a
quieter machine had the two level at 2.8 ms (plain 3.8 ms), so take that as
a hint and no more. The rounds overlap, and differences under about half a
millisecond are inside the noise.

## The watch items

The three faults named against P at order 0.6, and what the slice shows.

**Mid-distance horses flattened to silhouettes: seen.** No corner camera has
a horse at that distance, so `watch/` has the herd. In
`watch/horses-p-20m.jpg` the near horses have form and the ones behind them,
past 28 m, are flat cut shapes with no light on them; the change falls
inside one herd. `watch/horses-p-40m.jpg` is the whole herd flat, and
`watch/horses-q-40m.jpg` is the same view with bodies left alone. The far
horses are still large on the screen when they go flat, as Codex said.

**A stepped light may read as cel-shaded: seen.** With no stroke direction,
P's ground is flat swaths with clean curved edges, and its tree shadows are
flat blots. On A1, B1 and E1 it reads as a cut-paper or vector picture more
than a painted one. Q's directed strokes are what stops the same step from
reading that way on its side of the boards.

**A jittered step may crawl on terrain as the camera moves: not seen on the
ride, with a limit.** The jitter is fixed to the vertices, so the step rides
with the ground. `tools/look/hand-flicker.mjs` counts the pixels that jump
more than 24/255 in luma and are back the next frame:

| Ride | Ground | Far land |
|------|--------|----------|
| plain | 0.24% | 0.23% |
| P | 0.27% | 0.29% |
| Q | 1.52% | 0.39% |

P's ground flickers about as much as the plain build's. What P does show in
motion is its swaths changing shape as the rider nears them, because the
finest mark is a share of the distance; it is slow, and it is the rule
working, but watch for it on the road in `ride-p.mp4`. The limit: the ride is
at 13:00 on nearly flat ground, where the step between lit and shade is far
from the surface's angle. A low sun on a slope is where a jittered step
would crawl, and no clip here tests that.

Q has its own fault, which the choosing did not name: its ground flickers six
times as much as the plain build's on the ride. The strokes' thin hard ends
cross pixels as the camera bobs, and coarse strokes change over whole as the
rider nears. See the road's edges in `ride-q.mp4`.

## Rough edges, known

- P's clump cards are spiky teeth, plainest at C1 and E1.
- Q's far range still shows some long upright bars at 18:30.
- Q's stroke ends on the bank read as a saw edge where grass meets gravel
  (B1, A1).
- The 40 m herd stills were shot from inside a fir, which the game fades to
  dots near the lens.

## Small things decided

- Colours are the game's own under both hands (the bible's law 3: a target's
  colour is never matched).
- Far stands of every kind, poplars too, become P's belt past 300 m.
- Q's strokes are fixed to the world, not turned to the eye.
- Q's light step is worked out at each fragment with one jitter a stroke; the
  surface's angle is not read at the stroke's middle.
- Q's leaf strokes are the game's leaf clusters made narrow and long, with the
  stroke field wrapped round the tree.
- Cast shadows are cut at 0.7 of the soft shadow in both hands, so thin leaf
  shadow is kept.
- The rides are at a trot, and at 30 frames a second, so flicker is not
  hidden by resampling.
- The plain ride and the herd stills were added; the brief did not ask for
  them.
