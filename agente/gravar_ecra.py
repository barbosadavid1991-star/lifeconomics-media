#!/usr/bin/env python3
"""Grava um site a sério (scroll, destaque, zoom) em mp4 vertical 1080x1920, fotograma a fotograma.
Uso: python3 agente/gravar_ecra.py <spec.json> <saida.mp4>
spec: {"url": "...", "fps": 30, "esconder": ["seletor css", ...],
       "passos": [{"tipo":"pausa","s":1},
                  {"tipo":"scroll","ate":900 | "seletor css","s":2},
                  {"tipo":"destaque","seletor":"h1","s":2,"zoom":1.3}]}
Não faz login nem preenche nada: só páginas públicas. Ver sempre os fotogramas antes de usar."""
import io, json, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright

W, H, DSF = 1080, 1920, 2.5  # janela 432x768 (telemóvel)
ease = lambda t: t * t * (3 - 2 * t)

def main(spec_path, out):
    spec = json.load(open(spec_path)); fps = spec.get("fps", 30)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-crf", "20",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 432, "height": 768}, device_scale_factor=DSF, is_mobile=True, has_touch=True)
        pg.goto(spec["url"], wait_until="load", timeout=60000); pg.wait_for_timeout(2500)
        if spec.get("esconder"):
            pg.add_style_tag(content=",".join(spec["esconder"]) + "{display:none!important}")

        pg.evaluate("window.scrollTo({top:0,behavior:'instant'})"); pg.wait_for_timeout(500)

        def frame(z=1.0, cx=.5, cy=.5):
            im = Image.open(io.BytesIO(pg.screenshot(type="jpeg", quality=92))).convert("RGB")
            if z > 1:
                w, h = im.width / z, im.height / z
                x = min(max(cx * im.width - w / 2, 0), im.width - w); y = min(max(cy * im.height - h / 2, 0), im.height - h)
                im = im.crop((int(x), int(y), int(x + w), int(y + h)))
            return im.resize((W, H), Image.LANCZOS).tobytes()

        for st in spec["passos"]:
            n = max(1, round(st.get("s", 1) * fps))
            if st["tipo"] == "pausa":
                f = frame()
                for _ in range(n): ff.stdin.write(f)
            elif st["tipo"] == "scroll":
                y0 = pg.evaluate("scrollY"); alvo = st["ate"]
                if isinstance(alvo, str):
                    alvo = pg.locator(alvo).first.evaluate("e=>e.getBoundingClientRect().top+scrollY-260")
                for i in range(n):
                    pg.evaluate("y=>window.scrollTo({top:y,behavior:'instant'})", y0 + (alvo - y0) * ease((i + 1) / n))
                    ff.stdin.write(frame())
            elif st["tipo"] == "destaque":
                bx = pg.locator(st["seletor"]).first.bounding_box()
                if not bx or bx["y"] < 0 or bx["y"] + bx["height"] > 768:
                    sys.exit(f"destaque fora do ecrã: {st['seletor']} {bx}")
                pg.evaluate("""b=>{const d=document.createElement('div');d.id='lc-box';d.style.cssText=
                  `position:fixed;left:${b.x-8}px;top:${b.y-8}px;width:${b.width+16}px;height:${b.height+16}px;
                  border:4px solid #ffcc33;border-radius:12px;box-shadow:0 0 0 2000px rgba(8,14,40,.45);
                  z-index:2147483647;pointer-events:none;box-sizing:border-box`;document.documentElement.append(d)}""", bx)
                cx, cy = (bx["x"] + bx["width"] / 2) / 432, (bx["y"] + bx["height"] / 2) / 768
                z = st.get("zoom", 1.25); r = max(1, round(.5 * fps))
                for i in range(n):
                    k = ease(min(1, (i + 1) / r, (n - i) / r))
                    ff.stdin.write(frame(1 + (z - 1) * k, cx, cy))
                pg.evaluate("document.getElementById('lc-box').remove()")
        b.close()
    ff.stdin.close()
    if ff.wait(): sys.exit("ffmpeg falhou")

if __name__ == "__main__":
    main(*sys.argv[1:3])
