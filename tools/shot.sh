#!/bin/bash
# Look at the game on a phone-sized screen, then close the browser.
# usage: tools/shot.sh <name> "<query string>" [wait_ms] [w] [h] [js-file-to-eval-before-shot]
set -e
NAME="$1"; QUERY="$2"; WAIT="${3:-2500}"; W="${4:-402}"; H="${5:-874}"; JS="$6"
OUT="${SHOT_DIR:-/private/tmp/claude-501/-Users-jakeverbaten-projects-game-demos-nalati-clean-room/0a287365-f228-404f-ad95-c13dd7c72cb6/scratchpad}"
export AGENT_BROWSER_SESSION="nalati-main"
agent-browser open "http://localhost:26183/?shots&${QUERY}" >/dev/null
agent-browser set viewport "$W" "$H" 2 >/dev/null
agent-browser wait --fn "window.__dbg !== undefined" >/dev/null 2>&1 || true
agent-browser wait "$WAIT" >/dev/null
if [ -n "$JS" ]; then agent-browser eval --stdin < "$JS" || true; agent-browser wait 600 >/dev/null; fi
agent-browser screenshot "$OUT/$NAME.png" >/dev/null
echo "--- console errors:"; agent-browser errors 2>/dev/null | head -20
agent-browser console 2>/dev/null | grep -i -E "error|warn|THREE" | head -20 || true
agent-browser close >/dev/null 2>&1 || true
echo "saved $OUT/$NAME.png"
