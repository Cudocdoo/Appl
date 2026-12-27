// "비행기 의자, 젖혀도 될까요?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 손끝으로 뜯는 현악기. 낮은 줄은 앞사람, 높은 줄은 뒷사람이다. 앞사람에게 물을 때는 낮은 줄이 먼저 말한다.
// 뒷사람에게 물을 때(18박)는 음의 순서도, 먼저 말하는 쪽도 거꾸로다.
// 그루브: 킥 자리에는 늘 베이스가 있고, 1/4박의 뒷자리는 모든 악기가 똑같이 늦다(스윙). 두 마디 리듬꼴은 끝까지 그대로다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const Em = ['G3', 'B3', 'E4', 'F#4'], C = ['G3', 'C4', 'E4', 'B4'], G = ['G3', 'B3', 'D4', 'A4'], D = ['A3', 'D4', 'F#4', 'A4'], Am = ['A3', 'C4', 'E4', 'G4'];
const ROOT = new Map([[Em, ['E1', 'E2', 'B1']], [C, ['C2', 'C3', 'G2']], [G, ['G1', 'G2', 'D2']], [D, ['D2', 'D3', 'A2']], [Am, ['A1', 'A2', 'E2']]]);
const ORDER = [Em, C, Em, C, Am, Em, C, Am, Em, D, G, Em, C, G, G, Em, C, D, G, C, Em, D];      // 네 박마다. 거꾸로 물은 답이 나오는 40박부터 밝은 G로 연다
const SWING = 24, LAZY = 9;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms)
// 두 마디(8박). 셋째 박(2박)의 킥은 비워서 몸이 대신 채우게 한다
const KICKS = [[0, 1], [1.5, 0.8], [2.75, 0.75], [3.5, 0.9], [4, 1], [5.5, 0.85], [6.75, 0.7], [7.5, 0.8]];
// [박, 음(0 뿌리, 1 옥타브, 2 다섯째), 세기, 길이(초)]
const BASS = [[0, 0, 1, 0.2], [0.25, 0, 0.45, 0.05], [1.5, 0, 0.9, 0.14], [2.75, 2, 0.75, 0.07], [3.5, 1, 0.95, 0.1],
  [4, 0, 1, 0.2], [5.5, 0, 0.9, 0.12], [5.75, 1, 0.55, 0.05], [6.75, 2, 0.75, 0.07], [7.5, 0, 0.95, 0.1], [7.75, 1, 0.5, 0.05]];
const GHOSTS = [[1.75, 0.34], [2.25, 0.28], [3.75, 0.36], [4.75, 0.24], [6.25, 0.32], [7.75, 0.38]];
const HATS = [[0, 0.5], [0.5, 1], [0.75, 0.4], [1, 0.45], [1.5, 1], [1.75, 0.45]];
// 묻는 소절과 답하는 소절. 베이스가 쉬는 자리에서만 말한다
const ASK = [[0.5, 'E3', 0.85], [0.75, 'G3', 0.75], [1.25, 'A3', 0.9], [2, 'B3', 1], [2.25, 'D4', 0.7]], REPLY = [[4.5, 'B4', 0.8], [4.75, 'D5', 0.75], [5.25, 'E5', 0.95], [6, 'G5', 1], [6.25, 'E5', 0.7], [7, 'D5', 0.7]];
const DOWN = { B4: 'B3', D5: 'D4', E5: 'E4', G5: 'G4' }, UP8 = { E3: 'E5', G3: 'G5', A3: 'A5', B3: 'B4', D4: 'D5' };
const reverse = (list) => list.map(([b, , v], i) => [b, list[list.length - 1 - i][1], v]);
const TURNED = [...reverse(ASK).map(([b, n, v]) => [b, UP8[n], v]), ...reverse(REPLY).map(([b, n, v]) => [b, DOWN[n], v])];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];

  // 구간마다 두께만 바꾼다. hat 하이햇, lead 뜯는 줄, pad 화음, big 전체를 크게, turn 소절을 거꾸로
  const PARTS = [
    [0, 8, { hat: 0.9, lead: 1 }], [8, 14, { hat: 0.8, lead: 1 }], [14, 18, { hat: 1, lead: 0.8, pad: 0.6 }],
    [18, 24, { hat: 0.85, lead: 1.05, turn: 1 }], [24, 28, { hat: 1, lead: 0.8, pad: 0.6, turn: 1 }], [28, 32, { hat: 1.05, lead: 1, pad: 0.8 }], [32, 36, { hat: 0.85, lead: 1 }], [36, 38, { lead: 0.8, bare: 1 }],
    [40, 44, { hat: 1.2, lead: 1.1, pad: 1, big: 1.14 }], [44, 48, { hat: 0.9, lead: 1.05, turn: 1 }], [48, 52, { hat: 1.2, lead: 1.1, pad: 1, big: 1.12, turn: 1 }], [52, 56, { hat: 1.2, lead: 1.15, pad: 1, big: 1.14 }],
    [56, 60, { hat: 0.8, lead: 1 }], [60, 64, { hat: 1, lead: 0.7, pad: 0.8, big: 1.1 }], [64, 72, { hat: 1.05, lead: 1.05, pad: 0.8 }],
    [72, 75, { hat: 0.7, lead: 0.9 }], [75, 80, { hat: 1.15, lead: 1.15, pad: 1, big: 1.12 }], [80, 88, { hat: 0.85, lead: 1 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1;
    loop(from, to, 8, KICKS, (b, v) => add(b, 'kick', { gain: 1.5 * v * q }));
    loop(from, to, 8, BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: ROOT.get(chordAt(b))[o], seconds, gain: 1.5 * v * q, bite: 1.1, ...(o === 1 ? { slide: -2 } : {}) }));
    if (!p.bare) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 3 * q, shift: LAZY }); add(b, 'snare', { gain: 2.3 * q, shift: LAZY }); }); loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.4 * v, pan: -0.15 })); }
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.7 * p.hat * v, pan: 0.25 }));
    loop(from, to, 8, p.turn ? TURNED : [...ASK, ...REPLY], (b, n, v) => add(b, 'pizz', { pitch: n, gain: 1.9 * v * p.lead, pan: Number(n.at(-1)) > 4 || n === 'B4' ? 0.3 : -0.3 }));   // 낮은 줄은 앞사람 쪽(왼쪽), 높은 줄은 내 쪽(오른쪽)
    if (p.pad) loop(from, to, 4, [[2.5, 1], [3.25, 0.7]], (b, v) => add(b, 'stab', { pitches: chordAt(b), seconds: 0.09, bright: 1, gain: 2.8 * v * p.pad, pan: 0.1 }));
  }
  for (const b of [8, 18, 28, 32, 44, 48, 56, 64, 72, 80, 88]) { add(b - 0.5, 'snare', { gain: 1 }); add(b - 0.25, 'snare', { gain: 1.4 }); }
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const CLIMB = ['E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6'];
  const past = (b, pan, gain = 1.5) => add(b, 'swish', { gain, seconds: 0.36, pan });
  const seat = (b, gain = 2.2, pitch = 'D3', pan = -0.2) => hit(b, 'clunk', pitch, gain, pan);
  seat(0, 2.4); hit(0.25, 'tap', 'E5', 1.5, 0.2); seat(2, 2.6, 'C3'); hit(2.25, 'tap', 'G5', 1.7, 0.2); seat(s.leave, 2, 'E3');
  hit(s.out, 'pop', 'E5', 2.2); hit(s.names, 'tap', 'E4', 1.8, -0.3); hit(s.names + 0.5, 'tap', 'B4', 1.8, 0.3);
  // 물으면 의자가 움찔하고, 대답하면 동전이 쏟아진다. 1/4박마다 한 음씩 올라간다
  const pour = (at, pan, up) => { hit(at, 'pop', up ? 'B4' : 'E4', 2.2, pan); for (let n = 0; n < 10; n++) hit(at + n * 0.25, 'coin', CLIMB[n + up], 2.4, pan); hit(at + 2.5, 'satchel', up ? 'B2' : 'E3', 1.6, pan); };
  hit(s.ask1, 'book', 'E3', 1.9, -0.3); pour(s.say1, -0.4, 0); hit(s.ask2, 'book', 'B3', 1.9, 0.3); seat(s.nudge, 2.2); pour(s.say2, 0.4, 1);
  hit(s.both, 'tom', 'E3', 1.6, -0.3); hit(s.both + 0.25, 'tom', 'B3', 1.6, 0.3);
  hit(s.ask3, 'book', 'E3', 1.9, -0.3); seat(s.nudge2, 2.2); hit(s.ask4, 'book', 'B3', 1.9, 0.3);
  for (let b = s.flip; b < s.hush; b += 0.5) hit(b, 'tick', 'E6', 1.6);
  add(s.hush, 'swell', { pitches: ['E4', 'B4'], seconds: 0.8, gain: 0.6 });
  // 답: 동전이 우르르 달아나고 낮은 탑만 남는다. 앞사람은 왼쪽, 뒷사람은 오른쪽
  [s.drop, s.pay2].forEach((at, k) => {
    const side = k ? 1 : -1; hit(at, 'satchel', k ? 'B1' : 'E2', 2); add(at, 'air', { gain: 1.1 }); hit(at, 'pop', k ? 'B4' : 'E4', 2.2, side * 0.3);
    for (let i = 0; i < 8; i++) hit(at + i * 0.125, 'coin', CLIMB[11 - i - k], 2.8 - 0.12 * i, side * 0.5); past(at + 0.25, side * 0.7, 2); hit(at + 1, 'gulp', k ? 'B3' : 'E4', 2.4, side * 0.3);
  });
  hit(s.sum, 'tom', 'E3', 1.6, -0.3); hit(s.sum + 0.25, 'tom', 'B3', 1.6, 0.3);
  past(s.same - 0.25, 0, 1.2); hit(s.same + 0.5, 'pop', 'A4', 1.9);
  // 톡 얹히고, 스며들고, 뽑힌다
  past(s.slab - 0.75, 0, 1); hit(s.slab, 'book', 'E3', 2); hit(s.slab, 'pop', 'B4', 1.6); hit(s.sink, 'gulp', 'E4', 2);
  hit(s.pull, 'stick', 'E4', 2.2); hit(s.pull, 'tom', 'E2', 2.4); add(s.pull, 'air', { gain: 1 }); past(s.pull + 0.25, 0.2, 2.2); hit(s.pull + 1, 'tom', 'B2', 1.5); hit(s.pull + 2, 'tom', 'E2', 1.6);
  hit(s.cup, 'pop', 'A4', 2); hit(s.cup + 1.5, 'tap', 'E4', 2); [0, 0.125, 0.25].forEach((d, i) => hit(s.cups + d, 'tap', ['G4', 'B4', 'D5'][i], 1.9, [0, -0.4, 0.4][i]));
  hit(s.swell, 'coin', 'E6', 3); hit(s.swell - 0.25, 'pop', 'E5', 2); hit(s.calm, 'pop', 'E4', 1.8);
  past(s.seats - 0.75, 0, 1); hit(s.seats, 'book', 'A3', 1.5); seat(s.stop, 2.8, 'C3'); hit(s.stop, 'satchel', 'E2', 1.6);
  hit(s.home + 1, 'tap', 'A4', 1.6, 0.3); past(s.sell, 0.8, 2.6); hit(s.sell, 'stick', 'A4', 1.6, 0.2);
  hit(s.paid, 'satchel', 'E2', 2.2, 0.3); for (let i = 0; i < 4; i++) hit(s.paid + i * 0.125, 'coin', ['G6', 'E6', 'D6', 'B5'][i], 2.8 - 0.4 * i, 0.3);
  past(s.again - 0.75, 0.2, 1.1);

  // 물체 소리는 드럼보다 앞에 나서지 않는다. 큰 사건만 원래 크기로 둔다
  const EVENTS = ['gulp', 'satchel', 'clunk', 'swell', 'air', 'tom'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= c.kind === 'coin' ? 0.52 : 0.64; });
  // 한 박에 열두 개를 넘으면 잔소리부터 뺀다. 킥, 박수, 베이스, 동전 가락은 건드리지 않는다
  const DETAIL = new Set(sounds.slice(music));
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const pick = (test) => here().filter(test).sort((x, y) => x.gain - y.gain)[0];
      const least = pick((c) => c.kind === 'hat') ?? pick((c) => c.kind === 'snare' && c.gain < 1) ?? pick((c) => DETAIL.has(c) && !EVENTS.includes(c.kind));
      sounds.splice(sounds.indexOf(least), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다. 악기를 더 쌓지 않고 대비로 크게 만든다
  const LEVEL = [[0, 0.8], [14, 0.78], [18, 0.74], [28, 0.72], [36, 0.64], [40, 1.1], [44, 0.86], [48, 1.1], [56, 0.78], [60, 0.95], [64, 0.86], [72, 0.76], [75, 1.08], [80, 0.84]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}
