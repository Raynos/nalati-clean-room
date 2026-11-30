#!/bin/bash
# Several looks from one fixed camera, changing debug state between them.
# usage: tools/poses.sh "<base query incl. cam=>" name1 "<js run against window.__dbg as d>" name2 "..." ...
set -e
OUT="${SHOT_DIR:-/private/tmp/claude-501/-Users-jakeverbaten-projects-game-demos-nalati-clean-room/0a287365-f228-404f-ad95-c13dd7c72cb6/scratchpad}"
W="${SHOT_W:-874}"; H="${SHOT_H:-402}"
export AGENT_BROWSER_SESSION="nalati-main"
QUERY="$1"; shift
agent-browser open "http://localhost:26183/?shots&${QUERY}" >/dev/null
agent-browser set viewport "$W" "$H" 2 >/dev/null
agent-browser wait --fn "window.__dbg !== undefined" >/dev/null 2>&1 || true
agent-browser wait 2500 >/dev/null
while [ $# -gt 1 ]; do
  NAME="$1"; JS="$2"; shift 2
  agent-browser eval "(()=>{const d=window.__dbg;$JS;return 1})()" >/dev/null
  agent-browser wait "${SHOT_WAIT:-500}" >/dev/null
  python3 "$(dirname "$0")/rawshot.py" "$OUT/$NAME.png"
done
echo "--- errors:"; agent-browser errors 2>/dev/null | head -12
agent-browser eval "(()=>{const e=window.__dbg.engine;return 'fps '+e.fps.toFixed(0)+' calls '+e.drawCalls+' tris '+e.triangles})()" 2>/dev/null
agent-browser close >/dev/null 2>&1 || true
