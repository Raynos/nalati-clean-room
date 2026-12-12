#!/bin/bash
# Draws the hand's palette: one column an hour, one row a role.
# usage: palette.sh <repo>/docs/look/corner/v1 out.png
V1=$1; OUT=$2
FB="/System/Library/Fonts/Supplemental/Arial Bold.ttf"; FR="/System/Library/Fonts/Supplemental/Arial.ttf"
hours=(0800 1300 1830 2130); hl=("08:00" "13:00" "18:30" "21:30")
roles=("light" "shade" "sky high" "sky low" "haze" "grass lit" "grass shade" "snow")
note=("sun on the gravel bar" "shadow on the gravel bar" "overhead" "at the horizon" "the air between ranges" "sunlit meadow" "meadow in shadow" "the far range, lit")
pal=(
"#DCC9A2 #D6CFC2 #DBA27C #3F4C7A"
"#6E80A6 #5F76A6 #6B5C8E #222948"
"#6E95CC #5A89C8 #6F6AA4 #1D2850"
"#DCD9CC #B5C9E2 #F0BF90 #46558C"
"#B4C3CE #A6BAD0 #C6A1A8 #2B395F"
"#93A54A #7F9C40 #A0963F #1F3B36"
"#3B6658 #3F6B50 #40525C #12242B"
"#F4E7D0 #F5F4F0 #F2B8A2 #6B79AC"
)
LW=190; CW=176; RH=54; TH=99; HH=30; G=6
W=$((LW + 4*(CW+G))); H=$((HH + TH + G + 8*(RH+G) + 4))
cmd=(magick -size ${W}x${H} xc:"#F4F1EA")
for i in 0 1 2 3; do
  x=$((LW + i*(CW+G)))
  cmd+=( \( "$V1/B1-${hours[$i]}.jpg" -resize ${CW}x${TH}\! \) -geometry +${x}+${HH} -composite )
  cmd+=( -font "$FB" -pointsize 17 -fill "#222222" -annotate +$((x+2))+21 "${hl[$i]}" )
done
for r in 0 1 2 3 4 5 6 7; do
  y=$((HH + TH + G + r*(RH+G)))
  cmd+=( -font "$FB" -pointsize 16 -fill "#222222" -annotate +8+$((y+23)) "${roles[$r]}" )
  cmd+=( -font "$FR" -pointsize 12 -fill "#555555" -annotate +8+$((y+41)) "${note[$r]}" )
  set -- ${pal[$r]}
  for i in 0 1 2 3; do
    c=$1; shift; x=$((LW + i*(CW+G)))
    cmd+=( -fill "$c" -draw "rectangle $x,$y $((x+CW-1)),$((y+RH-1))" )
    # text colour by luma
    l=$(magick xc:"$c" -colorspace Gray -format '%[fx:int(100*u)]' info:)
    if [ "$l" -gt 55 ]; then t="#1b1b1b"; else t="#f2f2f2"; fi
    cmd+=( -font "$FR" -pointsize 13 -fill "$t" -annotate +$((x+8))+$((y+RH-9)) "$c" )
  done
done
cmd+=( "$OUT" ); "${cmd[@]}"
