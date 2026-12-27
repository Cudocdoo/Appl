# 직원 나무늘보 그림을 만든다: 헤드폰 없는 머리(face.png)와 회색 헤드폰(phones.png).
# 헤드폰 없는 그림(sloth-bob/open.png)의 머리에, 무표정한 얼굴(sloth/img/head.png)의 눈과 입을 옮긴다. 두 그림은 자리가 같다.
# 실행: python videos/no-walls/cut.py  (Pillow, numpy, scipy 필요)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
from scipy.ndimage import gaussian_filter, label
HERE = Path(__file__).parent; ROOT = HERE.parent
load = lambda p: np.asarray(Image.open(ROOT / p).convert('RGBA')).astype(float)
bare, dull = load('sloth-bob/open.png'), load('sloth/img/head.png')

def oval(box, blur):
    m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).ellipse(box, fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(float)[..., None] / 255

FACE = (318, 218, 590, 452)                              # 눈, 코, 입, 볼이 들어가는 타원
k = oval(FACE, 9)
face = bare.copy(); face[..., :3] = bare[..., :3] * (1 - k) + dull[..., :3] * k
inside = dull[..., 3:] / 255                              # 머리의 아래쪽 경계는 무표정한 머리 그림을 따른다
rows = np.arange(1024)[:, None, None]
low = np.clip((rows - 400) / 20, 0, 1)
face[..., 3:] = bare[..., 3:] * (1 - low) + np.minimum(bare[..., 3:], inside * 255) * low
Image.fromarray(face.clip(0, 255).astype('uint8')).save(HERE / 'img/face.png')

# 헤드폰: 두 그림이 다른 곳. 얼굴 타원은 뺀다
gap = np.abs(dull[..., :3] - bare[..., :3]).max(-1) + 255 * (np.abs(dull[..., 3] - bare[..., 3]) > 60)
gap[(dull[..., 3] < 8)] = 0
mask = gaussian_filter((gap > 42).astype(float), 2.2); mask = np.clip((mask - 0.42) / 0.25, 0, 1) * (1 - np.clip(oval((300, 205, 608, 520), 5)[..., 0] * 1.3, 0, 1)); mask[404:] = 0
piece, _ = label(mask > 0.3); big = np.bincount(piece.ravel()); mask = mask * (gaussian_filter(np.isin(piece, [i for i, n in enumerate(big) if i and n > 2500]).astype(float), 1.2) > 0.2)   # 부스러기는 버린다
light = dull[..., :3] @ [0.3, 0.59, 0.11]; sat = dull[..., :3].max(-1) - dull[..., :3].min(-1)
grey = np.stack([light * 0.86, light * 0.93, light * 1.0], -1); s = np.clip((sat - 60) / 50, 0, 1)[..., None]
out = np.concatenate([dull[..., :3] * (1 - s) + grey * s, (mask * dull[..., 3])[..., None]], -1)
Image.fromarray(out.clip(0, 255).astype('uint8')).save(HERE / 'img/phones.png')
