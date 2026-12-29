// "중고로 팔 때, 10만 원이라고 쓰시죠?"의 안무 시간표. 박자를 프레임 번호로 바꾼다.
// 음악(짧게 끊어 치는 오르간)은 스틸을 확인받은 뒤에 넣는다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
}
