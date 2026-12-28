// 동작 그림으로 만든 샘플의 시간표와 소리. 살금살금 걷는 피치카토가 주인공이다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}
const RIFF = [[0, 'D3', 1], [0.75, 'F3', 0.7], [1.5, 'A3', 0.9], [2.5, 'G#3', 1], [3, 'A3', 0.7], [4, 'D3', 1], [4.75, 'F3', 0.7], [5.5, 'D4', 0.95], [6.5, 'C4', 0.8], [7, 'A3', 0.9]];
const KICK = [[0, 1], [1.5, 0.75], [2.5, 0.85], [4, 1], [5.5, 0.75], [6.5, 0.85]];
function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, grid, ...o } = {}) => { const b = (beat + beats) % beats; sounds.push({ frame: toFrame(b), kind, ...(b % 0.5 === 0.25 && !grid ? { shift: 16 } : {}), ...o, gain }); };
  const loop = (from, to, every, list, play) => { for (let base = Math.floor(from / every) * every; base < to; base += every) for (const [b, ...r] of list) if (base + b >= from && base + b < to) play(base + b, ...r); };
  const ROOT = (b) => (b >= s.drop && b < s.go ? ['A#1', 'F1'] : ['D2', 'D2', 'A#1', 'C2'])[Math.floor(b / 4) % (b >= s.drop && b < s.go ? 2 : 4)];
  const PARTS = [[0, 6, { riff: 1, clap: 0.9, low: 0.8 }], [6, 12, { riff: 0.8, clap: 0.9, low: 0.8, rim: 1 }], [12, 20, { riff: 1, clap: 1, low: 1, hat: 0.7 }], [20, 26, { riff: 0.7, low: 0.8, rim: 0.9 }], [26, 32, { clap: 0.9, low: 1, hat: 0.6 }],
    [32, 38, { riff: 1.1, clap: 1, low: 1.1, hat: 1 }], [38, 44, { riff: 0.8, clap: 0.9, low: 0.9 }], [45, 52, { riff: 1.2, clap: 1.2, low: 1.3, hat: 1.1, pad: 1 }], [52, 60, { riff: 0.9, clap: 0.9, low: 0.9, rim: 0.7 }]];
  for (const [from, to, p] of PARTS) {
    loop(from, to, 8, KICK, (b, v) => { add(b, 'kick', { gain: 1.4 * v }); if (p.low) add(b, 'bass', { pitch: ROOT(b), seconds: 0.15, gain: 1.1 * v * p.low, bite: 0.9 }); });
    if (p.riff) loop(from, to, 8, RIFF, (b, n, v) => add(b, 'pizz', { pitch: n, gain: 1.5 * v * p.riff, pan: 0.1 }));
    if (p.clap) loop(from, to, 2, [[1]], (b) => { add(b, 'snap', { gain: 2 * p.clap }); add(b, 'snare', { gain: 0.9 * p.clap }); });
    if (p.hat) loop(from, to, 1, [[0.25, 0.4], [0.5, 1], [0.75, 0.45]], (b, v) => add(b, 'hat', { gain: 1.1 * v * p.hat, pan: 0.2 }));
    if (p.rim) loop(from, to, 2, [[0.5, 0.8], [1.25, 0.6], [1.75, 0.8]], (b, v) => add(b, 'rim', { gain: 1.2 * v * p.rim, pan: 0.4 }));
    if (p.pad) loop(from, to, 4, [[0, 1], [1.5, 0.7], [2.75, 0.8]], (b, v) => add(b, 'stab', { pitches: { 'A#1': ['A#3', 'D4', 'F4'], F1: ['A3', 'C4', 'F4'] }[ROOT(b)], seconds: 0.12, bright: 1.2, gain: 1.3 * v * p.pad }));
  }
  const hit = (b, kind, pitch, gain = 1, pan = 0) => add(b, kind, { ...(pitch ? { pitch } : {}), gain, pan, grid: true }), past = (b, gain = 1) => add(b, 'swish', { gain, seconds: 0.3, grid: true });
  for (let b = 58; b < 66; b += 0.5) hit(b, 'step', b % 1 ? 'D3' : 'B2', 1.6, b % 1 ? 0.2 : -0.2);
  for (const b of [8, 9, 10]) { hit(b, 'step', 'B2', 1.8); hit(b + 0.25, 'step', 'D3', 1.2, 0.3); past(b, 0.7); }
  [0, 0.5, 1, 1.5].forEach((d, i) => hit(s.sold + d, 'pop', ['D4', 'F4', 'A4', 'C5'][i], 1.8, (i - 1.5) * 0.25));
  past(s.reach - 0.25, 1); hit(s.grab, 'clunk', 'D3', 2); hit(s.look, 'coin', 'D6', 2.2, -0.2); hit(s.look + 1, 'coin', 'A5', 1.4, -0.2); hit(s.think, 'boing', 'A3', 1.3);
  hit(s.desk, 'clunk', 'D3', 1.8); for (let i = 0; i < 18; i++) if (i % 6 !== 5) hit(s.desk + 1 + i / 4, 'typing', ['A5', 'G5', 'B5'][i % 3], 1.3, 0.3); [28, 29, 30].forEach((b, i) => hit(b, 'pop', ['D4', 'F4', 'A4'][i], 1.8, 0.3));
  hit(s.drive, 'clunk', 'F2', 2.2); for (let b = 32.5; b < 38; b += 0.5) hit(b, 'wheel', null, 1.6, 0.2); past(s.hold - 0.5, 1.2);
  hit(s.hold, 'satchel', 'A2', 2.4); hit(s.own, 'coin', 'D6', 2.6); add(s.hush, 'swell', { pitches: ['A3', 'D4', 'F4'], seconds: 1, gain: 0.6 });
  add(s.drop, 'air', {}); [0, 0.5, 1].forEach((d, i) => { hit(s.drop + d, 'satchel', ['A2', 'C3', 'D3'][i], 2.4, 0.3); hit(s.drop + d, 'tom', ['D2', 'F2', 'A2'][i], 1.8, 0.2); });
  hit(s.fold, 'clunk', 'D3', 2); hit(s.fold, 'tom', 'D2', 1.5); past(s.go - 0.25, 0.9);
  const LEVEL = [[0, 0.85], [20, 0.75], [32, 0.95], [38, 0.8], [45, 1.15], [52, 0.85]];
  for (const c of sounds) c.gain *= LEVEL.findLast(([b]) => c.frame >= toFrame(b))[1] * ({ coin: 0.6, wheel: 0.6, swish: 0.7 }[c.kind] ?? 1);
  return sounds;
}
