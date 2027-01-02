// "넷플릭스는 인수전에서 졌는데, 4조 원을 받았대요"의 안무 시간표. 박자를 프레임 번호로 바꾼다. 음악은 스틸을 확인받은 뒤에 쓴다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
}
