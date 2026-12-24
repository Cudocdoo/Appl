"""공용 시간표(out/timeline.json)를 읽고, 공이 닿는 프레임에 소리를 놓아 out/audio.wav를 만든다."""
import json
from pathlib import Path

import numpy as np
from scipy.io import wavfile

import sounds

OUT = Path(__file__).resolve().parent.parent / "out"


def main():
    tl = json.loads((OUT / "timeline.json").read_text(encoding="utf-8"))
    sr = tl["sampleRate"]
    per_frame = sr // tl["fps"]
    total = tl["totalFrames"] * per_frame
    rng = np.random.default_rng(7)  # 씨앗을 고정해 매번 같은 소리가 나오게 한다
    track = np.zeros(total)

    def place(sound, frame):
        # 끝을 넘어간 여운은 맨 앞으로 돌아온다(% total). 그래서 반복해도 끊기지 않는다.
        where = (frame * per_frame + np.arange(sound.size)) % total
        np.add.at(track, where, sound)

    for hit in tl["hits"]:
        place(sounds.landing(hit["strength"], sr, rng), hit["frame"])
    for hop in tl["hops"]:
        if hop["isJump"]:
            place(sounds.jump(sr) * hop["strength"], hop["start"])

    track *= 0.8 / np.max(np.abs(track))  # 가장 큰 소리를 80%로 맞춰 찢어지지 않게 한다
    pcm = np.round(track * 32767).astype(np.int16)
    wavfile.write(OUT / "audio.wav", sr, np.column_stack([pcm, pcm]))
    print(f"out/audio.wav  ({total / sr:.2f}초)")


main()
