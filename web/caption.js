const FAINT = 0.16;  // 연할 때의 진하기 (1 = 완전히 진함)
const RISE = 5;      // 진해지는 데 걸리는 프레임 수
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// 자막 한 줄은 연하게 나타나고(in), 단어가 차례로 진해지고(words), 함께 사라진다(out).
export function wordOpacity(wordFrame, frame, caption, totalFrames) {
  // 원형 시계에서 "이 줄이 나타나기 시작한 때"를 0시로 놓고 센다. 그래서 끝과 처음이 이어진다.
  const since = (f) => (((f - caption.in[0]) % totalFrames) + totalFrames) % totalFrames;
  const now = since(frame);
  const ramp = ([from, to]) => smooth((now - since(from)) / (since(to) - since(from)));
  const on = smooth((now - since(wordFrame) + 1) / RISE);
  return ramp(caption.in) * (1 - ramp(caption.out)) * (FAINT + (1 - FAINT) * on);
}

async function createLine(caption, tl) {
  const line = document.createElement('div');
  line.className = `caption ${caption.style ?? ''}`;
  const spans = caption.words.map((word) => {
    const span = document.createElement('span');
    span.textContent = word.text;
    line.append(span);
    return span;
  });
  document.body.append(line);

  // 글꼴이 다 도착한 뒤에 찍어야 첫 장만 다른 글꼴로 나오는 사고가 없다.
  const faces = await document.fonts.load(tl.font === 'pretendard' ? '600 50px "Pretendard"' : '500 46px "Noto Sans KR"', line.textContent);
  if (faces.length === 0) throw new Error('자막 글꼴을 불러오지 못했어요. npm install을 해주세요.');
  if (line.scrollWidth > tl.width * 0.8) throw new Error('자막이 너무 길어요. 한 줄에 들어가게 줄여주세요.');

  return (frame) => caption.words.forEach((word, i) => {
    spans[i].style.opacity = wordOpacity(word.frame, frame, caption, tl.totalFrames);
  });
}

export async function createCaptions(tl) {
  if (tl.font) document.body.classList.add(tl.font);
  const lines = await Promise.all(tl.captions.map((caption) => createLine(caption, tl)));
  return (frame) => lines.forEach((show) => show(frame));
}
