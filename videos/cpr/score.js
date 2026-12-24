// "당신이 심장입니다"의 안무 시간표. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { pulses, presses, stage, notes, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  const [first, last] = presses;
  return {
    ...frames,
    // pulses: [심장이 스스로 뛰는 박자, 세기]
    pulses: pulses.map(([beat, power]) => ({ frame: toFrame(beat), power })),
    // presses: 첫 압박부터 마지막 압박까지, 반드시 정박에 한 번씩(분당 112.5회)
    presses: Array.from({ length: last - first + 1 }, (_, i) => toFrame(first + i)),
    // stage: [옮기기 시작, 도착, 바닥이 놓이는 화면 높이(px)]
    stage: stage.map(([a, b, level]) => ({ from: toFrame(a), to: toFrame(b), level })),
    notes: notes.map(([a, b, ...lines]) => ({ from: toFrame(a), to: toFrame(b), lines })),
  };
}
