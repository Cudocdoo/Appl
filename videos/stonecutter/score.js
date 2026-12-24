// "백한 번째 망치질"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { blows, hops, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  // blows: [망치가 닿는 박자, 그때의 숫자]
  // hops: [바닥에 닿는 박자, 뛰는 쪽, 높이]
  return { ...frames, hops: hops.map(([beat, who, height]) => ({ frame: toFrame(beat), who, height })), blows: blows.map(([beat, count]) => ({ frame: toFrame(beat), count })), sounds: makeSounds({ story, toFrame }) };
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

  // 1) 0~4박: 한 박자에 한 번, 망치가 발걸음이 된다
  each([1, 2.75], 'kick', { gain: 0.7 });
  each([2, 3], 'kick', { gain: 0.6 });
  bass([[1, 'C2', 0.6], [2, 'C2', 0.45], [2.75, 'C2', 0.45], [3, 'G1', 0.55]]);
  knocks(1, 4, 0.55);
  shakers(0, 4, 0.5, 0.55);

  // 2) 4~8박: 베이스와 스냅이 들어온다
  each([4, 4.75, 6, 6.75], 'kick', { gain: 0.95 });
  bass([[4, 'C2', 0.7], [4.75, 'C2'], [5.5, 'E2'], [6, 'A1', 0.7], [6.75, 'A1'], [7.5, 'G1']]);
  snaps(5, 8);
  each([5, 7], 'kick', { gain: 0.55 });
  knocks(4, 8);
  shakers(4, 8, 0.5, 0.75);
  melody([[4, 'G4'], [4.75, 'A4'], [5.5, 'C5'], [6, 'A4'], [6.75, 'C5'], [7.5, 'D5']], 0.45);

  // 3) 8~11박: 망치질이 드럼 연타가 되어 백 번째까지 몰아친다
  each([8, 8.75, 9.5, 10, 10.5], 'kick', { gain: 1 });
  bass([[8, 'F1', 0.75], [8.75, 'F1', 0.65], [9.5, 'F1', 0.65], [10, 'G1', 0.75], [10.5, 'G1', 0.7], [11, 'C2', 0.8]]);
  each([9, 10.5, 10.75], 'snaps', { gain: 0.95, pan: 0.2 });
  shakers(8, 11, 0.25, 0.9);
  melody(['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'].map((p, i) => [8 + i * 0.25, p]), 0.45, 0.3);
  add(11, 'kick', { gain: 1 });

  // 4) 11~14박: 비트가 툭 끊기고 희미한 맥박만. 14박부터 두 박자는 완전한 정적
  add(11.125, 'grit', { seconds: 1.3, grains: 36, gain: 1, pan: 0.2 });
  each([12, 13], 'kick', { gain: 0.5 });
  each([12.5, 13.5], 'tick', { pitch: 'E6', gain: 0.5, pan: -0.15 });
  melody([[12, 'E4'], [13, 'D4']], 0.5, 0.55);

  // 5) 16박: 백한 번째. 큰 소리는 망치가 아니라 바위가 내고, 곧바로 비트가 돌아온다
  add(story.crack, 'strike', { gain: 0.85 });
  add(story.crack, 'split', { gain: 1.1 });
  add(16.5, 'grit', { seconds: 1, grains: 40, gain: 1.1, pan: -0.2 });
  const progression = [[16, 'C2'], [18, 'A1'], [20, 'A1'], [22, 'F1'], [23, 'G1'], [24, 'C2'], [26, 'A1'], [28, 'F1'], [30, 'G1']];
  const rootAt = (b) => progression.filter(([from]) => from <= b).at(-1)[1];
  for (let bar = 16; bar < 31; bar += 2) // 킥과 베이스가 함께 걷는다
    for (const [offset, gain] of [[0, 0.8], [0.75, 0.62], [1.5, 0.55]]) {
      if (bar + offset >= 31) continue;
      if (offset < 1) add(bar + offset, 'kick', { gain: offset ? 0.85 : 1 });
      add(bar + offset, 'low', { pitch: rootAt(bar + offset), gain });
    }
  add(23, 'low', { pitch: 'G1', gain: 0.75 });
  for (let b = 17; b < 31; b += 2) { // 스냅이 나는 홀수 박도 발걸음이 끊기지 않게 받친다
    add(b, 'kick', { gain: 0.6 });
    if (b !== 23) add(b, 'low', { pitch: rootAt(b), gain: 0.4 });
  }
  snaps(17, 31, 1.05);
  knocks(16, 30.5, 0.72);
  shakers(16.5, 20, 0.5, 0.8);

  // 6) 20~24박: 앞선 자국이 반 박자마다 한 칸씩 켜지고, 음도 한 칸씩 올라간다
  shakers(20, 24, 0.5, 0.9);
  melody([[18, 'E4'], [18.5, 'G4'], [19, 'A4'], [20, 'C4'], [20.5, 'E4'], [21, 'G4'], [21.5, 'A4'], [22, 'C5'], [22.5, 'D5'], [23, 'E5'], [23.25, 'G5'], [23.5, 'A5']], 0.58);

  // 7) 24~31박: 다 켜지는 순간 화음, 그리고 가장 풍성한 비트 두 마디. 두 쪽이 번갈아 바닥을 두드린다
  shakers(24, 31, 0.25, 0.9);
  chord(24, ['C4', 'E4', 'G4', 'C5', 'E5', 'G5'], 0.55);
  chord(26, ['A3', 'E4', 'G4', 'C5'], 0.38);
  chord(28, ['F3', 'C4', 'F4', 'A4', 'C5'], 0.48);
  chord(30, ['G3', 'D4', 'G4', 'B4'], 0.4);
  melody([[24.75, 'A5'], [25.25, 'G5'], [25.5, 'E5'], [26.25, 'D5'], [26.75, 'E5'], [27.5, 'G5'], [28.5, 'A5'], [28.75, 'G5'], [29.25, 'E5'], [29.5, 'D5'], [30.25, 'E5'], [30.5, 'G5']], 0.5);
  story.hops.forEach(([b, who, height]) => {
    for (const [name, pan, pitch] of [['left', -0.45, 'C3'], ['right', 0.45, 'E3']])
      if (who === name || who === 'both') add(b, 'knock', { pitch, gain: 0.6 + height, pan });
  });

  // 8) 31~36박: 하나씩 걷히고, 새 바위가 박자에 쿵. 엇박 나무 소리가 첫 박으로 이어 준다
  add(31, 'whoosh', { seconds: 0.55, start: 300, end: 1800, peak: 0.75, gain: 0.6 });
  each([31, 31.5, 32], 'kick', { gain: 0.7 });
  bass([[31, 'G1', 0.55], [32, 'C2', 0.6], [story.drop, 'C2', 0.85], [34, 'C2', 0.45], [35, 'G1', 0.5]]);
  shakers(31, 36, 0.5, 0.6);
  melody([[31, 'E5'], [31.25, 'D5'], [31.5, 'C5'], [31.75, 'A4'], [32, 'G4'], [32.5, 'E4'], [33, 'C4']], 0.4, 0.35);
  each([33, 34.75], 'kick', { gain: 0.9 });
  add(story.drop, 'grit', { seconds: 0.4, grains: 14, gain: 0.8 });
  add(35, 'snaps', { gain: 0.9, pan: 0.2 });
  knocks(33, 36, 0.6);
  return sounds;
}
