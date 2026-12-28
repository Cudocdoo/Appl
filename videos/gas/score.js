// "기름값이 확 뛰면, 주유소가 더 남길까요?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 역동적인 드럼: 북이 기름값을 연기한다. 오를 때는 1/4박 네 번에 뛰어오르고(로켓), 내릴 때는 한 박에 하나씩 낮아진다(깃털).
// 깃털 가락은 답(42박) 전에는 나오지 않는다. 물체 소리: 주유기 click, 차 문 clunk, 차 wheel, 동전 coin.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

const SWING = 14;                                      // 1/4박 뒷자리를 모든 악기가 똑같이 늦춘다(ms). 그림과 만나는 소리는 늦추지 않는다
// 두 마디(8박) 가락: [박, 음, 세기]
const ROCKET = [[0, 'D2', 1], [1.5, 'D2', 0.75], [2.25, 'D2', 0.6], [2.5, 'F2', 0.75], [2.75, 'A2', 0.85], [3, 'D3', 1], [4, 'D2', 1], [4.75, 'D2', 0.6], [5.5, 'A2', 0.8], [6, 'D2', 0.7], [6.25, 'F2', 0.8], [6.5, 'A2', 0.9], [6.75, 'D3', 1], [7, 'F3', 1.1]];
const FEATHER = [[0, 'F3', 1.1], [1, 'D3', 0.95], [2, 'A2', 1], [3, 'F2', 1.05], [4, 'D2', 1.3], [5.5, 'D2', 0.7], [6.25, 'A2', 0.55], [6.5, 'D2', 0.8], [7.5, 'D2', 0.7]];
const KICK = [[0, 1], [1.5, 0.8], [3, 0.9], [4, 1], [4.75, 0.6], [5.5, 0.85], [7, 0.8]];
const GHOST = [[0.75, 0.3], [3.75, 0.35], [6.25, 0.3]];

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !onGrid ? { shift: SWING } : {}), ...options, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const PAN = { D2: -0.1, F2: -0.25, A2: -0.35, D3: 0.25, F3: 0.4, A3: 0.45 };
  const tom = (b, pitch, gain = 1, onGrid) => add(b, 'tom', { pitch, gain, pan: PAN[pitch] ?? 0, onGrid });
  const boom = (b, gain = 1) => { add(b, 'kick', { gain: 1.5 * gain, onGrid: true }); add(b, 'tom', { pitch: 'D2', gain: 1.9 * gain, seconds: 0.5, onGrid: true }); tom(b, 'A2', 1.1 * gain, true); };

  // 뿌리음. 답이 나온 뒤에 밝은 쪽으로 연다
  const bright = (b) => b >= s.drop && b < s.visit - 2;
  const ROOT = (b) => (bright(b) ? ['A#1', 'F2'] : ['D2', 'D2', 'A#1', 'C2'])[Math.floor((b - (bright(b) ? s.drop : 0)) / 4) % (bright(b) ? 2 : 4)];
  const CHORD = { D2: ['A3', 'D4', 'F4'], 'A#1': ['A#3', 'D4', 'F4'], C2: ['G3', 'C4', 'E4'], F2: ['A3', 'C4', 'F4'] };
  const SAY = { D2: 'D3', 'A#1': 'A#2', C2: 'C3', F2: 'F3' };

  // 구간마다: up 로켓 가락, clap 박수와 스네어, half 느린 스네어, foot 발소리, hat 하이햇, rim 테두리, low 베이스, say 대답, pad 화음
  const PARTS = [
    [0, 4, { up: 0.95, clap: 1, low: 0.8, foot: 0.8 }], [4, 8, { up: 1, clap: 1, low: 0.9, foot: 0.8 }], [8, 11, { half: 0.9, low: 0.7, rim: 0.8 }],
    [12, 16, { up: 1.1, clap: 1, low: 1, hat: 0.7 }], [16, 20, { clap: 0.9, low: 0.85, rim: 0.7 }],
    [20, 24, { up: 0.9, clap: 0.9, low: 0.9, foot: 0.8 }], [24, 27, { clap: 1, low: 1, hat: 0.9 }], [28, 34, { half: 1, low: 0.8, rim: 0.8 }], [34, 38, { low: 0.9, foot: 0.8, rim: 0.7 }],
    [42, 50, { clap: 1.2, low: 1.25, hat: 1.05, say: 1.1, pad: 1 }], [50, 58, { clap: 1.1, low: 1.25, hat: 0.9, say: 1, pad: 0.7 }], [58, 66, { half: 0.9, low: 0.85 }],
    [66, 72, { clap: 0.9, low: 0.85, foot: 0.7 }], [72, 75, { clap: 0.9, low: 0.9, foot: 0.8 }],
  ];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => { add(b, 'kick', { gain: 1.4 * v }); if (p.low) add(b, 'bass', { pitch: ROOT(b), seconds: b % 4 ? 0.14 : 0.24, gain: 1.1 * v * p.low, bite: 0.9 }); });
    if (p.up) loop(from, to, 8, ROCKET, (b, n, v) => tom(b, n, 1.4 * v * p.up));
    if (p.clap) { loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2.1 * p.clap }); add(b, 'snare', { gain: 1.5 * p.clap }); }); loop(from, to, 8, GHOST, (b, v) => add(b, 'snare', { gain: 1.3 * v })); }
    if (p.half) loop(from, to, 4, [[2]], (b) => { add(b, 'snare', { gain: 1.9 * p.half }); add(b, 'snap', { gain: 1.7 * p.half }); });
    if (p.foot) loop(from, to, 1, [[0, 0.8], [0.5, 0.6]], (b, v) => add(b, 'step', { pitch: b % 1 ? 'D3' : 'B2', gain: 1.4 * v * p.foot, pan: b % 1 ? 0.3 : -0.3 }));
    if (p.hat) loop(from, to, 1, [[0.25, 0.45], [0.5, 1], [0.75, 0.5]], (b, v) => add(b, 'hat', { gain: 1.2 * v * p.hat, pan: 0.2 }));
    if (p.rim) loop(from, to, 2, [[0.5, 0.8], [1.25, 0.6], [1.75, 0.8]], (b, v) => add(b, 'rim', { gain: 1.3 * v * p.rim, pan: 0.45 }));
    if (p.say) loop(from, to, 4, [[1.75, 0.8], [3.5, 1]], (b, v) => add(b, 'growl', { pitch: SAY[ROOT(b)], seconds: 0.16, gain: 1.15 * v * p.say }));
    if (p.pad) loop(from, to, 4, [[0, 1], [1.5, 0.7], [2.75, 0.8]], (b, v) => add(b, 'stab', { pitches: CHORD[ROOT(b)], seconds: 0.12, bright: 1.2, gain: 1.4 * v * p.pad, pan: 0.05 }));
  }

  // 로켓: at 바로 앞 1박 동안 북이 뛰어오르고 at에 터진다
  const rocket = (at, gain = 1) => { ['D2', 'F2', 'A2', 'D3'].forEach((n, i) => { tom(at - 1 + i / 4, n, (0.95 + 0.2 * i) * gain, true); if (i > 1) add(at - 1 + i / 4, 'snare', { gain: (0.5 + 0.2 * i) * gain, onGrid: true }); }); boom(at, gain); tom(at, 'F3', 1.4 * gain, true); add(at - 0.25, 'swish', { gain: 1.2 * gain, seconds: 0.3, onGrid: true }); };
  rocket(0, 1); rocket(s.up1, 0.95); rocket(s.rocket, 1.15); rocket(s.high, 0.95);

  // ── 물체 소리 ──
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { pitch, gain, pan, onGrid: true });
  const past = (b, gain = 1, pan = 0, seconds = 0.32) => add(b, 'swish', { gain, seconds, pan, onGrid: true });
  hit(1.5, 'click', undefined, 1.4, 0.4); hit(5.5, 'click', undefined, 1.4, 0.4);                                   // 주유기 딸깍
  past(s.leave - 0.25, 1); past(s.come - 0.5, 1); hit(s.come, 'clunk', 'D3', 1.9); tom(s.come, 'D2', 1.3, true);
  for (let i = 0; i < 5; i++) hit(s.stack + i / 4, 'coin', ['D5', 'F5', 'A5', 'C6', 'D6'][i], 1.9, 0.3);
  // 남는 돈이 줄어든다: 동전이 빠질 때마다 음도 북도 내려간다
  for (let i = 0; i < 4; i++) { const b = s.lose + i / 2; hit(b, 'coin', ['D6', 'A5', 'F5', 'D5'][i], 2.6, 0.2 + 0.15 * i); tom(b, ['D3', 'A2', 'F2', 'D2'][i], 1.5, true); hit(b + 0.25, 'wheel', undefined, 1, 0.5); }
  hit(s.lose + 2.5, 'click', undefined, 1.3); hit(s.lose + 3.5, 'coin', 'D5', 1);
  // 다들 찾아본다: 1/2박에서 1/4박으로 촘촘해지다 28박에 뚝 멈춘다
  past(s.rivals - 0.5, 1, -0.4); hit(s.rivals, 'clunk', 'D3', 1.9, -0.45); tom(s.rivals, 'A2', 1.4, true); past(s.rivals + 0.5, 1, 0.4); hit(s.rivals + 1, 'clunk', 'F3', 1.9, 0.45); tom(s.rivals + 1, 'D3', 1.4, true);
  hit(s.first, 'wheel', undefined, 2.2, 0); boom(s.first, 0.7);
  for (let i = 0; i < 16; i++) { const b = 24 + i / 4; tom(b, ['D2', 'D2', 'A2', 'D2', 'F2', 'D2', 'A2', 'D3', 'D2', 'A2', 'D3', 'A2', 'D3', 'F3', 'A3', 'A3'][i], 0.8 + 0.05 * i + (i % 4 ? 0 : 0.2), true); if (i >= 2) hit(b, 'wheel', undefined, 1.5, Math.sin(i) * 0.5); if (i >= 8) add(b, 'snare', { gain: 0.35 + 0.1 * (i - 8), onGrid: true }); }
  boom(s.stop, 1.1); hit(s.stop, 'clunk', 'D3', 1.8);
  // 간판 셋이 눈치 보듯 내려간다: 한 박에 낮은 음 하나씩
  [s.dip0, s.dip1, s.dip2].forEach((b, i) => { tom(b, ['A2', 'F2', 'D2'][i], 1.7, true); hit(b, 'clunk', ['A3', 'F3', 'D3'][i], 1.6, [-0.4, 0, 0.4][i]); add(b, 'growl', { pitch: ['A2', 'F2', 'D2'][i], seconds: 0.18, slide: -3, gain: 1, onGrid: true }); });
  past(s.part - 0.25, 1.2, 0, 0.45); boom(s.part, 0.8);
  // 깃털이 내려앉고, 테두리만 남아 숨을 죽이다가 정적
  hit(s.feather, 'glass', 'A5', 1.4, -0.2); tom(s.feather, 'D2', 1, true); [38.5, 39, 39.5, 40, 40.25, 40.5, 40.75].forEach((b, i) => add(b, 'rim', { gain: 0.7 + 0.12 * i, pan: i % 2 ? 0.4 : -0.4, onGrid: true })); for (const b of [39, 40]) { add(b, 'kick', { gain: 1.1, onGrid: true }); add(b, 'bass', { pitch: 'D2', seconds: 0.16, gain: 0.8 }); }
  add(s.hush, 'swell', { pitches: ['A3', 'D4', 'F4'], seconds: 1, gain: 0.7 });
  // 답: 가장 큰 북 뒤로 깃털 가락. 동전은 매 박 한 음씩 올라간다
  add(s.drop, 'air', { gain: 1 }); boom(s.drop, 1.35); add(s.drop, 'bass', { pitch: 'A#1', seconds: 0.45, gain: 1.4 });
  for (const [base, g] of [[42, 1.5], [50, 1.4]]) for (const [b, n, v] of FEATHER) tom(base + b, n, g * v, !(b % 0.5));
  ['A#4', 'D5', 'F5', 'A5', 'A#5', 'C6', 'D6', 'F6', 'F6', 'G6', 'A6'].forEach((n, i) => hit(s.drop + i, 'coin', n, 2.3, 0.3));
  // 덜 찾아본다: 한 대만 느긋하게. 잔 북이 빠진다
  tom(58, 'D2', 1.4, true); hit(59.5, 'wheel', undefined, 1.6, -0.5); hit(s.visit, 'wheel', undefined, 2.2, -0.2); hit(s.visit + 1, 'clunk', 'D3', 2.2); hit(s.visit + 2, 'click', undefined, 1.8, 0.2); tom(s.visit + 1, 'A2', 1.2, true); tom(s.visit + 2.5, 'F2', 1, true);
  boom(s.ground, 0.9); hit(s.ground, 'clunk', 'D3', 1.6, -0.3);
  // 마지막: 간판이 오르고 내려도 같은 박자
  past(s.home - 0.5, 1); boom(s.home, 0.8); past(s.low - 0.5, 1); ['D3', 'A2'].forEach((n, i) => tom(s.low - 0.5 + i / 4, n, 1.2, true)); boom(s.low, 0.95); hit(s.low, 'clunk', 'D3', 1.7, 0.3); tom(71.5, 'D2', 1, true); tom(72, 'D2', 1.2, true); tom(73, 'A2', 1, true); hit(73.5, 'click', undefined, 1.4, 0.4); tom(74, 'D2', 1.1, true);

  // 같은 프레임에 같은 악기(북과 동전은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${['tom', 'coin'].includes(c.kind) ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  const kept = [...best.values()].map((c) => { if (c.pitch === undefined) delete c.pitch; return c; });
  // 한 박에 열두 개를 넘으면 가장 여린 잔소리부터 뺀다. 북, 킥, 박수, 베이스는 끝까지 둔다
  for (let b = 0; b < beats; b++) {
    const here = () => kept.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 12) {
      const kind = ['hat', 'step', 'rim', 'stab', 'wheel', 'growl', 'tom'].find((k) => here().some((c) => c.kind === k)); if (!kind) break;
      kept.splice(kept.indexOf(here().filter((c) => c.kind === kind).sort((x, y) => x.gain - y.gain)[0]), 1);
    }
  }
  // 앞을 눌러 두고 답에서 연다
  const LEVEL = [[0, 0.82], [8, 0.76], [12, 0.9], [16, 0.82], [20, 0.8], [24, 0.84], [28, 0.8], [34, 0.68], [42, 1.2], [50, 1.08], [58, 0.8], [66, 0.82]];
  for (const c of kept) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.6, wheel: 0.7, swish: 0.7, clunk: 0.8 }[c.kind] ?? 1);
  return kept;
}
