#!/bin/bash
# The zone's rocks, cliffs and scree, built: Blender makes them from tools/rocks/blender/rocks.py into
# public/rocks/rocks.bin (the rocks' middle and far builds, before the title), public/rocks/cliffs.bin (the cliffs',
# scree's and tuft's, after it) and public/rocks/rocks-near.bin (the full builds, the desktop only).
#   tools/rocks/build.sh            (the game's file)
#   tools/rocks/build.sh --look     (and a still of them, tools/rocks/build/rocks.png)
set -e
cd "$(dirname "$0")"
mkdir -p build ../../public/rocks
/opt/homebrew/bin/blender -b --python blender/rocks.py -- ../../public/rocks/rocks.bin --blend build/rocks.blend 2>&1 | grep -E "^\[rocks\]|Error|Traceback|^  File|line [0-9]+" || true
if [ "$1" = "--look" ]; then
  /opt/homebrew/bin/blender -b build/rocks.blend --python blender/look.py -- "$PWD/build/rocks.png" 2>&1 | grep -E "Saved|Error|Traceback" || true
fi
