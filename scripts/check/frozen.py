"""다 찍은 그림에서 1박 넘게 멈춰 있는 곳을 찾는다. 일부러 비운 정적 말고는 나오지 않아야 한다.

쓰는 법: python3 scripts/check/frozen.py round-price   (Pillow가 있는 시스템 python3로 돌린다)"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "out" / sys.argv[1]


def load(f):
    im = Image.open(OUT / f"frames/{f:05d}.png").convert("L"); w, h = im.size
    return np.asarray(im.crop((0, h * 5 // 32, w, h * 21 // 32)).resize((270, 240)), dtype=float)   # 자막 위쪽만 본다


if __name__ == "__main__":
    tl = json.loads((OUT / "timeline.json").read_text()); beat = tl["framesPerBeat"]
    with Pool(4) as p: a = p.map(load, range(0, tl["totalFrames"], 2))
    run = found = 0
    for i, d in enumerate([abs(a[i] - a[i - 1]).max() for i in range(len(a))] + [99]):
        if d < 14: run += 1; continue
        if run * 2 >= beat: found += 1; print(f"멈춤 {(i - run) * 2 / beat:.2f}~{i * 2 / beat:.2f}박")
        run = 0
    print(f"멈춘 곳 {found}곳")
