"""찍어 둔 그림의 물체와 자막이 쇼츠와 릴스의 안전한 칸(왼쪽 65, 오른쪽 192, 위 288, 아래 672px를 뺀 곳) 안에 있는지 잰다.
스쳐 지나가는 물체는 잠깐 나가도 된다. 가만히 읽히는 자막과 주인공이 나가면 고친다.

쓰는 법: python3 scripts/check/safe.py 이름 [프레임…]   (프레임을 안 적으면 다 찍은 그림을 8장마다 하나씩 본다. 시스템 python3)"""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "out" / sys.argv[1]
L, R, T, B = 65, 1080 - 192, 288, 1920 - 672


def box(path):
    a = np.asarray(Image.open(path).convert("RGB")).min(2) < 190          # 옅은 그림자와 흐려진 자막은 빼고 본다
    y, x = np.where(a.sum(1) > 3)[0], np.where(a.sum(0) > 3)[0]
    return path.stem, (int(x[0]), int(x[-1]), int(y[0]), int(y[-1])) if len(x) and len(y) else None


if __name__ == "__main__":
    asked = sys.argv[2:]
    paths = [OUT / f"stills/frame-{n}.png" for n in asked] or sorted((OUT / "frames").glob("*.png"))[::8]
    bad = 0
    with Pool(4) as pool:
        for name, b in pool.imap(box, paths):
            if not b: continue
            out = [k for k, no in (("왼쪽", b[0] < L), ("오른쪽", b[1] > R), ("위", b[2] < T), ("아래", b[3] > B)) if no]; bad += bool(out)
            if out or asked: print(name, "x", b[0], "~", b[1], " y", b[2], "~", b[3], " 벗어남: " + ", ".join(out) if out else "")
    print(f"안전한 칸 x {L}~{R}, y {T}~{B}. {len(paths)}장 가운데 {bad}장이 벗어남")
