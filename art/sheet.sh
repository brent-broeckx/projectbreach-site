#!/bin/bash
# sheet.sh <out.png> <tile> <width> files...   contact sheet for checking renders
o=$1; t=$2; w=$3; shift 3; rm -f /tmp/s_*.png; i=0; for f in "$@"; do ffmpeg -v error -y -f lavfi -i color=0x140a2e:s=${w}x$((w*6/5)) -i "$f" -filter_complex "[1]scale=${w}:$((w*6/5)):force_original_aspect_ratio=decrease[a];[0][a]overlay=(W-w)/2:(H-h)/2" -frames:v 1 $(printf /tmp/s_%03d.png $i) </dev/null; i=$((i+1)); done
ffmpeg -v error -y -i /tmp/s_%03d.png -vf tile=$t -frames:v 1 "$o"
