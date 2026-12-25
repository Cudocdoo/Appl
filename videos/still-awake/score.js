// "왜 아직 안 잘까?"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(35), toFrame(36)], [toFrame(69.25), toFrame(70)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 주인공은 두 마디짜리 베이스 한 소절
const HOOK = [ // [박자, 반음(B에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.3, 1], [0.75, 0, 0.12, 0.6], [1, 12, 0.14, 0.8], [1.5, 3, 0.2, 0.8], [2, 5, 0.25, 0.9], [2.75, 7, 0.12, 0.65], [3, 10, 0.3, 0.9, -2], [3.5, 7, 0.2, 0.75],
  [4, 0, 0.3, 1], [4.75, 0, 0.12, 0.6], [5, 12, 0.14, 0.8], [5.5, 10, 0.2, 0.85], [6, 7, 0.25, 0.9], [6.5, 5, 0.3, 0.9, -1], [7.25, 3, 0.12, 0.6], [7.5, -2, 0.3, 0.85],
];
const NAMES = ['B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#'];
const fromB1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 11) / 12));
const Bm = ['A3', 'D4', 'F#4', 'C#5'], G = ['G3', 'B3', 'D4', 'A4'], A = ['A3', 'C#4', 'E4', 'B4'], D = ['F#3', 'A3', 'D4', 'E4'];

const LOW = 1.9;   // 베이스를 앞세우는 크기. 대신 화음과 하이햇은 한 걸음 물러난다
const BACK = 0.8;

function makeSounds({ story, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 20 } : {}), ...options, gain });
  const each = (list, kind, options) => list.forEach((b) => add(b, kind, options));
  const range = (from, to, step = 1) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + i * step);
  const bass = (b, n, long, gain, slide = 0, bite = 1) => add(b, 'bass', { pitch: fromB1(n), seconds: long * 0.533 * 1.2, gain: gain * LOW, slide, bite });
  // 소절을 되풀이한다. thin이면 강한 음만 남긴다
  const hook = (from, to, { gain = 1, bite = 1, thin = false, start = from } = {}) => {
    for (let base = start; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK)
      if (base + b >= from && base + b < to && (!thin || v >= 0.8)) bass(base + b, n, long, v * gain, slide, bite);
  };
  // 비트 한 소절도 두 마디(8박)다. 킥은 베이스가 치는 자리에만 놓아 둘이 한 몸처럼 움직인다
  const KICK = [[0, 1], [1.5, 0.75], [2.75, 0.6], [4, 1], [4.75, 0.6], [6.5, 0.85]];
  const GHOST = [2.25, 5.75, 7.75];                                 // 들릴 듯 말 듯한 박수. 사람이 치는 듯한 흔들림이 생긴다
  const loop = (from, to, list, play) => {
    for (let base = from + (from % 2) - 8; base < to; base += 8) for (const [b, v] of list) if (base + b >= from && base + b < to) play(base + b, v);
  };
  const HAT = [[0.5, 0.75], [0.75, 0.28], [1.5, 0.7], [2.25, 0.25], [2.5, 0.75], [3.25, 0.3], [4.5, 0.75], [4.75, 0.28], [5.5, 0.7], [6.25, 0.3], [6.5, 0.75], [6.75, 0.4], [7.25, 0.3]];
  const hats = (from, to, gain) => {
    loop(from, to, HAT, (b, v) => add(b, 'hat', { gain: gain * v, pan: b % 0.5 ? -0.3 : 0.22 }));
    loop(from, to, [[3.5, 0.6], [7.5, 0.7]], (b, v) => add(b, 'hat', { seconds: 0.14, gain: gain * v, pan: 0.3 })); // 마디 끝에서 '치이' 하고 열린다
  };
  const groove = (from, to, gain = 1, hat = 0.8) => {
    if (from % 2) add(from, 'snap', { gain: 0.9 * gain });
    loop(from, to, KICK, (b, v) => add(b, 'kick', { gain: 0.82 * v * gain }));
    loop(from + (from % 2), to, [[1, 1], [3, 1], [5, 1], [7, 1]], (b) => add(b, 'snap', { gain: 0.9 * gain }));
    loop(from, to, GHOST.map((b) => [b, 0.16]), (b, v) => add(b, 'snap', { gain: v * gain, pan: -0.2 }));
    if (hat) hats(from, to, hat);
  };
  const chord = (b, pitches, seconds, gain, bright = 1) => add(b, 'chord', { pitches, seconds, gain: BACK * gain, bright });

  // 1) 0~4박: 첫 프레임부터 바로 디제잉. 새벽 1시 58분
  hook(0, 4); groove(0, 4);
  chord(0, Bm, 0.35, 0.8); chord(2.25, Bm, 0.12, 0.65);
  // 4~7박: 시간이 되감긴다. 판 긁는 소리 없이 베이스가 한 계단씩 내려간다
  groove(4, 7, 1, 0.6);
  [[4, 12], [4.5, 10], [4.75, 10], [5, 7], [5.5, 5], [5.75, 5], [6, 3, -2], [6.5, -2]].forEach(([b, n, slide = 0]) => bass(b, n, 0.24, 0.95, slide));
  range(4, 6, 0.25).forEach((b, i) => add(b, 'tick', { pitch: ['B5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'A4', 'F#4'][i], gain: 0.6, onGrid: true }));
  chord(6, G, 0.4, 0.7); add(6.5, 'swish', { gain: 0.8 });

  // 2) 7~14박: 이불 속
  add(story.bed, 'book', { pitch: 'B2', gain: 0.9 });
  hook(8, 14, { gain: 0.95 }); groove(7, 14, 0.8, 0.5);
  add(story.lampOff, 'click', { gain: 1.1, pan: -0.4 }); chord(9, A, 0.4, 0.6);
  add(story.glow, 'tap', { pitch: 'F#5', gain: 0.9 }); add(story.glow + 0.25, 'tap', { pitch: 'B5', gain: 0.8 });
  add(story.rise, 'swish', { gain: 0.9 }); add(story.alarm, 'click', { gain: 1 }); add(story.alarm, 'tap', { pitch: 'D6', gain: 0.8 });

  // 3) 14~34박: 넘길 때마다 슥. 점점 촘촘해진다
  hook(14, 26, { gain: 0.95, start: 8 }); groove(14, 26, 0.95);
  hook(26, 34, { gain: 1, thin: true, bite: 1.2 }); hats(26, 34, 1); each([27, 29, 31, 33], 'snap', { gain: 0.95 }); add(26, 'kick', { gain: 1 });
  story.swipes.forEach((b, i) => { add(b, 'swish', { seconds: 0.14, gain: 1.1, pan: 0.2 }); add(b, 'tap', { pitch: ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'][i], gain: 0.85 }); });
  for (const [b, c] of [[14, Bm], [18, G], [22, A], [26, G], [30, A]]) { chord(b, c, 0.3, 0.7); chord(b + 2.25, c, 0.12, 0.55); }
  story.hearts.forEach((b, i) => add(b, 'kick', { gain: 1 - 0.1 * (i % 3), onGrid: true }));

  // 4) 34~41박: 시계가 1시 58분. 베이스가 낮게 떨어지고 심장만 두근
  bass(story.stop, -4, 0.7, 1, 5, 0.8); add(story.stop, 'book', { pitch: 'B2', gain: 1 });
  each(story.toss, 'tick', { pitch: 'A5', gain: 0.8, pan: 0.3 });
  story.toss.forEach((b) => { add(b, 'kick', { gain: 0.8 }); add(b + 0.25, 'kick', { gain: 0.5 }); });
  bass(36, -4, 0.9, 0.85, 0, 0.7); bass(38, -2, 0.9, 0.9, 0, 0.7); bass(40, -2, 0.5, 0.85, 0, 0.7);

  // 5) 41~55박: 회색 하루가 쌓이고, 48박에 노란 조각이 켜진다
  chord(41, G, 1, 0.7); chord(44, A, 1.1, 0.75);
  groove(41, 47, 0.75, 0.55); add(47, 'snap', { gain: 0.8 });   // 47박 뒤를 비워 48박이 크게 열린다
  [[41, -4], [42.5, -4], [43, 3], [44, -2], [45.5, -2], [46, 5], [47, 7]].forEach(([b, n]) => bass(b, n, 0.35, 0.85, 0, 0.8));
  story.tiles.forEach((b, i) => (i < 15 ? add(b, 'stick', { gain: 0.55, pan: -0.4 + 0.05 * i, onGrid: true })
    : add(b, 'glass', { pitch: ['F#5', 'A5', 'B5', 'D6'][i - 15], gain: 0.9, pan: 0.3, onGrid: true })));
  add(48, 'air', { gain: 1 });
  for (const [b, c, n] of [[48, D, 3], [52, G, -4]]) {
    chord(b, c, 1.1, 0.95, 1.3); if (b < 52) chord(b + 2.25, c, 0.13, 0.7, 1.3);
    for (const [at, up, long] of [[0, 0, 0.4], [0.75, 0, 0.12], [1.5, 7, 0.2], [2, 12, 0.3], [3, 7, 0.25], [3.5, 5, 0.2]]) if (b + at < 55) {
      bass(b + at, n + up, long, 1);
      if (at % 1 === 0 || at === 1.5) add(b + at, 'growl', { pitch: fromB1(n + up + 12), seconds: long * 0.533, gain: 0.55 }); // 답이 나오는 곳에서만 윗베이스를 겹친다
    }
  }
  groove(48, 55, 1, 0.9);
  story.dance.forEach((b, i) => add(b, 'tap', { pitch: ['F#5', 'A5', 'B5', 'D6'][i % 4], gain: 0.6, pan: 0.3, onGrid: true }));

  // 6) 55~72박: 창문마다 한 음씩. 69박에 꺼졌다가 70박에 다시 켜진다
  add(story.build, 'swish', { gain: 0.8 }); add(story.build + 0.5, 'book', { pitch: 'D3', gain: 0.9 });
  hook(56, 69, { gain: 0.9 }); groove(55, 64, 0.9, 0.7); groove(64, 69, 0.7, 0.45);
  for (const [b, c] of [[57, Bm], [60, G], [64, D], [67, A]]) chord(b, c, 0.6, 0.75, 1.15);
  story.lights.forEach((b, i) => add(b, 'glass', { pitch: ['A5', 'B5', 'D6'][i], gain: 0.9, onGrid: true }));
  story.off.forEach((b, i) => add(b, 'click', { gain: 0.8, pan: i % 2 ? 0.2 : -0.2, onGrid: true }));
  add(story.sleep, 'click', { gain: 1.1 });
  add(story.back, 'tap', { pitch: 'F#5', gain: 1 }); add(story.back + 0.25, 'tap', { pitch: 'B5', gain: 0.95 }); // 휴대폰이 켜질 때와 같은 소리
  each([70.5, 71.5], 'kick', { gain: 0.9 }); add(71, 'snap', { gain: 0.9 }); bass(70.5, 0, 0.3, 0.9); bass(71, 3, 0.2, 0.8); bass(71.5, 5, 0.3, 0.9);

  // 7) 72~80박: 다시 디제잉. 다음 날 밤도 시계는 1시 58분으로
  add(story.home, 'swish', { gain: 1 });
  hook(72, 80); groove(72, 80, 1);
  range(73, 76, 0.5).forEach((b, i) => add(b, 'tick', { pitch: ['F#4', 'A4', 'B4', 'D5', 'E5', 'F#5'][i], gain: 0.6, onGrid: true }));
  chord(72, Bm, 0.35, 0.8); chord(74.25, Bm, 0.12, 0.65); chord(76, Bm, 0.35, 0.8); chord(78.25, Bm, 0.12, 0.6);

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
