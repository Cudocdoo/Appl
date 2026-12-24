// "생각하는 팔"의 안무 시간표. 박자를 프레임 번호로 바꾼다. (소리는 스틸을 확인받은 뒤에 더한다)
export default function score({ story, toFrame }) {
  const { stage, ...rest } = story;
  return {
    ...Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)])),
    // stage: [옮기기 시작, 도착, 화면 높이(px, 양수면 아래로)]. 물체와 자막이 늘 화면 가운데에 오게 한다
    stage: stage.map(([a, b, level]) => ({ from: toFrame(a), to: toFrame(b), level })),
  };
}
