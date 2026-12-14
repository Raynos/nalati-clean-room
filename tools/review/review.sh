#!/bin/bash
# Start one fresh reviewer session under hc (V2-BUILD section 3, "The reviewers").
#   tools/review/review.sh <name> <codex|opus> <task-file> [--play]
# The task file holds the whole brief. The reviewer writes its answer to the one
# output file the task names, then reports to the lead with `hc send`.
# Codex: gpt-6.2-sol at high effort, run as `codex --no-daemon`.
# Opus:  claude-opus-5-5 at high effort.
# Without --play the reviewer is told not to run the game.
set -e
NAME=$1; WHO=$2; TASK=$3; PLAY=$4
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
[ -f "$TASK" ] || { echo "no task file: $TASK" >&2; exit 2; }
LEAD=${HC_TERMINAL_ID:?run from the hc terminal of the lead}
RULES="Rules for this review: read only, except the one output file and the shots folder the task names. Start no agents or subagents. Never use git -C. Do not edit the repo otherwise."
if [ "$PLAY" != "--play" ]; then
  RULES="$RULES Do not run the game."
fi
RULES="$RULES When your answer file is written, run: hc send $LEAD \"review $NAME done: <output file>\""
BODY="$(cat "$TASK")

$RULES"
case "$WHO" in
  codex)
    # A play review serves and opens the game, which the workspace sandbox
    # forbids (no port can be bound), so it runs without the sandbox.
    SANDBOX=workspace-write
    [ "$PLAY" = "--play" ] && SANDBOX=danger-full-access
    hc run --bg --name "$NAME" --cwd "$REPO" codex --no-daemon -m gpt-6.2-sol \
      -c model_reasoning_effort=high -s "$SANDBOX" -a never "$BODY" ;;
  opus)
    hc run --bg --name "$NAME" --cwd "$REPO" claude --model claude-opus-5-5 \
      --effort high --permission-mode bypassPermissions "$BODY" ;;
  *) echo "who must be codex or opus" >&2; exit 2 ;;
esac
