// "환불하려던 그 옷, 아직 집에 있죠?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 역동적인 드럼: 북이 환불을 연기한다. 답(36박) 전에는 왼쪽에서 나간 북이 두 박 뒤 오른쪽에서 되돌아온다(환불).
// 답이 나온 뒤에는 되돌아오지 않고 낮은 북이 가운데에 눌러앉는다. 짧은 쪽은 두 번, 긴 쪽은 길게 굴린다.
// 물체 소리: 상자 loaf, 종이 paper, 동전 coin, 옷걸이 stick, 테이프 peel, 미는 소리 wheel.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.open)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 18;                                      // 1/4박 뒷자리를 모든 악기가 똑같이 늦춘다(ms). 그림과 만나는 소리는 늦추지 않는다
// 네 박짜리 북 가락: [박, 음, 세기]. SEND가 나가면 두 박 뒤에 같은 꼴로 BACK이 돌아온다
const SEND = [[0, 'E2', 1], [0.75, 'B2', 0.75], [1, 'E3', 0.9], [1.5, 'B2', 0.8]];
const BACK = [[2, 'B2', 0.7], [2.75, 'E3', 0.6], [3, 'G3', 0.8], [3.5, 'E3', 0.7]];
const STAY = [[0, 'E2', 1.2], [0.75, 'E2', 0.7], [1.5, 'G2', 0.95], [2.25, 'E2', 0.7], [2.5, 'B2', 1], [3.25, 'G2', 0.75], [3.5, 'E2', 0.95], [4, 'E2', 1.1], [4.75, 'E2', 0.7], [5.5, 'B2', 1], [6, 'G2', 0.8], [6.5, 'E2', 1], [6.75, 'G2', 0.7], [7, 'B2', 0.9], [7.25, 'G2', 0.8], [7.5, 'E2', 1.1]];
const KICK = [[0, 1], [0.75, 0.65], [2.5, 0.85], [4, 1], [5.5, 0.85], [6.5, 0.8]];
const GHOST = [[1.75, 0.3], [2.25, 0.35], [5.25, 0.3], [6.25, 0.35]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const tom = (b, pitch, gain = 1, pan = 0, onGrid) => add(b, 'tom', { pitch, gain, pan, onGrid });
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.5 * gain, onGrid: true }); add(b, 'tom', { pitch: 'E2', gain: 1.9 * gain, seconds: 0.5, onGrid: true }); tom(b, 'B2', 1.1 * gain, 0.1, true); };

  // 뿌리음. 답이 나온 뒤와 돌아서는 순간(64박)부터 밝은 쪽으로 연다
  const bright = (b) => (b >= s.open && b < s.near) || (b >= s.turn && b < s.home);
  const ROOT = (b) => (bright(b) ? ['G2', 'D2', 'C2', 'D2'] : ['E2', 'E2', 'C2', 'D2'])[Math.floor(b / 4) % 4];
  const CHORD = { E2: ['G3', 'B3', 'E4'], C2: ['G3', 'C4', 'E4'], D2: ['A3', 'D4', 'F#4'], G2: ['B3', 'D4', 'G4'] };
  const SAY = { E2: 'E3', C2: 'C3', D2: 'D3', G2: 'G3' };

  // 구간마다: send 나가는 북, back 돌아오는 북, stay 눌러앉은 북, clap 박수, half 느린 스네어, foot 발소리, hat, rim, low 베이스, say 대답, pad 화음
  const PARTS = [
    [0, 4, { send: 1, back: 0.9, clap: 1, low: 0.85, foot: 0.7 }], [4, 7.75, { send: 1, back: 0.9, clap: 1, low: 0.9, hat: 0.6 }],
    [8, 14, { send: 1, back: 1, clap: 1, low: 0.9, foot: 0.9 }], [14, 19.5, { half: 0.9, low: 0.8, rim: 0.8, foot: 0.6 }],
    [20, 25, { clap: 0.8, low: 0.9 }], [26, 32, { half: 0.9, low: 0.8, rim: 0.7 }], [32, 34, { low: 0.8 }],
    [36, 40, { stay: 1.25, clap: 1.2, low: 1.25, hat: 1, say: 1, pad: 1 }], [40, 46, { stay: 1.2, clap: 1.2, low: 1.25, hat: 1, say: 1.1, pad: 0.9 }],
    [46, 48, { low: 0.8 }], [48, 52, { half: 0.8, low: 0.8, rim: 0.7 }], [52, 56, { clap: 0.85, low: 0.9, rim: 0.7 }],
    [56, 60, { clap: 0.9, low: 0.95, foot: 0.9, hat: 0.6 }], [60, 63.5, { low: 0.7, rim: 0.6 }],
    [64, 72, { stay: 1.1, clap: 1.15, low: 1.2, hat: 0.95, say: 1, pad: 0.8 }],
    [72, 76, { clap: 0.9, low: 0.9, foot: 0.7 }], [76, 84, { stay: 0.9, clap: 1, low: 1, hat: 0.7, say: 0.7 }], [84, 87, { send: 0.9, clap: 0.9, low: 0.9, foot: 0.7 }],
  ];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => { add(b, 'kick', { gain: 1.4 * v }); if (p.low) add(b, 'bass', { pitch: ROOT(b), seconds: b % 4 ? 0.14 : 0.24, gain: 1.1 * v * p.low, bite: 0.9 }); });
    if (p.send) loop(from, to, 4, SEND, (b, n, v) => tom(b, n, 1.5 * v * p.send, -0.45));
    if (p.back) loop(from, to, 4, BACK, (b, n, v) => tom(b, n, 1.35 * v * p.back, 0.5));
    if (p.stay) loop(from, to, 8, STAY, (b, n, v) => tom(b, n, 1.4 * v * p.stay, 0));
    if (p.clap) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2.1 * p.clap }); add(b, 'snare', { gain: 1.5 * p.clap }); }); loop(from, to, 8, GHOST, (b, v) => add(b, 'snare', { gain: 1.3 * v })); }
    if (p.half) loop(from, to, 4, [[2]], (b) => { add(b, 'snare', { gain: 1.9 * p.half }); add(b, 'snap', { gain: 1.7 * p.half }); });
    if (p.foot) loop(from, to, 1, [[0, 0.8], [0.5, 0.6]], (b, v) => add(b, 'step', { pitch: b % 1 ? 'E3' : 'B2', gain: 1.4 * v * p.foot, pan: b % 1 ? 0.3 : -0.3 }));
    if (p.hat) loop(from, to, 1, [[0.25, 0.45], [0.5, 1], [0.75, 0.5]], (b, v) => add(b, 'hat', { gain: 1.2 * v * p.hat, pan: 0.2 }));
    if (p.rim) loop(from, to, 2, [[0.5, 0.8], [1.25, 0.6], [1.75, 0.8]], (b, v) => add(b, 'rim', { gain: 1.3 * v * p.rim, pan: 0.45 }));
    if (p.say) loop(from, to, 4, [[1.75, 0.8], [3.5, 1]], (b, v) => add(b, 'growl', { pitch: SAY[ROOT(b)], seconds: 0.16, gain: 1.15 * v * p.say }));
    if (p.pad) loop(from, to, 4, [[0, 1], [1.5, 0.7], [2.75, 0.8]], (b, v) => add(b, 'stab', { pitches: CHORD[ROOT(b)], seconds: 0.12, bright: 1.2, gain: 1.4 * v * p.pad, pan: 0.05 }));
  }

  // ── 물체 소리 ──
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan, onGrid: true });
  const past = (b, gain = 1, pan = 0, seconds = 0.32) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  // 마디 끝 1박을 북이 1/4박으로 몰아치고 at에 떨어진다
  const fill = (at, notes, gain = 1) => { notes.forEach((n, i) => { tom(at - notes.length / 4 + i / 4, n, (0.9 + (0.6 * i) / notes.length) * gain, (i / notes.length - 0.5) * 0.9, true); if (i >= notes.length / 2) add(at - notes.length / 4 + i / 4, 'snare', { gain: 0.6 * gain, onGrid: true }); }); boom(at, gain); };

  // 붙잡기: 달력이 떨어진다
  fill(0, ['G3', 'E3', 'B2', 'E2'], 1); hit(s.tear0, 'paper', 'E4', 2, 0.4); hit(s.tear1, 'paper', 'G4', 2, 0.4); past(s.tear1 + 0.25, 0.8, 0.5);
  past(s.leave - 0.25, 1); boom(s.leave, 0.8); ['E4', 'G4', 'B4'].forEach((n, i) => { hit(s.slap + i, 'paper', n, 2.4, (i - 1) * 0.3); hit(s.slap + i, 'loaf', ['B2', 'E3', 'G3'][i], 1.4); });
  // 상자를 밀고 와 동전을 받는다
  fill(s.queue, ['E2', 'B2', 'E3', 'G3'], 0.95);
  for (let i = 0; i < 3; i++) { hit(s.queue + i, 'loaf', ['E3', 'D3', 'B2'][i], 2, 0.2 - 0.35 * i); hit(s.queue + i - 0.25, 'wheel', undefined, 1.6, 0.2 - 0.35 * i); hit(s.refund + i, 'coin', ['E6', 'D6', 'B5'][i], 2.4, 0.2 - 0.35 * i); }
  // 상자는 쌓이고(무겁게) 동전은 줄어든다(음이 내려간다)
  past(s.pile - 0.5, 1, -0.4); for (let i = 0; i < 3; i++) { hit(s.pile + i, 'loaf', ['B2', 'D3', 'E3'][i], 2.6, 0.35); tom(s.pile + i, ['E2', 'G2', 'B2'][i], 1.6, 0.2, true); }
  for (let i = 0; i < 5; i++) { hit(s.drain + i / 2, 'coin', ['E6', 'D6', 'B5', 'G5', 'E5'][i], 2.3, -0.3 - 0.1 * i); tom(s.drain + i / 2, ['G3', 'E3', 'B2', 'G2', 'E2'][i], 1.3, -0.3, true); }
  // 연구 스물한 편: 종이 한 장이 1/4박 한 번. 북이 함께 굴러 커진다
  boom(s.study, 0.9);
  for (let i = 0; i <= 20; i++) { const b = s.study + i / 4; hit(b, 'paper', ['E4', 'G4', 'B4', 'G4'][i % 4], (i % 4 ? 1.3 : 2) + 0.03 * i, i % 2 ? 0.45 : -0.45); if (i % 2 === 0 || i > 11) tom(b, ['E2', 'E2', 'B2', 'E2', 'G2', 'E2', 'B2', 'E3'][i % 8], 0.75 + 0.035 * i, 0, true); }
  tom(25.5, 'E3', 1, 0.2, true); tom(25.75, 'B2', 1.1, 0, true);
  // 짧은 쪽은 짧게 두 번, 긴 쪽은 길게 굴린다
  boom(s.short, 0.9); hit(s.short, 'clunk', 'E3', 1.8, -0.4); hit(26.25, 'paper', 'E4', 2, -0.4); tom(26.5, 'E3', 1.5, -0.45, true);
  boom(s.long, 0.9); hit(s.long, 'clunk', 'B2', 1.8, 0.4); ['E4', 'G4', 'B4', 'D5'].forEach((n, i) => hit(28.25 + i / 4, 'paper', n, 1.8, 0.4)); ['E3', 'D3', 'B2', 'G2', 'E2', 'G2', 'B2', 'D3', 'E3'].forEach((n, i) => tom(28.5 + i / 4, n, 1.1 + 0.05 * i, 0.45, true));
  // 들썩인다: 양쪽이 똑같이. 악기가 하나씩 빠지고 정적
  for (const b of [32, 33, 34]) { hit(b, 'loaf', 'E3', 1.8, -0.45); hit(b + 0.25, 'loaf', 'E3', 1.8, 0.45); hit(b + 0.5, 'rim', undefined, 1.2, 0); tom(b, 'E2', 1.3 - 0.15 * (b - 32), 0, true); }
  add(s.hush, 'swell', { pitches: ['G3', 'B3', 'E4'], seconds: 1, gain: 0.7 });
  // 답: 왼쪽에서 넷이 튀어 나간다
  add(s.open, 'air', { gain: 1 }); boom(s.open, 1.4); add(s.open, 'bass', { pitch: 'G1', seconds: 0.45, gain: 1.4 });
  for (let i = 0; i < 4; i++) { hit(s.open + i / 2, 'loaf', ['G3', 'E3', 'D3', 'B2'][i], 2.6, -0.5); past(s.open + i / 2, 1, -0.6); } hit(38, 'stick', undefined, 1.7, -0.4); hit(38.5, 'stick', undefined, 1.7, -0.4);
  // 오른쪽은 둘만 나가고, 네 벌이 척척 걸린다. 한 벌마다 음이 올라간다
  fill(s.keep, ['E3', 'D3', 'B2', 'G2'], 1.1); for (const b of [s.keep, s.keep + 1]) { hit(b, 'loaf', 'D3', 2.2, 0.5); past(b, 1, 0.6); }
  for (let i = 0; i < 4; i++) { hit(s.hang + i / 2, 'stick', undefined, 2, 0.4); hit(s.hang + i / 2, 'glass', ['D5', 'G5', 'B5', 'D6'][i], 1.6, 0.3); }
  // 왜일까요? 하루, 이틀, 한 달: 북도 하나, 둘, 넷
  past(s.near - 0.5, 1); boom(s.near, 0.8); hit(s.near, 'loaf', 'E3', 2); tom(47.5, 'E3', 1.2, 0.2, true);
  boom(s.day1, 0.8); hit(s.day1, 'step', 'B2', 2, -0.3); tom(49, 'E3', 1.2, -0.3, true); hit(s.day2, 'paper', 'E4', 2.2, 0.4); boom(s.day2, 0.8); hit(s.day2, 'stick', undefined, 1.5, -0.3); tom(51, 'E3', 1.2, -0.3, true); tom(51.5, 'G3', 1.2, 0.3, true);
  for (let i = 0; i < 4; i++) { hit(s.month + i / 2, 'paper', ['E4', 'G4', 'B4', 'D5'][i], 2.1, 0.4); tom(s.month + i / 2, ['E2', 'G2', 'B2', 'E3'][i], 1.5, 0, true); } fill(s.back, ['E2', 'G2', 'B2', 'D3'], 0.9);
  // 밀고 간다. 가게 앞에서 멈추고, 망설이는 동안 테두리만 남는다
  for (let i = 0; i < 4; i++) hit(s.back + i, 'wheel', undefined, 2, -0.2 + 0.1 * i); boom(s.arrive, 0.9); hit(s.arrive, 'clunk', 'E3', 1.9, 0.2); hit(s.arrive + 0.5, 'coin', 'E6', 1.8, 0.4); tom(s.glance, 'B2', 1.1, 0, true); tom(62.5, 'E2', 1.1, 0, true); fill(s.turn, ['E2', 'G2', 'B2', 'E3', 'G3', 'G3'], 1.05);
  // 돌아선다: 발걸음이 반 박씩. 이쪽으로 스쳐 간다
  for (let i = 0; i < 8; i++) hit(s.turn + i / 2, 'step', i % 2 ? 'E3' : 'B2', 1.6 + 0.1 * i, -0.1 - 0.07 * i); past(s.past - 0.5, 1.4, -0.6, 0.45); boom(s.past, 0.9); hit(s.shut - 0.25, 'peel', undefined, 1.4, 0.2); hit(s.shut, 'loaf', 'B2', 2.8, 0.2); tom(71, 'B2', 1.2, 0.2, true); tom(71.5, 'E3', 1.2, -0.2, true);
  // 마지막
  boom(s.home, 0.85); tom(73, 'E3', 1.1, 0.2, true); tom(74, 'B2', 1.1, -0.2, true); hit(s.last, 'paper', 'E4', 2.4, 0.4); past(s.last + 0.25, 1, 0); tom(75.5, 'G2', 1.1, 0, true); boom(76, 0.85);
  past(s.again - 0.5, 1, 0.3); hit(s.again, 'loaf', 'E3', 2, 0.3); hit(85.5, 'clunk', 'E3', 1.5, 0.5);

  for (let i = 0; i < 3; i++) for (const side of [0, 1]) hit(s.long + 1.5 + i + side / 2, 'loaf', side ? 'E3' : 'B2', 1.5, side ? 0.45 : -0.45);          // 옷장이 번갈아 들썩인다
  for (const [b, n] of [[62, 'E6'], [63, 'G6'], [69, 'B5']]) hit(b, 'coin', n, 1.9, 0.4);                     // 계산대의 동전이 재촉한다
  // 정적이 아닌 곳이 비지 않게 북으로 잇는다. 정적은 35박 하나뿐이다
  for (const [b, n, g, pan] of [[19, 'E2', 1.7, 0], [19.25, 'B2', 1, -0.3], [19.5, 'G2', 1.3, 0.3], [19.75, 'B2', 1.2, 0], [27, 'E2', 1.6, 0], [27.5, 'G2', 1.2, 0.3], [27.75, 'B2', 1.3, 0.4], [30.75, 'D3', 1.2, 0.45], [31, 'E2', 1.7, 0], [31.25, 'B2', 1, 0.3], [31.5, 'G2', 1.2, -0.3], [31.75, 'E2', 1.3, 0], [47, 'E2', 1.6, 0], [47.25, 'B2', 1, -0.3], [47.75, 'G3', 1.2, 0.3], [49.5, 'B2', 1.1, 0.2], [51, 'E2', 1.3, 0], [57, 'E2', 1.2, 0], [59, 'E2', 1.3, 0], [59.5, 'B2', 1.1, 0.3], [73, 'E2', 1.2, 0]]) tom(b, n, g, pan, true);
  for (const b of [19, 27, 31, 47]) { add(b, 'kick', { gain: 1.2, onGrid: true }); add(b, 'bass', { pitch: ROOT(b), seconds: 0.18, gain: 0.95 }); }

  // 같은 프레임에 같은 악기(북, 동전, 종이는 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['tom', 'coin', 'paper'].includes(c.kind) ? c.pitch : ''} ${c.kind === 'loaf' ? c.pan : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()].map((c) => { if (c.pitch === undefined) delete c.pitch; return c; });
  // 한 박에 열두 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const kind = ['hat', 'step', 'rim', 'stab', 'wheel', 'growl', 'tom'].find((k) => here().some((c) => c.kind === k)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.84], [8, 0.8], [14, 0.8], [20, 0.82], [26, 0.78], [32, 0.7], [36, 1.2], [46, 0.76], [52, 0.82], [60, 0.72], [64, 1.08], [72, 0.84], [76, 0.92], [84, 0.84]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.6, wheel: 0.7, swish: 0.7, clunk: 0.8 }[c.kind] ?? 1);
  return kept;
}
