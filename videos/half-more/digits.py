"""숫자 네 글자(0, 3, 5, %)의 윤곽을 Pretendard에서 뽑아 digits.json에 적는다. 글꼴이 바뀔 때만 다시 쓴다: pip install fonttools"""
import json
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

font = TTFont("node_modules/pretendard/dist/public/static/alternative/Pretendard-ExtraBold.ttf")
glyphs, names, em = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
out = {}
for c in "035%":
    pen = DecomposingRecordingPen(glyphs); glyphs[names[ord(c)]].draw(pen); steps = []
    for kind, points in pen.value:
        if kind == "moveTo": steps.append(["M", *points[0]])
        elif kind == "lineTo": steps.append(["L", *points[0]])
        elif kind == "qCurveTo":                       # 점 사이의 숨은 점을 채워 곡선 하나씩으로 나눈다
            for i, p in enumerate(points[:-1]):
                end = points[-1] if i == len(points) - 2 else [(p[0] + points[i + 1][0]) / 2, (p[1] + points[i + 1][1]) / 2]
                steps.append(["Q", *p, *end])
    out[c] = {"width": glyphs[names[ord(c)]].width / em, "path": [[s[0], *[round(v / em, 4) for v in s[1:]]] for s in steps]}
json.dump(out, open("videos/half-more/digits.json", "w"), separators=(",", ":"))
