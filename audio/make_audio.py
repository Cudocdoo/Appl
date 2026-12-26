"""공용 시간표(out/이름/timeline.json)를 읽고, 음악과 커피콩 소리를 제 프레임에 놓아 out/이름/audio.wav를 만든다.

쓰는 법: python audio/make_audio.py coffee"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

import sounds

if len(sys.argv) != 2:
    sys.exit("영상 이름을 적어주세요. 예: python audio/make_audio.py coffee")
VIDEO = sys.argv[1]
OUT = Path(__file__).resolve().parent.parent / "out" / VIDEO
if not (OUT / "timeline.json").exists():
    sys.exit(f"시간표가 없어요. 먼저 실행하세요: npm run timeline -- {VIDEO}")

# 악기의 자리: -1(왼쪽) ~ 1(오른쪽). 베이스와 커피콩은 가운데에 둔다.
PAN = {"snap": 0.25, "wood": -0.35, "bass": 0.0}
# 악기끼리의 균형. 스냅과 나무는 순식간에 사라져서 숫자를 키워야 비슷하게 들린다.
LEVEL = {"snap": 3.0, "wood": 1.9, "bass": 0.8}


def main():
    tl = json.loads((OUT / "timeline.json").read_text(encoding="utf-8"))
    if tl.get("story", {}).get("mixer") == "studio":  # 악기마다 자리와 울림을 따로 주는 새 믹싱
        import studio
        audio = studio.render(tl)
        if tl["story"].get("voice"):  # 내레이션이 있는 영상만
            import voice
            audio = voice.mix(audio, tl)
        wavfile.write(OUT / "audio.wav", tl["sampleRate"], np.round(audio * 32767).astype(np.int16))
        print(f"out/{VIDEO}/audio.wav  ({len(audio) / tl['sampleRate']:.2f}초)")
        return
    sr = tl["sampleRate"]
    per_frame = sr // tl["fps"]
    total = tl["totalFrames"] * per_frame
    rng = np.random.default_rng(7)  # 씨앗을 고정해 매번 같은 소리가 나오게 한다

    def place(track, sound, frame, pan=0.0):
        # 끝을 넘어간 여운은 맨 앞으로 돌아온다(% total). 그래서 반복해도 끊기지 않는다.
        where = (frame * per_frame + np.arange(sound.size)) % total
        np.add.at(track[:, 0], where, sound * min(1, 1 - pan))
        np.add.at(track[:, 1], where, sound * min(1, 1 + pan))

    # 1) 주인공: 커피콩이 내는 소리
    bean = np.zeros((total, 2))
    for hit in tl["hits"]:
        place(bean, sounds.landing(hit["strength"], sr, rng), hit["frame"])
    for hop in tl["hops"]:
        if hop["isJump"]:
            place(bean, sounds.jump(sr) * hop["strength"], hop["start"])

    # 2) 배경: 음악
    band = np.zeros((total, 2))
    volume = 0
    if tl["music"]:
        volume = tl["music"]["volume"]
        for note in tl["music"]["notes"]:
            kind = note["instrument"]
            sound = sounds.snap(sr, rng) if kind == "snap" else getattr(sounds, kind)(sr, note["pitch"])
            place(band, LEVEL[kind] * sound, note["frame"], PAN[kind])
        # 정적 구간은 남은 여운까지 지운다. 손으로 줄을 잡아 울림을 멈추는 것과 같다.
        fade = round(0.02 * sr)
        for start, end in tl["music"]["silence"]:
            a, b = start * per_frame, end * per_frame
            band[max(0, a - fade) : a] *= np.linspace(1, 0, min(fade, a))[:, None]
            band[a:b] = 0

    mix = bean + volume * band

    # 3) 이야기 소리: 영상의 score.js가 직접 적은 소리들
    if tl.get("sounds"):
        story = np.zeros((total, 2))
        for cue in tl["sounds"]:
            options = {k: v for k, v in cue.items() if k not in ("frame", "kind", "gain", "pan")}
            sound = sounds.STORY[cue["kind"]](sr, rng, **options)
            place(story, cue.get("gain", 1) * sound, cue["frame"], cue.get("pan", 0))
        mix = sounds.room(mix + story, sr, 0.16)

    # 튀어나온 꼭대기만 둥글게 눌러(tanh) 전체를 더 크게 들리게 하고, 최고점은 80%로 맞춘다.
    mix = np.tanh(tl.get("drive", 2.0) * mix / np.max(np.abs(mix)))
    mix *= 0.8 / np.max(np.abs(mix))
    wavfile.write(OUT / "audio.wav", sr, np.round(mix * 32767).astype(np.int16))
    print(f"out/{VIDEO}/audio.wav  ({total / sr:.2f}초)")


main()
