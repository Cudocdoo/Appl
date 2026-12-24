// "전화 한 통"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { hops, stage, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return {
    ...frames,
    // hops: [바닥에 닿는 박자, 뛰는 물체, 높이]
    hops: hops.map(([beat, who, height]) => ({ frame: toFrame(beat), who, height })),
    // stage: [옮기기 시작, 도착, 화면 높이(px, 음수면 위로)]. 장면마다 물체와 자막이 화면 가운데에 오게 한다
    stage: stage.map(([a, b, level]) => ({ from: toFrame(a), to: toFrame(b), level })),
    mixer: 'studio', // audio/studio.py로 섞는다
    silence: [[toFrame(story.freeze), toFrame(story.twitch)], [toFrame(story.twitch + 0.125), toFrame(story.burst)]], // 사이에 달칵 하나만
    lufs: -14.5,
    sounds: makeSounds({ story, toFrame }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 첫 두 음이 "따르-릉"처럼 붙어 있다.
const HOOK = [ // [박자, 반음(G에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.35, 1], [0.5, 0, 0.18, 0.6], [1.25, 7, 0.18, 0.7], [1.5, 9, 0.35, 0.9], [2.5, 12, 0.25, 0.95, -2], [2.75, 9, 0.18, 0.55], [3.5, 7, 0.3, 0.8],
  [4, 0, 0.35, 1], [4.5, 0, 0.18, 0.6], [5.25, 3, 0.18, 0.65], [5.5, 4, 0.45, 0.95, -1], [6.5, -2, 0.2, 0.75], [6.75, 0, 0.18, 0.55], [7.5, -5, 0.35, 0.85],
];
const NAMES = ['G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#'];
const fromG1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 7) / 12)); // 옥타브 숫자는 C에서 바뀐다
// 화음의 흐름: G → Em → C → G → D. 화음 밖의 음은 가까운 음으로 고친다
const ROOT = [[0, 0], [20, -3], [24, 5], [28, 0], [30, 7], [32, 0]];
const FIT = { '-3': { 9: 10, 4: 3 }, 5: { 3: 2, '-2': -3 }, 7: {}, 0: {} };

function makeSounds({ story, toFrame }) {
  const sounds = [];
  // 앞은 눌러 두었다가 벨이 울리는 16박에서 연다
  const LEVEL = [[0, 0.78], [4, 0.72], [8, 0.76], [12, 0.8], [16, 1], [32, 0.78]];
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춰 그루브를 만든다. onGrid는 그림과 만나는 소리라 늦추지 않는다
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const hook = (from, to, { gain = 1, bite = 1 } = {}) => {
    for (let base = from; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK) {
      if (base + b >= to) continue;
      const root = last(ROOT, base + b);
      add(base + b, 'bass', { pitch: fromG1((FIT[root][n] ?? n) + root), seconds: long * 0.533, gain: v * gain, slide, bite });
    }
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  const growl = (b, pitch, seconds, gain, slide = 0) => add(b, 'growl', { pitch, seconds, gain, slide });
  const keys = (notes, gain) => notes.forEach(([b, pitch], i) => add(b, 'key', { pitch, gain, pan: i % 2 ? 0.45 : -0.45 }));

  // 1) 0~4박: 전화기 혼자. 수화기 내려놓는 소리와 숫자 버튼 몇 개
  add(0, 'click', { gain: 1.3 });
  each([0, 2], 'kick', { gain: 0.85 }); add(2, 'click', { gain: 0.6 });
  each([1, 3], 'kick', { gain: 0.6 }); add(0, 'bass', { pitch: 'G1', seconds: 0.2, gain: 0.8 }); add(1.5, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.6 });
  keys([[1, 'G5'], [1.5, 'B5'], [2.5, 'D5']], 0.75);
  each([1, 3], 'snap', { gain: 0.55 });
  add(3.25, 'bass', { pitch: 'D2', seconds: 0.1, gain: 0.75 }); add(3.5, 'bass', { pitch: 'F#1', seconds: 0.2, gain: 0.95 }); // 다음 마디로 끌어당긴다

  // 2) 4~14박: 베이스 소절이 등장한다. 앱은 음이 있는 톡, 설명서는 묵직한 툭
  hook(4, 14);
  each([4, 6.5, 8, 10.5, 12, 13], 'kick', { gain: 0.98 });
  each([5, 7, 9, 11], 'snap', { gain: 0.85 });
  const NOTE = ['G4', 'A4', 'B4', 'D5', 'E5', 'G2', 'A2', 'B2', 'D3', 'E3', 'G4', 'G2', 'B4', 'D5', 'B2', 'G5'];
  const BOOK = [5, 6, 7, 8, 9, 14]; // scene.js의 LOAD에서 설명서인 것
  story.drops.forEach((b, i) => {
    const heavy = BOOK.includes(i);
    add(b, heavy ? 'book' : 'tap', { pitch: heavy ? NOTE[i].replace(/\d/, (d) => +d + (i === 14 || i === 11 ? 1 : 0)) : NOTE[i], gain: 1.1, pan: i % 2 ? 0.25 : -0.25, onGrid: true });
  });
  hats(8, 14, 0.8);                                                                                  // 설명서와 함께 하이햇
  add(8, 'chord', { pitches: ['F3', 'B3', 'D4', 'E4'], seconds: 0.4, gain: 0.8 });
  each([9.25, 11.25], 'chord', { pitches: ['F3', 'B3', 'D4', 'E4'], seconds: 0.12, gain: 0.65 });
  add(12, 'chord', { pitches: ['F#3', 'C4', 'D4', 'A4'], seconds: 0.35, gain: 0.8 });                 // 풀리지 않은 화음으로 조바심을 낸다
  [12.5, 13, 13.25, 13.5, 13.75].forEach((b, i) => add(b, 'snap', { gain: 0.5 + 0.1 * i, onGrid: true })); // 쏟아지는 짐과 함께 촘촘해지는 박수

  // 3) 14~16박: 정적. 15박에 달칵 하나
  add(story.twitch, 'click', { gain: 0.8 });

  // 4) 16~20박: 벨이 울린다. 벨이 이 마디의 심벌이자 선율이다
  story.rings.forEach((b, i) => add(b, 'bell', { strikes: i ? 5 : 8, gain: i ? 0.85 : 1.1, onGrid: true }));
  add(16, 'swish', { seconds: 0.45, gain: 1.2 }); add(16, 'air', { gain: 1 }); add(16, 'book', { pitch: 'G2', gain: 1.1 });

  // 5) 16~32박: 같은 소절이 가장 크게 돌아온다
  hook(16, 32, { gain: 1.1, bite: 1.3 });
  for (let b = 16; b < 32; b++) if (b !== 27) add(b, 'kick', { gain: b % 2 ? 0.9 : 1.08 });         // 27박은 비워 28박을 키운다
  each([18.5, 22.5, 26.5, 30.5], 'kick', { gain: 0.8 });
  for (let b = 17; b < 32; b += 2) add(b, 'snap', { gain: 1.08 });
  hats(16, 32, 1);
  for (let b = 20.5; b < 32; b++) add(b, 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  const VOICING = { 16: ['G3', 'B3', 'D4', 'E4', 'A4'], 20: ['E3', 'G3', 'B3', 'D4', 'F#4'], 24: ['E3', 'G3', 'C4', 'D4', 'B4'], 28: ['G3', 'B3', 'D4', 'E4', 'A4'], 30: ['F#3', 'A3', 'C4', 'D4', 'E4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 1, bright: 1.35 });
    if (+b < 28) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  // 물체가 닿는 순간마다 제 소리
  add(20, 'click', { gain: 1 });                                                                     // 수화기를 든다
  add(21, 'tap', { pitch: 'G5', gain: 1.1, pan: -0.4 }); add(22, 'tap', { pitch: 'B5', gain: 1.1, pan: 0.4 }); // 기차표, 증명서
  add(24, 'click', { gain: 1.2 }); add(24, 'air', { gain: 0.8 });                                      // 전화를 끊는다
  add(26, 'tap', { pitch: 'G4', gain: 1.2, pan: -0.45 }); add(27, 'book', { pitch: 'D3', gain: 1.1, pan: 0.45 }); // 말풍선, TV
  add(28, 'bell', { strikes: 4, gain: 0.8 }); add(28, 'air', { gain: 0.9 });                           // 셋이 함께 뛴다
  add(30, 'tap', { pitch: 'A4', gain: 0.9, pan: -0.45 }); add(31, 'book', { pitch: 'D3', gain: 0.8, pan: 0.45 });
  // 베이스가 쉬는 자리에 숫자 버튼과 윗베이스가 답한다
  keys([[21.25, 'D5'], [22.25, 'G5'], [23, 'B5'], [23.25, 'A5'], [25, 'G5'], [25.25, 'E5'], [26, 'D5'], [27.25, 'G5'], [29, 'B5'], [29.25, 'A5'], [30, 'F#5'], [31, 'A5'], [31.25, 'D5']], 0.8);
  growl(18, 'G2', 0.13, 0.9); growl(19, 'D3', 0.13, 0.85); growl(20, 'E2', 0.3, 0.9); growl(23, 'B2', 0.13, 0.9);
  growl(24, 'C3', 0.3, 1); growl(27, 'G2', 0.13, 0.9); growl(28, 'G2', 0.3, 1); growl(30, 'D3', 0.3, 1); growl(31, 'A2', 0.13, 0.9); growl(31.25, 'C3', 0.2, 0.95, -3);

  // 6) 32~36박: 하나씩 걷히고 다시 전화기 혼자. 베이스가 첫 박으로 끌어당긴다
  add(32, 'chord', { pitches: ['G3', 'B3', 'D4', 'E4'], seconds: 0.5, gain: 0.9 });
  add(32, 'bass', { pitch: 'G1', seconds: 0.25, gain: 1 }); add(32.5, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.6 });
  add(33.5, 'bass', { pitch: 'D2', seconds: 0.15, gain: 0.8 }); add(34, 'bass', { pitch: 'E2', seconds: 0.25, gain: 0.85 });
  add(35.25, 'bass', { pitch: 'D2', seconds: 0.1, gain: 0.75 }); add(35.5, 'bass', { pitch: 'F#1', seconds: 0.2, gain: 0.95 });
  each([32, 33, 34], 'kick', { gain: 0.88 }); each([33, 35], 'snap', { gain: 0.7 });
  add(33, 'swish', { gain: 0.9, pan: -0.5 }); add(34, 'swish', { gain: 0.9, pan: 0.5 });               // 말풍선과 TV가 떠난다
  keys([[32.5, 'B5'], [33.25, 'G5'], [34.5, 'D5']], 0.7);
  add(34.75, 'click', { gain: 0.6 });                                                                // 수화기가 떠오른다
  return sounds;
}
