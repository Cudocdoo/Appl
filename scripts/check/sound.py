"""완성한 out/이름/audio.wav와 시간표를 재서 박자별 크기/소리 수, 전체 음량, 좌우 폭을 보여준다.

쓰는 법: npm run render -- 이름 --sound 다음에 .venv/bin/python scripts/check/sound.py 이름"""
import collections
import json
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "audio"))
import studio

OUT = ROOT / "out" / sys.argv[1]
tl = json.loads((OUT / "timeline.json").read_text()); a = wavfile.read(OUT / "audio.wav")[1] / 32767
beat = tl["framesPerBeat"]; n = int(beat * tl["sampleRate"] / tl["fps"]); beats = len(a) // n
count = collections.Counter(int(c["frame"] // beat) for c in tl.get("sounds", []))
print(f"소리 {sum(count.values())}개, {studio.loudness(a):.1f} LUFS, 최고 {20 * np.log10(abs(a).max()):.1f}dB")
for r in range(0, beats, 8):
    print(f"{r:3d}박", " ".join(f"{20 * np.log10(np.sqrt((a[i * n:(i + 1) * n] ** 2).mean()) + 1e-6):6.1f}/{count[i]}" for i in range(r, min(r + 8, beats))))
mid, side = a.mean(1), (a[:, 0] - a[:, 1]) / 2
print(f"좌우 폭 {10 * np.log10((side ** 2).mean() / (mid ** 2).mean()):.1f}dB (-20보다 크면 넓다)")
