# Nalati V2: the 24-hour push

Jake, 2026-12-13: finish V2 in the next 24 hours, with 5 lanes; stages
overlap with one gate at the end; each order meets its own *Done when*
and no more (no bake-offs, look loops capped, reviewers at the final
gate only). Lanes finish their current work gently before taking these.

The ten things that move the game most, from the plan's four promises,
section 2 (why V1 scored 6.16) and Appendix A. Worst gap first.

| #  | What                                              | Orders            |
|----|---------------------------------------------------|-------------------|
| 1  | The horse in the game: Blender body, smooth gaits | 2.7/2.8 port      |
| 2  | The horse has a mind: ears, notices, shies, comes | 2.8a, A3 call     |
| 3  | The horse in the first minutes, not at fifteen    | 4.1, 4.2          |
| 4  | No level-1 deaths; tells seen; fair first         | 4.9, 4.9a, A1-A4  |
| 5  | The rider and the people, faces that hold up      | rider port, 4.6   |
| 6  | Light and atmosphere across the valley            | 2.10, 4.8a        |
| 7  | Fighting on foot that rewards reading, not mashing| 3.3, 3.4          |
| 8  | Herding work: the flock and the pass              | 3.2, 4.5a         |
| 9  | Other riders who share the valley                 | 5.1               |
| 10 | Screens and the open fixes; one gate; ship        | 4.7, A8-A10, ship |

## Lanes

- Fable, horse clean room: 1, ported into the game by hour 12.
- Fable, rider clean room: 5, the rider ported by hour 12, then the kit
  for Marat and the people.
- Fable, look loop: 6, two more rounds on the corner, then the light
  model valley-wide.
- Opus: 2, then 3.
- Opus: (after the load test) 4, then 7.
- As lanes free: 8, 9, 10. The lead runs the gate on main through the
  day and the final gate and ship at the end.

Everything else in the book waits. A thing not reached is written down,
not half-built.

## The next ten (Jake, 2026-12-13 12:25: "Refocus on the next top 10")

The first ten each have a first version in the game. These are the
next ten, worst gap first, from the four promises and "Everything is
remade". One Fable helper (the rider faces), four Opus.

| #  | What                                              | Orders           |
|----|---------------------------------------------------|------------------|
| 1  | The clean-room horse in the game, every gait      | 2.7/2.8 port     |
| 2  | The opening playable end to end at the standard   | 4.2-4.5a         |
| 3  | Gate 3 and the ship: swarm, reviewers, live       | 4.10, 4.11       |
| 4  | The opening's enemies in bodies of their own      | 4.6a             |
| 5  | A blow you can see and feel                       | 4.9a             |
| 6  | The opening's people finished; who you are        | 4.6, 4.6b        |
| 7  | Sound and score of the opening and the valley     | 4.9b, 5.13b      |
| 8  | The five-minute loop: calls, races, kokpar, board | 5.4-5.7          |
| 9  | Gear seen on the body; your yurt and name; tack   | 5.11a, 5.8, 5.11 |
| 10 | The zone's second pass: valley light, cliffs      | 4.8a, 5.13       |

Lanes:
- Fable (rider faces): 6, then the men of 4.6a.
- Opus (horse and beasts, from the horse room's handover): 1, then the
  beasts of 4.6a.
- Opus (opening): 2, then 5.
- Opus (load): the lost-context fix, the cliffs, 4.7a, then 9.
- Opus (look, from the look loop's handover): 10, then 7, then 8.
- Lead: 3 when 1, 2 and 4 land; the gate on main through the day.

### The lanes again (Jake, 2026-12-13 ~12:40)

"Max one fable subagent", at effort high or medium. "Route ALL
graphics through that one fable lane ... opus gets to do everything
else, backend, engine, game stuff, audio, music." So:

- Fable (graphics): every look change. Queue: faces round 4 and the
  people (6); the valley light and zone pass 2 (10); the horse's gaits
  as seen; cliffs; the bodies of 4.6a, men and beasts (4); the look of
  blows, gear on the body, tack and the yurt (5, 9). Opus lanes' specs
  arrive in scratchpad notes-for-fable.md.
- Opus (opening): 2, then the mechanics of 5.
- Opus (loop): 8, the five calls, races, kokpar, the board.
- Opus (sound and people): 7, then the chat and the people's days.
- Opus (load): 4.7a, the systems of 9, photo mode; owns the budget.

Usage: `tools/usage/probe.sh` reads the week's usage (all models and
Fable) from Claude Code's /usage panel; see tools/usage/README.md.
