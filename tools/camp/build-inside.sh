#!/bin/bash
# The inside of your yurt: Blender makes it from tools/camp/blender/inside.py into public/camp/inside-near.bin and
# inside-lite.bin (src/play/yurt-inside.ts fetches one the first time the "Your Yurt" panel opens).
#   tools/camp/build-inside.sh            (the game's files, about 5 s)
#   tools/camp/build-inside.sh --look     (and four stills of its forms, tools/camp/build/inside-<view>.png)
set -e
cd "$(dirname "$0")"
mkdir -p build ../../public/camp
/opt/homebrew/bin/blender -b --python blender/inside.py -- ../../public/camp/inside.bin --blend build/inside.blend 2>&1 | grep -E "^\[camp\]|Error|Traceback|^  File|line [0-9]+" || true
if [ "$1" = "--look" ]; then
  for v in door back up left; do
    /opt/homebrew/bin/blender -b build/inside.blend --python blender/look-inside.py -- "$PWD/build/inside-$v.png" near $v 2>&1 | grep -E "Saved|Error|Traceback" || true
  done
fi
