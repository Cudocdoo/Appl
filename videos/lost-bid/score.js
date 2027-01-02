// "넷플릭스는 인수전에서 졌는데, 4조 원을 받았대요"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 미니멀 그루브. 주인공은 짧게 끊어 켜는 첼로 둘이다: 왼쪽 높은 첼로는 놓친 쪽, 오른쪽 낮은 첼로는 산 쪽.
//   23~34박 두 음씩 번갈아 값을 올리다가 34박에 왼쪽이 먼저 멈춘다 / 98박 둘이 한 소절을 나란히 켠다 / 108박 왼쪽은 앞으로 달리고 오른쪽은 반 박 늦게 따라온다.
// 물체 소리: 필름 통 panel, 값 판 book, 계약서 paper, 접시 plate, 동전 coin, 수레 wheel.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.halt), toFrame(story.load)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 16;                                      // 1/4박 뒷자리를 모든 악기가 똑같이 늦춘다(ms). 그림과 만나는 소리는 늦추지 않는다
// 기억나는 한 소절 [박, 음, 길이(초), 세기]. 묻고(0~4박), 조금 더 높이 대답한다(4~8박)
const HOOK = [[0, 'D3', 0.13, 1], [0.75, 'D3', 0.1, 0.7], [1.5, 'F3', 0.12, 0.85], [1.75, 'A3', 0.12, 0.9], [2.5, 'G3', 0.2, 1], [3.25, 'F3', 0.1, 0.65], [3.5, 'E3', 0.13, 0.8],
  [4, 'D3', 0.13, 1], [4.75, 'D3', 0.1, 0.7], [5.5, 'F3', 0.12, 0.85], [5.75, 'C4', 0.13, 0.95], [6.5, 'A#3', 0.2, 1], [7.25, 'A3', 0.28, 0.9]];
const SUNNY = { D3: 'F3', F3: 'A3', A3: 'C4', G3: 'A#3', E3: 'G3', C4: 'D4', 'A#3': 'C4' };            // 같은 소절을 밝은 쪽으로
const KICK = [[0, 1], [0.75, 0.55], [2.5, 0.9], [4, 1], [5.5, 0.75], [6.5, 0.9]];
const GHOST = [[1.75, 0.3], [3.75, 0.35], [7.75, 0.4]];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const shiftBy = (note, n) => { const i = NAMES.indexOf(note.slice(0, -1)) + 12 * Number(note.slice(-1)) + n; return `${NAMES[i % 12]}${Math.floor(i / 12)}`; };

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const bright = (b) => (b >= s.jump && b < s.alone) || (b >= 135 && b < s.home);
  const ROOT = (b) => (bright(b) ? ['F2', 'A#1', 'D2', 'A#1'] : ['D2', 'A#1', 'G1', 'A#1'])[Math.floor(b / 4) % 4];
  const bow = (b, pitch, gain = 1, { seconds = 0.13, pan = 0, ...more } = {}) => add(b, 'cello', { pitch, seconds, gain: 1.38 * gain, pan, ...more });
  const hook = (from, to, gain = 1, { up = 0, late = 0, pan = 0, skip = () => false, at = 0 } = {}) => { for (let base = Math.floor((from - at) / 8) * 8 + at; base < to; base += 8) HOOK.forEach(([b, n, sec, v], i) => { const t = base + b + late; if (t >= from && t < to && !skip(i)) bow(t, shiftBy(bright(t) ? SUNNY[n] : n, up), v * gain, { seconds: sec, pan }); }); };

  // 구간마다: kick 킥과 베이스, clap 박수, half 느린 박수, hat, rim, knock 첼로 나무통 두드리기, pad 길게 까는 낮은 첼로
  const PARTS = [
    [0, 8, { kick: 1, clap: 1, hat: 0.8 }], [8, 17, { kick: 0.95, clap: 0.9, knock: 0.8 }], [17, 23, { kick: 0.85, half: 0.9, hat: 0.8, rim: 0.6 }], [23, 32, { kick: 1, clap: 1, hat: 0.9, knock: 0.7 }], [32, 41, { kick: 0.95, clap: 0.95, rim: 0.7 }],
    [41, 51, { kick: 0.9, half: 1, knock: 0.9 }], [51, 57, { kick: 1.05, clap: 1.05, hat: 0.8, pad: 0.8 }], [57, 66, { kick: 0.95, clap: 0.95, hat: 0.8 }], [66, 76.5, { kick: 0.85, half: 0.95, rim: 0.8 }], [77, 81, { kick: 1.15, clap: 1.15, hat: 1, pad: 0.8 }],
    [81, 88, { kick: 0.85, clap: 0.85, knock: 0.9 }], [88, 98, { kick: 0.95, clap: 0.95, hat: 0.8 }], [98, 107, { kick: 1, clap: 1, hat: 0.8, knock: 0.9 }],
    [108, 119, { kick: 1.3, clap: 1.35, hat: 1.05, pad: 1, rim: 0.6 }], [119, 126, { kick: 1, half: 1.15, pad: 0.9, knock: 0.7 }], [126, 135, { kick: 0.85, clap: 0.85, hat: 0.9 }],
    [135, 146, { kick: 1.15, clap: 1.15, hat: 0.9, pad: 0.9 }], [146, 153, { kick: 0.95, clap: 0.9, knock: 0.9 }], [153, 155, { kick: 0.85, clap: 0.85, knock: 0.7 }], [157, 160, { kick: 0.95, clap: 0.95, hat: 0.7 }], [160, 168, { kick: 1, clap: 1, hat: 0.8 }],
  ];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => { add(b, 'kick', { gain: 1.45 * v * p.kick }); add(b, 'bass', { pitch: ROOT(b), seconds: b % 4 ? 0.14 : 0.26, gain: 1.05 * v * p.kick, bite: 0.6 }); });
    if (p.clap) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2 * p.clap }); add(b, 'snare', { gain: 1.25 * p.clap }); }); loop(from, to, 8, GHOST, (b, v) => add(b, 'snare', { gain: 1.1 * v * p.clap })); }
    if (p.half) loop(from, to, 4, [[2]], (b) => { add(b, 'snare', { gain: 1.6 * p.half }); add(b, 'snap', { gain: 1.9 * p.half }); });
    if (p.hat) loop(from, to, 1, [[0.25, 0.4], [0.5, 1], [0.75, 0.5]], (b, v) => add(b, 'hat', { gain: 1.1 * v * p.hat, pan: 0.2 }));
    if (p.rim) loop(from, to, 2, [[0.5, 0.8], [1.25, 0.55], [1.75, 0.8]], (b, v) => add(b, 'rim', { gain: 1.2 * v * p.rim, pan: 0.45 }));
    if (p.knock) loop(from, to, 2, [[0.5, 'G3', 0.8], [0.75, 'D3', 0.55], [1.5, 'G3', 0.9]], (b, n, v) => add(b, 'tap', { pitch: n, gain: 1.5 * v * p.knock, pan: -0.4 }));
    if (p.pad) loop(from, to, 4, [[0]], (b) => add(b, 'cello', { pitch: shiftBy(ROOT(b), ROOT(b).endsWith('1') ? 12 : 0), seconds: 1.5, gain: 0.55 * p.pad, bright: 0.35, pan: 0.15 }));
  }

  // ── 첼로 ──
  const L = -0.4, R = 0.4;
  hook(0, 8, 1); hook(8, 17, 0.95, { at: 1, pan: L });
  [[17.5, 'A3'], [18, 'D4'], [18.5, 'F4'], [18.75, 'E4'], [19.5, 'D4'], [20, 'A3'], [20.75, 'A#3'], [21, 'C4'], [21.5, 'D4'], [22.25, 'A3'], [22.5, 'F3']].forEach(([b, n], i) => bow(b, n, i % 3 ? 0.75 : 0.95, { pan: (i % 2 ? 0.2 : -0.2) }));
  // 값 부르기: 한 박에 두 음씩, 번갈아 한 칸 위로
  const BID = ['D3', 'E3', 'F3', 'G3', 'A3', 'A#3', 'C4', 'D4', 'E4', 'F4'];
  for (let i = 0; i < 9; i++) { const b = 24 + i, left = i % 2 === 0, n = BID[i]; bow(b, n, 0.85 + 0.04 * i, { pan: left ? L : R }); bow(b + 0.5, shiftBy(n, 7), 0.9 + 0.04 * i, { seconds: 0.16, pan: left ? L : R }); if (i > 2) bow(b + 0.25, n, 0.55, { seconds: 0.08, pan: left ? L : R }); }
  bow(23, 'D3', 0.9, { pan: L }); bow(33, 'F4', 0.7, { pan: L }); bow(s.down, 'D3', 1, { seconds: 0.5, slide: 7, pan: L });                                         // 왼쪽이 내려놓는다
  [[35, 'D4'], [35.5, 'A4'], [36.5, 'D4'], [36.75, 'F4'], [37.5, 'E4'], [s.pick, 'D4'], [39, 'A3'], [39.25, 'A3'], [39.75, 'D4'], [40.5, 'F4']].forEach(([b, n], i) => bow(b, n, i === 5 ? 1.1 : 0.8, { pan: R, seconds: i === 5 ? 0.3 : 0.13 }));
  [[41, 'D3'], [41.5, 'D3'], [42, 'F3'], [42.25, 'F3'], [42.5, 'G3'], [42.75, 'G#3']].forEach(([b, n], i) => bow(b, n, 0.75 + 0.06 * i, { pan: i % 2 ? R : L }));
  [[44.5, 'D3'], [45.25, 'F3'], [46, 'E3'], [46.5, 'D3'], [48, 'A2'], [48.75, 'A2'], [49.5, 'C3'], [50, 'D3'], [50.5, 'E3']].forEach(([b, n], i) => bow(b, n, 0.85, { pan: L / 2, seconds: i === 4 ? 0.3 : 0.14 }));
  bow(51, 'F3', 0.9); bow(51.75, 'F3', 0.65); bow(52.25, 'A3', 0.8); bow(52.5, 'C4', 0.9); ['D3', 'F3', 'A3', 'D4'].forEach((n, i) => bow(s.owe + i / 4, n, 0.95 + 0.06 * i)); bow(s.owe + 1, 'D4', 1.1, { seconds: 0.5 }); bow(55.5, 'C4', 0.8); bow(56, 'A3', 0.85); bow(56.5, 'F3', 0.75);
  hook(57, 66, 0.95, { at: 1, pan: R / 2 });
  // 주가: 계단처럼 내려가다 한 번에 튀어 오른다
  [[66, 'A3'], [66.5, 'A3'], [67.25, 'A3'], [68, 'A3'], [68.5, 'A#3'], [69.25, 'A3']].forEach(([b, n]) => bow(b, n, 0.85, { pan: L / 2 }));
  [[s.sink, 'G3', 2], [s.sink + 1, 'E3', 3], [s.low, 'D3', 2]].forEach(([b, n, up]) => { bow(b, n, 1.05, { seconds: 0.34, slide: up, pan: L / 2 }); bow(b + 0.75, n, 0.6, { pan: L / 2 }); });
  [[73, 'D3'], [73.5, 'D3'], [74.25, 'D3'], [75, 'E3'], [75.5, 'E3'], [76, 'F3'], [76.25, 'A3'], [76.5, 'C4'], [76.75, 'E4']].forEach(([b, n], i) => bow(b, n, 0.72 + 0.05 * i, { pan: L / 2, seconds: 0.11 }));
  bow(s.jump, 'F4', 1.25, { seconds: 0.45, slide: -5 }); [[78, 'F4'], [78.25, 'F4'], [78.75, 'E4'], [79.5, 'D4'], [79.75, 'C4'], [80.5, 'A3']].forEach(([b, n]) => bow(b, n, 0.9));
  [[81, 'D3'], [81.75, 'D3'], [82.5, 'F3'], [82.75, 'A3'], [83.5, 'G3'], [s.shrug, 'E4'], [85.25, 'D4'], [85.5, 'C#4'], [86.5, 'D4'], [86.75, 'E4'], [87.25, 'A3']].forEach(([b, n], i) => bow(b, n, i === 5 ? 1.05 : 0.8, { seconds: i === 5 ? 0.4 : 0.13 }));
  // 세 쌍이 저마다 다투고, 한 쌍만 남아 나란히 걷는다
  [[88, 'D3'], [88.75, 'D3'], [89.5, 'F3']].forEach(([b, n]) => bow(b, n, 0.8));
  for (let i = 0; i < 6; i++) { const b = s.pairs + i, n = ['D3', 'F3', 'G3', 'A3', 'A#3', 'C4'][i]; bow(b, n, 0.9, { pan: L }); bow(b + 0.25, n, 0.55, { pan: L, seconds: 0.08 }); bow(b + 0.5, shiftBy(n, 5), 0.9, { pan: R }); }
  bow(s.one, 'D4', 0.95, { seconds: 0.3 }); bow(97, 'A3', 0.8); bow(97.5, 'F3', 0.75);
  hook(98, s.halt, 0.95, { at: 2, up: 12, pan: L }); hook(98, s.halt, 0.85, { at: 2, pan: R });
  // 가장 큰 순간: 왼쪽은 쉬지 않고 앞서 달리고, 오른쪽은 같은 소절을 반 박 늦게 낮게 따라온다
  bow(s.load, 'D2', 1.3, { seconds: 0.5 }); bow(s.load, 'D3', 1.2, { seconds: 0.35 });
  const RUN = ['D4', 'D4', 'F4', 'A4', 'G4', 'F4', 'E4', 'F4'], UPUP = ['D4', 'F4', 'A4', 'C5', 'A#4', 'A4', 'G4', 'A4'];
  for (let i = 0; i < 40; i++) { const b = s.load + 1 + i / 4; if (b >= s.solo || i % 8 === 2) continue; bow(b, (b < 113 ? RUN : UPUP)[i % 8], (i % 4 === 0 ? 1.05 : i % 2 ? 0.66 : 0.85) * (b < s.gap ? 1 : 1.08), { seconds: 0.1, pan: L }); }
  hook(s.load + 1.5, s.solo, 0.95, { at: s.load + 1, up: -12, late: 0.5, pan: R, skip: (i) => i % 7 === 1 });
  bow(s.gap, 'D5', 1.1, { seconds: 0.4, slide: -3, pan: L });
  // 빚이 얹힐 때마다 한 음씩 가라앉는다
  bow(119, 'D3', 0.9, { seconds: 0.4, pan: R }); bow(119.75, 'D3', 0.65, { pan: R }); [[s.w1, 'D3'], [s.w2, 'C3'], [s.w3, 'A#2'], [s.w4, 'A2']].forEach(([b, n]) => { bow(b, n, 1.15, { seconds: 0.32, slide: 1, pan: R }); bow(b + 0.5, n, 0.6, { pan: R }); }); bow(125, 'A2', 0.8, { pan: R }); bow(125.5, 'C3', 0.75, { pan: R });
  // 더 좋은 회사가 지나간다: 높은 첼로가 지나가고 낮은 첼로는 손만 뻗는다
  [[126, 'A3'], [126.5, 'C4'], [127, 'D4'], [127.25, 'E4'], [127.5, 'F4'], [127.75, 'G4'], [s.better, 'A4'], [129, 'G4'], [129.5, 'F4'], [130, 'D4'], [131, 'F4'], [131.5, 'E4'], [132, 'D4']].forEach(([b, n], i) => bow(b, n, i === 6 ? 1.1 : 0.78, { seconds: i === 6 ? 0.45 : 0.12, pan: -0.4 + i * 0.06 }));
  [[128.75, 'D3'], [130.5, 'D3'], [130.75, 'F3'], [132.5, 'D3'], [s.gone, 'A2'], [134, 'A2'], [134.5, 'C3']].forEach(([b, n], i) => bow(b, n, 0.85, { pan: R, seconds: i === 4 ? 0.4 : 0.14, slide: i === 4 ? 4 : 0 }));
  hook(135, s.home, 1, { at: 7 }); ['F4', 'G4', 'A4', 'C5'].forEach((n, i) => bow(s.refund + i, n, 0.85, { seconds: 0.3, pan: L }));
  hook(s.home, 153, 0.92, { at: 2 }); bow(153, 'D3', 0.9); bow(154, 'A3', 0.8);
  // 안 주던데요: 첼로가 활 대신 손끝으로 두 번 톡톡
  add(155.5, 'pizz', { pitch: 'D3', gain: 1.7, onGrid: true }); add(156, 'pizz', { pitch: 'A3', gain: 1.5, onGrid: true }); add(156.5, 'tap', { pitch: 'G3', gain: 1.6, onGrid: true }); add(155, 'kick', { gain: 1, onGrid: true });
  [[157, 'D3'], [157.75, 'D3'], [158.5, 'F3'], [158.75, 'A3'], [159.25, 'C4'], [159.5, 'D4'], [159.75, 'E4']].forEach(([b, n], i) => bow(b, n, 0.75 + 0.05 * i, { seconds: 0.11 }));
  hook(160, 168, 1);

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

  // 같은 프레임에 같은 악기(음이 있는 것은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['cello', 'tom', 'coin', 'step', 'clunk'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()].map((c) => { if (c.pitch === undefined) delete c.pitch; return c; });
  // 한 박에 열두 개를 넘으면 가장 여린 잔소리부터 뺀다. 첼로는 빼지 않는다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const kind = ['hat', 'rim', 'tap', 'wheel', 'step', 'clunk', 'snare'].find((k) => here().some((c) => c.kind === k)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 53박, 77박, 108박, 135박에서 연다
  const LEVEL = [[0, 0.9], [8, 0.85], [17, 0.84], [23, 0.92], [32, 0.9], [41, 0.84], [51, 0.96], [57, 0.9], [66, 0.82], [77, 1], [81, 0.82], [88, 0.88], [98, 0.9], [108, 1.18], [119, 0.95], [126, 0.86], [135, 1.06], [146, 0.88], [153, 0.84], [160, 0.94]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.55, wheel: 0.7, swish: 0.7, clunk: 0.75, panel: 0.8, plate: 0.8 }[c.kind] ?? 1);
  return kept;
}
