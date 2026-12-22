#!/usr/bin/env python3
"""Prepara o áudio (voz + música) e os tempos para um vídeo Remotion da Lifeconomics.

Uso: python3 agente/video_prep.py posts/<id>/remotion.json
Antes: bash agente/setup_video.sh  (voz Piper) e, uma vez, `cd agente/remotion && npm i`.

remotion.json = os "props" do vídeo + guião:
{
  "id": "<id>", "composition": "SwapList", "music_seed": 7,
  "scenes": [ {"key": "hook", "say": "..."}, {"key": "swap1", "say": "..."}, ... ],
  ... qualquer outro campo de conteúdo que a composição use (ex.: "swaps": [...])
}
Saída:
  agente/remotion/public/<id>/audio.wav   (voz + música original, com ducking)
  posts/<id>/props.json                  (remotion.json + timing: scenes[i].start/dur em frames,
                                          captions [{start,end,text}], amp[] por frame, totalFrames)
Depois: cd agente/remotion && npx remotion render <composition> ../../posts/<id>/reel_9x16.mp4 \
          --props=../../posts/<id>/props.json --browser-executable=$(which google-chrome) (se existir)
"""
import json, os, sys, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render_video import tts, music, caption_chunks, SR  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30


def main(path):
    spec = json.load(open(path))
    vid = spec["id"]
    pub = os.path.join(ROOT, "agente", "remotion", "public", vid)
    os.makedirs(pub, exist_ok=True)
    parts, frame = [], 0
    captions = []
    for i, sc in enumerate(spec["scenes"]):
        a = tts(sc["say"], os.path.join(pub, f"_v{i}.wav"))
        os.remove(os.path.join(pub, f"_v{i}.wav"))
        lead, tail = 0.12, float(sc.get("pause", 0.3))
        a = np.concatenate([np.zeros(int(lead * SR)), a, np.zeros(int(tail * SR))])
        n = int(round(len(a) / SR * FPS))
        a = np.pad(a, (0, max(0, int(n / FPS * SR) - len(a))))[: int(n / FPS * SR)]
        speak = len(a) / SR - lead - tail
        for s0, s1, txt in caption_chunks(sc["say"], speak):
            captions.append({"start": frame + int((lead + s0) * FPS), "end": frame + int((lead + s1) * FPS), "text": txt})
        sc["start"], sc["dur"] = frame, n
        frame += n
        parts.append(a)
    voice = np.concatenate(parts)
    total = frame
    # gravações reais de ecrã (agente/gravar_ecra.py): "screens": [{"file": "posts/<id>/x.mp4", ...}]
    import shutil
    for j, scr in enumerate(spec.get("screens", [])):
        src = scr.get("file") or scr.get("src")
        if src and os.path.exists(os.path.join(ROOT, src)):
            shutil.copy(os.path.join(ROOT, src), os.path.join(pub, f"screen{j}.mp4"))
            scr["src"] = f"{vid}/screen{j}.mp4"
    mus = music(total / FPS + 0.5, spec.get("music_seed", 3))[: len(voice)]
    env = np.convolve(np.abs(voice), np.ones(4410) / 4410, mode="same")
    duck = np.convolve(np.where(env > 0.01, 0.09, 0.2), np.ones(8820) / 8820, mode="same")
    mix = np.clip(voice * 0.95 + mus * duck, -1, 1)
    with wave.open(os.path.join(pub, "audio.wav"), "w") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.repeat(mix[:, None], 2, axis=1) * 32767).astype(np.int16).tobytes())
    spf = SR // FPS
    amp = [round(float(np.sqrt(np.mean(voice[i * spf:(i + 1) * spf] ** 2))) * 6, 3) for i in range(total)]
    spec.update({"totalFrames": total, "captions": captions, "amp": [min(1.0, x) for x in amp],
                 "audio": f"{vid}/audio.wav"})
    out = os.path.join(os.path.dirname(os.path.abspath(path)), "props.json")
    json.dump(spec, open(out, "w"), ensure_ascii=False)
    print(f"ok: {total} frames ({total / FPS:.1f} s) -> {out}")


if __name__ == "__main__":
    main(sys.argv[1])
