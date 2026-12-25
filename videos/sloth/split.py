"""나무늘보 그림을 머리와 몸으로 나눈다. 머리만 움직여도 몸이 그대로 있게 하려고 쓴다.
한 번만 실행하면 되는 도구: python videos/sloth/split.py (opencv-python, scipy 필요)"""
from pathlib import Path
import cv2, numpy as np
from scipy.interpolate import PchipInterpolator as Line
D = Path(__file__).parent / "img"
read = lambda n: cv2.imread(str(D / f"{n}.png"), -1).astype(np.float32)
X, Y = np.meshgrid(np.arange(1024, dtype=np.float32), np.arange(1024, dtype=np.float32))
open_, closed = read("sleepy"), read("sleepy-closed")

# 머리와 몸의 경계: 턱 털 아래의 어두운 골을 따라간다
edge = Line([0, 320, 346, 365, 385, 420, 470, 510, 560, 600, 630, 652, 668, 680, 700, 1023], [424, 426, 433, 450, 460, 468, 473, 474, 468, 459, 446, 432, 419, 408, 406, 406])(X[0])
line = np.tile(edge.astype(np.float32), (1024, 1))
rough = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (1024, 1024)).astype(np.float32), (0, 0), 2.6)
rough *= 1.0 / rough.std()                                        # 털끝처럼 조금 들쭉날쭉하게
above = np.clip((line + 2 + rough - Y) / 5 + 0.5, 0, 1)
for name, picture in (("head", open_), ("head-closed", closed)):
    out = picture.copy(); out[:, :, 3] *= above
    cv2.imwrite(str(D / f"{name}.png"), out.clip(0, 255).astype(np.uint8))

# 몸: 골의 그늘 아래에서부터 털을 거울처럼 위로 이어 그려, 머리가 비켜도 빈 곳이 없게 한다
turn = line + 18
src = np.where(Y < turn, 2 * turn - Y, Y).astype(np.float32)
pre = open_.copy(); pre[:, :, :3] *= pre[:, :, 3:] / 255
up = np.maximum(turn - Y, 0)                                       # 위로 갈수록 바깥 털을 가져와 어깨 털이 목 쪽으로 모인다
out_ = np.clip((520 - X) / 110, 0, 1) * -1.1 + np.clip((X - 530) / 80, 0, 1) * 0.9
grown = cv2.remap(pre, (X + out_ * up).astype(np.float32), src, cv2.INTER_LINEAR)
solid = np.maximum(grown[:, :, 3:], 1); grown[:, :, :3] = grown[:, :, :3] / solid * 255
top = Line([0, 300, 320, 340, 372, 410, 460, 520, 570, 610, 640, 665, 685, 702, 714, 1023], [900, 459, 446, 436, 423, 414, 408, 406, 407, 411, 416, 422, 430, 440, 449, 900])(X[0])
soft = np.clip((Y - top[None]) / 3 + 0.5, 0, 1)                   # 어깨선을 목 쪽으로 둥글게 잇는다
grown[:, :, 3] = 255 * soft
inside = np.clip((X - 326) / 12, 0, 1) * np.clip((716 - X) / 12, 0, 1) * (Y < turn)
body = open_.copy(); body[:, :, 3] *= np.where(Y < line - 4, 0, 1)
a, b = body[:, :, 3:] / 255, grown[:, :, 3:] / 255; m = inside[:, :, None]
alpha = a * (1 - m) + b * m
alpha *= np.where((X > 600) & (X < 714), soft, 1)[:, :, None]     # 오른쪽 어깨 윗선을 둥글게 다듬는다
color = (body[:, :, :3] * a * (1 - m) + grown[:, :, :3] * b * m) / np.maximum(alpha, 1e-3)
body = np.concatenate([color, alpha * 255], 2)
cv2.imwrite(str(D / "body.png"), body.clip(0, 255).astype(np.uint8))
