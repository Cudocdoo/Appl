// 자막: 처음엔 모든 단어가 연하게 보이고, 정해진 순간마다 한 단어씩 진해진다.
const FAINT = 0.16;  // 연할 때의 진하기 (1 = 완전히 진함)
const RISE = 5;      // 진해지는 데 걸리는 프레임 수
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function wordOpacity(wordFrame, frame, caption, totalFrames) {
  const f = ((frame % totalFrames) + totalFrames) % totalFrames;
  const on = smooth((f - wordFrame + 1) / RISE);
  // 끝에서는 다시 연해져서 첫 장면과 똑같아진다 → 매끄러운 반복
  const off = smooth((f - caption.fadeStart) / (caption.fadeEnd - caption.fadeStart));
  return FAINT + (1 - FAINT) * on * (1 - off);
}

export async function createCaption(tl) {
  if (!tl.caption) return () => {};
  const line = document.createElement('div');
  line.className = 'caption';
  const spans = tl.caption.words.map((word) => {
    const span = document.createElement('span');
    span.textContent = word.text;
    line.append(span);
    return span;
  });
  document.body.append(line);

  // 글꼴이 다 도착한 뒤에 찍어야 첫 장만 다른 글꼴로 나오는 사고가 없다.
  const text = tl.caption.words.map((w) => w.text).join('');
  const faces = await document.fonts.load('500 46px "Noto Sans KR"', text);
  if (faces.length === 0) throw new Error('자막 글꼴을 불러오지 못했어요. npm install을 해주세요.');
  if (line.scrollWidth > tl.width * 0.8) throw new Error('자막이 너무 길어요. 한 줄에 들어가게 줄여주세요.');

  return (frame) => tl.caption.words.forEach((word, i) => {
    spans[i].style.opacity = wordOpacity(word.frame, frame, tl.caption, tl.totalFrames);
  });
}
