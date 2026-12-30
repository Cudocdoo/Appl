// "대전 빵집 하나가 더 남겼대요"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 역동적인 드럼: 낮은 북 여럿(오른쪽, 큰 회사들)과 높은 북 하나(왼쪽, 빵집)의 대결이다.
//   20박 전에는 높은 북이 빈자리에 작게만 답한다. 20박에 처음으로 더 크게 친다.
//   52박(진짜 답)부터 손님의 발소리가 1/4박으로 달리며 높은 북에 합쳐진다. 낮은 북은 뒤에서 받치기만 한다.
// 물체 소리: 쟁반 tray, 오븐 문 oven, 사진 camera, 동전 coin, 가게가 서는 소리 clunk.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush1), toFrame(story.rise)], [toFrame(story.hush), toFrame(story.open)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 18;                                      // 1/4박 뒷자리를 모든 악기가 똑같이 늦춘다(ms). 그림과 만나는 소리는 늦추지 않는다
// [박, 음, 세기]. 낮은 북 여럿은 네 박, 높은 북 하나는 여덟 박 가락
const CROWD = [[0, 'E2', 1], [0.5, 'E2', 0.55], [0.75, 'G2', 0.7], [1.5, 'E2', 0.85], [2, 'B2', 0.8], [2.75, 'E2', 0.65], [3, 'G2', 0.9], [3.5, 'E2', 0.8]];
const SOLO = [[1, 'E4', 0.9], [1.25, 'B3', 0.6], [1.75, 'D4', 0.9], [3.25, 'B3', 0.7], [3.5, 'E4', 1], [5, 'E4', 0.9], [5.25, 'B3', 0.6], [5.75, 'G4', 1], [6.5, 'E4', 0.8], [7, 'D4', 0.9], [7.25, 'B3', 0.6], [7.5, 'E4', 1]];
const RUN = [[0, 'B2', 1], [0.25, 'E3', 0.5], [0.5, 'E3', 0.75], [0.75, 'B2', 0.55]];
const KICK = [[0, 1], [0.75, 0.6], [2.5, 0.9], [4, 1], [5.5, 0.85], [6.5, 0.85], [6.75, 0.5]];
const GHOST = [[1.75, 0.3], [2.25, 0.35], [5.25, 0.3], [6.25, 0.35]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const tom = (b, pitch, gain = 1, pan = 0, onGrid = true) => add(b, 'tom', { pitch, gain, pan, onGrid });
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.5 * gain, onGrid: true }); add(b, 'tom', { pitch: 'E2', gain: 1.9 * gain, seconds: 0.5, onGrid: true }); tom(b, 'B2', 1.1 * gain, 0.2); };

  const bright = (b) => (b >= s.rise && b < s.share) || (b >= s.open && b < s.home);
  const ROOT = (b) => (bright(b) ? ['G2', 'D2', 'C2', 'D2'] : ['E2', 'E2', 'C2', 'D2'])[Math.floor(b / 4) % 4];
  const CHORD = { E2: ['G3', 'B3', 'E4'], C2: ['G3', 'C4', 'E4'], D2: ['A3', 'D4', 'F#4'], G2: ['B3', 'D4', 'G4'] };
  const SAY = { E2: 'E3', C2: 'C3', D2: 'D3', G2: 'G3' };

  // 구간마다: crowd 낮은 북 여럿, solo 높은 북 하나, run 달리는 발소리, clap 박수, half 느린 스네어, hat, rim, low 베이스, say 대답, pad 화음
  const PARTS = [
    [0, 4, { crowd: 1, solo: 0.8, clap: 1, low: 0.9 }], [4, 7.75, { crowd: 1.15, clap: 0.9, low: 0.9 }],
    [8, 14, { crowd: 1.05, solo: 0.6, clap: 1, low: 0.9, hat: 0.6 }], [14, 18.75, { crowd: 0.9, half: 0.9, low: 0.85, hat: 0.7 }],
    [20, 26, { solo: 1.45, crowd: 0.55, clap: 1.1, low: 1.15, hat: 0.9, say: 0.9, pad: 0.8 }],
    [26, 32, { crowd: 0.8, half: 0.9, low: 0.85, rim: 0.7 }], [32, 38, { solo: 0.8, clap: 0.85, low: 0.9, rim: 0.7 }],
    [38, 42, { solo: 1, crowd: 0.7, clap: 0.9, low: 0.9, hat: 0.6 }], [42, 44, { low: 0.75, rim: 0.6 }], [44, 47, { crowd: 0.9, half: 0.8, low: 0.8 }], [47, 49, { solo: 0.8, low: 0.7 }],
    [52, 58, { run: 1.25, solo: 1.5, clap: 1.25, low: 1.3, hat: 0.6, say: 1, pad: 1 }], [58, 64, { solo: 1.1, crowd: 0.5, half: 0.9, low: 1, hat: 0.9, say: 0.8 }],
    [64, 72, { run: 1.05, solo: 1.45, crowd: 0.7, clap: 1.25, low: 1.25, say: 1, pad: 0.9 }],
    [72, 76, { solo: 0.7, clap: 0.9, low: 0.9 }], [76, 84, { solo: 1, run: 0.6, clap: 1, low: 1, rim: 0.6 }], [84, 88, { crowd: 0.95, solo: 0.7, clap: 0.95, low: 0.9 }],
  ];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => { add(b, 'kick', { gain: 1.4 * v }); if (p.low) add(b, 'bass', { pitch: ROOT(b), seconds: b % 4 ? 0.14 : 0.24, gain: 1.1 * v * p.low, bite: 0.9 }); });
    if (p.crowd) loop(from, to, 4, CROWD, (b, n, v) => { tom(b, n, 1.45 * v * p.crowd, 0.4, false); if (b % 2 === 0) tom(b, n === 'E2' ? 'B2' : 'E3', 0.8 * v * p.crowd, 0.65, false); });
    if (p.solo) loop(from, to, 8, SOLO, (b, n, v) => tom(b, n, 1.3 * v * p.solo, -0.35, false));
    if (p.run) loop(from, to, 1, RUN, (b, n, v) => add(b, 'step', { pitch: n, gain: 1.6 * v * p.run, pan: b % 0.5 ? 0.4 : -0.4 }));
    if (p.clap) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2.1 * p.clap }); add(b, 'snare', { gain: 1.5 * p.clap }); }); loop(from, to, 8, GHOST, (b, v) => add(b, 'snare', { gain: 1.3 * v })); }
    if (p.half) loop(from, to, 4, [[2]], (b) => { add(b, 'snare', { gain: 1.9 * p.half }); add(b, 'snap', { gain: 1.7 * p.half }); });
    if (p.hat) loop(from, to, 1, [[0.25, 0.45], [0.5, 1], [0.75, 0.5]], (b, v) => add(b, 'hat', { gain: 1.2 * v * p.hat, pan: 0.2 }));
    if (p.rim) loop(from, to, 2, [[0.5, 0.8], [1.25, 0.6], [1.75, 0.8]], (b, v) => add(b, 'rim', { gain: 1.3 * v * p.rim, pan: 0.45 }));
    if (p.say) loop(from, to, 4, [[1.75, 0.8], [3.5, 1]], (b, v) => add(b, 'growl', { pitch: SAY[ROOT(b)], seconds: 0.16, gain: 1.15 * v * p.say }));
    if (p.pad) loop(from, to, 4, [[0, 1], [1.5, 0.7], [2.75, 0.8]], (b, v) => add(b, 'stab', { pitches: CHORD[ROOT(b)], seconds: 0.12, bright: 1.2, gain: 1.4 * v * p.pad, pan: 0.05 }));
  }

  // ── 물체 소리 ──
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan, onGrid: true });
  const past = (b, gain = 1, pan = 0, seconds = 0.32) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  const fill = (at, notes, gain = 1, pan = 0) => { notes.forEach((n, i) => { tom(at - notes.length / 4 + i / 4, n, (0.9 + (0.6 * i) / notes.length) * gain, pan || (i / notes.length - 0.5) * 0.9); if (i >= notes.length / 2) add(at - notes.length / 4 + i / 4, 'snare', { gain: 0.6 * gain, onGrid: true }); }); boom(at, gain); };

  // 회색 가게가 한 줄씩 선다
  fill(0, ['E3', 'B2', 'G2', 'E2'], 0.95); for (const [i, b] of [s.gray1, s.gray2, s.gray3].entries()) { hit(b, 'clunk', ['B2', 'D3', 'E3'][i], 2, 0.3); past(b - 0.25, 0.7, 0.2); }
  past(s.leave - 0.25, 1); boom(s.leave, 0.9); for (let i = 0; i < 12; i++) hit(s.leave + 0.5 + i / 8 * 2 - (i % 2 ? 0 : 0), 'clunk', ['B2', 'D3', 'E3', 'G3'][i % 4], 1 + 0.05 * i, 0.5);
  hit(s.many, 'tray', 'E5', 1.8, -0.4); tom(s.many, 'E4', 1.6, -0.4); tom(s.many + 0.5, 'B3', 1.3, -0.4); tom(s.many + 1, 'E4', 1.4, -0.4);
  // 쟁반: 저쪽은 열 장(5프레임마다라 가까운 1/4박에), 이쪽은 한 장
  boom(s.sell, 0.95); for (let i = 0; i < 10; i++) hit(s.sell + 0.25 * Math.round((2 + i * 5) / 4), 'tray', ['E4', 'G4', 'A4', 'B4', 'D5'][Math.floor(i / 2)], 1.7 + 0.04 * i, 0.45); hit(s.sell + 0.5, 'tray', 'B5', 2, -0.5);
  hit(s.stare, 'step', 'E3', 1.7, -0.4); tom(12.5, 'E4', 1.1, -0.4); hit(13, 'tray', 'B5', 1.8, -0.5); past(s.sweep, 1.4, 0.4, 0.42); boom(s.sweep, 0.85);
  // 542억: 동전 열한 개가 한 음씩 오른다. 643억: 두 개 더, 더 높이
  const UP = ['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6']; for (let i = 0; i < 11; i++) { hit(s.coins + i / 4, 'coin', UP[Math.floor(i / 2)], 1.9 + 0.04 * i, 0.4); if (i % 2 === 0) tom(s.coins + i / 4, ['E2', 'E2', 'G2', 'G2', 'B2', 'B2'][i / 2], 1.2 + 0.06 * i, 0.4); }
  hit(18, 'coin', 'E5', 2, 0.4); hit(19, 'tray', 'E5', 1.6, -0.4); tom(18.75, 'E2', 1.4, 0.4); tom(19, 'E2', 1.5, 0); add(19, 'kick', { gain: 1.3 });
  boom(s.rise, 1.25); add(s.rise, 'oven', { pitch: 'E2', gain: 1.7, pan: -0.2, onGrid: true }); for (let i = 0; i < 13; i++) hit(s.rise + 0.125 * Math.round((2 + i * 3) / 2), 'coin', UP[Math.floor(i / 2)], 2 + 0.05 * i, -0.4); fill(23, ['B3', 'D4', 'E4', 'G4'], 1.1, -0.35); hit(23.5, 'step', 'E3', 1.6, -0.4); hit(24.5, 'coin', 'G6', 2.6, -0.4); hit(25, 'tray', 'E5', 1.8, -0.4);
  // 나눠 갖는다: 동전이 작은 가게들로
  fill(s.share, ['E2', 'G2', 'B2', 'E2'], 0.85, 0.4); for (let i = 0; i < 5; i++) { hit(s.share + 0.25 * Math.round((4 + i * 6 - 6) / 4), 'clunk', ['B2', 'D3', 'E3', 'G3', 'A3'][i], 1.5, 0.5); hit(s.share + 0.25 * Math.round((10 + i * 6) / 4), 'coin', ['B5', 'A5', 'G5', 'E5', 'D5'][i], 1.8, 0.5); } boom(s.both, 1); hit(s.both, 'coin', 'E6', 2.3, -0.4); tom(30, 'E4', 1.4, -0.35); tom(30.5, 'E2', 1.4, 0.4); tom(31, 'G4', 1.4, -0.35); tom(31.5, 'E2', 1.4, 0.4);
  // 소보로 하나
  past(s.bun - 0.5, 1.2); boom(s.bun, 0.95); hit(s.bun, 'loaf', 'E3', 2.6); hit(s.bun + 0.25, 'step', 'B2', 1.4, -0.3); hit(33, 'crisp', undefined, 1.6, 0); hit(s.tag, 'tray', 'B4', 2.2, 0.4); boom(s.tag, 0.75); past(s.spin - 0.25, 1); hit(s.spin + 0.25, 'loaf', 'G3', 2.2); hit(37, 'crisp', undefined, 1.5);
  // 가게가 늘고(음이 오르고) 셔터가 내려간다(음이 내려온다)
  past(s.grow - 0.5, 1.1); boom(s.grow, 0.9); for (let i = 0; i < 4; i++) { const b = s.grow + 0.25 * Math.round((8 + i * 14) / 4); hit(b, 'clunk', ['E3', 'G3', 'A3', 'B3'][i], 2.2, i % 2 ? 0.4 : -0.4); tom(b, ['B3', 'D4', 'E4', 'G4'][i], 1.5, i % 2 ? 0.3 : -0.3); }
  for (let i = 0; i < 4; i++) { hit(s.shut + i / 2 - 0.25, 'wheel', undefined, 1.8, i % 2 ? 0.4 : -0.4); hit(s.shut + i / 2, 'oven', ['B2', 'G2', 'E2', 'D2'][i], 1.9, i % 2 ? 0.35 : -0.35); tom(s.shut + i / 2, ['G3', 'E3', 'B2', 'G2'][i], 1.4, 0); }
  boom(s.alone, 0.7); past(s.alone, 0.9, 0, 0.4); tom(44.5, 'B3', 1, -0.3);
  // 백화점
  past(s.store - 0.5, 1.3, 0.4); boom(s.store, 1.05); hit(s.store, 'oven', 'E2', 2, 0.4); hit(s.offer, 'wheel', undefined, 1.8, 0.4); hit(s.offer, 'clunk', 'E3', 2, 0.4); tom(46.5, 'B2', 1.3, 0.4);
  boom(s.fold, 0.7); hit(s.fold, 'step', 'E3', 2, -0.3); tom(s.fold, 'E4', 1.7, -0.3); hit(48, 'clunk', 'E3', 1.7, 0.4); hit(s.back, 'wheel', undefined, 1.7, 0.4); past(s.back + 0.25, 1.2, 0.4, 0.42); tom(s.back, 'E2', 1.5, 0.3); tom(49.5, 'E4', 1.2, -0.3); tom(50, 'E2', 1.3, 0); add(50, 'kick', { gain: 1.1 }); hit(50.5, 'oven', 'D2', 1.7, 0); tom(50.5, 'B3', 1.1, -0.2); tom(50.75, 'E4', 1.2, -0.2);
  add(s.hush, 'swell', { pitches: ['B3', 'D4', 'G4'], seconds: 0.9, gain: 0.7 });
  // 답: 문이 열리고 손님이 쏟아진다
  add(s.open, 'air', { gain: 1.1 }); boom(s.open, 1.45); hit(s.open, 'oven', 'G2', 2); hit(s.open, 'tray', 'G5', 2); add(s.open, 'bass', { pitch: 'G1', seconds: 0.45, gain: 1.4 });
  for (const [b, pan] of [[53.75, 0.6], [54.5, -0.6], [55.5, 0.6], [57.25, -0.6]]) past(b, 1.2, pan, 0.36); hit(s.pay, 'coin', 'G6', 2.6, 0.2); hit(s.pay + 0.5, 'coin', 'D6', 1.8, 0.2); fill(s.snap, ['E3', 'G3', 'B3', 'D4'], 1);
  // 찰칵: 찍을 때마다 손님이 선다
  for (let i = 0; i < 4; i++) { hit(s.snap + 0.5 + i, 'camera', undefined, 2.6, -0.1); hit(s.join + i, 'step', ['B2', 'D3', 'E3', 'G3'][i], 2.1, 0.2 + 0.1 * i); tom(s.join + i, ['B3', 'D4', 'E4', 'G4'][i], 1.5, 0.2); } hit(s.ad, 'coin', 'E6', 2.6, -0.2); hit(s.ad + 0.5, 'coin', 'B5', 1.8, -0.2); hit(63, 'camera', undefined, 2, -0.1);
  fill(s.line, ['E2', 'G2', 'B2', 'E3', 'G3', 'B3'], 1.05); hit(s.line, 'clunk', 'B2', 2, 0.3); past(65.75, 1.3, 0, 0.45); boom(s.line2, 0.9); for (let i = 0; i < 4; i++) hit(s.line2 + i / 2, 'step', ['B2', 'D3', 'E3', 'G3'][i], 2, 0.3); boom(68, 1); hit(s.hop, 'oven', 'G2', 1.8, -0.2); hit(s.hop, 'tray', 'G5', 2, -0.2); boom(s.hop, 1); fill(s.home, ['G4', 'E4', 'B3', 'E3'], 0.9);
  // 마지막: 봉투가 툭
  hit(s.home, 'satchel', 'B2', 2.4, 0.3); hit(s.home, 'paper', 'E4', 2.2, 0.3); for (const b of [s.bag1, s.bag2]) { hit(b, 'satchel', 'D3', 2.2, 0.3); hit(b, 'paper', 'G4', 2, 0.3); tom(b, 'E4', 1.4, -0.3); }
  past(s.again - 0.5, 1, 0.3); hit(s.again, 'clunk', 'E3', 2, 0.2); hit(85.5, 'step', 'B2', 1.8, 0.4);

  // 정적이 아닌 곳이 비지 않게 북으로 잇는다
  for (const [b, n, g, pan] of [[27, 'E2', 1.7, 0.3], [27.5, 'G2', 1.2, 0.4], [28, 'E2', 1.5, 0.3], [33, 'E2', 1.7, 0], [33.5, 'B2', 1.2, 0.3], [35, 'E2', 1.8, 0], [35.25, 'B2', 1, 0.3], [35.75, 'E3', 1.2, -0.3], [36, 'E2', 1.7, 0], [49, 'E2', 1.5, 0], [73, 'E2', 1.7, 0], [73.25, 'B2', 1, 0.3], [73.5, 'E4', 1.4, -0.3], [74, 'E2', 1.7, 0], [74.5, 'B3', 1.3, -0.3], [74.75, 'D4', 1.2, -0.3]]) tom(b, n, g, pan);
  for (const b of [27, 33, 35, 73, 74]) { add(b, 'kick', { gain: 1.2, onGrid: true }); add(b, 'bass', { pitch: ROOT(b), seconds: 0.18, gain: 1 }); }

  // 같은 프레임에 같은 악기(북, 동전은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['tom', 'coin', 'tray', 'step'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()].map((c) => { if (c.pitch === undefined) delete c.pitch; return c; });
  // 한 박에 열두 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const kind = ['hat', 'rim', 'wheel', 'coin', 'stab', 'growl', 'tom', 'step'].find((k) => here().filter((c) => c.kind === k).length > (['coin', 'tom', 'step'].includes(k) ? 3 : 0)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.84], [8, 0.78], [14, 0.78], [20, 1.02], [26, 0.78], [32, 0.76], [38, 0.82], [42, 0.74], [45, 0.74], [52, 1.2], [58, 0.94], [64, 1.1], [72, 0.84], [76, 0.92], [84, 0.84]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.55, wheel: 0.7, swish: 0.7, clunk: 0.75, tray: 0.8 }[c.kind] ?? 1);
  return kept;
}
