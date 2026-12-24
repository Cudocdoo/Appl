// "월요일"의 안무 시간표와 소리. 튈 때마다 악기가 하나씩 늘고, 가장 큰 착지 직전에 모두 멈춘다.
export default function score({ story, toFrame }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, beats]) => [name, beats.map(toFrame)]));
  return { ...frames, sounds: makeSounds({ story, toFrame }) };
}

// 도레미솔라(5음 음계)만 쓰면 어떤 음이 겹쳐도 어울린다.
const SCALE = ['C', 'D', 'E', 'G', 'A'];
const note = (step, octave = 4) => `${SCALE[step % 5]}${octave + Math.floor(step / 5)}`;

function makeSounds({ story, toFrame }) {
  const sounds = [];
  const add = (beat, kind, options = {}) => sounds.push({ frame: toFrame(beat), kind, ...options });
  const chord = (beat, pitches, gain, seconds = 1.4) => pitches.forEach((pitch, i) =>
    add(beat, 'pluck', { pitch, gain, seconds, pan: (i / (pitches.length - 1) - 0.5) * 0.6 }));
  const ring = ([from, to], gain) => { // 망치가 양쪽 종을 번갈아 친다
    for (let b = from, i = 0; b < to; b += 0.125, i++) add(b, 'bell', { pitch: i % 2 ? 'G6' : 'E6', gain, seconds: 0.2, pan: i % 2 ? 0.25 : -0.25 });
  };
  const snaps = (from, to) => { for (let b = from; b < to; b++) if (b % 2 === 1) add(b, 'snaps', { gain: 0.95, pan: 0.2 }); };
  const knocks = (from, to) => {
    for (let b = from; b < to; b++) {
      const [offset, pitch] = [[0.5, 'E5'], [0.75, 'A5'], [0.25, 'E5'], [0.75, 'A5']][b % 4];
      if (b + offset < to) add(b + offset, 'knock', { pitch, gain: 0.7, pan: -0.3 });
    }
  };
  const bass = (notes) => notes.forEach(([b, pitch, gain = 0.55]) => add(b, 'low', { pitch, gain }));

  // 1) 무거운 월요일: 쿵, 그리고 초침뿐
  bass([[1, 'C2', 0.9]]);
  for (let b = 2; b < 6.5; b += 0.5) add(b, 'tick', { pitch: b % 1 ? 'E6' : 'A6', gain: 0.8, pan: b % 1 ? 0.15 : -0.15 });
  ring(story.alarm, 0.55);

  // 2) 튈 때마다 '뿌웅'이 한 음씩 높아진다
  story.waves.forEach((b, i) => add(b, 'boing', { pitch: ['C3', 'D3', 'E3', 'G3', 'A3', 'C3'][i], gain: 0.6 + 0.08 * i }));

  // 9박 베이스 → 10.5박 나무 → 12.5박 스냅 → 15박 멜로디 → 18박 굴러 올라가는 음
  bass([[9, 'C2'], [9.75, 'C2'], [10.5, 'A1'], [11.75, 'A1'], [12.5, 'F1'], [13.75, 'G1'],
    [15, 'C2'], [15.75, 'C2'], [16.5, 'E2'], [17.25, 'G1'], [18, 'F1', 0.7], [18.75, 'F1'], [19.5, 'G1']]);
  knocks(11, 20);
  snaps(13, 20);
  [[15, 'E4'], [15.5, 'G4'], [16, 'A4'], [16.75, 'C5'], [17.25, 'A4']].forEach(([b, pitch]) => add(b, 'pluck', { pitch, gain: 0.55 }));
  add(18, 'whoosh', { seconds: 1.05, start: 400, end: 4500, peak: 0.7, gain: 0.7 });
  for (let i = 0; i < 9; i++) add(18 + i * 0.25, 'pluck', { pitch: note(i + 2), gain: 0.42, seconds: 0.3, pan: i % 2 ? 0.35 : -0.35 });

  // 3) 20.5박부터 한 박자 정적 → 21.5박, 가장 큰 착지에서 모두 함께
  bass([[21.5, 'C2', 1]]);
  add(21.5, 'snaps', { gain: 1.1 });
  chord(21.5, ['C4', 'E4', 'G4', 'D5', 'G5'], 0.65);
  add(21.5, 'whoosh', { seconds: 0.9, start: 5000, end: 600, peak: 0.08, gain: 0.6 });

  // 4) 주황 세상: 가장 풍성한 구간, 알람도 이제 노래에 섞인다
  bass([[22.5, 'C2'], [23.25, 'E2'], [24, 'A1', 0.65], [24.75, 'A1'], [25.5, 'F1'], [26, 'F1', 0.65], [26.75, 'G1'], [27.5, 'G1']]);
  knocks(22, 28);
  snaps(23, 28);
  [[22.5, 'G4'], [23, 'A4'], [23.5, 'C5'], [24.5, 'E5'], [25, 'D5'], [25.5, 'C5'], [26, 'A4'], [27.5, 'G4']]
    .forEach(([b, pitch]) => add(b, 'pluck', { pitch, gain: 0.55 }));
  chord(24.5, ['A3', 'C4', 'G4'], 0.35);
  ring(story.happyRing, 0.2);

  // 5) 마지막 점프: 색이 빠지며 음도 내려가고, 다시 '쿵'을 기다린다
  add(29, 'boing', { pitch: 'E3', gain: 0.8 });
  add(29.25, 'whoosh', { seconds: 1.2, start: 4500, end: 300, peak: 0.25, gain: 0.7 });
  for (let i = 0; i < 8; i++) add(29.25 + i * 0.25, 'pluck', { pitch: note(9 - i), gain: 0.42 - 0.035 * i, seconds: 0.3, pan: i % 2 ? 0.35 : -0.35 });
  return sounds;
}
