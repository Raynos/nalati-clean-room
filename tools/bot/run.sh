#!/bin/bash
# Play the main quest with the bot in a real browser (own session: nalati-bot).
#   tools/bot/run.sh            honest run: stops at the first blocked step
#   tools/bot/run.sh --skip     survey run: debugStep past blocked steps
# More flags: see tools/bot/run.mjs. Output: tools/bot/out/ (gitignored).
set -e
cd "$(dirname "$0")/../.."
if ! curl -s -o /dev/null http://localhost:26183/; then
  echo "Vite is not running on :26183 (start: npx vite --port 26183 --strictPort)"; exit 1
fi
exec node tools/bot/run.mjs "$@"
