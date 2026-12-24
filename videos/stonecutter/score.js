// "백한 번째 망치질"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { blows, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  // blows: [망치가 닿는 박자, 그때의 숫자]
  return { ...frames, blows: blows.map(([beat, count]) => ({ frame: toFrame(beat), count })), sounds: makeSounds({ story, toFrame }) };
}

// 망치질이 드럼이 된다: 쌓일수록 악기가 늘고 → 정적 → 갈라지며 가장 풍성한 비트.
function makeSounds({ story, toFrame }) {
  const sounds = [];
  const add = (beat, kind, options = {}) => sounds.push({ frame: toFrame(beat), kind, ...options });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const bass = (notes) => notes.forEach(([b, pitch, gain = 0.6]) => add(b, 'low', { pitch, gain }));
  const melody = (notes, gain = 0.5, seconds = 0.7) => notes.forEach(([b, pitch], i) => add(b, 'pluck', { pitch, gain, seconds, pan: i % 2 ? 0.3 : -0.3 }));
  const chord = (beat, pitches, gain, seconds = 1.4) => pitches.forEach((pitch, i) =>
    add(beat, 'pluck', { pitch, gain, seconds, pan: (i / (pitches.length - 1) - 0.5) * 0.6 }));
  const snaps = (from, to, gain = 1) => { for (let b = from; b < to; b++) if (b % 2 === 1) add(b, 'snaps', { gain, pan: 0.2 }); };
  const knocks = (from, to, gain = 0.7) => { // 다른 영상과 같은 엇박 나무 소리
    for (let b = from; b < to; b++) {
      const [offset, pitch] = [[0.5, 'E5'], [0.75, 'A5'], [0.25, 'E5'], [0.75, 'A5']][b % 4];
      if (b + offset < to) add(b + offset, 'knock', { pitch, gain, pan: -0.3 });
    }
  };
  const shakers = (from, to, step, gain) => { // 엇박을 조금 세게 흔들어 몸이 들썩이게 한다
    for (let b = from; b < to; b += step) add(b, 'shaker', { gain: gain * (b % 1 === 0.5 ? 1 : 0.6), pan: 0.35 });
  };

  // 망치: 101번째도 1번째와 같은 크기. 촘촘할수록 덜 들어 올리니 작아진다
  const beats = story.blows.map(([beat]) => beat);
  beats.forEach((beat, i) => {
    const gap = i ? beat - beats[i - 1] : 1;
    add(beat, 'strike', { gain: 0.85 * Math.min(1, 0.45 + gap / 2) });
  });

  // 1) 0~4박: 망치 두 번과 발걸음. 첫 박부터 고개가 끄덕여진다
  each([0, 1.75, 2.5], 'kick', { gain: 0.75 });
  bass([[0, 'C2', 0.5], [1.75, 'C2', 0.45], [2.5, 'C2', 0.55], [3.25, 'G1', 0.5]]);
  snaps(3, 4, 0.8);
  knocks(1, 4, 0.55);
  shakers(0, 4, 0.5, 0.55);

  // 2) 4~10박: 망치질이 촘촘해지는 만큼 비트도 차오른다
  each([4, 4.75, 6, 6.75, 8, 8.75], 'kick', { gain: 0.95 });
  bass([[4, 'C2'], [4.75, 'C2'], [5.5, 'E2'], [6, 'A1'], [6.75, 'A1'], [7.5, 'G1'], [8, 'F1', 0.7], [8.75, 'F1', 0.65], [9, 'G1', 0.7], [9.5, 'G1', 0.7]]);
  snaps(5, 10);
  knocks(4, 8);
  shakers(4, 8, 0.5, 0.75);
  shakers(8, 9.75, 0.25, 0.9);
  melody([[4.5, 'G4'], [5.25, 'A4'], [6, 'C5'], [6.75, 'A4'], [7.5, 'G4']], 0.45);
  melody([[8, 'C4'], [8.25, 'D4'], [8.5, 'E4'], [8.75, 'G4'], [9, 'A4'], [9.25, 'C5'], [9.5, 'D5'], [9.75, 'E5']], 0.45, 0.3);

  // 3) 10~15박: 비트가 툭 끊기고 돌가루와 희미한 맥박만. 15박부터 두 박자는 완전한 정적
  add(10, 'grit', { seconds: 2, grains: 46, gain: 1.1, pan: 0.2 });
  each([11, 12, 13], 'kick', { gain: 0.4 });
  each([11.5, 12.5, 13.5], 'tick', { pitch: 'E6', gain: 0.45, pan: -0.15 });
  melody([[11, 'E4'], [12, 'D4']], 0.5, 1.2);

  // 4) 백한 번째: 큰 소리는 망치가 아니라 바위가 낸다. 곧바로 비트가 돌아온다
  add(story.crack, 'strike', { gain: 0.85 });
  add(story.crack, 'split', { gain: 1.1 });
  add(story.crack, 'kick', { gain: 1 });
  bass([[story.crack, 'C2', 0.9]]);
  add(story.crack + 0.5, 'grit', { seconds: 1, grains: 40, gain: 1.1, pan: -0.2 });
  each([18, 18.75], 'kick', { gain: 0.9 });
  bass([[18, 'C2', 0.65], [18.75, 'E2'], [19.5, 'G1']]);
  knocks(18, 23.25);
  snaps(19, 23);
  shakers(18, 23.25, 0.5, 0.8);

  // 5) 19~23박: 앞선 자국이 켜지며 가락이 한 칸씩 올라간다
  each([20, 20.75, 21.5, 22, 22.75], 'kick', { gain: 1 });
  bass([[20, 'A1', 0.7], [20.75, 'A1'], [21.5, 'C2'], [22, 'F1', 0.7], [22.75, 'F1']]);
  melody([[19.5, 'C4'], [20, 'E4'], [20.5, 'G4'], [20.75, 'A4'], [21.25, 'G4'], [21.5, 'A4'], [21.75, 'C5'], [22.25, 'D5'], [22.5, 'C5'], [22.75, 'E5'], [23, 'G5']], 0.55);

  // 6) 23.5~29박: "그 앞의 / 모두가 / 한 일."을 함께 짚고, 가장 풍성한 비트로
  each([23.5, 24.25, 25], 'kick', { gain: 1.05 });
  bass([[23.5, 'F1', 0.8], [24.25, 'G1', 0.8], [25, 'C2', 0.95]]);
  chord(23.5, ['F3', 'C4', 'F4', 'A4'], 0.5, 0.8);
  chord(24.25, ['G3', 'D4', 'G4', 'B4'], 0.5, 0.8);
  chord(25, ['C4', 'E4', 'G4', 'C5', 'E5'], 0.6);
  each([23.5, 25], 'snaps', { gain: 1.05, pan: 0.2 });
  each([25.75, 26, 26.75, 27.5, 28, 28.75], 'kick', { gain: 1 });
  bass([[25.75, 'C2'], [26, 'A1', 0.7], [26.75, 'A1'], [27.5, 'F1', 0.7], [28, 'G1', 0.7], [28.75, 'G1']]);
  snaps(26, 29, 1.05);
  knocks(25, 29, 0.75);
  shakers(25, 29, 0.25, 0.85);
  melody([[25.5, 'G4'], [25.75, 'A4'], [26.25, 'C5'], [26.75, 'E5'], [27.25, 'D5'], [27.5, 'C5'], [28, 'D5'], [28.5, 'G5']], 0.52);
  chord(27.5, ['F3', 'A3', 'C4'], 0.3);

  // 7) 물러났다가 새 바위가 쿵, 엇박 나무 소리가 첫 박으로 이어 준다
  add(29, 'whoosh', { seconds: 0.7, start: 300, end: 1800, peak: 0.75, gain: 0.6 });
  add(29, 'snaps', { gain: 0.9, pan: 0.2 });
  melody([[29.25, 'E5'], [29.5, 'D5'], [29.75, 'C5'], [30, 'A4'], [30.25, 'G4'], [30.5, 'E4']], 0.38, 0.3);
  shakers(29, 30.5, 0.5, 0.6);
  bass([[story.drop, 'C2', 0.8]]);
  add(story.drop, 'kick', { gain: 1 });
  add(story.drop, 'grit', { seconds: 0.4, grains: 14, gain: 0.8 });
  each([31.5], 'knock', { pitch: 'E5', gain: 0.6, pan: -0.3 });
  each([31.75], 'knock', { pitch: 'A5', gain: 0.65, pan: -0.3 });
  return sounds;
}
