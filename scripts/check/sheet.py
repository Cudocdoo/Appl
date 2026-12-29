"""다 찍은 그림을 반 박마다 작게 이어 붙여 흐름을 한눈에 본다. 결과는 out/이름/flow-N.png (한 장에 88칸).

쓰는 법: .venv/bin/python scripts/check/sheet.py 이름"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "out" / sys.argv[1]
tl = json.loads((OUT / "timeline.json").read_text()); beat = tl["framesPerBeat"]
frames = list(range(0, tl["totalFrames"], beat // 2)); COLS, W, H = 11, 170, 226

for n in range(0, len(frames), 88):
    part = frames[n:n + 88]; sheet = Image.new("RGB", (W * COLS, H * -(-len(part) // COLS)), "white"); pen = ImageDraw.Draw(sheet)
    for i, f in enumerate(part):
        im = Image.open(OUT / f"frames/{f:05d}.png").convert("RGB"); w, h = im.size
        x, y = i % COLS * W, i // COLS * H
        sheet.paste(im.crop((w // 18, h * 11 // 96, w * 17 // 18, h * 76 // 96)).resize((W, H)), (x, y)); pen.text((x + 3, y + 2), f"{f / beat:g}", fill="red")
    sheet.save(OUT / f"flow-{n // 88 + 1}.png"); print(OUT / f"flow-{n // 88 + 1}.png")
