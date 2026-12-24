// "다섯 박자"의 안무 시간표. 지금은 박자를 프레임으로 바꾸기만 하고, 소리는 스틸 확인 뒤에 넣는다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
}
