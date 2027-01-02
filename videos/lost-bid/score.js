// "넷플릭스는 인수전에서 졌는데, 4조 원을 받았대요"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 펑크(funk) 그루브. 마디 첫 박에 킥과 베이스가 함께 꽂히고 나머지는 엇박으로 비켜 친다. 주인공은 왼쪽의 와우 기타, 대답은 오른쪽의 브라스다.
//   기타는 놓친 쪽, 브라스는 산 쪽: 24~33박 번갈아 값을 올리다가 34박에 기타가 먼저 멈춘다 / 98박 둘이 같은 리듬으로 걷는다 / 108박 처음으로 온 소절이 함께 터진다.
// 물체 소리: 필름 통 panel, 값 판 book, 계약서 paper, 접시 plate, 동전 coin, 수레 wheel.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.halt), toFrame(story.load)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 22, LAZY = 7;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 그림과 만나는 소리는 늦추지 않는다
// 화음: [뿌리, 한 옥타브 위, 다섯째, 일곱째, 넷째], 브라스가 부는 음
const CHORD = {
  d: { bass: ['D2', 'D3', 'A2', 'C3', 'G2'], horn: ['F4', 'C5', 'E5'] }, g: { bass: ['G1', 'G2', 'D2', 'F2', 'C2'], horn: ['F4', 'B4', 'E5'] },
  b: { bass: ['A#1', 'A#2', 'F2', 'G#2', 'D#2'], horn: ['D4', 'G#4', 'C5'] }, a: { bass: ['A1', 'A2', 'E2', 'G2', 'D2'], horn: ['C#4', 'G4', 'C5'] },
  D: { bass: ['D2', 'D3', 'A2', 'C3', 'G2'], horn: ['F#4', 'C5', 'E5', 'A5'] }, G: { bass: ['G1', 'G2', 'D2', 'F2', 'C2'], horn: ['F4', 'B4', 'E5', 'A5'] },
};
const ORDER = [...'ddgdddddgdddaDddgdbGdaddgdaDGDbadgDGDdgada'];   // 네 박마다 하나. 대문자는 밝은 화음(답과 결론)
// 두 마디(8박) 무늬: [박, 음, 세기, 길이]
const BASS = [[0, 0, 1, 0.24], [0.75, 1, 0.7, 0.05], [1.25, 3, 0.7, 0.06], [1.5, 0, 0.9, 0.1], [2.25, 2, 0.6, 0.05], [2.5, 3, 0.9, 0.11], [2.75, 1, 0.75, 0.05], [3.5, 2, 0.75, 0.07], [3.75, 3, 0.8, 0.07],
  [4, 0, 1, 0.16], [4.75, 1, 0.75, 0.05], [5.5, 3, 0.85, 0.1], [5.75, 1, 0.75, 0.05], [6.5, 0, 0.95, 0.1], [7, 4, 0.7, 0.07], [7.25, 2, 0.75, 0.07], [7.5, 3, 0.85, 0.07], [7.75, 1, 0.8, 0.05]];
const KICKS = [[0, 1], [0.75, 0.5], [2.5, 0.95], [4, 1], [5.5, 0.65], [6.5, 0.95], [7.25, 0.5]];
const GHOSTS = [[1.75, 0.28], [2.25, 0.34], [3.75, 0.3], [5.25, 0.28], [6.25, 0.34]];
const HATS = [[0, 0.7], [0.5, 1.1], [1.5, 1]], CHICKS = [[0.25, 0.6, 1], [0.5, 1, 0], [0.75, 0.55, 1], [1.25, 0.65, 1], [1.5, 0.8, 0], [1.75, 0.8, 1]];
// 기억나는 한 소절: 첫 박은 베이스에 비워 주고 그다음에 말을 건다 [박, 음, 길이, 세기, 미끄러짐]
const RIFF = [[0.5, 'D4', 0.08, 0.85], [0.75, 'F4', 0.07, 0.75], [1.25, 'G4', 0.08, 0.9], [1.5, 'G#4', 0.06, 0.75], [1.75, 'A4', 0.24, 1.05, -2], [2.75, 'C5', 0.08, 0.95], [3, 'A4', 0.08, 0.8], [3.5, 'G4', 0.12, 0.95],
  [4.25, 'D4', 0.06, 0.7], [4.5, 'F4', 0.08, 0.85], [4.75, 'D4', 0.06, 0.7], [5.5, 'C5', 0.09, 0.95], [5.75, 'D5', 0.3, 1.1, -2], [6.75, 'C5', 0.07, 0.8], [7, 'A4', 0.08, 0.85], [7.25, 'G4', 0.07, 0.75], [7.5, 'F4', 0.13, 0.95]];
// 온 소절을 부는 브라스: [박, 길이, 세기, 올릴 반음, 끝에서 떨어지는 반음]
const HOOK = [[0, 0.09, 0.95], [1.5, 0.08, 0.85], [1.75, 0.3, 1.05], [3.5, 0.08, 0.8, -2], [3.75, 0.15, 0.95], [4.75, 0.08, 0.85], [5, 0.09, 0.9], [5.5, 0.09, 0.95, 1], [6, 0.45, 1.1, 0, 5]];
const TEASE = [[3.5, 0.08], [3.75, 0.1], [7.75, 0.08]];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const up = (n, k = 0) => { const v = NAMES.indexOf(n.slice(0, -1)) + 12 * n.at(-1) + k; return `${NAMES[v % 12]}${Math.floor(v / 12)}`; };

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const at = (b) => CHORD[ORDER[Math.floor(b / 4)]];
  const horns = (b, seconds, gain, { shift = 0, fall = 0, bright = 1, pan = 0.2, grid = false } = {}) => add(b, 'brass', { pitches: at(b).horn.map((n) => up(n, shift)), seconds, gain, bright, pan, ...(fall ? { fall } : {}), onGrid: grid });
  const say = (b, pitch, gain = 1, { seconds = 0.09, slide = 0, pan = -0.25, ...more } = {}) => add(b, 'wah', { pitch, seconds, gain: 1.55 * gain, pan, ...(slide ? { slide } : {}), ...more });
  const sunny = (b) => at(b).horn.length === 4, lift = (b, n) => (sunny(b) && n.startsWith('F') && at(b) === CHORD.D ? up(n, 1) : n);

  // 구간마다 두께: riff 와우 기타, hook 온 소절 브라스, tease 살짝 부는 브라스, chick 긁는 기타, hat, big 크기, soft 박수 없이, thin 베이스 첫 박만
  const PARTS = [
    [0, 8, { riff: 1, hat: 1, chick: 0.9 }], [8, 17, { riff: 0.9, hat: 0.9, chick: 1, tease: 0.8 }], [17, 23, { hat: 1, chick: 1, tease: 1 }], [23, 32, { hat: 1.1, chick: 0.7, big: 1.03 }], [32, 34, { hat: 1, chick: 0.9 }], [34, 36, { soft: 1, chick: 1 }], [36, 41, { hat: 1, chick: 1 }],
    [41, 43, { hat: 0.8, chick: 1 }], [43, 46, { thin: 1, soft: 1, hat: 0.7 }], [46, 51, { hat: 0.9, chick: 1, tease: 0.8 }], [51, 53, { chick: 0.9, soft: 1 }], [53, 57, { hat: 1.1, chick: 0.8, big: 1.05 }], [57, 66, { riff: 0.95, hat: 1, chick: 0.9 }],
    [66, 70, { hat: 0.9, chick: 1 }], [70, 73, { thin: 1, hat: 0.7 }], [73, 76.5, { soft: 1, hat: 0.9, chick: 0.9 }], [77, 81, { hook: 1.15, hat: 1.2, chick: 0.9, big: 1.08 }], [81, 84.5, { riff: 0.85, chick: 1, soft: 1 }], [84.5, 88, { hat: 0.9, chick: 1 }],
    [88, 90, { hat: 0.9, chick: 1 }], [90, 96, { hat: 1, chick: 0.8 }], [96, 98, { hat: 0.9, chick: 1, soft: 1 }], [98, 107, { riff: 1, hat: 1.1, chick: 0.7 }],
    [108, 119, { riff: 0.95, hook: 1.35, hat: 1.25, chick: 0.9, big: 1.14 }], [119, 126, { thin: 1, hat: 0.9, chick: 0.9 }], [126, 135, { hat: 1, chick: 1, soft: 1 }],
    [135, 146, { hook: 1.2, riff: 0.8, hat: 1.15, chick: 0.9, big: 1.08 }], [146, 153, { riff: 1, hat: 0.9, chick: 1 }], [153, 155, { hat: 0.9, chick: 1 }], [157, 160, { hat: 1, chick: 1, tease: 1 }], [160, 168, { riff: 1, hat: 1, chick: 0.9 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1;
    loop(from, to, 8, p.thin ? KICKS.filter(([b]) => [0, 2.5, 4, 6.5].includes(b)) : KICKS, (b, v) => add(b, 'kick', { gain: 1.55 * v * q }));
    loop(from, to, 8, p.thin ? BASS.filter(([b]) => [0, 2.5, 3.5, 4, 6.5, 7.5].includes(b)) : BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: at(b).bass[o], seconds, gain: 1.38 * v * q, bite: o === 1 ? 1.5 : 1.2, ...(o === 1 ? { slide: -3 } : {}) }));
    loop(from, to, 2, [[1]], (b) => { add(b, 'snare', { gain: (p.soft ? 1.5 : 2.1) * q, shift: LAZY }); if (!p.soft) add(b, 'snap', { gain: 2.2 * q, shift: LAZY }); });
    if (!p.soft && !p.thin) loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.35 * v, pan: -0.12 }));
    if (p.hat) { loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.4 * p.hat * v, pan: 0.28 })); loop(from, to, 4, [[3.5]], (b) => add(b, 'hat', { gain: 1.7 * p.hat, seconds: 0.15, pan: 0.28 })); }
    if (p.chick) loop(from, to, 2, p.riff || p.hook ? CHICKS.filter(([b]) => b % 0.5) : CHICKS, (b, v, u) => add(b, 'chick', { gain: 1.5 * p.chick * v, pan: 0.42, up: u }));
    if (p.riff) loop(from, to, 8, RIFF, (b, n, sec, v, slide = 0) => say(b, lift(b, n), v * p.riff, { seconds: sec, slide }));
    if (p.tease) loop(from, to, 8, TEASE, (b, sec) => horns(b, sec, 1.35 * p.tease, { bright: 0.55, pan: 0.35 }));
    if (p.hook) loop(from, to, 8, HOOK, (b, sec, v, shift = 0, fall = 0) => horns(b, sec, 1.45 * v * p.hook, { shift, fall }));
  }
  // 마디 끝을 채워 다음 장면으로 넘긴다
  for (const b of [8, 23, 53, 77, 98, 135, 146, 160, 168]) [[0.75, 0.7], [0.5, 1], [0.25, 1.3]].forEach(([d, v]) => add(b - d, 'snare', { gain: v, pan: 0.1 }));

  // ── 기타와 브라스의 대화 ──
  const line = (notes, gain = 1, pan) => notes.forEach(([b, n, sec = 0.09, slide = 0]) => say(b, n, gain, { seconds: sec, slide, ...(pan === undefined ? {} : { pan }) }));
  line([[17.5, 'A4'], [17.75, 'C5'], [18.25, 'D5', 0.2, -2], [19.5, 'C5'], [19.75, 'A4'], [20.25, 'G4', 0.14], [21.5, 'F4'], [21.75, 'G4'], [22.25, 'A4', 0.18, -2]], 0.95);
  // 값 부르기: 기타가 부르면 브라스가 더 높게 받는다
  ['D4', 'F4', 'G4', 'A4', 'C5'].forEach((n, i) => { const b = 24 + 2 * i, v = 0.95 + 0.05 * i; say(b, n, v, { seconds: 0.07 }); say(b + 0.25, n, 0.75 * v, { seconds: 0.06 }); say(b + 0.5, up(n, 3), 1.1 * v, { seconds: 0.16, slide: -2 }); if (i < 4) { add(b + 1, 'brass', { pitches: ['F4', 'A4', 'C5'].map((x) => up(x, [0, 2, 3, 5][i])), seconds: 0.07, gain: 1.35 * v, pan: 0.35, onGrid: true }); add(b + 1.5, 'brass', { pitches: ['F4', 'A4', 'C5'].map((x) => up(x, [2, 3, 5, 7][i])), seconds: 0.16, gain: 1.5 * v, pan: 0.35, onGrid: true }); } });
  say(s.down, 'D4', 1.15, { seconds: 0.4, slide: 7, up: 0 });                            // 기타가 번호판을 내려놓는다
  [[35.5, 0.08, 1], [35.75, 0.14, 1.1], [37.5, 0.08, 1.1], [37.75, 0.08, 1.1]].forEach(([b, sec, v]) => horns(b, sec, 1.25 * v)); horns(s.pick, 0.34, 1.6, { fall: 3, grid: true }); horns(40.5, 0.08, 1.1); horns(40.75, 0.1, 1.2);
  line([[41.5, 'D4'], [41.75, 'F4'], [42.25, 'G4'], [42.5, 'G#4'], [42.75, 'A4'], [44.5, 'A4', 0.16], [45.25, 'G4'], [45.5, 'F4', 0.14], [47.5, 'D4'], [47.75, 'F4'], [48.25, 'G4', 0.14], [49.5, 'F4'], [49.75, 'D4', 0.16], [51.5, 'D4'], [51.75, 'F4'], [52.25, 'A4'], [52.5, 'C5', 0.12]], 0.95);
  [0, 1, 2, 3].forEach((i) => add(s.owe + i / 4, 'brass', { pitches: ['F4', 'A4', 'C5'].map((n) => up(n, [0, 2, 3, 5][i])), seconds: 0.07, gain: 1.3 + 0.1 * i, pan: 0.15, onGrid: true })); horns(s.owe + 1, 0.4, 1.7, { fall: 4, grid: true }); line([[55.5, 'C5'], [55.75, 'D5', 0.2, -2], [56.5, 'C5'], [56.75, 'A4']], 0.95);
  // 주가: 한 계단씩 주르륵, 그리고 한 번에 튀어 오른다
  line([[66.5, 'A4'], [66.75, 'A4'], [67.25, 'C5', 0.14], [68.5, 'A4'], [68.75, 'A4'], [69.25, 'C5', 0.14]], 0.9); [[s.sink, 'A4'], [s.sink + 1, 'F4'], [s.low, 'D4']].forEach(([b, n]) => { say(b, n, 1.15, { seconds: 0.32, slide: 3, up: 0 }); });
  line([[73.5, 'D4'], [73.75, 'D4'], [74.5, 'D4'], [74.75, 'F4'], [75.25, 'D4'], [75.5, 'F4'], [75.75, 'G4'], [76, 'A4'], [76.25, 'C5'], [76.5, 'D5'], [76.75, 'F5']], 0.95); horns(s.jump, 0.2, 1.7, { grid: true });
  line([[84.5, 'D5', 0.3, -3], [85.5, 'C5'], [85.75, 'A4'], [86.25, 'G4', 0.12], [86.75, 'G#4', 0.07], [87, 'A4', 0.2], [88.5, 'D4'], [88.75, 'F4'], [89.25, 'G4', 0.14]], 1);
  // 세 쌍이 저마다 다툰다
  for (let i = 0; i < 6; i++) { const b = s.pairs + i, n = ['D4', 'F4', 'G4', 'A4', 'C5', 'D5'][i]; say(b, n, 0.95, { seconds: 0.07 }); say(b + 0.25, n, 0.7, { seconds: 0.06 }); add(b + 0.5, 'brass', { pitches: ['F4', 'A4', 'C5'].map((x) => up(x, [0, 2, 3, 5, 7, 8][i])), seconds: 0.08, gain: 1.2, bright: 0.8, pan: 0.35, onGrid: true }); }
  line([[96.25, 'C5'], [96.5, 'A4'], [96.75, 'G4'], [97.25, 'F4', 0.12]], 0.9);
  loop(98, 106.5, 8, RIFF.filter((_, i) => [4, 7, 12, 16].includes(i)), (b, _, sec) => horns(b, Math.min(sec, 0.14), 1.05, { bright: 0.7, pan: 0.35 }));   // 나란히 걷는 동안 같은 자리를 함께 짚는다
  horns(s.load, 0.35, 1.9, { grid: true }); horns(s.gap, 0.5, 1.9, { fall: 6, grid: true }); say(s.gap, 'A5', 1.2, { seconds: 0.35, slide: -3 });
  // 빚이 얹힐 때마다 브라스가 한 계단씩 주저앉는다
  [[s.w1, 0], [s.w2, -2], [s.w3, -4], [s.w4, -5]].forEach(([b, k]) => add(b, 'brass', { pitches: ['A3', 'D4', 'F4'].map((n) => up(n, k)), seconds: 0.24, gain: 1.5, bright: 0.6, fall: 3, pan: 0.25, onGrid: true })); line([[119.5, 'D4'], [119.75, 'F4', 0.14], [124.5, 'F4'], [124.75, 'D4'], [125.25, 'C4', 0.16]], 0.9);
  // 더 좋은 회사가 지나간다: 기타가 꼬드기고 브라스는 손만 뻗는다
  line([[126.5, 'A4'], [126.75, 'C5'], [127.25, 'D5'], [127.5, 'F5'], [127.75, 'G5'], [s.better, 'A5', 0.34, -3], [129.5, 'G5'], [129.75, 'F5'], [130.25, 'D5', 0.16], [131.5, 'F5'], [131.75, 'D5'], [132.25, 'C5', 0.16]], 0.95); horns(130.75, 0.08, 1.1, { bright: 0.5 }); horns(132.75, 0.08, 1.1, { bright: 0.5 }); horns(s.gone, 0.45, 1.3, { bright: 0.5, fall: 7, grid: true }); line([[134.25, 'D4'], [134.5, 'F4'], [134.75, 'A4']], 0.9);
  // 안 주던데요: 다 멈추고 하이햇만. 기타가 "와우" 하고 어이없어한다
  for (let i = 0; i < 4; i++) add(155 + i / 2, 'hat', { gain: i % 2 ? 1.5 : 1, pan: 0.28 }); add(155, 'kick', { gain: 1.5 }); say(155.5, 'D5', 1.15, { seconds: 0.4, slide: -4, up: 0 }); say(156.5, 'D4', 1, { seconds: 0.06 }); say(156.75, 'D4', 0.9, { seconds: 0.06 });
  line([[157.5, 'D4'], [157.75, 'F4'], [158.25, 'G4'], [158.5, 'A4'], [159.25, 'C5'], [159.5, 'D5', 0.14]], 0.95);

  const music = sounds.length, L = -0.4, R = 0.4;
  // ── 물체 소리 ──
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan, onGrid: true });
  const past = (b, gain = 1, pan = 0, seconds = 0.32) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.6 * gain, onGrid: true }); hit(b, 'tom', 'D2', 1.6 * gain); };
  const reel = (b, gain = 1, pan = 0) => { hit(b, 'panel', 'D2', 2 * gain, pan); hit(b, 'clunk', 'A2', 1.6 * gain, pan); };
  const gavel = (b, gain = 1, pan = 0) => { hit(b, 'book', 'D3', 2.2 * gain, pan); hit(b, 'clunk', 'D3', 1.5 * gain, pan); };
  const COIN = ['D6', 'F6', 'A6', 'D7'];
  past(s.leave - 0.25, 1); past(8.5, 0.8, L); reel(s.reel); boom(s.reel, 0.9); hit(s.contract, 'paper', 'D5', 2); past(s.contract - 0.25, 0.6); hit(s.contract + 0.5, 'book', 'F3', 1.2);
  boom(s.seal, 1); gavel(s.seal, 1.2);
  for (let i = 0; i < 6; i++) hit(s.open + 0.25 + i / 4, 'wheel', undefined, 1.6, 0.2); for (let i = 0; i < 4; i++) hit(s.shut + i / 4, 'wheel', undefined, 1.5, 0.2);
  past(s.rival - 0.5, 1.4, 0.5); boom(s.rival, 0.9); [s.bid1, s.bid2, s.bid3].forEach((b, i) => { gavel(b, 1 + 0.12 * i, 0.15); hit(b, 'tom', ['D2', 'F2', 'A2'][i], 1.4 + 0.15 * i, 0.2); });
  hit(s.down, 'clunk', 'F3', 1.8, L); hit(s.down + 0.25, 'stick', undefined, 1.2, L); for (let i = 0; i < 3; i++) hit(s.pick - 0.75 + i / 4, 'wheel', undefined, 1.6, 0.1 + i * 0.15); reel(s.pick, 1, R); boom(s.pick, 1);
  hit(s.tear, 'paper', 'D5', 3); add(s.tear, 'peel', { gain: 2, onGrid: true }); boom(s.tear, 1); past(44.25, 0.7); hit(s.dish, 'plate', 'A5', 2.2, -0.1); boom(s.dish, 0.6);
  for (let i = 0; i < 4; i++) { hit(s.owe + i / 4, 'book', ['D3', 'F3', 'A3', 'D4'][i], 1.5); hit(s.pay + i / 2, 'coin', COIN[i], 3, 0.1 - i * 0.05); hit(s.pay + i / 2, 'tom', ['D2', 'F2', 'A2', 'D3'][i], 1.1, 0.1); hit(s.coins + i / 2, 'coin', COIN[i], 3, 0.35); hit(s.coins + i / 2, 'tom', ['D2', 'F2', 'A2', 'D3'][i], 1.1, 0.2); } boom(s.owe + 1, 0.9);
  past(s.part - 0.25, 1); [s.sink, s.sink + 1, s.low].forEach((b, i) => hit(b, 'tom', ['D3', 'A2', 'D2'][i], 1.6)); boom(s.low, 0.9); boom(s.jump, 1.2); past(s.jump - 0.25, 1.2); hit(s.jump, 'pop', 'F5', 1.8, 0.3);
  past(s.alone - 0.25, 0.9); hit(s.shrug, 'pop', 'D4', 1.6, -0.2); past(s.pairs - 0.5, 0.9); for (let i = 0; i < 3; i++) { hit(s.pairs + i, 'pop', ['D5', 'F5', 'A5'][i], 1.8, (i - 1) * 0.45); hit(s.pairs + i + 0.25, 'clunk', 'F3', 1.2, (i - 1) * 0.45); } hit(s.one + 0.5, 'pop', 'A4', 1.6);
  for (let i = 0; i < 32; i++) { const b = s.walk + i / 4; if (i % 2 === 0 && b < s.halt - 0.5) hit(b, 'step', i % 4 ? 'D3' : 'B2', i % 4 ? 1 : 1.5, i % 4 ? 0.3 : -0.3); } add(s.halt, 'swell', { pitches: ['D3', 'F3', 'A3'], seconds: 1.0, gain: 0.7 });
  add(s.load, 'air', { gain: 1 }); boom(s.load, 1.3); reel(s.load, 1.2, 0.1); for (let b = s.load + 1; b < s.gap; b++) { hit(b, 'step', 'B2', 1.5, -0.3); hit(b + 0.25, 'wheel', undefined, 1.5, 0.35); } boom(s.gap, 1.2); hit(s.gap, 'chop', undefined, 1.6);
  past(s.solo - 0.25, 1); [s.w1, s.w2, s.w3, s.w4].forEach((b, i) => { hit(b, 'clunk', ['D3', 'C3', 'A#2', 'A2'][i], 2.2, 0.2); hit(b, 'tom', ['D2', 'C2', 'A#1', 'A1'][i], 1.6, 0.2); hit(b, 'coin', 'A5', 1, 0.2); });
  past(s.better - 0.5, 1.5, 0.5, 0.5); hit(s.better, 'pop', 'A5', 1.5, 0.4); hit(128.625, 'clunk', 'F3', 1.2, 0.4); past(s.gone + 0.5, 1.5, 0.5, 0.5); boom(135, 1);
  for (let i = 0; i < 4; i++) { hit(s.refund + i, 'coin', COIN[i], 2.4, 0.2 + i * 0.1); past(s.refund + i + 0.25, 0.6, 0.5, 0.25); } boom(s.refund, 1);
  past(s.home - 0.25, 1); hit(s.lay, 'clunk', 'F3', 2.2, 0.35); hit(s.lay + 0.25, 'stick', undefined, 1.3, 0.35); hit(s.empty, 'plate', 'A5', 2.6, 0.3); hit(s.empty + 0.5, 'plate', 'A5', 1.1, 0.3); boom(s.big, 1); hit(s.big, 'clunk', 'D3', 1.8);

  // 물체 소리는 드럼과 소절보다 앞에 나서지 않는다
  const SOFT = { coin: 0.5, wheel: 0.5, step: 0.55, swish: 0.55, tom: 0.6, clunk: 0.6, plate: 0.7, swell: 1, air: 1, kick: 1 };
  sounds.forEach((c, i) => { if (i >= music) c.gain *= SOFT[c.kind] ?? 0.7; });
  // 같은 프레임에 같은 악기(음이 있는 것은 같은 음)가 겹치면 센 것만 남긴다. 브라스는 늘 한 덩어리만 분다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['tom', 'coin', 'step', 'clunk'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()].map((c) => { if (c.pitch === undefined) delete c.pitch; return c; });
  // 한 박에 열한 개를 넘으면 가장 여린 잔소리부터 뺀다. 기타, 베이스, 브라스는 빼지 않는다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 11) {
      const kind = ['wheel', 'step', 'tom', 'clunk', 'hat', 'chick', 'coin'].find((k) => here().filter((c) => c.kind === k).length > (['hat', 'chick'].includes(k) ? 1 : 0)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 53박, 77박, 108박, 135박에서 연다
  const LEVEL = [[0, 0.92], [8, 0.84], [17, 0.84], [23, 0.9], [34, 0.84], [43, 0.8], [53, 1], [57, 0.88], [66, 0.82], [77, 1.06], [81, 0.82], [90, 0.88], [98, 0.9], [108, 1.2], [119, 0.9], [126, 0.84], [135, 1.1], [146, 0.88], [155, 0.9], [160, 0.95]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return kept;
}
