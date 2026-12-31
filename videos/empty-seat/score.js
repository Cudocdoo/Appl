// "축의금 10만 원, 밥값도 안 된대요"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 아코디언 소절이다. "라" 다음에 와야 할 으뜸음 "솔"이 빈자리다. 그 자리(6.75박)에는 접시만 달그락거린다.
// 40박에 천이 걷히면 솔이 처음 울리고, 화음도 그때 처음 G가 된다.
// 킥은 0, 1.75, 2.5박에 오는 엇박이고 베이스가 늘 같이 간다. 1/4박 뒷자리는 모든 악기가 똑같이 늦다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.reveal)]], lufs: -15.2, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 24, LAZY = 8;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 한 프레임(33ms)보다 작다
const CHORD = { E: ['B3', 'E4', 'G4'], C: ['C4', 'E4', 'G4'], A: ['A3', 'C4', 'E4'], D: ['A3', 'D4', 'F#4'], G: ['B3', 'D4', 'G4'] };
const ROOT = { E: ['E2', 'E3', 'B2'], C: ['C2', 'C3', 'G2'], A: ['A1', 'A2', 'E2'], D: ['D2', 'D3', 'A2'], G: ['G1', 'G2', 'D2'] };
const ORDER = [...'ECADECADED', ...'GCEDGCADGCAD'];    // 네 박마다 하나. G는 40박에 처음 나온다
// 두 마디(8박) 소절: [박, 음, 세기, 길이(초)]. 끝의 솔은 40박부터만 난다
const TUNE = [[0, 'B4', 0.9, 0.2], [0.5, 'D5', 0.8, 0.12], [0.75, 'E5', 1, 0.42], [1.75, 'D5', 0.75, 0.13], [2, 'B4', 0.85, 0.22], [2.75, 'A4', 0.9, 0.42], [4, 'B4', 0.9, 0.2], [4.5, 'D5', 0.8, 0.12], [4.75, 'E5', 1, 0.3], [5.5, 'F#5', 0.95, 0.12], [5.75, 'E5', 0.8, 0.12], [6, 'D5', 0.85, 0.16], [6.5, 'A4', 0.9, 0.1]];
const HOME = [[6.75, 'G4', 1, 0.5], [6.75, 'B4', 0.6, 0.5]];
const KICKS = [[0, 1], [1.75, 0.7], [2.5, 0.95], [4, 1], [5.75, 0.7], [6.5, 0.95], [7.25, 0.5]];                       // 킥이 있는 자리에는 꼭 베이스가 있다
const BASS = [[0, 0, 1, 0.24], [0.75, 1, 0.6, 0.06], [1.75, 2, 0.8, 0.07], [2.5, 0, 1, 0.2], [3.5, 1, 0.75, 0.08], [4, 0, 1, 0.24], [4.75, 1, 0.6, 0.06], [5.75, 2, 0.8, 0.07], [6.5, 0, 1, 0.14], [7.25, 0, 0.7, 0.07], [7.5, 1, 0.8, 0.09]];
const GHOSTS = [[1.25, 0.26], [2.75, 0.3], [5.25, 0.28], [7.75, 0.36]], HATS = [[0.5, 1], [0.75, 0.45], [1.25, 0.4], [1.5, 1], [1.75, 0.45]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];

  // 구간마다 비트의 두께. 리듬꼴은 그대로 두고 더하거나 뺀다. home: 으뜸음이 돌아왔는가
  const PARTS = [
    [0, 8, { hat: 0.9, lead: 1.3 }], [8, 14, { hat: 1, lead: 1.25 }], [14, 20, { hat: 0, lead: 1.35, soft: 1 }], [20, 28, { hat: 1, lead: 1.2, pad: 0.6 }], [28, 34, { hat: 1.1, lead: 1.25, pad: 0.7 }], [34, 38, { hat: 0, lead: 1.1, bare: 1 }],
    [40, 48, { hat: 1.2, lead: 1.15, pad: 1, big: 1.14, home: 1 }], [48, 53, { hat: 1.1, lead: 0.85, pad: 0.8, big: 1.05, home: 1 }], [53, 60, { hat: 1.2, lead: 1.1, pad: 1, big: 1.12, home: 1 }], [60, 65, { hat: 1.1, lead: 1, pad: 0.8, big: 1.06, home: 1 }],
    [65, 68, { hat: 0, lead: 0.8, soft: 1, home: 1 }], [68, 72, { hat: 0.7, lead: 0.9, home: 1 }], [72, 84, { hat: 1.2, lead: 1.1, pad: 0.9, big: 1.1, home: 1 }], [84, 88, { hat: 0.8, lead: 1.25 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1;
    loop(from, to, 8, KICKS, (b, v) => add(b, 'kick', { gain: 1.5 * v * q }));
    if (!p.bare) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: (p.soft ? 1.9 : 2.7) * q, shift: LAZY }); if (!p.soft) add(b, 'snare', { gain: 2.1 * q, shift: LAZY }); }); if (!p.soft) loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.4 * v, pan: -0.15 })); }
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.6 * p.hat * v, pan: 0.25 }));
    loop(from, to, 8, BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: ROOT[chordAt(b)][o], seconds, gain: 1.45 * v * q, bite: 1.1, ...(o === 1 ? { slide: -2 } : {}) }));
    loop(from, to, 8, p.home ? [...TUNE, ...HOME] : TUNE, (b, n, v, seconds) => add(b, 'accordion', { pitch: n, seconds, gain: 1.2 * v * p.lead, bright: p.soft ? 0.7 : 1, pan: -0.1 }));
    if (!p.home && !p.bare) loop(from, to, 8, [[6.75]], (b) => add(b, 'plate', { pitch: 'G5', gain: 1.3, pan: 0.15 }));    // 비어 있는 으뜸음 자리
    if (p.pad) loop(from, to, 4, [[1.5, 0.9], [3.5, 1]], (b, v) => add(b, 'accordion', { pitches: CHORD[chordAt(b)], seconds: 0.07, bright: 0.6, low: 0, gain: 0.75 * v * p.pad, pan: 0.25 }));   // 왼손의 짧은 화음
  }
  for (const b of [8, 20, 28, 48, 56, 64, 72, 80, 88]) { add(b - 0.5, 'snare', { gain: 0.9 }); add(b - 0.25, 'snare', { gain: 1.3 }); }
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const past = (b, pan = 0, gain = 1.3, seconds = 0.36) => add(b, 'swish', { gain, seconds, pan });
  const RISE = ['B5', 'D6', 'E6', 'F#6', 'A6', 'B6'];
  [0, 1, 2, 3].forEach((b, i) => { hit(b, 'coin', RISE[i], 2.4, 0.4); hit(b, 'plate', 'D6', 0.9, 0.4); });
  past(s.leave, 0, 0.9); hit(s.open, 'bell', 'E6', 1.3, 0.3); past(s.open + 0.25, 0.4, 1); hit(12, 'plate', 'D6', 1.3, 0.3);
  [0, 1, 2].forEach((i) => hit(s.course + i, 'plate', ['A5', 'B5', 'D6'][i], 2.4, [0.5, 0.3, 0.1][i])); hit(17, 'plate', 'E6', 1.4, 0.3); past(s.far - 0.5, 0.2, 1.4);
  past(s.plate - 0.5, 0.3, 1.1); hit(s.plate, 'plate', 'A5', 2.4, 0.3); [0, 1, 2, 3, 4, 5].forEach((i) => hit(s.pile + i / 2, 'coin', RISE[i], 2.4, 0.35)); hit(26, 'plate', 'B5', 1.5, 0.3); hit(27, 'coin', 'B5', 1.6, -0.3);
  [26.5, 27, 27.5, 28].forEach((b) => hit(b, 'step', 'A3', 1.5, -0.5)); hit(30, 'coin', 'E6', 2, -0.3); hit(32, 'coin', 'D6', 2, -0.3); hit(s.shrug, 'pop', 'D5', 1.7, -0.5);
  [0, 1, 2, 3].forEach((i) => { const b = s.lose + i * 0.75; hit(b, 'coin', ['F#6', 'E6', 'D6', 'B5'][i], 2.5, -0.2); past(b + 0.25, 0.6, 1); });
  past(s.clear - 0.5, 0, 1.2); hit(s.cloth, 'satchel', 'D3', 2.2); hit(s.cloth, 'clunk', 'D3', 1.4);
  // 답: 천이 걷히고, 으뜸음이 처음 울린다
  add(s.reveal, 'air', { gain: 1.3 }); past(s.reveal, 0, 1.8, 0.6); add(s.reveal, 'accordion', { pitches: ['G3', 'D4', 'G4', 'B4'], seconds: 0.95, gain: 1.7 }); hit(s.reveal, 'clunk', 'G2', 1.6);
  for (let i = 0; i < 10; i++) hit(s.dish + i / 4, 'plate', ['G5', 'A5', 'B5', 'D6', 'E6'][i % 5], i % 2 ? 1.6 : 2.2, [-0.5, -0.2, 0, 0.3, 0.5][(i * 3) % 5]);
  // 아치가 솟고 꽃이 핀다. 밥값 일곱, 홀 값 둘, 꽃값 하나
  past(s.arch - 0.5, 0, 1.4, 0.5); hit(s.arch, 'clunk', 'G2', 2.2); [0, 0.25, 0.5].forEach((d, i) => hit(s.bloom + d, 'bell', ['D6', 'G6', 'B6'][i], 1.1, [0, -0.3, 0.3][i]));
  for (let i = 0; i < 7; i++) hit(s.count + i / 4, 'coin', ['G5', 'A5', ...RISE][i], 2.2); hit(s.rent, 'clunk', 'D3', 2); [0, 0.5].forEach((d, i) => hit(s.rent + d, 'coin', RISE[i + 1], 2.2)); hit(s.flower, 'bell', 'G6', 1.3); hit(s.flower, 'coin', 'A6', 2);
  [0, 0.5, 1].forEach((d, i) => { hit(s.share + d, 'coin', ['D6', 'E6', 'G6'][i], 2.8, [-0.3, 0.3, 0][i]); past(s.share + d - 0.25, 0, 0.9); }); hit(52, 'clunk', 'D3', 1.4);
  // 봉투 탑과 한 자리 탑. 작은 동전 셋이 얹힌다
  past(s.part - 0.25, 0, 1.2); hit(s.pair - 0.25, 'paper', 'A4', 1.8, -0.4); hit(s.pair, 'clunk', 'D3', 1.8, 0.3); [0, 0.25, 0.5].forEach((d, i) => hit(s.thou + d, 'coin', ['B6', 'D7', 'G7'][i], 2.6, 0.3)); add(s.thou, 'accordion', { pitches: ['G3', 'D4', 'B4'], seconds: 0.5, gain: 1.2 }); hit(57.5, 'plate', 'D6', 1.6, 0.4); hit(58, 'paper', 'A4', 1.6, -0.4);
  // 빈자리 하나의 동전을 아홉이 나눠 진다
  past(s.back - 0.5, 0, 1.3); hit(s.vacant, 'clunk', 'G2', 2.2, 0.2); hit(s.vacant, 'plate', 'G5', 2.2, 0.2); for (let j = 0; j < 9; j++) hit(s.split + j / 4, 'coin', ['G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6', 'D7'][j], 2.3, [0.1, 0.5, -0.2, -0.5, 0, 0.3, -0.3, 0.5, -0.5][j]); hit(63.5, 'clunk', 'D3', 1.5, 0.2);
  past(s.alone - 0.5, 0, 1.3); hit(s.alone, 'paper', 'A4', 2, -0.4); hit(s.chair, 'clunk', 'D3', 2.2, 0.3); hit(67, 'paper', 'A4', 1.8, -0.4);
  for (let i = 0; i < 10; i++) hit(s.weigh + i / 8, 'coin', ['G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6', 'D7', 'E7'][i], i % 2 ? 1.5 : 2.2, 0.3); hit(s.hop, 'clunk', 'G2', 2.2, 0.3); hit(s.hop, 'coin', 'B5', 2, 0.3);
  hit(s.home, 'plate', 'G5', 2.4, 0.3); hit(s.bowl, 'plate', 'B5', 2.6, 0.3); for (const b of [s.b1, s.b2]) { hit(b, 'plate', 'D6', 2.4, 0.3); hit(b + 0.25, 'plate', 'G5', 1.6, 0.3); }
  past(s.off, 0.2, 1); hit(s.again, 'coin', 'B5', 2.2, 0); past(s.meal - 0.5, 0.4, 1); hit(s.meal, 'coin', 'D6', 2.2, 0.4); hit(s.meal, 'plate', 'D6', 1.4, 0.4);

  hit(9.5, 'bell', 'B5', 0.9, 0.3); hit(18.5, 'plate', 'B5', 1.4, 0.3); hit(21, 'plate', 'A5', 1.4, 0.3); hit(33.25, 'pop', 'B4', 1.4, -0.5);

  // 물체 소리는 드럼과 소절보다 앞에 나서지 않는다
  const EVENTS = ['clunk', 'air', 'accordion'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= c.kind === 'coin' ? 0.5 : 0.66; });
  // 한 박에 열두 개를 넘으면 여린 잔소리부터 뺀다
  const DETAIL = new Set(sounds.slice(music).filter((c) => !EVENTS.includes(c.kind)));
  for (let b = 0; b < beats; b++) {
    const here = (test) => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1) && test(c));
    while (here(() => true).length > 12) {
      const list = [here((c) => c.kind === 'hat'), here((c) => DETAIL.has(c))].find((l) => l.length); if (!list) break;
      sounds.splice(sounds.indexOf(list.sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.86], [8, 0.82], [14, 0.76], [20, 0.82], [28, 0.86], [34, 0.74], [40, 1.16], [48, 1], [53, 1.12], [60, 1.02], [65, 0.8], [68, 0.88], [72, 1.06], [84, 0.86]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}
