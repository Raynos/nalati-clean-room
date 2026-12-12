# Nalati V2: state

Stage 0, the instrument. Read `docs/V2-BUILD.md` section 2 first.

## Orders done

- 0.1 State and control: done. `git tag` shows `v1-control` at c24e8d3;
  `tools/bot/snapshot.sh v1-control` printed "snapshot of c24e8d3 in
  tools/bot/out/dist (bot in tools/bot/out/dist/bot/bot.js)", copied to
  `.control/dist`; worktree `.control/src` at v1-control.

- 0.1a Tools run here: done. `node tools/bot/run-webkit.mjs --url
  http://127.0.0.1:26201 --minutes 0.1667` on .control/dist printed
  "page errors: 0" and left tools/bot/out/wk-port-*.log. agent-browser
  0.45.0 and playwright-core 1.66.0 installed.

- 0.7 Frame log: done. `pnpm gate` printed "pass frame-log ... PASS
  commit e1c6e4e = HEAD, 48 frames in the log". Page: `?frames`.
- 1.1 Gate: done. `node tools/gate/self-test.mjs` printed "self-test:
  the gate answers pass, fail, fail, fail, pass".

- 0.5 Ground and map: done. `node tools/sites/sites.ts` printed
  "sites: all checks pass"; docs/look/sites.md, docs/look/map.svg.

- 0.4a Inventory: done. `node tools/inventory/inventory.ts` printed
  "owed 1085, kept 1, retired 1; none without an owner" and the five
  counts (places 48, see DECISIONS). docs/INVENTORY.md.

- 1.2 Stuck scan: done. `node tools/gate/stuck-scan.mjs --control`
  printed "1 traps (foot 0, mounted 1) ... self-test passed"; filed in
  FEEL.md. `pnpm gate` printed "gate: pass: 6 checks, red exactly as
  tools/gate/expected-red.json (1)".

- 1.3 Lens assert: done. `node tools/gate/lens.mjs --control` passed
  ride, bow, javelin, getting down, and caught rock, body, animal; it
  FAILs "a talk under cover [A6]: 145/152 frames inside prop cylinder".

- 0.2 Reference pack: done. ~/nalati-refs/INDEX.tsv: 174 references,
  every picture bar at 3 or more (B15 lowest, 4); 339 files, 476 MB.

- 0.8 V1's feel numbers: done. `node tools/feel/feel.mjs stop --runs 3`
  printed "feel: PASS 8 figures, 3 runs agree within one part in
  twenty"; the full `pnpm feel` passed 65 figures. All in FEEL.md.

- 1.7 Replay: done. `node tools/replay/replay.mjs play --times 3`
  printed "PASS ... 3 playbacks of 3600 frames (60 s), worst 0.000 m
  from the ride (limit 0.5), events the same: 186".
- 0.6 targets: five targets and boards filed (docs/look/corner/targets).

- 0.6 Look cameras: done. 60 frames, 5 targets and boards, and the
  hand (docs/look/hand/HAND.md), chosen in docs/look/gates/0.6-hand/.

- 1.6 Turntable, motion boards: done. `node tests/motion-slide.test.ts`
  printed "ok: a foot slid 6 cm measures 6.00 cm mean"; V1's horse has
  docs/look/turntable/v1-horse and docs/look/motion/v1-horse (hooves
  slide 26 to 50 cm a stance; FEEL.md).

- 0.3 Comparison page: done. docs/look/gates/0.3-horse-walk/RESULT.md:
  both found no difference in the identical pair, found the planted
  sink, and judged a view of their own.

- 0.4 Briefs and ledger: done. docs/look/briefs/ holds the three
  briefs; every bar in docs/LEDGER.md names its machine, comparison and
  references, or reads unheard/unfelt (B22 unheard, B27 unfelt).

- 1.5 Noticing recorder: done. `node tools/notice/notice.mjs
  tools/replay/rides/river-road.json --control --markers` printed
  "PASS ... 12 noticed ... longest gap 11.42 s ...; test markers 3 of 3".

- 1.8 Fixtures: done. `fixture.mjs verify-all --control` printed "PASS
  42 of 42 door fixtures"; `load-all --control` "PASS 23 of 23 save
  fixtures ... 1 fails as V1 was recorded to fail" (mid-name_horse).
- 1.10 Listening page: done. `node tools/gate/listen.mjs --no-build`
  printed "listen: PASS all 150 heard over -60 dBFS". Page: listen.html.

- 1.4 Swarm: done (repeatability owed before 1.12). `pnpm swarm quick
  --control` printed "swarm: 3/5 passed in 23:29"; a --skip run printed
  "swarm: 0/1 passed" with cause skip. Figures in FEEL.md.

- 1.4b Swarm repeats: done. Lead ran seed 3 twice: both "pass,
  1427.57 game s ... deaths 2".
- 1.11 Probes: merged, not pushed. Lead's gate: "FAIL: new red: tests"
  (ai-herd's 2 ms budget at load 39, beside the stuck scan); 1.11b
  fixes the gate's order. Push waits for a green gate.

## In hand

- 1.11b gate timing; 0.9 reviews (8, two at a time); 2.4 gait model.

## Next

0.2 refs, 0.3 comparison page, 0.4 briefs, 0.4a inventory, 0.5 ground
and map, 0.6 look cameras, 0.7 frame log, 0.8 feel numbers, 0.9 V1
against the references, 0.10 ship 0.

## Blocked

None.

## Environment

- Node: `export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH`
- `vercel` and `agent-browser` are in that bin.
