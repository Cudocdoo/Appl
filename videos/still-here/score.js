// "환불하려던 그 옷, 아직 집에 있죠?"의 안무 시간표. 박자를 프레임 번호로 바꾼다. 소리는 스틸을 확인받은 뒤 넣는다.
export default function score({ story, toFrame }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.open)]], lufs: -14.8, sounds: [] };
}
