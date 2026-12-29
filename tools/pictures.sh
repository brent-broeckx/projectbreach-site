#!/bin/bash
# Turns the renders in art/out into the pictures the site loads. Run it after art/render.sh. Missing renders are skipped.
cd "$(dirname "$0")/.."; O=art/out; P=public/img; mkdir -p $P/wreck
# Lamps get a soft glow here, because Cycles draws none itself.
GLOW="format=gbrp,split[a][b];[b]curves=all='0/0 .55/0 1/1',scale=iw/4:-1,gblur=sigma=14,scale=2560:1440[g];[a][g]blend=all_mode=screen:all_opacity=.55"
webp() { ffmpeg -v error -y -i "$1" -vf "$2" -c:v libwebp -quality "$4" -compression_level 6 "$3" </dev/null && echo "$3 $(($(stat -c%s "$3") / 1024)) KB"; }
for n in air-dark air-half air-full street pool row; do [ -f $O/$n.png ] || continue
  ffmpeg -v error -y -i $O/$n.png -filter_complex "scale=2560:1440:flags=lanczos,$GLOW,format=rgb24" -frames:v 1 $O/_glow.png </dev/null
  webp $O/_glow.png "null" $P/$n.webp 80; webp $O/_glow.png "scale=1280:-1:flags=lanczos" $P/$n-s.webp 78; done; rm -f $O/_glow.png
for n in runner technician demolition protector drone; do [ -f $O/$n.png ] || continue; webp $O/$n.png "scale=1250:-1:flags=lanczos" $P/cast-$n.webp 84; webp $O/$n.png "scale=640:-1:flags=lanczos" $P/cast-$n-s.webp 82; done
for n in m4a1 hk416 mp5a3 mosin spas12; do [ -f $O/$n.png ] || continue; webp $O/$n.png "scale=2000:-1:flags=lanczos" $P/gun-$n.webp 84; webp $O/$n.png "scale=900:-1:flags=lanczos" $P/gun-$n-s.webp 82; done
ls $O/wreck/*.png 2>/dev/null | xargs -P 6 -I{} bash -c 'n=$(basename "$1" .png); n=$(printf %02d $((10#$n))); for v in "l 1280 74" "s 720 72"; do set -- "$1" $v; ffmpeg -v error -y -threads 2 -i "$1" -vf scale=$3:-1:flags=lanczos -c:v libwebp -quality $4 -compression_level 4 '$P'/wreck/$2$n.webp </dev/null; done' _ {}
du -sh $P $P/wreck
