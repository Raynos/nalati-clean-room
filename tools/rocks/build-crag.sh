#!/bin/bash
# The Snow Crag, built: Blender makes it from tools/rocks/blender/crag.py into public/rocks/crag.bin (the blocks,
# the phone's build and the far one) and public/rocks/crag-near.bin (the full build, the desktop only).
#   tools/rocks/build-crag.sh
set -e
cd "$(dirname "$0")"
mkdir -p build ../../public/rocks
/opt/homebrew/bin/blender -b --python blender/crag.py -- ../../public/rocks --blend build/crag.blend 2>&1 | grep -E "^\[crag\]|^\[rocks\]|Error|Traceback|^  File|line [0-9]+" || true
