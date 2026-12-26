// "초콜릿" 편의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 짧게 끊어 치는 기타가 주인공이다. 긴 음 하나(통째로 읽는 말)와 짧은 음들(조각난 말)이 주고받는다.
// 칼과 도마 소리는 48박(답)에 처음 나온다. 그 전에는 동전이 그 자리를 맡는다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const Em = ['G3', 'B3', 'D4', 'E4'], C = ['G3', 'B3', 'C4', 'E4'], G = ['G3', 'B3', 'D4', 'F#4'], D = ['F#3', 'A3', 'D4', 'E4'], Am = ['G3', 'A3', 'C4', 'E4'];
const ROOT = new Map([[Em, 'E1'], [C, 'C2'], [G, 'G1'], [D, 'D2'], [Am, 'A1']]);
// 두 마디짜리 가락: [박, 음, 세기, 길이(초)]. 첫 박의 긴 음 하나에 짧은 음 다섯이 답한다
const RIFF = [[0, 'B4', 1, 0.62], [1.5, 'E4', 0.85, 0.13], [1.75, 'G4', 0.7, 0.13], [2.25, 'A4', 0.9, 0.13], [2.5, 'B4', 0.95, 0.13], [3.25, 'D5', 1, 0.16],
  [4, 'A4', 1, 0.62], [5.5, 'D5', 0.85, 0.13], [5.75, 'B4', 0.7, 0.13], [6.25, 'A4', 0.9, 0.13], [6.5, 'G4', 0.95, 0.13], [7.25, 'E4', 1, 0.16]];
const BREAK = [[0, 1], [0.75, 0.6], [2.5, 0.95], [4, 1], [5.5, 0.6], [6.5, 0.95], [7.75, 0.55]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const wide = (b) => b >= s.drop && b < s.home, quiet = (b) => (wide(b) ? 1 : 0.76);
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const thud = (b, pitch, gain = 1, pan = 0) => add(b, 'satchel', { pitch, gain: 1.5 * gain, pan, onGrid: true });
  const put = (b, pan = 0, gain = 1) => { add(b, 'book', { pitch: 'A3', gain: 1.1 * gain, pan, onGrid: true }); };
  const money = (b, pitch, pan = 0, gain = 1) => add(b, 'coin', { pitch, gain: 3 * gain, pan, onGrid: true });

  // 화음의 차례. 네 박마다 바뀌고, 답이 나오면 밝은 G로 연다
  const ORDER = [Em, C, Em, D, Em, C, Am, D, Em, C, Am, D, G, D, C, G, D, C, G, D, Em].map((c, i) => [i * 4, c]);
  const chordAt = (b) => ORDER[Math.floor(b / 4)][1];

  // 구간마다 비트의 두께: hat 하이햇, fill 잔박, lead 주인공 기타, low 베이스, pad 짧은 화음
  const PARTS = [
    [0, 4, { hat: 0.9, fill: 0.7, lead: 1, low: 1 }], [4, 8, { hat: 0.7, fill: 0.6, lead: 0.9, low: 1 }], [8, 16, { hat: 0.7, fill: 0.7, lead: 0.95, low: 1 }],
    [16, 28, { hat: 0.9, fill: 0.9, lead: 1, low: 1, pad: 0.7 }], [28, 32, { hat: 0.5, lead: 0.9, low: 0.9 }], [32, 40, { hat: 0.9, fill: 0.8, lead: 1, low: 1, pad: 0.8 }], [40, 44, { hat: 0.6, fill: 0.8, lead: 0.9, low: 0.9 }],
    [48, 56, { hat: 1.15, fill: 1, lead: 1.2, low: 1.2, pad: 1, big: true }], [56, 60, { hat: 1, fill: 0.8, lead: 1.05, low: 1.1, pad: 0.8 }], [60, 68, { hat: 1, fill: 0.9, lead: 1.05, low: 1.1, pad: 0.8 }], [68, 76, { hat: 1.15, fill: 1, lead: 1.2, low: 1.2, pad: 1, big: true }],
    [76, 80, { lead: 0.8, low: 0.85, fill: 0.5 }], [80, 84, { hat: 0.7, lead: 0.95, low: 1, fill: 0.6 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = quiet(from);
    loop(from, to, 8, BREAK, (b, v) => add(b, 'kick', { gain: 1.3 * v * (q > 0.9 ? 1 : 0.86), onGrid: true }));
    loop(from, to, 4, [[1], [3]], (b) => { add(b, 'snap', { gain: 1.35 * q }); add(b, 'snare', { gain: 1.1 * q }); });
    if (p.hat) loop(from, to, 2, [[0, 0.6], [0.5, 1], [1, 0.55], [1.5, 1]], (b, v) => add(b, 'hat', { gain: 1.15 * p.hat * v, pan: 0.25 }));
    if (p.fill) loop(from, to, 4, [[0.25, 0.6], [1.25, 0.5], [2.75, 0.8], [3.75, 0.95]], (b, v) => add(b, 'rim', { gain: 1.1 * p.fill * v, pan: -0.35 }));
    // 칼이 닿는 순간과 기계가 읽는 동안은 기타가 비켜 준다
    const hush = (b) => [s.drop, ...s.chop].includes(b) || (b >= s.readKo[0] && b < s.readKo[0] + 1.5) || (b >= s.readPl && b < s.readPl + 1);
    loop(from, to, 8, RIFF, (b, n, v, seconds) => hush(b) || add(b, 'guitar', { pitch: n, seconds, gain: 1.5 * v * p.lead * q, pan: seconds > 0.3 ? -0.2 : 0.25 }));
    if (p.pad) loop(from, to, 4, p.big ? [[0.5, 0.9], [2, 0.8], [3.5, 0.9]] : [[0.5, 0.7], [3.5, 0.6]], (b, v) => add(b, 'stab', { pitches: chordAt(b), seconds: 0.09, bright: wide(b) ? 1.1 : 0.6, gain: 1.2 * v * p.pad, pan: 0.1 }));
    if (p.low) loop(from, to, 4, [[0, 1], [0.75, 0.6], [2.5, 0.95]], (b, v) => add(b, 'bass', { pitch: ROOT.get(chordAt(b)), seconds: 0.17, gain: 1.05 * v * p.low * q, bite: 0.7 }));
  }

  // ── 물체 소리 ──
  const UP = ['E6', 'G6', 'B6'];
  [...s.coins, s.last].forEach((b, i) => money(b, UP[i], 0.1)); money(s.one, 'E6', 0.4); thud(s.last, 'E3', 0.9, 0.1);
  add(s.leave - 0.25, 'swish', { gain: 0.7, seconds: 0.25, pan: -0.4, onGrid: true }); add(s.scan, 'swish', { gain: 1, seconds: 0.9, pan: 0 });
  // 글자 수: 자판을 하나씩 밟고 올라간다. 영어는 아홉 칸
  const SCALE = ['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6'];
  s.koKeys.forEach((b, i) => { add(b, 'click', { gain: 1.5, pan: -0.4, onGrid: true }); add(b, 'pop', { pitch: SCALE[i], gain: 1, pan: -0.4, onGrid: true }); });
  s.enKeys.forEach((b, i) => { if (i % 4 === 0) add(b, 'click', { gain: 1.5, pan: 0.4, onGrid: true }); add(b, 'pop', { pitch: SCALE[i], gain: 0.9, pan: 0.4, onGrid: true }); });
  // 같은 글 두 장과 쌓이는 동전. 영어가 멈춘 뒤에도 한국어는 계속 오른다
  add(s.page, 'paper', { gain: 1.6, pan: -0.35, onGrid: true }); add(s.page + 1, 'paper', { gain: 1.6, pan: 0.35, onGrid: true });
  for (let i = 0; i < 19; i++) { const b = s.count + i / 4, late = i > 13; if (late || i % 2 === 0) money(b, ['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6', 'D7'][Math.floor(i / 2)], late ? -0.4 : 0, late ? 1 : 0.6); }
  // 물통: 한 모금마다 음이 내려간다
  put(s.tank); thud(s.tank, 'D3', 0.9); s.sip.forEach((b, i) => { add(b, 'pop', { pitch: ['D5', 'B4', 'A4', 'G4', 'E4'][i], gain: 1.7, pan: -0.35, onGrid: true }); add(b, 'glass', { pitch: ['D6', 'B5', 'A5', 'G5', 'E5'][i], seconds: 0.4, gain: 0.8, pan: 0.35, onGrid: true }); });
  put(s.board); thud(s.board, 'A2', 1.1); put(s.koDown, -0.4, 0.9); put(s.enDown, 0.4, 0.9); [s.koDown, s.enDown].forEach((b, i) => add(b + 0.25, 'paper', { gain: 1.1, pan: i ? 0.4 : -0.4, onGrid: true }));
  // 44~46박: 점점 촘촘해지는 북과 기타가 오르다 뚝 끊긴다
  for (let i = 0; i < 8; i++) { const b = 44 + i / 4; add(b, 'guitar', { pitch: ['E4', 'E4', 'G4', 'G4', 'A4', 'B4', 'D5', 'E5'][i], seconds: 0.12, gain: 0.8 + 0.11 * i, pan: i % 2 ? 0.25 : -0.25, onGrid: true }); add(b, 'tom', { gain: 0.4 + 0.1 * i, pitch: ['D3', 'D3', 'E3', 'E3', 'F#3', 'F#3', 'A3', 'B3'][i], onGrid: true }); if (i % 2 === 0) add(b, 'kick', { gain: 0.8, onGrid: true }); }
  add(s.hush, 'swell', { pitches: ['A3', 'D4', 'F#4'], seconds: 1, gain: 0.8 });
  // 칼: 두 번 자르고, 통째인 쪽에는 맞고 튕긴다
  add(s.drop, 'air', { gain: 1 }); thud(s.drop, 'G2', 1.4);
  s.chop.forEach((b, i) => { add(b, 'chop', { gain: 3.2, pan: -0.2, onGrid: true }); add(b, 'crisp', { gain: 2.4, pan: -0.35, onGrid: true }); thud(b, ['D3', 'F#3'][i], 0.9, -0.2); });
  add(s.ting, 'bell', { pitches: ['G5', 'D6'], strikes: 1, gain: 1.2, pan: 0.35 }); thud(s.ting, 'G3', 0.9, 0.3);
  s.payKo.forEach((b, i) => money(b, UP[i], -0.4 + 0.1 * i)); money(s.payEn, 'D6', 0.45, 1.2);
  // 읽는 기계: 초, 콜, 릿은 짧은 소리 셋. 주세요는 긴 소리 하나
  add(s.swap, 'swish', { gain: 0.9, seconds: 0.3, pan: 0.3 }); put(s.please, 0.4); thud(s.please, 'E3', 0.9, 0.3);
  s.readKo.forEach((b, i) => { add(b, 'pop', { pitch: ['E5', 'G5', 'B5'][i], gain: 2.3, pan: -0.3, onGrid: true }); money(b + 0.25, UP[i], -0.3, 0.8); });
  add(s.readPl, 'bell', { pitches: ['G5', 'D6'], strikes: 1, gain: 2.4, pan: 0.3 }); money(s.readPl + 0.25, 'G6', 0.4);
  s.more.forEach((b, i) => { put(b, 0.4); thud(b, ['F#3', 'A3'][i], 0.9, 0.3); });
  put(s.gather); thud(s.gather, 'G2', 1.1); s.pile.forEach((b, i) => { add(b, 'paper', { gain: 1.4, pan: 0.35, onGrid: true }); add(b + 0.5, 'paper', { gain: 1.1, pan: 0.35, onGrid: true }); add(b, 'pop', { pitch: ['G5', 'A5', 'B5', 'D6'][i], gain: 1.2, pan: 0.35, onGrid: true }); }); add(s.glance, 'pop', { pitch: 'E5', gain: 1.5, pan: -0.35, onGrid: true });
  put(s.enIn, 0.4); thud(s.enIn, 'E3', 1, 0.4); put(s.koIn, 0.1); thud(s.koIn, 'E3', 1.1, 0.1);

  const LOUD = { guitar: 1.38, bass: 0.9, snap: 1.35, snare: 1.25, hat: 1.08, rim: 1.7, coin: 0.95, stab: 1.3, chop: 2.3 };
  for (const c of sounds) c.gain *= LOUD[c.kind] ?? 1;

  // 한 박에 열 개를 넘으면 가장 여린 잔소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const least = here().filter((c) => ['hat', 'rim', 'stab'].includes(c.kind)).sort((x, y) => x.gain - y.gain)[0];
      if (!least) { console.log(`${b}박 소리 ${here().length}개: ${here().map((c) => c.kind).join(' ')}`); break; }
      sounds.splice(sounds.indexOf(least), 1);
    }
  }
  return sounds;
}
