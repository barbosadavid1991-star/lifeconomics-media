#!/usr/bin/env bash
# Prepara o ambiente para render_video.py (voz Piper grátis + numpy/Pillow). Corre uma vez por sessão.
set -e
pip install --break-system-packages -q piper-tts kokoro-onnx soundfile numpy pillow imageio-ffmpeg 2>/dev/null || pip install -q piper-tts kokoro-onnx soundfile numpy pillow imageio-ffmpeg
mkdir -p ~/voices
for f in en_US-ryan-high.onnx en_US-ryan-high.onnx.json; do
  [ -s ~/voices/$f ] || curl -sL --max-time 300 -o ~/voices/$f "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/high/$f"
done
# Kokoro TTS (voz principal, Apache-2.0); Piper fica como reserva
mkdir -p ~/voices/kokoro
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s ~/voices/kokoro/$f ] || curl -sL --max-time 400 -o ~/voices/kokoro/$f "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
echo "setup ok"
