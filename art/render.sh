#!/bin/bash
# Renders every picture on the site into art/out. Two jobs at a time suits an 8 GB card.
# render.sh            everything
# render.sh cast guns  only those groups: air places cast guns wreck model
cd "$(dirname "$0")"; W=$(pwd -W 2>/dev/null || pwd); B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p out/wreck cache/color cache/detail; L="$W/../../projectbreach/Assets/Breach/Resources/Lot"
[ -f cache/color/47.png ] || for k in Color Detail; do ffmpeg -v error -y -i "$L/Lot$k.png" -vf "untile=8x6,scale=512:512" -fps_mode passthrough -start_number 0 cache/${k,,}/%02d.png </dev/null; done
want=" ${*:-air places cast guns wreck model} "; jobs=(); has() { [[ "$want" == *" $1 "* ]]; }
has cast && jobs+=("-P $W/cast.py -- Technician technician Shoot:.4 24" "-P $W/cast.py -- Demolition demolition Shoot:.4 24" "-P $W/cast.py -- Protector protector Shoot:.4 24" "-P $W/cast.py -- Runner runner none 24" "-P $W/cast.py -- Drone drone none 24")
has guns && jobs+=("-P $W/guns.py -- M4A1 m4a1 1111 RedDot" "-P $W/guns.py -- HK416 hk416 2121 Holo" "-P $W/guns.py -- MP5A3 mp5a3 2111 RedDot" "-P $W/guns.py -- Mosin mosin 1011 Sniper" "-P $W/guns.py -- SPAS12 spas12 1101 none")
has air && jobs+=("--factory-startup -P $W/arena.py -- air air-full full haze" "--factory-startup -P $W/arena.py -- air air-dark dark haze" "--factory-startup -P $W/arena.py -- air air-half half haze")
has places && jobs+=("--factory-startup -P $W/arena.py -- street street full haze" "--factory-startup -P $W/arena.py -- pool pool full haze" "--factory-startup -P $W/arena.py -- row row full haze")
has wreck && jobs+=("-P $W/wreck.py -- 0 23" "-P $W/wreck.py -- 24 47")
has model && jobs+=("-P $W/runner_glb.py")
printf '%s\n' "${jobs[@]}" | xargs -P 2 -L 1 "$B" -b 2>&1 | grep --line-buffered -E "SHOT|Error:"
