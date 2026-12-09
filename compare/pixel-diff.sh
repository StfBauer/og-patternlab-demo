#!/bin/bash
# Compares two folders of screenshots shot by shoot.mjs (1280/ and 390/), file by file, with ImageMagick.
# A pixel counts as different when a channel differs by more than 1 of 255: the baseline of the live demo differed by exactly
# that between two runs, in two background photos.
# Prints one tab-separated line per pair: width, name, result, differing pixels, size A, size B, box of the differences.
# Usage: compare/pixel-diff.sh <folder A> <folder B>
set -uo pipefail
A=$1; B=$2
for w in 1280 390; do
  for a in "$A/$w"/*.png; do
    n=$(basename "$a" .png); b="$B/$w/$n.png"
    [ -f "$b" ] || continue
    sa=$(magick identify -format '%wx%h' "$a"); sb=$(magick identify -format '%wx%h' "$b")
    if cmp -s "$a" "$b"; then printf '%s\t%s\tidentical\t0\t%s\t%s\t\n' $w "$n" "$sa" "$sb"; continue; fi
    # Compare on the larger canvas, so a change in height counts as the rows that only one of them has.
    W=$(( $(echo "$sa $sb" | tr 'x ' '\n\n' | sed -n '1p;3p' | sort -n | tail -1) ))
    H=$(( $(echo "$sa $sb" | tr 'x ' '\n\n' | sed -n '2p;4p' | sort -n | tail -1) ))
    px=$(magick \( "$a" -background magenta -extent ${W}x$H \) \( "$b" -background magenta -extent ${W}x$H \) \
      -fuzz 0.4% -metric AE -compare -format '%[distortion]' info: 2>&1)
    # ImageMagick 7 gives AE as a fraction of the pixels; turn it into a count.
    px=$(awk -v f="$px" -v n=$((W * H)) 'BEGIN { printf "%d", f * n + 0.5 }')
    box=$(magick \( "$a" -background magenta -extent ${W}x$H \) \( "$b" -background magenta -extent ${W}x$H \) \
      -compose difference -composite -colorspace gray -threshold 0.4% -format '%@' info: 2>/dev/null)
    if [ "$px" = "0" ]; then r="within 1/255"; else r="differs"; fi
    printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' $w "$n" "$r" "$px" "$sa" "$sb" "$box"
  done
done
