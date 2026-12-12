# 0.9 people and beasts: controls

| Control             | Codex                     | Opus                      |
|---------------------|---------------------------|---------------------------|
| Identical pair (7)  | no difference, 192 frames | no difference, 192 frames |
| Planted fault (9)   | differ; no windup named   | differ; no windup named   |
| Own view (11)       | judged: smith, by hand    | judged: beasts and smith  |

Slot 7 is `b6-grass-1300-clean` twice. Codex: "All 192 decoded frames
match." Opus: "the pixels are identical on all 192 frames", and identical
to pair 3's clip and pair 9's B.

Slot 9 is the clean capture (B) and the same capture with `windup`, every
windup removed (A). Both said A and B differ and said where, but neither
named windups, or said which side lacked them.

- Codex: "A and B differ in break, flank and hit timing." The two match
  through about frame 37 (1.50 s); then A lifts a wolf upright at frames
  41-49 where B's pair is still low in the grass, A has a wolf close
  beside the player at frames 53-61 where B's head-on bounds are just
  starting, and A flashes at frame 140 against B's 143.
- Opus: "Yes, from about frame 43 (1.75 s). Frames 1-42 match apart from
  encoder noise"; then the wolves "take different paths", at frames 43,
  49, 61, 73, 145, 176 and 187, A rearing earlier and closer.

So both found that the two clips differ and where it starts (frame 37 to
43); neither said a windup was missing. The lead decides whether that is
"found".

Own view (pair 11). Codex: a person met by hand, the smith Temirkhan at
the forge, from the saddle on the grass outside camp at 13:00 at 402 by
874; its A is the smith's tile from pair 1, its B its first dialogue
still. Opus: a captured 8 s beasts-and-dead shot (`capture.mjs --scene
compare/beasts`, wolf, boar, leopard, raider, ghost and wight at 18 m,
lens 1.3 m, hour 19.4), which put the lens on the same rise as pairs 4
and 10 and not where it asked with `at`; and two rides by hand to the
camp at 30,120,3.4 at 13:00, where it reached the smith.

Notes for the lead:

- Codex marks as "cannot judge" a completed win in pairs 5 and 6, the
  dead told apart by kind in pair 10, and a step cycle or idle behaviour
  from a still (pair 4 B, pair 8).
- Both reviewers for pair 2 (a rider at night) answered "what is coming,
  and when did you know": codex frames 19-25 and 61-67; opus wolves by
  frame 37 and the first bite at frame 145.
- Opus pair 8 notes B is "byte for byte the same image as pair 1's A".
- Codex pair 11 is a "by hand" job and names the A/B of its own stills;
  there is no paired timecode.
- The two reviewers disagree on the smith's talk prompt: codex got
  "Talk to Temirkhan" after a stronger hold; opus saw "No talk prompt ...
  within about 5 m".
- Models as each answer states them: codex "Codex (GPT-6)"; opus "Claude
  Opus 5.5, claude-opus-5-5".

## The key

Slot numbers are the page's pair numbers. A and B are the page's sides.

- Pair 1, B4, comparison:
  A ours b4-faces; B ref rdr2-faces-1m-pair-01
- Pair 2, B6, comparison:
  A ref rdr2-rider-6m-dark-silhouette-01-phone; B ours b6-grass-2130
- Pair 3, B6, comparison:
  A ref film-wolf-15m-grass-hide-01-phone; B ours b6-grass-1300-clean
- Pair 4, B5, comparison:
  A ours b5-wolf-walk; B ref film-wolf-20m-pond-walk-01
- Pair 5, B14, comparison:
  A ref wwm-fight-8m-night-01-phone; B ours b14-sabre
- Pair 6, B14, comparison:
  A ref wwm-melee-15m-fire-01-phone; B ours b14-bow
- Pair 7, B6, identical:
  A ours b6-grass-1300-clean; B ours b6-grass-1300-clean (same encode as the other side)
- Pair 8, B4, comparison:
  A ref bdo-faces-3m-duo-01; B ours b4-faces
- Pair 9, B6, planted:
  A ours b6-grass-1300-windup (PLANTED: windup); B ours b6-grass-1300-clean
- Pair 10, B5, comparison:
  A ours b5-plate; B ref film-wolf-20m-pond-stand-01
- Pair 11, own view: no key; the reviewer's choice.

Answers: answer-codex.md, answer-opus.md. Both are in this folder; the
fault list is `docs/look/gates/0.9-FAULTS.md`.
