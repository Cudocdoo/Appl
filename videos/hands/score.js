// "이삭토스트 '이순채 효과', 왜 이렇게 통했을까요?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 나무 건반의 짧은 소절이다. 만드는 사람이 가려지면 벽 너머처럼 먹먹하고(open이 작다), 손이 보이는 36박에 활짝 열린다.
// 56박에 "광고" 딱지가 붙으면 다시 먹먹해졌다가, 64박에 철판 소리와 함께 돌아온다. 철판, 도마, 빵을 덮는 손이 드럼이다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.clap)], [toFrame(story.hang), toFrame(story.stamp)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 24, LAZY = 8;                            // 1/4박 뒷자리와 박수를 늦추는 양(ms). 한 프레임(33ms)보다 작다
// 네 마디 화음. 답이 나온 뒤에는 밝게 연다
const CHORD = { G: ['G3', 'B3', 'D4'], E: ['G3', 'B3', 'E4'], C: ['G3', 'C4', 'E4'], D: ['A3', 'D4', 'F#4'], A: ['A3', 'C4', 'E4'] }, ROOT = { G: ['G1', 'G2', 'D2'], E: ['E1', 'E2', 'B1'], C: ['C2', 'C3', 'G2'], D: ['D2', 'D3', 'A2'], A: ['A1', 'A2', 'E2'] };
const ORDER = ['G', 'E', 'E', 'E', 'A', 'A', 'C', 'E', 'D', 'G', 'C', 'G', 'E', 'A', 'E', 'A', 'C', 'G', 'D'];   // 네 박마다 하나
// 두 마디(8박) 소절: [박, 음, 세기]. 앞 마디가 묻고 뒤 마디가 답한다. 셋째 박을 비운다
const TUNE = [[0, 'D5', 1], [0.5, 'B4', 0.75], [0.75, 'D5', 0.85], [1.5, 'E5', 1], [1.75, 'D5', 0.6], [2.5, 'B4', 0.9], [3.25, 'A4', 0.65], [3.5, 'G4', 0.85], [4, 'D5', 1], [4.5, 'B4', 0.75], [4.75, 'D5', 0.85], [5.5, 'G5', 1], [6.25, 'E5', 0.7], [6.5, 'D5', 0.95]];
const KICKS = [[0, 1], [0.75, 0.65], [2.5, 0.95], [4, 1], [4.75, 0.65], [5.5, 0.6], [6.5, 0.95]];                    // 킥이 있는 자리에는 꼭 베이스가 있다
const BASS = [[0, 0, 1, 0.22], [0.75, 0, 0.75, 0.08], [1.75, 1, 0.55, 0.06], [2.5, 0, 1, 0.18], [3.5, 2, 0.8, 0.09], [4, 0, 1, 0.22], [4.75, 0, 0.75, 0.08], [5.5, 1, 0.8, 0.07], [6.5, 0, 1, 0.16], [7.25, 2, 0.7, 0.07], [7.5, 1, 0.8, 0.08]];
const GHOSTS = [[1.75, 0.3], [2.25, 0.34], [5.75, 0.34], [7.75, 0.38]], HATS = [[0, 0.5], [0.5, 1], [0.75, 0.4], [1, 0.45], [1.5, 1], [1.75, 0.4]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const chordAt = (b) => ORDER[Math.floor(b / 4)];
  // 소절의 음을 그때의 화음에 맞춘다: 어두운 화음에서는 부딪히는 음만 옆으로 옮긴다
  const FIT = { A: { D5: 'E5', B4: 'C5', G5: 'A5' }, C: { D5: 'E5', B4: 'C5' }, D: { B4: 'A4', G4: 'F#4', G5: 'F#5', E5: 'D5' }, E: {}, G: {} }, fit = (n, b) => FIT[chordAt(b)][n] ?? n;

  // 구간마다: open 나무 건반의 밝기(가림과 드러남), tune 크기, drum 킥과 베이스, clap, hat, pad
  const PARTS = [
    [0, 8, { open: 1, tune: 1, drum: 1, clap: 1, hat: 0.8 }], [8, 12, { open: 0.8, tune: 0.95, drum: 0.9, clap: 0.9, hat: 0.5 }],
    [12, 16, { open: 0.08, tune: 0.95, drum: 0.85, clap: 0.35 }], [16, 20, { open: 0.3, tune: 0.95, drum: 0.9, clap: 0.6, hat: 0.4 }], [20, 24, { open: 0.85, tune: 1, drum: 1, clap: 0.95, hat: 0.8 }],
    [24, 28, { open: 0.7, tune: 0.9, drum: 0.95, clap: 0.9, hat: 0.7 }], [28, 32, { open: 0.25, tune: 0.8, drum: 0.95, clap: 0.8, hat: 0.6 }], [32, 34, { open: 0.25, tune: 0.8, drum: 0.6, clap: 0 }],
    [36, 48, { open: 1.35, tune: 1.25, drum: 1.15, clap: 1.2, hat: 1.15, pad: 1, high: 0.5 }], [48, 52, { open: 0.7, tune: 0.8, drum: 0.7, clap: 0.6, hat: 1 }], [52, 55, { open: 0.5, tune: 0.7, drum: 0.75, clap: 0.7, hat: 1 }],
    [56, 58, { open: 0.05, tune: 0.8, drum: 0.95, clap: 0.3 }], [58, 62, { open: 0.05, tune: 0.95, drum: 0.9, clap: 0.35 }], [62, 64, { open: 0.5, tune: 0.9, drum: 0.8, clap: 0.8, hat: 0.6 }],
    [64, 68, { open: 1.3, tune: 1.2, drum: 1.12, clap: 1.15, hat: 1.1, pad: 0.9, high: 0.4 }], [68, 76, { open: 1, tune: 1, drum: 1, clap: 1, hat: 0.8 }],
  ];
  const up = (n) => n.slice(0, -1) + (Number(n.at(-1)) + 1);
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, TUNE, (b, n, v) => { add(b, 'marimba', { pitch: fit(n, b), gain: 2.1 * v * p.tune, bright: p.open, seconds: 0.42, pan: -0.12 }); if (p.high && v > 0.88) add(b, 'marimba', { pitch: up(fit(n, b)), gain: 1.1 * v * p.high, bright: 0.8, seconds: 0.26, pan: 0.3 }); });
    loop(from, to, 8, KICKS, (b, v) => add(b, 'kick', { gain: 1.5 * v * p.drum }));
    loop(from, to, 8, BASS, (b, o, v, seconds) => add(b, 'bass', { pitch: ROOT[chordAt(b)][o], seconds, gain: 1.4 * v * p.drum, bite: 0.5 + 0.7 * Math.min(1, p.open) }));
    if (p.clap) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2.7 * p.clap, shift: LAZY }); add(b, 'chop', { pitch: 'A3', gain: 1.5 * p.clap, shift: LAZY }); if (p.clap > 0.8) add(b, 'snare', { gain: 1.8 * p.clap, shift: LAZY }); }); loop(from, to, 8, GHOSTS, (b, v) => add(b, 'snare', { gain: 1.4 * v * p.clap, pan: -0.15 })); }
    if (p.hat) loop(from, to, 2, HATS, (b, v) => add(b, 'hat', { gain: 1.6 * v * p.hat, pan: 0.25 }));
    if (p.pad) loop(from, to, 4, [[1.5, 1], [3.5, 0.8]], (b, v) => add(b, 'stab', { pitches: CHORD[chordAt(b)], seconds: 0.1, bright: 1, gain: 2.4 * v * p.pad, pan: 0.15 }));
  }
  const music = sounds.length;

  // ── 물체 소리 ── 그림이 닿는 프레임에 그대로 놓는다
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan, onGrid: true });
  const past = (b, gain = 1, pan = 0, seconds = 0.32) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  const sear = (b, gain = 1, seconds = 0.5) => { add(b, 'sear', { gain: 2.6 * gain, seconds, pan: 0.2, onGrid: true }); hit(b, 'loaf', 'A2', 1.5 * gain, 0.2); };
  // 철판: 뒤집개가 긁고, 빵이 날고, 치익
  [[s.flip0, 1], [s.flip1, 1], [s.flip2, 1.35]].forEach(([b, g]) => { hit(b - 0.75, 'clunk', 'A4', 1.2 * g, 0.3); past(b - 0.5, 0.7 * g, 0.2); sear(b, g); });
  [s.press1, s.press2, s.flip2 + 1.5].forEach((b) => { hit(b, 'tap', 'A4', 1.3, 0.25); add(b, 'sear', { gain: 1.3, seconds: 0.3, pan: 0.2, onGrid: true }); });
  past(s.leave - 0.5, 1.1, 0.3); [s.set1, s.set2, s.set3].forEach((b, i) => { hit(b, 'chop', ['E4', 'G4', 'B4'][i], 2, (i - 1) * 0.35); hit(b, 'loaf', 'A2', 1.2, (i - 1) * 0.35); }); past(s.meet - 0.25, 0.8);
  hit(s.hide1, 'panel', 'D2', 2.1, -0.35); hit(s.hide1, 'satchel', 'A2', 1.2, -0.35); hit(s.hide2, 'panel', 'G2', 1.9); hit(s.hide2 + 0.125, 'pop', 'E5', 1.1);
  past(s.show3 - 0.25, 0.7, 0.35); hit(s.cover, 'loaf', 'C3', 2, 0.35); hit(s.cover, 'tap', 'E5', 1.4, 0.35);
  past(s.merge - 0.25, 0.9); hit(s.merge, 'book', 'D3', 1.8); past(s.split - 0.25, 0.9); [-0.35, 0, 0.35].forEach((pan, i) => hit(s.split + i * 0.125, 'chop', ['E4', 'G4', 'B4'][i], 1.5, pan));
  // 동전: 첫째와 둘째는 똑같은 음으로 똑같이 쌓이고, 셋째만 더 높이 올라간다
  const UP = ['G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'G6'], coin = (f, n, gain, pan) => sounds.push({ frame: Math.round(f), kind: 'coin', pitch: UP[n], gain, pan });
  for (const [k, at] of [s.pay1, s.pay2].entries()) for (let n = 0; n < 10; n += 1) coin(toFrame(at) + n * 3.2, n, n % 2 ? 0.8 : 1.3, k ? 0.05 : -0.35);
  past(s.lift + 0.125, 0.5, 0.35);
  // 답: 손이 빵을 탁 덮는다
  add(s.clap, 'air', { gain: 1, onGrid: true }); hit(s.clap, 'loaf', 'A2', 2.6, 0.15); hit(s.clap, 'kick', '', 1.8); sear(s.clap, 0.9, 0.7); hit(s.clap, 'chop', 'A3', 2);
  for (let n = 0; n < 12; n++) coin(toFrame(s.pay3) + n * 4, n, n > 9 ? 3 : 1.3 + 0.05 * n, 0.35);
  past(s.thank - 0.25, 0.9); [0, 1].forEach((e) => coin(toFrame(s.give) + 1 + e * 4, 9 + e * 2, 2.6, 0));
  past(s.frame - 0.5, 1.3, 0, 0.4); hit(s.frame, 'panel', 'D2', 1.8); hit(s.work, 'loaf', 'C3', 1.8); hit(s.work + 2, 'loaf', 'C3', 1.8); past(s.hang - 0.625, 0.8, -0.3);
  // 딱지가 붙자 늘어난 두 닢이 굴러 나간다
  hit(s.stamp, 'panel', 'C2', 2.6, -0.1); hit(s.stamp, 'satchel', 'D2', 2.2); hit(s.stamp, 'kick', '', 1.8); add(s.stamp, 'tapestop', { pitch: 'E2', seconds: 0.5, gain: 1.6, onGrid: true });
  [0, 1].forEach((e) => { const f = toFrame(s.roll) + 5 * e + 8; coin(f, 6 - 2 * e, 2.2, 0.15); coin(f + 6, 4 - 2 * e, 1.3, 0.35); for (let i = 0; i < 4; i++) sounds.push({ frame: f + 8 + i * 3, kind: 'wheel', gain: 1.3 - 0.25 * i, pan: 0.35 + 0.12 * i }); });
  past(s.clear - 0.25, 1.1); hit(s.camera, 'satchel', 'A2', 1.5, -0.35); hit(s.camera, 'click', '', 1.8, -0.35); [0, 1].forEach((e) => coin(toFrame(s.back) + e * 6, 9 + 2 * e, 2.6, 0.35));
  // 나무늘보 옆 딱지: 척 섰다가, 혼자 툭
  past(s.home - 0.25, 0.8); past(s.sign - 0.375, 0.7, 0.4); hit(s.sign, 'panel', 'A2', 1.5, 0.05); hit(s.topple, 'panel', 'D2', 2, 0.05); hit(s.topple, 'clunk', 'D3', 1.7, 0.05); hit(s.topple + 0.4375, 'tap', 'D4', 1, 0.05); past(s.sweep + 0.125, 0.6, 0.4);

  // 물체 소리는 큰 사건만 원래 크기로 둔다
  const EVENTS = ['sear', 'panel', 'satchel', 'kick', 'loaf', 'tapestop', 'air'];
  sounds.forEach((c, i) => { if (i >= music && !EVENTS.includes(c.kind)) c.gain *= c.kind === 'coin' ? 0.6 : 0.7; });
  // 같은 프레임에 같은 악기가 겹치면 센 것만 남긴다
  const best = new Map(); sounds.forEach((c) => { const key = `${c.frame} ${c.kind} ${['marimba', 'coin', 'chop'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); });
  const kept = [...best.values()], silent = (c) => (c.frame >= toFrame(s.hush) && c.frame < toFrame(s.clap)) || (c.frame >= toFrame(s.hang) && c.frame < toFrame(s.stamp));
  const out = kept.filter((c) => !silent(c));
  // 한 박에 열두 개를 넘으면 잔소리부터 뺀다. 나무 건반의 큰 음, 킥, 박수, 베이스는 끝까지 둔다
  for (let b = 0; b < beats; b++) {
    const here = () => out.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) { const kind = ['hat', 'swish', 'tap', 'stab', 'wheel', 'coin', 'snare', 'marimba'].find((k) => here().some((c) => c.kind === k)); if (!kind) break; out.splice(out.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1); }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.86], [8, 0.8], [12, 0.74], [20, 0.82], [28, 0.74], [36, 1.16], [48, 0.82], [56, 0.8], [62, 0.86], [64, 1.12], [68, 0.88]];
  for (const c of out) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1];
  return out;
}
