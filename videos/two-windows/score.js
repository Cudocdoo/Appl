// "볼보는 중국 차일까요, 스웨덴 차일까요?"의 안무 시간표. 박자를 프레임 번호로 바꾼다.
// 음악(역동적인 드럼, 높은 북과 낮은 북의 문답)은 스틸을 확인받은 뒤 얹는다.
export default function score({ story, toFrame }) {
  return Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
}
