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
    mixer: 'studio', // audio/studio.py로 섞는다
    silence: [[toFrame(22), toFrame(23)]],
    lufs: -14.5,
    sounds: makeSounds({ story, toFrame }),
  };
}

// 샌드위치의 층 = 음악의 층. 재료가 하나 얹힐 때마다 악기가 하나 들어오고, 한 겹 빠지면 악기도 빠진다.
// 주인공은 두 마디짜리 베이스 한 소절(HOOK)이고, 나머지는 그 빈자리에만 대답한다.
const HOOK = [ // [박자, 반음(A에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.45, 1], [0.75, 0, 0.2, 0.55], [1.5, 12, 0.2, 0.9], [1.75, 10, 0.2, 0.65], [2.5, 7, 0.4, 0.85, -2], [3.25, 3, 0.2, 0.6], [3.5, 5, 0.3, 0.8],
  [4, 0, 0.45, 1], [4.75, 0, 0.2, 0.55], [5.5, 12, 0.2, 0.9], [5.75, 15, 0.45, 0.95, -3], [6.75, 10, 0.2, 0.65], [7.25, 7, 0.2, 0.7], [7.5, -2, 0.4, 0.85],
];
const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const noteFromA1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 9) / 12)); // 옥타브 숫자는 C에서 바뀐다

function makeSounds({ story, toFrame }) {
  const sounds = [];
  // 1/4박 자리는 살짝 늦춰 그루브를 만든다. 그림과 어긋나 보이지 않도록 반 프레임(16ms)만.
  // 앞은 조금 눌러 두었다가 24박에서 연다. 큰 소리는 작은 소리가 있어야 크게 들린다
  const LEVEL = [[0, 0.8], [4, 0.74], [12, 0.8], [20, 0.78], [24, 1], [36, 0.76]];
  const add = (beat, kind, { gain = 1, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 ? { shift: 16 } : {}), ...options, gain: gain * LEVEL.filter(([from]) => from <= beat).at(-1)[1],
  });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  // 밝은 화음(F, C, G) 위에서는 어두운 음을 밝은 음으로 바꿔 부딪히지 않게 한다
  const fit = (n, r) => (r ? { 3: 4, 10: 9, 15: 16 }[n] ?? n : n) + r;
  const hook = (from, to, { root = () => 0, gain = 1, bite = 1, skip = () => false } = {}) => {
    for (let base = from; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK)
      if (base + b < to && !skip(base + b)) add(base + b, 'bass', { pitch: noteFromA1(fit(n, root(base + b))), seconds: long * 0.533, gain: v * gain, slide, bite });
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };

  // 1) 0~4박: 드럼도 신스도 없다. 빵 두 장이 치는 소리와 숨 쉴 자리뿐
  add(0, 'loaf', { pitch: 'A2', gain: 1.2 }); add(1, 'loaf', { pitch: 'C3', gain: 1.05, pan: -0.15 }); add(2, 'loaf', { pitch: 'E3', gain: 1.1, pan: 0.15 }); add(3, 'loaf', { pitch: 'A2', gain: 0.95 });
  each([0, 2], 'kick', { gain: 0.8 });
  each([1.5, 2.75], 'chop', { gain: 0.8, pan: 0.35 });
  add(3, 'snap', { gain: 0.6 });
  add(3.25, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.7 }); add(3.5, 'bass', { pitch: 'G#1', seconds: 0.2, gain: 0.9 }); // 다음 마디로 끌어당긴다

  // 2) 4~12박: 베이스 한 소절이 등장한다. 킥과 박수만 받쳐 준다
  hook(4, 12);
  each([4, 5.75, 6.5, 8, 9.75, 10.5], 'kick', { gain: 0.95 });
  each([5, 7, 9, 11], 'snap', { gain: 0.85 });
  add(4, 'swish', { gain: 0.8 });
  add(5, 'loaf', { pitch: 'E3', gain: 0.6, pan: -0.4 }); add(5.5, 'loaf', { pitch: 'G3', gain: 0.6, pan: 0.4 }); add(6, 'loaf', { pitch: 'A2', gain: 1 });
  add(6, 'sizzle', { seconds: 1.04, gain: 0.9 });
  add(8, 'glass', { pitch: 'E6', gain: 1 }); // 다 구워졌다
  add(8, 'chord', { pitches: ['G3', 'C4', 'E4', 'B4'], seconds: 0.5, gain: 0.85 });
  add(9.5, 'chord', { pitches: ['G3', 'C4', 'E4', 'B4'], seconds: 0.12, gain: 0.6 });
  each([8.25, 9.25, 10.25, 11.25], 'chop', { gain: 0.6, pan: 0.35 });
  add(11.5, 'voice', { pitch: 'E4', vowel: 'o', to: 'a', seconds: 0.2, gain: 0.75 });

  // 3) 12~20박: 재료 하나에 악기 하나
  hook(12, 20);
  each([12, 13.75, 14.5, 16, 17.75, 18.5], 'kick', { gain: 1 });
  each([13, 15, 17, 19], 'snap', { gain: 0.92 });
  add(12, 'swish', { gain: 0.9 });
  add(13, 'crisp', { gain: 1.1, pan: -0.3 }); hats(13.5, 20, 0.85);                                       // 양상추 → 하이햇
  add(13.5, 'guitar', { pitch: 'A4', gain: 0.9, pan: 0.45 }); add(13.75, 'guitar', { pitch: 'C5', gain: 0.7, pan: 0.45 }); // 토마토 → 기타
  add(14, 'chord', { pitches: ['G3', 'C4', 'E4'], seconds: 0.3, gain: 0.75 });                             // 칠면조 → 화음
  add(14.5, 'loaf', { pitch: 'A2', gain: 1.1 });
  add(15, 'voice', { pitch: 'A4', vowel: 'a', seconds: 0.13, gain: 0.8 });                                 // 베이컨 → 목소리
  add(15.25, 'crisp', { gain: 1, pan: 0.3 }); add(15.5, 'guitar', { pitch: 'E5', gain: 0.85, pan: 0.45 });
  add(16, 'loaf', { pitch: 'A2', gain: 1.2 }); add(16, 'air', { gain: 0.5 });
  add(17, 'chop', { gain: 1.2 });
  // 층이 다 쌓이면 서로 묻고 답한다
  add(16, 'chord', { pitches: ['G3', 'C4', 'E4', 'B4'], seconds: 0.4, gain: 0.85 }); add(18.25, 'chord', { pitches: ['F3', 'A3', 'C4', 'E4'], seconds: 0.14, gain: 0.65 });
  [[16.5, 'E5'], [16.75, 'G5'], [17.25, 'E5'], [18.75, 'D5'], [19.25, 'C5']].forEach(([b, pitch]) => add(b, 'guitar', { pitch, gain: 0.75, pan: 0.45 }));
  add(17.5, 'voice', { pitch: 'A4', vowel: 'a', seconds: 0.12, gain: 0.7 }); add(19.5, 'voice', { pitch: 'G4', vowel: 'e', to: 'o', seconds: 0.2, gain: 0.8 });
  each([17.5, 18.5, 19.5], 'shake', { gain: 0.8, pan: -0.35 });

  // 4) 20~22박: 한 겹씩 빠지며 소리도 하나씩 사라진다. 마지막은 칼 소리 하나
  PEEL.forEach((b, i) => {
    add(b, 'swish', { gain: 0.9 - 0.06 * i, pan: i % 2 ? 0.6 : -0.6 });
    add(b, 'guitar', { pitch: ['A5', 'G5', 'E5', 'D5', 'C5', 'A4'][i], gain: 0.85 - 0.06 * i, pan: i % 2 ? 0.5 : -0.5 });
  });
  each([20, 20.75], 'kick', { gain: 0.9 }); add(21, 'snap', { gain: 0.75 });
  add(20, 'bass', { pitch: 'A1', seconds: 0.25, gain: 0.9 }); add(20.75, 'bass', { pitch: 'G1', seconds: 0.12, gain: 0.7 });
  add(21.5, 'chop', { gain: 1.1 });
  // 22박은 완전한 정적. 23박부터 빵이 돌며 숨을 들이마신다
  add(24, 'swell', { pitches: ['A3', 'E4', 'B4'], seconds: 0.52, gain: 0.9 });

  // 5) 24~36박: 같은 소절이 가장 크게 돌아온다. 화음이 바뀌어 처음 듣는 것처럼 열린다
  const ROOT = [[24, 0], [28, -4], [32, 3], [34, -2]]; // A → F → C → G
  hook(24, 36, { root: (b) => ROOT.filter(([from]) => from <= b).at(-1)[1], gain: 1.08, bite: 1.3, skip: (b) => b === 31.5 });
  const VOICING = { 24: ['A3', 'C4', 'E4', 'G4', 'B4'], 28: ['F3', 'A3', 'C4', 'E4', 'G4'], 32: ['G3', 'C4', 'E4', 'B4', 'D5'], 34: ['G3', 'B3', 'D4', 'A4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.62, gain: 1, bright: 1.35 });
    if (+b < 34) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  for (let b = 24; b < 36; b++) if (b !== 31) add(b, 'kick', { gain: 1.08 }); // 31박은 비워 32박을 더 크게 만든다
  each([25.75, 29.75, 33.75], 'kick', { gain: 0.8 });
  each([25, 27, 29, 31, 33, 35], 'snap', { gain: 1.08 });
  hats(24, 31, 1.05); hats(32, 36, 1.05);
  each([24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 32.5, 33.5, 34.5, 35.5], 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  add(24, 'loaf', { pitch: 'A2', gain: 1.3 }); add(24, 'crisp', { gain: 1.2 }); add(24, 'air', { gain: 1.1 }); add(32, 'air', { gain: 0.9 });
  // 재료가 닿는 자리에만 기타
  [[24.5, 'E5'], [25, 'G5'], [25.5, 'A5'], [26, 'C6'], [26.25, 'B5'], [26.5, 'A5'], [27, 'G5'], [27.25, 'A5'], [27.5, 'E5'], [28, 'C6']].forEach(([b, pitch], i) =>
    add(b, 'guitar', { pitch, gain: 0.85, pan: i % 2 ? 0.5 : -0.5 }));
  // 목소리가 마지막 문구를 부른다
  [[28.5, 'A4', 'a', 'a', 0.12], [28.75, 'C5', 'a', 'a', 0.12], [29.5, 'A4', 'e', 'o', 0.24], [30.5, 'G4', 'a', 'a', 0.12], [30.75, 'A4', 'o', 'a', 0.22],
    [32, 'C5', 'a', 'a', 0.3], [32.75, 'B4', 'a', 'a', 0.12], [33.5, 'G4', 'e', 'o', 0.24], [34.5, 'A4', 'a', 'a', 0.12], [34.75, 'B4', 'o', 'a', 0.22]].forEach(([b, pitch, vowel, to, seconds]) =>
    add(b, 'voice', { pitch, vowel, to, seconds, gain: 0.95 }));
  add(30, 'loaf', { pitch: 'C3', gain: 1, pan: -0.45 }); add(31, 'loaf', { pitch: 'E3', gain: 1.2, pan: 0.45 }); add(32, 'loaf', { pitch: 'A2', gain: 1.2 });
  add(33, 'loaf', { pitch: 'C3', gain: 0.8, pan: -0.45 }); add(33.5, 'loaf', { pitch: 'A2', gain: 0.8 }); add(34, 'loaf', { pitch: 'E3', gain: 0.8, pan: 0.45 });

  // 6) 36~40박: 다시 빵 소리만 남는다
  add(story.leave, 'swish', { seconds: 0.4, gain: 1 });
  add(36, 'bass', { pitch: 'A1', seconds: 0.3, gain: 0.95 }); add(36, 'glass', { pitch: 'E6', gain: 0.7 });
  each([36, 37.75, 38], 'kick', { gain: 0.85 }); each([37, 39], 'snap', { gain: 0.7 });
  each([36.5, 36.75, 38.75], 'chop', { gain: 0.8, pan: 0.35 });
  add(37.5, 'bass', { pitch: 'A2', seconds: 0.1, gain: 0.7 }); add(38, 'loaf', { pitch: 'A2', gain: 1.1 }); add(38, 'bass', { pitch: 'D2', seconds: 0.25, gain: 0.8 });
  add(39, 'loaf', { pitch: 'C3', gain: 0.8 }); add(39.25, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.7 }); add(39.5, 'bass', { pitch: 'G#1', seconds: 0.2, gain: 0.85 });
  return sounds;
}
