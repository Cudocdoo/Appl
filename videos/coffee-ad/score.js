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
    sounds: makeSounds({ story, toFrame, slots, landings }),
    landings,
    lastBean: toFrame(story.lastBean),
    sweep: story.sweep.map(toFrame),
    morph: story.morph.map(toFrame),
    minutes: story.minutes.map(toFrame),
    collapse: toFrame(story.collapse),
  };
}

// 도레미솔라(5음 음계)만 쓰면 어떤 음이 겹쳐도 어울린다.
const SCALE = ['C', 'D', 'E', 'G', 'A'];
const note = (step, octave = 4) => `${SCALE[step % 5]}${octave + Math.floor(step / 5)}`;

function makeSounds({ story, toFrame, slots, landings }) {
  const sounds = [];
  const add = (beat, kind, options = {}) => sounds.push({ frame: toFrame(beat), kind, ...options });
  const chord = (beat, pitches, gain) => pitches.forEach((pitch, i) =>
    add(beat, 'pluck', { pitch, gain, seconds: 1.4, pan: (i / (pitches.length - 1) - 0.5) * 0.6 }));
  const groove = (from, to, bass) => {
    for (const [beat, pitch] of bass) add(beat, 'low', { pitch, gain: 0.55 });
    for (let b = Math.ceil(from); b < to; b++) {
      if (b % 2 === 1) add(b, 'snaps', { gain: 0.95, pan: 0.2 });
      const [offset, pitch] = [[0.5, 'E5'], [0.75, 'A5'], [0.25, 'E5'], [0.75, 'A5']][b % 4];
      if (b + offset < to) add(b + offset, 'knock', { pitch, gain: 0.7, pan: -0.3 });
    }
  };

  // 1) 한 알: 거의 비워두고 콩 소리만. 화면 밖으로 떠날 때 바람 소리
  add(1, 'low', { pitch: 'C2', gain: 0.45 });
  add(2.5, 'low', { pitch: 'C2', gain: 0.35 });
  add(3, 'snaps', { gain: 0.9, pan: 0.2 });
  add(4.5, 'whoosh', { seconds: 0.8, start: 500, end: 4500, peak: 0.25, gain: 0.8 });
  add(5, 'snaps', { gain: 0.9, pan: 0.2 });
  add(6, 'knock', { pitch: 'E5', gain: 0.6, pan: -0.3 });
  add(6.5, 'knock', { pitch: 'A5', gain: 0.7, pan: -0.3 });

  // 2) 쌓기: 쌓일수록 음이 높아지고, 한꺼번에 많이 떨어질수록 달칵 소리가 늘어난다
  slots.forEach(({ beat }, i) => {
    const count = landings.filter((f) => f === toFrame(beat)).length;
    const pan = ((i * 7) % 5 - 2) * 0.15;
    add(beat, 'pluck', { pitch: note(Math.floor((i / slots.length) * 13)), gain: 0.55 + 0.03 * count, pan });
    for (let k = 0; k < Math.min(count, 4); k++) add(beat, 'clack', { gain: 0.35, pan: (k - 1.5) * 0.3 });
  });
  groove(8, 13.75, [[8, 'C2'], [8.75, 'C2'], [10.5, 'A1'], [11.5, 'A1'], [12, 'F1'], [12.75, 'F1'], [13.5, 'G1']]);

  // 3) 정적 → 마지막 한 알이 꽂히며 화음
  add(story.lastBean, 'low', { pitch: 'C2', gain: 0.9 });
  add(story.lastBean, 'clack', { gain: 1 });
  add(story.lastBean, 'knock', { pitch: 'C5', gain: 1.1 });
  chord(story.lastBean, ['C4', 'E4', 'G4', 'D5', 'G5'], 0.6);

  // 4) 완성된 잔: 그루브가 가장 풍성한 구간
  groove(16, 20, [[16.75, 'C2'], [17.5, 'E2'], [18, 'A1'], [18.75, 'A1'], [19.5, 'G1']]);
  add(16, 'whoosh', { seconds: 1.5, start: 2500, end: 7000, peak: 0.5, gain: 0.3 });
  [[17, 'E5'], [17.25, 'G5'], [18, 'C6'], [18.75, 'A5'], [19.5, 'G5']].forEach(([b, pitch]) =>
    add(b, 'pluck', { pitch, gain: 0.45 }));

  // 5) 변신: 바람을 타고 음이 굴러 올라간다
  add(20, 'whoosh', { seconds: 1, start: 300, end: 5000, peak: 0.55, gain: 1.1 });
  for (let i = 0; i < 12; i++) add(20 + i * 0.125, 'pluck', { pitch: note(i), gain: 0.32, pan: (i % 2 ? 0.4 : -0.4) });
  add(21.75, 'low', { pitch: 'F1', gain: 0.7 });
  chord(21.75, ['F4', 'A4', 'C5', 'G5'], 0.4);

  // 6) 시계: 똑딱. 1분이 지날 때마다 한 음씩 올라간다
  for (let b = 22; b < 26.5; b += 0.5) add(b, 'tick', { pitch: b % 1 ? 'E6' : 'A6', gain: 0.8, pan: b % 1 ? 0.15 : -0.15 });
  story.minutes.forEach((b, i) => add(b, 'pluck', { pitch: ['G4', 'A4', 'C5', 'D5', 'G5'][i], gain: 0.8 }));
  add(23, 'low', { pitch: 'G1', gain: 0.5 });
  add(24.5, 'low', { pitch: 'C2', gain: 0.7 });
  chord(24.5, ['C4', 'E4', 'C5'], 0.4);

  // 7) 무너짐: 음이 쏟아져 내려가고 다시 정적
  add(story.collapse, 'whoosh', { seconds: 0.55, start: 3500, end: 300, peak: 0.2, gain: 1 });
  for (let i = 0; i < 6; i++) {
    add(story.collapse + i * 0.125, 'pluck', { pitch: note(11 - 2 * i), gain: 0.4, seconds: 0.2 });
    add(story.collapse + i * 0.125, 'clack', { gain: 0.4, pan: (i % 2 ? 0.4 : -0.4) });
  }

  // 8) 이름 카드: 한 알이 착지하며 첫 화음으로 돌아오고, 마지막 점프 전에 비운다
  add(28, 'low', { pitch: 'C2', gain: 0.9 });
  chord(28, ['C4', 'E4', 'G4', 'D5'], 0.6);
  groove(28.75, 33.5, [[28.75, 'C2'], [30.5, 'A1'], [31.5, 'G1'], [32, 'F1'], [32.75, 'G1']]);
  [[29.5, 'G4'], [30.5, 'A4'], [31, 'C5'], [32, 'E5']].forEach(([b, pitch]) => add(b, 'pluck', { pitch, gain: 0.5 }));
  add(34.5, 'whoosh', { seconds: 0.7, start: 600, end: 4000, peak: 0.3, gain: 0.5 });
  return sounds;
}
