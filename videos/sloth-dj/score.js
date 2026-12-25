// 고개 까딱 시험: 두 마디 베이스 한 소절과 킥, 박수. 고개는 정박마다 끝에 닿고, 4~5.5박에는 목을 밀고, 6.5박에 윙크한다.
const HOOK = [ // [박자, 음, 길이(박), 세기]
  [0, 'B1', 0.3, 1], [0.75, 'B1', 0.12, 0.6], [1, 'B2', 0.14, 0.8], [1.5, 'D2', 0.2, 0.8], [2, 'E2', 0.25, 0.9], [2.75, 'F#2', 0.12, 0.65], [3, 'A2', 0.3, 0.9], [3.5, 'F#2', 0.2, 0.75],
  [4, 'B1', 0.3, 1], [4.75, 'B1', 0.12, 0.6], [5, 'B2', 0.14, 0.8], [5.5, 'A2', 0.2, 0.85], [6, 'F#2', 0.25, 0.9], [6.5, 'E2', 0.3, 0.9], [7.25, 'D2', 0.12, 0.6], [7.5, 'A1', 0.3, 0.85],
];
export default function score({ story, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, options) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 ? { shift: 16 } : {}), ...options });
  for (const [b, pitch, long, gain] of HOOK) add(b, 'bass', { pitch, seconds: long * 0.533, gain });
  for (const b of [0, 2, 3.5, 4, 6, 7.5]) add(b, 'kick', { gain: 1 });
  for (let b = 0; b < beats; b++) { if (b % 2) add(b, 'snap', { gain: 0.95 }); add(b + 0.25, 'hat', { gain: 0.35, pan: 0.22 }); add(b + 0.5, 'hat', { gain: 0.6, pan: 0.22 }); }
  for (const b of [0, 2.25, 4]) add(b, 'chord', { pitches: ['A3', 'D4', 'F#4', 'C#5'], seconds: b % 1 ? 0.12 : 0.35, gain: 0.75 });
  [4, 4.5, 5, 5.5].forEach((b, i) => add(b, 'tap', { pitch: i % 2 ? 'F#5' : 'D5', gain: 0.9, pan: i % 2 ? -0.3 : 0.3 }));  // 목을 밀 때마다 톡톡
  add(6.5, 'tap', { pitch: 'B5', gain: 1, pan: 0.3 });                                                                // 윙크
  return { blink: toFrame(story.blink), mixer: 'studio', lufs: -14.8, sounds };
}
