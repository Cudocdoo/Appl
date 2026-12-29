// "1조를 하루 100만 원씩 쓰면?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 펑크(funk) 그루브. 마디 첫 박에 킥과 베이스가 함께 꽂히고 나머지는 엇박으로 비켜 친다. 주인공은 짧게 끊어 부는 브라스다.
//   돈을 쓸 때는 베이스 쪽(북, 종이 소리)이, 돈이 들어올 때는 브라스가 답한다.
//   40박 전에는 브라스를 한두 음만 살짝 들려주고(TEASE), 답에서 처음으로 온 소절(HOOK)을 분다.
//   20~28박 조선 장면은 피치카토가 가야금처럼 다섯 음 가락을 뜯는다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.open)]], lufs: -15, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 20, LAZY = 7;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 그림과 만나는 소리는 늦추지 않는다
// 화음: [베이스 뿌리, 한 옥타브 위, 다섯째, 일곱째], 브라스가 부는 음
const CHORD = {
  e: { bass: ['E1', 'E2', 'B1', 'D2'], horn: ['D4', 'G4', 'B4'] }, a: { bass: ['A1', 'A2', 'E2', 'G2'], horn: ['C#4', 'G4', 'B4'] },
  c: { bass: ['C2', 'C3', 'G2', 'A#2'], horn: ['E4', 'A#4', 'D5'] }, b: { bass: ['B1', 'B2', 'F#2', 'A2'], horn: ['D#4', 'A4', 'D5'] },
  E: { bass: ['E1', 'E2', 'B1', 'D2'], horn: ['D4', 'G#4', 'B4', 'E5'] }, A: { bass: ['A1', 'A2', 'E2', 'G2'], horn: ['C#4', 'G4', 'B4', 'E5'] },
  C: { bass: ['C2', 'C3', 'G2', 'A#2'], horn: ['E4', 'A#4', 'D5', 'G5'] }, D: { bass: ['D2', 'D3', 'A2', 'C3'], horn: ['F#4', 'C5', 'E5', 'A5'] },
};
const ORDER = [...'eeaeaeacab', ...'EEAEAECD', ...'eaeb'];  // 네 박마다 하나. 40박부터 밝은 화음
// 두 마디(8박) 무늬: [박, 음 또는 세기, …]
const BASS = [[0, 0, 1, 0.26], [0.75, 1, 0.6, 0.05], [1.5, 3, 0.8, 0.09], [1.75, 1, 0.7, 0.06], [2.5, 0, 0.95, 0.12], [3.25, 2, 0.6, 0.06], [3.5, 3, 0.85, 0.1], [4, 0, 1, 0.22], [5.25, 1, 0.65, 0.05], [5.5, 3, 0.8, 0.1], [6.5, 0, 0.95, 0.1], [6.75, 0, 0.55, 0.05], [7.25, 2, 0.7, 0.07], [7.5, 3, 0.85, 0.08], [7.75, 1, 0.75, 0.06]];
const KICKS = [[0, 1], [1.5, 0.6], [2.5, 0.95], [4, 1], [5.5, 0.65], [6.5, 0.95], [6.75, 0.5]];
const GHOSTS = [[1.75, 0.26], [2.25, 0.34], [3.75, 0.3], [5.75, 0.26], [6.25, 0.34]];
const HATS = [[0, 0.7], [0.5, 1.15], [1.5, 1]], CHICKS = [[0.25, 0.55, 1], [0.5, 1, 0], [0.75, 0.5, 1], [1.25, 0.6, 1], [1.75, 0.8, 1]];
const TEASE = [[3.5, 0.09], [7.25, 0.07], [7.5, 0.1]];
// "빠빠밥!": [박, 길이, 세기, 화음에서 올릴 반음, 끝에서 떨어지는 반음]
const HOOK = [[0, 0.09, 0.9], [0.25, 0.08, 0.8], [0.75, 0.3, 1.05], [2.75, 0.07, 0.8], [3, 0.08, 0.85, -2], [3.5, 0.22, 1], [4.5, 0.08, 0.85], [4.75, 0.08, 0.8, 1], [5.25, 0.09, 0.9, 2], [5.75, 0.42, 1.05, 0, 5]];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const up = (n, k = 0) => { const v = NAMES.indexOf(n.slice(0, -1)) + 12 * n.at(-1) + k; return `${NAMES[v % 12]}${Math.floor(v / 12)}`; };
const PENTA = ['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6', 'D7'];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan, onGrid: true });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const at = (b) => CHORD[ORDER[Math.floor(b / 4)]];
  const horns = (b, seconds, gain, { shift = 0, fall = 0, bright = 1, pan = 0.12, grid = true } = {}) => add(b, 'brass', { pitches: at(b).horn.map((n) => up(n, shift)), seconds, gain, bright, pan, ...(fall ? { fall } : {}), onGrid: grid });

  // 구간마다 두께: hat, chick 긁는 기타, tease 살짝 부는 브라스, hook 온 소절, big 크기, soft 박수 없이, thin 베이스 첫 박만
  const PARTS = [
    [0, 4, { hat: 1, chick: 1, tease: 1 }], [4, 8, { hat: 0.8, chick: 0.8 }], [8, 14, { hat: 1, chick: 1, tease: 1 }], [14, 19.5, { hat: 1.1, chick: 0.7, tease: 1, big: 1.04 }],
    [20, 28, { chick: 0.7, soft: 1 }], [28, 30, { hat: 0.7, soft: 1 }], [30, 34, { thin: 1, soft: 1 }], [34, 37, { hat: 0.7, chick: 0.8 }], [37, 38, { chick: 0.8, soft: 1 }],
    [40, 46, { hat: 1.2, chick: 1, hook: 1.25, big: 1.1 }], [46, 52, { hat: 0.8, chick: 1, soft: 1 }], [52, 54, { chick: 0.9, soft: 1 }], [54, 58, { hat: 1.1, chick: 0.9, hook: 1.35, big: 1.06 }],
    [58, 64, { hat: 1.1, chick: 1, big: 1.06 }], [64, 72, { hat: 1.2, chick: 0.9, hook: 1.4, big: 1.12 }], [72, 84, { hat: 1, chick: 1, tease: 1.3 }], [84, 88, { hat: 0.9, chick: 0.9 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1;
    loop(from, to, 8, p.thin ? KICKS.filter(([b]) => b % 4 === 0) : KICKS, (b, v) => add(b, 'kick', { gain: 1.55 * v * q }));
    loop(from, to, 8, p.thin ? BASS.filter(([b]) => b % 4 === 0 || b % 4 === 3.5) : BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: at(b).bass[o], seconds, gain: 1.5 * v * q, bite: o === 1 ? 1.5 : 1.15, ...(o === 1 ? { slide: -3 } : {}) }));
    if (!p.bare) loop(from, to, 2, [[1]], (b) => { add(b, 'snare', { gain: (p.soft ? 1.5 : 2.1) * q, shift: LAZY }); if (!p.soft) add(b, 'snap', { gain: 2.3 * q, shift: LAZY }); });
    if (!p.soft && !p.thin) loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.35 * v, pan: -0.12 }));
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.4 * p.hat * v, pan: 0.28 }));
    if (p.chick) loop(from, to, 2, CHICKS, (b, v, u) => add(b, 'chick', { gain: 1.5 * p.chick * v, pan: -0.42, up: u }));
    if (p.tease) loop(from, to, 8, TEASE, (b, sec) => horns(b, sec, 1.5 * p.tease, { bright: 0.5, pan: 0.3, grid: false }));
    if (p.hook) loop(from, to, 8, HOOK, (b, sec, v, shift = 0, fall = 0) => horns(b, sec, 1.45 * v * p.hook, { shift, fall }));
  }
  // 마디 끝을 채워 다음 장면으로 넘긴다
  for (const b of [8, 14, 34, 46, 58, 64, 72, 88]) [[0.75, 0.7], [0.5, 1], [0.25, 1.3]].forEach(([d, v]) => add(b - d, 'snare', { gain: v, pan: 0.1 }));
  // 조선 장면: 가야금처럼 뜯는 다섯 음 가락
  [[20, 'E4'], [20.5, 'G4'], [21, 'A4'], [21.75, 'B4'], [22, 'D5'], [22.5, 'B4'], [23, 'A4'], [23.5, 'G4'], [24, 'A4'], [24.5, 'E5'], [25, 'D5'], [25.75, 'B4'], [26, 'A4'], [26.5, 'G4'], [27, 'E4']].forEach(([b, n], i) => add(b, 'pizz', { pitch: n, gain: 1.05 + (i % 4 ? 0 : 0.25), pan: -0.1, seconds: 0.5 }));
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const past = (b, pan = 0, gain = 1.3, seconds = 0.34) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  const spend = (b, pan = 0.4, g = 1) => { hit(b, 'satchel', 'D3', 1.9 * g, pan); hit(b, 'paper', 'E4', 1.6 * g, pan); };          // 쇼핑백이 툭
  const pour = (from, to, n, pan, g = 1) => { for (let i = 0; i < n; i++) hit(Math.round((from + ((to - from) * i) / n) * 8) / 8, 'coin', PENTA[Math.min(9, Math.round((i * 9) / (n - 1)))], (2 + 0.6 * (i / n)) * g, pan + (i % 2 ? 0.2 : -0.2)); };   // 동전이 갈수록 높게 쏟아진다
  spend(2, 0.4); past(3.75, 0, 1); [s.buy1, s.buy2].forEach((b, i) => { hit(b - 0.5, 'coin', 'B5', 1.8, -0.4); spend(b, i ? 0.4 : 0, 1.1); hit(b, 'tom', i ? 'E3' : 'B2', 1.6, 0); });
  for (let i = 0; i < 7; i++) { spend(s.pile + i / 2, 0.4, 0.95); hit(s.pile + i / 2, 'tom', ['E3', 'E3', 'G3', 'G3', 'A3', 'A3', 'B3'][i], 1.1, 0.2); }
  hit(s.glance, 'step', 'A3', 1.7, 0); for (let i = 0; i < 20; i++) { hit(s.rush + i / 4, 'paper', ['E4', 'G4', 'A4', 'B4'][i % 4], 1.6 + 0.03 * i, 0.4); if (i % 2 === 0) hit(s.rush + i / 4, 'tom', ['E3', 'G3', 'A3', 'B3', 'D4'][Math.floor(i / 4)], 1.1 + 0.03 * i, 0.15); }
  hit(s.over, 'step', 'A3', 1.6, 0); past(s.sweep, 0.5, 1.8, 0.45); hit(s.gat, 'pop', 'E5', 1.9, 0); hit(s.gat, 'stick', undefined, 1.8, 0);
  for (let i = 0; i < 10; i++) hit(s.bundle + i / 2, 'loaf', ['D3', 'E3', 'G3', 'A3'][i % 4], 1.9, 0.4); hit(24, 'tom', 'E3', 1.6, 0); past(s.clear, 0.5, 1.6, 0.45); hit(s.back, 'pop', 'B4', 1.9, 0);
  hit(s.flop, 'panel', 'E2', 1.8); hit(s.flop, 'loaf', 'D3', 2.2); horns(s.flop + 0.5, 0.6, 1, { bright: 0.35, fall: 7, pan: 0.2 }); hit(31, 'coin', 'B5', 2, -0.4); spend(s.plop, 0.2, 1.15); hit(s.plop, 'boing', 'E4', 1.4, 0.2); hit(33, 'coin', 'D6', 2, -0.4);
  past(s.safe - 0.5, 0.4, 1.3); hit(s.safe, 'clunk', 'E3', 2.2, 0.3); hit(s.safe, 'step', 'E2', 2, 0.3); [0, 1, 2].forEach((i) => [0, 0.25, 0.5, 0.75].forEach((d, j) => hit(s.pour + i + d - (i === 2 ? 0 : 0), 'coin', ['E6', 'D6', 'B5', 'A5'][j], 1.7 - 0.2 * i, 0.4)));
  hit(s.shut, 'panel', 'E2', 1.7, 0.3); hit(s.shut, 'latch', undefined, 2.4, 0.3); add(s.hush, 'swell', { pitches: ['B3', 'D#4', 'A4'], seconds: 0.8, gain: 0.7 });
  // 답: 금고가 열리고 백 개가 쏟아진다
  add(s.open, 'latch', { gain: 2, pan: 0.3, up: -1, onGrid: true }); add(s.open, 'air', { gain: 1.1 }); hit(s.open, 'panel', 'E2', 1.7); pour(40.5, 43.5, 12, 0.2, 1.1); hit(44.5, 'coin', 'E6', 3.4, 0.2);   // 손에 든 동전을 던졌다 받는다
  for (let r = 0; r < 10; r++) { hit(s.wall + r / 2, 'coin', PENTA[r], 2.1, 0.2); hit(s.wall + r / 2, 'tom', ['E3', 'G3', 'A3', 'B3', 'D4'][Math.floor(r / 2)], 1.2, 0.1); }
  horns(51, 0.09, 1.2, { bright: 0.8 }); horns(51.5, 0.12, 1.3, { bright: 0.9, shift: 2 });
  // 쓰면 "둥" 하나, 들어오면 브라스와 동전
  hit(s.one, 'tom', 'E3', 2.4, -0.4); spend(s.one, -0.4, 1.2); [0, 0.25, 0.5].forEach((d, i) => hit(53 + d, 'coin', ['A5', 'B5', 'D6'][i], 2.2, 0.1 + 0.15 * i)); pour(s.rain1, s.rain1 + 1.25, 8, 0.2, 1.05); spend(s.out2, -0.4, 1); pour(s.rain2, s.rain2 + 1.25, 8, 0.2, 1.05); past(57.5, 0, 1.4);
  hit(s.cart, 'clunk', 'E3', 2, 0.3); for (let b = s.cart; b < s.turn; b += 0.5) hit(b, 'wheel', undefined, 1.5, 0.4); [58.5, 59, 59.5].forEach((b, i) => hit(b, 'tom', ['E3', 'G3', 'A3'][i], 1.9, 0.3));
  [s.more1, s.more2].forEach((b, i) => { pour(b - 0.25, b + 1, 6, -0.35, 1.1); [[0, 0.09], [0.25, 0.08], [0.75, 0.26]].forEach(([d, sec]) => horns(b + d, sec, 1.6 + 0.15 * i, { shift: 0, pan: -0.15 })); }); hit(61.5, 'tom', 'B3', 1.8, 0.3); hit(s.turn, 'step', 'A3', 1.8, 0);
  [s.rise1, s.rise2, s.rise3].forEach((b, i) => { hit(b, 'tom', ['E3', 'A3', 'D4'][i], 2, 0); pour(b, b + 1, 4, 0, 1); }); hit(69.5, 'step', 'E3', 1.8, 0); hit(s.shrug, 'stick', undefined, 1.8, 0);
  hit(s.home, 'coin', 'E6', 2.6, 0.35); past(s.home - 0.25, 0, 1); hit(s.hop, 'coin', 'B5', 2.3, 0.35); hit(80, 'coin', 'D6', 2.3, 0.35); past(s.again - 0.5, 0.5, 1.1); hit(s.again, 'step', 'D3', 1.7, 0.45); spend(s.again, 0.45, 0.9);

  // 물체 소리는 드럼과 소절보다 앞에 나서지 않는다
  const EVENTS = ['swell', 'air', 'brass', 'panel'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= c.kind === 'coin' ? 0.5 : 0.7; });
  // 한 박에 열 개를 넘으면 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = (kinds) => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1) && (!kinds || kinds.includes(c.kind)));
    while (here().length > 11) { const list = [here(['hat', 'chick']), here(['coin', 'paper', 'satchel']), here(['tom', 'snare'])].find((l) => l.length > 1); if (!list) break; sounds.splice(sounds.indexOf(list.sort((x, y) => x.gain - y.gain)[0]), 1); }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.88], [4, 0.82], [8, 0.76], [14, 0.8], [20, 0.74], [28, 0.78], [34, 0.76], [40, 1.2], [46, 0.88], [52, 0.78], [54, 1.08], [58, 1], [64, 1.12], [72, 0.9], [84, 0.86]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}
