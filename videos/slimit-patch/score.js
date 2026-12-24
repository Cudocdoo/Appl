// "이번엔 나에게"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { hops, moves, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return {
    ...frames,
    // hops: [바닥에 닿는 박자, 뛰는 물체, 높이]
    hops: hops.map(([beat, who, height]) => ({ frame: toFrame(beat), who, height })),
    // moves: [옮기기 시작, 도착, 인형의 가로 자리]
    moves: moves.map(([a, b, x]) => ({ from: toFrame(a), to: toFrame(b), x })),
    mixer: 'studio',
    silence: [[toFrame(story.freeze), toFrame(story.slip)], [toFrame(story.slip + 0.375), toFrame(story.stick)]], // 사이에 종이 한 장만
    lufs: -14.5,
    sounds: makeSounds({ story, toFrame }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 낮은 음을 딛고 한 옥타브 위로 톡 튀어 오른다.
const HOOK = [ // [박자, 반음(A에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.4, 1], [0.75, 12, 0.14, 0.7], [1.5, 10, 0.3, 0.9], [2, 7, 0.2, 0.75], [2.75, 3, 0.16, 0.6], [3, 5, 0.35, 0.95, -2],
  [4, 0, 0.4, 1], [4.75, 12, 0.14, 0.7], [5.5, 3, 0.3, 0.9], [6, 5, 0.2, 0.8], [6.5, 7, 0.4, 0.95, -2], [7.5, -2, 0.35, 0.85],
];
const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const fromA1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 9) / 12)); // 옥타브 숫자는 C에서 바뀐다
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const fit = (n) => (SCALE.includes(((n % 12) + 12) % 12) ? n : n - 1); // 음계 밖의 음은 반음 내린다
// 화음의 흐름: Am → F → C → G → Am
const ROOT = [[0, 0], [20, -4], [24, 3], [28, -2], [30, -4], [32, 0]];

function makeSounds({ story, toFrame }) {
  const sounds = [];
  const LEVEL = [[0, 0.76], [4, 0.72], [8, 0.76], [12, 0.8], [16, 1], [32, 0.78]]; // 앞은 눌러 두었다가 16박에서 연다
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춘다. onGrid는 그림과 만나는 소리라 늦추지 않는다
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const bass = (b, n, long, gain, slide = 0, bite = 1) => add(b, 'bass', { pitch: fromA1(n), seconds: long * 0.533, gain, slide, bite });
  const hook = (from, to, { gain = 1, bite = 1 } = {}) => {
    for (let base = from; base < to; base += 8) for (const [b, n, long, v, slide] of HOOK)
      if (base + b < to) bass(base + b, fit(n + last(ROOT, base + b)), long, v * gain, slide, bite);
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  const growl = (b, pitch, seconds, gain, slide = 0) => add(b, 'growl', { pitch, seconds, gain, slide });

  // 1) 0~4박: 인형 혼자. 발소리와 쪽지 두 장
  add(0, 'tap', { pitch: 'A3', gain: 1 }); add(2, 'tap', { pitch: 'E3', gain: 0.7 });
  each([0, 2], 'kick', { gain: 0.9 }); each([1, 3], 'snap', { gain: 0.5 });
  bass(0, 0, 0.35, 0.85); bass(1.5, 10, 0.2, 0.65); bass(2, 7, 0.2, 0.6); bass(3.25, -5, 0.15, 0.75); bass(3.5, -2, 0.35, 0.95);

  // 2) 쪽지가 붙을 때마다 종이 소리. 갈수록 높아진다
  const NOTE = ['A4', 'C5', 'A4', 'C5', 'D5', 'E5', 'G5', 'A4', 'C5', 'D5', 'E5', 'G5', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'];
  story.notes.forEach((b, i) => add(b, 'paper', { pitch: NOTE[i], gain: 1.1, pan: i % 2 ? 0.3 : -0.3, onGrid: true }));

  // 3) 4~14박: 베이스 소절, 하이햇, 화음이 차례로 들어온다
  hook(4, 14);
  each([4, 6, 7.5, 8, 10, 11.5, 12, 13], 'kick', { gain: 0.98 });
  each([5, 7, 9, 11], 'snap', { gain: 0.85 });
  hats(8, 14, 0.8);
  const Am = ['G3', 'C4', 'E4', 'B4'];
  add(8, 'chord', { pitches: Am, seconds: 0.4, gain: 0.8 }); each([9.25, 11.25], 'chord', { pitches: Am, seconds: 0.12, gain: 0.65 });
  add(12, 'chord', { pitches: ['G#3', 'D4', 'E4', 'B4'], seconds: 0.35, gain: 0.8 });             // 풀리지 않은 화음으로 조바심을 낸다
  [12.5, 13, 13.25, 13.5, 13.75].forEach((b, i) => add(b, 'snap', { gain: 0.45 + 0.1 * i, onGrid: true }));

  // 4) 14~16박: 정적. 쪽지 한 장이 툭
  add(story.slip, 'paper', { pitch: 'A3', gain: 0.85 });

  // 5) 16박: 착! 쪽지가 날아가고 패치가 붙는다
  add(16, 'stick', { gain: 1.25 }); add(16, 'swish', { seconds: 0.4, gain: 1.2 }); add(16, 'air', { gain: 1.1 });

  // 6) 16~32박: 같은 소절이 가장 크게 돌아온다
  hook(16, 32, { gain: 1.1, bite: 1.3 });
  for (let b = 16; b < 32; b++) if (b !== 27) add(b, 'kick', { gain: b % 2 ? 0.9 : 1.08 });      // 27박은 비워 28박을 키운다
  each([18.5, 22.5, 26.5, 30.5], 'kick', { gain: 0.8 });
  for (let b = 17; b < 32; b += 2) add(b, 'snap', { gain: 1.08 });
  hats(16, 32, 1);
  for (let b = 20.5; b < 32; b++) add(b, 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  const VOICING = { 16: ['G3', 'C4', 'E4', 'B4'], 20: ['F3', 'A3', 'C4', 'E4', 'G4'], 24: ['E3', 'G3', 'C4', 'D4', 'B4'], 28: ['G3', 'B3', 'D4', 'A4'], 30: ['F3', 'A3', 'C4', 'G4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 1, bright: 1.35 });
    if (+b < 28) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  // 물체가 닿는 순간마다 제 소리
  each([17, 18, 19], 'tap', { pitch: 'A3', gain: 0.8 });
  add(20, 'book', { pitch: 'A2', gain: 1.1, pan: -0.4 }); add(22, 'click', { gain: 1.1, pan: 0.4 }); // 가방, 노트북
  add(23.75, 'swish', { gain: 0.8 });
  add(26, 'book', { pitch: 'C3', gain: 1.25, pan: 0.3 }); add(26, 'air', { gain: 0.9 });             // 상자
  add(28, 'stick', { gain: 0.8 }); add(28, 'air', { gain: 0.9 });
  add(30, 'book', { pitch: 'C3', gain: 0.8, pan: 0.3 }); each([29, 31], 'tap', { pitch: 'A3', gain: 0.8, pan: -0.3 });
  // 베이스가 쉬는 자리에 기타와 윗베이스가 답한다
  [[21.25, 'C5'], [21.75, 'E5'], [23.25, 'A4'], [25.25, 'G5'], [25.75, 'E5'], [27.25, 'C5'], [27.5, 'D5'], [29.25, 'D5'], [29.75, 'G5'], [31.25, 'E5'], [31.5, 'C5']]
    .forEach(([b, pitch], i) => add(b, 'guitar', { pitch, gain: 0.75, pan: i % 2 ? 0.5 : -0.5 }));
  growl(18.5, 'A2', 0.13, 0.9); growl(19.5, 'E3', 0.2, 0.9, -2); growl(22.5, 'F2', 0.13, 0.9); growl(23.25, 'C3', 0.2, 0.9);
  growl(24, 'C3', 0.3, 1); growl(26.5, 'G2', 0.13, 0.9); growl(27.25, 'C3', 0.2, 1, -3); growl(28, 'G2', 0.3, 1); growl(30, 'F2', 0.3, 1); growl(31.25, 'C3', 0.2, 0.95, -3);

  // 7) 32~36박: 하나씩 걷힌다. 패치를 떼고, 베이스가 첫 박으로 끌어당긴다
  add(32, 'chord', { pitches: Am, seconds: 0.5, gain: 0.9 });
  bass(32, 0, 0.4, 1); bass(32.75, 12, 0.14, 0.65); bass(33.5, 10, 0.3, 0.8); bass(34, 7, 0.25, 0.8); bass(35.25, -5, 0.15, 0.75); bass(35.5, -2, 0.35, 0.95);
  each([32, 33, 34], 'kick', { gain: 0.88 }); each([33, 35], 'snap', { gain: 0.7 });
  add(33, 'swish', { gain: 0.9, pan: 0.5 });
  add(34, 'peel', { gain: 1 });
  add(35, 'swish', { seconds: 0.4, gain: 0.7 });
  // 한 박에 열 개를 넘으면 가장 여린 하이햇부터 뺀다
  for (let b = 0; b < 36; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const hat = here().filter((c) => c.kind === 'hat').sort((x, y) => x.gain - y.gain)[0];
      if (!hat) break;
      sounds.splice(sounds.indexOf(hat), 1);
    }
  }
  return sounds;
}
