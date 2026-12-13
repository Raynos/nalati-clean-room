#!/bin/bash
# Read Claude Code's /usage panel (week: all models and Fable) from a helper
# Sonnet window driven by hc. Leaves the window running for reuse.
T=usage-probe
if ! hc get $T >/dev/null 2>&1; then
  hc run --bg --name $T --cwd "$(cd "$(dirname "$0")/../.." && pwd)" claude --model sonnet >/dev/null
  hc wait $T >/dev/null 2>&1
fi
hc keys $T esc >/dev/null 2>&1
hc keys $T / u s a g e >/dev/null 2>&1
hc keys $T enter >/dev/null 2>&1
for i in $(seq 1 12); do
  perl -e 'select(undef,undef,undef,1)'
  hc read $T 2>/dev/null | grep -q 'Current week (Fable)' && break
done
perl -e 'select(undef,undef,undef,3)'
hc read $T 2>/dev/null | grep -E 'Current week|% used|Resets' | sed 's/^ *//'
hc keys $T esc >/dev/null 2>&1
