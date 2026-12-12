# Nalati V2: state

Stages 0 and 1, the instrument. Read `docs/V2-BUILD.md` section 2 first.
Each done order's command and last line is in its merge commit; the
short form is here.

## Orders done

- 0.1 control: tag v1-control = c24e8d3; .control/dist, .control/src.
- 0.1a tools: run-webkit on .control/dist, "page errors: 0".
- 0.2 refs: ~/nalati-refs/INDEX.tsv, 174 refs, every bar 3+ (B15: 4).
- 0.3 compare page: 0.3-horse-walk/RESULT.md, both controls passed.
- 0.4 briefs, ledger: docs/look/briefs/; B22 unheard, B27 unfelt.
- 0.4a inventory: "owed 1085, kept 1, retired 1; none without an owner".
- 0.5 ground, map: sites.ts "sites: all checks pass".
- 0.6 look: 60 frames, 5 targets, the hand (0.6-hand/RESULT.md).
- 0.7 frame log: gate "PASS commit = HEAD, 48 frames".
- 0.8 feel: `feel.mjs stop --runs 3` "PASS 8 figures, 3 runs agree".
- 0.9 captures: four pages built (0.9-*/page); reviews in hand.
- 1.1 gate: self-test "pass, fail, fail, fail, pass".
- 1.2 stuck scan: --control "1 traps (mounted 1)".
- 1.3 lens: FAILs "a talk under cover [A6]".
- 1.4 swarm: quick --control "3/5 passed"; --skip run counted as fail.
- 1.4b repeats: lead ran seed 3 twice, both "pass, 1427.57 game s".
- 1.5 noticing: river-road --control --markers "PASS ... 12 noticed".
- 1.6 turntable, motion: slide test "6 cm measures 6.00 cm".
- 1.7 replay: play --times 3 "worst 0.000 m ... events the same: 186".
- 1.8 fixtures: "PASS 42 of 42 door", "23 of 23 save" (1 V1 red).
- 1.10 listening: "listen: PASS all 150 heard over -60 dBFS".
- 0.9 reviews: 8 filed, all controls passed; 0.9-FAULTS.md (232).
- 1.9 clips: lead ran stones-wake, "PASS 1 of 1 clip on the control".
- 1.11 probes: 14 checks; 1.11b tests run alone first.
- 1.12 V1 fails by name: `pnpm gate` "pass: 22 checks, red exactly as
  expected-red.json (13)"; `--control` "pass: 18 checks, red exactly as
  v1-red.json (13)". Swarm: V1 and main 1/5, same to the 0.01 s.

## In hand

- 1.10a first load.
- 2.4 gait model (horse lane, beside stage 1; see DECISIONS).

## Next

0.10 ship 0 (now); 1.13 ship 1 after 1.10a; stage 2 (2.1 the seven
faults, 2.1a A13 first).

## Blocked

None.

## Environment

- Node: `export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH`
- `vercel` and `agent-browser` are in that bin.
- Reviewers: `tools/review/review.sh <name> <codex|opus> <task> [--play]`
  from the hc terminal; answer keys in ~/nalati-keys.
