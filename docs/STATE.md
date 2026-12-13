# Nalati V2: state

Stages 0 and 1 shipped (live 56de194); stage 2, the corner, under way. Read `docs/V2-BUILD.md` section 2 first.
Each done order's command and last line is in its merge commit.

## Orders done

- 0.1, 0.1a control, tools: v1-control = c24e8d3. 0.2 refs: ~/projects/game-demos/nalati-side/refs/INDEX.tsv, 174 refs, every bar 3+ (B15: 4).
- 0.3 compare page: both controls passed. 0.4, 0.4a briefs, ledger, inventory: "owed 1085 ... none without".
- 0.5 ground, map: sites.ts "sites: all checks pass".
- 0.6 look: 60 frames, 5 targets, the hand (0.6-hand/RESULT.md).
- 0.7 frame log: gate "PASS commit = HEAD, 48 frames".
- 0.8 feel: `feel.mjs stop --runs 3` "PASS 8 figures, 3 runs agree".
- 1.1 gate: self-test "pass, fail, fail, fail, pass".
- 1.2 stuck scan: --control "1 traps (mounted 1)".
- 1.3 lens: FAILs "a talk under cover [A6]".
- 1.4, 1.4b swarm: seeds repeat (seed 3 twice "pass, 1427.57 game s").
- 1.5 noticing: "PASS ... 12 noticed". 1.6 turntable, motion: slide test "6 cm measures 6.00 cm".
- 1.7 replay: "worst 0.000 m". 1.8 fixtures: "PASS 42 of 42 door", "23 of 23 save" (1 V1 red).
- 1.10 listening: "listen: PASS all 150 heard over -60 dBFS".
- 0.9 captures, reviews: 8 filed, controls passed; 0.9-FAULTS.md (232).
- 1.9 clips: lead ran stones-wake, "PASS 1 of 1 clip on the control".
- 1.11 probes: 14 checks; 1.11b tests run alone first.
- 1.12 V1 fails by name: `pnpm gate` "pass: 22 checks, red exactly as
  expected-red.json (13)"; `--control` "pass: 18 checks, red exactly as
  v1-red.json (13)". Swarm: V1 and main 1/5, same to the 0.01 s.
- 1.10a first load: gate "title 2.8 s, riding 3.8 s on 10 Mbit/s"; V1's
  memory 1021 MB over 600 is red (first-load-memory).
- 2.4 gait model: `node tests/gait.test.ts` all ok, feet held 0.20 cm.
- 2.1a A13, 2.1b A14, 2.1d A6, 2.1f A16, 2.1g A17 (tier; memory stays
  red); 2.12 A12 loading: gate "pass: 26 checks, red exactly as
  expected-red.json (8)".

## In hand

- Stage 1 live at 56de194 (docs/reports/stage-1.md, sent to Jake).
- On main, not yet live: 2.1e snags, 2.7 horse A finished, 2.9 bodies
  on its tack: gate (7) and quick swarm 5/5 at 48a76fa.
- Provisional, Jake may switch: 0.6 hand P; 2.12 screen 2 Brass.
- 2.2 ford, fold, wolf's grass on main: ford 0.28 m, sheep walks to
  the gate, scan 0 traps; gate (7), quick swarm 5/5 at 06db90f.
- 2.3 the job on main: 7.4's 4 tests, bot 12/12 from two approaches
  with a breakaway back; 43/43 fixtures; quick swarm 5/5 at ee05dd6.

## Next

2.5 line and gait; 2.6 camera; 2.8 horse motion
bake-off; finish 2.12 Brass; 2.10 look loop on P; 2.11 sound.

## Blocked

Nothing. Lanes throttled to two (usage, DECISIONS 2026-12-13).

## Environment

- Node: `export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH`
- `vercel` and `agent-browser` are in that bin.
- Reviewers: `tools/review/review.sh <name> <codex|opus> <task> [--play]`
  from the hc terminal; answer keys in ~/projects/game-demos/nalati-side/keys.
