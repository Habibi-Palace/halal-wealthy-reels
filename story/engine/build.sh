#!/usr/bin/env bash
# bash build.sh episodes/s01-p1.json /path/to/workdir [stills 1,5,9]
# needs: KIT=/home/claude/kit (venv + kokoro models), `npm i three@0.170.0` in $THREE_HOME, global playwright
set -euo pipefail
E="$(cd "$(dirname "$0")" && pwd)"; EP="$(realpath "$1")"; WORK="$2"; mkdir -p "$WORK"; WORK="$(realpath "$WORK")"
KIT="${KIT:-/home/claude/kit}"; PY="$KIT/.venv/bin/python"
export THREE_DIR="${THREE_HOME:-/home/claude/story-work}/node_modules/three"
export PW="${PW:-$(npm root -g)/playwright}" MODELS="$KIT/models"
export FONT="${FONT:-$(ls /root/.claude/skills/synced/*/stick-figure/engine/template/web/fonts/Poppins-Bold.ttf | head -1)}"
cp "$EP" "$WORK/episode.json"
[ -f "$WORK/timing.json" ] && [ "${REVOICE:-0}" = 0 ] || "$PY" "$E/audio.py" voice "$EP" "$WORK"
if [ "${3:-}" = stills ]; then node "$E/render.mjs" "$WORK" stills "$4"; exit; fi
"$PY" "$E/audio.py" mix "$EP" "$WORK"
node "$E/render.mjs" "$WORK" video
ffmpeg -v error -y -i "$WORK/silent.mp4" -i "$WORK/mix.wav" -map 0:v -map 1:a -c:v libx264 -crf 22 -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.5:LRA=9" -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart "$WORK/final.mp4"
echo "done: $WORK/final.mp4"
