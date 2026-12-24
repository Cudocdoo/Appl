// "백한 번째 망치질"의 안무 시간표. 박자를 프레임 번호로 바꾼다.
// 소리는 스틸을 확인받은 뒤에 sounds 목록으로 더한다.
export default function score({ story, toFrame }) {
  const { blows, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  // blows: [망치가 닿는 박자, 그때의 숫자]
  return { ...frames, blows: blows.map(([beat, count]) => ({ frame: toFrame(beat), count })) };
}
