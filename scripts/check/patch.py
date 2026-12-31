"""고친 구간만 다시 찍은 스틸을 전체 그림(frames)에 덮어쓴다. 덮기 전에 구간의 양 끝이 원래 그림과 같은지 견준다.
끝의 차이가 크면 움직임이 구간 밖까지 이어진다는 뜻이니 몇 장 더 찍어 다시 돌린다. 뒤에 npm run render -- 이름 --sound

쓰는 법: bash scripts/check/shoot.sh 이름 $(seq 446 499) 다음에 python3 scripts/check/patch.py 이름 446-499 803-830"""
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / "out" / sys.argv[1]
load = lambda p: np.asarray(Image.open(p).convert("RGB")).astype(int)
for span in sys.argv[2:]:
    a, b = (list(map(int, span.split("-"))) * 2)[:2]
    for n in dict.fromkeys((a, b)):
        old = OUT / f"frames/{n:05d}.png"
        print(n, f"원래 그림과 가장 큰 차이 {abs(load(OUT / f'stills/frame-{n}.png') - load(old)).max()}" if old.exists() else "새로 더한 그림")
    for n in range(a, b + 1): shutil.copy(OUT / f"stills/frame-{n}.png", OUT / f"frames/{n:05d}.png")
