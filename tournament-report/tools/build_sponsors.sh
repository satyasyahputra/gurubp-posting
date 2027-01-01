#!/bin/bash
# Pack the logos in ../sponsor into ../sponsors.js (window.SPONSORS = { id: dataURI }), in the order they appear on a poster.
# Data URIs keep the canvas exportable when the page is opened from file://. Needs ffmpeg.
#     bash tools/build_sponsors.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
echo 'window.SPONSORS={};' > "$TMP/sponsors.js"
for id in argonaut jbcustom bikyu royalhobby cxp otobento bopan; do
  ffmpeg -v error -y -i "../sponsor/$id.png" -vf "scale=260:260:force_original_aspect_ratio=decrease:flags=lanczos" -pix_fmt rgba -compression_level 9 -pred mixed -frames:v 1 "$TMP/$id.png"
  printf "window.SPONSORS.%s='data:image/png;base64,%s';\n" "$id" "$(base64 < "$TMP/$id.png" | tr -d '\n')" >> "$TMP/sponsors.js"
done
mv "$TMP/sponsors.js" sponsors.js
