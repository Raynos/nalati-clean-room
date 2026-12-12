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

## In hand

- 0.2 refs, 0.4a inventory, 0.5 ground and map, 0.7 frame log, 1.1 gate.

## Next

0.2 refs, 0.3 comparison page, 0.4 briefs, 0.4a inventory, 0.5 ground
and map, 0.6 look cameras, 0.7 frame log, 0.8 feel numbers, 0.9 V1
against the references, 0.10 ship 0.

## Blocked

None.

## Environment

- Node: `export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH`
- `vercel` and `agent-browser` are in that bin.
