# 차에 탄 까딱늘보의 머리(img/head.png). videos/hands/img/cook-body.png에서 머리만 오린다.
# 실행: python3 videos/gas/cut.py  (Pillow, numpy 필요)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
HERE = Path(__file__).parent
body = np.asarray(Image.open(HERE.parent / 'hands/img/cook-body.png')).astype(float)
m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).ellipse((306, 130, 719, 468), fill=255)
body[..., 3] *= np.asarray(m.filter(ImageFilter.GaussianBlur(1.5))).astype(float) / 255
Image.fromarray(body.clip(0, 255).astype('uint8')).crop((300, 110, 726, 480)).save(HERE / 'img/head.png')
