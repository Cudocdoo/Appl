"""완성한 MP4에서 소리를 풀어, 정한 박자에서 소리가 언제 시작하는지(ms) 잰다. 33ms 안이면 그림과 맞는다.

쓰는 법: .venv/bin/python scripts/check/sync.py 이름 8 20 40 64"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / "audio"))
import studio

OUT = ROOT / "out" / sys.argv[1]; tl = json.loads((OUT / "timeline.json").read_text()); n = tl["framesPerBeat"] * studio.SR // tl["fps"]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", OUT / f"{sys.argv[1]}.mp4", "-f", "f32le", "-ac", "2", "-ar", str(studio.SR), "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, "f4").reshape(-1, 2).astype(float); high = studio.filt(a.mean(1), "highpass", 1200)
energy = np.convolve(high**2, np.ones(96) / 96, "same")
print(f"{studio.loudness(a):.1f} LUFS, 최고 {20 * np.log10(abs(a).max()):.1f}dB, 이음매 차이 {abs(a[0] - a[-1]).max():.4f}")
for b in map(float, sys.argv[2:]):
    at = int(b * n); w = energy[max(0, at - 1600):at + 2400]
    print(f"{b:g}박: {(np.argmax(np.diff(np.log(w[::48] + 1e-7))) * 48 - min(1600, at)) / 48:.1f}ms")
