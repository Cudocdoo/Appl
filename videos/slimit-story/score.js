// "백 번 넘게, 한 장"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame, beats }) {
  const { hops, moves, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return {
    ...frames,
    hops: hops.map(([beat, who, height]) => ({ frame: toFrame(beat), who, height })), // [바닥에 닿는 박자, 뛰는 물체, 높이]
    moves: moves.map(([a, b, x]) => ({ from: toFrame(a), to: toFrame(b), x })),       // [옮기기 시작, 도착, 개발자의 가로 자리]
    mixer: 'studio',
    silence: [[toFrame(story.freeze), toFrame(story.lastDrop)], [toFrame(story.lastDrop + 0.375), toFrame(story.stick)]], // 사이에 종이 한 장만
    lufs: -14.5,
    sounds: makeSounds({ story, toFrame, beats }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 두 번 두드리고 올라갔다가 되돌아온다. 될 때까지 다시 해 보는 걸음처럼.
const HOOK = [ // [박자, 반음(G에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.3, 1], [0.5, 0, 0.16, 0.65], [1, 7, 0.3, 0.85], [1.75, 5, 0.16, 0.6], [2.5, 3, 0.35, 0.95, -1], [3.5, -2, 0.3, 0.8],
  [4, 0, 0.3, 1], [4.5, 0, 0.16, 0.65], [5, 10, 0.3, 0.9], [5.75, 7, 0.16, 0.6], [6.5, 5, 0.4, 0.95, -2], [7.25, 3, 0.14, 0.6], [7.5, 2, 0.3, 0.8],
];
const NAMES = ['G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#'];
const fromG1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 7) / 12)); // 옥타브 숫자는 C에서 바뀐다
// 헤매는 동안은 단조, 한 장이 붙는 24박부터 장조. 음계 밖의 음은 가까운 음으로 옮긴다
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
const fit = (n, bright) => { const scale = bright ? MAJOR : MINOR, on = (k) => scale.includes(((k % 12) + 12) % 12); return on(n) ? n : on(n + 1) ? n + 1 : n - 1; };
// 화음의 흐름: Gm → (24박) G → Em → C → D → G
const ROOT = [[0, 0], [24, 0], [28, -3], [32, 5], [36, 7], [38, 5], [40, 0]];

function makeSounds({ story, toFrame, beats }) {
  const sounds = [];
  const LEVEL = [[0, 0.78], [4, 0.72], [8, 0.7], [12, 0.74], [16, 0.78], [20, 0.82], [24, 1], [40, 0.78]];
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춘다. onGrid는 그림과 만나는 소리라 늦추지 않는다
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (list, kind, options) => list.forEach((b) => add(b, kind, options));
  const bass = (b, n, long, gain, slide = 0, bite = 1) => add(b, 'bass', { pitch: fromG1(n), seconds: long * 0.533, gain, slide, bite });
  const hook = (from, to, { gain = 1, bite = 1 } = {}) => {
    for (let base = from; base < to; base += 8) for (const [b, n, long, v, slide] of HOOK)
      if (base + b < to) bass(base + b, fit(n + last(ROOT, base + b), base + b >= 24), long, v * gain, slide, bite);
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  const growl = (b, pitch, seconds, gain, slide = 0) => add(b, 'growl', { pitch, seconds, gain, slide });
  const guitar = (notes, gain) => notes.forEach(([b, pitch], i) => add(b, 'guitar', { pitch, gain, pan: i % 2 ? 0.5 : -0.5 }));

  // 1) 0~4박: 개발자 혼자 생각한다. 발소리와 되묻는 기타
  add(0, 'tap', { pitch: 'G3', gain: 1 }); add(2, 'tap', { pitch: 'D3', gain: 0.8 });
  each([0, 2], 'kick', { gain: 0.9 }); each([1, 3], 'snap', { gain: 0.5 });
  bass(0, 0, 0.3, 0.85); bass(0.5, 0, 0.15, 0.6); bass(1.5, 7, 0.3, 0.75); bass(2, 0, 0.3, 0.7); bass(3.25, -5, 0.14, 0.75); bass(3.5, -2, 0.3, 0.95);
  guitar([[1, 'G4'], [1.5, 'A#4'], [2.5, 'D5'], [2.75, 'C5']], 0.8);

  // 2) 4~8박: 챙길 것이 하나씩 떨어진다
  hook(4, 8);
  each([4, 6, 7.5], 'kick', { gain: 0.98 }); each([5, 7], 'snap', { gain: 0.85 });
  add(4, 'book', { pitch: 'G2', gain: 1, pan: -0.35 }); add(5, 'tap', { pitch: 'D5', gain: 1, pan: 0.35 }); add(6, 'glass', { pitch: 'G5', gain: 0.8, pan: 0.35 });
  add(6.5, 'book', { pitch: 'A#2', gain: 0.9 }); add(7, 'bell', { strikes: 3, gain: 0.55, pan: -0.3 });

  // 3) 8~12박: 짐을 날리고 질문 하나만 남는다. 악기도 비운다
  add(8, 'swish', { seconds: 0.4, gain: 1.2 }); add(8, 'air', { gain: 0.9 });
  each([8, 10], 'kick', { gain: 1 }); each([9, 11], 'snap', { gain: 0.65 });
  bass(8, 0, 0.5, 1); bass(9.5, 7, 0.3, 0.75); bass(10, 5, 0.4, 0.85, -2); bass(11.25, -5, 0.14, 0.75); bass(11.5, -2, 0.3, 0.9);
  add(9, 'glass', { pitch: 'D6', gain: 1 });                                                         // 생각이 떠오른다
  guitar([[8.5, 'D5'], [9.25, 'G5'], [10.25, 'A#4'], [10.75, 'C5']], 0.75);

  // 4) 12~22박: 붙이고, 떨어지고, 다시. 시도할수록 음이 높아지고 촘촘해진다
  const CLIMB = ['G4', 'G4', 'A#4', 'C5', 'G4', 'A#4', 'C5', 'D5', 'A#4', 'C5', 'D5', 'F5', 'G4', 'A#4', 'C5', 'D5', 'F5', 'G5', 'A#5', 'D6'];
  story.tries.forEach((b, i) => add(b, 'paper', { pitch: CLIMB[i], gain: 1.1, pan: i % 2 ? 0.3 : -0.3, onGrid: true }));
  add(12, 'tap', { pitch: 'D3', gain: 1 });                                                           // 첫 패치가 바닥에 떨어진다
  hook(12, 22);
  each([12, 14, 15.5, 16, 18, 19.5, 20, 21], 'kick', { gain: 0.98 }); each([13, 15, 17, 19], 'snap', { gain: 0.85 });
  hats(16, 20, 0.8);
  const Gm = ['F3', 'A#3', 'D4', 'A4'];
  add(16, 'chord', { pitches: Gm, seconds: 0.4, gain: 0.8 }); each([17.25, 19.25], 'chord', { pitches: Gm, seconds: 0.12, gain: 0.65 });
  add(20, 'chord', { pitches: ['F#3', 'C4', 'D4', 'A4'], seconds: 0.35, gain: 0.85 });               // 풀리지 않은 화음으로 조바심을 낸다
  [20.5, 21, 21.25, 21.5, 21.75].forEach((b, i) => add(b, 'snap', { gain: 0.45 + 0.1 * i, onGrid: true }));

  // 5) 22~24박: 정적. 마지막 실패 한 장이 톡
  add(story.lastDrop, 'paper', { pitch: 'G3', gain: 0.85 });

  // 6) 24~40박: 착! 같은 소절이 장조로 돌아온다
  add(24, 'stick', { gain: 1.25 }); add(24, 'swish', { seconds: 0.4, gain: 1.2 }); add(24, 'air', { gain: 1.1 });
  hook(24, 40, { gain: 1.1, bite: 1.3 });
  for (let b = 24; b < 40; b++) if (b !== 35) add(b, 'kick', { gain: b % 2 ? 0.9 : 1.08 });
  each([26.5, 30.5, 34.5, 38.5], 'kick', { gain: 0.8 });
  for (let b = 25; b < 40; b += 2) add(b, 'snap', { gain: 1.08 });
  hats(24, 40, 1);
  for (let b = 28.5; b < 40; b++) add(b, 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  const VOICING = { 24: ['G3', 'B3', 'D4', 'A4'], 28: ['E3', 'G3', 'B3', 'D4', 'F#4'], 32: ['E3', 'G3', 'C4', 'D4', 'B4'], 36: ['F#3', 'A3', 'D4', 'E4'], 38: ['E3', 'G3', 'C4', 'D4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 1, bright: 1.35 });
    if (+b < 36) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  each([25, 26, 27], 'tap', { pitch: 'G3', gain: 0.8 });
  add(28, 'tap', { pitch: 'D4', gain: 1.1, pan: 0.35 }); add(29.5, 'swish', { gain: 0.9 }); add(30, 'stick', { gain: 1.15, pan: 0.25 }); // 손님이 오고, 패치가 건너간다
  add(32, 'book', { pitch: 'C3', gain: 1.25 }); add(32, 'air', { gain: 0.9 });
  add(36, 'stick', { gain: 0.8 }); add(36, 'air', { gain: 0.9 });
  each([33, 37], 'tap', { pitch: 'G3', gain: 0.8, pan: -0.35 }); each([35, 39], 'tap', { pitch: 'D4', gain: 0.8, pan: 0.35 }); each([34, 38], 'book', { pitch: 'C3', gain: 0.7 });
  guitar([[25.25, 'B4'], [25.75, 'D5'], [27.25, 'G5'], [27.75, 'F#5'], [29.25, 'E5'], [31.25, 'B4'], [31.75, 'D5'], [33.25, 'E5'], [33.75, 'G5'], [35.25, 'D5'], [35.5, 'E5'], [37.25, 'F#5'], [37.75, 'A5'], [39.25, 'G5'], [39.5, 'E5']], 0.75);
  growl(26, 'G2', 0.2, 0.9); growl(27, 'D3', 0.13, 0.9); growl(28.75, 'E2', 0.2, 0.9); growl(31, 'B2', 0.2, 0.95, -2);
  growl(32.25, 'C3', 0.3, 1); growl(35, 'G2', 0.13, 0.95); growl(36.25, 'D3', 0.3, 1); growl(38.25, 'C3', 0.2, 1, -3);

  // 7) 40~44박: 하나씩 떠나고 다시 혼자. 베이스가 첫 박으로 끌어당긴다
  add(40, 'chord', { pitches: ['G3', 'B3', 'D4', 'A4'], seconds: 0.5, gain: 0.9 });
  bass(40, 0, 0.35, 1); bass(40.5, 0, 0.15, 0.6); bass(41.5, 7, 0.3, 0.8); bass(42, 5, 0.3, 0.8); bass(43.25, -5, 0.14, 0.75); bass(43.5, -2, 0.3, 0.95);
  each([40, 41, 42], 'kick', { gain: 0.88 }); each([41, 43], 'snap', { gain: 0.7 });
  add(40, 'swish', { gain: 0.9 }); add(41, 'swish', { gain: 0.9, pan: 0.5 });
  add(42, 'peel', { gain: 1 }); add(43, 'swish', { seconds: 0.4, gain: 0.7 });

  // 한 박에 열 개를 넘으면 가장 여린 하이햇부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const hat = here().filter((c) => c.kind === 'hat').sort((x, y) => x.gain - y.gain)[0];
      if (!hat) break;
      sounds.splice(sounds.indexOf(hat), 1);
    }
  }
  return sounds;
}
