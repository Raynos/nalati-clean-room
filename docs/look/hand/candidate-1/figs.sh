#!/bin/bash
# Builds the hand page's two crop figures from the corner's targets
# and V1 captures. Needs ImageMagick 7.
# usage: figs.sh <repo>/docs/look/corner <outdir> <workdir>
C=$1; OUT=$2; T=$3; mkdir -p "$T"
FB="/System/Library/Fonts/Supplemental/Arial Bold.ttf"
BG="#F4F1EA"; INK="#1b1b1b"

A=()
mark() { # x y n : a numbered dot
  local dx=6; [ "$3" -gt 9 ] && dx=11
  A+=( -fill white -stroke "$INK" -strokewidth 2
       -draw "circle $1,$2 $(($1+15)),$2"
       -stroke none -fill "$INK" -font "$FB" -pointsize 19
       -annotate +$(($1-dx))+$(($2+7)) "$3" )
}
tag() { # text width : a corner label
  A+=( -fill "rgba(20,20,20,0.72)" -stroke none
       -draw "rectangle 0,0 $2,30"
       -fill white -font "$FB" -pointsize 17 -annotate +8+22 "$1" )
}
pair() { # frame crop out : target with the marks in A, V1 beside it
  tag "target" 76
  magick "$C/targets/$1-target.jpg" -crop "$2" +repage "${A[@]}" "$T/t.png"
  A=(); tag "V1, 13:00" 108
  magick "$C/v1/$1-1300.jpg" -crop "$2" +repage "${A[@]}" "$T/c.png"
  A=()
  magick "$T/t.png" "$T/c.png" +append -resize 1200x "$3"
}

# edges.jpg
mark 222 262 1; mark 196 72 2; mark 128 606 3
mark 396 24 4; mark 330 150 5; mark 522 214 6
pair A1 640x640+1330+60 "$T/e1.png"
mark 668 300 7; mark 150 440 8; mark 420 236 9
pair A1 800x500+0+760 "$T/e2.png"
mark 430 200 10; mark 538 332 11; mark 610 262 12
pair B1 760x480+1300+900 "$T/e3.png"
magick "$T/e1.png" "$T/e2.png" "$T/e3.png" -background "$BG" \
  -splice 0x6 -append -quality 84 "$OUT/edges.jpg"

# ladder.jpg: four distances, target over V1. The white bar is one
# stroke, a hundredth of the distance, to scale in every tile.
i=0
for k in "E1 400x400+420+560 2_m" "B1 400x400+1560+500 30_m" \
         "A1 400x400+1740+330 140_m" "B1 400x400+1040+40 over_2_km"; do
  set -- $k; i=$((i+1)); lab=${3//_/ }
  BAR=( -fill white -stroke "$INK" -strokewidth 2
        -draw "rectangle 14,372 29,384" -stroke none )
  A=(); tag "$lab" $((22 + ${#lab} * 11))
  magick "$C/targets/$1-target.jpg" -crop "$2" +repage "${BAR[@]}" \
    "${A[@]}" "$T/l$i-t.png"
  magick "$C/v1/$1-1300.jpg" -crop "$2" +repage "${BAR[@]}" "$T/l$i-c.png"
done
A=()
magick "$T/l1-t.png" "$T/l2-t.png" "$T/l3-t.png" "$T/l4-t.png" \
  -background "$BG" -splice 6x0 +append "$T/lt.png"
magick "$T/l1-c.png" "$T/l2-c.png" "$T/l3-c.png" "$T/l4-c.png" \
  -background "$BG" -splice 6x0 +append "$T/lc.png"
magick "$T/lt.png" "$T/lc.png" -background "$BG" -splice 0x6 -append \
  -resize 1200x -quality 84 "$OUT/ladder.jpg"
