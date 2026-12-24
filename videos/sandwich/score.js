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
    pump: { by: 'punch', front: ['punch', 'clap', 'crash'], depth: 0.65, level: 0.94 }, // 킥이 칠 때 나머지가 비켜선다. level은 마지막 음량
    sounds: makeSounds({ story, toFrame }),
  };
}

function makeSounds({ story, toFrame }) {
  const sounds = [];
  // 앞부분은 눌러 두었다가 24박에서 활짝 연다. 큰 소리는 작은 소리가 있어야 크게 들린다
  const LEVEL = [[0, 0.74], [4, 0.7], [12, 0.74], [20, 0.72], [24, 1], [36, 0.66]];
  // 악기 사이의 균형: 저음은 덜고, 휴대폰에서 들리는 가운데와 높은 소리는 올린다
  const BALANCE = { sub: 0.5, stab: 1.5, hat: 1.35, clap: 1.35, pluck: 1.25 };
  const add = (beat, kind, { gain = 1, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...options, gain: gain * (BALANCE[kind] ?? 1) * LEVEL.filter(([from]) => from <= beat).at(-1)[1],
  });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const melody = (notes, gain = 0.5, seconds = 0.6) => notes.forEach(([b, pitch], i) => add(b, 'pluck', { pitch, gain, seconds, pan: i % 2 ? 0.3 : -0.3 }));
  const stabs = (beats, pitches, gain) => beats.forEach((b) => pitches.forEach((pitch, i) =>
    add(b, 'stab', { pitch, gain, pan: (i / (pitches.length - 1) - 0.5) * 0.9 })));
  // 808 베이스: 다음 음이 나올 때까지 울린다. [박자, 음, 길이(박), 미끄러짐]
  const sub = (notes, gain = 0.8) => notes.forEach(([b, pitch, long, slide = 0]) => add(b, 'sub', { pitch, seconds: long * 0.533, slide, gain }));
  const hats = (from, to, gain) => { // 엇박을 세게. 두 마디째 끝은 더 잘게 굴린다
    for (let b = from; b < to; b += 0.25) add(b, 'hat', { gain: gain * (b % 1 === 0.5 ? 1 : b % 1 === 0 ? 0.7 : 0.45), pan: 0.25 });
  };
  const roll = (from, to, gain) => { for (let b = from, i = 0; b < to; b += 0.125, i++) add(b, 'hat', { gain: gain * (0.5 + 0.08 * i), pan: i % 2 ? 0.45 : -0.45 }); };
  const bread = (beat, pitch, gain = 0.8) => add(beat, 'tub', { pitch, gain }); // 빵이 폭 닿는 소리

  // 1) 0~4박: 빵이 박수를 치고, 묵직한 킥이 바로 걸어 나온다
  bread(0, 'C3', 1); bread(1, 'E3', 1); bread(2, 'G3', 1); bread(3, 'C3', 0.8);
  each([0, 2, 2.75], 'punch', { gain: 0.9 });
  sub([[0, 'A1', 1.5], [2, 'A1', 0.7], [2.75, 'C2', 0.7], [3.5, 'G1', 0.5]], 0.65);
  each([1, 3], 'clap', { gain: 0.8 });
  hats(0, 3.5, 0.5); roll(3.5, 4, 0.5);

  // 2) 4~12박: 재료가 들어오고, 구워지고, 완성
  each([4, 4.75, 6, 6.5, 8, 8.75, 10, 10.5, 11.75], 'punch', { gain: 1 });
  each([5, 7, 9, 11], 'clap', { gain: 0.95 });
  hats(4, 11.5, 0.65); roll(11.5, 12, 0.6);
  sub([[4, 'A1', 0.7], [4.75, 'A1', 1.2], [6, 'A1', 0.5], [6.5, 'C2', 0.9], [7.5, 'G1', 0.5], [8, 'F1', 0.7], [8.75, 'F1', 1.2], [10, 'F1', 0.5], [10.5, 'F1', 0.9], [11.5, 'G1', 0.5]]);
  add(4, 'whoosh', { seconds: 0.5, start: 400, end: 1800, peak: 0.6, gain: 0.5 });
  add(5, 'tub', { pitch: 'E3', gain: 0.6, pan: -0.3 }); add(5.5, 'tub', { pitch: 'G3', gain: 0.6, pan: 0.3 }); bread(6, 'A2', 0.9);
  add(6, 'sizzle', { seconds: 1.9, gain: 0.9 });
  stabs([4.5, 5.75, 6.75], ['A3', 'C4', 'E4'], 0.5);
  add(8, 'bell', { pitch: 'A6', gain: 0.9 }); // 다 구워졌다
  stabs([8, 8.75, 9.5, 10.75], ['F3', 'A3', 'C4', 'E4'], 0.55);
  melody([[8.5, 'A5'], [9.25, 'G5'], [9.75, 'E5'], [10.5, 'G5'], [11.25, 'E5'], [11.5, 'D5']], 0.4);

  // 3) 12~20박: 층이 쌓일 때마다 음도 한 칸씩 올라간다
  each([12, 12.75, 14, 14.5, 15.5, 16, 16.75, 18, 18.5, 19.5], 'punch', { gain: 1 });
  each([13, 15, 17, 19], 'clap', { gain: 1 });
  hats(12, 15.5, 0.7); roll(15.5, 16, 0.65); hats(16, 19.5, 0.75); roll(19.5, 20, 0.7);
  each([12.5, 14.5, 16.5, 18.5], 'hat', { seconds: 0.22, gain: 0.55, pan: -0.25 });
  sub([[12, 'C2', 0.7], [12.75, 'C2', 1.2], [14, 'C2', 0.5], [14.5, 'G1', 1], [15.5, 'G1', 0.5], [16, 'A1', 0.7], [16.75, 'A1', 1.2], [18, 'F1', 0.5], [18.5, 'F1', 1], [19.5, 'G1', 0.5]]);
  add(12, 'whoosh', { seconds: 0.5, start: 400, end: 2400, peak: 0.5, gain: 0.6 });
  [[13, 'C4'], [13.5, 'D4'], [14, 'E4'], [14.5, 'G4'], [15, 'A4'], [15.25, 'C5'], [15.5, 'D5'], [16, 'E5']].forEach(([b, p], i) => {
    const slice = b === 14.5 || b === 16;
    add(b, 'pluck', { pitch: p, gain: 0.6, seconds: 0.5, pan: i % 2 ? 0.3 : -0.3 });
    add(b, slice ? 'tub' : 'clack', slice ? { pitch: 'C3', gain: 0.95 } : { gain: 0.65 });
  });
  stabs([12.5, 13.75], ['C4', 'E4', 'G4'], 0.45);
  stabs([16, 16.75, 17.5], ['A3', 'C4', 'E4', 'G4'], 0.55); stabs([18, 18.75, 19.5], ['F3', 'A3', 'C4', 'E4'], 0.55);
  add(17, 'click', { gain: 0.9 });

  // 4) 20~22박: 한 겹씩 떠나며 드럼이 점점 촘촘하게 조여 온다. 22박에 뚝 끊기고 두 박자 정적
  PEEL.forEach((b, i) => add(b, 'whoosh', { seconds: 0.25, start: 700, end: 3000, peak: 0.4, gain: 0.4, pan: i % 2 ? 0.4 : -0.4 }));
  add(20, 'riser', { seconds: 2 * 0.533, gain: 1.3 });
  each([20, 20.5, 21, 21.25, 21.5, 21.75], 'punch', { gain: 0.8 });
  [20, 20.5, 21, 21.25, 21.5, 21.625, 21.75, 21.875].forEach((b, i) => add(b, 'clap', { gain: 0.4 + 0.07 * i }));
  sub([[20, 'E2', 1], [21, 'G1', 0.9]], 0.6);

  // 5) 24~36박: 뒤집힌 빵이 닿는 순간 터진다. 매 박자 킥이 밀고, 신스와 808이 엇갈린다
  bread(24, 'C2', 1.1); add(24, 'split', { gain: 0.35 });
  each([24, 32], 'crash', { gain: 1 }); add(28, 'crash', { gain: 0.6 });
  for (let b = 24; b < 36; b++) add(b, 'punch', { gain: 1.15 });
  each([24.75, 26.75, 27.5, 28.75, 30.75, 31.5, 32.75, 34.75, 35.5], 'punch', { gain: 0.95 });
  for (let b = 25; b < 36; b += 2) add(b, 'clap', { gain: 1.15 });
  each([27.75, 31.75, 35.75], 'clap', { gain: 0.6 });
  for (const bar of [24, 28, 32]) {
    hats(bar, bar + 3.5, 0.85); roll(bar + 3.5, bar + 4, 0.75);
  }
  for (let b = 24.5; b < 36; b++) add(b, 'hat', { seconds: 0.24, gain: 0.7, pan: -0.25 });
  sub([[24, 'A1', 0.75], [24.75, 'A1', 0.75], [25.5, 'A1', 0.5], [26, 'C2', 0.75], [26.75, 'A1', 0.75, 3], [27.5, 'G1', 0.5],
    [28, 'F1', 0.75], [28.75, 'F1', 0.75], [29.5, 'F1', 0.5], [30, 'A1', 0.75], [30.75, 'F1', 0.75, 4], [31.5, 'G1', 0.5],
    [32, 'C2', 0.75], [32.75, 'C2', 0.75], [33.5, 'C2', 0.5], [34, 'G1', 0.75], [34.75, 'G1', 0.75, 5], [35.5, 'G1', 0.5]], 0.95);
  stabs([24, 24.75, 25.5, 26.25, 27], ['A3', 'C4', 'E4', 'A4'], 0.62);
  stabs([28, 28.75, 29.5, 30.25, 31], ['F3', 'A3', 'C4', 'F4'], 0.62);
  stabs([32, 32.75, 33.5], ['C4', 'E4', 'G4', 'C5'], 0.62); stabs([34.25, 35], ['G3', 'B3', 'D4', 'G4'], 0.62);
  // 재료 하나가 닿을 때마다 음 하나
  melody([[24.5, 'C5'], [25, 'D5'], [25.5, 'E5'], [26, 'G5'], [26.25, 'A5'], [26.5, 'C6'], [27, 'D6'], [27.25, 'C6'], [27.5, 'A5'], [28, 'C6']], 0.6);
  melody([[29.25, 'A5'], [29.5, 'G5'], [30, 'E5'], [30.75, 'G5'], [31.25, 'A5'], [31.5, 'C6'], [32, 'E6'], [32.75, 'D6'], [33, 'C6'], [33.5, 'A5'], [34, 'G5'], [34.75, 'A5'], [35, 'G5'], [35.5, 'D5']], 0.5);
  each([24.5, 25, 25.5, 26, 26.25, 26.5, 27, 27.25, 27.5], 'clack', { gain: 0.5 });
  add(30, 'tub', { pitch: 'E3', gain: 0.9, pan: -0.35 }); add(31, 'tub', { pitch: 'G3', gain: 0.9, pan: 0.35 });
  bread(32, 'C3', 1);
  add(33, 'tub', { pitch: 'E3', gain: 0.7, pan: -0.35 }); add(33.5, 'tub', { pitch: 'C3', gain: 0.7 }); add(34, 'tub', { pitch: 'G3', gain: 0.7, pan: 0.35 });

  // 6) 36~40박: 신스가 걷히고 킥과 808만 남아 첫 박으로 몰아간다
  add(story.leave, 'whoosh', { seconds: 0.6, start: 400, end: 2600, peak: 0.6, gain: 0.5 });
  each([36, 36.75, 38, 38.75, 39.5], 'punch', { gain: 0.9 });
  each([37, 39], 'clap', { gain: 0.85 });
  hats(36, 39.5, 0.55); roll(39.5, 40, 0.6);
  sub([[36, 'A1', 0.7], [36.75, 'A1', 1.2], [38, 'G1', 0.7], [38.75, 'G1', 0.7], [39.5, 'G1', 0.5]], 0.7);
  bread(38, 'G2', 0.9);
  melody([[36, 'E5'], [36.5, 'C5'], [37, 'A4'], [38, 'D4'], [38.5, 'G4'], [39, 'B4']], 0.4, 0.4);
  return sounds;
}
