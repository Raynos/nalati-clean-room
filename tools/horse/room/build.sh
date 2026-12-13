#!/bin/bash
# The horse, built: Blender makes him from the scripts in blender/, pack.mjs writes the game's files into
# public/horse/ and records them in files.json (tests/horse-body.test.ts holds public/ to that), and the
# deformation check walks him.
#   tools/horse/room/build.sh --bake --lods      (the whole build; about a minute)
#   tools/horse/room/build.sh --bare             (the skin alone, no hair or tack: for work on weights)
set -e
export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
cd "$(dirname "$0")"
mkdir -p build
# the skin's weights are fitted to the walk as the game plays it now (blender/relax.py)
node walkbones.ts
cp build/walk-bones.json build/walk-bones.was.json
make() {
  /opt/homebrew/bin/blender -b --python blender/build.py -- "$@" 2>&1 | grep -E "^\\[|^fit:|Error|Traceback|^  File|line [0-9]+" || true
  node pack.mjs
}
make "$@"
# The walk is dumped from the body in public/, by its bones. If this build changed the bones (a helper added or
# taken away), the fit above did not know them: dump the walk again from the new body and build once more.
node walkbones.ts
if ! cmp -s build/walk-bones.json build/walk-bones.was.json; then
  echo "the bones changed: built again on the new body's walk"
  make "$@"
fi
node ../deform.ts | tail -2
