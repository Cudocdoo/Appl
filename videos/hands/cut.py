# 까딱늘보의 몸 그림을 몸통과 두 팔로 나눈다(torso.png, arm-left.png, arm-right.png). 철판 장면에 쓰는 한 팔(arm-cook.png)은 어깨 쪽을 흐리게 지운다. 팔을 따로 움직이려고 오린다.
# 실행: python videos/hands/cut.py  (Pillow, numpy 필요)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
HERE = Path(__file__).parent
body = np.asarray(Image.open(HERE.parent / 'sloth/img/body.png').convert('RGBA')).astype(float)
# 팔과 배 사이의 접힌 선. 몸통은 이 선의 안쪽, 팔은 바깥쪽이다
LEFT = [(412, 380), (400, 425), (376, 455), (357, 500), (346, 550), (328, 600), (317, 650), (311, 700), (314, 745), (322, 1024)]
RIGHT = [(595, 380), (607, 425), (626, 462), (639, 520), (657, 570), (681, 612), (690, 660), (692, 720), (696, 770), (697, 1024)]
def mask(points, blur=2.0):
    m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).polygon(points, fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(float) / 255
def save(name, m, box=None):
    out = body.copy(); out[..., 3] *= m; Image.fromarray(out.clip(0, 255).astype('uint8')).crop(box or (0, 0, 1024, 1024)).save(HERE / f'img/{name}.png')
grow = lambda pts, d: [(x + d, y) for x, y in pts]                                # 팔은 접힌 그늘까지 조금 넉넉히 가져간다
save('torso', mask(grow(LEFT, -7) + grow(RIGHT, 7)[::-1]))                         # 몸통도 조금 넉넉히. 사이가 벌어지면 흰 줄이 보인다
wrist = lambda y: np.clip((y + 12 - np.arange(1024)) / 24, 0, 1)[:, None]                # 발톱은 장갑 안에 있으므로 손목에서 끊는다
save('arm-left', wrist(762) * mask([(0, 0)] + grow(LEFT, 2) + [(0, 1024)]), (180, 400, 436, 912))
save('arm-right', wrist(788) * mask([(1024, 0)] + grow(RIGHT, -2) + [(1024, 1024)]), (580, 400, 836, 912))
arm = np.asarray(Image.open(HERE / 'img/arm-right.png')).astype(float); arm[..., 3] *= np.clip((np.arange(512) - 40) / 130, 0, 1)[:, None] ** 1.5
Image.fromarray(arm.clip(0, 255).astype('uint8')).save(HERE / 'img/arm-cook.png')
