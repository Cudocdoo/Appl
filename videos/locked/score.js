// "허리케인이 오던 날" 편의 안무 시간표. 박자를 프레임 번호로 바꾼다. 음악(스틸팬 그루브)은 스틸을 확인받은 뒤에 넣는다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
}
