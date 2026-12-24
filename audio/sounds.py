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
    return _soften_edges(mix * (0.3 + 0.7 * strength), sr)


def jump(sr):
    """튀어 오르는 소리: 음이 위로 미끄러지는 짧은 '뽕'."""
    t = _time(0.2, sr)
    tone = _sweep(t, 170, 520, 16) + 0.25 * _sweep(t, 340, 1040, 16)
    return _soften_edges(0.42 * tone * np.exp(-t * 20), sr)
