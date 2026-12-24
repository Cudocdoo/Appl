// 이 영상만의 안무 시간표. "몇 박자"를 "몇 프레임"으로 바꾸고, 콩마다 떨어지는 때를 정한다.
// 결과는 timeline.json의 story에 담겨 그림과 소리가 함께 읽는다.
export default function score({ story, toFrame }) {
  const [from, to] = story.build;
  const falling = story.beans - 1; // 마지막 한 알은 주인공이 채운다

  // 처음엔 한 알씩 또박또박, 뒤로 갈수록 우르르. 모두 1/4박 격자 위에 떨어진다.
  const slots = [];
  for (let beat = from; beat < to; beat += 0.25) {
    const progress = (beat - from) / (to - from);
    if (progress < 0.28 && (beat * 2) % 1 !== 0) continue;
    slots.push({ beat, weight: progress < 0.5 ? 0 : (progress - 0.4) ** 1.5 });
  }
  const extra = falling - slots.length;
  const totalWeight = slots.reduce((sum, s) => sum + s.weight, 0);
  const landings = [];
  let share = 0;
  for (const slot of slots) {
    share += (slot.weight / totalWeight) * extra;
    const target = Math.round(share) + slots.indexOf(slot) + 1;
    while (landings.length < target) landings.push(toFrame(slot.beat));
  }
  return {
    landings,
    lastBean: toFrame(story.lastBean),
    sweep: story.sweep.map(toFrame),
    morph: story.morph.map(toFrame),
    minutes: story.minutes.map(toFrame),
    collapse: toFrame(story.collapse),
  };
}
