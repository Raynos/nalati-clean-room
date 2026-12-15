# V2 finish: the two-hour plan

Written 2026-12-15 after Jake's play of the build ("its fucking shit"),
his QA list, and the first arcade pass on the riding quests.

**The aim:** at the two-hour mark Jake can play V2 from the title to the
end with every item of his QA list closed or handed to him to confirm,
the riding feeling arcade throughout, the frames he sees most looking
their best, and a green test suite and gate on the final commit. The 24
short bars ship as short (DECISIONS 6d7d503); this plan only moves the
ones a player feels in the first minutes.

## The ten things

| #  | What                                        | Lane   |
|----|---------------------------------------------|--------|
| 1  | Find and fix the stutter when running       | Opus A |
| 2  | Fullscreen that holds the mouse and Esc     | Opus A |
| 3  | Camp moves down and up made arcade          | Opus B |
| 4  | Valley calls and the joust made arcade      | Opus B |
| 5  | Kokpar retuned so skill still counts        | Opus B |
| 6  | First 15 minutes played fresh, snags fixed  | Opus C |
| 7  | Quest text matches the arcade rules         | Opus C |
| 8  | The gallop: speed, dust, mane, reins        | Fable  |
| 9  | Title, pause and ride HUD screens           | Fable  |
| 10 | Full suite, gate and a 5-run swarm          | Lead   |

## The lanes

**Opus A, feel.**
- Measures the stutter in a real 60 and 120 Hz browser, on foot and at
  a gallop, then fixes what it finds.
- Adds an in-game fullscreen that locks Esc, so the mouse lock survives
  it.
- Adds the leave and back guards the sibling games use.

**Opus B, riding quests.**
- Makes the two camp moves (`src/game/move.ts`, `src/game/move-up.ts`),
  the four valley calls (`src/play/calls.ts`) and the joust arcade.
- Fixes the sheep route bug in the move up (`wayPoint` reads
  `this.sheep[a.id]`, ids start at 1).
- Brings kokpar back to a match the rivals can score in
  (`RIDING.kokpar.yieldR`, `carrySpeed`).
- Uses the bad-rider tests (`tests/arcade-*.test.ts`) as the measure.

**Opus C, the first 15 minutes.**
- Plays the built game as a new player from the title through the first
  ride and the first herding.
- Fixes every snag, trap and confusing line it meets, then goes on
  through the later riding quests for as long as time allows.
- Rewrites tracker lines that still describe the old hard rules.

**Fable, all graphics.**
- First the gallop, since it is on screen most of the time: sense of
  speed, dust, mane and tail in the wind, hands on the reins.
- Then the title, pause and ride HUD screens.
- Every look change is shown in the running game, never as a mockup.

**Lead.** Briefs, reviews each commit, rebuilds the served game (port
26184) and runs the final checks.

## The clock

| Time      | What happens                                |
|-----------|---------------------------------------------|
| 0:00-0:10 | Briefs out, four lanes start                |
| 0:40      | Rebuild on 26184, photos, Jake's first play |
| 1:20      | Rebuild, photos, Jake's second play         |
| 1:25      | Freeze: lanes finish or back out            |
| 1:25-1:55 | Full suite, gate, 5-run swarm, fixes        |
| 2:00      | Final build pushed, report                  |

The full suite takes about 25 minutes, which is why the freeze is at
1:25.

## Out of scope

- New content.
- The other short bars: faces, beasts, weather, wind, sound.
- The phone frame-rate figure.
- The two full playthroughs by hand.
- The ship itself: Jake's call after he plays the result.

## Needed from Jake

- **Stutter:** on foot, on the horse or both, and is the display 120 Hz?
- **Emoji keyboard:** which key was pressed when it popped up? A page
  cannot block the Globe key, so the fix may be moving a binding.
- **At 0:40 and 1:20:** five minutes of play each, to confirm mouse
  lock, double-tap zoom and text selection with real hands.
- **Yurt commit:** revert the unfinished 6845e4c from main, or leave it?
