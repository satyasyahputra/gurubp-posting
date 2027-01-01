#!/bin/bash
# Crop the mascot sheets in ../XANTOSO-Maskot into src/assets/mascots/*.png for Vite ES imports.
# Needs ffmpeg.
#     bash tools/build_mascot.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=../XANTOSO-Maskot
OUT=src/assets/mascots
mkdir -p "$OUT"
# add <id> <file> <crop w:h:x:y> <output height>
add() {
  ffmpeg -v error -y -i "$SRC/$2" -vf "crop=$3,scale=-2:$4:flags=lanczos" -pix_fmt rgba -compression_level 9 -pred mixed -frames:v 1 "$OUT/$1.png"
}
add laugh   XNTS_render_emoji.png 548:660:589:555   660
add glasses XNTS_render_emoji.png 500:660:65:555    660
add think   XNTS_render_emoji.png 514:662:608:1461  660
add angry   XNTS_render_emoji.png 496:662:68:1461   660
add dizzy   XNTS_render_emoji.png 500:660:1162:555  660
add bstn    BSTN_fill.png         568:700:989:346   660
add face    XNTS_render_fill.png  484:484:622:1458  160
