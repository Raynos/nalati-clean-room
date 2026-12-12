#!/bin/bash
# A static snapshot for bot runs, so edits in the working tree (and the dev
# server's reloads) cannot touch a run in progress:
#   tools/bot/snapshot.sh [rev]     build the game at rev (default HEAD) into
#                                   tools/bot/out/dist, the bot into dist/bot/
#   tools/bot/snapshot.sh --bot     rebuild only the bot bundle (after a bot edit)
# Serve it:  npx vite preview --outDir tools/bot/out/dist --port 26184 --strictPort
# Run:       node tools/bot/run.mjs --url http://localhost:26184 --bot ./bot/bot.js
# BOT_OUT=<dir> puts snap/ and dist/ there instead (the swarm: one per swarm).
set -e
cd "$(dirname "$0")/../.."
OUT=${BOT_OUT:-tools/bot/out}
mkdir -p "$OUT"
export BOT_OUT="$(cd "$OUT" && pwd)"
if [ "$1" != "--bot" ]; then
  REV=${1:-HEAD}
  rm -rf "$OUT/snap" "$OUT/dist"
  mkdir -p "$OUT/snap"
  git archive "$REV" | tar -x -C "$OUT/snap"
  ln -s "$PWD/node_modules" "$OUT/snap/node_modules"
  git rev-parse --short "$REV" > "$OUT/snap/REV"
  (cd "$OUT/snap" && npx vite build --outDir ../dist --emptyOutDir --logLevel warn)
  cp "$OUT/snap/REV" "$OUT/dist/REV"
fi
npx vite build --config tools/bot/vite.bot.mjs --logLevel warn
echo "snapshot of $(cat "$OUT/dist/REV") in $OUT/dist (bot in $OUT/dist/bot/bot.js)"
