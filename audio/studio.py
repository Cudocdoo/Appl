"""믹싱 스튜디오: score.js가 "mixer": "studio"를 돌려준 영상만 쓴다.

sounds.py의 기본 믹싱과 다른 점
- 악기마다 통로(bus)가 있다: 드럼은 앞에 마르게, 화음은 좌우로 넓게, 효과는 뒤로 멀리.
- 같은 악기도 칠 때마다 세기, 밝기, 높이가 조금씩 다르다. 사람이 친 것처럼.
- shift(ms)로 박자를 살짝 늦출 수 있다. 한 프레임(33ms)보다 작게만 쓴다.
- 영상이 반복되므로 울림과 메아리는 끝에서 처음으로 돌아 이어진다.
"""
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

import sounds

SR = 48000
hz_of = sounds.note_hz


def T(seconds):
    return np.arange(round(seconds * SR)) / SR


def filt(x, kind, hz, order=2):
    return sosfilt(butter(order, hz, kind, fs=SR, output="sos"), x, axis=0)


def edges(x, a=0.0008, b=0.008):
    n, m = max(1, round(a * SR)), round(b * SR)
    ramp = np.ones(len(x)); ramp[:n] = np.linspace(0, 1, n); ramp[-m:] *= np.linspace(1, 0, m)
    return x * (ramp if x.ndim == 1 else ramp[:, None])


def noise(rng, t):
    return rng.standard_normal(t.size)


def level(x):
    return x / (np.sqrt(np.mean(x**2)) + 1e-12)


# ── 드럼: 빵, 양상추, 칼도마 소리로 만든 타악기 ──
def kick(rng, v, **_):
    """짧고 단단한 킥. 울림을 줄여 다음 소리가 들어설 자리를 남긴다."""
    t = T(0.26)
    phase = 2 * np.pi * np.cumsum(50 + 135 * np.exp(-t * 42) + 420 * np.exp(-t * 330)) / SR
    body = np.tanh(1.7 * np.sin(phase) * np.exp(-t * 11)) * np.clip((0.26 - t) / 0.09, 0, 1)
    beater = filt(noise(rng, t), "bandpass", [1400, 5200]) * np.exp(-t * 420)
    return edges(0.95 * body + 0.35 * v * beater, 0.0003)


def loaf(rng, v, pitch="A2", **_):
    """식빵이 닿는 '폭': 속이 빈 부드러운 통소리와 껍질의 잔 바스락."""
    t = T(0.24)
    hz = hz_of(pitch) * rng.uniform(0.99, 1.01)
    air = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.5 * np.exp(-t * 60))) / SR) * np.exp(-t * 24)
    puff = filt(noise(rng, t), "bandpass", [180, 900]) * np.exp(-t * 48)
    crust = filt(noise(rng, t), "bandpass", [2200, 6500]) * np.exp(-t * 130) * (rng.random(t.size) > 0.6)
    return edges(0.7 * air + 0.7 * puff + 0.4 * v * crust)


def grains(rng, seconds, count, low, high, decay=500, crowd=1.7):
    """작은 알갱이가 부서지는 소리. crowd가 클수록 앞에 몰린다."""
    t = T(seconds); out = np.zeros(t.size)
    b = T(0.012)
    for p in np.sort(rng.random(count)) ** crowd:
        n = int(p * (t.size - b.size))
        out[n : n + b.size] += rng.uniform(0.25, 1) * (1 - 0.7 * p) * np.sin(2 * np.pi * rng.uniform(low, high) * b + rng.uniform(0, 6)) * np.exp(-b * decay)
    return out


def snap(rng, v, **_):
    """박수: 몇 사람이 거의 동시에 친다. 양상추가 '아삭' 꺾이는 소리를 겹쳐 하나뿐인 스네어로 만든다."""
    t = T(0.26); out = np.zeros((t.size, 2))
    for hand in range(5):
        d = 0 if hand == 0 else rng.uniform(0.002, 0.017)
        center = rng.uniform(1000, 1900)
        late = np.clip(t - d, 0, None)
        hit = level(filt(noise(rng, t), "bandpass", [center * 0.72, center * 1.4])) * (t >= d) * (np.exp(-late * 150) + 0.07 * np.exp(-late * 26))
        pan = rng.uniform(-0.55, 0.55)
        out += 0.2 * hit[:, None] * [1 - pan, 1 + pan]
    crisp = grains(rng, 0.09, 34, 1800, 7000, 700)
    out[: crisp.size] += 0.24 * v * crisp[:, None]
    wood = np.sin(2 * np.pi * 420 * t) * np.exp(-t * 95)
    return edges(out + 0.22 * wood[:, None], 0.0003)


def crisp(rng, v, **_):
    """양상추 '아삭'."""
    x = grains(rng, 0.17, 70, 1500, 7500, 480, 1.4)
    return edges(np.stack([x, np.roll(x, 90)], 1) * 0.4)


def chop(rng, v, **_):
    """칼이 도마에 닿는 '톡'."""
    t = T(0.11); hz = rng.uniform(760, 800)
    wood = sum(a * np.sin(2 * np.pi * hz * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 75), (2.42, 0.5, 120), (4.1, 0.25, 190)])
    return edges(0.5 * wood + 0.25 * filt(noise(rng, t), "highpass", 5000) * np.exp(-t * 600), 0.0002)


def hat(rng, v, seconds=0.045, **_):
    """후추통을 흔드는 듯한 '치'. 세게 칠수록 길고 밝다."""
    t = T(seconds * (0.8 + 0.5 * v))
    x = filt(noise(rng, t), "bandpass", [6200 + 1800 * v, 15000]) * np.exp(-t * 3.4 / seconds) * np.clip(t / rng.uniform(0.0004, 0.003), 0, 1)
    return edges(0.3 * x, 0.0002, 0.004)


def shake(rng, v, **_):
    t = T(0.12); p = t / 0.12
    return edges(0.22 * filt(noise(rng, t), "bandpass", [4200, 9500]) * np.sin(np.pi * p**0.55) ** 3)


# ── 음악 ──
def additive(hz, t, cutoff, resonance=0.0, detune=0.0, rng=None, square=0.0):
    """톱니파를 배음 하나하나 더해 만들고, 필터가 열리고 닫히는 것을 배음 크기로 흉내 낸다."""
    out = np.zeros(t.size)
    phase = 2 * np.pi * (np.cumsum(hz) if np.ndim(hz) else hz * np.arange(1, t.size + 1)) * (1 + detune) / SR
    base = float(np.max(hz)); start = rng.uniform(0, 2 * np.pi) if rng is not None else 0
    for n in range(1, min(60, int(11000 / base)) + 1):
        r = n * base / cutoff
        gain = 1 / np.sqrt(1 + r**6) + resonance * np.exp(-((np.log(r) / 0.22) ** 2))
        odd = 1 if n % 2 else 1 - square
        out += odd * gain / n * np.sin(n * (phase + start))
    return out


def bass(rng, v, pitch="A1", seconds=0.2, slide=0, bite=1.0, **_):
    """손으로 뜯는 듯한 신스 베이스. '뚜왑' 하고 열렸다 닫힌다. 이 영상의 주인공 선율을 맡는다."""
    t = T(seconds + 0.05)
    hz = hz_of(pitch) * 2 ** (slide * np.exp(-t * 34) / 12)
    cutoff = 260 + (900 + 2300 * v * bite) * np.exp(-t * (13 + 6 * (1 - v)))
    x = additive(hz, t, cutoff, 0.75, square=0.55)
    x = np.tanh(1.5 * x)
    x = 0.55 * x + 0.85 * filt(x, "bandpass", [220, 2600]) + 0.22 * np.sin(2 * np.pi * np.cumsum(hz) / SR)
    x += 0.09 * v * filt(noise(rng, t), "bandpass", [1500, 5000]) * np.exp(-t * 280)
    return edges(x * np.exp(-t * 2.2) * np.clip((seconds + 0.05 - t) / 0.05, 0, 1), 0.002)


def growl(rng, v, pitch="A2", seconds=0.2, slide=0, **_):
    """거친 윗베이스. 한 옥타브 위에서 좌우로 살짝 벌어지고, 필터가 '와웅' 하고 입을 연다."""
    t = T(seconds + 0.05); out = np.zeros((t.size, 2))
    hz = hz_of(pitch) * 2 ** (slide * np.exp(-t * 26) / 12)
    p = np.clip(t / (0.35 * seconds + 0.03), 0, 1)
    cutoff = 420 + 2300 * v * np.sin(np.pi * np.clip(0.18 + 0.82 * p, 0, 1)) + 350 * np.exp(-t * 9)
    for side, d in [(0, -0.003), (1, 0.003)]:
        x = additive(hz, t, cutoff, 1.0, d, square=0.3)
        out[:, side] = filt(np.tanh(2.2 * x), "highpass", 110)
    return edges(0.6 * out * (np.exp(-t * 2.5) * np.clip((seconds + 0.05 - t) / 0.05, 0, 1))[:, None], 0.002)


def chord(rng, v, pitches=("A3", "C4", "E4"), seconds=0.3, bright=1.0, **_):
    """넓게 퍼진 화음. 왼쪽과 오른쪽이 조금씩 다른 음정으로 울려 공간이 생긴다."""
    t = T(seconds + 0.12); out = np.zeros((t.size, 2))
    cutoff = 380 + 2600 * bright * v * np.exp(-t * 9) * np.clip(t / 0.006, 0, 1)
    for p in pitches:
        for side, d in [(0, -0.0045), (1, 0.0042), (0, 0.0021), (1, -0.0017)]:
            out[:, side] += additive(hz_of(p), t, cutoff, 0.15, d, rng)
    shape = np.exp(-t * 2.5) * np.clip((seconds + 0.12 - t) / 0.12, 0, 1)
    return edges(0.17 * out * shape[:, None], 0.003)


def guitar(rng, v, pitch="A4", seconds=0.4, **_):
    """손바닥으로 살짝 막고 뜯는 기타. 진짜 줄처럼, 튕긴 잡음이 줄을 오가며 음이 된다."""
    t = T(seconds); period = SR / hz_of(pitch) - 0.5
    n = int(period); frac = period - n
    pluck = np.zeros(t.size); pluck[:n] = filt(rng.uniform(-1, 1, n), "lowpass", 2200 + 4500 * v)
    pluck -= 0.8 * np.concatenate([np.zeros(n // 5), pluck[: -(n // 5)]])  # 줄의 5분의 1 지점을 뜯는다
    loss = 0.5 * 0.5 ** (n / SR / 0.11)
    a = np.zeros(n + 3); a[0] = 1
    a[n] -= loss * (1 - frac); a[n + 1] -= loss; a[n + 2] -= loss * frac
    x = lfilter([1.0], a, pluck)
    x = x + 0.5 * filt(x, "bandpass", [180, 420])
    return edges(0.75 * x / (np.max(np.abs(x)) + 1e-9) * np.exp(-t * 3))


def glass(rng, v, pitch="A5", seconds=1.1, **_):
    """유리잔을 살짝 친 맑은 소리."""
    t = T(seconds); hz = hz_of(pitch)
    x = sum(a * np.sin(2 * np.pi * hz * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 5), (2.76, 0.32, 9), (5.4, 0.12, 20)])
    return edges(0.4 * x)


def swell(rng, v, pitches=("A3", "E4"), seconds=1.0, **_):
    """숨을 들이마시듯 거꾸로 커지는 화음. 끝나는 곳에서 다음 소리가 터진다."""
    t = T(seconds); p = t / seconds
    x = chord(rng, 1, pitches, seconds, 0.9)[: t.size][::-1]
    air = np.stack([filt(noise(rng, t), "bandpass", [1500, 9000]) for _ in "lr"], 1)
    return edges((0.8 * x + 0.16 * air) * (p**2.6)[:, None], 0.01, 0.006)


def swish(rng, v, seconds=0.2, **_):
    """재료가 스쳐 날아가는 바람."""
    t = T(seconds); p = t / seconds
    x = filt(noise(rng, t), "bandpass", [700, 3000]) * (1 - p) + filt(noise(rng, t), "bandpass", [2500, 9000]) * p
    return edges(0.4 * x * np.sin(np.pi * p**0.8) ** 2)


def sizzle(rng, v, seconds=1.0, **_):
    left, right = (sounds.sizzle(SR, rng, seconds) for _ in "lr")
    return np.stack([left, right], 1)


def air(rng, v, **_):
    """심벌 대신 쓰는 짧고 부드러운 공기 '하아'."""
    t = T(1.3)
    x = np.stack([filt(noise(rng, t), "bandpass", [4500, 14000]) for _ in "lr"], 1)
    return edges(0.2 * x * (np.exp(-t * 4) + 0.6 * np.exp(-t * 30))[:, None])


# ── 전화기와 짐: one-call의 물체 소리 ──
def bell(rng, v, pitches=("B5", "D6"), strikes=4, gap=1 / 15, **_):
    """따르릉. 작은 망치가 두 종을 번갈아 친다. gap은 치는 간격(초)."""
    t = T(strikes * gap + 0.55); out = np.zeros((t.size, 2))
    for i in range(strikes):
        a = round(i * gap * SR); u = t[: t.size - a]; hz = hz_of(pitches[i % 2])
        gong = sum(g * np.sin(2 * np.pi * hz * r * u) * np.exp(-u * d) for r, g, d in [(1, 1, 9), (2.01, 0.35, 14), (2.76, 0.42, 20), (5.4, 0.2, 45)])
        gong = gong + 0.5 * filt(noise(rng, u), "bandpass", [2500, 8000]) * np.exp(-u * 500)
        side = -0.22 if i % 2 else 0.22
        out[a:] += (0.3 if i else 0.36) * gong[:, None] * [1 - side, 1 + side]
    return edges(out, 0.0003, 0.05)


def click(rng, v, **_):
    """수화기가 받침에 내려앉는 '달칵'. 플라스틱 두 번과 속이 빈 몸통."""
    t = T(0.16); x = np.zeros(t.size)
    for d, a, hz in [(0, 1, 620), (0.021, 0.55, 880)]:
        u = np.clip(t - d, 0, None); on = t >= d
        x += a * on * (0.6 * np.sin(2 * np.pi * hz * u) * np.exp(-u * 120) + 0.5 * filt(noise(rng, t), "bandpass", [1800, 6500]) * np.exp(-u * 330))
    return edges(x + 0.5 * np.sin(2 * np.pi * 165 * t) * np.exp(-t * 32), 0.0003)


def tap(rng, v, pitch="G4", **_):
    """앱 네모가 얹히는 '톡'. 음이 있는 나무토막."""
    t = T(0.2); hz = hz_of(pitch)
    x = np.sin(2 * np.pi * hz * t) * np.exp(-t * 26) + 0.35 * np.sin(2 * np.pi * hz * 3.9 * t) * np.exp(-t * 70)
    return edges(0.6 * x + 0.25 * v * filt(noise(rng, t), "bandpass", [2000, 7000]) * np.exp(-t * 420), 0.0003)


def book(rng, v, pitch="D3", **_):
    """두꺼운 설명서가 떨어지는 '툭'. 묵직한 몸통과 종이가 눌리는 바람."""
    t = T(0.26); hz = hz_of(pitch)
    x = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.6 * np.exp(-t * 55))) / SR) * np.exp(-t * 21)
    paper = level(filt(noise(rng, t), "bandpass", [500, 3200])) * np.exp(-t * 60)
    return edges(0.75 * x + 0.32 * paper, 0.0003)


def key(rng, v, pitch="G5", **_):
    """전화기 숫자 버튼. 두 음이 겹친 짧은 '삐'."""
    t = T(0.13); hz = hz_of(pitch)
    x = np.sin(2 * np.pi * hz * t) + 0.6 * np.sin(2 * np.pi * hz * 1.5 * t)
    return edges(0.4 * np.tanh(1.3 * x) * np.exp(-t * 9), 0.002, 0.03)


# ── 쪽지와 패치: slimit-patch의 물체 소리 ──
def paper(rng, v, pitch="A4", **_):
    """쪽지가 몸에 붙는 '탁'. 손바닥으로 종이를 누르는 소리에 짧은 음이 섞인다."""
    t = T(0.14); hz = hz_of(pitch)
    slap = level(filt(noise(rng, t), "bandpass", [900, 4800])) * np.exp(-t * 95)
    return edges(0.34 * slap + 0.4 * np.sin(2 * np.pi * hz * t) * np.exp(-t * 38), 0.0003)


def stick(rng, v, **_):
    """패치가 붙는 '착!'. 살을 가볍게 치는 손뼉과 아래로 떨어지는 통소리."""
    t = T(0.3)
    slap = level(filt(noise(rng, t), "bandpass", [700, 6000])) * (np.exp(-t * 85) + 0.1 * np.exp(-t * 22))
    body = np.sin(2 * np.pi * np.cumsum(190 + 260 * np.exp(-t * 50)) / SR) * np.exp(-t * 20)
    return edges(0.42 * slap + 0.6 * body, 0.0002)


def peel(rng, v, seconds=0.26, **_):
    """패치를 떼는 '찌익'. 잘게 끊기는 잡음이 갈수록 높아지다 톡 떨어진다."""
    t = T(seconds); p = t / seconds
    ticks = np.sin(2 * np.pi * np.cumsum(90 + 160 * p) / SR) > 0.3
    x = filt(noise(rng, t), "bandpass", [1200, 4000]) * (1 - p) + filt(noise(rng, t), "bandpass", [2800, 9000]) * p
    return edges(0.5 * x * (0.25 + 0.75 * ticks) * np.clip(p / 0.08, 0, 1) * (0.5 + 0.5 * p), 0.0005, 0.01)


# ── 거북이 DJ: turtle-call의 물체 소리 ──
def scratch(rng, v, seconds=0.16, **_):
    """판을 긁는 '치익칙'. 밀었다 당기는 두 번의 획, 음이 올랐다 내린다."""
    t = T(seconds); p = t / seconds
    hz = 420 + 2100 * np.sin(np.pi * p) ** 2
    x = 0.6 * np.sin(2 * np.pi * np.cumsum(hz) / SR) + 0.5 * filt(noise(rng, t), "bandpass", [700, 5200])
    return edges(0.5 * np.tanh(2 * x) * np.abs(np.sin(2 * np.pi * p)) ** 0.6, 0.001, 0.006)


def ring(rng, v, pitches=("E6", "G#6"), seconds=0.34, **_):
    """휴대폰 벨. 두 음이 빠르게 번갈아 떨린다."""
    t = T(seconds); a, b = (hz_of(q) for q in pitches)
    turn = 0.5 + 0.5 * np.tanh(4 * np.sin(2 * np.pi * 21 * t))
    x = turn * np.sin(2 * np.pi * a * t) + (1 - turn) * np.sin(2 * np.pi * b * t)
    x = x + 0.25 * np.sin(4 * np.pi * a * t) * turn
    return edges(0.3 * x * np.clip((seconds - t) / 0.06, 0, 1), 0.003, 0.02)


def buzz(rng, v, seconds=0.3, **_):
    """휴대폰이 책상 위에서 떠는 '지잉'."""
    t = T(seconds); hum = np.sin(2 * np.pi * 158 * t)
    rattle = filt(noise(rng, t), "bandpass", [900, 3600]) * (hum > 0.55)
    x = np.tanh(3 * hum) * (0.65 + 0.35 * np.sin(2 * np.pi * 29 * t))
    return edges((0.45 * x + 0.3 * rattle) * np.clip((seconds - t) / 0.07, 0, 1), 0.004)


def tick(rng, v, pitch="A5", **_):
    """화면 자판을 누르는 '톡'."""
    t = T(0.05); hz = hz_of(pitch) * rng.uniform(0.97, 1.03)
    x = np.sin(2 * np.pi * hz * t) * np.exp(-t * 90) + 0.45 * filt(noise(rng, t), "highpass", 3500) * np.exp(-t * 420)
    return edges(0.5 * x, 0.0002, 0.004)


def send(rng, v, seconds=0.32, **_):
    """문자가 날아가는 '슝'."""
    t = T(seconds); p = t / seconds
    x = np.sin(2 * np.pi * np.cumsum(480 * 2 ** (2.3 * p)) / SR) * np.sin(np.pi * p) ** 1.5
    return edges(0.4 * x + 0.5 * filt(noise(rng, t), "bandpass", [2000, 8000]) * p * (1 - p), 0.003)


def tapestop(rng, v, pitch="B2", seconds=0.55, **_):
    """돌던 판이 멈추며 음이 주저앉는 소리."""
    t = T(seconds); p = t / seconds
    phase = 2 * np.pi * np.cumsum(hz_of(pitch) * 2 * (1 - p) ** 2.2 + 18) / SR
    x = sum(np.sin(n * phase) / n for n in range(1, 9))
    return edges(0.6 * np.tanh(1.5 * x) * (1 - p) ** 0.6, 0.002)


def hum(rng, v, pitch="A2", seconds=4.0, fade=0.5, bright=1.0, **_):
    """비행기 안에서 끝없이 깔리는 '웅'. noise-cancel의 소음. fade(초) 동안 스며들고, 끝은 정적이 자른다."""
    t = T(seconds); hz = hz_of(pitch); out = np.zeros((t.size, 2))
    for side, d in [(0, 0.997), (1, 1.003)]:
        tone = sum(g * np.sin(2 * np.pi * hz * d * n * t + n) for n, g in [(1, 1), (2, 0.55), (3, 0.32 * bright), (4, 0.16 * bright), (6, 0.08 * bright)])
        wind = level(filt(noise(rng, t), "bandpass", [140, 520 + 380 * bright]))
        out[:, side] = tone + 0.55 * wind
    sway = 1 + 0.12 * np.sin(2 * np.pi * 1.875 / 2 * t)                 # 두 박에 한 번 일렁인다
    return edges(0.25 * out * (sway * np.clip(t / fade, 0, 1))[:, None], 0.01, 0.02)


# ── 팝콘과 동전: popcorn의 물체 소리 ──
def pop(rng, v, pitch="D5", **_):
    """팝콘이 튀는 '톡'. 아래로 톡 꺾이는 통소리에 껍질이 터지는 짧은 바람."""
    t = T(0.11); hz = hz_of(pitch) * rng.uniform(0.985, 1.015)
    body = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.9 * np.exp(-t * 160))) / SR) * np.exp(-t * 48)
    husk = filt(noise(rng, t), "bandpass", [1500, 7000]) * np.exp(-t * 260)
    return edges(0.75 * body + 0.5 * v * husk, 0.0003)


def coin(rng, v, pitch="D6", seconds=0.42, **_):
    """동전이 얹히는 '짤랑'. 어긋난 높은 음 여럿이 두 번 부딪힌다."""
    t = T(seconds); hz = hz_of(pitch); x = np.zeros(t.size)
    for d, a in [(0, 1), (0.034, 0.5)]:
        u = np.clip(t - d, 0, None); on = t >= d
        for n, g, fall in [(1, 1, 11), (2.41, 0.5, 17), (3.86, 0.3, 26), (5.2, 0.16, 38)]:
            x += a * g * on * np.sin(2 * np.pi * hz * n * u) * np.exp(-u * fall)
        x += 0.35 * a * v * on * filt(noise(rng, t), "highpass", 5000) * np.exp(-u * 420)
    return edges(0.34 * x, 0.0003, 0.05)


# ── 운동화와 러닝머신: gym의 물체 소리 ──
def step(rng, v, pitch="B2", **_):
    """운동화가 벨트를 디디는 '쿵'. 고무 바닥의 짧은 통소리에 밑창이 끌리는 '슥'이 붙는다."""
    t = T(0.2); hz = hz_of(pitch) * rng.uniform(0.985, 1.015)
    body = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.9 * np.exp(-t * 70))) / SR) * np.exp(-t * 26)
    deck = level(filt(noise(rng, t), "bandpass", [260, 1300])) * np.exp(-t * 75)
    sole = filt(noise(rng, t), "bandpass", [2600, 7500]) * np.exp(-t * 150)
    return edges(0.8 * body + 0.3 * deck + 0.35 * v * sole, 0.0003)


def belt(rng, v, seconds=0.25, **_):
    """러닝머신 벨트가 한 번 지나가는 '스륵'. 셰이커 자리를 대신한다."""
    t = T(seconds); p = t / seconds
    x = level(filt(noise(rng, t), "bandpass", [600, 3600])) * np.sin(np.pi * p**0.6) ** 2
    motor = np.sin(2 * np.pi * 220 * t) * np.sin(np.pi * p)
    return edges(0.16 * x + 0.05 * motor, 0.004, 0.02)


# ── 가방과 시계: late-fee의 물체 소리 ──
def satchel(rng, v, pitch="A2", **_):
    """아이 가방이 놓이는 '툭'. 천이 눌리는 바람에 버클이 짧게 잘그락거린다."""
    t = T(0.26); hz = hz_of(pitch) * rng.uniform(0.99, 1.01)
    body = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.8 * np.exp(-t * 60))) / SR) * np.exp(-t * 20)
    cloth = level(filt(noise(rng, t), "bandpass", [300, 2200])) * np.exp(-t * 55)
    late = np.clip(t - 0.018, 0, None)
    buckle = (t >= 0.018) * (np.sin(2 * np.pi * 2900 * late) + 0.6 * np.sin(2 * np.pi * 4350 * late)) * np.exp(-late * 85)
    return edges(0.75 * body + 0.3 * cloth + 0.16 * v * buckle, 0.0003)


def clock(rng, v, pitch="E6", **_):
    """시곗바늘의 '똑'과 '딱'. 작은 나무 상자 안에서 울린다."""
    t = T(0.09); hz = hz_of(pitch)
    x = np.sin(2 * np.pi * hz * t) * np.exp(-t * 105) + 0.5 * np.sin(2 * np.pi * hz * 0.37 * t) * np.exp(-t * 60)
    return edges(0.6 * x + 0.35 * filt(noise(rng, t), "bandpass", [2500, 9000]) * np.exp(-t * 480), 0.0002)


# ── 매장과 비트: no-signs의 소리 ──
def snare(rng, v, **_):
    """마른 스네어 '탁'. 짧은 통소리에 철사가 떠는 소리를 겹쳐 박수보다 단단하게 친다."""
    t = T(0.2)
    body = np.sin(2 * np.pi * np.cumsum(188 + 130 * np.exp(-t * 90)) / SR) * np.exp(-t * 30)
    wires = level(filt(noise(rng, t), "bandpass", [1700, 9000])) * (np.exp(-t * 34) + 0.6 * np.exp(-t * 190))
    return edges(np.tanh(1.3 * (0.75 * body + 0.3 * (0.5 + 0.5 * v) * wires)), 0.0003)


def rim(rng, v, **_):
    """드럼 테두리를 스치는 '틱'. 큰 박자 사이를 잘게 채운다."""
    t = T(0.06); hz = rng.uniform(1650, 1750)
    x = np.sin(2 * np.pi * hz * t) * np.exp(-t * 130) + 0.5 * np.sin(2 * np.pi * hz * 0.46 * t) * np.exp(-t * 95)
    return edges(0.6 * x + 0.25 * v * filt(noise(rng, t), "highpass", 4000) * np.exp(-t * 500), 0.0002)


def tom(rng, v, pitch="D3", seconds=0.34, **_):
    """음이 있는 북 '둥'. 가죽이 맞는 '탁'이 있어 휴대폰에서도 가락이 들린다."""
    t = T(seconds); hz = hz_of(pitch)
    glide = 2 * np.pi * np.cumsum(hz * (1 + 0.45 * np.exp(-t * 38))) / SR
    x = np.sin(glide) * np.exp(-t * 10) + 0.4 * np.sin(1.59 * glide) * np.exp(-t * 17) + 0.25 * np.sin(2.6 * glide) * np.exp(-t * 26)
    skin = level(filt(noise(rng, t), "bandpass", [700, 4200])) * np.exp(-t * 130)
    return edges(np.tanh(1.4 * (0.8 * x + 0.3 * v * skin)), 0.0004, 0.05)


def stab(rng, v, pitches=("B3", "D4", "F#4", "A4"), seconds=0.16, bright=1.0, **_):
    """짧게 끊어 치는 화음 '빱'. 좌우로 벌어지고, bright를 올리면 이불을 걷어 내듯 소리가 열린다."""
    t = T(seconds + 0.06); out = np.zeros((t.size, 2))
    cutoff = 300 + 3800 * bright * (0.45 + 0.55 * v) * np.exp(-t * 7) * np.clip(t / 0.003, 0, 1)
    for p in pitches:
        for side, d in [(0, -0.006), (1, 0.006), (0, 0.0025), (1, -0.002)]:
            out[:, side] += additive(hz_of(p), t, cutoff, 0.35, d, rng)
    out = filt(np.tanh(0.5 * out), "highpass", 160)
    return edges(0.42 * out * (np.exp(-t * 3) * np.clip((seconds + 0.06 - t) / 0.06, 0, 1))[:, None], 0.0015)


def wheel(rng, v, seconds=0.12, **_):
    """카트 바퀴가 바닥을 구르며 철망이 가늘게 떠는 '차르'. 셰이커 자리를 대신한다."""
    t = T(seconds); p = t / seconds
    roll = level(filt(noise(rng, t), "bandpass", [2600, 8500])) * (0.6 + 0.4 * np.sin(2 * np.pi * 58 * t))
    wire = sum(np.sin(2 * np.pi * h * rng.uniform(0.99, 1.01) * t) for h in (3150, 4720, 6100)) * np.exp(-t * 60)
    return edges((0.16 * roll + 0.07 * v * wire) * np.sin(np.pi * p**0.5) ** 2, 0.002, 0.02)


def printer(rng, v, seconds=0.1, **_):
    """영수증이 한 줄 밀려 나오는 '드륵'."""
    t = T(seconds)
    teeth = np.clip(np.sin(2 * np.pi * 95 * t), 0, 1) ** 3
    x = level(filt(noise(rng, t), "bandpass", [1500, 6500])) * teeth + 0.35 * np.sin(2 * np.pi * 880 * t) * teeth
    return edges(0.4 * x * np.exp(-t * 9), 0.0005, 0.012)


# ── 추첨 공: lotto의 물체 소리 ──
def ball(rng, v, pitch="A4", **_):
    """속이 빈 단단한 공이 부딪히는 '딱'. 짧은 통소리 위에 껍질이 맞는 소리가 얹힌다."""
    t = T(0.12); hz = hz_of(pitch) * rng.uniform(0.995, 1.005)
    body = np.sin(2 * np.pi * hz * t) * np.exp(-t * 42) + 0.55 * np.sin(2 * np.pi * hz * 2.32 * t) * np.exp(-t * 70)
    skin = filt(noise(rng, t), "bandpass", [2200, 8000]) * np.exp(-t * 420)
    return edges(0.6 * body + 0.4 * v * skin, 0.0002)


def epiano(rng, v, pitch="A4", seconds=0.3, **_):
    """전자피아노. 작은 쇠막대를 치는 '땡'이 금세 사라지고 둥근 음이 남는다. 세게 칠수록 '깽' 하고 앞이 거칠다."""
    t = T(seconds + 0.12); hz = hz_of(pitch) * rng.uniform(0.999, 1.001)
    bark = (0.5 + 1.5 * v) * np.exp(-t * 9) * min(1, 440 / hz + 0.35)
    x = np.sin(2 * np.pi * hz * t + bark * np.sin(2 * np.pi * hz * t)) + 0.22 * np.sin(4 * np.pi * hz * t) * np.exp(-t * 6)
    tine = 0.22 * v * np.sin(2 * np.pi * hz * 7.03 * t) * np.exp(-t * 55)
    return edges(0.5 * (x * np.exp(-t * 3.2) + tine) * np.clip((seconds + 0.1 - t) / 0.09, 0, 1), 0.0012, 0.02)


def swipe(rng, v, seconds=0.13, up=1, **_):
    """카드를 긁는 '지익'. 자기 띠가 홈을 지나며 잡음이 빨라지고 끝에서 딱 걸린다."""
    t = T(seconds); p = t / seconds; q = p if up > 0 else 1 - p
    x = filt(noise(rng, t), "bandpass", [1200, 4200]) * (1 - q) + filt(noise(rng, t), "bandpass", [3200, 9500]) * q
    x *= 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * np.cumsum(90 + 160 * p) / SR))
    end = np.exp(-(((p - 0.93) / 0.035) ** 2)) * np.sin(2 * np.pi * 1500 * t)
    return edges(0.62 * x * np.sin(np.pi * p**0.7) + 0.4 * end, 0.002, 0.006)


def boing(rng, v, pitch="A4", seconds=0.2, **_):
    """고무공처럼 튀는 '뿅'. 음이 눌렸다가 위로 휘며 솟는다."""
    t = T(seconds); hz = hz_of(pitch) * rng.uniform(0.99, 1.01)
    bend = hz * (0.62 + 0.5 * (1 - np.exp(-t * 26))) * (1 + 0.05 * np.exp(-t * 9) * np.sin(2 * np.pi * 19 * t))
    x = np.sin(2 * np.pi * np.cumsum(bend) / SR); x = np.tanh(1.5 * x) * 0.7 + 0.2 * np.sin(4 * np.pi * np.cumsum(bend) / SR)
    return edges(0.6 * x * np.exp(-t * 15), 0.002, 0.02)


def gulp(rng, v, pitch="D4", **_):
    """틈으로 '쏙' 빨려 들어가는 소리. 음이 뚝 떨어졌다가 뚜껑이 닫히며 톡 솟는다."""
    t = T(0.2); down = hz_of(pitch) * 2.4 * np.exp(-t * 11) + 60
    x = np.sin(2 * np.pi * np.cumsum(down) / SR) * np.clip(t / 0.01, 0, 1) * np.exp(-t * 11)
    u = np.clip(t - 0.125, 0, None); lid = np.sin(2 * np.pi * np.cumsum(hz_of(pitch) * (1 + 9 * u)) / SR) * np.exp(-u * 60) * (t > 0.125)
    return edges(0.8 * x + 0.65 * lid + 0.12 * filt(noise(rng, t), "bandpass", [900, 3500]) * np.exp(-t * 25), 0.001, 0.01)


def pizz(rng, v, pitch="E3", seconds=0.42, **_):
    """손끝으로 뜯는 현악기 '똥'. 높은 배음은 금세 사라지고 나무 몸통이 둥글게 받친다. 낮으면 첼로, 높으면 바이올린처럼 들린다."""
    t = T(seconds); hz = hz_of(pitch) * rng.uniform(0.998, 1.002); bend = np.cumsum(hz * (1 + 0.012 * np.exp(-t * 45))) / SR
    rate = 5.5 * (hz / 165) ** 0.45; x = np.zeros(t.size)
    for n in range(1, min(16, int(9000 / hz)) + 1):
        x += (0.55 + 0.45 * v) ** (n - 1) / n**0.9 * abs(np.sin(np.pi * n * 0.22)) * np.sin(2 * np.pi * n * bend) * np.exp(-t * rate * (1 + 0.55 * (n - 1)))
    body = filt(x, "bandpass", [240, 900]); finger = level(filt(noise(rng, t), "bandpass", [900, 3800])) * np.exp(-t * 210)
    return edges(0.62 * x + 0.4 * body + 0.13 * v * finger, 0.0008, 0.05)


def clunk(rng, v, pitch="D3", **_):
    """의자 등받이가 넘어가는 '덜컥'. 걸쇠가 풀리는 '딸깍' 바로 뒤에 푹신한 통소리가 온다."""
    t = T(0.24); hz = hz_of(pitch) * rng.uniform(0.99, 1.01); u = np.clip(t - 0.022, 0, None); on = t >= 0.022
    latch = (np.sin(2 * np.pi * 1850 * t) + 0.6 * np.sin(2 * np.pi * 3120 * t)) * np.exp(-t * 190)
    seat = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.7 * np.exp(-u * 55))) / SR) * np.exp(-u * 21) * on
    pad = level(filt(noise(rng, t), "bandpass", [280, 1700])) * np.exp(-u * 60) * on
    return edges(0.32 * latch + 0.75 * seat + 0.28 * v * pad, 0.0003)


def clav(rng, v, pitch="D4", seconds=0.16, bright=1.0, **_):
    """클라비넷. 고무 망치가 줄을 툭 치고 손을 떼면 뚝 끊긴다. 코맹맹이처럼 앵앵거려 수다처럼 들린다."""
    t = T(seconds + 0.03); hz = hz_of(pitch) * rng.uniform(0.9985, 1.0015); x = np.zeros(t.size)
    for n in range(1, min(28, int(9000 / hz)) + 1):
        pickup = abs(np.sin(np.pi * n * 0.13)) * (0.35 + abs(np.sin(np.pi * n * 0.31)))
        x += pickup / n**0.55 * np.exp(-n * hz / (1300 + 3800 * v * bright)) * np.sin(2 * np.pi * n * hz * t) * np.exp(-t * (5 + 1.1 * n))
    x = x + 0.7 * filt(x, "bandpass", [700, 2400]); x = np.tanh(1.8 * x / (np.max(np.abs(x)) + 1e-9))
    knock = level(filt(noise(rng, t), "bandpass", [1200, 5000])) * np.exp(-t * 320)
    return edges((0.62 * x + 0.12 * v * bright * knock) * np.clip((seconds + 0.03 - t) / 0.025, 0, 1), 0.0006, 0.01)


def panel(rng, v, pitch="D2", **_):
    """칸막이가 넘어지는 '쿵'. 넓은 판이 바닥을 때리는 짧은 '탁' 뒤로 빈 통이 울리고 바람이 밀린다."""
    t = T(0.42); hz = hz_of(pitch) * rng.uniform(0.99, 1.01)
    boom = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.9 * np.exp(-t * 40))) / SR) * np.exp(-t * 11)
    board = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * d) for i, (f, d) in enumerate([(238, 30), (391, 38), (612, 52)])) / 3
    slap = level(filt(noise(rng, t), "bandpass", [450, 3800])) * np.exp(-t * 85)
    gust = level(filt(noise(rng, t), "bandpass", [200, 900])) * np.exp(-t * 13)
    return edges(0.8 * boom + 0.45 * board + 0.42 * slap + 0.1 * v * gust, 0.0003, 0.03)


def typing(rng, v, pitch="A5", **_):
    """자판 하나를 누르는 '탁'. 손가락이 닿는 짧은 소리 뒤로 키가 바닥에 부딪힌다."""
    t = T(0.075); u = np.clip(t - 0.011, 0, None); on = t >= 0.011; hz = hz_of(pitch) * rng.uniform(0.94, 1.06)
    touch = filt(noise(rng, t), "bandpass", [3000, 8500]) * np.exp(-t * 700)
    floor = (level(filt(noise(rng, t), "bandpass", [900, 3600])) * np.exp(-u * 170) + 0.5 * np.sin(2 * np.pi * hz * u) * np.exp(-u * 120) + 0.6 * np.sin(2 * np.pi * 310 * u) * np.exp(-u * 95)) * on
    return edges(0.35 * touch + 0.55 * floor, 0.0002, 0.01)


# 악기: (만드는 함수, 통로, 기본 크기, 방 울림, 큰 울림, 메아리)
def marimba(rng, v, pitch="A4", seconds=0.5, bright=1.0, **_):
    """나무 건반. 고무 채가 나무를 톡 치고, 울림통이 짧게 '통' 울린다. bright가 작으면 벽 너머에서 듣는 것처럼 먹먹하다."""
    hz = hz_of(pitch); t = T(seconds + 0.12)
    out = np.zeros(t.size)
    for ratio, amount, decay in ((1, 1, 6.5), (3.93, 0.34 * bright, 22), (9.2, 0.16 * bright * v, 60)):
        out += amount * np.sin(2 * np.pi * hz * ratio * t + 0.3 * ratio) * np.exp(-t * decay * (0.6 + hz / 900) * 0.35 / seconds)
    knock = filt(noise(rng, t), "bandpass", [900, 3200]) * np.exp(-t * 260)
    return edges(0.62 * out + 0.3 * bright * v * knock, 0.0006 + 0.004 * (1 - min(1, bright)), 0.04)


def sear(rng, v, seconds=0.5, **_):
    """달군 철판에 빵이 닿는 '치익'. 세게 시작해 자글자글 잦아든다."""
    t = T(seconds)
    hiss = filt(noise(rng, t), "bandpass", [3200, 9500]) * np.exp(-t * 7 / seconds)
    crackle = np.zeros(t.size); at = rng.integers(0, t.size, round(90 * seconds)); crackle[at] = rng.uniform(-1, 1, at.size)
    crackle = filt(crackle, "bandpass", [2500, 7000]) * np.exp(-t * 3 / seconds)
    return edges(0.34 * hiss + 1.5 * crackle, 0.002, 0.05)


# ── 스틸팬과 자물쇠: locked의 소리 ──
def steelpan(rng, v, pitch="C5", seconds=0.6, bright=1.0, **_):
    """스틸팬. 쇠판을 고무 채로 톡 치면 으뜸음 바로 뒤에 한 옥타브 위가 피어오르고, 높은 쇳소리는 금세 사라진다."""
    t = T(seconds + 0.1); hz = hz_of(pitch) * rng.uniform(0.9985, 1.0015); x = np.zeros(t.size)
    bend = 2 * np.pi * np.cumsum(hz * (1 + 0.006 * np.exp(-t * 30))) / SR
    for ratio, amount, bloom, decay in ((1, 1, 0.002, 4.2), (2.003, 0.62, 0.016, 5.5), (3.01, 0.26, 0.010, 9), (4.03, 0.2 * v, 0.006, 13), (5.41, 0.12 * v, 0.002, 30), (6.78, 0.09 * v, 0.002, 42)):
        if hz * ratio < 11000:
            x += amount * (bright if ratio > 1.5 else 1) * np.sin(ratio * bend + ratio) * (1 - np.exp(-t / bloom)) * np.exp(-t * decay * (0.7 + hz / 1800) * 0.6 / seconds)
    mallet = level(filt(noise(rng, t), "bandpass", [700, 3000])) * np.exp(-t * 260)
    return edges(0.55 * np.tanh(1.15 * x) + 0.06 * v * mallet, 0.0006, 0.06)


def latch(rng, v, up=1, **_):
    """자물쇠의 '찰칵'. 걸쇠가 밀리는 작은 소리 뒤에 쇠가 제자리에 꽂힌다. up이 -1이면 풀리는 소리라 순서가 뒤집힌다."""
    t = T(0.2); x = np.zeros(t.size)
    for d, a, hz in ([(0, 0.45, 2450), (0.038, 1, 1480)] if up > 0 else [(0, 0.9, 1480), (0.032, 0.7, 2650)]):
        u = np.clip(t - d, 0, None); on = t >= d
        x += a * on * (0.45 * np.sin(2 * np.pi * hz * u) * np.exp(-u * 75) + 0.3 * np.sin(2 * np.pi * hz * 1.74 * u) * np.exp(-u * 110) + 0.5 * level(filt(noise(rng, t), "bandpass", [1500, 7500])) * np.exp(-u * 260) * 0.6)
    return edges(x + 0.45 * np.sin(2 * np.pi * 240 * t) * np.exp(-t * 45), 0.0003)


# ── 오르간: round-price의 주인공 ──
def organ(rng, v, pitch="A4", seconds=0.14, bright=1.0, **_):
    """짧게 끊어 치는 전기 오르간. 피리 여러 개를 겹친 소리라 치는 동안 줄지 않고, 손을 떼면 뚝 끊긴다. 첫머리의 '톡'이 박자를 또렷하게 한다."""
    t = T(seconds + 0.03); hz = hz_of(pitch); out = np.zeros((t.size, 2))
    for side, turn in ((0, 0.0), (1, 1.9)):                              # 스피커가 도는 떨림이 좌우에서 엇갈린다
        wave = 2 * np.pi * hz * (t + 0.00011 * np.sin(2 * np.pi * 6.4 * t + turn))
        x = sum(a * np.sin(r * wave + r) for r, a in ((0.5, 0.5), (1, 1), (1.5, 0.42), (2, 0.6), (3, 0.36 * bright), (4, 0.3 * bright), (6, 0.12 * bright), (8, 0.1 * bright)) if hz * r < 9000)
        x += 0.75 * v * np.sin(3 * wave) * np.exp(-t * 24)               # 첫머리에만 울리는 높은 음
        out[:, side] = np.tanh(0.62 * x) * (1 + 0.07 * np.sin(2 * np.pi * 6.4 * t + turn))
    tick = filt(noise(rng, t), "bandpass", [1800, 6500]) * np.exp(-t * 520)
    return edges((0.6 * out + 0.16 * v * bright * tick[:, None]) * np.clip((seconds + 0.03 - t) / 0.022, 0, 1)[:, None], 0.0016, 0.006)


# ── 브라스와 긁는 기타: trillion의 주인공과 짝 ──
def brass(rng, v, pitches=("D4", "G4", "B4"), seconds=0.12, bright=1.0, fall=0, scoop=1.0, **_):
    """짧게 끊어 부는 나팔 묶음 '밥!'. 입술이 열리며 소리가 밝아지고, 음은 살짝 아래에서 밀고 올라온다. fall을 주면 끝에서 그만큼(반음) 주르륵 떨어진다."""
    t = T(seconds + 0.06); out = np.zeros((t.size, 2)); p = np.clip(t / (seconds + 0.03), 0, 1)
    for i, pitch in enumerate(pitches):
        for side, d in ((0, -0.0022), (1, 0.0026)):                      # 한 음을 두 사람이 조금 다르게 분다
            late = 0.002 + 0.006 * rng.random(); u = np.clip(t - late, 0, None)
            bend = -scoop * 0.9 * np.exp(-u * 42) - fall * np.clip((p - 0.45) / 0.55, 0, 1) ** 1.6 + 0.06 * np.clip((t - 0.18) * 8, 0, 1) * np.sin(2 * np.pi * 5.6 * t + i)
            hz = hz_of(pitch) * (1 + d) * 2 ** (bend / 12)
            swell_in = np.clip(u / 0.022, 0, 1) ** 1.3
            cutoff = 480 + (900 + 3300 * v * bright) * swell_in * (0.5 + 0.5 * np.exp(-u * 9))
            x = additive(hz, t, cutoff, 0.35, rng=rng)
            out[:, side] += x * swell_in * (0.72 + 0.28 * np.exp(-u * 16))
            out[:, 1 - side] += 0.45 * x * swell_in * (0.72 + 0.28 * np.exp(-u * 16))
    out = np.tanh(0.95 * out / len(pitches) ** 0.75)
    out += (0.05 * v * filt(noise(rng, t), "bandpass", [1200, 5200]) * np.exp(-t * 60))[:, None]
    end = np.clip((seconds + 0.06 - t) / (0.045 if not fall else 0.16), 0, 1)
    return edges(0.62 * filt(out, "highpass", 170) * end[:, None], 0.002, 0.008)


def chick(rng, v, pitch="E3", up=0, **_):
    """줄을 손으로 막고 긁는 기타 '치카'. 여섯 줄이 몇 ms씩 어긋나 긁힌다. up이면 아래에서 위로 긁어 더 가볍다."""
    t = T(0.075); x = np.zeros(t.size); hz = hz_of(pitch)
    for i in range(6):
        k = 5 - i if up else i; u = np.clip(t - 0.0021 * i, 0, None); on = t >= 0.0021 * i
        n = noise(rng, t) * on * np.exp(-u * (95 + 14 * k))
        x += filt(n, "bandpass", [700 + 260 * k, 2300 + 620 * k]) + 0.35 * on * np.sin(2 * np.pi * hz * (1 + 0.33 * k) * u) * np.exp(-u * 110)
    return edges(0.42 * x * (0.75 if up else 1), 0.0004, 0.01)


# ── 빵집: one-bakery의 소리 ──
def tray(rng, v, pitch="E5", **_):
    """쇠 쟁반이 놓이는 '챙'. 얇은 판이라 음이 어긋나 울리고 금방 잦아든다. 박수 자리에 겹쳐 쓴다."""
    t = T(0.3); hz = hz_of(pitch) * rng.uniform(0.992, 1.008)
    x = sum(a * np.sin(2 * np.pi * hz * r * t + r) * np.exp(-t * d) for r, a, d in [(1, 1, 22), (1.51, 0.6, 30), (2.34, 0.45, 42), (3.77, 0.3, 60)])
    thud = np.sin(2 * np.pi * np.cumsum(190 * (1 + 0.6 * np.exp(-t * 70))) / SR) * np.exp(-t * 34)
    return edges(0.3 * x + 0.5 * thud + 0.3 * v * filt(noise(rng, t), "bandpass", [3000, 9000]) * np.exp(-t * 210), 0.0003, 0.03)


def oven(rng, v, pitch="D2", **_):
    """오븐 문이 닫히는 '쿵'. 무거운 쇠문에 걸쇠가 뒤따라 '철컥' 걸린다."""
    t = T(0.42); hz = hz_of(pitch) * rng.uniform(0.99, 1.01)
    body = np.sin(2 * np.pi * np.cumsum(hz * (1 + 0.8 * np.exp(-t * 45))) / SR) * np.exp(-t * 12)
    plate = level(filt(noise(rng, t), "bandpass", [220, 1500])) * np.exp(-t * 42)
    late = np.clip(t - 0.045, 0, None); catch = (t >= 0.045) * (np.sin(2 * np.pi * 1850 * late) + 0.6 * np.sin(2 * np.pi * 2790 * late)) * np.exp(-late * 75)
    return edges(np.tanh(1.2 * (0.8 * body + 0.32 * plate)) + 0.16 * v * catch, 0.0003, 0.05)


def camera(rng, v, **_):
    """사진 찍는 '찰칵'. 짧은 두 번의 딱 소리."""
    t = T(0.16); out = np.zeros(t.size)
    for d, a, hz in [(0, 1, 2300), (0.062, 0.8, 1700)]:
        u = np.clip(t - d, 0, None); out += a * (t >= d) * (np.sin(2 * np.pi * hz * u) * np.exp(-u * 190) + 0.8 * filt(noise(rng, t), "bandpass", [1800, 8000]) * np.exp(-u * 150))
    return edges(0.5 * out, 0.0002, 0.01)


# ── 아코디언과 접시: empty-seat의 주인공과 물체 소리 ──
def accordion(rng, v, pitch="A4", pitches=None, seconds=0.3, bright=1.0, low=0.4, **_):
    """바람통을 밀어 부는 아코디언. 살짝 어긋난 리드 두 장이 좌우에서 떨려 '아앙' 하고, 세게 밀수록 밝아진다. 손을 떼면 바람이 바로 멎는다."""
    t = T(seconds + 0.05); out = np.zeros((t.size, 2)); notes = pitches or (pitch,)
    push = np.clip(t / 0.016, 0, 1) ** 0.8 * (0.8 + 0.34 * np.exp(-((t - 0.07) / 0.06) ** 2) - 0.12 * np.clip(t / (seconds + 0.05), 0, 1))   # 바람은 살짝 늦게 가장 세진다
    for name in notes:
        hz = hz_of(name); cutoff = (1100 + 2300 * v * bright) * (0.72 + 0.28 * push)
        a, b = (additive(hz, t, cutoff, 0.18, d, rng, square=0.25) for d in (-0.0021, 0.0033))
        deep = additive(hz / 2, t, cutoff * 0.7, 0.1, 0, rng, square=0.5) if low else 0
        out[:, 0] += 0.8 * a + 0.35 * b + low * deep
        out[:, 1] += 0.35 * a + 0.8 * b + low * deep
    out = np.tanh(0.72 * out / len(notes) ** 0.7)
    out = 0.75 * out + 0.55 * filt(out, "bandpass", [700, 2400])         # 나무통이 울리는 콧소리
    button = filt(noise(rng, t), "bandpass", [900, 3800]) * np.exp(-t * 300)
    end = np.clip((seconds + 0.05 - t) / 0.045, 0, 1)
    return edges(0.5 * filt(out, "highpass", 130) * (push * end)[:, None] + 0.12 * v * button[:, None], 0.002, 0.008)


def plate(rng, v, pitch="A5", seconds=0.3, **_):
    """상에 접시를 내려놓는 '달그락'. 사기그릇이 짧게 울리고 한 번 더 까딱인다."""
    t = T(seconds); hz = hz_of(pitch); x = np.zeros(t.size)
    for d, a in ((0, 1), (0.041, 0.36)):
        u = np.clip(t - d, 0, None); on = t >= d
        for r, g, fall in ((1, 0.8, 24), (1.83, 0.6, 30), (2.71, 0.42, 38), (4.13, 0.25, 55)):
            x += a * g * on * np.sin(2 * np.pi * hz * r * u) * np.exp(-u * fall)
        x += a * on * (0.55 * filt(noise(rng, t), "bandpass", [1600, 6500]) * np.exp(-u * 260) + 0.7 * np.sin(2 * np.pi * 190 * u) * np.exp(-u * 60))
    return edges(0.36 * x, 0.0004, 0.03)


def pluck(rng, v, pitch="A4", seconds=0.3, bright=1.0, **_):
    """플럭 신스. 필터가 '톡' 열렸다 곧바로 닫혀, 짧게 튕긴 고무줄처럼 또렷한 앞과 둥근 꼬리가 남는다. 세 겹이 좌우로 조금씩 어긋난다."""
    t = T(seconds + 0.06); out = np.zeros((t.size, 2)); hz = hz_of(pitch)
    cutoff = 480 + 5200 * v * bright * np.exp(-t * 34) + 900 * bright * np.exp(-t * 7)
    for d, left, right in [(0, 0.8, 0.8), (-0.0032, 0.75, 0.2), (0.0034, 0.2, 0.75)]:
        x = additive(hz, t, cutoff, 0.5, d, rng, square=0.35); out += x[:, None] * [left, right]
    tip = level(filt(noise(rng, t), "bandpass", [2500, 7000])) * np.exp(-t * 520)
    shape = np.exp(-t * (5.5 - 2.0 * min(1, seconds))) * np.clip((seconds + 0.06 - t) / 0.06, 0, 1)
    return edges(0.42 * np.tanh(1.2 * out) * shape[:, None] + 0.05 * v * bright * tip[:, None], 0.0008, 0.01)


# ── 첼로: lost-bid의 주인공 ──
def cello(rng, v, pitch="D3", seconds=0.2, bright=1.0, slide=0, **_):
    """짧게 끊어 켜는 첼로. 활이 줄을 '긁' 물었다가 놓으면 나무통이 잠깐 더 울린다. seconds가 길면 떨림이 붙는다. slide는 시작 음이 몇 반음 아래(음수)나 위에서 오는지다."""
    t = T(seconds + 0.24); hz = hz_of(pitch) * rng.uniform(0.9985, 1.0015)
    bend = 2 ** ((slide * np.exp(-t / max(0.03, seconds * 0.28)) - 0.35 * np.exp(-t * 90)) / 12)
    shake_in = np.clip((t - 0.16) / 0.2, 0, 1) * 0.0045 * np.sin(2 * np.pi * 5.6 * t)
    u = np.cumsum(bend * (1 + shake_in)) / SR
    bite = np.exp(-t * 26); cutoff = (900 + 3600 * v * bright) * (0.5 + 0.5 * bite) + 500
    string = additive(hz * bend * (1 + shake_in), t, cutoff, 0.1, 0, rng); string = string / (np.max(np.abs(string)) + 1e-9)
    grit = level(filt(noise(rng, t), "bandpass", [700, 4200])) * (0.5 + 0.5 * np.sin(2 * np.pi * hz * u))    # 활털이 줄에 걸렸다 풀리는 소리
    held = np.clip(t / 0.011, 0, 1) ** 0.7 * (0.72 + 0.5 * bite); after = np.clip(t - seconds, 0, None)
    shape = held * np.exp(-after * 21)
    x = (0.75 * string + (0.05 + 0.13 * v * bite) * grit) * shape
    body = 0.55 * x + 0.55 * filt(x, "bandpass", [170, 290], 1) + 0.6 * filt(x, "bandpass", [380, 620], 1) + 0.5 * filt(x, "bandpass", [1100, 2100], 1)
    return edges(0.8 * np.tanh(1.15 * body), 0.001, 0.03)


KIT = {
    "kick": (kick, "drums", 0.78, 0, 0, 0), "loaf": (loaf, "drums", 0.75, 0.10, 0, 0), "snap": (snap, "drums", 1.3, 0.16, 0.03, 0),
    "crisp": (crisp, "drums", 1.2, 0.12, 0.05, 0), "chop": (chop, "drums", 0.75, 0.14, 0.03, 0.08), "hat": (hat, "drums", 1.35, 0.04, 0, 0),
    "shake": (shake, "drums", 0.9, 0.06, 0, 0), "bass": (bass, "bass", 0.72, 0.03, 0, 0), "growl": (growl, "bass", 0.42, 0.08, 0.05, 0.05), "chord": (chord, "music", 0.5, 0.05, 0.22, 0.10),
    "guitar": (guitar, "music", 0.8, 0.10, 0.12, 0.20), "glass": (glass, "music", 0.4, 0, 0.35, 0.2),
    "swell": (swell, "fx", 0.7, 0, 0.2, 0), "swish": (swish, "fx", 0.65, 0.1, 0.15, 0), "sizzle": (sizzle, "fx", 0.8, 0.1, 0, 0), "air": (air, "fx", 0.6, 0, 0.15, 0),
    "bell": (bell, "music", 0.62, 0.08, 0.08, 0), "click": (click, "drums", 0.85, 0.12, 0, 0), "tap": (tap, "drums", 0.62, 0.14, 0.04, 0.06),
    "book": (book, "drums", 0.8, 0.12, 0, 0), "key": (key, "music", 0.42, 0.08, 0.06, 0.18),
    "paper": (paper, "drums", 0.75, 0.12, 0.03, 0), "stick": (stick, "drums", 1.0, 0.14, 0.08, 0), "peel": (peel, "fx", 0.8, 0.1, 0.05, 0),
    "scratch": (scratch, "fx", 0.85, 0.1, 0.05, 0), "ring": (ring, "music", 0.5, 0.06, 0.1, 0), "buzz": (buzz, "drums", 0.8, 0.05, 0, 0),
    "tick": (tick, "drums", 0.7, 0.08, 0, 0), "send": (send, "fx", 0.8, 0.05, 0.2, 0.1), "tapestop": (tapestop, "bass", 0.7, 0.03, 0, 0),
    "hum": (hum, "fx", 0.5, 0, 0, 0),
    "pop": (pop, "drums", 0.8, 0.12, 0.03, 0), "coin": (coin, "music", 0.55, 0.06, 0.10, 0.08),
    "step": (step, "drums", 0.85, 0.10, 0, 0), "belt": (belt, "fx", 0.7, 0.06, 0, 0),
    "satchel": (satchel, "drums", 0.85, 0.12, 0, 0), "clock": (clock, "drums", 0.75, 0.14, 0.03, 0),
    "wheel": (wheel, "drums", 0.8, 0.06, 0, 0), "printer": (printer, "drums", 0.8, 0.10, 0.02, 0),
    "snare": (snare, "drums", 0.8, 0.14, 0.03, 0), "rim": (rim, "drums", 0.6, 0.12, 0.02, 0.05), "tom": (tom, "drums", 0.75, 0.14, 0.04, 0),
    "stab": (stab, "music", 0.6, 0.06, 0.12, 0.10), "ball": (ball, "drums", 0.8, 0.14, 0.03, 0),
    "epiano": (epiano, "music", 0.7, 0.08, 0.12, 0.14), "swipe": (swipe, "drums", 0.75, 0.08, 0.02, 0), "boing": (boing, "drums", 0.7, 0.12, 0.05, 0.05), "gulp": (gulp, "drums", 0.9, 0.12, 0.05, 0),
    "pizz": (pizz, "music", 0.8, 0.12, 0.10, 0.12), "clunk": (clunk, "drums", 0.9, 0.12, 0.02, 0),
    "clav": (clav, "music", 0.72, 0.07, 0.05, 0.08), "panel": (panel, "drums", 0.9, 0.14, 0.03, 0), "typing": (typing, "drums", 0.8, 0.10, 0, 0),
    "marimba": (marimba, "music", 0.85, 0.12, 0.10, 0.10), "sear": (sear, "drums", 0.8, 0.08, 0.02, 0),
    "steelpan": (steelpan, "music", 0.8, 0.10, 0.12, 0.14), "latch": (latch, "drums", 0.85, 0.12, 0.03, 0),
    "organ": (organ, "music", 0.62, 0.10, 0.08, 0.08),
    "brass": (brass, "music", 0.62, 0.14, 0.10, 0.05), "chick": (chick, "drums", 2.1, 0.06, 0.02, 0),
    "tray": (tray, "drums", 0.75, 0.12, 0.05, 0), "oven": (oven, "drums", 0.85, 0.12, 0.03, 0), "camera": (camera, "drums", 0.9, 0.10, 0.03, 0),
    "accordion": (accordion, "music", 0.8, 0.10, 0.10, 0.08), "plate": (plate, "drums", 0.8, 0.12, 0.04, 0),
    "pluck": (pluck, "music", 0.8, 0.08, 0.10, 0.16), "cello": (cello, "music", 0.85, 0.16, 0.12, 0.06),
}


def space(rng, seconds, dull, predelay, sharp):
    """울림 하나. 좌우를 따로 만들어 소리가 스피커 밖으로 퍼진다."""
    t = T(seconds); out = np.zeros((t.size + round(predelay * SR), 2))
    for side in range(2):
        n = noise(rng, t)
        x = filt(n, "lowpass", dull) * np.exp(-t * 6.9 / seconds) + 0.5 * n * np.exp(-t * 22 / seconds)
        x = filt(filt(x, "highpass", 260), "lowpass", 9000) * np.clip(t / sharp, 0, 1)
        out[-t.size :, side] = x
    return out / np.sqrt(np.sum(out**2, 0))


def ring(x, ir):
    """원처럼 이어지는 울림. 끝에서 넘친 소리가 처음으로 돌아온다."""
    n = len(x)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, s]) * np.fft.rfft(ir[:, s], n), n) for s in range(2)], 1)


def loudness(x):
    """사람 귀에 맞춘 크기(LUFS). 영상 플랫폼이 쓰는 방법과 같다."""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)
    n, hop = round(0.4 * SR), round(0.1 * SR)
    power = np.array([np.sum(np.mean(y[i : i + n] ** 2, 0)) for i in range(0, len(y) - n, hop)])
    lufs = lambda p: -0.691 + 10 * np.log10(np.mean(p) + 1e-12)
    power = power[power > 10 ** ((-70 + 0.691) / 10)]
    return lufs(power[power > 10 ** ((lufs(power) - 10 + 0.691) / 10)])


def master(x, target):
    """마무리: 저음은 가운데로 모으고, 살짝 눌러 한 덩어리로 만들고, 튀는 꼭대기만 낮춘다."""
    side = (x[:, 0] - x[:, 1]) / 2; mid = (x[:, 0] + x[:, 1]) / 2
    turn = np.concatenate([side, side]); side = filt(turn, "highpass", 180)[len(side) :]
    x = np.stack([mid + side, mid - side], 1)
    step, n = 64, len(x)
    rms = np.sqrt(np.mean(np.max(np.abs(x), 1).reshape(-1, step) ** 2, 1)); rms = np.concatenate([rms, rms])
    env, gain = 0.0, np.ones(rms.size); threshold = np.percentile(rms, 75)
    for i, r in enumerate(rms):
        env += (r - env) * (0.06 if r > env else 0.008)
        gain[i] = min(1, (threshold / (env + 1e-9)) ** 0.33)
    grid = np.arange(2 * n)
    x = x * np.interp(grid, np.arange(rms.size) * step, gain)[n:, None]
    for _ in range(4):
        x = x * 10 ** ((target - loudness(x)) / 20)
        need = np.minimum(1, 0.82 / (np.max(np.abs(x), 1) + 1e-9))      # 꼭대기를 미리 보고 부드럽게 낮춘다
        look = 240
        low = np.concatenate([need[-look:], need, need[:look]])
        held = np.min(np.lib.stride_tricks.sliding_window_view(np.min(low[: low.size // 16 * 16].reshape(-1, 16), 1), 31), 1)
        smooth = np.convolve(np.pad(held, 15, mode="edge"), np.hanning(17) / np.hanning(17).sum(), "same")
        x = x * np.interp(np.arange(n) + look, np.arange(smooth.size) * 16 + 8, smooth)[:, None]
    return np.clip(x, -0.86, 0.86)


def render(tl):
    story, per_frame = tl["story"], SR // tl["fps"]
    total = tl["totalFrames"] * per_frame
    if tl["sampleRate"] != SR:
        raise SystemExit("studio 믹싱은 48000Hz만 지원해요.")
    rng = np.random.default_rng(21)
    bus = {name: np.zeros((total, 2)) for name in ("drums", "bass", "music", "fx", "room", "plate", "echo")}
    for cue in tl["sounds"]:
        make, where, base, room, plate, echo = KIT[cue["kind"]]
        v = cue.get("gain", 1)
        options = {k: x for k, x in cue.items() if k not in ("frame", "kind", "gain", "pan", "shift")}
        x = make(rng, min(1, v), **options)
        if x.ndim == 1:
            x = np.stack([x, x], 1)
        angle = (cue.get("pan", 0) + 1) * np.pi / 4
        x = x * base * v * np.array([np.cos(angle), np.sin(angle)]) * np.sqrt(2)
        start = cue["frame"] * per_frame + round(cue.get("shift", 0) * SR / 1000)
        if cue["kind"] == "swell":
            start -= len(x)  # 거꾸로 커지는 소리는 적은 박자에서 끝난다
        at = (start + np.arange(len(x))) % total
        for name, amount in ((where, 1), ("room", room), ("plate", plate), ("echo", echo)):
            if amount:
                np.add.at(bus[name], at, x * amount)

    # 킥이 칠 때마다 베이스와 화음이 잠깐 비켜선다. 울림은 더 깊게 비켜서 숨 쉬듯 출렁인다.
    duck = np.zeros(total); t = T(0.26)
    for cue in tl["sounds"]:
        if cue["kind"] == "kick":
            at = (cue["frame"] * per_frame + np.arange(t.size)) % total
            duck[at] = np.maximum(duck[at], min(1, cue.get("gain", 1)) * np.clip(t / 0.002, 0, 1) * np.clip(1 - t / 0.26, 0, 1) ** 1.6)
    duck = duck[:, None]

    # 메아리: 3/4박마다 좌우를 오가며 작아진다
    beat = tl["framesPerBeat"] * per_frame; wet = np.zeros((total, 2)); src = filt(bus["echo"], "bandpass", [500, 5000])
    for k in range(1, 5):
        hop = np.roll(src, round(0.75 * k * beat), 0) * 0.55**k
        wet += hop * ([1.5, 0.3] if k % 2 else [0.3, 1.5])
    plate = ring(bus["plate"] + 0.25 * wet, space(rng, 1.5, 3800, 0.018, 0.006))
    room = ring(bus["room"], space(rng, 0.28, 6000, 0.004, 0.001))
    mix = bus["drums"] + room + bus["bass"] * (1 - 0.42 * duck) + (bus["music"] + wet) * (1 - 0.45 * duck) + plate * (1 - 0.7 * duck) + bus["fx"] * (1 - 0.3 * duck)

    # 정적: 남은 울림까지 손으로 잡아 멈춘다
    fade = round(0.012 * SR)
    for a, b in story.get("silence", []):
        a, b = a * per_frame, b * per_frame
        mix[a : a + fade] *= np.linspace(1, 0, fade)[:, None]; mix[a + fade : b] = 0
    return master(mix, story.get("lufs", -14.5))
