// "허리케인이 오던 날, 테슬라가 갑자기 더 멀리 갔대요"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 스틸팬 소절이다. "라, 솔" 다음에 와야 할 으뜸음 "파"가 잠겨 있다. 그 자리(6.5박)에는 자물쇠 덜컥 소리만 난다.
// 36박에 문이 열리면 파가 처음 울리고, 화음도 그때 처음 F가 된다. 72박 "누가 풀어주세요"에서 다시 잠긴다.
// 킥과 베이스는 3-3-2로 걷는 엇박(0, 1.5, 3)이다. 1/4박 뒷자리는 모든 악기가 똑같이 늦다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.open)], [toFrame(story.still), toFrame(story.month)]], lufs: -15.2, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 24, LAZY = 8;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 한 프레임(33ms)보다 작다
const CHORD = { D: ['A3', 'D4', 'F4'], B: ['A#3', 'D4', 'F4'], G: ['A#3', 'D4', 'G4'], C: ['G3', 'C4', 'E4'], F: ['A3', 'C4', 'F4'] };
const ROOT = { D: ['D2', 'D3', 'A2'], B: ['A#1', 'A#2', 'F2'], G: ['G1', 'G2', 'D2'], C: ['C2', 'C3', 'G2'], F: ['F1', 'F2', 'C2'] };
const ORDER = [...'DBGCDBGBC', ...'FBDBCDFBC', ...'BCBC'];   // 네 박마다 하나. F는 36박에 처음 나온다
// 두 마디(8박) 소절: [박, 음, 세기, 길이(초)]. 셋째 마디 끝의 파(6.5박)는 열렸을 때만 난다
const TUNE = [[0, 'C5', 0.9, 0.4], [0.75, 'D5', 0.75, 0.3], [1.5, 'G5', 1, 0.45], [2.5, 'A5', 0.95, 0.4], [3.25, 'G5', 0.6, 0.25], [3.5, 'D5', 0.8, 0.35], [4, 'C5', 0.9, 0.4], [4.75, 'D5', 0.75, 0.3], [5.5, 'A5', 1, 0.35], [6, 'G5', 0.9, 0.35]];
const HOME = [[6.5, 'F5', 1, 0.8], [6.5, 'A5', 0.55, 0.7], [7.25, 'C6', 0.6, 0.35], [7.5, 'A5', 0.7, 0.35]];
const KICKS = [[0, 1], [1.5, 0.8], [3, 0.95], [4, 1], [5.5, 0.8], [6.75, 0.55], [7, 0.95]];                          // 킥이 있는 자리에는 꼭 베이스가 있다
const BASS = [[0, 0, 1, 0.26], [1.5, 2, 0.85, 0.12], [2.25, 1, 0.5, 0.06], [3, 0, 1, 0.14], [3.5, 1, 0.75, 0.08], [4, 0, 1, 0.26], [5.5, 2, 0.85, 0.12], [6.25, 1, 0.5, 0.06], [6.75, 0, 0.6, 0.06], [7, 0, 1, 0.14], [7.5, 1, 0.8, 0.09]];
const CONGA = [[2, 'A2', 1], [2.5, 'D3', 0.8], [6, 'A2', 0.9], [6.25, 'D3', 0.6]];                                   // 손북. 킥이 쉬는 셋째 박을 가볍게 채운다
const GHOSTS = [[1.75, 0.28], [2.75, 0.3], [5.25, 0.26], [7.75, 0.36]], HATS = [[0.5, 1], [0.75, 0.45], [1, 0.4], [1.5, 1], [1.75, 0.45]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan });
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];

  // 구간마다 비트의 두께. 리듬꼴은 그대로 두고 더하거나 뺀다. home: 잠긴 으뜸음이 풀렸는가
  const PARTS = [
    [0, 8, { hat: 0.9, lead: 1 }], [8, 16, { hat: 1, lead: 0.9 }], [16, 20, { hat: 0, lead: 0.75, soft: 1 }], [20, 26, { hat: 1, lead: 0.7, pad: 0.6 }], [26, 32, { hat: 1.1, lead: 0.85, pad: 0.6 }], [32, 34, { hat: 0.5, lead: 0.8, soft: 1 }], [34, 35, { hat: 0, lead: 0.7, bare: 1 }],
    [36, 44, { hat: 1.2, lead: 1.2, pad: 1, big: 1.14, home: 1 }], [44, 54, { hat: 1.1, lead: 1, pad: 0.8, big: 1.05, home: 1 }], [54, 59, { hat: 0, lead: 0.8, soft: 1 }],
    [60, 72, { hat: 1.2, lead: 1.1, pad: 1, big: 1.14, home: 1 }], [72, 76, { hat: 0.7, lead: 0.95 }], [76, 85, { hat: 1.1, lead: 1.1, pad: 0.7, big: 1.06 }], [85, 88, { hat: 0.8, lead: 1 }],
  ];
  // 앞 마디의 물음이 36, 60박에서 시작하도록 소절의 첫 박을 맞춘다
  const phase = (b) => (b >= 60 ? 60 : b >= 36 ? 36 : 0);
  const phrase = (from, to, list, play) => { const o = phase(from); loop(from - o, to - o, 8, list, (b, ...rest) => play(b + o, ...rest)); };
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1;
    phrase(from, to, KICKS, (b, v) => add(b, 'kick', { gain: 1.5 * v * q }));
    if (!p.bare) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: (p.soft ? 1.9 : 2.7) * q, shift: LAZY }); if (!p.soft) add(b, 'snare', { gain: 2.1 * q, shift: LAZY }); }); if (!p.soft) loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.4 * v, pan: -0.15 })); }
    phrase(from, to, CONGA, (b, n, v) => add(b, 'tom', { pitch: n, seconds: 0.2, gain: 1.25 * v * q, pan: 0.2 }));
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.6 * p.hat * v, pan: 0.25 }));
    phrase(from, to, BASS, (b, o, v, seconds) => { const pitch = ROOT[chordAt(b)][o]; add(b, 'bass', { pitch, seconds, gain: 1.45 * v * q, bite: 1.1, ...(o === 1 ? { slide: -2 } : {}) }); });
    phrase(from, to, p.home ? [...TUNE, ...HOME] : TUNE, (b, n, v, seconds) => add(b, 'steelpan', { pitch: n, seconds, gain: 1.75 * v * p.lead, bright: p.soft ? 0.7 : 1, pan: -0.12 }));
    if (!p.home && !p.bare) phrase(from, to, [[6.5]], (b) => add(b, 'latch', { gain: 1.1, pan: 0.1 }));    // 잠긴 자리
    if (p.pad) loop(from, to, 4, [[0.5, 0.8], [2, 1], [3.5, 0.7]], (b, v) => add(b, 'stab', { pitches: CHORD[chordAt(b)], seconds: 0.09, bright: 0.9, gain: 2.3 * v * p.pad, pan: 0.2 }));
  }
  for (const b of [8, 20, 26, 44, 48, 64, 68, 72, 76, 84, 88]) { add(b - 0.5, 'snare', { gain: 0.9 }); add(b - 0.25, 'snare', { gain: 1.3 }); }
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const past = (b, pan = 0, gain = 1.4, seconds = 0.36) => add(b, 'swish', { gain, seconds, pan });
  const car = (b, pan, gain = 1.6) => { hit(b, 'wheel', undefined, gain, pan); hit(b, 'step', 'D3', gain * 0.8, pan); };
  for (const b of [s.up0, s.up1]) { car(b, 0.3, 2); past(b, 0.4, 1.3); }
  past(s.plug - 0.5, 0.6, 0.9); hit(s.plug, 'tap', 'A4', 1.5, 0.5); hit(s.fall, 'book', 'D3', 1.7, 0.5); hit(s.fall, 'click', undefined, 1.8, 0.5);
  past(s.leave - 0.25, 0, 0.8); s.crowd.forEach((b, i) => { past(b - 0.5, -0.5, 0.9); car(b, [0.45, 0, -0.45][i], 1.9); });
  past(s.alone, 0.6, 1.2); [12.5, 12.75, 13].forEach((b, i) => hit(b, 'tap', ['D5', 'G5', 'A5'][i], 1.3, i * 0.15)); hit(s.flag, 'stick', undefined, 1.6, 0.4); [0, 0.25, 0.5].forEach((d, i) => hit(s.gap + d, 'rim', undefined, 1.5, 0.2 + i * 0.1));
  hit(s.call, 'step', 'A3', 1.6, -0.4); [16.5, 17, 17.5, 18, 18.5, 19].forEach((b) => hit(b, 'typing', undefined, 1.7, -0.4)); hit(19.5, 'send', undefined, 1.2, -0.3);
  s.fill.forEach((b, i) => { hit(b, 'marimba', ['D5', 'G5', 'A5'][i], 1.9, 0.2 + i * 0.1); hit(b, 'pop', ['D5', 'G5', 'A5'][i], 1.4, 0.2 + i * 0.1); }); hit(s.reach, 'stick', undefined, 1.7, 0.45); hit(s.reach, 'pop', 'D6', 1.4, 0.45); hit(s.ride, 'step', 'A3', 1.6, -0.2); past(s.ride + 0.5, 0.2, 1.3, 0.5); car(s.arrive, 0.3, 1.7);
  hit(s.lift - 0.5, 'satchel', 'D3', 1.7); past(s.lift, 0, 1); past(s.spare - 0.5, 0.7, 1.2); hit(s.spare, 'tap', 'D5', 1.7, 0.5); [0, 0.25].forEach((d) => hit(s.away + d, 'tap', 'A4', 1.6, 0.5)); past(s.away + 1, 0.4, 1.3, 0.5); past(s.near - 0.5, 0, 1.2, 0.5);
  hit(34, 'rim', undefined, 1.2); hit(34.5, 'rim', undefined, 1.4); hit(34.75, 'rim', undefined, 1.5); add(s.hush, 'swell', { pitches: ['G3', 'C4', 'E4'], seconds: 0.9, gain: 0.7 });
  // 답: 딸깍, 그리고 으뜸음이 처음 울린다
  add(s.open, 'latch', { up: -1, gain: 2.6 }); hit(s.open, 'clunk', 'F3', 2); add(s.open, 'air', { gain: 1.1 }); [['F4', -0.4], ['F5', 0], ['A5', 0.3], ['C6', 0.5]].forEach(([pitch, pan], i) => add(s.open, 'steelpan', { pitch, seconds: 1.1, gain: [1.7, 2.6, 1.7, 1.3][i], pan }));
  hit(s.lock, 'book', 'D3', 1.6, 0.4); add(s.lock, 'latch', { up: -1, gain: 1.4, pan: 0.4 });
  past(s.pair - 0.5, -0.5, 1); hit(s.pair, 'satchel', 'D3', 1.5, -0.3); [40.25, 40.5, 40.75].forEach((b, i) => hit(b, 'coin', ['C6', 'D6', 'F6'][i], 2, -0.35)); [40.375, 40.625].forEach((b, i) => hit(b, 'coin', ['A5', 'C6'][i], 1.7, 0.35));
  add(s.shut, 'latch', { gain: 2.6, pan: 0.3 }); hit(s.shut, 'clunk', 'C3', 1.6, 0.3);
  past(s.key - 0.5, 0.3, 1.2); hit(s.key, 'glass', 'A5', 1.4, 0.3); s.pay.forEach((b, i) => hit(b, 'coin', ['A5', 'C6', 'D6', 'F6', 'G6', 'A6'][i], 2.3, 0.35));
  add(s.storm - 0.25, 'swish', { gain: 1.5, seconds: 0.8, pan: -0.4 }); add(s.storm, 'latch', { up: -1, gain: 2.2, pan: 0.2 }); [49, 49.75, 50.5, 51.25].forEach((b, i) => hit(b, 'tom', ['D3', 'C3', 'A#2', 'A2'][i], 1, -0.3 + i * 0.2)); past(s.over + 0.25, 0.7, 1.3, 0.6);
  add(s.close, 'latch', { gain: 2.6, pan: 0.2 }); hit(s.close, 'clunk', 'A2', 1.8, 0.2); past(s.solo - 0.25, 0, 1.1, 0.5);
  hit(s.solo + 0.5, 'stick', undefined, 1.4); hit(s.hand, 'step', 'A3', 1.7, -0.4);
  // 한 번에 사면 네 닢이 우르르, 찰칵 열리고 돈다
  s.buy.forEach((b, i) => hit(b, 'coin', ['C6', 'D6', 'F6', 'G6'][i], 2.4, 0.3)); add(s.turn1, 'latch', { up: -1, gain: 2.2 }); hit(58.5, 'wheel', undefined, 1.7);
  // 달력이 쿵 떨어지며 도로 잠긴다. 한 닢을 내면 열리고, 안 내면 잠긴다
  hit(s.month, 'book', 'D3', 2, 0.35); add(s.month, 'latch', { gain: 2.4 }); add(s.month, 'air', { gain: 1 }); [['F4', -0.4], ['A5', 0.3]].forEach(([pitch, pan]) => add(s.month, 'steelpan', { pitch, seconds: 0.9, gain: 1.6, pan }));
  [s.turn2, s.turn3].forEach((b) => add(b, 'latch', { up: -1, gain: 2.2 })); [62, 62.5, 63, 63.5, 69.5, 70.5, 71.5].forEach((b) => hit(b, 'wheel', undefined, 1.6)); add(s.relock + 0.5, 'latch', { gain: 2.8 }); hit(s.relock + 0.5, 'clunk', 'A2', 1.7); s.jerk.forEach((b) => { hit(b, 'clunk', 'D3', 1.4); hit(b, 'rim', undefined, 1.5); });
  s.flips.forEach((b) => hit(b, 'paper', 'A4', 2, 0.35)); s.rent.forEach((b, i) => hit(b, 'coin', ['F6', 'C6', 'D6', 'F6', 'G6'][i], 2.4, 0.3)); past(s.home - 0.25, 0, 0.9);
  // 열쇠는 그냥 지나간다. 오른쪽에서 왼쪽으로
  past(s.pass - 1, 0.6, 0.9, 0.5); past(s.pass, 0, 1.6, 0.5); past(s.pass + 0.5, -0.7, 1.4, 0.5); past(s.back - 0.5, 0.3, 1, 0.5); hit(s.back, 'satchel', 'D3', 1.3, 0.3); hit(86.5, 'wheel', undefined, 1.3, 0.3); hit(87.5, 'wheel', undefined, 1.6, 0.3);

  // 물체 소리는 드럼과 소절보다 앞에 나서지 않는다. 자물쇠와 문은 원래 크기로 둔다
  const EVENTS = ['latch', 'clunk', 'swell', 'air', 'steelpan'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= c.kind === 'coin' ? 0.5 : 0.66; });
  // 한 박에 열두 개를 넘으면 여린 잔소리부터 뺀다
  const DETAIL = new Set(sounds.slice(music).filter((c) => !EVENTS.includes(c.kind)));
  for (let b = 0; b < beats; b++) {
    const here = (test) => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1) && test(c));
    while (here(() => true).length > 12) {
      const list = [here((c) => ['hat', 'stab'].includes(c.kind)), here((c) => DETAIL.has(c))].find((l) => l.length); if (!list) break;
      sounds.splice(sounds.indexOf(list.sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.84], [8, 0.8], [16, 0.72], [20, 0.8], [26, 0.84], [32, 0.7], [36, 1.16], [44, 0.98], [54, 0.74], [60, 1.14], [72, 0.88], [76, 1], [85, 0.86]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}
