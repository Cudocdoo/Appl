// "운동할 나"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 발소리가 킥이고, 갈 때마다 동전 소리가 한 음씩 오른다. 아홉 음 가운데 다섯이 "네 번."에서 거꾸로 쏟아진다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.stop), toFrame(story.four)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 베이스 소절 두 마디 (E2에서 몇 반음 위인지): [박, 음, 길이, 세기, 미끄러짐]. 발 굴리듯 앞으로 달려간다
const HOOK = [
  [0, 0, 0.35, 1], [0.75, 0, 0.12, 0.65], [1.25, 3, 0.12, 0.7], [1.5, 5, 0.28, 0.9], [2.5, 7, 0.3, 0.95, -2], [3.25, 10, 0.12, 0.75], [3.5, 7, 0.25, 0.85],
  [4, 0, 0.35, 1], [4.75, 0, 0.12, 0.65], [5.25, 3, 0.12, 0.7], [5.5, 5, 0.28, 0.9], [6.5, 3, 0.22, 0.9], [7.25, -2, 0.12, 0.7], [7.5, -2, 0.3, 0.9],
];
const LIFT = [[0, 0, 0.35, 1], [0.75, 0, 0.12, 0.65], [1.25, 7, 0.12, 0.7], [1.5, 12, 0.25, 0.95], [2.5, 9, 0.22, 0.85], [3, 7, 0.2, 0.85], [3.5, 12, 0.25, 0.9]]; // 밝은 화음 위의 소절
const NAMES = ['E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#'];
const fromE2 = (n) => NAMES[((n % 12) + 12) % 12] + (2 + Math.floor((n + 4) / 12));   // 옥타브 숫자는 C에서 바뀐다
const Em = ['G3', 'B3', 'D4', 'F#4'], C = ['G3', 'C4', 'E4', 'B4'], D = ['A3', 'D4', 'F#4', 'E5'], G = ['G3', 'B3', 'D4', 'A4'];
const VISIT = ['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6'];                 // 한 번 갈 때마다 한 음
const LOW = 1.9, BACK = 1.1;      // 베이스는 앞에, 화음은 한 걸음 뒤에

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const wide = (b) => b >= s.four && b < s.home;
  const quiet = (b) => (wide(b) ? 1 : 0.74);                     // 앞을 눌러 두어야 44박이 크게 열린다
  const bass = (b, n, long, gain, slide = 0) => add(b, 'bass', { pitch: fromE2(n), seconds: long * 0.533 * 1.2, gain: gain * LOW * quiet(b), slide, onGrid: true });
  const loop = (from, to, list, play) => {
    for (let base = Math.floor(from / 8) * 8; base < to; base += 8) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest);
  };
  const hook = (from, to, gain = 1) => loop(from, to, HOOK, (b, n, long, v, slide) => bass(b, n, long, v * gain, slide));
  const KICK = [[0, 1], [0.75, 0.55], [2.5, 0.85], [4, 1], [5.5, 0.75], [6.5, 0.8]];                        // 킥은 베이스가 치는 자리에만
  const HAT = [[0.5, 0.75], [1.25, 0.28], [1.5, 0.6], [2.25, 0.3], [2.5, 0.7], [3.5, 0.65], [4.5, 0.75], [5.25, 0.28], [5.5, 0.55], [6.5, 0.65], [6.75, 0.3], [7.5, 0.7]];
  const groove = (from, to, gain = 1, hat = 0.8) => {
    loop(from, to, KICK, (b, v) => add(b, 'kick', { gain: 0.95 * v * gain * (wide(b) ? 1 : 0.85), onGrid: true }));
    loop(from, to, [[1], [3], [5], [7]], (b) => add(b, 'snap', { gain: 1.12 * gain * (wide(b) ? 1 : 0.88) }));
    loop(from, to, [[3.75], [6.25]], (b) => add(b, 'snap', { gain: 0.15 * gain, pan: -0.2 }));
    if (hat) loop(from, to, HAT, (b, v) => add(b, 'hat', { gain: hat * v, pan: b % 0.5 ? -0.3 : 0.22 }));
  };
  const chord = (b, pitches, seconds, gain, bright = 1) => add(b, 'chord', { pitches, seconds, gain: BACK * gain, bright });
  const tune = (list, kind, notes, options) => list.forEach((b, i) => add(b, kind, { pitch: notes[i % notes.length], onGrid: true, ...options }));
  const belt = (from, to, gain, pan = 0.3) => { for (let b = from; b < to; b += 0.5) add(b, 'belt', { gain: gain * (b % 1 ? 1 : 0.6), pan }); };
  // 밝은 화음 네 개 위를 달린다: [시작, 화음, 베이스 자리, 끝]
  const lift = (parts, gain, answer) => {
    for (const [b, c, n, to] of parts) {
      chord(b, c, 0.9, gain, 1.3); if (b + 2.5 < to) chord(b + 2.5, c, 0.14, 0.7 * gain, 1.25);
      for (const [at, up, long, v] of LIFT) if (b + at < to && b + at !== s.four + 0.75) {      // 쏟아지는 동전에 자리를 비켜 준다
        bass(b + at, n + up, long, 1.05 * v * gain);
        if (answer && v >= 0.9) add(b + at, 'growl', { pitch: fromE2(n + up + 12), seconds: long * 0.533, gain: 0.55 * gain });
      }
    }
  };

  // 1) 0~4박: 첫 프레임부터 비트. 아무도 없는 벨트가 셰이커를 대신한다
  hook(0, 4, 0.92); groove(0, 4, 0.9, 0.35); belt(0, 4, 0.9); chord(0, Em, 0.35, 0.65); chord(2.5, Em, 0.12, 0.55);

  // 2) 4~12박: 동전 일곱 닢이 낮은 음부터 쌓인다
  hook(4, 12, 0.9); groove(4, 12, 0.88, 0.6); add(4.25, 'swish', { gain: 0.6, onGrid: true });
  tune(s.fee, 'coin', ['E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5'], { gain: 0.9, pan: -0.3 });
  chord(8, C, 0.4, 0.65); add(s.bop, 'book', { pitch: 'E3', gain: 0.8, pan: -0.3 }); chord(10.5, D, 0.14, 0.55);

  // 3) 12~16박: 베이스만 남아 귀를 모은다. 운동화가 '쿵' 디딘다
  hook(12, 16, 0.95); add(12, 'kick', { gain: 0.75 }); add(13, 'snap', { gain: 0.75 }); add(15, 'snap', { gain: 0.9 });
  add(s.step, 'step', { gain: 1.7, pan: 0.25 }); add(s.step, 'kick', { gain: 0.7 }); add(s.step, 'coin', { pitch: VISIT[0], gain: 1, pan: 0.2 });

  // 4) 16~26박: 발소리가 킥이 되고, 디딜 때마다 한 음 오른다
  hook(16, 26, 0.9); groove(16, 26, 0.88, 0.6);
  s.steps.forEach((b, i) => { add(b, 'step', { gain: 1.6, pan: 0.3 }); add(b, 'coin', { pitch: VISIT[i + 1], gain: 0.95, pan: 0.2 }); if (b % 2) add(b, 'kick', { gain: 0.6 }); });
  chord(16, Em, 0.4, 0.6); chord(20, C, 0.4, 0.65); chord(24, D, 0.5, 0.7);

  // 5) 26~32박: "이득!" 화음이 밝게 들어온다
  hook(26, 28, 0.9); groove(26, 32, 0.95, 0.75);
  [[28, G, 3, 32]].forEach(([b, c, n, to]) => { chord(b, c, 0.8, 0.85, 1.2); chord(30.5, c, 0.14, 0.65, 1.2); for (const [at, up, long, v] of LIFT) if (b + at < to) bass(b + at, n + up, long, v * 0.95); });
  add(s.gain, 'chop', { gain: 0.9 }); add(s.gain, 'step', { gain: 1, pan: 0.3 }); tune(s.over, 'coin', ['A6', 'B6'], { gain: 1, pan: 0.2 });

  // 6) 32~36박: "그런데," 화음과 하이햇이 빠지고 발소리가 멀어진다
  hook(32, 36, 0.92); loop(32, 36, [[0, 0.8], [2.5, 0.7]], (b, v) => add(b, 'kick', { gain: 0.8 * v })); add(33, 'snap', { gain: 0.8 }); add(35, 'snap', { gain: 0.85 });
  tune([32.5, 33, 33.5], 'step', ['B2', 'B2', 'B2'], { pan: 0.55 }); sounds.slice(-3).forEach((c, i) => { c.gain = 0.6 - 0.18 * i; });

  // 7) 36~43박: 탑이 흔들리며 차오른다. 박자마다 동전이 달그락거린다
  hook(36, 40, 0.88);
  for (let b = 36; b < 40; b++) { add(b, 'kick', { gain: 0.7 }); add(b + 0.5, 'hat', { gain: 0.5 }); if (b % 2) add(b, 'snap', { gain: 0.8 }); }
  [[40, 0], [40.5, 0], [41, 3], [41.5, 3], [42, 5], [42.25, 5], [42.5, 7], [42.75, 10]].forEach(([b, n], i) => { bass(b, n, 0.22, 0.6 + 0.02 * i); add(b, 'kick', { gain: 0.44 + 0.02 * i, onGrid: true }); });
  tune([37, 38, 39, 40, 41, 42], 'coin', ['D6', 'E6', 'D6', 'E6', 'G6', 'A6'], { gain: 0.6, pan: 0.25 }); add(41, 'snap', { gain: 0.75 }); add(42.5, 'snap', { gain: 0.75 });
  add(s.stop, 'swell', { pitches: ['B3', 'D4', 'A4'], seconds: 1.3, gain: 0.9 });

  // 8) 44~58박: "네 번." 다섯 닢이 바닥에 닿는 순간마다 음이 거꾸로 쏟아진다
  add(s.four, 'air', { gain: 1 });
  tune([9, 11, 12, 14, 15].map((n) => s.four + n / 16), 'coin', ['B6', 'A6', 'G6', 'E6', 'D6'], { gain: 1.35, pan: 0.45 });
  tune([24, 26, 28, 30].map((n) => s.four + n / 16), 'coin', ['B5', 'A5', 'G5', 'D5'], { gain: 0.5, pan: 0.6 });
  lift([[44, G, 3, 48], [48, D, -2, 50], [50, C, -4, 54], [54, D, -2, 58]], 1, true); groove(44, 58, 1.05, 1.05);
  add(s.line, 'chop', { gain: 0.9 });
  s.extra.forEach((b, i) => { add(b, 'coin', { pitch: ['G5', 'B5', 'D6'][i], gain: 1.1, pan: -0.45 }); add(b, 'snap', { gain: b % 2 ? 0.2 : 0.95 }); });

  // 9) 58~62박: 악기가 줄고 베이스가 앞에 나온다. 세 닢이 러닝머신에 얹힌다
  hook(58, 62, 0.85); add(58, 'kick', { gain: 0.8 }); add(60, 'kick', { gain: 0.85 }); add(59, 'snap', { gain: 0.8 }); add(61, 'snap', { gain: 0.95 });
  add(58.25, 'swish', { gain: 0.6, pan: -0.3 }); add(s.machine, 'book', { pitch: 'E3', gain: 0.9 });
  tune([59.4375, 59.625, 59.8125], 'coin', ['E5', 'G5', 'B5'], { gain: 1.2 }); chord(60, C, 0.7, 0.65);

  // 10) 62~68박: 운동할 나. 운동화가 반 박마다 디디며 가장 신나게 달린다
  add(s.run, 'air', { gain: 0.8 }); add(s.run, 'glass', { pitch: 'D6', gain: 0.9 });
  lift([[62, G, 3, 66], [66, D, -2, 67.5]], 1, true); groove(62, 67.5, 1, 0.8);
  for (let b = 62; b < 67.5; b += 0.5) add(b, 'step', { gain: b % 1 ? 0.75 : 1, pan: b % 1 ? 0.2 : -0.2, pitch: b % 1 ? 'D3' : 'B2' });
  belt(63, 67.5, 0.6, 0);

  // 11) 68~76박: 나무늘보. 베이스와 킥은 이어지고, 끝에 벨트가 돌아온다
  add(67.75, 'swish', { gain: 0.6 }); hook(68, 76, 0.95); groove(68, 76, 0.9, 0.45); chord(68, Em, 0.4, 0.7); chord(70, C, 0.35, 0.6);
  add(s.home + 4 / 16, 'coin', { pitch: 'E6', gain: 1.3, pan: 0.3, onGrid: true });     // 한 닢이 떨어진다
  add(s.again, 'book', { pitch: 'E3', gain: 0.8, pan: 0.3 }); belt(75, 76, 0.9);

  for (const c of sounds) if (c.kind === 'coin') c.gain *= 1.35;    // 물체 소리가 베이스에 묻히지 않게

  // 한 박에 열 개를 넘으면 가장 여린 하이햇부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const hat = here().filter((c) => c.kind === 'hat').sort((x, y) => x.gain - y.gain)[0];
      if (!hat) { console.log(`${b}박 소리 ${here().length}개: ${here().map((c) => c.kind).join(' ')}`); break; }
      sounds.splice(sounds.indexOf(hat), 1);
    }
  }
  return sounds;
}
