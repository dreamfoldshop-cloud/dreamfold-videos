#!/usr/bin/env bash
# Usage: pipeline/make.sh scripts/<file>.json [tiktok|meta]
# Output: out/<name>.mp4 and work/<name>/sheet.png (contact sheet to check the frames)
set -euo pipefail
cd "$(dirname "$0")/.."
S="$1"; MODE="${2:-tiktok}"
LANG_=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('lang','es'))" "$S")
NAME=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['name'])" "$S")
VOICE=voices/es_ES-davefx-medium.onnx; [ "$LANG_" = pt ] && VOICE=voices/pt_PT-tugao-medium.onnx
[ -f "$VOICE" ] || ./setup.sh
mkdir -p out "work/$NAME"
python3 -W ignore pipeline/voice.py "$VOICE" "$S" "work/$NAME" "$LANG_"
MODE="$MODE" NODE_PATH="$(npm root -g)" node pipeline/render.js "work/$NAME" "out/$NAME.mp4"
