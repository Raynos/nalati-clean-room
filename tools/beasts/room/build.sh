#!/bin/bash
# A beast, built: Blender makes it from the scripts in blender/, pack.mjs writes the game's files into
# public/bodies/ and records them in files.json.
#   tools/beasts/room/build.sh wolf --bake --lods          (the whole build)
#   tools/beasts/room/build.sh wolf --views left,q-front   (and a sheet of stills, build/wolf-all.png)
set -e
export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
cd "$(dirname "$0")"
mkdir -p build
name="$1"
shift
BEAST="$name" /opt/homebrew/bin/blender -b --python blender/build.py -- "$@" 2>&1 | grep -E "^\\[|^fit:|Error|Traceback|^  File|line [0-9]+" || true
node pack.mjs "$name"
