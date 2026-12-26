"""내레이션을 음악 위에 얹는다. score.js가 story.voice를 돌려준 영상에서만 쓴다.

story.voice = {"folder": "videos/이름/voice/takes", "rms": 0.13, "takes": [[파일 번호, 시작(ms)], …]}, story.master = 전체 음량(LUFS)
목소리의 빠르기와 높이는 바꾸지 않고, 앞뒤의 빈 소리만 잘라 크기를 맞춘다."""
import subprocess
from pathlib import Path

import numpy as np

import studio

ROOT = Path(__file__).resolve().parent.parent


def read(path, sr):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    x, n = np.frombuffer(raw, np.float32).astype(float), sr // 100
    loud = np.array([np.sqrt((x[i : i + n] ** 2).mean()) for i in range(0, len(x) - n, n)])
    on = np.flatnonzero(loud > 0.05 * np.percentile(loud, 98))
    x = x[max(0, on[0] * n - n) : on[-1] * n + sr // 15].copy()
    a, b = sr // 200, sr // 25
    x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b)
    return x


def mix(music, tl):
    sr, voice, out = tl["sampleRate"], tl["story"]["voice"], music.copy()
    for name, ms in voice["takes"]:
        x = read(ROOT / voice["folder"] / f"{name}.flac", sr)
        x *= voice["rms"] / np.sqrt((x[np.abs(x) > 0.05 * np.abs(x).max()] ** 2).mean())
        at = round(ms * sr / 1000)
        if at + len(x) > len(out):
            raise SystemExit(f"목소리 {name}번이 영상 끝을 넘어요.")
        out[at : at + len(x)] += x[:, None]
    return studio.master(out, tl["story"]["master"])
