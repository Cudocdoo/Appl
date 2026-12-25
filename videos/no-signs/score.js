// "안내판" 편의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 사용자가 마림바 대신 비트감 있는 음악을 원했다. 두 가지를 만들어 고르게 한다.
//   drums: 북과 박수가 주인공. 음이 있는 북이 가락을 친다 / house: 네 박 킥 위에서 짧게 끊은 화음이 주인공. 48박에 소리가 확 열린다
// 두 곡 모두 화음이 D를 피해 다니다가 영수증이 멈추는 80박에 처음 D에 내려앉는다.
const STYLE = globalThis.process?.env.STYLE ?? 'house';

export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const G = ['B3', 'D4', 'F#4', 'A4'], A = ['B3', 'C#4', 'E4', 'G4'], Bm = ['A3', 'D4', 'F#4', 'B4'], Em = ['B3', 'D4', 'G4', 'A4'], D = ['A3', 'D4', 'F#4', 'A4'];
const ROOT = new Map([[G, ['G1', 'G2']], [A, ['A1', 'A2']], [Bm, ['B1', 'B2']], [Em, ['E1', 'E2']], [D, ['D2', 'D3']]]);
// 두 마디짜리 무늬: [박, 세기] 또는 [박, 음, 세기]
const STAB = [[0, 1], [0.75, 0.75], [1.5, 0.95], [2.75, 0.6], [3.5, 0.9], [4.25, 0.6], [4.75, 0.8], [5.5, 1], [6.5, 0.75], [7.25, 0.65], [7.5, 0.95]];
const TOM = [[1.5, 'D3', 0.8], [1.75, 'D3', 0.55], [2.25, 'A3', 0.95], [3.25, 'F#3', 0.7], [3.5, 'E3', 0.95], [5.5, 'D3', 0.8], [5.75, 'E3', 0.6], [6.25, 'A3', 0.95], [6.75, 'B3', 0.8], [7.25, 'A3', 0.7], [7.5, 'E3', 1]];
const BREAK = [[0, 1], [0.75, 0.6], [2.5, 0.95], [4, 1], [4.75, 0.6], [6, 0.7], [6.5, 0.95]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [], house = STYLE === 'house';
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: house ? 10 : 16 } : {}), ...options, gain });
  const wide = (b) => b >= s.drop && b < s.home, quiet = (b) => (wide(b) ? 1 : 0.8);
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const thud = (b, pitch, gain = 1, pan = 0) => add(b, 'satchel', { pitch, gain: 1.5 * gain, pan, onGrid: true });

  // 화음의 차례: [시작 박, 화음]. 네 박마다 바뀐다
  const ORDER = [G, A, Bm, G, G, A, Bm, G, Em, A, Bm, A, G, A, Bm, Em, A, Bm, G, A, A].map((c, i) => [i * 4, c]);
  const chordAt = (b) => (b >= 80 && b < 82 ? D : ORDER[Math.floor(b / 4)][1]);
  // 소리가 이불을 덮은 듯 시작해 조금씩 열리고, 48박에 활짝 열린다
  const open = (b) => (wide(b) ? 1.25 : b >= s.home ? 0.75 : b < 4 ? 0.7 : 0.32 + 0.4 * (b / 46));

  // 구간마다 비트의 두께: hat 하이햇, fill 잔박, lead 주인공 가락, low 베이스
  const PARTS = [
    [0, 4, { hat: 0.8, fill: 0.7, lead: 1, low: 1 }], [4, 8, { roll: 1, fill: 0.6, lead: 0.9, low: 1 }], [8, 12, { hat: 0.6, lead: 0.95, low: 1, fill: 0.7 }], [12, 16, { hat: 0.5, lead: 0.7, low: 0.9 }],
    [16, 28, { hat: 0.9, roll: 1, fill: 0.9, lead: 1, low: 1 }], [28, 32, { lead: 0.8, thin: true }], [32, 40, { hat: 0.9, fill: 0.9, lead: 1, low: 1 }], [40, 44, { roll: 1, lead: 0.9, low: 0.9, fill: 0.8 }],
    [48, 56, { hat: 1.15, fill: 1, lead: 1.2, low: 1.15, big: true }], [56, 60, { hat: 1, fill: 0.8, lead: 1, low: 1 }], [60, 68, { hat: 0.9, fill: 0.8, lead: 0.95, low: 1.05 }], [68, 76, { hat: 1.15, fill: 1, lead: 1.15, low: 1.15, big: true }],
    [76, 80, { lead: 0.75, low: 0.8, fill: 0.5 }], [80, 84, { hat: 0.7, lead: 0.9, low: 1, fill: 0.6 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = quiet(from);
    // 킥과 뒷박
    loop(from, to, house ? 4 : 8, house ? (p.thin ? [[0], [2.5]] : [[0], [1], [2], [3]]) : p.thin ? BREAK.filter(([b]) => b % 4 === 0 || b % 4 === 2.5) : BREAK, (b, v = 1) => add(b, 'kick', { gain: (house ? 1.15 : 1.3) * v * (0.86 + 0.14 * (q > 0.9)), onGrid: true }));
    loop(from, to, 4, [[1], [3]], (b) => { add(b, 'snap', { gain: (house ? 1.7 : 1.35) * q }); if (!house || p.big) add(b, 'snare', { gain: (house ? 0.6 : 1.25) * q }); });
    // 하이햇과 잔박
    if (p.hat) house ? loop(from, to, 1, [[0.5]], (b) => add(b, 'openhat', { gain: 1.5 * p.hat, pan: 0.15 })) : loop(from, to, 2, [[0, 0.6], [0.5, 1], [1, 0.55], [1.5, 1]], (b, v) => add(b, 'hat', { gain: 1.15 * p.hat * v, pan: 0.25 }));
    if (p.fill) house ? loop(from, to, 2, [[0.25, 0.5], [0.75, 0.75], [1.75, 0.8]], (b, v) => add(b, 'hat', { gain: 0.95 * p.fill * v, pan: -0.3 })) : loop(from, to, 4, [[0.25, 0.6], [1.25, 0.5], [1.75, 0.9], [2.75, 0.6], [3.75, 0.95]], (b, v) => add(b, 'rim', { gain: 1.15 * p.fill * v, pan: -0.35 }));
    if (p.roll) loop(from, to, 1, [[0.5, 1], [0.75, 0.6]], (b, v) => add(b, 'wheel', { gain: 2 * p.roll * v, pan: b % 2 < 1 ? -0.4 : 0.35 }));
    // 주인공
    if (house) loop(from, to, 8, STAB, (b, v) => add(b, 'stab', { pitches: chordAt(b), seconds: v > 0.85 ? 0.2 : 0.1, bright: open(b), gain: 1.75 * v * p.lead * (wide(b) ? 1 : 0.95) }));
    else {
      loop(from, to, 8, TOM, (b, n, v) => add(b, 'tom', { pitch: n, gain: 1.5 * v * p.lead * q, pan: { D3: -0.3, E3: -0.1, 'F#3': 0.1, A3: 0.3, B3: 0.4 }[n] }));
      loop(from, to, 4, p.big ? [[0, 1], [2.5, 0.9], [3.5, 0.7]] : [[0, 0.7], [2.5, 0.6]], (b, v) => add(b, 'stab', { pitches: chordAt(b), seconds: 0.1, bright: wide(b) ? 1.2 : 0.6, gain: 1.35 * v * p.lead }));
    }
    // 베이스는 짧게 받친다
    if (p.low) loop(from, to, 4, house ? [[0.5, 1, 0.9], [1.5, 1, 0.75], [2.5, 1, 0.9], [3.25, 0, 0.6], [3.5, 1, 0.8]] : [[0, 0, 1], [0.75, 0, 0.6], [2.5, 0, 0.95]], (b, up, v) => add(b, 'bass', { pitch: ROOT.get(chordAt(b))[up], seconds: 0.17, gain: 1.05 * v * p.low * q, bite: 0.7 }));
  }

  // ── 물체 소리 ──
  const drops = (b, pan = 0) => { add(b, 'chop', { gain: 1.5, pan, onGrid: true }); add(b, 'book', { pitch: 'A3', gain: 0.9, pan, onGrid: true }); };
  thud(s.cart, 'E3', 0.7); drops(s.sign); s.look.forEach((b, i) => add(b, 'swish', { gain: 0.8, seconds: 0.14, pan: i ? 0.7 : -0.7, onGrid: true }));
  s.grab.forEach((b, i) => { thud(b, ['D3', 'E3', 'F#3', 'A3', 'B3'][i], 1, -0.2 + 0.1 * i); add(b, 'pop', { pitch: ['A4', 'B4', 'D5', 'E5', 'F#5'][i], gain: 1, pan: 0.2, onGrid: true }); });
  add(s.miss, 'glass', { pitch: 'D6', gain: 1.2, pan: 0.45 }); drops(s.signBack);
  add(s.unhook, 'click', { gain: 1.4, pan: -0.3, onGrid: true }); add(s.fall, 'book', { pitch: 'D3', gain: 1.5, onGrid: true }); thud(s.fall, 'A2', 1);
  s.more.forEach((b, i) => { thud(b, ['A3', 'B3'][i], 1, 0.1); add(b, 'pop', { pitch: ['F#5', 'A5'][i], gain: 1, onGrid: true }); });
  // 44~46박: 점점 촘촘해지는 북소리가 오르다 뚝 끊긴다
  for (let i = 0; i < 8; i++) { const b = 44 + i / 4; add(b, house ? 'snare' : 'tom', { gain: 0.45 + 0.11 * i, ...(house ? {} : { pitch: ['D3', 'D3', 'E3', 'E3', 'F#3', 'F#3', 'A3', 'B3'][i] }), pan: i % 2 ? 0.25 : -0.25, onGrid: true }); if (i % 2 === 0) { add(b, 'kick', { gain: 0.8, onGrid: true }); add(b, 'stab', { pitches: A, seconds: 0.1, bright: 0.6 + 0.09 * i, gain: 1.2 }); } }
  add(s.hush, 'swell', { pitches: ['A3', 'C#4', 'E4'], seconds: 1, gain: 0.8 });
  add(s.drop, 'air', { gain: 1 }); thud(s.drop, 'G2', 1.4, -0.3); thud(s.drop, 'D3', 1.2, 0.3);
  s.coins.forEach((b, i) => add(b, 'coin', { pitch: ['D6', 'E6', 'F#6', 'A6', 'B6', 'D7'][i], gain: 3, pan: -0.4 + 0.14 * i, onGrid: true }));
  thud(s.settle, 'D3', 1); add(77, 'pop', { pitch: 'A5', gain: 1.1, pan: 0.35 });
  s.receipt.forEach((b, i) => add(b, 'printer', { gain: 2.3 + 0.06 * i, pan: 0.05, onGrid: true })); add(80, 'bell', { pitches: ['D6', 'F#6'], strikes: 1, gain: 0.7 });
  add(s.clear, 'swish', { gain: 0.8, seconds: 0.35, pan: 0.3 }); drops(s.again, 0.3);

  // 두 곡의 균형: 비트의 앞자리는 박수와 하이햇이 휴대폰에서도 들리게
  const LOUD = house ? { bass: 0.78, snap: 1.3, openhat: 1.35, hat: 1.4, wheel: 1.4, coin: 1.2, stab: 1.1 } : { tom: 0.92, bass: 0.9, snap: 1.35, snare: 1.25, hat: 2, rim: 2, wheel: 1.6, coin: 1.3, stab: 1.6 };
  for (const c of sounds) c.gain *= LOUD[c.kind] ?? 1;

  // 한 박에 열 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const least = here().filter((c) => ['wheel', 'hat', 'rim'].includes(c.kind)).sort((x, y) => x.gain - y.gain)[0];
      if (!least) { console.log(`${b}박 소리 ${here().length}개: ${here().map((c) => c.kind).join(' ')}`); break; }
      sounds.splice(sounds.indexOf(least), 1);
    }
  }
  return sounds;
}
