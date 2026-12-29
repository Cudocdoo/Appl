// "중고로 팔 때, 10만 원이라고 쓰시죠?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 짧게 끊어 치는 오르간 둘이다. 왼쪽이 값을 부르면(CALL) 오른쪽이 되받는다(REPLY). 음악이 흥정을 한다.
//   36박 전에는 되받는 가락이 늘 낮게 내려간다(LOW). 답이 나오면 처음으로 부른 값보다 높이 올라간다(HIGH).
//   60박에 왼쪽이 팔려 나가면 되받는 쪽만 남고, 72박 "얼마까지 돼요?"부터는 네 박마다 한 칸씩 깎는다(HAGGLE).
// 물체 소리: 숫자 tap, 가격표 paper, 봉투 satchel, 동전 coin, 달력 peel, 의자 wheel과 step.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.open)], [toFrame(story.sold - 0.5), toFrame(story.sold)]], lufs: -15, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 24, LAZY = 8;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 그림과 만나는 소리는 늦추지 않는다
const CHORD = { D: ['A3', 'D4', 'F4'], B: ['A#3', 'D4', 'F4'], G: ['A#3', 'D4', 'G4'], C: ['G3', 'C4', 'E4'], F: ['A3', 'C4', 'F4'] };
const ROOT = { D: ['D2', 'D3', 'A2'], B: ['A#1', 'A#2', 'F2'], G: ['G1', 'G2', 'D2'], C: ['C2', 'C3', 'G2'], F: ['F1', 'F2', 'C2'] };
const ORDER = [...'DBDCGBGCC', ...'FBGCDCFBC', ...'DBGC'];   // 네 박마다 하나. F는 36박에 처음 나온다
// 두 마디(8박) 소절: [박, 음, 세기, 길이(초)]
const CALL = [[0, 'A4', 1, 0.11], [0.75, 'C5', 0.8, 0.07], [1.5, 'D5', 1, 0.2], [4, 'A4', 1, 0.11], [4.75, 'C5', 0.8, 0.07], [5.5, 'F5', 1, 0.2]];
const LOW = [[2.5, 'A4', 0.85, 0.1], [3.25, 'G4', 0.7, 0.07], [3.5, 'F4', 0.95, 0.16], [6.5, 'C5', 0.85, 0.1], [7.25, 'A4', 0.7, 0.07], [7.5, 'G4', 0.95, 0.16]];
const HIGH = [[2.5, 'F5', 0.95, 0.1], [3.25, 'G5', 0.8, 0.07], [3.5, 'A5', 1, 0.2], [6.5, 'A5', 0.95, 0.1], [7.25, 'C6', 0.8, 0.07], [7.5, 'A5', 1, 0.2]];
const HAGGLE = [[2.5, 'D5'], [3.5, 'C5'], [6.5, 'C5'], [7.5, 'A4'], [10.5, 'A4'], [11.5, 'G4']];                    // 76박부터 한 칸씩 내려간다
const KICKS = [[0, 1], [1.75, 0.55], [2.5, 0.9], [4, 1], [4.75, 0.6], [6.5, 0.95]];                                // 킥이 있는 자리에는 꼭 베이스가 있다
const BASS = [[0, 0, 1, 0.24], [1.75, 0, 0.55, 0.06], [2.5, 2, 0.9, 0.14], [3.5, 1, 0.65, 0.07], [4, 0, 1, 0.2], [4.75, 1, 0.6, 0.06], [6.5, 0, 0.95, 0.16], [7.25, 1, 0.55, 0.06], [7.5, 2, 0.75, 0.09]];
const GHOSTS = [[2.25, 0.28], [3.75, 0.34], [5.75, 0.26], [6.25, 0.3]], HATS = [[0.5, 1], [0.75, 0.42], [1.25, 0.38], [1.5, 1]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan, onGrid: true });
  const phase = (b) => (b >= s.home ? s.home : b >= s.sold ? s.sold : b >= s.open ? s.open : 0);                    // 큰 순간에서 소절의 첫 박을 다시 맞춘다
  const loop = (from, to, every, list, play) => { const o = phase(from); for (let base = Math.floor((from - o) / every) * every; base < to - o; base += every) for (const [b, ...rest] of list) if (base + b >= from - o && base + b < to - o) play(o + base + b, ...rest); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];
  const fit = (b, n) => (chordAt(b) === 'C' ? n.replace('F', 'E') : n);         // C 화음 위의 F는 부딪히므로 E로 내린다
  const organ = (b, pitch, gain, seconds, pan, bright = 1) => add(b, 'organ', { pitch, seconds, gain, pan, bright });

  // 구간마다 비트의 두께: hat, call 부르는 쪽, low와 high 되받는 쪽, pad 화음, big 크기, soft 스네어 없이 박수만, bare 박수도 없음
  const PARTS = [
    [0, 4, { hat: 0.9, call: 1, low: 1 }], [4, 8, { hat: 0.7, call: 1, low: 1 }], [8, 14, { hat: 1, call: 1, low: 1 }], [14, 20, { hat: 0.6, call: 0.8, low: 1, soft: 1 }],
    [20, 27, { hat: 0.9, call: 0.7 }], [27, 28, { call: 0.6, bare: 1 }], [28, 32, { hat: 0.8, call: 1, low: 1, pad: 0.5 }], [32, 33, { call: 0.9, low: 0.9, soft: 1 }], [33, 35, { bare: 1 }],
    [36, 46, { hat: 1.2, call: 1.1, high: 1.25, pad: 1, big: 1.14 }], [46, 48, { call: 0.9, bare: 1 }], [48, 54, { hat: 0.7, call: 0.9, low: 0.8, soft: 1 }], [54, 58, { hat: 1.2, pad: 0.7, big: 1.08 }], [58, 59.5, { soft: 1 }],
    [60, 64, { hat: 1.1, high: 1.15, pad: 0.9, big: 1.12 }], [64, 68, { hat: 1, pad: 0.6, big: 1.02 }], [68, 72, { hat: 1.1, call: 1, high: 1.1, pad: 0.9, big: 1.08 }],
    [72, 76, { hat: 0.7, call: 1, low: 1 }], [76, 84, { hat: 1.1, call: 1.05, pad: 0.6, big: 1.05 }], [84, 88, { hat: 0.8, call: 1, low: 1 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1;
    loop(from, to, 8, KICKS, (b, v) => add(b, 'kick', { gain: 1.55 * v * q }));
    loop(from, to, 8, BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: ROOT[chordAt(b)][o], seconds, gain: 1.45 * v * q, bite: 1.05, ...(o === 1 ? { slide: -2 } : {}) }));
    if (!p.bare) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: (p.soft ? 1.9 : 2.6) * q, shift: LAZY }); if (!p.soft) add(b, 'snare', { gain: 2 * q, shift: LAZY }); }); if (!p.soft) loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.4 * v, pan: -0.15 })); }
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.55 * p.hat * v, pan: 0.25 }));
    if (p.call) loop(from, to, 8, CALL, (b, n, v, sec) => organ(b, fit(b, n), 1.6 * v * p.call, sec, -0.42, p.soft ? 0.7 : 1));
    if (p.low) loop(from, to, 8, LOW, (b, n, v, sec) => organ(b, fit(b, n), 1.45 * v * p.low, sec, 0.42, 0.65));
    if (p.high) loop(from, to, 8, HIGH, (b, n, v, sec) => organ(b, fit(b, n), 1.5 * v * p.high, sec, 0.42, 1.1));
    if (p.pad) loop(from, to, 4, [[0.5, 0.8], [2, 1], [3.5, 0.7]], (b, v) => add(b, 'stab', { pitches: CHORD[chordAt(b)], seconds: 0.09, bright: 0.9, gain: 2 * v * p.pad, pan: 0.05 }));
  }
  for (const b of [4, 8, 14, 20, 28, 40, 48, 54, 64, 68, 72, 76, 84, 88]) { add(b - 0.5, 'snare', { gain: 0.85 }); add(b - 0.25, 'snare', { gain: 1.25 }); }
  // "빨리 팔고 싶어요": 왼쪽 오르간이 1/2박, 1/4박으로 점점 재촉한다
  [54, 54.5, 55, 55.5, 56, 56.25, 56.5, 56.75, 57, 57.25, 57.5].forEach((b, i) => organ(b, ['A4', 'C5', 'A4', 'D5', 'A4', 'C5', 'D5', 'C5', 'D5', 'F5', 'G5'][i], 1.45 + 0.03 * i, 0.07, -0.35));
  // 비싸게는 오른쪽에서 높이, 빨리는 왼쪽에서 낮고 잘게
  [[64, 'F5'], [64.25, 'A5'], [64.75, 'C6']].forEach(([b, n], i) => organ(b, n, 1.75, [0.08, 0.08, 0.3][i], 0.42, 1.1)); [65.5, 65.75, 66, 66.25, 66.5, 67].forEach((b, i) => organ(b, ['A4', 'A4', 'C5', 'A4', 'G4', 'F4'][i], 1.6, 0.07, -0.42));
  for (let i = 0; i < HAGGLE.length; i++) { const [b, n] = HAGGLE[i], at = s.home + 1.5 + b; if (at >= 76 && at < 84) organ(at, n, 1.55, 0.12, 0.42, 0.75); }
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const past = (b, pan = 0, gain = 1.3, seconds = 0.34) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  hit(1, 'stick', undefined, 1.2, 0.5); past(s.spin - 0.5, 0.2, 1.1); hit(s.spin, 'paper', 'A4', 1.8, 0.2); past(s.leave - 0.25, 0, 0.9);
  ['D5', 'F5', 'G5', 'A5', 'C6'].forEach((n, i) => { hit(s.snap + i / 2, 'tap', n, 2.1, -0.2 + i * 0.1); hit(s.snap + i / 2, 'rim', undefined, 1.2, -0.2 + i * 0.1); });      // 0이 줄을 맞춘다
  past(s.come - 0.5, 0.5, 1.2); hit(s.come, 'satchel', 'D3', 1.7, 0.35); ['A5', 'G5', 'F5'].forEach((n, i) => { hit(s.flip + i / 2, 'tap', n, 2.1, 0.35); hit(s.flip + i / 2, 'paper', n, 1.4, 0.35); });
  ['F6', 'D6', 'C6'].forEach((n, i) => { hit(s.lose + i, 'coin', n, 2.6, 0.1 + i * 0.15); hit(s.lose + i + 0.5, 'wheel', undefined, 1.3, 0.5); }); hit(s.glance, 'step', 'A3', 1.6, 0.4);
  // 가격표가 붙는 소리가 드럼이다. 장면의 LAND와 같은 자리
  past(s.many - 0.5, 0, 1.1); for (let b = s.many; b < s.many + 5.75; b += b < s.many + 2 ? 0.5 : 0.25) hit(b, 'paper', ['D4', 'F4', 'A4', 'C5'][Math.round(b * 4) % 4], 1.6 + 0.1 * (b - s.many), Math.round(b * 4) % 2 ? 0.45 : -0.45);
  ['D3', 'F3', 'A3', 'C4'].forEach((n, i) => hit(26 + i / 4, 'tom', n, 1.1 + 0.15 * i, 0)); past(s.sweep, -0.5, 1.7, 0.5); past(s.sweep, 0.5, 1.7, 0.5);
  // 손님과 봉투: 양쪽이 똑같은 소리를 낸다. 답이 새지 않게 음도 같다
  [-0.45, 0.45].forEach((pan, i) => { past(s.ask + i - 0.25, pan, 1); hit(s.ask + i, 'step', 'D3', 1.8, pan); hit(s.drop + i, 'satchel', 'D3', 2.1, pan); hit(s.drop + i, 'paper', 'D4', 1.8, pan); });
  for (const b of [33, 34]) { [0, 0.25, 0.5, 0.75].forEach((d, i) => hit(b + d, 'rim', undefined, 1.5 - 0.1 * i, i % 2 ? 0.45 : -0.45)); hit(b, 'loaf', 'D3', 1.7, 0); }
  add(s.hush, 'swell', { pitches: ['G3', 'C4', 'E4'], seconds: 0.9, gain: 0.7 });
  // 답: 봉투가 함께 열리고(36), 오른쪽에 하나가 더 떨어진다(37)
  add(s.open, 'air', { gain: 1.1 }); hit(s.open, 'panel', 'F2', 1.7); past(s.open, 0, 1.4, 0.4); [['F4', -0.42], ['A4', -0.2], ['C5', 0.2], ['F5', 0.42]].forEach(([n, pan]) => organ(s.open, n, 1.25, 0.34, pan, 1.1)); hit(s.open, 'coin', 'A5', 2.2, -0.45); hit(s.open, 'coin', 'C6', 2.2, 0.45);
  hit(s.extra, 'coin', 'F6', 3.6, 0.45); add(s.extra, 'glass', { pitch: 'F6', gain: 1.7, pan: 0.4, onGrid: true });
  for (let i = 0; i < 6; i++) { hit(s.count + i / 2, 'coin', ['C6', 'A5', 'C6', 'A5', 'G5', 'F5'][i], 2, i % 2 ? 0.45 : -0.45); hit(s.count + i / 2, 'tom', ['A3', 'G3', 'F3', 'D3', 'C3', 'A2'][i], 1.1, 0); }
  hit(43, 'coin', 'F6', 2.4, 0.4); past(s.one - 0.5, 0.2, 1.1); hit(s.one, 'coin', 'F6', 3.2, 0); add(s.one, 'glass', { pitch: 'A5', gain: 1.4, onGrid: true }); past(s.why - 0.25, 0.4, 1.4);
  hit(s.why, 'paper', 'A4', 1.7, 0); [[46.5, 'F3', 1.4], [47, 'D3', 1.9], [47.25, 'F3', 1.3], [47.5, 'A3', 1.6], [47.75, 'F3', 1.3], [49, 'D3', 1.9], [49.5, 'F3', 1.4], [51, 'D3', 1.7], [53, 'A2', 1.8], [53.5, 'D3', 1.5], [59, 'D3', 1.7]].forEach(([b, n, g]) => hit(b, 'tom', n, g, 0));
  // 의자를 민다: 갈수록 무겁게
  hit(s.seller, 'step', 'D3', 1.8, -0.4); [s.push1, s.push2, s.quick].forEach((b, i) => { hit(b - 0.5, 'wheel', undefined, 1.8, -0.2); hit(b - 0.25, 'wheel', undefined, 1.8, 0); hit(b, 'clunk', ['D3', 'F3', 'A3'][i], 1.8 + 0.3 * i, 0); }); hit(s.quick, 'panel', 'D2', 1.3); hit(s.quick, 'pop', 'D5', 1.9, 0.1);
  // 달력과 팔린 의자
  [0, 0.5, 1].forEach((d) => hit(s.wait + d, 'peel', undefined, 1.6, 0)); [1, 2, 3].forEach((d) => hit(s.sold + d, 'peel', undefined, 1.8, 0.15));
  hit(s.sold, 'panel', 'F2', 1.5, -0.2); hit(s.sold, 'satchel', 'D3', 2, -0.4); [['F4', -0.42], ['C5', 0], ['F5', 0.42]].forEach(([n, pan]) => organ(s.sold, n, 1.3, 0.3, pan, 1.1)); hit(s.sold + 1, 'paper', 'D4', 2, -0.3); [1.5, 2, 2.5, 3, 3.5].forEach((d, i) => hit(s.sold + d, 'step', i % 2 ? 'F3' : 'D3', 1.6 - 0.12 * i, -0.4 - 0.1 * i));
  // 기다리는 동안 한 번씩 튀는 소리
  [[12, 'loaf', 'D3', 1.7, 0.35], [13, 'loaf', 'F3', 1.7, 0.35], [38, 'coin', 'F6', 2.6, 0.45], [39, 'coin', 'A6', 2.6, 0.45], [45, 'coin', 'C6', 2.4, 0], [55, 'clunk', 'D3', 1.8, 0], [56, 'clunk', 'F3', 1.9, 0], [66.5, 'coin', 'A5', 2.2, -0.42], [67, 'coin', 'F6', 2.4, 0.42]].forEach((h) => hit(...h));
  // 높은 탑과 낮은 탑
  [0.5, 0.25, 0].forEach((d, i) => { hit(s.high - d, 'coin', ['A5', 'C6', 'F6'][i], 2.2, 0.42); hit(s.fast - d, 'coin', ['D5', 'F5', 'A5'][i], 2.2, -0.42); });
  past(s.merge - 0.5, 0, 1.3); hit(s.merge, 'paper', 'D4', 2.2, 0); hit(s.merge, 'clunk', 'F3', 1.5); hit(69.5, 'pop', 'F5', 2, 0); [s.face, s.face + 0.25, s.face + 0.5, s.face + 1, s.face + 1.25, s.face + 1.5].forEach((b, i) => hit(b, 'tap', ['A5', 'G5', 'F5', 'F5', 'G5', 'A5'][i], 1.8, 0));
  // 마지막
  past(s.home - 0.25, 0, 0.9); hit(s.home, 'satchel', 'D3', 1.4, 0.2); hit(74, 'step', 'D3', 1.5, 0.45); hit(s.shrug, 'stick', undefined, 1.4, 0.45); past(s.off - 0.5, 0.5, 0.9);
  past(s.again - 0.5, 0.5, 1.1); hit(s.again, 'step', 'D3', 1.7, 0.45); ['F5', 'G5', 'A5'].forEach((n, i) => hit(s.again + i / 2, 'tap', n, 1.9, 0.2));

  // 물체 소리는 드럼과 소절보다 앞에 나서지 않는다. 답의 동전만 크게 둔다
  const EVENTS = ['swell', 'air', 'organ', 'glass', 'panel'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= c.kind === 'coin' ? 0.55 : 0.7; });
  // 한 박에 열두 개를 넘으면 여린 잔소리부터 뺀다
  const DETAIL = new Set(sounds.slice(music).filter((c) => !EVENTS.includes(c.kind) && c.gain < 1.6));
  for (let b = 0; b < beats; b++) {
    const here = (test) => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1) && test(c));
    while (here(() => true).length > 12) {
      const list = [here((c) => ['hat', 'stab'].includes(c.kind)), here((c) => DETAIL.has(c))].find((l) => l.length); if (!list) break;
      sounds.splice(sounds.indexOf(list.sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.86], [8, 0.82], [14, 0.78], [20, 0.82], [27, 0.76], [32, 0.7], [36, 1.16], [46, 0.78], [54, 1], [58, 0.76], [60, 1.12], [64, 0.96], [68, 1.06], [72, 0.86], [76, 0.98], [84, 0.86]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}
