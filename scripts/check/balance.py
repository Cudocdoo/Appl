"""악기마다 따로 연주시켜 구간별 크기(dB)를 견준다. 휴대폰에서 들리는 250Hz 위만 잰다. 주인공이 가장 커야 한다.

쓰는 법: npm run timeline -- 이름 다음에 .venv/bin/python scripts/check/balance.py 이름 8-14 40-46 64-72"""
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "audio"))
import studio

studio.master = lambda x, target: x                     # 마무리 전의 크기를 그대로 본다
tl = json.loads((ROOT / "out" / sys.argv[1] / "timeline.json").read_text()); n = tl["framesPerBeat"] * studio.SR // tl["fps"]
spans = [tuple(map(int, a.split("-"))) for a in sys.argv[2:]] or [(b, b + 8) for b in range(0, tl["totalFrames"] // tl["framesPerBeat"], 8)]
print(" " * 9, *[f"{f'{a}-{b}':>7s}" for a, b in spans])
for kind in dict.fromkeys(c["kind"] for c in tl["sounds"]):
    x = studio.render({**tl, "sounds": [c for c in tl["sounds"] if c["kind"] == kind]})
    size = [20 * np.log10(np.sqrt((studio.filt(x[a * n:b * n], "highpass", 250) ** 2).mean()) + 1e-6) for a, b in spans]
    print(f"{kind:9s}", *[f"{v:7.1f}" if v > -60 else "      -" for v in size])
