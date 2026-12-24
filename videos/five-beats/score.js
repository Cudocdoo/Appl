// "다섯 박자"의 안무 시간표와 소리. 동작 소리 다섯 개가 처음엔 설명이고, 나중엔 드럼이 된다.
export default function score({ story, toFrame }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, sounds: makeSounds({ story, toFrame }) };
}

function makeSounds({ story, toFrame }) {
  const sounds = [];
  const add = (beat, kind, options = {}) => sounds.push({ frame: toFrame(beat), kind, ...options });
  const bass = (notes) => notes.forEach(([b, pitch, gain = 0.55]) => add(b, 'low', { pitch, gain }));
  const melody = (notes, gain = 0.5) => notes.forEach(([b, pitch]) => add(b, 'pluck', { pitch, gain }));
  const chord = (beat, pitches, gain, seconds = 1.4) => pitches.forEach((pitch, i) =>
    add(beat, 'pluck', { pitch, gain, seconds, pan: (i / (pitches.length - 1) - 0.5) * 0.6 }));

  // 콸, 찰랑, 쫙, 콱, 딱. len은 동작 하나의 박자 수
  const five = (beats, len, gain = 1, pan = 0) => {
    const [empty, rinse, peel, press, close] = beats;
    const sec = len * 0.533;
    add(empty, 'glug', { seconds: sec * 0.8, gain: 0.8 * gain, pan });
    add(rinse, 'slosh', { seconds: sec * 0.55, swings: len > 1 ? 5 : 3, gain: 0.95 * gain, pan });
    add(rinse + len * 0.625, 'glug', { seconds: sec * 0.32, gain: 0.5 * gain, pan });
    add(peel, 'rip', { seconds: len > 1 ? 0.5 : 0.3, gain: 0.95 * gain, pan });
    add(press, 'crunch', { gain: 1.05 * gain, pan });
    add(close, 'click', { gain: 1.1 * gain, pan });
  };

  // 1) 귀찮은 마음: 쿵, 축 처지는 두 음 (착지 소리는 시간표의 hits가 낸다)
  bass([[1, 'C2', 0.8]]);
  melody([[2, 'E4'], [3, 'C4']], 0.45);

  // 2) 천천히: 동작 소리가 주인공. 동작마다 한 음씩 올라간다
  five(story.slow, 2);
  story.slow.forEach((b, i) => add(b, 'pluck', { pitch: ['C4', 'D4', 'E4', 'G4', 'A4'][i], gain: 0.5 }));
  for (const b of story.slow) add(b + 1, 'knock', { pitch: 'E5', gain: 0.35, pan: -0.3 });
  add(14, 'whoosh', { seconds: 0.4, start: 500, end: 2500, peak: 0.5, gain: 0.5 });
  add(14.75, 'tub', { gain: 1.1, pan: 0.25 });
  add(15.5, 'tub', { pitch: 'C3', gain: 0.6 });

  // 3) 제 속도: 다섯 소리가 드럼이 되고 베이스와 스냅이 들어온다
  five(story.fast, 1);
  story.fast.forEach((b, i) => add(b, 'pluck', { pitch: ['C4', 'D4', 'E4', 'G4', 'C5'][i], gain: 0.55 }));
  bass([[16, 'C2'], [16.75, 'C2'], [17.5, 'E2'], [18, 'A1'], [18.75, 'A1'], [19, 'F1'], [19.75, 'G1'], [20, 'C2', 0.7]]);
  for (let b = 16; b < 20; b++) add(b + 0.5, 'snaps', { gain: 0.6, pan: 0.2 });

  // 4) "다섯 박자면, 끝."
  melody([[21, 'G4']], 0.5);
  chord(22, ['C4', 'E4', 'C5'], 0.5, 0.6);
  add(22.5, 'whoosh', { seconds: 0.27, start: 700, end: 5000, peak: 0.3, gain: 0.7 });

  // 5) 23박은 정적. 24박부터 모두 함께: 같은 소리를 왼쪽, 가운데, 오른쪽에 겹친다
  for (const [pan, gain] of [[0, 1], [-0.7, 0.6], [0.7, 0.6]]) five(story.dance, 1, gain, pan);
  const chords = [['C4', 'E4', 'G4', 'C5'], ['A3', 'E4', 'G4', 'C5'], ['F3', 'C4', 'A4', 'C5'], ['G3', 'D4', 'G4', 'D5'], ['C4', 'E4', 'G4', 'E5']];
  story.dance.forEach((b, i) => {
    chord(b, chords[i], 0.45, 0.8);
    add(b, 'low', { pitch: ['C2', 'A1', 'F1', 'G1', 'C2'][i], gain: 0.95 });
    add(b + 0.75, 'low', { pitch: ['C2', 'A1', 'F1', 'G1', 'C2'][i], gain: 0.5 });
    add(b + 0.5, 'snaps', { gain: 1, pan: 0.2 });
    if (i < 4) { add(b + 0.25, 'knock', { pitch: 'E5', gain: 0.6, pan: -0.3 }); add(b + 0.75, 'knock', { pitch: 'A5', gain: 0.6, pan: -0.3 }); }
  });

  // 6) 수거함으로 모이며 통통통, 음이 굴러 내려온다
  for (let i = 0; i < 12; i++) {
    const b = 30 + i * 0.125;
    if (i % 2 === 0 || i > 3) add(b, 'tub', { pitch: ['G2', 'A2', 'C3', 'D3', 'E3'][(i * 2) % 5], gain: 0.42, pan: (i % 3 - 1) * 0.35 });
  }
  add(29, 'whoosh', { seconds: 1.1, start: 600, end: 3500, peak: 0.6, gain: 0.6 });

  // 7) "오늘, 한 병부터."
  bass([[31.5, 'F1', 0.65], [32.5, 'C2', 0.75], [33.5, 'G1', 0.45]]);
  add(31.5, 'pluck', { pitch: 'A4', gain: 0.6 });
  chord(32.5, ['C4', 'E4', 'G4', 'D5'], 0.55);
  add(33.5, 'snaps', { gain: 0.7, pan: 0.2 });
  add(34.5, 'whoosh', { seconds: 0.4, start: 500, end: 2500, peak: 0.5, gain: 0.5 });
  add(35.25, 'tub', { gain: 1.1, pan: 0.25 });
  add(35.25, 'pluck', { pitch: 'C5', gain: 0.5 });
  return sounds;
}
