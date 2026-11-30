#!/bin/bash
# Several looks in one browser session, then close.
# usage: tools/shots.sh "<base query>" name1 "x,z,yaw,pitch,h[,hour]" name2 "..." ...
set -e
OUT="${SHOT_DIR:-/private/tmp/claude-501/-Users-jakeverbaten-projects-game-demos-nalati-clean-room/0a287365-f228-404f-ad95-c13dd7c72cb6/scratchpad}"
W="${SHOT_W:-402}"; H="${SHOT_H:-874}"
export AGENT_BROWSER_SESSION="nalati-main"
QUERY="$1"; shift
agent-browser open "http://localhost:26183/?shots&${QUERY}" >/dev/null
agent-browser set viewport "$W" "$H" 2 >/dev/null
agent-browser wait --fn "window.__dbg !== undefined" >/dev/null 2>&1 || true
agent-browser wait 2500 >/dev/null
if [ -n "$SHOT_EVAL" ]; then agent-browser eval "$SHOT_EVAL" >/dev/null; fi
while [ $# -gt 1 ]; do
  NAME="$1"; V="$2"; shift 2
  agent-browser eval "(()=>{const v='$V'.split(',').map(Number);const d=window.__dbg;Object.assign(d.view,{x:v[0],z:v[1],yaw:v[2]||0,pitch:v[3]||0,h:v[4]||1.7});if(v[5]!==undefined&&!isNaN(v[5]))d.sky.hour=v[5];return 1})()" >/dev/null
  agent-browser wait 700 >/dev/null
  if [ -n "$SHOT_DOM" ]; then agent-browser screenshot "$OUT/$NAME.png" >/dev/null; echo "saved $OUT/$NAME.png"; else python3 "$(dirname "$0")/rawshot.py" "$OUT/$NAME.png"; fi
done
echo "--- errors:"; agent-browser errors 2>/dev/null | head -12
agent-browser eval "(()=>{const e=window.__dbg.engine;return 'fps '+e.fps.toFixed(0)+' calls '+e.drawCalls+' tris '+e.triangles})()" 2>/dev/null
agent-browser close >/dev/null 2>&1 || true
