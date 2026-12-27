// "50% 더 주기, 35% 깎아 주기"의 안무 시간표. 박자를 프레임 번호로 바꾼다.
// 음악(북 두 개의 대결)은 스틸을 확인받은 뒤 sounds로 더한다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
}
