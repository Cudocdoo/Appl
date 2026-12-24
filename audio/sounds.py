"""악기 상자: 숫자를 계산해 소리를 만든다. 녹음된 음원은 쓰지 않는다.

소리는 공기의 떨림이다. 1초에 48,000번 "지금 얼마나 밀렸나"를 적으면 소리 파일이 된다.
"""
import numpy as np
from scipy.signal import butter, sosfilt


def _time(seconds, sr):
    return np.arange(round(seconds * sr)) / sr


def _soften_edges(x, sr):
    """시작 1ms와 끝 10ms를 부드럽게 해서 '틱' 하는 잡음을 막는다."""
    a, b = round(0.001 * sr), round(0.010 * sr)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b)
    return x


def _sweep(t, start_hz, end_hz, speed):
    """start_hz에서 end_hz로 미끄러지는 음."""
    hz = end_hz + (start_hz - end_hz) * np.exp(-t * speed)
    return np.sin(2 * np.pi * np.cumsum(hz) * (t[1] - t[0]))


def landing(strength, sr, rng):
    """착지 소리 = 낮은 '쿵' + 나무 '톡' + 닿는 순간의 '착'. 세게 닿을수록 낮고 크다."""
    t = _time(0.24, sr)
    pitch = 1.35 - 0.35 * strength

    body = _sweep(t, 190 * pitch, 72 * pitch, 45) * np.exp(-t * 20)

    # 나무토막은 여러 높이의 음이 함께 울리고, 높은 음일수록 빨리 사라진다.
    wood = sum(
        level * np.sin(2 * np.pi * hz * pitch * t) * np.exp(-t * decay)
        for hz, level, decay in [(410, 1.0, 38), (1040, 0.5, 65), (1980, 0.22, 110)]
    )

    noise = sosfilt(butter(2, [1500, 6000], "bandpass", fs=sr, output="sos"), rng.standard_normal(t.size))
    touch = noise * np.exp(-t * 230)

    mix = 0.95 * strength * body + 0.5 * wood + 0.3 * touch
    return _soften_edges(mix * (0.45 + 0.55 * strength), sr)


def jump(sr):
    """튀어 오르는 소리: 음이 위로 미끄러지는 짧은 '뽕'."""
    t = _time(0.2, sr)
    tone = _sweep(t, 170, 520, 16) + 0.25 * _sweep(t, 340, 1040, 16)
    return _soften_edges(0.42 * tone * np.exp(-t * 20), sr)


def note_hz(name):
    """음 이름을 떨림 횟수로 바꾼다. A4 = 1초에 440번, 한 옥타브 올라가면 두 배."""
    step = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}[name[0]]
    step += {"#": 1, "b": -1}.get(name[1], 0)
    return 440 * 2 ** (int(name[-1]) - 4 + step / 12)


def snap(sr, rng):
    """손가락 스냅: 아주 짧은 잡음 두 번이 거의 붙어서 나고, 방 안의 울림이 살짝 남는다."""
    t = _time(0.16, sr)
    noise = rng.standard_normal(t.size)
    crisp = sosfilt(butter(2, [1300, 3600], "bandpass", fs=sr, output="sos"), noise)
    airy = sosfilt(butter(2, [2500, 8000], "bandpass", fs=sr, output="sos"), noise)
    late = np.clip(t - 0.009, 0, None)
    shape = 0.4 * np.exp(-t * 700) + (t >= 0.009) * np.exp(-late * 130) + 0.05 * np.exp(-t * 28)
    ring = 0.35 * np.sin(2 * np.pi * 1750 * t) * np.exp(-t * 120)
    return _soften_edges((crisp + 0.35 * airy + ring) * shape, sr)


def wood(sr, pitch):
    """나무 두드림: 맑은 음 하나와 정수배가 아닌 높은 음이 순식간에 사라진다."""
    t = _time(0.12, sr)
    hz = note_hz(pitch)
    tone = np.sin(2 * np.pi * hz * t) * np.exp(-t * 55) + 0.4 * np.sin(2 * np.pi * hz * 2.57 * t) * np.exp(-t * 100)
    return _soften_edges(0.42 * tone, sr)


def bass(sr, pitch):
    """짧은 베이스: 낮은 음에 배음을 섞어, 저음이 약한 휴대폰에서도 음이 들리게 한다."""
    t = _time(0.3, sr)
    hz = note_hz(pitch)
    tone = sum(
        level * np.sin(2 * np.pi * hz * n * t) * np.exp(-t * decay)
        for n, level, decay in [(1, 1.0, 7), (2, 0.55, 10), (3, 0.32, 15), (4, 0.16, 22), (5, 0.08, 30)]
    )
    release = np.clip((0.3 - t) / 0.08, 0, 1)
    return _soften_edges(0.75 * np.tanh(1.3 * tone) * release, sr)


# ── 이야기용 효과음: 영상의 score.js가 이름(kind)으로 부른다 ──


def pluck(sr, rng, pitch="C5", seconds=0.7, **_):
    """칼림바처럼 맑게 튕기는 음. 높은 배음은 빨리, 바탕음은 천천히 사라진다."""
    t = _time(seconds, sr)
    hz = note_hz(pitch)
    tone = sum(
        level * np.sin(2 * np.pi * hz * n * t) * np.exp(-t * decay)
        for n, level, decay in [(1, 1.0, 7), (2.0, 0.22, 13), (3.01, 0.16, 26), (5.42, 0.10, 48)]
    )
    return _soften_edges(0.5 * tone, sr)


def clack(sr, rng, **_):
    """콩끼리 부딪히는 작은 '달칵'."""
    t = _time(0.07, sr)
    hz = rng.uniform(1500, 2600)
    tone = np.sin(2 * np.pi * hz * t) * np.exp(-t * 130) + 0.5 * np.sin(2 * np.pi * hz * 1.83 * t) * np.exp(-t * 190)
    noise = rng.standard_normal(t.size) * np.exp(-t * 400)
    return _soften_edges(0.5 * tone + 0.2 * noise, sr)


def tick(sr, rng, pitch="A6", **_):
    """시계의 '똑'과 '딱'."""
    t = _time(0.06, sr)
    hz = note_hz(pitch)
    tone = np.sin(2 * np.pi * hz * t) * np.exp(-t * 170) + 0.5 * np.sin(2 * np.pi * hz * 0.37 * t) * np.exp(-t * 110)
    return _soften_edges(0.6 * tone + 0.1 * rng.standard_normal(t.size) * np.exp(-t * 600), sr)


def whoosh(sr, rng, seconds=1.0, start=400, end=3000, peak=0.6, **_):
    """바람 소리: 잡음에서 들리는 높이를 start에서 end로 옮긴다. peak는 가장 커지는 지점(0~1)."""
    t = _time(seconds, sr)
    p = t / seconds
    noise = rng.standard_normal(t.size)
    center = np.log(start) + (np.log(end) - np.log(start)) * p
    out = np.zeros_like(t)
    for band in np.geomspace(200, 9000, 14):
        layer = sosfilt(butter(2, [band * 0.84, band * 1.19], "bandpass", fs=sr, output="sos"), noise)
        out += layer / np.sqrt(np.mean(layer**2)) * np.exp(-(((np.log(band) - center) / 0.45) ** 2))
    shape = np.where(p < peak, (p / peak) ** 2, np.clip((1 - p) / (1 - peak), 0, 1) ** 2)
    return _soften_edges(0.22 * out * shape, sr)


def low(sr, rng, pitch="C2", **_):
    return bass(sr, pitch)


def snaps(sr, rng, **_):
    return snap(sr, rng)


def knock(sr, rng, pitch="E5", **_):
    return wood(sr, pitch)


def boing(sr, rng, pitch="C3", seconds=0.55, **_):
    """물렁한 바닥에 닿는 '뿌웅': 눌리며 낮아졌다가 튕기며 올라가고, 끝이 출렁인다."""
    t = _time(seconds, sr)
    bend = -5 * np.exp(-((t / 0.035) ** 2)) + 7 * (1 - np.exp(-t * 7)) + 0.7 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 5)
    phase = 2 * np.pi * np.cumsum(note_hz(pitch) * 2 ** (bend / 12)) / sr
    tone = np.sin(phase) + 0.4 * np.sin(2 * phase) * np.exp(-t * 9) + 0.2 * np.sin(3 * phase) * np.exp(-t * 16)
    return _soften_edges(0.5 * tone * np.exp(-t * 7), sr)


def bell(sr, rng, pitch="E6", seconds=0.35, **_):
    """작은 쇠 종을 한 번 치는 소리. 정수배가 아닌 높은 음들이 섞여 쇳소리가 난다."""
    t = _time(seconds, sr)
    hz = note_hz(pitch)
    tone = sum(
        level * np.sin(2 * np.pi * hz * n * t) * np.exp(-t * decay)
        for n, level, decay in [(1, 1.0, 14), (1.51, 0.45, 18), (2.32, 0.4, 26), (3.1, 0.2, 45)]
    )
    return _soften_edges(0.35 * tone, sr)


def _band(noise, low_hz, high_hz, sr):
    """잡음에서 원하는 높이만 남기고, 크기를 고르게 맞춘다."""
    out = sosfilt(butter(2, [low_hz, high_hz], "bandpass", fs=sr, output="sos"), noise)
    return out / np.sqrt(np.mean(out**2))


def glug(sr, rng, seconds=0.9, **_):
    """병에서 쏟아지는 '콸콸': 공기 방울이 올라오며 음이 튕기고, 비어갈수록 높고 빨라진다."""
    t = _time(seconds, sr)
    out = 0.05 * _band(rng.standard_normal(t.size), 700, 5000, sr) * np.clip(1 - t / seconds, 0, 1)
    at = 0.0
    while at < seconds - 0.12:
        k = at / seconds
        n = round(at * sr)
        b = np.arange(min(t.size - n, round(0.12 * sr))) / sr
        hz = (300 + 330 * k) * (1 + 1.1 * b / 0.12) * rng.uniform(0.95, 1.05)
        out[n : n + b.size] += (0.75 - 0.35 * k) * np.sin(2 * np.pi * np.cumsum(hz) / sr) * np.exp(-b * 34) * np.clip(b / 0.003, 0, 1)
        at += 0.115 - 0.045 * k
    return _soften_edges(out, sr)


def slosh(sr, rng, seconds=0.5, swings=3, **_):
    """병을 흔드는 '찰랑': 물소리가 커졌다 작아지기를 되풀이한다."""
    t = _time(seconds, sr)
    p = t / seconds
    noise = rng.standard_normal(t.size)
    wave = np.abs(np.sin(np.pi * swings * p)) ** 1.5
    splash = _band(noise, 900, 2600, sr) * wave + 0.6 * _band(noise, 3000, 8000, sr) * wave**3
    return _soften_edges(0.2 * splash * np.clip((1 - p) * 4, 0, 1), sr)


def rip(sr, rng, seconds=0.32, **_):
    """라벨이 벗겨지는 '쫙': 접착제가 촘촘히 뜯기는 소리들이 점점 높아진다."""
    t = _time(seconds, sr)
    p = t / seconds
    noise = rng.standard_normal(t.size)
    grain = 0.35 + 0.65 * (np.sin(2 * np.pi * np.cumsum(70 + 150 * p) / sr) > 0.2)
    body = _band(noise, 1200, 3200, sr) * (1 - p) + _band(noise, 3500, 9000, sr) * p
    shape = np.clip(p / 0.05, 0, 1) * (0.55 + 0.45 * p) * np.clip((1 - p) / 0.12, 0, 1)
    return _soften_edges(0.34 * body * grain * shape, sr)


def crunch(sr, rng, **_):
    """페트병이 눌리는 '콱': 묵직한 첫 충격 뒤에 얇은 플라스틱이 바삭거린다."""
    t = _time(0.34, sr)
    out = 0.8 * _sweep(t, 210, 85, 40) * np.exp(-t * 24)
    out += 0.3 * _band(rng.standard_normal(t.size), 900, 4500, sr) * np.exp(-t * 45)
    for i in range(16):
        n = round((0.26 * (i / 16) ** 1.4 + rng.uniform(0, 0.008)) * sr)
        b = np.arange(min(t.size - n, round(0.03 * sr))) / sr
        hz = rng.uniform(1100, 3800)
        out[n : n + b.size] += 0.45 * (1 - i / 20) * np.sin(2 * np.pi * hz * b) * np.exp(-b * 260)
    return _soften_edges(out, sr)


def click(sr, rng, **_):
    """뚜껑이 닫히는 '딱': 단단하고 짧은 두 번의 부딪힘."""
    t = _time(0.12, sr)
    late = np.clip(t - 0.035, 0, None)
    hit = np.sin(2 * np.pi * 1250 * t) * np.exp(-t * 130) + 0.6 * np.sin(2 * np.pi * 2900 * t) * np.exp(-t * 190)
    second = (t >= 0.035) * np.sin(2 * np.pi * 1700 * late) * np.exp(-late * 170)
    return _soften_edges(0.6 * hit + 0.35 * second + 0.25 * rng.standard_normal(t.size) * np.exp(-t * 500), sr)


def tub(sr, rng, pitch="G2", **_):
    """플라스틱 통에 쏙 들어가는 '통'."""
    t = _time(0.35, sr)
    hz = note_hz(pitch)
    tone = _sweep(t, hz * 1.35, hz, 40) * np.exp(-t * 13) + 0.35 * np.sin(2 * np.pi * hz * 2.7 * t) * np.exp(-t * 26)
    knock = _band(rng.standard_normal(t.size), 500, 2500, sr) * np.exp(-t * 90)
    return _soften_edges(0.75 * tone + 0.22 * knock, sr)


def strike(sr, rng, **_):
    """쇠망치로 바위를 치는 '땅': 짧은 쇳소리 아래에 돌의 둔한 울림이 깔린다."""
    t = _time(0.5, sr)
    steel = sum(
        level * np.sin(2 * np.pi * hz * t) * np.exp(-t * decay)
        for hz, level, decay in [(1180, 0.5, 26), (2470, 0.42, 34), (3890, 0.25, 55), (5630, 0.12, 90)]
    )
    stone = 0.9 * _sweep(t, 230, 95, 50) * np.exp(-t * 24) + 0.4 * np.sin(2 * np.pi * 510 * t) * np.exp(-t * 60)
    touch = _band(rng.standard_normal(t.size), 1200, 7000, sr) * np.exp(-t * 260)
    return _soften_edges(0.5 * steel + stone + 0.22 * touch, sr)


def split(sr, rng, **_):
    """바위가 갈라지는 '쩍': 큰 파열음 뒤로 잔금이 이어지고, 무거운 두 쪽이 낮게 울린다."""
    t = _time(1.3, sr)
    out = 1.0 * _sweep(t, 150, 42, 14) * np.exp(-t * 5)
    out += 0.55 * _band(rng.standard_normal(t.size), 350, 2200, sr) * np.exp(-t * 32)
    out += 0.12 * _band(rng.standard_normal(t.size), 120, 700, sr) * np.exp(-t * 6)
    for i in range(26):  # 잔금: 처음엔 촘촘하고 점점 뜸해진다
        n = round((0.012 + 0.6 * (i / 26) ** 1.8 + rng.uniform(0, 0.012)) * sr)
        b = np.arange(min(t.size - n, round(0.05 * sr))) / sr
        snap_noise = rng.standard_normal(b.size) + 1.5 * np.sin(2 * np.pi * rng.uniform(500, 2200) * b)
        out[n : n + b.size] += 0.38 * (1 - i / 28) * snap_noise * np.exp(-b * 190)
    out = sosfilt(butter(2, 3800, "lowpass", fs=sr, output="sos"), out)  # 날카로운 고음은 압축하면 튀므로 깎는다
    return _soften_edges(out, sr)


def grit(sr, rng, seconds=1.5, grains=40, **_):
    """돌가루가 흘러내리는 '사르르': 아주 작은 알갱이 소리가 드문드문해진다."""
    t = _time(seconds, sr)
    out = np.zeros_like(t)
    for i in range(grains):
        n = round((seconds - 0.05) * (i / grains) ** 1.7 * sr)
        b = np.arange(min(t.size - n, round(0.02 * sr))) / sr
        out[n : n + b.size] += rng.uniform(0.2, 1) * (1 - 0.7 * i / grains) * np.sin(2 * np.pi * rng.uniform(2200, 6500) * b) * np.exp(-b * 420)
    return _soften_edges(0.3 * out, sr)


def kick(sr, rng, **_):
    """큰북의 '둥': 높은 데서 순식간에 떨어지는 낮은 음. 박자의 발걸음이 된다."""
    t = _time(0.32, sr)
    body = _sweep(t, 210, 52, 38) * np.exp(-t * 11)
    knock = 0.35 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 85)  # 저음이 약한 휴대폰에서도 들리게 한다
    return _soften_edges(np.tanh(1.5 * body) + knock, sr)


def shaker(sr, rng, **_):
    """작은 셰이커의 '칙': 박자 사이를 채워 앞으로 나아가게 한다."""
    t = _time(0.09, sr)
    shape = np.clip(t / 0.012, 0, 1) * np.exp(-t * 55)
    return _soften_edges(0.3 * _band(rng.standard_normal(t.size), 4500, 10000, sr) * shape, sr)


def sizzle(sr, rng, seconds=1.5, **_):
    """팬 위에서 굽는 '치이익': 고운 김 소리 위로 기름방울이 톡톡 튄다."""
    t = _time(seconds, sr)
    p = t / seconds
    out = 0.09 * _band(rng.standard_normal(t.size), 3500, 9000, sr) * (0.8 + 0.2 * np.sin(2 * np.pi * 13 * t))
    for _i in range(round(38 * seconds)):
        n = round(rng.uniform(0, seconds - 0.03) * sr)
        b = np.arange(min(t.size - n, round(0.012 * sr))) / sr
        out[n : n + b.size] += rng.uniform(0.08, 0.35) * np.sin(2 * np.pi * rng.uniform(2500, 6500) * b) * np.exp(-b * 600)
    return _soften_edges(out * np.clip(p / 0.08, 0, 1) * np.clip((1 - p) / 0.35, 0, 1), sr)


def punch(sr, rng, **_):
    """강한 킥: 짧고 단단한 '딱' 뒤에 묵직한 '쿵'. 살짝 찌그러뜨려 앞으로 튀어나오게 한다."""
    t = _time(0.36, sr)
    body = _sweep(t, 260, 48, 34) * np.exp(-t * 9)
    snap_in = 0.45 * _band(rng.standard_normal(t.size), 1800, 6000, sr) * np.exp(-t * 320)
    chest = 0.4 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 38)
    return _soften_edges(1.15 * np.tanh(2.6 * body + chest) + 0.6 * snap_in, sr)


def sub(sr, rng, pitch="A1", seconds=0.6, slide=0, **_):
    """808 베이스: 길게 울리는 저음. 거친 배음을 섞어 작은 스피커에서도 들린다. slide는 끝에서 미끄러지는 반음 수."""
    t = _time(seconds, sr)
    bend = slide * np.clip((t / seconds - 0.45) / 0.3, 0, 1)
    phase = 2 * np.pi * np.cumsum(note_hz(pitch) * 2 ** (bend / 12)) / sr
    tone = np.sin(phase) + 0.22 * np.sin(2 * phase)
    dirty = sosfilt(butter(2, 1400, "lowpass", fs=sr, output="sos"), np.tanh(3.5 * tone))
    shape = np.exp(-t * 1.6) * np.clip((seconds - t) / 0.06, 0, 1)
    return _soften_edges((0.55 * tone + 0.5 * dirty) * shape, sr)


def clap(sr, rng, **_):
    """여럿이 치는 박수: 살짝 어긋난 네 번이 하나로 들리고, 꼬리가 넓게 남는다."""
    t = _time(0.32, sr)
    shape = 0.16 * np.exp(-np.clip(t - 0.026, 0, None) * 17) * (t >= 0.026)
    for d, level in [(0, 0.6), (0.009, 0.7), (0.018, 0.8), (0.026, 1.0)]:
        shape = shape + level * (t >= d) * np.exp(-np.clip(t - d, 0, None) * 170)
    return _soften_edges(0.42 * (_band(rng.standard_normal(t.size), 900, 3200, sr) + 0.35 * _band(rng.standard_normal(t.size), 3500, 9000, sr)) * shape, sr)


def hat(sr, rng, seconds=0.06, **_):
    """하이햇의 '칫'. seconds를 늘리면 열린 '치익'이 된다."""
    t = _time(seconds, sr)
    metal = sum(np.sign(np.sin(2 * np.pi * hz * t)) for hz in [3170, 4430, 5390, 6470, 7910])
    out = sosfilt(butter(4, [6500, 14000], "bandpass", fs=sr, output="sos"), 0.4 * metal + rng.standard_normal(t.size))
    return _soften_edges(0.3 * out * np.exp(-t * 3.6 / seconds), sr)


def stab(sr, rng, pitch="A3", seconds=0.28, **_):
    """짧게 끊어 치는 신스 '빰': 톱니 모양 음 세 개를 조금씩 어긋나게 겹쳐 두껍게 만든다."""
    t = _time(seconds, sr)
    hz = note_hz(pitch)
    saw = sum(np.sin(2 * np.pi * hz * d * n * t + n * d) / n for d in (0.994, 1, 1.006) for n in range(1, 15) if hz * n < 9000)
    bright = sosfilt(butter(2, 3400, "lowpass", fs=sr, output="sos"), saw)
    dark = sosfilt(butter(2, 700, "lowpass", fs=sr, output="sos"), saw)
    open_ = np.exp(-t * 16)
    return _soften_edges(0.2 * (bright * open_ + dark * (1 - open_)) * np.exp(-t * 5) * np.clip((seconds - t) / 0.05, 0, 1), sr)


def riser(sr, rng, seconds=1.0, **_):
    """조여 오는 상승음: 잡음과 음이 함께 올라가다 뚝 끊긴다."""
    t = _time(seconds, sr)
    p = t / seconds
    tone = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (2 * p**1.5)) / sr)
    air = _band(rng.standard_normal(t.size), 2500, 11000, sr)
    return _soften_edges((0.16 * tone + 0.12 * air) * p**1.8, sr)


def crash(sr, rng, **_):
    """심벌의 '촤아': 가장 큰 순간을 활짝 연다."""
    t = _time(1.8, sr)
    return _soften_edges(0.2 * _band(rng.standard_normal(t.size), 3500, 14000, sr) * (np.exp(-t * 3) + 0.8 * np.exp(-t * 28)), sr)


STORY = {f.__name__: f for f in [pluck, clack, tick, whoosh, low, snaps, knock, boing, bell, glug, slosh, rip, crunch, click, tub, strike, split, grit, kick, shaker, sizzle, punch, sub, clap, hat, stab, riser, crash]}


def room(track, sr, amount, seconds=0.5):
    """작은 방의 울림을 얹는다. 원처럼 이어 계산해서 반복 이음매에서도 끊기지 않는다."""
    rng = np.random.default_rng(11)
    t = _time(seconds, sr)
    out = track.copy()
    for side in range(2):
        echo = sosfilt(butter(2, [300, 6000], "bandpass", fs=sr, output="sos"), rng.standard_normal(t.size))
        echo *= np.exp(-t * 13)
        echo[: round(0.012 * sr)] = 0
        echo /= np.sqrt(np.sum(echo**2))
        n = len(track)
        out[:, side] += amount * np.fft.irfft(np.fft.rfft(track[:, side]) * np.fft.rfft(echo, n), n)
    return out
