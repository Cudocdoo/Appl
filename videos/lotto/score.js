// "로또" 편의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 역동적인 드럼: 큰북이 주고받는 두 마디 리듬이 주인공이다. 낮은 growl은 빈자리에서만 대답한다.
// 공 하나가 꽂힐 때마다 북 하나. 1~6번은 여리게 오르고, 답(48박)은 가장 큰 북으로 떨어진다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 두 마디 북 가락: [박, 음, 세기]. 낮은 북이 부르고 높은 북이 답한다. 끝의 1/4박 네 개가 다음 마디로 밀어 넣는다
const RIFF = [[0, 'D2', 1], [0.75, 'D2', 0.65], [1.5, 'A2', 0.85], [2.25, 'F3', 0.7], [2.5, 'D3', 0.95], [3.5, 'A2', 0.75],
  [4, 'D2', 1], [4.75, 'D2', 0.65], [5.25, 'F3', 0.65], [5.5, 'D3', 0.9], [6.5, 'A2', 0.8], [7, 'F3', 0.75], [7.25, 'D3', 0.8], [7.5, 'A2', 0.9], [7.75, 'F2', 1]];
const KICK = [[0, 1], [0.75, 0.6], [2.5, 0.9], [4, 1], [4.75, 0.6], [6.5, 0.9]];
const GROWL = [[1.75, 0, 0.8], [3.75, 1, 0.7], [5.75, 0, 0.8]];       // [박, 뿌리음에서 고르는 칸, 세기]

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 12 } : {}), ...options, gain });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const tom = (b, pitch, gain = 1, pan = 0) => add(b, 'tom', { pitch, gain, pan, onGrid: true });
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.4 * gain, onGrid: true }); tom(b, 'D2', 1.6 * gain); tom(b, 'A2', 1.1 * gain); };

  // 화음의 차례(뿌리음). 답이 나온 뒤 68박에서 밝은 쪽으로 연다
  const ROOT = (b) => (b >= s.towers && b < s.home ? ['A#1', 'F2'][Math.floor(b / 4) % 2] : ['D2', 'D2', 'A#1', 'C2'][Math.floor(b / 4) % 4]);
  const ANSWER = { D2: ['D3', 'F3'], 'A#1': ['A#2', 'D3'], C2: ['C3', 'E3'], F2: ['F3', 'A3'] };
  const CHORD = { D2: ['A3', 'D4', 'F4'], 'A#1': ['A#3', 'D4', 'F4'], C2: ['G3', 'C4', 'E4'], F2: ['A3', 'C4', 'F4'] };

  // 구간마다 두께: tom 북 가락, hit 스네어, clap 박수, foot 발소리, hat 하이햇, low 베이스, say 대답, pad 화음
  const PARTS = [
    [0, 4, { tom: 0.75, clap: 1, foot: 1 }], [4, 8, { tom: 0.85, clap: 1, foot: 0.9, low: 0.7 }], [8, 16, { tom: 0.9, hit: 0.8, clap: 0.7, low: 0.9, say: 0.8 }], [16, 20, { tom: 0.95, hit: 0.85, clap: 0.7, hat: 0.7, low: 0.95, say: 0.9 }],
    [20, 28, { hit: 0.8, hat: 0.8, low: 0.9 }], [28, 34, { half: 0.9, foot: 0.9, low: 0.6 }], [34, 40, { tom: 0.95, hit: 0.9, clap: 0.7, hat: 0.7, low: 0.95, say: 0.9 }], [40, 42, { tom: 0.9, hit: 0.9, clap: 0.7, low: 0.9 }],
    [48, 51, { half: 1.25, low: 1.2 }], [51, 64, { tom: 1.2, hit: 1.2, clap: 0.9, hat: 1.05, low: 1.2, say: 1.2, pad: 0.8 }], [64, 68, { half: 1, foot: 1, clap: 0.8, low: 0.9 }], [68, 76, { tom: 1.2, hit: 1.2, clap: 0.9, hat: 1.05, low: 1.2, pad: 1.1, say: 1 }],
    [76, 80, { tom: 0.6, clap: 0.8, foot: 0.9 }], [80, 84, { tom: 0.75, clap: 1, foot: 1, low: 0.6 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = from >= s.drop && from < s.home ? 1.12 : 0.88;
    loop(from, to, 8, KICK, (b, v) => add(b, 'kick', { gain: 1.3 * v * q, onGrid: true }));
    if (p.tom) loop(from, to, 8, RIFF, (b, n, v) => tom(b, n, 1.35 * v * p.tom, n < 'E' && n.endsWith('2') ? -0.12 : 0.28));
    if (p.hit) loop(from, to, 2, [[1]], (b) => add(b, 'snare', { gain: 1.4 * p.hit }));
    if (p.half) loop(from, to, 4, [[2]], (b) => add(b, 'snare', { gain: 1.7 * p.half }));
    if (p.clap) loop(from, to, 2, [[1]], (b) => add(b, 'snap', { gain: 1.7 * p.clap }));
    if (p.foot) loop(from, to, 1, [[0, 0.9], [0.5, 0.6]], (b, v) => add(b, 'step', { gain: 1.4 * v * p.foot, pan: b % 1 ? 0.3 : -0.3, pitch: b % 1 ? 'D3' : 'B2' }));
    if (p.hat) loop(from, to, 1, [[0.25, 0.55], [0.5, 1], [0.75, 0.6]], (b, v) => add(b, 'hat', { gain: 1.1 * v * p.hat, pan: 0.3 }));
    if (p.low) loop(from, to, 4, [[0, 1], [0.75, 0.6], [2.5, 0.9]], (b, v) => add(b, 'bass', { pitch: ROOT(b), seconds: 0.2, gain: 1.05 * v * p.low, bite: 0.8 }));
    if (p.say) loop(from, to, 8, GROWL, (b, i, v) => add(b, 'growl', { pitch: ANSWER[ROOT(b)][i], seconds: 0.16, gain: 1.15 * v * p.say, onGrid: true }));
    if (p.pad) loop(from, to, 4, [[0, 1], [1.5, 0.7], [3, 0.8]], (b, v) => add(b, 'stab', { pitches: CHORD[ROOT(b)], seconds: 0.12, bright: b >= s.towers ? 1.2 : 0.8, gain: 1.25 * v * p.pad, pan: 0.1 }));
  }
  // 마디 끝 채우기: 큰 착지 앞에서 북이 몰아친다
  const fill = (from, to, low, high) => { const n = Math.round((to - from) * 4), P = ['F3', 'F3', 'D3', 'D3', 'A2', 'A2', 'F2', 'D2']; for (let i = 0; i < n; i++) tom(from + i / 4, P[Math.floor((i / n) * 8)], low + ((high - low) * i) / n, i % 2 ? 0.35 : -0.35); };
  fill(15, 16, 0.8, 1.2); fill(33, 33.5, 0.9, 1.2); fill(59, 60, 1, 1.5); fill(67, 68, 1, 1.5);

  // ── 물체 소리 ──
  const ball = (b, pitch, gain = 1, pan = 0) => add(b, 'ball', { pitch, gain: 1.8 * gain, pan, onGrid: true });
  const money = (b, gain = 1, pan = 0) => add(b, 'paper', { pitch: 'A4', gain: 1.9 * gain, pan, onGrid: true });
  const PITCH = ['D4', 'F4', 'G4', 'A4', 'C5', 'D5'], side = (i) => (i - 2.5) * 0.16;
  [0, 1, 2, 3].forEach((b) => ball(b, 'A4', 0.7, 0.3)); add(s.leave - 0.25, 'swish', { gain: 0.8, seconds: 0.25, pan: -0.4, onGrid: true });
  add(s.billIn - 0.5, 'swish', { gain: 0.7, seconds: 0.3, onGrid: true }); money(s.billIn, 1.2);
  boom(s.pot, 0.9); s.split.forEach((b) => { add(b - 0.25, 'chop', { gain: 1.3, onGrid: true }); tom(b, 'A2', 1.2); money(b, 0.9); });
  s.wall.forEach((b, i) => money(b, 0.9, [-0.3, 0.3][i % 2])); boom(s.share, 1); add(s.share, 'coin', { pitch: 'D6', gain: 2.2, onGrid: true });
  // 용지가 쏟아진다: 1/2박에서 1/4박으로 촘촘해지는 북
  for (let b = 20; b < 24; b += 0.5) { tom(b, b % 1 ? 'A2' : 'D2', 1 + (b - 20) * 0.06, b % 1 ? 0.3 : -0.2); money(b, 0.7, b % 1 ? 0.35 : -0.35); }
  for (let i = 0; i < 16; i++) { const b = 24 + i / 4; tom(b, ['D2', 'A2', 'A2', 'D3', 'D2', 'A2', 'D3', 'F3'][i % 8], 0.85 + 0.035 * i, i % 2 ? 0.35 : -0.35); if (i % 2 === 0) money(b, 0.7, i % 4 ? 0.35 : -0.35); }
  s.a.forEach((b, i) => { ball(b, PITCH[i], 1, side(i)); tom(b, ['D2', 'F2', 'G2', 'A2', 'C3', 'D3'][i], 1.35, side(i)); });
  add(s.cutA[0], 'swish', { gain: 1.2, seconds: 0.5, onGrid: true }); boom(34, 0.95); for (let i = 0; i < 4; i++) money(s.cutA[0] + i / 4, 0.8, i % 2 ? 0.4 : -0.4); money(36, 1.1);
  boom(s.steps, 1); add(s.steps, 'book', { pitch: 'D3', gain: 1.6, onGrid: true });
  // 42~46박: 북이 점점 촘촘해지다 뚝 끊긴다
  for (let i = 0; i < 16; i++) { const b = 42 + i / 4, late = i >= 8; if (late || i % 2 === 0) tom(b, ['D2', 'D2', 'F2', 'F2', 'A2', 'A2', 'D3', 'D3', 'D2', 'A2', 'F2', 'A2', 'A2', 'D3', 'F3', 'A3'][i], 0.9 + 0.05 * i, i % 2 ? 0.35 : -0.35); if (late) add(b, 'snare', { gain: 0.5 + 0.09 * (i - 8), onGrid: true }); if (i % 4 === 0) { add(b, 'kick', { gain: 1.1, onGrid: true }); add(b, 'step', { gain: 1.3, onGrid: true }); } }
  add(s.hush, 'swell', { pitches: ['A3', 'D4', 'F4'], seconds: 1, gain: 0.8 });
  // 답: 공마다 가장 큰 북
  add(s.drop, 'air', { gain: 1 });
  s.b.forEach((b, i) => { ball(b, PITCH[i], 1.35, side(i)); tom(b, ['D2', 'A2', 'D2', 'A2', 'F2', 'D2'][i], 1.9, side(i)); if (i % 2 === 0) add(b, 'kick', { gain: 1.5, onGrid: true }); });
  boom(51, 1.1); s.cheer.forEach((b) => { ball(b, 'D5', 1.1); boom(b, 0.9); });
  for (let b = s.rainB[0]; b < s.rainB[1]; b += 0.5) money(b, 0.8, b % 1 ? 0.35 : -0.35);
  boom(s.potB, 1.1); add(s.cutB[0], 'swish', { gain: 1.3, seconds: 0.6, onGrid: true }); for (let i = 1; i < 6; i++) money(s.cutB[0] + i / 4, 0.8, i % 2 ? 0.4 : -0.4); money(62, 1.2);
  // 똑같은 확률: 왼쪽과 오른쪽이 같은 세기로 주고받는다
  [64, 65, 66, 67].forEach((b, i) => { const p = i % 2 ? 0.55 : -0.55; ball(b, 'D4', 1.2, p); tom(b, 'D2', 1.5, p * 0.5); tom(b + 0.5, 'A2', 1.1, p * 0.7); if (b < 67) tom(b + 0.75, 'D3', 1, p); });
  boom(s.towers, 1.1); for (let i = 0; i < 5; i++) money(s.cut[0] + i / 2, 0.9, 0.4); add(s.cut[0], 'swish', { gain: 1.1, seconds: 0.6, pan: 0.4, onGrid: true });
  ball(s.home, 'A4', 1.2, 0.3); add(s.gift - 0.5, 'swish', { gain: 0.7, seconds: 0.3, onGrid: true }); money(s.gift, 1.2); ball(s.near, 'D4', 1.1, 0.2);
  s.turn.forEach((b, i) => ball(b, PITCH[5 - i], 0.8, 0.3));

  const LOUD = { snap: 1.3, snare: 1.15, tom: 1.05, bass: 0.85, hat: 1.05, growl: 1.2 };
  for (const c of sounds) c.gain *= LOUD[c.kind] ?? 1;
  // 같은 프레임에 같은 악기(북은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${c.kind === 'tom' ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()];
  // 한 박에 열 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const order = ['hat', 'step', 'snap', 'stab', 'growl', 'tom'], kind = order.find((k) => here().some((c) => c.kind === k));
      if (!kind) { console.log(`${b}박 소리 ${here().length}개: ${here().map((c) => c.kind).join(' ')}`); break; }
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  return kept;
}
