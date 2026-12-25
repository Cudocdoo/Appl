// "오늘은 진짜 일찍 잔다"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(45), toFrame(46)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 주인공은 두 마디짜리 베이스 한 소절
const HOOK = [ // [박자, 반음(B에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.3, 1], [0.75, 0, 0.12, 0.6], [1, 12, 0.14, 0.8], [1.5, 3, 0.2, 0.8], [2, 5, 0.25, 0.9], [2.75, 7, 0.12, 0.65], [3, 10, 0.3, 0.9, -2], [3.5, 7, 0.2, 0.75],
  [4, 0, 0.3, 1], [4.75, 0, 0.12, 0.6], [5, 12, 0.14, 0.8], [5.5, 10, 0.2, 0.85], [6, 7, 0.25, 0.9], [6.5, 5, 0.3, 0.9, -1], [7.25, 3, 0.12, 0.6], [7.5, -2, 0.3, 0.85],
];
const NAMES = ['B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#'];
const fromB1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 11) / 12));
const Bm = ['A3', 'D4', 'F#4', 'C#5'], G = ['G3', 'B3', 'D4', 'A4'], A = ['A3', 'C#4', 'E4', 'B4'], D = ['F#3', 'A3', 'D4', 'E4'];

function makeSounds({ story, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const each = (list, kind, options) => list.forEach((b) => add(b, kind, options));
  const range = (from, to, step = 1) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step);
  const bass = (b, n, long, gain, slide = 0, bite = 1) => add(b, 'bass', { pitch: fromB1(n), seconds: long * 0.533, gain, slide, bite });
  // 소절을 되풀이한다. thin이면 강한 음만 남긴다
  const hook = (from, to, { gain = 1, bite = 1, thin = false, start = from } = {}) => {
    for (let base = start; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK)
      if (base + b >= from && base + b < to && (!thin || v >= 0.8)) bass(base + b, n, long, v * gain, slide, bite);
  };
  const hats = (from, to, gain) => range(from, to, 0.5).forEach((b) => add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }));
  const groove = (from, to, gain = 1, hat = 0.8) => {
    range(from, to).forEach((b) => (b % 2 ? add(b, 'snap', { gain: 0.9 * gain }) : add(b, 'kick', { gain })));
    range(from, to, 4).forEach((b) => b + 3.5 < to && add(b + 3.5, 'kick', { gain: 0.8 * gain }));
    if (hat) hats(from, to, hat);
  };
  const chord = (b, pitches, seconds, gain, bright = 1) => add(b, 'chord', { pitches, seconds, gain, bright });

  // 1) 0~8박: 바로 디제잉
  hook(0, 8); groove(0, 8);
  chord(0, Bm, 0.35, 0.8); chord(2.25, Bm, 0.12, 0.65); chord(4, Bm, 0.35, 0.75); chord(6.25, Bm, 0.12, 0.6);

  // 2) 8~20박: 이불 속. 킥과 강한 베이스만
  add(8, 'air', { gain: 0.7 }); add(8, 'book', { pitch: 'B2', gain: 0.9 });
  hook(8, 20, { gain: 0.8, thin: true, bite: 0.7 }); groove(8, 20, 0.75, 0.45);
  chord(9, G, 0.4, 0.6); chord(11, A, 0.4, 0.65);
  add(story.lampOff, 'click', { gain: 1.1, pan: -0.4 });
  add(story.glow, 'tap', { pitch: 'F#5', gain: 0.9 }); add(story.glow + 0.25, 'tap', { pitch: 'B5', gain: 0.8 });
  add(story.rise, 'swish', { gain: 0.9 }); add(story.alarm, 'click', { gain: 1 }); add(story.alarm, 'tap', { pitch: 'D6', gain: 0.8 });

  // 3) 20~44박: 넘길 때마다 슥. 점점 촘촘해진다
  hook(20, 36, { gain: 0.95 }); groove(20, 36, 0.95);
  hook(36, 44, { gain: 1, thin: true, bite: 1.2, start: 36 }); hats(36, 44, 1); each([37, 39, 41, 43], 'snap', { gain: 0.95 }); each([36, 37.5], 'kick', { gain: 1 });
  story.swipes.forEach((b, i) => { add(b, 'swish', { seconds: 0.14, gain: 1.1, pan: 0.2 }); add(b, 'tap', { pitch: ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'][i], gain: 0.85 }); });
  for (const [b, c] of [[20, Bm], [24, G], [28, A], [32, Bm], [36, G], [40, A]]) { chord(b, c, 0.3, 0.7); chord(b + 2.25, c, 0.12, 0.55); }
  story.hearts.forEach((b, i) => add(b, 'kick', { gain: 1 - 0.1 * (i % 3), onGrid: true }));

  // 4) 44~52박: 시계가 1:58. 판이 멈추고 심장만 두근
  add(story.stop, 'tapestop', { gain: 1 }); add(story.stop, 'book', { pitch: 'B2', gain: 1 });
  each(range(46, 52), 'tick', { pitch: 'A5', gain: 0.8, pan: 0.3 });
  range(46, 52).forEach((b) => { add(b, 'kick', { gain: 0.75 }); add(b + 0.25, 'kick', { gain: 0.45 }); });
  bass(48, -4, 0.9, 0.7, 0, 0.5); bass(50, -2, 0.9, 0.7, 0, 0.5);

  // 5) 52~70박: 하루가 조각으로 늘어서고, 60박에 노란 조각이 켜진다
  chord(52, G, 1.2, 0.7); chord(56, A, 1.2, 0.7);
  range(52, 60).forEach((b) => add(b, b % 2 ? 'snap' : 'kick', { gain: 0.65 })); hats(54, 60, 0.5);
  [[52, -4], [53.5, -4], [54, 3], [56, -2], [57.5, -2], [58, 5], [59, 7]].forEach(([b, n]) => bass(b, n, 0.35, 0.75, 0, 0.6));
  story.tiles.forEach((b, i) => (i < 15 ? add(b, 'stick', { gain: 0.55, pan: -0.4 + 0.05 * i, onGrid: true })
    : add(b, 'glass', { pitch: ['F#5', 'A5', 'B5', 'D6'][i - 15], gain: 0.9, pan: 0.3, onGrid: true })));
  add(60, 'air', { gain: 1 });
  for (const [b, c, n] of [[60, D, 3], [64, G, -4], [68, A, -2]]) {
    chord(b, c, 1.1, 0.95, 1.3); if (b < 68) chord(b + 2.25, c, 0.13, 0.7, 1.3);
    for (const [at, up, long] of [[0, 0, 0.4], [0.75, 0, 0.12], [1.5, 7, 0.2], [2, 12, 0.3], [3, 7, 0.25], [3.5, 5, 0.2]]) if (b + at < 70) bass(b + at, n + up, long, 0.95);
  }
  groove(60, 70, 1, 0.9);

  // 6) 70~86박: 창문마다 한 음씩
  add(story.build, 'swish', { gain: 0.8 }); add(story.build + 0.5, 'book', { pitch: 'D3', gain: 0.9 });
  hook(70, 86, { gain: 0.9, start: 70 }); groove(70, 86, 0.9, 0.7);
  for (const [b, c] of [[72, Bm], [76, G], [80, D], [84, A]]) { chord(b, c, 0.6, 0.75, 1.15); if (b < 84) chord(b + 2.25, c, 0.12, 0.6); }
  story.lights.forEach((b, i) => add(b, 'glass', { pitch: ['A5', 'B5', 'D6'][i], gain: 0.9, onGrid: true }));
  story.off.forEach((b, i) => add(b, 'click', { gain: 0.8, pan: i % 2 ? 0.2 : -0.2, onGrid: true }));

  // 7) 86~96박: 다시 디제잉. 96박이 그대로 0박
  add(story.home, 'swish', { gain: 1 });
  hook(86, 96, { start: 88 - 8 }); groove(86, 96, 1);
  chord(88, Bm, 0.35, 0.8); chord(90.25, Bm, 0.12, 0.65); chord(92, Bm, 0.35, 0.75); chord(94.25, Bm, 0.12, 0.6);

  // 한 박에 열 개를 넘으면 가장 여린 하이햇부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const hat = here().filter((c) => c.kind === 'hat').sort((x, y) => x.gain - y.gain)[0];
      if (!hat) break;
      sounds.splice(sounds.indexOf(hat), 1);
    }
  }
  return sounds;
}
