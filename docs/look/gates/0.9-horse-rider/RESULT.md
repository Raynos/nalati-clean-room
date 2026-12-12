# 0.9 the horse and the rider: controls

| Control             | Codex                     | Opus                      |
|---------------------|---------------------------|---------------------------|
| Identical pair (5)  | no difference, 192 frames | no difference, 192 frames |
| Planted fault (9)   | found: B horse 3-4 px low | found: B horse ~3 px low  |
| Own view (12)       | judged: trot, 5 m         | judged: gallop, 6 m       |

Slot 5 is `b1-canter-10m` twice. Codex: "The decoded picture is
identical across all 192 frames." Opus: every decoded frame identical
(PSNR infinite), and the same footage as the game side of pairs 7 and 9.

Slot 9 is the same capture clean (A) and with `sink`, the horse 5 cm low
(B). Codex: B's horse is "about three to four picture pixels lower" at
frames 1, 11, 49, 97 and 192, the rider's hat and upper body aligned; the
near forehoof loses its toe at the contact line. Opus: the two differ "in
every frame from f0 to f191, and only on the horse"; B's horse is 2 to 3
px lower, the rider's hat at the same row. Both found it and said where.

Own view (pair 12). Codex: a captured 8 s trot on the Kings Road at
16:30, lens 5 m off, 35 degrees behind broadside, 1.2 m up, and a ride by
hand at 402 by 874 (stick pushes of 14, 28, 56 px, a camera drag).
Opus: a captured gallop, lens three-quarter from behind (angle -35), 6 m
off, 1.6 m up, fov 45, dusk 18.6, and a ride by hand at 402 by 874 at
18:30 (a walk, a trot, a gallop, a drag). Opus threw out a second batch
of ride screenshots because another reviewer was using the same session
name (`nalati-review-2`) at the same moment; nothing in its answer rests
on them.

Notes for the lead:

- B19's clip is the pack's 7 s, not ten. Both reviewers judged the 7 s;
  codex marks the full ten seconds "cannot judge".
- Both marked motion against a still "cannot judge" on pairs 3 and 6
  (B3's references are stills).
- Codex pair 10: matched 80 m footwork "cannot judge" (the reference is
  250 m). Opus pair 10: judged "partly", distances not matched. Opus
  pair 11: the reference is a canter or gallop, not a trot; judged ours
  against what a trot is.
- Codex pair 12 says "A and B differ" about its own view (A its capture,
  B its live ride), a use of the words the page did not give.
- Models as each answer states them: codex "GPT-6 (Codex)"; opus
  "Claude Opus 5.5, claude-opus-5-5".

## The key

Slot numbers are the page's pair numbers. A and B are the page's sides.

- Pair 1, B1, comparison:
  A ref sotc-agro-10m-gallop-clip-01; B ours b1-gallop-10m
- Pair 2, B19, comparison:
  A ref film-herd-4m-gallop-clip-01-phone; B ours b19-run
- Pair 3, B3, comparison:
  A ref rdr2-rider-2m-chestup-front-01; B ours b3-chest-walk-1300
- Pair 4, B1, comparison:
  A ref rdr2-horse-3m-canter-clip-01; B ours b1-canter-3m
- Pair 5, B1, identical:
  A ours b1-canter-10m-clean; B ours b1-canter-10m-clean (same encode as the other side)
- Pair 6, B3, comparison:
  A ref rdr2-rider-2m-chestup-mist-01; B ours b3-chest-canter-1830
- Pair 7, B1, comparison:
  A ours b1-canter-10m-clean; B ref film-rider-10m-canter-paddock-clip-01
- Pair 8, B1, comparison:
  A ours b1-herd-35m; B ref nalati-herd-35m-clip-01
- Pair 9, B1, planted:
  A ours b1-canter-10m-clean; B ours b1-canter-10m-sink (PLANTED: sink)
- Pair 10, B1, comparison:
  A ref film-rider-250m-sagebrush-clip-01; B ours b1-walk-80m
- Pair 11, B1, comparison:
  A ref sotc-agro-22m-trot-clip-01; B ours b1-trot-22m
- Pair 12, own view: no key; the reviewer's choice.

Answers: answer-codex.md, answer-opus.md. Both are in this folder; the
fault list is `docs/look/gates/0.9-FAULTS.md`.
