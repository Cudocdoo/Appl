// "빵은 몇 장?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.

// 재료가 쌓이고 떠나는 박자. [이름, 닿는 박자, 오는 쪽, 떠나는 박자]
const FILLINGS = [
  ['ham', 5, 'left', 12], ['cheese', 5.5, 'right', 12],
  ['lettuce1', 13, 'left', 21.25], ['tomato1', 13.5, 'right', 21.25], ['turkey', 14, 'left', 21],
  ['bacon', 15, 'top', 20.5], ['lettuce2', 15.25, 'top', 20.5], ['tomato2', 15.5, 'top', 20.25],
  ['pick', 17, 'top', 20],
];
// 덮개 빵(top)과 세 번째 빵(third)이 뛰는 구간. [출발, 닿음, 도착하는 층, 높이]
const TOP = [[0.375, 1, 'bare', 0.35], [1.375, 2, 'bare', 0.35], [4, 6, 'croque', 1.3], [12, 14.5, 'middle', 1.7]];
// 오픈 샌드위치의 재료. [이름, 닿는 박자, 떠나는 박자]
const TOPPINGS = [
  ['leaf', 24, 36.75], ['salmon', 24, 36.625], ['egg0', 24.5, 36.5], ['egg1', 25, 36.5], ['egg2', 25.5, 36.5],
  ['cucumber0', 26, 36.25], ['cucumber1', 26.25, 36.25], ['cucumber2', 26.5, 36.25],
  ['radish0', 27, 36], ['radish1', 27.25, 36], ['radish2', 27.5, 36], ['dill', 28, 36],
];
const PEEL = [20, 20.25, 20.5, 20.75, 21, 21.25];
const GUESTS = { croque: 30, club: 31 }; // 마지막에 나란히 서는 두 샌드위치

export default function score({ story, toFrame }) {
  const { hops, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  const inOut = ([name, land, side, leave]) => ({ name, land: toFrame(land), side, leave: toFrame(leave) });
  return {
    ...frames,
    hops: hops.map(([b, who, height]) => ({ frame: toFrame(b), who, height })),
    fillings: FILLINGS.map(inOut),
    top: TOP.map(([a, b, to, height]) => ({ start: toFrame(a), land: toFrame(b), to, height })),
    topLeave: toFrame(20.75),
    third: { land: toFrame(16), leave: toFrame(20) },
    toppings: TOPPINGS.map(([name, a, b]) => inOut([name, a, 'top', b])),
    guests: Object.fromEntries(Object.entries(GUESTS).map(([k, b]) => [k, toFrame(b)])),
    sounds: makeSounds({ story, toFrame }),
  };
}

function makeSounds({ story, toFrame }) {
  const sounds = [];
  const add = (beat, kind, options = {}) => sounds.push({ frame: toFrame(beat), kind, ...options });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const bass = (notes) => notes.forEach(([b, pitch, gain = 0.6]) => add(b, 'low', { pitch, gain }));
  const melody = (notes, gain = 0.5, seconds = 0.7) => notes.forEach(([b, pitch], i) => add(b, 'pluck', { pitch, gain, seconds, pan: i % 2 ? 0.3 : -0.3 }));
  const chord = (beat, pitches, gain, seconds = 1.4) => pitches.forEach((pitch, i) =>
    add(beat, 'pluck', { pitch, gain, seconds, pan: (i / (pitches.length - 1) - 0.5) * 0.6 }));
  const groove = (from, to, roots, { gain = 1, half = false } = {}) => { // 킥, 베이스, 스냅, 엇박 나무로 된 기본 비트
    for (let b = from; b < to; b += 4) {
      const root = roots[(b - from) / 4];
      for (const [o, g] of [[0, 1], [0.75, 0.8], [2, 0.95], [2.75, 0.8]]) if (b + o < to) {
        add(b + o, 'kick', { gain: g * gain });
        add(b + o, 'low', { pitch: root, gain: 0.72 * g * gain });
      }
      for (const o of [1, 3]) if (b + o < to) { add(b + o, 'snaps', { gain, pan: 0.2 }); add(b + o, 'kick', { gain: 0.5 * gain }); }
      for (const [o, pitch] of [[0.5, 'E5'], [1.75, 'A5'], [2.25, 'E5'], [3.75, 'A5']]) if (b + o < to) add(b + o, 'knock', { pitch, gain: 0.7 * gain, pan: -0.3 });
    }
    const step = half ? 0.25 : 0.5;
    for (let b = from; b < to; b += step) add(b, 'shaker', { gain: (b % 1 === 0.5 ? 0.9 : 0.55) * gain, pan: 0.35 });
  };
  const bread = (beat, pitch, gain = 0.8) => add(beat, 'tub', { pitch, gain }); // 빵이 폭 닿는 소리

  // 1) 0~4박: 빵 두 장이 박수를 친다. 가벼운 발걸음
  bread(0, 'C3', 1); bread(1, 'E3'); bread(2, 'G3'); bread(3, 'C3', 0.7);
  each([0, 2], 'kick', { gain: 0.85 }); each([1, 3, 3.5], 'kick', { gain: 0.6 });
  bass([[0, 'C2', 0.6], [1, 'C2', 0.4], [2, 'C2', 0.6], [2.75, 'G1', 0.45], [3.5, 'G1', 0.5]]);
  each([0.5, 1.75, 2.25, 3.75], 'knock', { pitch: 'E5', gain: 0.6, pan: -0.3 });
  each([0.5, 1.5, 2.5, 3, 3.5], 'shaker', { gain: 0.6, pan: 0.35 });
  each([1, 3], 'snaps', { gain: 0.7, pan: 0.2 });

  // 2) 4~12박: 재료가 들어오고, 구워지고, 완성
  groove(4, 12, ['A1', 'F1'], { gain: 0.92 });
  add(4, 'whoosh', { seconds: 0.5, start: 400, end: 1800, peak: 0.6, gain: 0.45 });
  add(5, 'tub', { pitch: 'E3', gain: 0.55, pan: -0.3 }); add(5.5, 'tub', { pitch: 'G3', gain: 0.55, pan: 0.3 }); bread(6, 'A2', 0.9);
  add(6, 'sizzle', { seconds: 1.9, gain: 0.9 });
  melody([[4, 'A4'], [4.75, 'C5'], [5.5, 'E5'], [6, 'C5'], [6.75, 'D5'], [7.5, 'E5'], [7.75, 'G5']], 0.45);
  add(8, 'bell', { pitch: 'A6', gain: 0.8 }); // 다 구워졌다
  chord(8, ['F3', 'C4', 'F4', 'A4', 'C5'], 0.45);
  melody([[8.75, 'A5'], [9.5, 'G5'], [10, 'E5'], [10.75, 'D5'], [11.25, 'E5'], [11.5, 'G5']], 0.45);

  // 3) 12~20박: 층이 쌓일 때마다 음도 한 칸씩 올라간다
  groove(12, 20, ['G1', 'C2'], { half: true });
  add(12, 'whoosh', { seconds: 0.5, start: 400, end: 2400, peak: 0.5, gain: 0.55 });
  [[13, 'C4'], [13.5, 'D4'], [14, 'E4'], [14.5, 'G4'], [15, 'A4'], [15.25, 'C5'], [15.5, 'D5'], [16, 'E5']].forEach(([b, p], i) => {
    add(b, 'pluck', { pitch: p, gain: 0.55, seconds: 0.5, pan: i % 2 ? 0.3 : -0.3 });
    add(b, b === 14.5 || b === 16 ? 'tub' : 'clack', b === 14.5 || b === 16 ? { pitch: 'C3', gain: 0.9 } : { gain: 0.6 });
  });
  chord(16, ['C4', 'E4', 'G4', 'C5'], 0.48);
  add(17, 'click', { gain: 0.8 });
  melody([[16.75, 'G5'], [17.5, 'A5'], [18, 'G5'], [18.75, 'E5'], [19.25, 'D5'], [19.5, 'E5'], [19.75, 'G5']], 0.48);

  // 4) 20~22박: 한 겹씩 떠나며 음이 내려간다. 22박부터 두 박자는 정적
  PEEL.forEach((b, i) => {
    add(b, 'pluck', { pitch: ['A5', 'G5', 'E5', 'D5', 'C5', 'A4'][i], gain: 0.5, seconds: 0.35, pan: i % 2 ? 0.4 : -0.4 });
    add(b, 'whoosh', { seconds: 0.25, start: 700, end: 3000, peak: 0.4, gain: 0.35, pan: i % 2 ? 0.4 : -0.4 });
  });
  each([20, 20.75, 21.5], 'kick', { gain: 0.85 });
  bass([[20, 'F1', 0.65], [20.75, 'F1', 0.5], [21.5, 'G1', 0.55]]);
  add(21, 'snaps', { gain: 0.9, pan: 0.2 });
  each([20.5, 21], 'shaker', { gain: 0.7, pan: 0.35 });

  // 5) 24~36박: 뒤집힌 빵 한 장이 닿는 순간 모두 함께. 가장 풍성한 비트
  groove(24, 36, ['C2', 'A1', 'F1'], { gain: 1.08, half: true });
  bread(24, 'C2', 1.2); add(24, 'split', { gain: 0.28 });
  chord(24, ['C4', 'E4', 'G4', 'C5', 'E5', 'G5'], 0.62);
  melody([[24.5, 'C5'], [25, 'D5'], [25.5, 'E5'], [26, 'G5'], [26.25, 'A5'], [26.5, 'C6'], [27, 'D6'], [27.25, 'C6'], [27.5, 'A5']], 0.55);
  each([24.5, 25, 25.5, 26, 26.25, 26.5, 27, 27.25, 27.5], 'clack', { gain: 0.45 });
  chord(28, ['A3', 'E4', 'A4', 'C5', 'E5'], 0.5);
  melody([[28.75, 'G5'], [29.25, 'E5'], [29.5, 'D5'], [30, 'E5'], [30.75, 'G5'], [31.25, 'A5'], [31.5, 'C6']], 0.52);
  add(30, 'tub', { pitch: 'E3', gain: 0.9, pan: -0.35 }); add(31, 'tub', { pitch: 'G3', gain: 0.9, pan: 0.35 });
  chord(32, ['F3', 'C4', 'F4', 'A4', 'C5', 'F5'], 0.55);
  bread(32, 'C3', 1);
  add(33, 'tub', { pitch: 'E3', gain: 0.7, pan: -0.35 }); add(33.5, 'tub', { pitch: 'C3', gain: 0.7 }); add(34, 'tub', { pitch: 'G3', gain: 0.7, pan: 0.35 });
  melody([[32.75, 'A5'], [33, 'C6'], [33.5, 'A5'], [34, 'G5'], [34.75, 'A5'], [35, 'G5'], [35.25, 'E5'], [35.5, 'D5']], 0.52);

  // 6) 36~40박: 하나씩 걷히고, 엇박 나무 소리가 첫 박으로 이어 준다
  add(story.leave, 'whoosh', { seconds: 0.6, start: 400, end: 2600, peak: 0.6, gain: 0.5 });
  each([36, 36.75, 38, 39, 39.5], 'kick', { gain: 0.75 });
  bass([[36, 'G1', 0.6], [36.75, 'G1', 0.5], [38, 'G1', 0.65], [39.5, 'G1', 0.5]]);
  each([37, 39], 'snaps', { gain: 0.85, pan: 0.2 });
  each([36.5, 37, 37.5, 38, 38.5, 39, 39.5], 'shaker', { gain: 0.6, pan: 0.35 });
  each([36.5, 37.75, 38.25, 39.25, 39.75], 'knock', { pitch: 'E5', gain: 0.65, pan: -0.3 });
  bread(38, 'G2', 0.9);
  melody([[36, 'E5'], [36.25, 'D5'], [36.5, 'C5'], [36.75, 'A4'], [37, 'G4'], [38, 'D4'], [38.5, 'G4'], [39, 'A4'], [39.5, 'B4']], 0.42, 0.4);
  return sounds;
}
