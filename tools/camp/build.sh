#!/bin/bash
# The camp's built things: Blender makes them from tools/camp/blender/camp.py into public/camp/camp-near.bin and
# camp-lite.bin (one a level: a phone fetches the lite alone).
#   tools/camp/build.sh            (the game's file)
#   tools/camp/build.sh --look     (and a still of them, tools/camp/build/camp.png)
set -e
cd "$(dirname "$0")"
mkdir -p build ../../public/camp
/opt/homebrew/bin/blender -b --python blender/camp.py -- ../../public/camp/camp.bin --blend build/camp.blend 2>&1 | grep -E "^\[camp\]|Error|Traceback|^  File|line [0-9]+" || true
if [ "$1" = "--look" ]; then
  /opt/homebrew/bin/blender -b build/camp.blend --python blender/look.py -- "$PWD/build/camp.png" 2>&1 | grep -E "Saved|Error|Traceback" || true
fi
