# 0.9 hands and screens: controls

| Control             | Codex                     | Opus                      |
|---------------------|---------------------------|---------------------------|
| Identical pair (5)  | identical stills          | identical, byte for byte  |
| Planted fault (4)   | found: horse-head moved   | found: button off the rim |
| Own view (12)       | judged: ride, all verbs   | judged: ride, all verbs   |

Slot 5 is `b12-arc-ride-clean` twice. Codex: "A and B are identical
stills." Opus: "the same image, byte for byte", and the same as pair 4 A
and pair 6 B.

Slot 4 is the clean still (A) and the same still with `getdown`, the
get-down button off the thumb arc (B). Codex: the horse-head control,
fully visible near (366, 558) in A, "vanishes from that slot and
reappears around (402, 308), cut through by the right edge below the
settings gear" in B; no other player-visible change. Opus: A's button is
at (366, 558) right of the shield; B's slot is empty and "a round button
is clipped off the right edge at about (397, 308), just under the
settings gear", only its left half showing. Both found it and said where.

Own view (pair 12): the play job by hand at 402 by 874. Codex: rode the
Kings Road at 10:30 (stick pushes, a 240 px then 200 px swipe to look
back), tapped the small bow then the big button to draw, got down with
the horse-head, held the shield, tapped the flask twice (full health both
times, so mending under damage is "cannot judge"), whistled and swung up,
opened the map, Journal, Saddlebags and Rest a Moment; and the corral
fence at dusk ("Aqboz balks"). Opus: rode at a gallop, looked back
(250 px drags), switched to the bow and drew, tapped the crosshair
button, got down, guarded, tried the swirl, flask and lines-and-arrow
looking for "mend", whistled and swung up, opened the four screens; it
says "every one of the eight hands can be done" and "I hunted and
failed" on mend.

Notes for the lead:

- Codex marks a still's persistence over a ride "cannot judge" (pair 9,
  B21, where the reference is a still).
- Codex marks the feel of thumb reach and press feedback "cannot judge"
  from stills, and mending under damage; opus marks sound and the feel of
  controls "cannot judge" from a still.
- The brief's "where did you hunt for a button" is answered in full by
  opus (a list under "Where I hunted for a button"). Codex names the
  hunts inside its own-view bullets (getting out of the bow view, which
  icon took the shield's place) and has no list of its own.
- Codex's pair 12 section says "there is no A/B difference or paired
  timecode to report".
- Models as each answer states them: codex "GPT-6.2 Sol (gpt-6.2-sol)";
  opus "Claude Opus 5.5, claude-opus-5-5".

## The key

Slot numbers are the page's pair numbers. A and B are the page's sides.

- Pair 1, B16, comparison:
  A ours b16-call; B ref wwm-smoke-300m-water-01-phone
- Pair 2, B12, comparison:
  A ref genshin-hud-4m-plaza-01; B ours b12-arc-foot
- Pair 3, B20, comparison:
  A ours b20-map; B ref genshin-menu-paimon-01
- Pair 4, B12, planted:
  A ours b12-arc-ride-clean; B ours b12-arc-ride-getdown (PLANTED: getdown)
- Pair 5, B12, identical:
  A ours b12-arc-ride-clean (same encode as the other side); B ours b12-arc-ride-clean
- Pair 6, B12, comparison:
  A ref wwm-hud-ride-sunset-01; B ours b12-arc-ride-clean
- Pair 7, B20, comparison:
  A ours b20-quests; B ref genshin-profile-menu-01
- Pair 8, B20, comparison:
  A ours b20-bag; B ref genshin-profile-card-01
- Pair 9, B21, comparison:
  A ours b21-ride; B ref wwm-hud-ride-grass-01
- Pair 10, B20, comparison:
  A ours b20-pause; B ref genshin-menu-paimon-01
- Pair 11, B15, comparison:
  A ref tsushima-rider-4m-cliff-silhouette-01-phone; B ours b15-getdown
- Pair 12, own view: no key; the reviewer's choice.

Answers: answer-codex.md, answer-opus.md. Both are in this folder; the
fault list is `docs/look/gates/0.9-FAULTS.md`.
