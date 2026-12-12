#!/bin/bash
# Draws the three small sheets for docs/look/hand/candidate-2.md from the
# committed targets and V1 captures. Needs ImageMagick 7 (`magick`).
# Run from the repo root: bash docs/look/hand/candidate-2/make.sh
# With `measure` as its argument it prints, instead, the V1 colours the
# page quotes: the two clusters (lit, shade) of the gravel in each B1
# frame and of the grass slope in each E1 frame, and the E1 target's three.
set -euo pipefail

if [ "${1:-}" = measure ]; then
  two() { # file crop k
    magick "$1" -crop "$2" +repage -resize 25% -kmeans "$3" \
      -format %c histogram:info:- | awk '{print "   ", $1, $3}'
  }
  for h in 0800 1300 1830 2130; do
    echo "B1-$h gravel"; two docs/look/corner/v1/B1-$h.jpg 1300x330+450+1080 2
    echo "E1-$h grass"; two docs/look/corner/v1/E1-$h.jpg 700x400+100+250 2
  done
  echo "E1 target grass"
  two docs/look/corner/targets/E1-target.jpg 700x400+100+250 3
  exit 0
fi

T=docs/look/corner/targets
V=docs/look/corner/v1
OUT=docs/look/hand/candidate-2
W=$(mktemp -d)
F="/System/Library/Fonts/Supplemental/Arial.ttf"
FB="/System/Library/Fonts/Supplemental/Arial Bold.ttf"
PAPER="#DEDBD5"
INK="#22201D"

# ---------------------------------------------------------------- hours.png
# One row an hour: V1's own frame from camera B1, then the eight swatches.
# The hex values are a guide to the family of each colour, not numbers to
# match a frame to.
ROLES=(light shadow "sky top" "sky low" haze grass hollow accent)
row() { # hour file-suffix then eight "name #hex"
  local hour=$1 suf=$2; shift 2
  magick "$V/B1-$suf.jpg" -resize 208x117! \
    -background "$PAPER" -gravity north -extent 208x150 \
    -font "$FB" -pointsize 15 -fill "$INK" -gravity south \
    -annotate +0+8 "$hour" "$W/r-$suf-0.png"
  local i=0
  for sw in "$@"; do
    local name=${sw% *} hex=${sw#* }
    magick -size 92x84 "xc:$hex" \
      -background "$PAPER" -gravity north -extent 98x150 \
      -font "$F" -pointsize 10 -fill "#6B665F" -gravity north \
      -annotate +0+89 "${ROLES[$i]/grass/grass }" \
      -font "$FB" -pointsize 13 -fill "$INK" -annotate +0+103 "$name" \
      -font "$F" -pointsize 11 -annotate +0+121 "$hex" \
      "$W/r-$suf-$((i + 1)).png"
    i=$((i + 1))
  done
  magick "$W"/r-$suf-[0-8].png +append "$W/row-$suf.png"
}
row "08:00" 0800 "milk #FFF1D0" "dew #5E79B4" "wash #5F8FD0" "skim #DCE6EA" \
  "breath #A7BCCB" "wet #7DA644" "fir #2D5C52" "butter #F3D24A"
row "13:00" 1300 "felt #FFFAEC" "shade #7080BA" "cobalt #3F72B8" \
  "chalk #A8C4E4" "veil #8AA3B5" "summer #86A23A" "hollow #3E6C44" \
  "madder #C8463C"
row "18:30" 1830 "honey #FFCF8E" "iris #5C4F92" "dusk #50579C" \
  "peach #F4B878" "rose #BF98A6" "straw #A99E3E" "teal #2F5059" \
  "peak #F3B9A6"
row "21:30" 2130 "tin #7F93C2" "indigo #171D3D" "wool #1A2452" \
  "jade #3F6A78" "slate #2B3C63" "night #25453F" "deep #11252B" \
  "lamp #FFB25C"
magick "$W"/row-0800.png "$W"/row-1300.png "$W"/row-1830.png \
  "$W"/row-2130.png -append -bordercolor "$PAPER" -border 12 \
  -dither None -colors 256 "PNG8:$OUT/hours.png"

# ---------------------------------------------------------------- brush.jpg
# The same 400 px window cut from four depths of camera A1, target over
# capture. The two white bars are the same length in every window: the
# stroke (distance / 40) and the smallest mark (distance / 150).
tile() { # src crop caption out
  magick "$1" -crop "$2" +repage -resize 236x236 "$4.png"
}
bars() { # in out : caliper bars, lower left
  magick "$1" -fill white -stroke black -strokewidth 1 \
    -draw "rectangle 10,214 33,220" -draw "rectangle 10,224 16,230" \
    "$2"
}
i=0
for spec in "400x400+140+960|2 m: blades" "400x400+1300+180|30 m: a crown" \
  "400x400+1960+300|140 m: the river camp" "400x400+1760+0|the range"; do
  crop=${spec%|*}; cap=${spec#*|}; i=$((i + 1))
  tile "$T/A1-target.jpg" "$crop" "$cap" "$W/b-t$i"
  bars "$W/b-t$i.png" "$W/b-t$i.png"
  tile "$V/A1-1300.jpg" "$crop" "$cap" "$W/b-v$i"
  magick "$W/b-t$i.png" "$W/b-v$i.png" -append +repage \
    -background "$PAPER" -gravity south -splice 0x24 +repage \
    -font "$FB" -pointsize 13 -fill "$INK" -annotate +0+5 "$cap" \
    -bordercolor "$PAPER" -border 3x0 "$W/b-col$i.png"
done
magick "$W"/b-col[1-4].png +append -bordercolor "$PAPER" -border 9 \
  -quality 86 "$OUT/brush.jpg"

# ---------------------------------------------------------------- edges.jpg
i=0
for spec in \
  "A1|400x400+180+420|found on the sun side" \
  "E1|400x400+1180+560|lost into its own shadow" \
  "E1|400x400+900+560|broken where grass ends" \
  "B1|400x400+1560+440|crisp: the made thing" \
  "B1|400x400+1040+0|found at the crest"; do
  IFS='|' read -r cam crop cap <<<"$spec"; i=$((i + 1))
  magick "$T/$cam-target.jpg" -crop "$crop" +repage -resize 190x190 \
    -background "$PAPER" -gravity south -splice 0x24 \
    -font "$FB" -pointsize 12 -fill "$INK" -annotate +0+5 "$cap" \
    -bordercolor "$PAPER" -border 3x0 "$W/e-$i.png"
done
magick "$W"/e-[1-5].png +append -bordercolor "$PAPER" -border 9 \
  -quality 86 "$OUT/edges.jpg"

rm -rf "$W"
ls -la "$OUT"
