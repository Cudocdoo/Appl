// "팝콘이 비싼 진짜 이유"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 값이 높이이고, 높이가 음이다: 팝콘이 내려가면 음이 내려가고, 표가 솟으면 음이 솟는다. 팝콘 '톡'과 동전 '짤랑'이 드럼을 거든다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.stop), toFrame(story.up)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 주인공은 두 마디짜리 베이스 한 소절. 1박을 짧게 두 번 치고 한 옥타브 위로 튀었다가 걸어 내려온다
const HOOK = [ // [박자, 반음(D에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.4, 1], [0.75, 0, 0.12, 0.7], [1.5, 12, 0.18, 0.9], [2.25, 10, 0.12, 0.6], [2.75, 7, 0.3, 0.95, -2], [3.5, 3, 0.2, 0.8],
  [4, 0, 0.4, 1], [4.75, 0, 0.12, 0.7], [5.5, 5, 0.2, 0.85], [6.25, 6, 0.1, 0.6], [6.5, 7, 0.3, 0.95], [7.25, 3, 0.12, 0.65], [7.5, -2, 0.3, 0.9],
];
const LIFT = [[0, 0, 0.4, 1], [0.75, 0, 0.12, 0.7], [1.5, 12, 0.2, 0.9], [2, 7, 0.25, 0.85], [2.75, 9, 0.15, 0.75], [3, 12, 0.3, 0.95], [3.75, 7, 0.12, 0.65]]; // 밝은 화음 위의 소절
const NAMES = ['D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#'];
const fromD2 = (n) => NAMES[((n % 12) + 12) % 12] + (2 + Math.floor((n + 2) / 12));   // 옥타브 숫자는 C에서 바뀐다
const Dm = ['A3', 'C4', 'F4', 'E5'], Bb = ['A#3', 'D4', 'F4', 'A4'], C = ['G3', 'C4', 'E4', 'D5'], F = ['A3', 'C4', 'F4', 'G4'], Gm = ['A#3', 'D4', 'G4', 'A4'];
const LOW = 1.9, BACK = 1.1;      // 베이스는 앞에, 화음은 한 걸음 뒤에

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const wide = (b) => b >= s.up && b < s.clear;
  const quiet = (b) => (wide(b) ? 1 : 0.74);                     // 앞을 눌러 두어야 48박이 크게 열린다
  const bass = (b, n, long, gain, slide = 0) => add(b, 'bass', { pitch: fromD2(n), seconds: long * 0.533 * 1.2, gain: gain * LOW * quiet(b), slide, onGrid: true });
  const loop = (from, to, list, play) => {
    for (let base = Math.floor(from / 8) * 8; base < to; base += 8) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest);
  };
  const hook = (from, to, gain = 1) => loop(from, to, HOOK, (b, n, long, v, slide) => bass(b, n, long, v * gain, slide));
  const KICK = [[0, 1], [0.75, 0.6], [2.75, 0.85], [4, 1], [5.5, 0.75], [6.5, 0.85]];                       // 킥은 베이스가 치는 자리에만
  const HAT = [[0.5, 0.75], [1.25, 0.28], [1.5, 0.6], [2.5, 0.7], [3.25, 0.3], [3.5, 0.65], [4.5, 0.75], [5.25, 0.28], [5.75, 0.5], [6.75, 0.6], [7.5, 0.7]];
  const groove = (from, to, gain = 1, hat = 0.8) => {
    loop(from, to, KICK, (b, v) => add(b, 'kick', { gain: 0.95 * v * gain * (wide(b) ? 1 : 0.85), onGrid: true }));
    loop(from, to, [[1], [3], [5], [7]], (b) => add(b, 'snap', { gain: 1.12 * gain * (wide(b) ? 1 : 0.88) }));
    loop(from, to, [[3.75], [6.25]], (b) => add(b, 'snap', { gain: 0.15 * gain, pan: -0.2 }));
    if (hat) loop(from, to, HAT, (b, v) => add(b, 'hat', { gain: hat * v, pan: b % 0.5 ? -0.3 : 0.22 }));
  };
  const chord = (b, pitches, seconds, gain, bright = 1) => add(b, 'chord', { pitches, seconds, gain: BACK * gain, bright });
  const tune = (list, kind, notes, options) => list.forEach((b, i) => add(b, kind, { pitch: notes[i % notes.length], onGrid: true, ...options }));
  const popping = (from, to, gain, pan = -0.25) => loop(from, to, [[0.5, 'D5'], [0.75, 'F5'], [1.75, 'D5'], [2.5, 'A5'], [3.25, 'F5'], [3.5, 'D5'], [4.5, 'D5'], [4.75, 'G5'], [5.75, 'F5'], [6.75, 'D5'], [7.5, 'A5']],
    (b, pitch) => add(b, 'pop', { pitch, gain: gain * (b % 0.5 ? 0.7 : 1), pan }));

  // 1) 0~4박: 첫 프레임부터 비트. 동전이 낄 때마다 음이 한 칸 오른다
  hook(0, 4, 0.92); groove(0, 4, 0.9, 0.6); chord(0, Dm, 0.35, 0.65); chord(2.75, Dm, 0.12, 0.55);
  tune([71.5, 0, 1, 2, 3], 'coin', ['C6', 'D6', 'F6', 'G6', 'A6'], { gain: 0.85, pan: 0.3 });

  // 2) 4~8박: 시소. 하이햇 대신 팝콘이 튄다
  hook(4, 8, 0.9); groove(4, 8, 0.88, 0); popping(4, 8, 0.75);
  add(4.25, 'swish', { gain: 0.7, onGrid: true }); add(s.land, 'click', { gain: 0.9 }); add(s.seat, 'loaf', { pitch: 'A2', gain: 0.8, pan: -0.3 });
  add(s.weigh, 'book', { pitch: 'D3', gain: 1, pan: 0.2 }); chord(s.weigh, Gm, 0.3, 0.65);

  // 3) 8~12박: 베이스만 남아 귀를 모은다
  hook(8, 12, 0.95); loop(8, 12, [[0, 0.8], [2.75, 0.7]], (b, v) => add(b, 'kick', { gain: 0.8 * v, onGrid: true })); add(9, 'snap', { gain: 0.8 }); add(11, 'snap', { gain: 0.9 });
  add(8.5, 'swish', { gain: 0.6 }); add(s.front, 'paper', { pitch: 'A4', gain: 0.9 });

  // 4) 12~20박: 표가 동전이 되고 갈라진다. 떠나는 동전마다 한 음
  hook(12, 20, 0.88); groove(12, 20, 0.88, 0.55);
  tune([12, 12.25, 12.5], 'coin', ['D6', 'F6', 'A6'], { gain: 0.65 });
  add(s.split, 'chop', { gain: 0.9 }); chord(s.split, Bb, 0.4, 0.65);
  tune(s.part, 'coin', ['A5', 'C6', 'D6'], { gain: 0.8, pan: 0.45 }); chord(18.75, C, 0.12, 0.55);
  add(19.5, 'swish', { gain: 0.6, pan: -0.3 });

  // 5) 20~28박: 두 더미가 왼쪽과 오른쪽에서 다른 음으로 주고받는다
  hook(20, 28, 0.9); groove(20, 28, 0.9, 0.7);
  tune([20, 20.125, 20.25], 'coin', ['D5', 'F5', 'A5'], { gain: 0.65, pan: -0.55 }); tune([22, 22.125, 22.25], 'coin', ['G5', 'A5', 'C6'], { gain: 0.65, pan: 0.55 });
  s.bounce.forEach((b, i) => add(b, 'coin', { pitch: i % 2 ? 'C6' : 'F5', gain: 0.8, pan: i % 2 ? 0.55 : -0.55 }));
  tune([24.75, 25.75, 26.75], 'guitar', ['A4', 'G4', 'F4'], { gain: 0.5, pan: 0.2 });

  // 6) 28~36박: 팝콘이 튀고, 하나하나 동전이 되어 왼쪽에 쌓이며 음이 오른다
  hook(28, 36, 0.92); groove(28, 36, 0.92, 0); popping(28.5, 36, 0.7, 0);
  add(s.pop, 'loaf', { pitch: 'A2', gain: 1 }); chord(s.pop, Dm, 0.4, 0.7); chord(30.75, Bb, 0.14, 0.6); chord(32, Bb, 0.6, 0.7); chord(34.5, C, 0.3, 0.7);
  tune(s.pops, 'coin', ['D5', 'F5', 'G5', 'A5', 'C6', 'D6'], { gain: 0.85, pan: -0.5 });

  // 7) 36~44박: 값을 한 칸씩 내리면 음도 한 칸씩 내려간다
  hook(36, 40, 0.92); groove(36, 40, 0.92, 0.7); add(s.back, 'click', { gain: 0.9 }); add(s.weigh2, 'book', { pitch: 'D3', gain: 0.9 }); chord(38.5, Dm, 0.14, 0.6);
  [[40, 12], [41, 10], [42, 7], [43, 5]].forEach(([b, n], i) => {
    bass(b, n, 0.35, 0.9); bass(b + 0.75, n, 0.12, 0.6);
    add(b, 'kick', { gain: 0.8 }); add(b, 'tap', { pitch: ['A5', 'G5', 'F5', 'D5'][i], gain: 1, pan: -0.3 }); add(b + 0.5, 'hat', { gain: 0.55 });
    if (i % 2) add(b, 'snap', { gain: 0.95 });
  });

  // 8) 44~47박: 차오른다. 표 쪽이 들썩일 때마다 한 음 위로
  [[44, 0], [44.5, 0], [45, 3], [45.5, 3], [46, 5], [46.25, 5], [46.5, 7], [46.75, 10]].forEach(([b, n], i) => { bass(b, n, 0.22, 0.56 + 0.02 * i); add(b, 'kick', { gain: 0.42 + 0.02 * i, onGrid: true }); });
  tune(s.twitch, 'tap', ['A4', 'C5', 'E5'], { gain: 0.9, pan: 0.35 }); add(45, 'snap', { gain: 0.75 }); add(46.5, 'snap', { gain: 0.75 });
  add(s.stop, 'swell', { pitches: ['A3', 'C4', 'G4'], seconds: 1.3, gain: 0.9 });

  // 9) 48~64박: 표가 솟는다. 밝은 화음과 가장 풍성한 비트
  add(s.up, 'air', { gain: 1 });
  tune([48.25, 48.5, 48.75], 'tap', ['A5', 'C6', 'F6'], { gain: 0.75, pan: 0.3 }); add(s.fall, 'paper', { pitch: 'C5', gain: 1, pan: 0.3 });
  for (const [b, c, n, to] of [[48, F, 3, 52], [52, C, -2, 54], [54, Bb, -4, 58], [58, C, -2, 60], [60, F, 3, 63.5]]) {
    chord(b, c, 0.9, 1, 1.3); if (b + 2.75 < to) chord(b + 2.75, c, 0.14, 0.7, 1.25);
    for (const [at, up, long, v] of LIFT) if (b + at < to) {
      bass(b + at, n + up, long, 1.05 * v);
      if (v >= 0.9) add(b + at, 'growl', { pitch: fromD2(n + up + 12), seconds: long * 0.533, gain: 0.55 });
    }
  }
  groove(48, 63.5, 1.05, 1.1);
  tune(s.pay, 'coin', ['F5', 'A5', 'C6'], { gain: 0.95, pan: -0.35 });        // 팝콘 쪽에 낸 돈이
  tune(s.give, 'coin', ['C6', 'D6', 'F6'], { gain: 1, pan: 0.4 });            // 표 쪽으로 건너간다

  // 10) 64~72박: 나무늘보. 베이스와 킥은 이어진다
  add(s.clear, 'swish', { gain: 0.7 }); add(s.home, 'click', { gain: 0.7 }); add(s.home, 'paper', { pitch: 'A4', gain: 0.8, pan: 0.3 });
  hook(64, 72, 0.95); groove(64, 72, 0.9, 0.5); chord(s.home, Dm, 0.4, 0.7); chord(66, Gm, 0.35, 0.6);
  add(s.again, 'loaf', { pitch: 'A2', gain: 0.9, pan: 0.3 });

  for (const c of sounds) if (c.kind === 'coin' || c.kind === 'pop') c.gain *= 1.35;    // 물체 소리가 베이스에 묻히지 않게

  // 한 박에 열 개를 넘으면 가장 여린 하이햇부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const hat = here().filter((c) => c.kind === 'hat').sort((x, y) => x.gain - y.gain)[0];
      if (!hat) { console.log(`${b}박 소리 ${here().length}개`); break; }
      sounds.splice(sounds.indexOf(hat), 1);
    }
  }
  return sounds;
}
