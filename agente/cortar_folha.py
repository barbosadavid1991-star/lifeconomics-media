#!/usr/bin/env python3
"""Corta uma folha (grelha) do Bit em imagens individuais com fundo transparente.
Uso: python3 agente/cortar_folha.py <folha.png> <colunas> <linhas> <pasta_saida> <prefixo>"""
import sys, os
import numpy as np
from PIL import Image
from collections import deque

def cut(path, cols, rows, outdir, prefix):
    os.makedirs(outdir, exist_ok=True)
    a = np.array(Image.open(path).convert("RGBA"))
    H, W = a.shape[:2]
    # fronteiras: procura a linha/coluna mais branca perto de cada divisão teórica
    def bounds(n, size, axis):
        white = (a[:, :, :3].min(axis=2) > 235).mean(axis=axis)
        b = [0]
        for k in range(1, n):
            c = int(k * size / n); w = int(size / n * 0.25)
            seg = white[c - w:c + w]
            b.append(c - w + int(np.argmax(seg)))
        return b + [size]
    xs, ys = bounds(cols, W, 0), bounds(rows, H, 1)
    out = []
    for r in range(rows):
        for c in range(cols):
            cell = a[ys[r]:ys[r + 1], xs[c]:xs[c + 1]].copy()
            white = cell[:, :, :3].min(axis=2) > 232
            h, w = white.shape
            bg = np.zeros_like(white); q = deque()
            for x in range(w):
                for y in (0, h - 1):
                    if white[y, x] and not bg[y, x]: bg[y, x] = 1; q.append((y, x))
            for y in range(h):
                for x in (0, w - 1):
                    if white[y, x] and not bg[y, x]: bg[y, x] = 1; q.append((y, x))
            while q:
                y, x = q.popleft()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not bg[ny, nx]:
                        bg[ny, nx] = 1; q.append((ny, nx))
            cell[:, :, 3] = np.where(bg, 0, 255)
            im = Image.fromarray(cell)
            bb = im.getbbox()
            if not bb: continue
            im = im.crop(bb)
            name = f"{prefix}_{r * cols + c + 1:02d}.png"
            im.save(os.path.join(outdir, name)); out.append(name)
    print(len(out), "imagens em", outdir)

if __name__ == "__main__":
    cut(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5])
