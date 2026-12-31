// "메타가 숫자 하나를 고쳤더니"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 플럭 신스 소절이다. 메타(0~51박)에서는 음이 계단처럼 올라가고, 아마존(52박)부터는 같은 음을 거꾸로 짚어 내려온다. 리듬은 그대로다.
// 으뜸화음 Dm은 52박에 처음 울린다. 킥은 0, 0.75, 2.5박에 오는 엇박이고 베이스가 늘 같이 간다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.turn)]], lufs: -15.2, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 22, LAZY = 8;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 한 프레임(33ms)보다 작다
const CHORD = { B: ['A#3', 'D4', 'F4'], F: ['A3', 'C4', 'F4'], G: ['A#3', 'D4', 'G4'], D: ['A3', 'D4', 'F4'] };
const ROOT = { B: ['A#1', 'A#2', 'F2'], F: ['F1', 'F2', 'C2'], G: ['G1', 'G2', 'D2'], D: ['D2', 'D3', 'A2'] };
const ORDER = [...'BFGFBFGFBFGFG', ...'DBFGDBFGDBFGF'];  // 네 박마다 하나. D는 52박에 처음 나온다
const RHYTHM = [[0, 0.95, 0.2], [0.5, 0.8, 0.14], [0.75, 1, 0.3], [1.5, 0.85, 0.18], [2.25, 1, 0.5], [4, 0.95, 0.2], [4.5, 0.8, 0.14], [4.75, 1, 0.3], [5.5, 0.85, 0.18], [6.25, 0.95, 0.24], [6.75, 1, 0.5]];
const UP = ['A3', 'D4', 'F4', 'A4', 'C5', 'D4', 'F4', 'A4', 'C5', 'D5', 'F5'], DOWN = [...UP].reverse();
const KICKS = [[0, 1], [0.75, 0.65], [2.5, 0.95], [4, 1], [4.75, 0.65], [6.5, 0.95], [7.25, 0.5]];                    // 킥이 있는 자리에는 꼭 베이스가 있다
const BASS = [[0, 0, 1, 0.2], [0.75, 0, 0.75, 0.08], [1.5, 1, 0.6, 0.06], [2.5, 0, 1, 0.22], [3.25, 2, 0.7, 0.08], [3.5, 1, 0.75, 0.08], [4, 0, 1, 0.2], [4.75, 0, 0.75, 0.08], [5.5, 1, 0.6, 0.06], [6.5, 0, 1, 0.14], [7.25, 0, 0.7, 0.07], [7.5, 1, 0.8, 0.09]];
const GHOSTS = [[1.75, 0.26], [3.75, 0.3], [5.75, 0.28], [7.75, 0.34]], HATS = [[0.25, 0.4], [0.5, 1], [1.25, 0.45], [1.5, 1], [1.75, 0.45]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 ? { shift: SWING } : {}), ...options, gain }); };
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan });
  const loop = (from, to, every, list, play, zero = 0) => { for (let base = zero + Math.floor((from - zero) / every) * every; base < to; base += every) list.forEach(([b, ...rest], i) => { if (base + b >= from && base + b < to) play(base + b, i, ...rest); }); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];

  // 구간마다 비트의 두께. 리듬꼴은 그대로 두고 더하거나 뺀다
  const PARTS = [
    [0, 8, { hat: 0.9, lead: 1.2 }], [8, 14, { hat: 1, lead: 1.1 }], [14, 20, { lead: 1.15, soft: 1 }], [20, 27, { hat: 1, lead: 1.1, pad: 0.6 }], [27, 34, { hat: 1, lead: 1.1, pad: 0.6 }], [34, 40, { hat: 1.1, lead: 1.15, pad: 0.8 }], [40, 46, { hat: 1.1, lead: 1.2, pad: 0.8 }], [46, 51, { lead: 1.05, bare: 1 }],
    [52, 59, { hat: 1.2, lead: 1.25, pad: 1, big: 1.14 }], [59, 65, { hat: 1.2, lead: 1.15, pad: 1, big: 1.1 }], [65, 71, { hat: 1.1, lead: 1.1, pad: 0.8, big: 1.05 }], [71, 77, { hat: 1, lead: 1.1, pad: 0.8, big: 1 }],
    [77, 82, { lead: 1, soft: 1 }], [82, 84, { hat: 1, lead: 1.1 }], [84, 96, { hat: 1.2, lead: 1.2, pad: 0.9, big: 1.08 }], [96, 104, { hat: 0.9, lead: 1.15 }],
  ];
  for (const [from, to, p] of PARTS) {
    const q = p.big ?? 1, late = from >= s.turn;
    loop(from, to, 8, KICKS, (b, i, v) => add(b, 'kick', { gain: 1.5 * v * q }));
    if (!p.bare) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: (p.soft ? 1.9 : 2.6) * q, shift: LAZY }); if (!p.soft) add(b, 'snare', { gain: 2.0 * q, shift: LAZY }); }); if (!p.soft) loop(from, to, 8, GHOSTS, (b, i, v) => add(b, 'snare', { gain: 1.4 * v, pan: -0.15 })); }
    if (p.hat) loop(from, to, 2, HATS, (b, i, v) => add(b, 'hat', { gain: 1.5 * p.hat * v, pan: 0.25 }));
    loop(from, to, 8, BASS, (b, i, o, v, seconds) => add(b, 'bass', { pitch: ROOT[chordAt(b)][o], seconds, gain: 1.35 * v * q, bite: 0.95 }));
    loop(from, to, 8, RHYTHM, (b, i, v, seconds) => add(b, 'pluck', { pitch: (late ? DOWN : UP)[i], seconds, gain: 1.45 * v * p.lead, bright: p.soft ? 0.65 : 1, pan: -0.08 }), late ? s.turn : 0);
    if (p.pad) loop(from, to, 4, [[1.25, 0.8], [3.25, 1]], (b, i, v) => add(b, 'chord', { pitches: CHORD[chordAt(b)], seconds: 0.12, bright: 0.95, gain: 1.7 * v * p.pad, pan: 0.2 }));
  }
  for (const b of [8, 20, 34, 59, 71, 84, 104]) { add(b - 0.5, 'snare', { gain: 0.9 }); add(b - 0.25, 'snare', { gain: 1.3 }); }
  const music = sounds.length;

  // ── 물체가 내는 소리 ──
  const past = (b, pan = 0, gain = 1.3, seconds = 0.36) => add(b, 'swish', { gain, seconds, pan });
  const COINS = ['A5', 'C6', 'D6', 'F6', 'G6', 'A6', 'C7', 'D7'];
  // 넷이 사라진다. 짤랑 뒤에 바람
  [1, 2, 3, 4].forEach((b, i) => { hit(b, 'coin', COINS[2 + i], 2.6, 0); past(b, 0.1, 0.9, 0.25); });
  past(s.leave - 0.25, 0, 1); hit(s.staff, 'clunk', 'D3', 1.6, -0.4); for (const b of [9.75, 10.25, 10.5, 11.25, 11.75, 12.25, 12.5]) hit(b, 'typing', 'A5', 1.4, -0.4);
  hit(s.rack, 'panel', 'D2', 2.2, 0.3); hit(s.rack, 'clunk', 'D3', 1.6, 0.3);
  past(s.stage - 0.25, -0.3, 0.9); hit(s.ask, 'paper', 'A4', 2.4, 0.4);
  // 서버가 동전으로, 동전이 다섯 해로
  past(s.melt - 0.25, 0, 1.2); [0, 0.125, 0.25, 0.375, 0.5].forEach((d, i) => hit(s.melt + d, 'coin', COINS[i], 2, 0)); [0, 1, 2, 3, 4].forEach((i) => { hit(s.deal + i / 2, 'coin', COINS[i], 2.6, -0.3 + i * 0.15); hit(s.deal + i / 2, 'clunk', 'D3', 1.2, -0.3 + i * 0.15); });
  hit(s.five, 'paper', 'A4', 2.2); hit(s.one, 'clunk', 'D3', 1.8, -0.3); hit(s.one, 'coin', 'D6', 2.6, -0.3);
  hit(s.flip, 'paper', 'D5', 2.8); hit(s.flip, 'clunk', 'D3', 1.4); [0, 1, 2, 3, 4].forEach((i) => { hit(s.lift + 0.25 + i / 2, 'pop', ['D5', 'F5', 'G5', 'A5', 'C6'][i], 1.8, -0.3 + i * 0.15); hit(s.push + i / 2, 'coin', COINS[i + 1], 2.8, 0.4); past(s.push + i / 2 - 0.25, 0.2, 0.7, 0.2); });
  past(s.meet - 0.5, 0, 1.3); [0, 0.25, 0.5].forEach((d) => hit(s.meet + d, 'coin', 'A5', 1.5, -0.3)); hit(s.muse, 'pop', 'D5', 1.6, 0.5); hit(s.poise, 'pop', 'A5', 1.8, 0);
  // 답: 카드가 뒤집히고, 여섯째 기둥이 무너져 두 개씩 얹힌다. 동전도 높은 음에서 내려온다
  add(s.turn, 'air', { gain: 1.3 }); hit(s.turn, 'paper', 'D5', 3); hit(s.turn, 'panel', 'D2', 2.2); add(s.turn, 'chord', { pitches: ['D3', 'A3', 'D4', 'F4', 'A4'], seconds: 0.9, bright: 1.2, gain: 1.7 });
  for (let j = 0; j < 10; j++) hit(s.fall + j / 4, 'coin', [...COINS, 'F7', 'G7'].reverse()[j], j % 2 ? 1.9 : 2.7, -0.45 + (j % 5) * 0.18);
  // 새 서버가 세 번 민다
  past(s.gone, 0, 1.2); hit(s.old, 'clunk', 'D3', 1.6); past(s.new - 0.25, 0.5, 1.2); [s.new, s.shove, s.shove2].forEach((b, i) => { hit(b, 'panel', ['D2', 'F2', 'A2'][i], 2.4, 0.3 - i * 0.25); hit(b, 'clunk', 'D3', 1.7, 0.3 - i * 0.25); });
  past(s.pair - 0.5, 0, 1.2); hit(s.pair, 'coin', 'A5', 2, -0.25); hit(s.pair + 0.25, 'coin', 'D6', 2, 0.25); hit(s.plus, 'coin', 'F6', 3, 0.3); hit(s.plus + 0.5, 'coin', 'A6', 3, 0.3); hit(s.plus, 'clunk', 'D3', 1.4, 0.3);
  hit(s.shrug, 'pop', 'D5', 1.9, -0.5); hit(s.shrug + 0.5, 'pop', 'A4', 1.9, 0.5);
  [0, 1, 2, 3].forEach((i) => hit(s.float + i, 'glass', ['A5', 'C6', 'A5', 'D6'][i], 1.1, i % 2 ? 0.4 : -0.4)); hit(s.sit, 'coin', 'D6', 3, -0.2); hit(s.sit, 'coin', 'A6', 2.4, 0.2); hit(s.sit, 'clunk', 'D3', 2);
  past(s.home - 0.25, 0, 1); hit(s.cent, 'paper', 'D5', 2.8, 0.4); hit(s.cent, 'clunk', 'D3', 1.4, 0.4);
  for (let i = 0; i < 8; i++) hit(s.row + i / 4, 'coin', COINS[i], 2.2, 0.1); for (let i = 0; i < 12; i++) hit(s.row + 2 + i / 4, 'coin', COINS[(i * 3) % 8], 1.9 * 0.88 ** i, 0.1);   // 갈수록 멀어진다
  past(s.gather, 0, 1.4, 0.5); for (let i = 0; i < 8; i++) hit(s.gather + 1.25 + i / 4, 'coin', COINS[i], 1.8, 0); hit(99.5, 'paper', 'D5', 2.6, 0.4);

  // 썸네일 크기로 커졌다가(101박에 쿵) 첫 장면으로 돌아간다
  past(s.big - 0.25, 0, 1.6); hit(s.big, 'panel', 'D2', 2.2); hit(s.big, 'clunk', 'D3', 1.8); add(s.big, 'chord', { pitches: ['A3', 'C4', 'F4', 'A4'], seconds: 0.7, bright: 1.1, gain: 1.4 }); past(103.75, 0, 1.2);
  // 읽히는 동안의 작은 움직임
  [0, 1, 2, 3, 4].forEach((i) => hit(28.5 + i / 2, 'coin', COINS[i], 1.7, -0.3 + i * 0.15)); hit(32.25, 'coin', 'C7', 1.8, -0.3); [0, 1, 2, 3, 4, 5].forEach((i) => hit(48.75 + i / 4, 'coin', 'A5', 1.5, -0.4 + i * 0.12));
  [0, 1, 2, 3, 4].forEach((i) => hit(56.5 + i / 4, 'coin', COINS[5 - i], 2, -0.4 + i * 0.15)); hit(70, 'coin', 'A6', 2.2, 0.3); hit(71.5, 'pop', 'D5', 1.5, -0.5); hit(72, 'pop', 'A4', 1.5, 0.5);

  // 물체 소리는 드럼과 소절보다 앞에 나서지 않는다
  const EVENTS = ['clunk', 'air', 'chord', 'panel'];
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
  const LEVEL = [[0, 0.88], [8, 0.84], [14, 0.78], [20, 0.84], [34, 0.9], [46, 0.76], [52, 1.16], [59, 1.08], [65, 1], [77, 0.84], [84, 1.05], [96, 0.88]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return sounds;
}
