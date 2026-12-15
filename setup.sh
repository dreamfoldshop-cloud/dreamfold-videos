#!/usr/bin/env bash
# Installs what the video pipeline needs (idempotent). Chromium/Playwright and ffmpeg are expected to exist.
set -e
cd "$(dirname "$0")"
pip install -q piper-tts==1.9.1 numpy pillow 2>/dev/null || pip install -q --break-system-packages piper-tts==1.9.1 numpy pillow
mkdir -p voices
B=https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0
for e in onnx onnx.json; do
  [ -f voices/es_ES-davefx-medium.$e ] || curl -sSL -o voices/es_ES-davefx-medium.$e "$B/es/es_ES/davefx/medium/es_ES-davefx-medium.$e"
  [ -f voices/pt_PT-tugao-medium.$e ] || curl -sSL -o voices/pt_PT-tugao-medium.$e "$B/pt/pt_PT/tug%C3%A3o/medium/pt_PT-tug%C3%A3o-medium.$e"
done
echo "setup ok"
