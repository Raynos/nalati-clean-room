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
| 6  | The horse itself arcade, off any quest      | Opus C |
| 7  | Quest text matches the arcade rules         | Opus C |
| 8  | The gallop: speed, dust, mane, reins        | Fable  |
| 9  | Title, pause and ride HUD screens           | Fable  |
| 10 | Full suite and gate, run behind the build   | Lead   |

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

**Opus C, the horse itself.**
- Makes plain riding arcade, off any quest: the horse does not balk or
  stop dead, steers itself round trees, rocks and fences, takes rises
  and fords without the rider lining it up, comes at once to a whistle
  and can be mounted from further off.
- Measured as the quests are: a bad scripted rider crossing the valley
  on set lines, timed, with the count of stops, before and after.
- Rewrites tracker lines that still describe the old hard rules.

**Fable, all graphics.**
- First the gallop, since it is on screen most of the time: sense of
  speed, dust, mane and tail in the wind, hands on the reins.
- Then the title, pause and ride HUD screens.
- Every look change is shown in the running game, never as a mockup.

**Lead.** Briefs, reviews each commit, rebuilds the served game (port
26184) after each commit lands, and runs the suite and gate in the
background while the lanes go on building.

This is a building plan. No lane plays the game through, no reviewer
is spawned, and nothing waits on Jake: a lane proves its work with its
own scripted test, in seconds, and goes on to its next item.

## The clock

| Time      | What happens                                |
|-----------|---------------------------------------------|
| 0:00-0:10 | Briefs out, four lanes start                |
| 0:10-1:50 | Build; served game rebuilt as commits land  |
| 1:20      | Full suite and gate start in the background |
| 1:50      | Lanes finish or back out; suite faults fixed|
| 2:00      | Final build pushed, report                  |

The suite (about 25 minutes) and the gate (about 8) run behind the
build, so no lane stops for them.

## Out of scope

- New content.
- The other short bars: faces, beasts, weather, wind, sound.
- The phone frame-rate figure.
- Any playthrough, by hand or by a helper, and the swarm.
- The ship itself: Jake's call after he plays the result.

## Needed from Jake

- **Stutter:** on foot, on the horse or both, and is the display 120 Hz?
- **Emoji keyboard:** which key was pressed when it popped up? A page
  cannot block the Globe key, so the fix may be moving a binding.
- **Whenever he next plays** (nothing waits on it): mouse lock,
  double-tap zoom and text selection, which only real hands can prove.
- **Yurt commit:** revert the unfinished 6845e4c from main, or leave it?
