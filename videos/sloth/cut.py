# 동작 그림(pose/이름.png, 흰 배경)을 투명 배경으로 오려 cut/이름.webp로 만든다.
# 실행: python3 videos/sloth/cut.py [이름 …]  (Pillow, numpy, opencv 필요. 이름이 없으면 전부)
import sys
import cv2
import numpy as np
from PIL import Image
from pathlib import Path
HERE = Path(__file__).parent; (HERE / 'cut').mkdir(exist_ok=True)

def cut(name):
    photo = np.asarray(Image.open(HERE / f'pose/{name}.png').convert('RGB')).astype(float)
    # 바깥에서 이어진 흰색과, 팔과 몸 사이에 갇힌 흰 틈을 배경으로 본다. 얼굴의 크림색에는 순백이 없어서 남는다
    _, parts = cv2.connectedComponents((photo.min(2) > 236).astype('uint8')); back = parts == parts[2, 2]
    count, parts, stats, _ = cv2.connectedComponentsWithStats((photo.min(2) > 236).astype('uint8'))
    for i in range(1, count):
        if stats[i, 4] > 35 and photo[parts == i].min(1).max() > 252: back |= parts == i
    solid = cv2.morphologyEx((~back).astype('uint8'), cv2.MORPH_OPEN, np.ones((5, 5), 'uint8'))
    _, parts, stats, _ = cv2.connectedComponentsWithStats(solid); solid = (parts == 1 + np.argmax(stats[1:, 4])).astype(float)
    alpha = np.clip(cv2.GaussianBlur(cv2.erode(solid, np.ones((3, 3))), (0, 0), 1.3), 0, 1)
    # 가장자리 털에 섞인 흰색을 안쪽 털색으로 덜어낸다
    inner = cv2.erode(solid, np.ones((9, 9))); fur = cv2.GaussianBlur(photo * inner[..., None], (0, 0), 5) / np.maximum(cv2.GaussianBlur(inner, (0, 0), 5), 1e-3)[..., None]
    rgb = np.where((inner < 0.5)[..., None], np.minimum(photo, fur * 1.06), photo)
    Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype('uint8')).save(HERE / f'cut/{name}.webp', quality=93, method=6, exact=True)
    y, x = np.where(alpha > 0.5); print(f'{name:10} x {x.min()}~{x.max()}  y {y.min()}~{y.max()}')

for name in sys.argv[1:] or sorted(p.stem for p in (HERE / 'pose').glob('*.png')): cut(name)
