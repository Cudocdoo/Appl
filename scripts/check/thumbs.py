"""썸네일 후보를 나란히 붙이고, 인스타 프로필에서 잘려 작게 보이는 모습도 아래에 붙인다.
쓰는 법: .venv/bin/python scripts/check/thumbs.py 이름  → out/이름/thumbs.png"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont

out = os.path.join(os.path.dirname(__file__), '../../out', sys.argv[1])
files = sorted(glob.glob(f'{out}/thumb-?.png'))
if not files: sys.exit('썸네일이 없어요. 먼저 npm run thumb -- 이름')
sheet = Image.new('RGB', (25 + 625 * len(files), 1440), '#d9d9d9')
draw, font = ImageDraw.Draw(sheet), ImageFont.load_default(56)
for i, f in enumerate(files):
    im, x = Image.open(f).convert('RGB'), 25 + i * 625
    draw.text((x + 281, 8), f[-5].upper(), fill='#222', font=font)
    sheet.paste(im.resize((600, 1067), Image.LANCZOS), (x, 80))
    sheet.paste(im.crop((0, 240, 1080, 1680)).resize((189, 252), Image.LANCZOS), (x + 205, 1168))  # 프로필은 가운데 3:4만 보인다
sheet.save(f'{out}/thumbs.png')
print(f'out/{sys.argv[1]}/thumbs.png')
