# 요리사 그림을 만든다. 실행: python3 videos/hands/cut.py  (Pillow, numpy, opencv 필요)
#   cook-body.png: 사용자가 준 videos/sloth/pose/work.png에서 배경과 두 팔을 지우고, 팔에 가렸던 배를 옆의 털로 채운 몸
#   cook-left.png, cook-right.png: 같은 그림의 두 팔. 빵을 들 때 따로 움직인다
#   arm-cook.png: 철판 장면의 한 팔. 어깨 쪽을 흐리게 지운다 (videos/sloth/img/body.png)
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
HERE = Path(__file__).parent
SIZE = 1024
def mask(points, blur=1.0):
    m = Image.new('L', (SIZE, SIZE)); ImageDraw.Draw(m).polygon(points, fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(float) / 255
def save(name, rgb, a): Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype('uint8')).save(HERE / f'img/{name}.png')

# ── 흰 배경 지우기 ── 바깥에서 이어진 흰색만 지운다. 가장자리 털에 섞인 흰색도 덜어낸다
photo = np.asarray(Image.open(HERE.parent / 'sloth/pose/work.png').convert('RGB')).astype(float)
near = (photo.min(2) > 236).astype('uint8'); _, parts = cv2.connectedComponents(near); outside = parts == parts[2, 2]
solid = cv2.morphologyEx((~outside).astype('uint8'), cv2.MORPH_OPEN, np.ones((5, 5), 'uint8'))
count, parts, stats, _ = cv2.connectedComponentsWithStats(solid); solid = (parts == 1 + np.argmax(stats[1:, 4])).astype(float)
alpha = np.clip(cv2.GaussianBlur(cv2.erode(solid, np.ones((3, 3))), (0, 0), 1.3), 0, 1)
inner = cv2.erode(solid, np.ones((9, 9))); near_in = cv2.GaussianBlur(photo * inner[..., None], (0, 0), 5) / np.maximum(cv2.GaussianBlur(inner, (0, 0), 5), 1e-3)[..., None]
rgb = np.where((inner < 0.5)[..., None], np.minimum(photo, near_in * 1.06), photo)

# ── 두 팔 ── 겨드랑이 → 팔뚝 안쪽 → 발톱 셋 → 바깥
LEFT = [(346, 424), (382, 452), (377, 472), (365, 510), (357, 537), (343, 575), (355, 594), (363, 614), (365, 634), (377, 652), (386, 673), (383, 681), (374, 679), (352, 655), (340, 645), (352, 665), (369, 690), (367, 700), (357, 699), (330, 678), (320, 670), (330, 688), (342, 703), (340, 711), (328, 707), (300, 694), (180, 720), (180, 424)]
RIGHT = [(676, 424), (640, 452), (643, 474), (653, 502), (660, 535), (671, 578), (655, 592), (645, 612), (646, 634), (633, 656), (626, 675), (630, 683), (640, 681), (664, 660), (676, 648), (660, 667), (642, 692), (645, 702), (655, 701), (684, 680), (698, 668), (684, 684), (669, 705), (672, 712), (685, 710), (712, 694), (840, 720), (840, 424)]
arms = [mask(LEFT), mask(RIGHT)]
for name, m in zip(('cook-left', 'cook-right'), arms): save(name, rgb, alpha * m)

# ── 몸 ── 팔이 있던 자리의 배는 안쪽 털을 거울처럼 비춰 채우고, 가장자리로 갈수록 그늘을 준다
BELLY = [(382, 440), (377, 472), (365, 510), (357, 537), (343, 575), (330, 620), (320, 665), (316, 700), (318, 730), (708, 730), (709, 700), (703, 665), (690, 620), (672, 577), (660, 535), (652, 500), (643, 474), (640, 440)]
X = np.tile(np.arange(SIZE), (SIZE, 1)); source = np.where(X < 392, 784 - X, np.where(X > 625, 1250 - X, X)); row = np.arange(SIZE)[:, None]
belly = mask(BELLY, 1.6); depth = cv2.distanceTransform((belly > 0.5).astype('uint8'), cv2.DIST_L2, 5); fill = rgb[row, source] * (0.74 + 0.26 * np.clip(depth / 46, 0, 1) ** 0.6)[..., None]
gone = np.clip(cv2.GaussianBlur(cv2.dilate(np.maximum(*arms), np.ones((9, 9))), (0, 0), 2.5) * 1.15, 0, 1) * np.clip((row - 455) / 40, 0, 1)   # 어깨 위쪽은 그대로 둔다
save('cook-body', rgb * (1 - gone[..., None]) + fill * gone[..., None], alpha * (1 - gone) + belly * gone)

# ── 철판의 한 팔 ──
old = np.asarray(Image.open(HERE.parent / 'sloth/img/body.png').convert('RGBA')).astype(float)
edge = [(593, 380), (605, 425), (624, 462), (637, 520), (655, 570), (679, 612), (688, 660), (690, 720), (694, 770), (695, 1024), (1024, 1024), (1024, 0)]
old[..., 3] *= mask(edge, 2.0) * np.clip((np.arange(SIZE) - 440) / 130, 0, 1)[:, None] ** 1.5
Image.fromarray(old.clip(0, 255).astype('uint8')).crop((580, 400, 836, 912)).save(HERE / 'img/arm-cook.png')
