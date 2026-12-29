"""까딱늘보에게 니트를 입힌다: 동작 그림의 몸통과 팔을 겨자색 뜨개로 다시 칠해 img/worn-이름.webp로 만든다.
.venv/bin/pip install pillow 뒤 .venv/bin/python videos/still-here/dress.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

HERE = Path(__file__).parent
K, OX, OY = 1.1278, 150, 350                      # 밑그림을 그린 모눈의 배율과 시작점
LOW = {'side': 911, 'walk-a': 906, 'look': 904, 'push': 906, 'sleep': 907}   # videos/sloth/actor.js의 발끝 높이. 900에 맞춰 둔다
# 이름: (니트의 테두리, [빼낼 손])
SHAPES = {
    'sleep': ([(148, 62), (180, 82), (215, 100), (260, 113), (310, 122), (370, 124), (415, 112), (445, 92), (465, 72), (570, 90), (570, 285), (528, 312), (490, 294), (470, 280), (448, 292), (438, 322), (400, 352), (350, 368), (305, 362), (300, 330), (262, 296), (218, 350), (130, 345), (78, 330), (50, 300), (50, 60)], []),
    'push': ([(146, 68), (180, 84), (213, 97), (273, 109), (320, 113), (363, 109), (423, 93), (450, 68), (570, 100), (562, 160), (548, 240), (470, 236), (476, 300), (455, 345), (400, 385), (330, 407), (270, 405), (200, 385), (140, 352), (90, 330), (90, 90)], [[(284, 192), (298, 186), (318, 204), (352, 220), (350, 232), (336, 240), (327, 266), (312, 262), (276, 246), (263, 238), (268, 226), (278, 212)]]),
    'look': ([(168, 86), (195, 97), (226, 107), (306, 116), (386, 106), (440, 90), (483, 58), (620, 60), (620, 368), (486, 376), (480, 345), (440, 385), (380, 408), (300, 413), (230, 405), (180, 385), (145, 345), (145, 268), (40, 280), (40, 70)], [[(126, 144), (142, 131), (186, 128), (191, 138), (185, 148), (201, 151), (201, 166), (196, 178), (166, 192), (146, 188), (130, 170)]]),
    'side': ([(176, 60), (235, 90), (275, 102), (330, 110), (390, 110), (430, 97), (449, 82), (462, 72), (570, 60), (570, 325), (520, 340), (478, 338), (464, 330), (445, 365), (405, 392), (345, 408), (300, 402), (248, 375), (240, 392), (165, 402), (120, 385), (80, 350), (80, 60)], []),
    'walk-a': ([(171, 58), (238, 92), (273, 102), (333, 110), (383, 107), (428, 95), (443, 82), (456, 72), (610, 200), (600, 284), (572, 300), (538, 334), (475, 270), (470, 325), (453, 348), (420, 385), (360, 408), (300, 408), (250, 392), (200, 362), (165, 343), (148, 352), (130, 374), (55, 370), (10, 340), (10, 60)], []),
}

for name, (outline, hands) in SHAPES.items():
    art = np.asarray(Image.open(HERE / f'../sloth/cut/{name}.webp').convert('RGBA')).astype(float)
    big = Image.new('L', (4096, 4096)); pen = ImageDraw.Draw(big); at = lambda pts: [((OX + x * K) * 4, (OY + y * K) * 4) for x, y in pts]
    pen.polygon(at(outline), fill=255)
    soft = lambda: gaussian_filter(np.asarray(big.resize((1024, 1024), Image.LANCZOS)) / 255, 1.2)
    whole = soft()                                 # 고무단은 테두리에만 두고 손 둘레에는 두지 않는다
    for hand in hands: pen.polygon(at(hand), fill=0)
    mask = soft()
    alpha = art[..., 3] / 255; inside = (mask > 0.5) & (alpha > 0.5)
    light = art[..., :3] @ [0.3, 0.59, 0.11]; w = inside + 1e-4; blur = lambda s: gaussian_filter(light * w, s) / gaussian_filter(w, s)
    shade = np.clip((light / blur(5)) ** 0.35 * (blur(5) / blur(75)) ** 1.25, 0.35, 1.25)      # 몸의 그늘은 남기고 털결은 줄인다
    # 뜨개 무늬: V자 코. 고무단은 세로줄
    yy, xx = np.mgrid[0:1024, 0:1024]; c = 15; u = (xx % c) / c - 0.5; stitch = np.cos(((yy + np.abs(u) * c * 1.5) / 11) * 2 * np.pi) * 0.09 - 0.13 * np.exp(-(((np.abs(u) - 0.5) / 0.1) ** 2)) - 0.06 * np.exp(-((u / 0.08) ** 2))
    edge = distance_transform_edt(~((alpha > 0.5) & (whole <= 0.5)) | (alpha <= 0.5)); trim = np.clip((23 - edge) / 2.5, 0, 1) * inside   # 목, 소매, 밑단
    rib = np.cos(xx / 9 * 2 * np.pi) * 0.09
    wool = np.array([232, 176, 52.]) * (1 - trim[..., None]) + np.array([203, 144, 30.]) * trim[..., None]
    knit = wool * (shade * (1 + stitch * (1 - trim) + rib * trim) * (1 - 0.18 * np.exp(-((edge - 24) / 3) ** 2)))[..., None]
    out = art.copy(); out[..., :3] = art[..., :3] * (1 - mask[..., None]) + np.clip(knit, 0, 255) * mask[..., None]
    out = np.roll(out, 900 - LOW[name], axis=0)
    Image.fromarray(out.round().astype('uint8'), 'RGBA').save(HERE / f'img/worn-{name}.webp', quality=92, method=6)
