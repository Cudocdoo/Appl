// "회사가, 칸막이를 없앴대요"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 클라비넷. 왼쪽이 묻고 오른쪽이 대답하며 수다처럼 톡톡 끊긴다.
// 36박에 대화가 줄면 이 악기도 열 음에 세 음만 남고, 44박부터 타자 소리가 그 빈자리를 채운다. 64박에 벽이 다시 서면 수다가 돌아온다.
// 그루브: 킥 자리에는 늘 베이스가 있고, 1/4박의 뒷자리는 모든 악기가 똑같이 늦다(스윙). 두 마디 리듬꼴은 끝까지 그대로다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const Dm = ['F3', 'A3', 'C4', 'E4'], G = ['F3', 'B3', 'D4', 'E4'], Bb = ['F3', 'A3', 'D4', 'F4'], A7 = ['G3', 'C#4', 'E4', 'A4'], F = ['A3', 'C4', 'E4', 'G4'], C = ['G3', 'C4', 'E4', 'G4'];
const ROOT = new Map([[Dm, ['D2', 'D3', 'A2']], [G, ['G1', 'G2', 'D2']], [Bb, ['A#1', 'A#2', 'F2']], [A7, ['A1', 'A2', 'E2']], [F, ['F1', 'F2', 'C2']], [C, ['C2', 'C3', 'G2']]]);
const ORDER = [Dm, G, Dm, G, Dm, Bb, Bb, A7, A7, Dm, G, Dm, G, Bb, Dm, Bb, F, Dm, G];            // 네 박마다. 벽이 다시 서는 64박에 밝은 F로 연다
const SWING = 26, LAZY = 9;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms)
const KICKS = [[0, 1], [0.75, 0.6], [2.5, 0.95], [4, 1], [5.5, 0.85], [6.25, 0.65], [7.5, 0.8]];
// [박, 음(0 뿌리, 1 옥타브, 2 다섯째), 세기, 길이(초)]
const BASS = [[0, 0, 1, 0.16], [0.75, 0, 0.7, 0.06], [2.5, 0, 0.95, 0.13], [2.75, 1, 0.5, 0.05], [3.25, 2, 0.6, 0.07],
  [4, 0, 1, 0.16], [5.5, 0, 0.9, 0.12], [6.25, 1, 0.75, 0.06], [6.75, 2, 0.55, 0.06], [7.5, 0, 0.9, 0.1]];
const GHOSTS = [[0.25, 0.22], [1.75, 0.34], [2.25, 0.26], [3.75, 0.36], [4.75, 0.24], [5.75, 0.3], [7.75, 0.38]];
const HATS = [[0, 0.5], [0.5, 1], [0.75, 0.4], [1, 0.45], [1.5, 1], [1.75, 0.45]];
// 묻는 말(왼쪽)과 대답(오른쪽). 베이스가 쉬는 자리에서 말한다
const ASK = [[0.5, 'D4', 0.9], [1.25, 'F4', 0.8], [1.5, 'G4', 1], [1.75, 'F4', 0.55], [2, 'D4', 0.8]], REPLY = [[4.5, 'A4', 0.9], [4.75, 'C5', 0.7], [5.25, 'D5', 1], [6, 'C5', 0.8], [6.5, 'A4', 0.75], [7, 'G4', 0.65]];
const FEW = [ASK[2], REPLY[2], REPLY[5]];
const TYPES = [[0, 0.7], [0.25, 0.9], [0.5, 0.6], [0.75, 1], [1.25, 0.8], [1.5, 0.95], [1.75, 0.6], [2, 0.75], [2.25, 0.95], [2.75, 0.85], [3, 0.6], [3.25, 0.9], [3.75, 1.1]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];

  // 구간마다 두께만 바꾼다. hat 하이햇, lead 수다, few 말수가 줄어든 수다, keys 타자, pad 화음, dull 먹먹함, big 전체를 크게
  const PARTS = [
    [0, 4, { hat: 0.9, lead: 1 }], [4, 8, { hat: 0.8, lead: 0.95 }], [8, 12, { hat: 0.9, lead: 1 }], [12, 16, { hat: 0.5, lead: 0.75, pad: 0.6 }], [16, 20, { hat: 0.9, lead: 1.2 }],
    [20, 24, { hat: 1, pad: 0.7 }], [24, 28, { hat: 0.9, pad: 0.7, lead: 0.7 }], [28, 32, { hat: 1, lead: 1 }], [32, 34, { lead: 0.9, bare: 1 }],
    [36, 44, { hat: 1.25, few: 1.15, pad: 1.1, big: 1.16 }], [44, 48, { keys: 1, few: 0.9 }], [48, 52, { keys: 1, hat: 0.5, few: 0.9, pad: 0.7 }],
    [52, 53, { hat: 0.7, lead: 1 }], [53, 54, { bare: 1 }], [54, 56, { hat: 0.8, few: 1, keys: 0.6 }], [56, 60, { hat: 0.35, few: 0.8, dull: 1 }], [60, 64, { hat: 0.7, lead: 0.75, pad: 0.7 }],
    [64, 68, { hat: 1.25, lead: 1.25, pad: 1.15, big: 1.14 }], [68, 72, { hat: 0.85, lead: 0.95 }], [72, 76, { hat: 0.7 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1, bright = p.dull ? 0.35 : 1;
    loop(from, to, 8, KICKS, (b, v) => add(b, 'kick', { gain: 1.5 * v * q }));
    loop(from, to, 8, BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: ROOT.get(chordAt(b))[o], seconds, gain: 1.5 * v * q, bite: p.dull ? 0.4 : 1.1, ...(o === 1 ? { slide: -2 } : {}) }));
    if (!p.bare) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 3 * q * (p.dull ? 0.7 : 1), shift: LAZY }); add(b, 'snare', { gain: 2.2 * q, shift: LAZY }); }); loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.4 * v, pan: -0.15 })); }
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.7 * p.hat * v, pan: 0.25 }));
    if (p.lead || p.few) loop(from, to, 8, p.few ? FEW : [...ASK, ...REPLY], (b, n, v) => add(b, 'clav', { pitch: tune(n, chordAt(b)), gain: 2.1 * v * (p.lead ?? p.few), pan: b % 8 < 4 ? -0.45 : 0.45, bright, seconds: v > 0.85 ? 0.17 : 0.09 }));
    if (p.keys) loop(from, to, 4, TYPES, (b, v) => add(b, 'typing', { pitch: Math.round(b * 4) % 3 ? 'A5' : 'E5', gain: 2.6 * v * p.keys, pan: Math.round(b * 4) % 2 ? 0.3 : -0.2 }));
    if (p.pad) loop(from, to, 4, [[2.5, 1], [3.25, 0.7]], (b, v) => add(b, 'stab', { pitches: chordAt(b), seconds: 0.09, bright: 1, gain: 2.7 * v * p.pad, pan: 0.1 }));
  }
  for (const b of [4, 8, 16, 20, 28, 40, 44, 48, 52, 60, 68, 76]) { add(b - 0.5, 'snare', { gain: 1 }); add(b - 0.25, 'snare', { gain: 1.4 }); }
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const past = (b, pan, gain = 1.5) => add(b, 'swish', { gain, seconds: 0.36, pan });
  const wall = (b, pitch, gain = 2.2, pan = 0) => hit(b, 'panel', pitch, gain, pan);
  wall(s.first, 'D2', 2.4, 0.25); wall(s.second, 'A1', 2.6, 0.35);
  hit(s.turn, 'tap', 'D4', 1.8, -0.2); hit(s.turn, 'tap', 'A4', 1.6, 0.2);
  past(s.split - 0.5, -0.3, 1); hit(s.join, 'book', 'G3', 1.8, 0.35); hit(s.join + 1, 'tap', 'D4', 1.7, 0.25); hit(s.join + 2, 'tap', 'G4', 1.7, 0.45);
  [0, 1, 2, 3].forEach((n) => { hit(s.badge + n, 'tick', ['D6', 'F6', 'A6', 'C7'][n], 2.4, -0.5 + n * 0.33); hit(s.badge + n, 'click', 'D5', 1.6, -0.5 + n * 0.33); });
  [[0, 'D5', -0.5], [0.5, 'E5', 0.5], [1.5, 'G5', -0.3], [2, 'A5', 0.3], [3, 'C6', -0.5]].forEach(([d, n, pan]) => hit(s.talk + d, 'pop', n, 2, pan));
  // 벽이 쿵 서고, 말풍선이 한 음씩 쌓여 올라간다
  wall(s.wall, 'D2', 1.9); const CLIMB = ['D4', 'E4', 'F4', 'A4', 'C5', 'D5', 'F5', 'G5', 'A5', 'C6'];
  CLIMB.forEach((n, i) => { hit(s.wall + i * 0.25, 'pop', n, 2, i % 2 ? 0.35 : -0.35); add(s.wall + i * 0.25, 'clav', { pitch: n, gain: 1.9, pan: i % 2 ? 0.35 : -0.35, seconds: 0.08 }); });
  [[0, 'D2', -0.4], [1, 'C2', -0.2], [2, 'A1', 0.2], [2.5, 'G1', 0.4]].forEach(([d, n, pan], i) => wall(s.fall + d, n, 2.1 + 0.15 * i, pan));
  [0, 0.25, 0.5].forEach((d, i) => hit(s.fall + 3.25 + d, 'tom', ['A2', 'D3', 'F3'][i], 1.4 + 0.15 * i, -0.3 + 0.3 * i));
  hit(s.swell, 'tom', 'D3', 1.6); hit(s.swell2, 'tom', 'F3', 1.8); for (let b = s.swell2; b < s.hush; b += 0.5) hit(b, 'tick', 'D6', 1.6); add(s.hush, 'swell', { pitches: ['D4', 'A4'], seconds: 0.8, gain: 0.6 });
  // 답: 일곱 개가 위에서부터 꺼진다. 쌓을 때의 음이 거꾸로 쏟아진다
  [[s.drop, -0.45], [s.drop2, 0.45]].forEach(([at, pan]) => { for (let i = 0; i < 7; i++) { hit(at + i * 0.25, 'pop', CLIMB[9 - i], 2.5 - 0.08 * i, pan); add(at + i * 0.25, 'clav', { pitch: CLIMB[9 - i], gain: 1.9, pan, seconds: 0.07 }); } hit(at + 1.75, 'gulp', 'D4', 2, pan); });
  hit(s.drop, 'satchel', 'D2', 2); add(s.drop, 'air', { gain: 1.1 });
  hit(s.glance, 'tap', 'F4', 1.6, -0.3); hit(s.mail, 'pop', 'A5', 2.2, -0.3); past(s.fly + 0.75, 0, 2.2); hit(s.landed, 'paper', 'A4', 2.8, 0.3); hit(s.landed, 'book', 'D3', 1.6, 0.3);
  // 말을 꺼내자 모두가 쳐다본다
  hit(s.open + 0.25, 'pop', 'D5', 2.2, -0.5); [0, 0.125, 0.25].forEach((d, i) => hit(s.stare + d, 'tap', ['A3', 'D4', 'E4'][i], 2.1, [-0.2, 0.2, 0.5][i])); hit(s.shy, 'gulp', 'F4', 2.4, -0.5);
  [0, 1, 2, 2.5].forEach((d, i) => { hit(s.phones + d, 'book', ['D3', 'F3', 'A3', 'C4'][i], 1.8, [-0.5, 0.5, -0.2, 0.2][i]); hit(s.phones + d, 'click', 'A4', 1.9, [-0.5, 0.5, -0.2, 0.2][i]); });
  past(s.rise - 0.75, 0, 1); add(s.stand, 'swell', { pitches: ['F4', 'C5'], seconds: 0.9, gain: 0.55 }); wall(s.stand, 'F2', 2.6); hit(s.stand, 'satchel', 'F2', 1.6);
  [[1, 'C5', -0.5], [2, 'E5', 0.5], [2.5, 'G5', -0.2]].forEach(([d, n, pan]) => hit(s.stand + d, 'pop', n, 2.3, pan));
  past(s.home - 0.25, 0.3, 1); hit(s.say, 'pop', 'A4', 2.4, -0.2); past(s.say + 1.5, 0.1, 0.9); hit(s.bump, 'book', 'A3', 2.2, 0.2); hit(s.flop, 'gulp', 'D4', 2, 0.1);

  // 물체 소리는 드럼보다 앞에 나서지 않는다. 큰 사건만 원래 크기로 둔다
  const EVENTS = ['gulp', 'satchel', 'panel', 'swell', 'air', 'tom'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= 0.66; });
  // 한 박에 열두 개를 넘으면 잔소리부터 뺀다. 킥, 박수, 베이스, 수다는 건드리지 않는다
  const DETAIL = new Set(sounds.slice(music));
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const pick = (test) => here().filter(test).sort((x, y) => x.gain - y.gain)[0];
      const least = pick((c) => c.kind === 'hat') ?? pick((c) => c.kind === 'snare' && c.gain < 1.5) ?? pick((c) => DETAIL.has(c) && !EVENTS.includes(c.kind));
      if (!least) break; sounds.splice(sounds.indexOf(least), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다. 악기를 더 쌓지 않고 대비로 크게 만든다
  const LEVEL = [[0, 0.82], [12, 0.76], [20, 0.78], [28, 0.72], [32, 0.62], [36, 1.1], [44, 0.86], [52, 0.78], [56, 0.72], [60, 0.8], [64, 1.1], [68, 0.84]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}

// 화음과 부딪히는 음만 옮긴다
function tune(n, chord) {
  if (chord === A7) return { F4: 'E4', C5: 'C#5', D4: 'C#4', G4: 'G4', A4: 'A4', D5: 'E5' }[n] ?? n;
  if (chord === G) return { F4: 'F4', C5: 'B4', A4: 'G4' }[n] ?? n;
  if (chord === F) return { D4: 'C4', D5: 'E5' }[n] ?? n;
  return n;
}
