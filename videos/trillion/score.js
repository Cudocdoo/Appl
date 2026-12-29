// "1조를 하루 100만 원씩 쓰면?"의 안무 시간표. 박자를 프레임 번호로 바꾼다. 소리는 스틸을 확인받은 뒤 넣는다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
}
