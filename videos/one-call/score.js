// "전화 한 통"의 안무 시간표. 박자를 프레임 번호로 바꾼다. (소리는 스틸을 확인받은 뒤에 더한다)
export default function score({ story, toFrame }) {
  const { hops, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  // hops: [바닥에 닿는 박자, 뛰는 물체, 높이]
  return { ...frames, hops: hops.map(([beat, who, height]) => ({ frame: toFrame(beat), who, height })) };
}
