#!/bin/bash
# Scale the logos in ../sponsor into src/assets/sponsors/*.png for Vite ES imports.
# Needs ffmpeg.
#     bash tools/build_sponsors.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=src/assets/sponsors
mkdir -p "$OUT"
for id in argonaut jbcustom bikyu royalhobby cxp otobento bopan; do
  ffmpeg -v error -y -i "../sponsor/$id.png" -vf "scale=260:260:force_original_aspect_ratio=decrease:flags=lanczos" -pix_fmt rgba -compression_level 9 -pred mixed -frames:v 1 "$OUT/$id.png"
done
