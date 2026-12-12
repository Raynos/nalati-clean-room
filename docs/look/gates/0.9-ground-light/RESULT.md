# 0.9 ground, light, weather and wind: controls

| Control             | Codex                     | Opus                      |
|---------------------|---------------------------|---------------------------|
| Identical pair (11) | no difference, 192 frames | no difference, 192 frames |
| Planted fault (2)   | found: A shadowed, B lit  | found: shadow, f43-143    |
| Own view (15)       | judged: ford, 06:00       | judged: ford, 06:12       |

Slot 11 is `b9-walk-1830-clean` twice. Codex: "The 192 decoded frames
match." Opus: "Every one of the 192 decoded frames is identical", and
frame-identical to pair 2 A and pair 12 A.

Slot 2 is the clean capture (A) and the same capture with `shadow`, the
horse unshadowed (B). Codex: from frame 1 to 192 A has a long dark
blue-violet cast shadow on the road to the right of the horse's feet
(check the road ahead of the leading hoof at frames 25, 97 and 169); in B
that strip stays lit; no other visible change. Opus: the two differ "in
one place only: the long shadow on the road ahead of the horse": the
clips match to frame 42, then B's stripe fades while A's stays dark, the
gap widest at frames 77-108 (3.2-4.5 s), the strip at x 580-960,
y 334-348, converging again by frame 143. Both found it and said where.

Own view (pair 15). Codex: the ford bridge at 06:00 at (1.5, 219), the
live mounted camera a few metres behind the rider, ridden by hand at 402
by 874; it set its still against the river-bank reference from pair 1
(the page offered no other). Opus: the ford at (1.5, 212) facing north at
06:12, clear, by `ride.mjs --at 1.5,212,3.14 --hour 6.2`, with walk, look
and shot commands; it chose the ford because pair 1 "claims a river bank
at first light" and showed neither.

Notes for the lead:

- Opus found by pixel work that pair 2 A, pair 11 A and B and pair 12 A
  are the same footage; pair 8 B and pair 14 B are the same game clip;
  pair 1 B and pair 13 A are one camera at two hours.
- Codex marks the mane response "cannot judge" on pairs 8 and 14. Both
  marked sound and touch "cannot judge".
- Opus pair 13: A "is not a 2 km view". It reads it as the pair 1 camera
  at noon.
- Models as each answer states them: codex "Codex (GPT-6)"; opus "Claude
  Opus 5.5, claude-opus-5-5".

## The key

Slot numbers are the page's pair numbers. A and B are the page's sides.

- Pair 1, B9, comparison:
  A ref rdr2-rider-4m-mist-lake-01; B ours A1-0800
- Pair 2, B9, planted:
  A ours b9-walk-1830-clean; B ours b9-walk-1830-shadow (PLANTED: shadow)
- Pair 3, B9, comparison:
  A ref rdr2-rider-5m-night-stars-01; B ours b9-walk-2130
- Pair 4, B9, comparison:
  A ours b9-walk-0800; B ref rdr2-rider-8m-dawn-mesa-01
- Pair 5, B8, comparison:
  A ref photo-yurt-8m-door-chimney-01; B ours b8-yurt-8m
- Pair 6, B9, comparison:
  A ours b9-walk-1300; B ref rdr2-horse-5m-day-grass-01
- Pair 7, B10, comparison:
  A ours b10-storm-close; B ref rdr2-storm-approach-clip-01-phone
- Pair 8, B11, comparison:
  A ref tsushima-grass-gust-clip-01; B ours b11-gust
- Pair 9, B8, comparison:
  A ref rdr2-rider-8m-forest-road-clip-01-phone; B ours b8-road-ride
- Pair 10, B7, comparison:
  A ours b7-grass-pan; B ref film-featergrass-1m-wind-clip-01
- Pair 11, B9, identical:
  A ours b9-walk-1830-clean (same encode as the other side); B ours b9-walk-1830-clean
- Pair 12, B9, comparison:
  A ours b9-walk-1830-clean; B ref rdr2-rider-6m-dusk-road-01
- Pair 13, B7, comparison:
  A ours A1-1300; B ref nalati-valley-2km-peaks-01
- Pair 14, B11, comparison:
  A ref film-barley-5m-wind-clip-01; B ours b11-gust
- Pair 15, own view: no key; the reviewer's choice.

Answers: answer-codex.md, answer-opus.md. Both are in this folder; the
fault list is `docs/look/gates/0.9-FAULTS.md`.
