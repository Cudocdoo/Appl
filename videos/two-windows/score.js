// "볼보는 중국 차일까요, 스웨덴 차일까요?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 역동적인 드럼: 높은 북(왼쪽, 유럽 창구)과 낮은 북(오른쪽, 미국 창구)이 **같은 리듬으로** 묻는다. 창구마다 질문만 다르다는 이야기와 같다.
//   49박 전에는 높은 북이 앞서고, 49박부터 낮은 북이 앞선다. 89박 통과와 106박 결론에서는 둘이 번갈아 치고 화음이 밝아진다.
// 물체 소리: 차단기 panel, 도장 book, 열쇠 latch, 동전 coin, 이름표와 서류 paper, 눈금판 tick.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.slam)], [toFrame(story.hush2), toFrame(story.polar)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 18;                                      // 1/4박 뒷자리를 모든 악기가 똑같이 늦춘다(ms). 그림과 만나는 소리는 늦추지 않는다
// 묻는 리듬: 짧게, 짧게, 길게, 한 번 더. [박, 높은 북의 음, 낮은 북의 음, 세기]
const ASK = [[0, 'C4', 'F2', 0.95], [0.25, 'C4', 'F2', 0.55], [0.75, 'F4', 'C3', 1], [1.5, 'D#4', 'G#2', 0.8]];
const KICK = [[0, 1], [0.75, 0.6], [2.5, 0.9], [4, 1], [4.75, 0.6], [5.5, 0.8], [6.5, 0.9]];
const GHOST = [[1.75, 0.3], [3.75, 0.35], [5.25, 0.3], [7.75, 0.4]];
const CHORD = { F2: ['G#3', 'C4', 'F4'], 'C#2': ['G#3', 'C#4', 'F4'], 'D#2': ['G3', 'A#3', 'D#4'], 'G#1': ['G#3', 'C4', 'D#4'] };
const SAY = { F2: 'F3', 'C#2': 'C#3', 'D#2': 'D#3', 'G#1': 'G#2' };

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const tom = (b, pitch, gain = 1, pan = 0, onGrid = true) => add(b, 'tom', { pitch, gain, pan, onGrid });
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.5 * gain, onGrid: true }); add(b, 'tom', { pitch: 'F2', gain: 1.8 * gain, seconds: 0.5, onGrid: true }); tom(b, 'C3', 1.1 * gain, 0.2); };
  const bright = (b) => (b >= s.stamp - 1 && b < s.hush2) || (b >= s.both && b < s.hang);
  const ROOT = (b) => (bright(b) ? ['G#1', 'D#2', 'C#2', 'D#2'] : ['F2', 'F2', 'C#2', 'D#2'])[Math.floor(b / 4) % 4];

  // 구간마다: high 유럽 북, deep 미국 북(둘 다 있으면 두 박씩 주고받는다), clap 박수, half 느린 스네어, run 발소리, hat, rim, low 베이스, say 대답, pad 화음
  const PARTS = [
    [0, 8, { high: 1, deep: 1, clap: 1, run: 0.7, low: 0.9 }], [8, 14, { deep: 1.1, clap: 0.9, low: 1, hat: 0.7 }],
    [14, 22, { high: 1.35, clap: 0.9, low: 0.95, rim: 0.7 }], [22, 29, { high: 1, half: 0.9, low: 0.95, hat: 0.7 }], [29, 36, { high: 1.35, run: 0.8, clap: 1, low: 1, hat: 0.8 }],
    [36, 42, { clap: 1, run: 0.9, rim: 0.7, low: 0.8 }], [42, 47.5, { high: 1.1, clap: 0.9, low: 0.95, hat: 0.9 }],
    [49, 56, { deep: 1.7, clap: 1.3, low: 1.35, say: 1.1, pad: 0.9, hat: 0.6 }], [56, 64, { deep: 1.25, half: 1, low: 1.1, hat: 0.8 }], [64, 69, { run: 1.1, clap: 1.1, low: 0.9, rim: 0.7 }], [69, 74, { deep: 1.2, clap: 1, low: 1.05, hat: 0.9 }],
    [74, 80, { deep: 0.9, clap: 0.9, low: 1, rim: 0.7 }], [80, 84.5, { run: 0.8, half: 0.8, low: 0.9, rim: 0.8 }], [84.5, 89, { deep: 0.9, run: 0.8, half: 0.9, low: 1, hat: 0.7 }],
    [89, 93.5, { high: 1.35, deep: 1.35, clap: 1.25, low: 1.3, hat: 0.8, pad: 1 }], [95, 101, { deep: 1.7, half: 1.2, low: 1.35, say: 1 }], [101, 106, { run: 0.9, clap: 0.9, low: 0.8 }],
    [106, 114, { high: 1.4, deep: 1.4, clap: 1.2, low: 1.25, hat: 0.9, pad: 1 }], [114, 124, { high: 1.05, deep: 1.05, clap: 1, low: 1, hat: 0.7, pad: 0.6 }], [124, 128, { high: 1, deep: 1, clap: 1, run: 0.7, low: 0.9 }],
  ];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => { add(b, 'kick', { gain: 1.4 * v }); add(b, 'bass', { pitch: ROOT(b), seconds: b % 4 ? 0.14 : 0.24, gain: 1.1 * v * p.low, bite: 0.9 }); });
    const both = p.high && p.deep, high = (b, h, d, v) => tom(b, h, 1.35 * v * p.high, -0.35, false), deep = (b, h, d, v) => { tom(b, d, 1.45 * v * p.deep, 0.3, false); if (b % 1 === 0.75) tom(b, 'F3', 1 * v * p.deep, 0.4, false); };
    if (p.high) loop(from, to, both ? 4 : 2, ASK, high);
    if (p.deep) loop(from, to, both ? 4 : 2, both ? ASK.map(([b, ...r]) => [b + 2, ...r]) : ASK, deep);
    if (p.run) loop(from, to, 1, [[0, 'B2', 1], [0.25, 'D#3', 0.5], [0.5, 'D#3', 0.75], [0.75, 'B2', 0.55]], (b, n, v) => add(b, 'step', { pitch: n, gain: 1.6 * v * p.run, pan: b % 0.5 ? 0.4 : -0.4 }));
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
  // 마디 끝 채우기. at에 큰 북이 떨어진다
  const fill = (at, notes, gain = 1, pan = 0) => { notes.forEach((n, i) => { tom(at - notes.length / 4 + i / 4, n, (0.9 + (0.6 * i) / notes.length) * gain, pan || (i / notes.length - 0.5) * 0.9); if (i >= notes.length / 2) add(at - notes.length / 4 + i / 4, 'snare', { gain: 0.6 * gain, onGrid: true }); }); boom(at, gain); };
  const keyDown = (b, pan = 0) => { hit(b, 'latch', undefined, 2.4, pan); hit(b, 'clunk', 'F3', 1.6, pan); };
  const gateDown = (b, gain = 1) => { boom(b, 1.3 * gain); hit(b, 'panel', 'F2', 2.2 * gain, 0.15); hit(b, 'clunk', 'C3', 2 * gain, 0.3); };
  const gateUp = (b) => { hit(b - 0.5, 'wheel', undefined, 1.8, 0.3); hit(b - 0.25, 'wheel', undefined, 2, 0.3); hit(b, 'clunk', 'G#3', 2, 0.3); };

  fill(0, ['F3', 'C3', 'G#2', 'F2'], 0.95); past(4, 0.8, 0.3); hit(4.75, 'paper', 'C5', 2, 0.3);
  past(s.leave - 0.25, 1); keyDown(s.key); boom(s.key, 0.9); past(12.25, 0.7); hit(13, 'latch', undefined, 1.5);
  // 유럽 창구
  fill(s.booth, ['F3', 'G#3', 'C4', 'D#4'], 0.95); hit(s.booth, 'panel', 'F2', 1.6, -0.3); hit(s.booth + 0.25, 'clunk', 'F3', 1.8, 0.3); past(s.aside - 0.25, 0.9, -0.3); keyDown(s.aside, -0.4); hit(s.peek, 'clunk', 'G#3', 1.5); hit(21, 'clunk', 'C3', 1.8);
  for (let i = 0; i < 5; i++) { hit(s.coin + i / 2, 'coin', ['C6', 'D#6', 'F6', 'G#6', 'C7'][i], 2.6, 0.5); tom(s.coin + i / 2, ['F2', 'G#2', 'C3', 'D#3', 'F3'][i], 1.2, 0.3); }
  past(s.swap, 1.1, 0, 0.4); hit(s.come, 'clunk', 'F3', 1.8); past(s.free - 0.25, 1.2, 0.5); ['C7', 'G#6', 'F6', 'D#6'].forEach((n, i) => hit(s.free + i / 8, 'coin', n, 1.5, 0.5));
  gateUp(s.lift); fill(s.lift, ['C4', 'D#4', 'F4', 'G#4'], 0.9, -0.3); past(s.go + 0.5, 1.5, 0.4, 0.5);
  boom(s.pair, 0.8); hit(s.pair, 'clunk', 'F3', 1.6, -0.3); hit(s.pair + 0.25, 'clunk', 'G#3', 1.6, 0.3); keyDown(s.keyA, -0.35); tom(s.keyA, 'F3', 1.5, -0.3); keyDown(s.keyB, 0.35); tom(s.keyB, 'F3', 1.5, 0.3); past(40.25, 0.8); hit(41, 'latch', undefined, 1.6);
  // 미국 창구: 북이 촘촘해지다 뚝 끊긴다
  boom(s.us, 1); hit(s.us, 'panel', 'F2', 1.6, 0.3); keyDown(s.aside2, -0.4); hit(s.peek2, 'clunk', 'G#3', 1.4);
  for (let i = 0; i < 8; i++) { const b = s.rise + i / 4; tom(b, ['F2', 'F2', 'G#2', 'C3', 'C3', 'D#3', 'F3', 'G#3'][i], 1 + 0.08 * i, i % 2 ? 0.35 : -0.35); hit(b, 'wheel', undefined, 1.2 + 0.1 * i, 0.3); if (i > 3) add(b, 'snare', { gain: 0.5 + 0.12 * (i - 4), onGrid: true }); }
  add(s.hush, 'swell', { pitches: ['F3', 'G#3', 'C4'], seconds: 0.9, gain: 0.7 });
  add(s.slam, 'air', { gain: 1.1 }); gateDown(s.slam, 1.1); add(s.slam, 'bass', { pitch: 'F1', seconds: 0.5, gain: 1.4 });
  hit(50.5, 'clunk', 'C3', 1.5, 0.2); past(s.take - 0.25, 1, -0.2); keyDown(s.take, -0.2); tom(s.take, 'F3', 1.5, -0.2); past(53.75, 0.8); hit(54, 'latch', undefined, 1.5);
  // 눈금판
  fill(s.dial, ['F2', 'G#2', 'C3', 'F3'], 0.9); hit(s.mark, 'tick', 'F5', 2.4, 0); hit(s.mark, 'chop', undefined, 1.5); for (let i = 0; i < 4; i++) hit(s.zone - 0.75 + i / 4, 'tick', ['F5', 'G#5', 'C6', 'D#6'][i], 1.8); gateDown(s.zone, 0.9); hit(63, 'clunk', 'C3', 1.5, 0.2);
  [s.bump, 66.5, 67.5].forEach((b, i) => { hit(b, 'clunk', ['C3', 'D#3', 'F3'][i], 2.2, 0.2); tom(b, ['F2', 'F2', 'C3'][i], 1.6, 0.2); add(b, 'kick', { gain: 1.1, onGrid: true }); });
  for (let i = 0; i < 6; i++) { hit(s.needle + i / 4, 'tick', ['F5', 'G#5', 'A#5', 'C6', 'D#6', 'F6'][i], 2 + 0.1 * i); tom(s.needle + i / 4, ['F2', 'G#2', 'A#2', 'C3', 'D#3', 'F3'][i], 1.1 + 0.09 * i, 0.2); } boom(s.full, 1); hit(72.5, 'tick', 'F6', 1.8);
  // 심사: 볼 때마다 소리가 하나씩
  past(s.lens - 0.25, 0.9); hit(s.lens, 'pop', 'F5', 1.6, -0.2); hit(s.plate, 'panel', 'F2', 1.4); boom(s.plate, 0.8); hit(79, 'step', 'F3', 1.6, -0.3);
  for (let i = 0; i < 6; i++) { hit(s.docs + i / 2, 'paper', ['C5', 'D#5', 'F5', 'G#5', 'F5', 'D#5'][i], 1.8, -0.3 + i * 0.12); if (i % 2 === 0) hit(s.docs + i / 2 + 0.25, 'pop', 'C6', 1.1, 0); }
  hit(s.remote, 'click', undefined, 2.4); [85.25, 86.25, 87.25].forEach((b, i) => { hit(b, 'click', undefined, 2); hit(b + 0.25, 'wheel', undefined, 2, i % 2 ? 0.4 : -0.4); past(b + 0.25, 0.7, i % 2 ? 0.4 : -0.4, 0.25); });
  fill(s.stamp, ['F3', 'G#3', 'C4', 'D#4'], 1.15); hit(s.stamp, 'book', 'F3', 2.8); hit(s.stamp, 'clunk', 'F3', 1.8); gateUp(s.open); past(s.pass + 0.5, 1.6, 0.4, 0.5);
  add(s.hush2, 'swell', { pitches: ['F3', 'G#3', 'C4'], seconds: 0.6, gain: 0.6 });
  boom(s.polar, 0.9); hit(s.polar, 'clunk', 'F3', 1.8); gateDown(s.slam2, 1.15); [99, 100].forEach((b) => { hit(b, 'clunk', 'C3', 2, 0.2); tom(b, 'F2', 1.6, 0.2); });
  boom(101, 0.6); past(s.blank - 0.25, 0.9); hit(s.blank, 'paper', 'D#5', 2.6); hit(s.shrug, 'pop', 'F4', 1.8, -0.3); hit(105, 'paper', 'C5', 1.8);
  // 결론: 왼쪽 창구, 오른쪽 창구
  fill(s.both, ['F2', 'C3', 'F3', 'C4'], 1.1); hit(s.both, 'panel', 'F2', 1.6); hit(s.left, 'paper', 'C5', 2.8, -0.4); tom(s.left, 'F4', 2, -0.4); hit(s.right, 'paper', 'F4', 2.8, 0.4); tom(s.right, 'F2', 2.1, 0.4); boom(s.right, 0.9);
  past(s.home - 0.25, 1); boom(s.home, 0.8); hit(s.hang, 'paper', 'C5', 2.4, -0.3); hit(s.hang, 'latch', undefined, 1.8, -0.3); past(s.back - 0.5, 1); hit(s.back, 'paper', 'F5', 2.4, 0.3); fill(s.big, ['F2', 'C3', 'F3', 'C4'], 1); hit(s.big, 'clunk', 'F3', 2);

  // 같은 프레임에 같은 악기(음이 있는 것은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['tom', 'coin', 'step', 'clunk'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()].map((c) => { if (c.pitch === undefined) delete c.pitch; return c; });
  // 정적 칸은 비우고, 한 박에 열두 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const kind = ['hat', 'rim', 'wheel', 'stab', 'step', 'growl', 'tick', 'coin', 'tom'].find((k) => here().filter((c) => c.kind === k).length > (['coin', 'tom', 'tick'].includes(k) ? 3 : 0)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 49박, 89박, 106박에서 연다
  const LEVEL = [[0, 0.86], [8, 0.82], [14, 0.86], [22, 0.84], [29, 0.94], [36, 0.82], [42, 0.9], [49, 1.18], [56, 0.96], [64, 0.9], [69, 0.98], [74, 0.86], [80, 0.84], [84, 0.9], [89, 1.15], [95, 1.15], [101, 0.84], [106, 1.15], [114, 0.92], [124, 0.9]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.55, wheel: 0.7, swish: 0.7, clunk: 0.75, panel: 0.8 }[c.kind] ?? 1);
  return kept;
}
