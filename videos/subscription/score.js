// "구독" 편의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 전자피아노의 통통 튀는 두 마디가 매달 돌아오는 결제처럼 되풀이된다. 카드 긁는 소리와 동전이 드럼을 거든다.
// 내레이션이 없으므로 움직임마다 소리 하나를 붙이고, 튈 때마다 음이 오르내려 물체가 말하는 것처럼 들리게 한다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const Am = ['G3', 'C4', 'E4', 'B4'], Dm = ['F3', 'C4', 'E4', 'A4'], F = ['A3', 'C4', 'E4', 'G4'], G = ['B3', 'D4', 'F4', 'A4'], C = ['G3', 'B3', 'E4', 'A4'];
const ROOT = new Map([[Am, ['A1', 'A2']], [Dm, ['D2', 'D3']], [F, ['F1', 'F2']], [G, ['G1', 'G2']], [C, ['C2', 'C3']]]);
// 두 마디 가락: [박, 음, 세기, 길이(초)]. 짧게 통통 튀다가 두 번째 마디 끝을 비워 둔다. 그 자리는 물체가 답한다
const RIFF = [[0, 'A4', 1, 0.12], [0.5, 'C5', 0.8, 0.1], [0.75, 'D5', 0.6, 0.08], [1.25, 'E5', 1, 0.2], [2, 'D5', 0.85, 0.1], [2.5, 'C5', 0.9, 0.1], [3.25, 'A4', 0.95, 0.16],
  [4, 'G4', 0.9, 0.1], [4.5, 'A4', 0.95, 0.1], [4.75, 'C5', 0.6, 0.08], [5.25, 'D5', 1, 0.22], [6, 'C5', 0.85, 0.1], [6.5, 'E5', 0.95, 0.14]];
const KICKS = [[0, 1], [0.75, 0.55], [2, 0.9], [2.5, 0.75], [4, 1], [4.75, 0.55], [5.5, 0.7], [6, 0.9], [7.5, 0.7]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan, onGrid: true });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };

  // 화음은 네 박마다. 답이 나온 40박부터 밝은 C로 연다
  const ORDER = [Am, Dm, Am, F, Am, Dm, F, Am, Dm, Am, C, G, F, G, C, Am, F, C, Dm];
  const chordAt = (b) => ORDER[Math.floor(b / 4)];
  // 구간마다 비트의 두께
  const PARTS = [
    [0, 4, { hat: 0.9, lead: 1, low: 1, q: 0.8 }], [4, 8, { hat: 0.8, lead: 0.9, low: 1, q: 0.78 }], [8, 12, { hat: 0.9, lead: 0.9, low: 1, pad: 0.5, q: 0.82 }],
    [12, 16, { lead: 0.85, low: 0.9, q: 0.76 }], [16, 20, { hat: 1, fill: 0.8, lead: 0.9, low: 1, pad: 0.6, q: 0.82 }], [20, 24, { hat: 1, fill: 1, lead: 0.85, low: 1, pad: 0.7, q: 0.86 }],
    [24, 28, { fill: 0.7, lead: 1, low: 0.9, q: 0.76 }], [28, 32, { hat: 0.6, lead: 0.9, low: 1, pad: 0.7, q: 0.84 }],
    [36, 37, { hat: 1, lead: 1, low: 1.1, pad: 1, q: 1 }],
    [40, 48, { hat: 1.1, fill: 0.9, lead: 1.15, low: 1.2, pad: 1, big: true, q: 1 }], [48, 52, { hat: 0.9, fill: 0.8, lead: 1, low: 1.1, pad: 0.8, q: 0.95 }],
    [52, 56, { hat: 0.7, lead: 0.95, low: 1, pad: 0.6, q: 0.88 }], [56, 60, { hat: 1, fill: 0.9, lead: 1, low: 1.1, pad: 0.8, q: 0.95 }],
    [60, 63, { hat: 0.7, lead: 0.95, low: 1, pad: 0.6, q: 0.88 }], [63, 68, { hat: 1.15, fill: 1, lead: 1.15, low: 1.2, pad: 1, big: true, q: 1 }],
    [68, 72, { lead: 0.75, low: 0.85, q: 0.76 }], [72, 76, { hat: 0.7, lead: 0.9, low: 1, q: 0.8 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.q;
    loop(from, to, 8, KICKS, (b, v) => add(b, 'kick', { gain: 1.3 * v * q, onGrid: true }));
    loop(from, to, 4, [[1], [3]], (b) => { add(b, 'snap', { gain: 1.4 * q }); if (q > 0.8) add(b, 'snare', { gain: q }); });
    if (p.hat) loop(from, to, 2, [[0.5, 1], [1.5, 1], [1.75, 0.5]], (b, v) => add(b, 'hat', { gain: 1.2 * p.hat * v, pan: 0.25 }));
    if (p.fill) loop(from, to, 4, [[1.25, 0.6], [2.75, 0.8], [3.75, 0.9]], (b, v) => add(b, 'rim', { gain: 1.5 * p.fill * v, pan: -0.35 }));
    loop(from, to, 8, RIFF, (b, n, v, seconds) => add(b, 'epiano', { pitch: n, seconds, gain: 1.9 * v * p.lead * q, pan: -0.12 }));
    if (p.pad) loop(from, to, 4, p.big ? [[0.5, 0.9], [1.5, 0.8], [3.5, 0.9]] : [[1.5, 0.7], [3.5, 0.6]], (b, v) => add(b, 'stab', { pitches: chordAt(b), seconds: 0.09, bright: p.big ? 1.2 : 0.7, gain: 1.4 * v * p.pad, pan: 0.15 }));
    // 베이스는 한 옥타브를 껑충 오르내린다
    loop(from, to, 4, [[0, 0, 1], [0.75, 1, 0.7], [2, 0, 0.9], [2.5, 1, 0.8], [3.5, 1, 0.6]], (b, o, v) => add(b, 'bass', { pitch: ROOT.get(chordAt(b))[o], seconds: 0.13, gain: 1.0 * v * p.low * q, bite: 0.8 }));
  }

  // ── 물체가 내는 소리 ──
  const UP = ['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6'];
  s.leak.forEach((b, i) => { hit(b, 'coin', ['E6', 'D6', 'C6', 'D6'][(i + 3) % 4], 2.2, 0.3); hit(b + 0.5625, 'coin', 'A5', 0.9, 0.35); });
  // 밀어내면 휙, 돌아와서 뿅
  s.boomerang.forEach((b, i) => { add(b - 0.75, 'swish', { gain: 1.3, seconds: 0.35, pan: i ? -0.6 : 0.6, onGrid: true }); hit(b, 'boing', ['E4', 'G4'][i], 2.4); hit(b, 'book', 'A3', 1); });
  for (let i = 0; i < 4; i++) hit(s.eight + 0.1875 + i * 0.125, 'pop', UP[i], 1.4, i % 2 ? 0.2 : -0.2);
  s.spill.forEach((b, i) => { hit(b, 'pop', UP[9 - i], 1.9, i % 2 ? 0.4 : -0.4); if (i % 2) hit(b + 0.75, 'tap', 'E4', 1.3, i % 4 > 1 ? 0.4 : -0.4); });
  s.ten.forEach((b, i) => hit(b, 'boing', UP[i], 1.7, (i - 4.5) * 0.11));
  s.grid.forEach((b, i) => { if (i % 2 === 0) hit(b, 'tom', ['A2', 'C3', 'D3', 'E3', 'A3'][i / 2], 1.1 + i * 0.05); }); hit(s.grid[8], 'satchel', 'A2', 1.3);
  for (let i = 0; i < 4; i++) hit(15 + i * 0.125, 'tap', UP[i + 2], 1.8, (i - 1.5) * 0.25); hit(23, 'boing', 'A3', 2.2);
  s.two.forEach((b, i) => { hit(b, 'pop', ['E5', 'C5'][i], 2.4, i ? 0.3 : -0.3); hit(b + 0.75, 'tap', 'A4', 1.2, i ? 0.3 : -0.3); });
  hit(s.refill, 'boing', 'E5', 1.6);
  s.many.forEach((b, i) => { hit(b, 'pop', UP[9 - i], 2.4, i % 2 ? 0.35 : -0.35); hit(b, 'tom', ['A3', 'G3', 'E3', 'D3'][i % 4], 0.9); });
  s.raise.forEach((b, i) => { hit(b, 'coin', ['E6', 'G6'][i], 3, i ? 0.25 : -0.25); hit(b, 'boing', ['A3', 'C4'][i], 2.2); hit(b + 0.6875, 'coin', 'C6', 1.3, i ? 0.25 : -0.25); });
  s.shrug.forEach((b, j) => { for (let i = 0; i < 5; i++) hit(b + i * 0.125, 'tap', UP[j ? 4 - i : i], 1.5, (i - 2) * 0.2 * (j ? -1 : 1)); });
  // 카드를 긁는다. 점점 촘촘해지다 뚝
  hit(s.reader, 'satchel', 'A2', 1.3);
  s.swipe.forEach((b, i) => { add(b, 'swipe', { gain: 2 + 0.1 * i, up: i % 2 ? -1 : 1, pan: i % 2 ? -0.3 : 0.3, onGrid: true }); hit(b, 'coin', UP[Math.min(4 + Math.floor(i / 2), 9)], 1.5 + 0.08 * i, i % 2 ? -0.3 : 0.3); });
  for (let b = 32; b < 34; b += 0.25) { hit(b, 'tom', ['A2', 'C3', 'D3', 'E3', 'G3', 'A3', 'C4', 'D4'][(b - 32) * 4], 0.8 + 0.3 * (b - 32)); if (b % 0.5 === 0) add(b, 'kick', { gain: 0.95, onGrid: true }); }
  add(s.hush, 'swell', { pitches: ['G3', 'B3', 'E4'], seconds: 0.9, gain: 0.7 });
  // 답: 껑충, 쏙. 그리고 동전 하나만 남아 돌다가 눕는다
  hit(s.drop, 'boing', 'C5', 3); hit(s.drop, 'satchel', 'F2', 1.4); add(s.drop, 'air', { gain: 1 }); add(s.drop + 0.375, 'swish', { gain: 1.2, seconds: 0.3, pan: 0.2, onGrid: true });
  hit(s.sink + 0.25, 'gulp', 'D4', 3.2, 0.15);
  [38, 38.5, 38.75, 39, 39.125, 39.25, 39.375].forEach((b, i) => hit(b, 'coin', 'C6', 1.7 - 0.17 * i, -0.3));
  add(39, 'snap', { gain: 0.9 });
  // 새 카드
  hit(s.newCard, 'satchel', 'C2', 1.6); hit(s.newCard, 'boing', 'C4', 2); add(s.newCard, 'air', { gain: 0.9 });
  for (let b = 41; b < 44; b++) hit(b, 'boing', ['E4', 'G4', 'A4'][b - 41], 1.7, b % 2 ? -0.2 : 0.2);
  hit(s.ask, 'boing', 'C5', 2.2); for (let b = 45; b < 52; b++) hit(b, 'tick', 'E6', 1.6, -0.3);
  for (let i = 0; i < 5; i++) hit(s.queue + i * 0.125, 'boing', UP[i], 1.8, (i - 2) * 0.25);
  s.quit.forEach((b, i) => { add(b, 'swish', { gain: 1.1, seconds: 0.3, pan: [0.6, -0.6, 0.5][i], onGrid: true }); hit(b, 'pop', ['G5', 'E5', 'C5'][i], 2.2, [0.5, -0.5, 0][i]); });
  // 톡 돌아왔다가, 빼꼼빼꼼
  hit(s.back, 'boing', 'G4', 3); hit(s.back + 0.9375, 'tap', 'C4', 1.6); hit(s.half, 'gulp', 'F4', 2.2);
  [54.5, 55.5].forEach((b, i) => hit(b, 'boing', ['A4', 'C5'][i], 1.7, 0.1));
  for (let i = 0; i < 5; i++) hit(s.sort + i * 0.0625, 'pop', UP[i], 1.1, (i - 2) * 0.25);
  s.pick.forEach((b, i) => { const keep = i === 1 || i === 3; hit(b, 'tick', 'E6', 1.4); if (keep) { hit(b, 'boing', ['E5', 'A5'][(i - 1) / 2], 2.4, (i - 2) * 0.25); hit(b + 0.5, 'tap', 'E4', 1.3, (i - 2) * 0.25); } else hit(b, 'gulp', 'A3', 1.5, (i - 2) * 0.25); });
  // 물어보는 칸이 사라지자 다시 흐른다
  hit(s.pair, 'satchel', 'C2', 1.3); hit(s.pair, 'boing', 'E4', 1.8); [61, 62].forEach((b) => hit(b, 'tick', 'E6', 1.7)); hit(s.vanish, 'pop', 'C6', 2.6); add(s.vanish, 'air', { gain: 0.8 });
  s.flow.forEach((b, i) => { hit(b, 'coin', ['C6', 'D6', 'E6', 'G6'][i % 4], 2.4, -0.3 + i * 0.08); });
  // 지갑: 살금살금 껑충, 쏙
  hit(s.home + 0.375, 'satchel', 'D3', 1.5, 0.3); s.slide.forEach((b, i) => { hit(b, 'boing', ['A3', 'C4'][i], 2.2, 0.35 + 0.1 * i); hit(b, 'tap', 'E4', 1.4, 0.4); }); hit(s.lost, 'gulp', 'C4', 3.4, 0.5);
  s.pile.forEach((b, i) => { hit(b, 'boing', UP[i], 1.7, 0.3); hit(b, 'book', 'A3', 0.7, 0.3); });

  const LOUD = { epiano: 1.12, bass: 0.95, snap: 1.75, snare: 1.5, hat: 1.4, rim: 1.3, stab: 2.6, coin: 0.85 };
  for (const c of sounds) c.gain *= LOUD[c.kind] ?? 1;
  // 한 박에 열 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const least = [['hat', 'rim', 'stab', 'tap', 'coin', 'tick'], ['tom', 'epiano']].map((kinds) => here().filter((c) => kinds.includes(c.kind)).sort((x, y) => x.gain - y.gain)[0]).find(Boolean);
      if (!least) { console.log(`${b}박 소리 ${here().length}개: ${here().map((c) => c.kind).join(' ')}`); break; }
      sounds.splice(sounds.indexOf(least), 1);
    }
  }
  return sounds;
}
