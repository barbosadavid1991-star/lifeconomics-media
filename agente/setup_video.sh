#!/usr/bin/env bash
# Prepara o ambiente para render_video.py (voz Piper grátis + numpy/Pillow). Corre uma vez por sessão.
set -e
pip install --break-system-packages -q piper-tts numpy pillow imageio-ffmpeg 2>/dev/null || pip install -q piper-tts numpy pillow imageio-ffmpeg
mkdir -p ~/voices
for f in en_US-ryan-high.onnx en_US-ryan-high.onnx.json; do
  [ -s ~/voices/$f ] || curl -sL --max-time 300 -o ~/voices/$f "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/high/$f"
done
echo "setup ok"
