#!/usr/bin/env python3
"""Gera um vídeo vertical (Reels / TikTok / Shorts) da Lifeconomics a partir de um JSON.

Uso:  python3 agente/render_video.py posts/<id>/video.json
Antes (uma vez por sessão):  bash agente/setup_video.sh

video.json:
{
  "id": "2026-12-03-1-subscriptions",
  "music_seed": 7,                      # opcional: muda o tom/ritmo da música
  "scenes": [
    {"title": "You're overpaying $100/month", "body": "", "say": "Narração em inglês desta cena.", "pose": "chocado"},
    ...
  ]
}
pose: feliz | chocado | a_pensar | a_celebrar | a_apontar | portatil | null
Opcional por cena (formato "ecrã em cima, Bit em baixo", como os reels de ferramentas):
  "image": "caminho/para/screenshot.png"   -> painel com a imagem (ex.: screenshot da ferramenta feito com Firecrawl)
  "chat": [["you","pergunta"],["ai","resposta"]] -> painel com uma conversa genérica de IA desenhada por nós (sem logótipos)
Cada cena dura o tempo da narração (+ pausa). Para o TikTok pagar, o vídeo deve passar 60 s
(~150–170 palavras de narração no total). Para Reels/Shorts 20–45 s chegam.

Saída na pasta do json: reel_9x16.mp4 (1080x1920, H.264 + AAC), capa.jpg (1.º frame útil) e voz/legendas em /tmp.
Tudo grátis e local: voz Kokoro (am_michael, Apache-2.0; LC_TTS=piper força a reserva Piper en_US-ryan-high), música original gerada com numpy.
"""
import json, os, sys, subprocess, wave, math, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POSES = os.path.join(ROOT, "marca", "poses")
VOICE = os.environ.get("LC_VOICE", os.path.expanduser("~/voices/en_US-ryan-high.onnx"))
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
NAVY, GREEN, INK, GRID = (30, 58, 138), (22, 163, 74), (17, 24, 39), (238, 242, 247)
W, H, FPS, SR = 1080, 1920, 30, 44100


def ffmpeg_exe():
    for c in ("ffmpeg",):
        if subprocess.call(["which", c], stdout=subprocess.DEVNULL) == 0:
            return c
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def font(p, s):
    return ImageFont.truetype(p, s)


def wrap(d, text, f, max_w):
    out, line = [], ""
    for w in text.split():
        t = (line + " " + w).strip()
        if d.textlength(t, font=f) <= max_w:
            line = t
        else:
            if line:
                out.append(line)
            line = w
    if line:
        out.append(line)
    return out


def fit(d, text, path, start, min_size, max_w, max_h):
    s = start
    while s >= min_size:
        f = font(path, s)
        lines = wrap(d, text, f, max_w)
        if len(lines) * s * 1.18 <= max_h:
            return f, lines, s
        s -= 4
    f = font(path, min_size)
    return f, wrap(d, text, f, max_w), min_size


# ---------- áudio ----------
KOKORO_DIR = os.path.expanduser("~/voices/kokoro")
KOKORO_VOICE = os.environ.get("LC_KOKORO_VOICE", "am_michael")
_kokoro = None


def tts_kokoro(text):
    """Kokoro TTS (Apache-2.0, grátis, CPU). Devolve float32 a SR ou None se não houver."""
    global _kokoro
    if os.environ.get("LC_TTS", "kokoro") != "kokoro":
        return None
    m, v = os.path.join(KOKORO_DIR, "kokoro-v1.0.int8.onnx"), os.path.join(KOKORO_DIR, "voices-v1.0.bin")
    if not (os.path.exists(m) and os.path.exists(v)):
        return None
    try:
        if _kokoro is None:
            from kokoro_onnx import Kokoro
            _kokoro = Kokoro(m, v)
        a, sr = _kokoro.create(text, voice=KOKORO_VOICE, speed=float(os.environ.get("LC_KOKORO_SPEED", "1.05")),
                               lang="en-gb" if KOKORO_VOICE.startswith("b") else "en-us")
        a = np.asarray(a, dtype=np.float32)
        if sr != SR:
            x = np.linspace(0, len(a) - 1, int(len(a) * SR / sr))
            a = np.interp(x, np.arange(len(a)), a).astype(np.float32)
        return a
    except Exception as e:  # reserva: Piper
        print("kokoro falhou, uso Piper:", e, file=sys.stderr)
        return None


def tts(text, out_wav):
    a = tts_kokoro(text)
    if a is not None:
        with wave.open(out_wav, "w") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
        return a
    p = subprocess.run([sys.executable, "-m", "piper", "-m", VOICE, "-f", out_wav,
                        "--length-scale", "0.95", "--sentence-silence", "0.15"],
                       input=text.encode(), capture_output=True)
    if p.returncode != 0 or not os.path.exists(out_wav):
        raise RuntimeError("piper falhou: " + p.stderr.decode()[-400:])
    with wave.open(out_wav) as w:
        sr, n = w.getframerate(), w.getnframes()
        a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if sr != SR:  # reamostragem linear simples
        x = np.linspace(0, len(a) - 1, int(len(a) * SR / sr))
        a = np.interp(x, np.arange(len(a)), a)
    return a


def music(total_s, seed):
    rng = np.random.default_rng(seed)
    t = np.arange(int(total_s * SR)) / SR
    base = 220 * 2 ** (int(rng.integers(-3, 4)) / 12)
    prog = [0, -4, 3, -2]  # i–VI–III–VII (soa a lo-fi otimista)
    bpm = 92
    beat = 60 / bpm
    bar = beat * 4
    out = np.zeros_like(t)
    for i, start in enumerate(np.arange(0, total_s, bar)):
        root = base * 2 ** (prog[i % 4] / 12)
        seg = (t >= start) & (t < start + bar)
        tt = t[seg] - start
        env = np.minimum(1, tt / 0.4) * np.minimum(1, (bar - tt) / 0.4)
        for r in (1, 1.25 if i % 2 else 1.2, 1.5, 2):
            out[seg] += 0.05 * env * np.sin(2 * np.pi * root * r * tt + 0.3 * np.sin(2 * np.pi * 0.5 * tt))
        out[seg] += 0.06 * env * np.sin(2 * np.pi * root / 2 * tt)  # baixo
    # batida suave: kick + hi-hat
    for k in np.arange(0, total_s, beat):
        i0 = int(k * SR)
        n = int(0.18 * SR)
        tt = np.arange(n) / SR
        kick = 0.35 * np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 18)
        seg = out[i0:i0 + n]
        seg += kick[:len(seg)]
        h0 = int((k + beat / 2) * SR)
        hn = int(0.04 * SR)
        hat = 0.04 * rng.standard_normal(hn) * np.exp(-np.arange(hn) / SR * 90)
        seg2 = out[h0:h0 + hn]
        seg2 += hat[:len(seg2)]
    fade = int(1.5 * SR)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out / (np.abs(out).max() + 1e-9)


# ---------- imagem ----------
_pose_cache = {}


def pose_img(name, h=760):
    if not name:
        return None
    key = (name, h)
    if key not in _pose_cache:
        im = Image.open(os.path.join(POSES, f"bit_{name}.png")).convert("RGBA")
        bb = im.getbbox()
        im = im.crop(bb) if bb else im
        w = int(im.width * h / im.height)
        _pose_cache[key] = im.resize((w, h), Image.LANCZOS)
    return _pose_cache[key]


def background():
    bg = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(bg)
    for x in range(0, W, 60):
        d.line([(x, 0), (x, H)], fill=GRID, width=2)
    for y in range(0, H, 60):
        d.line([(0, y), (W, y)], fill=GRID, width=2)
    d.rectangle([0, H - 130, W, H], fill=NAVY)
    d.text((60, H - 92), "@lifeconomicshq", font=font(BOLD, 44), fill="white")
    d.text((W - 60, H - 92), "Smarter money, better life.", font=font(REG, 30), fill=(187, 247, 208), anchor="ra")
    return bg


def rounded_panel(im, w_max=960, h_max=640):
    im = im.convert("RGB")
    r = min(w_max / im.width, h_max / im.height)
    im = im.resize((int(im.width * r), int(im.height * r)), Image.LANCZOS)
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=28, fill=255)
    out = Image.new("RGBA", (im.width + 16, im.height + 16), (0, 0, 0, 0))
    ImageDraw.Draw(out).rounded_rectangle([0, 0, out.width - 1, out.height - 1], radius=34, fill=NAVY)
    out.paste(im, (8, 8), mask)
    return out


def chat_panel(msgs, w=960):
    f = font(REG, 40)
    fb = font(BOLD, 30)
    tmp = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    blocks, hgt = [], 40
    for who, txt in msgs:
        lines = wrap(tmp, txt, f, w - 220)
        bh = len(lines) * 52 + 70
        blocks.append((who, lines, bh))
        hgt += bh + 30
    im = Image.new("RGB", (w, hgt), (248, 250, 252))
    d = ImageDraw.Draw(im)
    y = 30
    for who, lines, bh in blocks:
        me = who.lower().startswith("you")
        bw = max(d.textlength(l, font=f) for l in lines) + 60
        x0 = w - bw - 30 if me else 30
        d.rounded_rectangle([x0, y, x0 + bw, y + bh], radius=26, fill=(219, 234, 254) if me else "white", outline=(203, 213, 225), width=2)
        d.text((x0 + 30, y + 14), "You" if me else "AI assistant", font=fb, fill=NAVY if me else GREEN)
        for k, l in enumerate(lines):
            d.text((x0 + 30, y + 56 + k * 52), l, font=f, fill=INK)
        y += bh + 30
    return im


def scene_static(sc):
    """Camada com título e corpo (sem animação)."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f, lines, s = fit(d, sc.get("title", ""), BOLD, 92, 52, W - 140, 330)
    y = 110
    for ln in lines:
        d.text((70, y), ln, font=f, fill=NAVY)
        y += int(s * 1.18)
    panel = None
    if sc.get("image"):
        panel = rounded_panel(Image.open(sc["image"]))
    elif sc.get("chat"):
        panel = rounded_panel(chat_panel(sc["chat"]))
    if panel is not None:
        layer.paste(panel, ((W - panel.width) // 2, max(y + 20, 330)), panel)
        return layer
    body = sc.get("body") or ""
    if body:
        fb, bl, bs = fit(d, body, REG, 46, 32, W - 140, 170)
        y += 20
        for ln in bl:
            d.text((70, y), ln, font=fb, fill=INK)
            y += int(bs * 1.25)
    return layer


def caption_chunks(text, dur):
    words = text.split()
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 4 or w[-1:] in ".,!?:;":
            chunks.append(" ".join(cur))
            cur = []
    if cur:
        chunks.append(" ".join(cur))
    total = sum(len(c) + 3 for c in chunks)
    t, out = 0.0, []
    for c in chunks:
        d = dur * (len(c) + 3) / total
        out.append((t, t + d, c))
        t += d
    return out


def draw_caption(frame, text, k, y_center=830):
    d = ImageDraw.Draw(frame)
    f = font(BOLD, 64)
    lines = wrap(d, text, f, W - 160)
    y0 = y_center - len(lines) * 40
    for i, ln in enumerate(lines):
        tw = d.textlength(ln, font=f)
        x = (W - tw) / 2
        y = y0 + i * 80
        pad = 18
        d.rounded_rectangle([x - pad, y - 8, x + tw + pad, y + 74], radius=18, fill=(17, 24, 39))
        d.text((x, y), ln, font=f, fill=(255, 255, 255) if i else (250, 204, 21))


def main(spec_path):
    spec = json.load(open(spec_path))
    out_dir = os.path.dirname(os.path.abspath(spec_path))
    tmp = tempfile.mkdtemp(prefix="lcvid_")
    scenes = spec["scenes"]
    voices, durs = [], []
    for i, sc in enumerate(scenes):
        a = tts(sc["say"], os.path.join(tmp, f"v{i}.wav"))
        a = np.concatenate([np.zeros(int(0.15 * SR)), a, np.zeros(int(0.35 * SR))])
        voices.append(a)
        durs.append(len(a) / SR)
    total = sum(durs)
    voice = np.concatenate(voices)
    mus = music(total + 0.5, spec.get("music_seed", 3))[:len(voice)]
    # ducking: música mais baixa quando há voz
    env = np.convolve(np.abs(voice), np.ones(4410) / 4410, mode="same")
    duck = np.where(env > 0.01, 0.10, 0.22)
    duck = np.convolve(duck, np.ones(8820) / 8820, mode="same")
    mix = voice * 0.95 + mus * duck
    mix = np.clip(mix / max(1.0, np.abs(mix).max()), -1, 1)
    wav_path = os.path.join(tmp, "mix.wav")
    with wave.open(wav_path, "w") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        st = (np.repeat(mix[:, None], 2, axis=1) * 32767).astype(np.int16)
        w.writeframes(st.tobytes())

    bg = background()
    statics = [scene_static(sc) for sc in scenes]
    caps = [caption_chunks(sc["say"], durs[i] - 0.5) for i, sc in enumerate(scenes)]
    out_mp4 = os.path.join(out_dir, "reel_9x16.mp4")
    ff = ffmpeg_exe()
    proc = subprocess.Popen([ff, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                             "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav_path,
                             "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p",
                             "-threads", "2", "-c:a", "aac", "-b:a", "160k", "-shortest",
                             "-movflags", "+faststart", out_mp4], stdin=subprocess.PIPE)
    n_total = int(total * FPS)
    t_scene0 = 0.0
    cover_saved = False
    for i, sc in enumerate(scenes):
        n = int(round(durs[i] * FPS))
        has_panel = bool(sc.get("image") or sc.get("chat"))
        p = pose_img(sc.get("pose"), 560 if has_panel else 760)
        cap_y = 1080 if has_panel else 830
        for f in range(n):
            t = f / FPS
            g = (t_scene0 + t)
            frame = bg.copy()
            # barra de progresso
            ImageDraw.Draw(frame).rectangle([0, 0, int(W * g / total), 16], fill=GREEN)
            # título entra a deslizar e a aparecer
            a = min(1.0, t / 0.35)
            off = int((1 - a) ** 2 * 80)
            lay = statics[i]
            if a < 1:
                lay = lay.copy()
                lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
            frame.paste(lay, (0, off), lay)
            if p is not None:
                bob = int(10 * math.sin(2 * math.pi * 1.2 * g))
                pa = min(1.0, max(0.0, (t - 0.1) / 0.3))
                px = ((W - p.width - 40) if has_panel else (W - p.width) // 2) + int((1 - pa) * 400)
                frame.paste(p, (px, H - 130 - p.height - 20 + bob), p)
            for (s0, s1, txt) in caps[i]:
                if s0 <= t - 0.15 < s1:
                    draw_caption(frame, txt, f, cap_y)
                    break
            if not cover_saved and i == 0 and t >= 0.6:
                frame.convert("RGB").save(os.path.join(out_dir, "capa.jpg"), quality=92)
                cover_saved = True
            proc.stdin.write(frame.convert("RGB").tobytes())
        t_scene0 += n / FPS
    proc.stdin.close()
    proc.wait()
    print(f"ok: {out_mp4} ({total:.1f} s, {len(scenes)} cenas)")


if __name__ == "__main__":
    main(sys.argv[1])
