// "백한 번째 망치질"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { blows, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  // blows: [망치가 닿는 박자, 그때의 숫자]
  return { ...frames, blows: blows.map(([beat, count]) => ({ frame: toFrame(beat), count })), sounds: makeSounds({ story, toFrame }) };
}

function makeSounds({ story, toFrame }) {
  const sounds = [];
  const add = (beat, kind, options = {}) => sounds.push({ frame: toFrame(beat), kind, ...options });
  const chord = (beat, pitches, gain, seconds = 2) => pitches.forEach((pitch, i) =>
    add(beat, 'pluck', { pitch, gain, seconds, pan: (i / (pitches.length - 1) - 0.5) * 0.6 }));

  // 1) 망치: 처음 두 번은 음악 없이. 촘촘해질수록 한 번 한 번은 작아진다(덜 들어 올리니까)
  const beats = story.blows.map(([beat]) => beat);
  beats.forEach((beat, i) => {
    const gap = i ? beat - beats[i - 1] : 1;
    add(beat, 'strike', { gain: 0.85 * Math.min(1, 0.5 + gap / 2) });
    if (gap >= 0.75) add(beat + 0.125, 'grit', { seconds: 0.5, grains: 12, gain: 0.7, pan: i % 2 ? 0.4 : -0.4 });
  });
  [[4, 'C2', 0.4], [5.75, 'C2', 0.42], [7, 'A1', 0.48], [8, 'A1', 0.5], [8.5, 'G1', 0.52], [9, 'G1', 0.55], [9.5, 'G1', 0.58]]
    .forEach(([b, pitch, gain]) => add(b, 'low', { pitch, gain }));

  // 2) 멈춤: 돌가루만 흐르고, 묻는 자막에 음 두 개. 15박부터는 완전한 정적
  add(10, 'grit', { seconds: 2, grains: 46, gain: 1.1, pan: 0.2 });
  add(11, 'pluck', { pitch: 'E4', gain: 0.45, seconds: 1.2 });
  add(12, 'pluck', { pitch: 'D4', gain: 0.4, seconds: 1.2 });

  // 3) 백한 번째: 망치 소리의 크기는 첫 번째와 똑같다. 큰 소리는 바위가 낸다
  add(story.crack, 'strike', { gain: 0.85 });
  add(story.crack, 'split', { gain: 1.1 });
  add(story.crack + 0.5, 'grit', { seconds: 1.6, grains: 60, gain: 1.3, pan: -0.2 });

  // 4) 앞선 자국들이 켜진다: 한 음씩, 점점 촘촘하게 올라간다
  const climb = ['C4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'];
  [19.5, 20.5, 21.25, 21.75, 22.25, 22.625, 23, 23.25, 23.75, 24, 24.25, 24.5].forEach((b, i) =>
    add(b, 'pluck', { pitch: climb[i], gain: 0.55, seconds: 1.3, pan: i % 2 ? 0.35 : -0.35 }));
  add(19.5, 'low', { pitch: 'A1', gain: 0.4 });
  add(21.75, 'low', { pitch: 'F1', gain: 0.45 });
  // "그 앞의 모두가 한 일.": 흩어진 음들이 화음으로 모인다
  add(23.5, 'low', { pitch: 'F1', gain: 0.65 });
  chord(23.5, ['F3', 'C4', 'F4', 'A4'], 0.5);
  add(24.25, 'low', { pitch: 'G1', gain: 0.6 });
  chord(24.25, ['G3', 'D4', 'G4', 'B4'], 0.45);
  add(25, 'low', { pitch: 'C2', gain: 0.9 });
  chord(25, ['C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5'], 0.6, 2.8);
  [[26.5, 'G4'], [27, 'C5'], [27.5, 'D5'], [28, 'G5']].forEach(([b, pitch]) => add(b, 'pluck', { pitch, gain: 0.42, seconds: 1.4 }));
  add(27, 'low', { pitch: 'C2', gain: 0.5 });

  // 5) 물러나고, 새 바위가 놓인다 (낮은 '톡'은 시간표의 hits가 함께 낸다)
  add(29, 'whoosh', { seconds: 0.7, start: 300, end: 1400, peak: 0.75, gain: 0.5 });
  add(story.drop, 'low', { pitch: 'C2', gain: 0.8 });
  add(story.drop, 'grit', { seconds: 0.5, grains: 16, gain: 0.9 });
  return sounds;
}
