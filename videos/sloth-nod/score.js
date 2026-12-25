// 고개 까딱 시험: still-awake와 같은 베이스 소절과 엇박 비트
const HOOK = [ // [박자, 음, 길이(박), 세기]
  [0, 'B1', 0.3, 1], [0.75, 'B1', 0.12, 0.6], [1, 'B2', 0.14, 0.8], [1.5, 'D2', 0.2, 0.8], [2, 'E2', 0.25, 0.9], [2.75, 'F#2', 0.12, 0.65], [3, 'A2', 0.3, 0.9], [3.5, 'F#2', 0.2, 0.75],
  [4, 'B1', 0.3, 1], [4.75, 'B1', 0.12, 0.6], [5, 'B2', 0.14, 0.8], [5.5, 'A2', 0.2, 0.85], [6, 'F#2', 0.25, 0.9], [6.5, 'E2', 0.3, 0.9], [7.25, 'D2', 0.12, 0.6], [7.5, 'A1', 0.3, 0.85],
];
export default function score({ story, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, options) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 ? { shift: 20 } : {}), ...options });
  for (const [b, pitch, long, gain] of HOOK) add(b, 'bass', { pitch, seconds: long * 0.64, gain: 1.9 * gain });
  for (const [b, v] of [[0, 1], [1.5, 0.75], [2.75, 0.6], [4, 1], [4.75, 0.6], [6.5, 0.85]]) add(b, 'kick', { gain: 0.82 * v });
  for (const b of [1, 3, 5, 7]) add(b, 'snap', { gain: 0.9 });
  for (const b of [2.25, 5.75, 7.75]) add(b, 'snap', { gain: 0.15, pan: -0.2 });
  for (const b of [0.5, 1.5, 2.5, 4.5, 5.5, 6.5]) add(b, 'hat', { gain: 0.6, pan: 0.22 });
  for (const b of [3.5, 7.5]) add(b, 'hat', { seconds: 0.14, gain: 0.5, pan: 0.3 });
  for (const b of [0, 2.25, 4]) add(b, 'chord', { pitches: ['A3', 'D4', 'F#4', 'C#5'], seconds: b % 1 ? 0.12 : 0.35, gain: 0.6 });
  const one = sounds.length;                                       // 같은 두 마디를 끝까지 되풀이한다
  for (let b = 8; b < beats; b += 8) for (let i = 0; i < one; i++) sounds.push({ ...sounds[i], frame: sounds[i].frame + toFrame(b) });
  return { blink: toFrame(story.blink), mixer: 'studio', lufs: -14.8, sounds };
}
