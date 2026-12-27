// "50% 더 주기, 35% 깎아 주기"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 북 두 개의 대결: 왼쪽의 큰북이 50%, 오른쪽의 작은북이 35%다. 큰북이 부르고 작은북이 빈자리에서 답한다.
// 큰북이 내내 앞서다가 답(38박)에서 작은북이 이긴다. 가게(48박)에서 큰북이 다시 몰아치고, 64박에서 처음으로 둘이 같은 리듬을 친다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 18;                                      // 1/4박 뒷자리를 모든 악기가 똑같이 늦춘다(ms). 물체 소리는 그림에 맞춰 늦추지 않는다
// 두 마디(8박) 가락: [박, 음, 세기]
const BIG = [[0, 'D2', 1], [0.75, 'D2', 0.6], [1.5, 'A2', 0.85], [1.75, 'D2', 0.7], [3, 'A2', 0.6], [3.75, 'D2', 0.75], [4, 'D2', 1], [4.5, 'A2', 0.7], [5.25, 'D2', 0.65], [5.5, 'F2', 0.9], [6, 'D2', 0.8], [7.75, 'F2', 0.7]];
const SMALL = [[2.5, 'A3', 0.9], [2.75, 'A3', 0.6], [3.25, 'D4', 0.8], [3.5, 'F3', 1], [6.5, 'D4', 0.9], [6.75, 'A3', 0.65], [7, 'D4', 0.8], [7.25, 'A3', 0.65], [7.5, 'F3', 1]];
const KICK = [[0, 1], [1.5, 0.8], [2.5, 0.85], [3.5, 0.6], [4, 1], [5.5, 0.9], [6.5, 0.8], [7.5, 0.6]];                    // 셋째 박을 비워 몸이 채우게 한다
const GHOST = [[0.25, 0.3], [2.25, 0.35], [4.25, 0.25], [6.25, 0.38]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const UP = { D2: 'A2', F2: 'C3', A2: 'D3' };                                  // 휴대폰에서도 들리게 한 자리 올려 친다. 진짜 낮은 음은 킥과 boom이 맡는다
  const big = (b, n, gain, onGrid) => add(b, 'tom', { pitch: UP[n], gain: 2.15 * gain, pan: -0.3, onGrid });
  const small = (b, n, gain, onGrid) => { add(b, 'tom', { pitch: n, gain: 1.35 * gain, pan: 0.42, onGrid, seconds: 0.22 }); };
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.5 * gain, onGrid: true }); add(b, 'tom', { pitch: 'D2', gain: 1.9 * gain, onGrid: true, seconds: 0.5 }); big(b, 'A2', 0.7 * gain, true); };

  // 뿌리음. 답이 나온 뒤와 64박부터 밝은 쪽으로 연다
  const bright = (b) => (b >= s.left && b < s.shelf) || (b >= s.turn && b < s.home);
  const ROOT = (b) => (bright(b) ? ['F2', 'C2'] : ['D2', 'D2', 'A#1', 'C2'])[Math.floor(b / 4) % (bright(b) ? 2 : 4)];
  const CHORD = { D2: ['A3', 'D4', 'F4'], 'A#1': ['A#3', 'D4', 'F4'], C2: ['G3', 'C4', 'E4'], F2: ['A3', 'C4', 'F4'] };

  // 구간마다 두 북의 힘: big 50, small 35. low 베이스, clap 박수, hat 하이햇, rim 테두리, pad 화음, half 느린 스네어
  const PARTS = [
    [0, 4, { big: 0.95, small: 0.9, clap: 1, low: 0.8 }], [4, 8, { big: 0.9, small: 0.9, clap: 1, low: 0.85, rim: 0.7 }],
    [8, 12, { big: 1.15, small: 0.5, clap: 1, low: 1, hat: 0.6 }], [12, 16, { big: 0.95, small: 0.45, clap: 0.9, low: 0.95, hat: 0.7 }], [16, 24, { big: 1.1, small: 0.5, clap: 1, low: 1, hat: 0.8 }],
    [24, 30, { big: 0.35, small: 1.15, clap: 0.9, low: 0.7, rim: 1 }], [30, 32, { big: 0.9, small: 0.9, clap: 0.9, low: 0.8, rim: 0.7 }],
    [38, 41, { big: 0.4, small: 1.5, clap: 1.2, low: 1.2, hat: 1.1, pad: 1.1 }], [41, 44, { big: 0.5, small: 1.1, half: 1.1, low: 1, hat: 0.7, pad: 0.7 }],
    [44, 48, { big: 0.7, small: 0.7, clap: 0.8, low: 0.7, rim: 0.8 }], [48, 51.5, { big: 1.4, small: 0.45, clap: 1.1, low: 1.2, hat: 1.1 }],
    [52.5, 56, { half: 1, low: 1, big: 0.85, small: 0.4, rim: 0.7 }], [56, 60, { big: 1.35, clap: 1, low: 1.1, hat: 0.8 }], [60, 64, { big: 0.8, small: 1, clap: 0.9, low: 0.9, hat: 0.7 }],
    [64, 68, { both: 1.15, clap: 1.2, low: 1.2, hat: 1.1, pad: 1 }], [68, 72, { big: 0.75, small: 0.75, clap: 1, low: 0.85 }], [72, 76, { clap: 1, low: 1, big: 0.7, small: 0.45 }],
  ];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => add(b, 'kick', { gain: 1.45 * v }));
    if (p.low) loop(from, to, 8, KICK, (b, v) => add(b, 'bass', { pitch: ROOT(b), seconds: b % 4 ? 0.13 : 0.22, gain: 1.15 * v * p.low, bite: 0.9 }));      // 킥 자리에는 늘 베이스가 있다
    if (p.big) loop(from, to, 8, BIG, (b, n, v) => big(b, n, v * p.big));
    if (p.small) loop(from, to, 8, SMALL, (b, n, v) => small(b, n, v * p.small));
    if (p.both) loop(from, to, 4, [[0, 1], [0.75, 0.7], [1.5, 0.9], [2.5, 1], [3.25, 0.7], [3.5, 0.95]], (b, v) => { big(b, b % 1 ? 'A2' : 'D2', v * p.both); small(b, b % 1 ? 'A3' : 'D4', v * p.both); });
    if (p.clap) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2.2 * p.clap }); add(b, 'snare', { gain: 1.5 * p.clap }); }); loop(from, to, 8, GHOST, (b, v) => add(b, 'snare', { gain: 1.3 * v })); }
    if (p.half) loop(from, to, 4, [[2]], (b) => { add(b, 'snare', { gain: 2 * p.half }); add(b, 'snap', { gain: 1.8 * p.half }); });
    if (p.hat) loop(from, to, 1, [[0.25, 0.4], [0.5, 1], [0.75, 0.45]], (b, v) => add(b, 'hat', { gain: 1.2 * v * p.hat, pan: 0.2 }));
    if (p.rim) loop(from, to, 2, [[0.5, 0.8], [1.25, 0.6], [1.75, 0.8]], (b, v) => add(b, 'rim', { gain: 1.3 * v * p.rim, pan: 0.5 }));
    if (p.pad) loop(from, to, 4, [[0, 1], [1.5, 0.7], [2.75, 0.8]], (b, v) => add(b, 'stab', { pitches: CHORD[ROOT(b)], seconds: 0.12, bright: 1.2, gain: 1.6 * v * p.pad, pan: 0.05 }));
  }

  // 마디 끝 채우기. 큰북이 부르면 작은북이 따라붙는다
  const fill = (from, to, low, high) => { const n = Math.round((to - from) * 4); for (let i = 0; i < n; i++) { const g = low + ((high - low) * i) / n; i % 2 ? small(from + i / 4, ['A3', 'F3'][Math.floor(i / 2) % 2], g) : big(from + i / 4, ['A2', 'D2'][Math.floor(i / 2) % 2], g); } };
  fill(23, 24, 0.8, 1.1); fill(47, 48, 0.7, 1.2); fill(63, 64, 0.8, 1.2);
  // 30~34박: 두 북이 1/2박에서 1/4박으로 촘촘하게 번갈아 치다 뚝 끊긴다
  for (let i = 0; i < 8; i++) { const b = 32 + i / 4, g = 0.85 + 0.07 * i; i % 2 ? small(b, ['A3', 'A3', 'D4', 'D4'][i >> 1], g) : big(b, ['D2', 'D2', 'F2', 'A2'][i >> 1], g); if (i > 3) add(b, 'snare', { gain: 0.5 + 0.14 * (i - 4) }); if (i % 4 === 0) add(b, 'kick', { gain: 1.2 }); }
  add(s.hush, 'swell', { pitches: ['A3', 'D4', 'F4'], seconds: 1, gain: 0.7 });
  // 36~38박: 두 탑이 1/4박마다 함께 내려간다. 두 북이 똑같은 세기로 함께 떨어지고, 38박에 작은북만 남아 이긴다
  add(s.drop, 'air', { gain: 1 }); boom(s.drop, 1.35); add(s.drop, 'bass', { pitch: 'D2', seconds: 0.4, gain: 1.4 });
  for (let i = 0; i < 8; i++) { const b = s.drop + i / 4; big(b, ['A2', 'A2', 'F2', 'F2', 'D2', 'D2', 'F2', 'D2'][i], 1.15, true); small(b, ['D4', 'D4', 'A3', 'A3', 'F3', 'F3', 'A3', 'F3'][i], 1.15, true); if (i % 2 === 0) add(b, 'coin', { pitch: ['D6', 'A5', 'F5', 'D5'][i / 2], gain: 1.5, onGrid: true }); if (i === 4) add(b, 'kick', { gain: 1.4 }); if (i === 4) add(b, 'snap', { gain: 2.4 }); }
  add(s.left, 'kick', { gain: 1.5 }); small(s.left, 'D4', 1.7, true); add(s.left, 'coin', { pitch: 'F6', gain: 3.2, pan: -0.3, onGrid: true }); add(s.left, 'air', { gain: 0.8 });

  // ── 물체 소리 ──
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan, onGrid: true });
  const past = (b, gain = 1, pan = 0, seconds = 0.32) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  const bottle = (b, pan = 0, gain = 1) => { hit(b, 'satchel', 'A2', 1.5 * gain, pan); hit(b, 'tap', 'D5', 1.3 * gain, pan); };
  hit(s.hop1, 'book', 'D3', 1.8, -0.3); big(s.hop1, 'D2', 1.3, true); hit(s.hop2, 'book', 'A3', 1.6, 0.3); small(s.hop2, 'A3', 1.3, true);
  past(s.leave - 0.25, 0.9); past(s.pick - 0.5, 1.1, -0.2); hit(s.pick, 'book', 'D3', 1.8, -0.2); past(s.price - 0.5, 0.9);
  hit(s.price, 'coin', 'D6', 2.6); boom(s.price, 0.8);
  bottle(s.two); hit(s.two, 'coin', 'D6', 2.4); bottle(s.free, 0.3); small(s.free, 'D4', 0.9, true); [0, 1].forEach((i) => hit(s.sum + i, 'coin', ['A5', 'D6'][i], 2.2, [-0.3, 0][i]));
  [0, 0.5, 1].forEach((d, i) => { bottle(s.other + d, (i - 1) * 0.35); hit(s.other + d, 'coin', ['A5', 'C6', 'D6'][i], 1.8, (i - 1) * 0.35); small(s.other + d, ['F3', 'A3', 'D4'][i], 1.1, true); });
  [0, 1, 2].forEach((i) => { const b = s.cut + i, pan = (i - 1) * 0.35; hit(b, 'chop', 'A4', 2.6, pan); small(b, ['D4', 'A3', 'F3'][i], 1.3, true); for (let k = 0; k < 3; k++) hit(b + k * 0.125, 'coin', [['F6', 'D6', 'C6'], ['D6', 'C6', 'A5'], ['C6', 'A5', 'F5']][i][k], 1.6 - 0.3 * k, pan); past(b + 0.25, 0.9, pan + 0.2); });
  past(s.face - 0.5, 1); hit(s.face, 'book', 'A2', 1.4);
  add(s.roll, 'wheel', { gain: 1.2, onGrid: true }); hit(s.flop, 'coin', 'D6', 3); hit(s.flop + 0.25, 'coin', 'A5', 1.8); hit(s.flop + 0.375, 'coin', 'A5', 1.2);
  past(s.shelf - 0.5, 1); hit(s.shelf, 'clunk', 'D3', 1.8); [0, 0.25, 0.5].forEach((d, i) => hit(s.shelf + 1.25 + d, 'tap', ['A4', 'C5', 'D5'][i], 1, -0.4)); [0, 0.25, 0.5].forEach((d, i) => hit(s.shelf + 2.5 + d, 'tap', ['A4', 'C5', 'D5'][i], 1, 0.4));
  // 통이 빠지는 소리: 왼쪽은 우르르 아홉, 오른쪽은 드문드문 다섯
  for (let i = 0; i < 9; i++) { hit(s.sell + (i * 6) / 16, 'pop', ['D4', 'F4', 'A4', 'D4', 'F4', 'A4', 'C5', 'D5', 'F5'][i], 1.7, -0.5); }
  for (let i = 0; i < 5; i++) hit(s.sell + (i * 10) / 16, 'pop', ['A4', 'G4', 'F4', 'D4', 'C4'][i], 0.8, 0.5);
  boom(s.extra, 1.35); hit(s.extra, 'coin', 'D6', 3.2, -0.3); hit(s.extra + 0.5, 'coin', 'A5', 1.4, -0.3);
  past(s.big - 0.5, 1); hit(s.big, 'book', 'D3', 1.5); add(s.swell, 'growl', { pitch: 'D3', seconds: 0.4, gain: 1.6, slide: -7, onGrid: true, pan: -0.2 }); big(s.swell, 'D2', 1.5, true); big(s.swell + 1, 'D2', 1.3, true); hit(s.swell + 1, 'book', 'D3', 1.5, -0.2);
  bottle(s.hang1, -0.4, 1.2); big(s.hang1, 'D2', 1.5, true); hit(s.hang2, 'coin', 'D6', 2.6, 0.4); small(s.hang2, 'D4', 1.5, true);
  past(s.turn - 0.25, 1.3, 0, 0.45); boom(s.turn, 1); bottle(s.turn + 2, -0.4); hit(s.turn + 2, 'coin', 'F6', 2.4, 0.4);
  past(s.home - 0.5, 1); bottle(s.fall1, 0.15, 1.2); big(s.fall1, 'D2', 1, true); bottle(s.fall2, 0.4, 1); small(s.fall2, 'A3', 1, true);
  // 끌리긴 하네요: 두 번 드르륵 끌려온다
  [s.tug1, s.tug2].forEach((b, i) => { hit(b - 0.125, 'wheel', 'D3', 2, 0.1 - 0.2 * i); add(b, 'growl', { pitch: ['D3', 'F3'][i], seconds: 0.2, slide: -4, gain: 1.2, onGrid: true }); });
  hit(s.back1, 'book', 'D3', 1.7, 0.1); hit(s.back2, 'book', 'A3', 1.5, 0.4);

  // 같은 프레임에 같은 악기(북과 동전은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['tom', 'coin', 'pop'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()];
  // 한 박에 열두 개를 넘으면 가장 여린 잔소리부터 뺀다. 북, 킥, 박수, 베이스는 끝까지 둔다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const kind = ['hat', 'rim', 'tap', 'stab', 'coin', 'pop', 'swish', 'tom'].find((k) => here().some((c) => c.kind === k)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.8], [8, 0.82], [24, 0.76], [30, 0.72], [36, 0.94], [38, 1.2], [41, 1], [44, 0.74], [48, 1.02], [52, 1], [56, 0.92], [60, 0.84], [64, 1.1], [68, 0.8]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.6, pop: 0.75, tap: 0.7, swish: 0.7 }[c.kind] ?? 1);
  return kept;
}
