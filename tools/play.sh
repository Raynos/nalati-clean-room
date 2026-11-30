#!/bin/bash
# Drive the real game and look at it.
# usage: tools/play.sh "<query>" name1 "<js, g = window.__game>" waitMs1 name2 "..." waitMs2 ...
# A name of "-" runs the js and waits without taking a picture.
set -e
OUT="${SHOT_DIR:-/private/tmp/claude-501/-Users-jakeverbaten-projects-game-demos-nalati-clean-room/0a287365-f228-404f-ad95-c13dd7c72cb6/scratchpad}"
W="${SHOT_W:-402}"; H="${SHOT_H:-874}"
export AGENT_BROWSER_SESSION="nalati-main"
QUERY="$1"; shift
agent-browser open "http://localhost:26183/?shots&${QUERY}" >/dev/null
agent-browser set viewport "$W" "$H" 2 >/dev/null
agent-browser wait --fn "window.__game !== undefined" >/dev/null 2>&1 || true
agent-browser wait 1500 >/dev/null
while [ $# -gt 2 ]; do
  NAME="$1"; JS="$2"; WAIT="$3"; shift 3
  agent-browser eval "(()=>{const g=window.__game;$JS;return 1})()" >/dev/null
  agent-browser wait "$WAIT" >/dev/null
  if [ "$NAME" != "-" ]; then if [ -n "$SHOT_DOM" ]; then agent-browser screenshot "$OUT/$NAME.png" >/dev/null; echo "saved $NAME"; else python3 "$(dirname "$0")/rawshot.py" "$OUT/$NAME.png"; fi; fi
done
echo "--- errors:"; agent-browser errors 2>/dev/null | head -12
agent-browser console 2>/dev/null | grep -i "error\|warn\|THREE" | grep -v "^\[debug\]" | cut -c1-700 | head -8 || true
agent-browser eval "(()=>{const g=window.__game,e=g.engine,p=g.player;return 'fps '+e.fps.toFixed(0)+' calls '+e.drawCalls+' tris '+e.triangles+' pos '+p.pos.x.toFixed(1)+','+p.pos.y.toFixed(1)+','+p.pos.z.toFixed(1)+' hp '+p.hp.toFixed(0)})()" 2>/dev/null
agent-browser eval "String(window.__out||'')" 2>/dev/null || true
agent-browser close >/dev/null 2>&1 || true
