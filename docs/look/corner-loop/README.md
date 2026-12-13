# The corner's look loop (order 2.10)

The corner is brought to the hand (`docs/look/hand/HAND.md`, P, Jake's
choice) by looping: board, list of what the target has that the frame
lacks, fix, shoot again (`docs/V2-PLAN.md` section 8; the graphics bible,
11.9). Jake has put no limit on the rounds. The loop stops when two rounds
in a row clear nothing from the gap lists (`docs/V2-BUILD.md` section 4,
rule 4).

## A round

1. **Shoot.** The five first cameras of `docs/look/cameras/corner.json`
   (A1, B1, C1, D1, E1) at 13:00, 08:00, 18:30 and 21:30 on the desktop
   frame and at 13:00 on the phone frame, HUD off, from a build of main
   in the lane's own folder:
   `node tools/look/shoot-cameras.mjs docs/look/cameras/corner.json
   --url <build> --only A1,B1,C1,D1,E1 --format jpg`.
2. **Board.** `r<N>/board.jpg`: a row a camera, the target on the left
   and the 13:00 capture on the right. `r<N>/hours.jpg` and
   `r<N>/phone.jpg` are the same build at the other hours and on the
   phone. The targets are `docs/look/corner/targets/<cam>-target.jpg`.
3. **Gap list.** A fresh Codex process (`codex exec`, gpt-6.2-astra, high
   effort) is given the five captures, the five targets, the hand's page
   and the last round's list, with `BRIEF.md` as its whole task. It writes
   `r<N>/GAPS.md`: for each of the last round's items, cleared, partly or
   not; then up to five items a camera, sized in screen pixels. The look
   lane does not write the list and does not say an item is cleared.
4. **Fix.** The lane works the list in geometry, material, density and
   dressing. A target's colour and light are never read (bible, law 3).

## Rounds

| Round | Build   | Items | Cleared of the last | Board           |
|-------|---------|-------|---------------------|-----------------|
| 1     | a3cc1f9 | 22    | (first list)        | `r1/board.jpg`  |
| 2     | a8e22a1 | 22    | 3 of 22             | `r2/board.jpg`  |
| 3     | a2e3490 | 21    | 2 of 22             | `r3/board.jpg`  |
| 4     | 315563a | 21    | 2 of 21             | `r4/board.jpg`  |
| 5     | b374736 | 23    | 0 of 21             | `r5/board.jpg`  |
| 6     | 6d6c237 | 22    | 4 of 23             | `r6/board.jpg`  |
| 7     | 8e85423 | 22    | 2 of 22             | `r7/board.jpg`  |

"Cleared of the last" is Codex's own count at the head of each `GAPS.md`.
The clock: two rounds in a row with nothing cleared ends the loop.

## Closed at round 7

The lead closed the loop at round 7 (2026-12-13, the 24-hour push,
`docs/PUSH-24H.md`): its returns were down to 0, 4 and 2 items a round, and
the clock had not stopped. `r7/board.jpg` is the corner's last board. The
22 items of `r7/GAPS.md` stay listed there for later; none is claimed.

## What each round built

See `docs/DECISIONS.md` (lines marked 2.10) and the commits named there.
