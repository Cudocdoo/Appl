// "소리를, 하나 더"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 원리를 귀로 들려준다: 47박까지 음악 밑에 '웅' 하는 소음이 깔려 있다가, 48박부터 사라져 음악이 또렷해진다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.stop), toFrame(story.calm)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 주인공은 두 마디짜리 베이스 한 소절. 1박과 5박을 길게 끌고 바로 뒤를 비운다
const HOOK = [ // [박자, 반음(A에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.5, 1], [1.25, 0, 0.12, 0.6], [1.5, 3, 0.2, 0.8], [2.25, 5, 0.12, 0.65], [2.5, 7, 0.35, 0.95, -2], [3.5, 12, 0.16, 0.85],
  [4, 0, 0.5, 1], [5.25, -2, 0.12, 0.6], [5.5, 0, 0.2, 0.8], [6.25, 3, 0.12, 0.65], [6.5, 5, 0.25, 0.9], [7, 3, 0.2, 0.75], [7.5, -2, 0.3, 0.9],
];
const LIFT = [[0, 0, 0.45, 1], [0.75, 0, 0.12, 0.65], [1.5, 7, 0.2, 0.85], [2, 12, 0.3, 0.95], [2.75, 9, 0.12, 0.65], [3, 7, 0.25, 0.85], [3.5, 9, 0.2, 0.8]]; // 밝은 화음 위의 소절
const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const fromA1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 9) / 12));
const Am = ['A3', 'C4', 'E4', 'B4'], Fmaj = ['A3', 'C4', 'F4', 'G4'], G = ['G3', 'B3', 'D4', 'A4'], C = ['G3', 'C4', 'E4', 'D5'];

const LOW = 1.95, BACK = 1.15;   // 베이스는 앞에, 화음은 한 걸음 뒤에

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const each = (list, kind, options) => list.forEach((b) => add(b, kind, options));
  const quiet = (b) => (b >= s.calm && b < s.suck ? 1 : 0.8);        // 앞을 눌러 두어야 48박이 크게 열린다
  const bass = (b, n, long, gain, slide = 0, bite = 1) => add(b, 'bass', { pitch: fromA1(n), seconds: long * 0.533 * 1.2, gain: gain * LOW * quiet(b), slide, bite });
  const loop = (from, to, list, play) => {
    for (let base = Math.floor(from / 8) * 8; base < to; base += 8) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest);
  };
  const hook = (from, to, gain = 1, { thin = false, bite = 1 } = {}) => loop(from, to, HOOK, (b, n, long, v, slide) => { if (!thin || v >= 0.8) bass(b, n, long, v * gain, slide, bite); });
  // 킥은 베이스가 치는 자리에만 놓는다
  const KICK = [[0, 1], [1.5, 0.75], [2.5, 0.85], [4, 1], [5.5, 0.75], [6.5, 0.85]];
  const HAT = [[0.5, 0.75], [0.75, 0.28], [1.5, 0.65], [2.25, 0.3], [2.75, 0.7], [3.5, 0.6], [4.5, 0.75], [4.75, 0.28], [5.5, 0.65], [6.25, 0.3], [6.75, 0.7], [7.25, 0.3]];
  const groove = (from, to, gain = 1, hat = 0.8) => {
    loop(from, to, KICK, (b, v) => add(b, 'kick', { gain: 0.95 * v * gain * (quiet(b) < 1 ? 0.85 : 1) }));
    loop(from, to, [[1], [3], [5], [7]], (b) => add(b, 'snap', { gain: 1.15 * gain * (quiet(b) < 1 ? 0.88 : 1) }));
    loop(from, to, [[2.75], [5.75], [7.75]], (b) => add(b, 'snap', { gain: 0.15 * gain, pan: -0.2 }));
    if (hat) {
      loop(from, to, HAT, (b, v) => add(b, 'hat', { gain: hat * v, pan: b % 0.5 ? -0.3 : 0.22 }));
      loop(from, to, [[7.5]], (b) => add(b, 'hat', { seconds: 0.14, gain: 0.65 * hat, pan: 0.3 }));
    }
  };
  const chord = (b, pitches, seconds, gain, bright = 1) => add(b, 'chord', { pitches, seconds, gain: BACK * gain, bright });
  const tune = (list, kind, notes, options) => list.forEach((b, i) => add(b, kind, { pitch: notes[i % notes.length], onGrid: true, ...options }));

  // 소음: 70.5박에 스며들어 첫 박을 넘어 47박까지 끊기지 않는다. 36박부터는 두 번째 소리가 겹친다
  const sec = (b) => b * (60 / 112.5);
  add(s.again, 'hum', { pitch: 'A2', seconds: sec(beats - s.again + s.stop), fade: sec(1.5), gain: 0.72, pan: -0.15 });
  add(s.pass, 'hum', { pitch: 'A2', seconds: sec(4), fade: sec(1), bright: 1.4, gain: 0.28, pan: 0.1 });        // 물결이 덮개를 지나갈 때 가까워진다
  add(s.emit, 'hum', { pitch: 'E3', seconds: sec(s.stop - s.emit), fade: sec(8), bright: 1.3, gain: 0.55, pan: 0.35 });

  // 1) 0~4박: 첫 프레임부터 비트
  hook(0, 4, 0.9); groove(0, 4, 0.9, 0.7); chord(0, Am, 0.35, 0.65); chord(2.5, Am, 0.12, 0.55);

  // 2) 4~8박: 헤드폰이 닿고, 작은 구슬이 하이햇 대신 덮개를 두드린다
  hook(4, 12, 0.88); groove(4, 12, 0.85, 0);
  add(4.25, 'swish', { gain: 0.8, onGrid: true }); add(s.land, 'click', { gain: 1.1 }); add(s.land, 'book', { pitch: 'A2', gain: 0.8 });
  s.knocks.forEach((b, i) => { add(b, 'stick', { gain: 0.8, pan: -0.35 }); add(b, 'tick', { pitch: ['E6', 'D6', 'C6', 'A5'][i], gain: 0.8, pan: -0.3 }); add(b + 0.125, 'tick', { pitch: 'E6', gain: 0.4, pan: -0.4, onGrid: true }); });
  // 8~12박: 큰 물결은 그대로 지나간다
  add(s.pass, 'swish', { seconds: 0.5, gain: 0.8, pan: -0.3 }); loop(8, 12, [[0.5], [2.75]], (b) => add(b, 'shake', { gain: 0.6 }));

  // 3) 12~20박: 마이크가 켜지고 듣는다. 기타가 빈자리에서 짧게 답한다
  hook(12, 20, 0.88); groove(12, 20, 0.88, 0.45);
  add(s.mic, 'click', { gain: 0.9, pan: -0.2 });
  tune([s.mic, ...s.hear], 'tap', ['A5', 'E5', 'A5', 'E5', 'A5', 'E5', 'G5', 'E5'], { gain: 0.6, pan: -0.25 });
  tune([13.75, 15.75, 17.75, 19.75], 'guitar', ['E4', 'G4', 'E4', 'D4'], { gain: 0.6, pan: 0.4 });

  // 4) 20~28박: 반 박마다 구슬이 놓이며 가락을 그린다
  hook(20, 28, 0.9); groove(20, 28, 0.9, 0.7);
  const UP = ['A4', 'C5', 'D5', 'E5', 'G5', 'E5', 'D5', 'C5', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'];
  tune(UP.map((_, i) => s.copy + i * 0.5), 'tap', UP, { gain: 0.8, pan: 0.2 });

  // 5) 28~36박: 움츠렸다가 32박에 뒤집힌다. 가락도 거꾸로 내려간다
  hook(28, 36, 0.92); groove(28, 36, 0.92, 0.7);
  add(31.5, 'swish', { seconds: 0.26, gain: 1.1 }); add(s.flip, 'click', { gain: 1.1 }); add(s.flip, 'kick', { gain: 0.6 });
  chord(28, Am, 0.3, 0.6); chord(s.flip, Fmaj, 0.8, 0.85, 1.15); chord(34.5, G, 0.3, 0.7);
  const DOWN = ['C6', 'A5', 'G5', 'E5', 'D5', 'C5', 'A4'];
  tune(DOWN.map((_, i) => s.flip + i * 0.25), 'tap', DOWN, { gain: 0.65, pan: 0.2 });
  add(35.5, 'swish', { gain: 0.9 });

  // 6) 36~44박: 파란 소리가 박자마다 나온다
  hook(36, 44, 0.95); groove(36, 44, 0.95, 0.8);
  add(s.emit, 'air', { gain: 0.7 }); chord(s.emit, Am, 0.5, 0.75); chord(38.5, Am, 0.12, 0.6); chord(40, Fmaj, 0.5, 0.75); chord(42.5, G, 0.3, 0.7);
  tune([s.emit, ...s.pulses], 'key', ['A5', 'E5', 'C6', 'E5', 'A5', 'F5', 'B5', 'G5'], { gain: 0.8, pan: 0.3 });

  // 7) 44~47박: 다가서며 차오른다
  [[44, 0], [44.5, 0], [45, 3], [45.5, 3], [46, 5], [46.25, 5], [46.5, 7], [46.75, 10]].forEach(([b, n], i) => { bass(b, n, 0.22, 0.72 + 0.02 * i, 0, 1.1); add(b, 'kick', { gain: 0.55 + 0.02 * i, onGrid: true }); });
  each(s.near.slice(0, 2), 'click', { gain: 0.9 }); each([45, 46, 46.5], 'snap', { gain: 0.75, onGrid: true });
  add(s.stop, 'swell', { pitches: ['A3', 'E4', 'G4'], seconds: sec(2.5), gain: 0.9 });

  // 8) 48~62박: 소음이 없다. 밝은 화음과 가장 풍성한 비트
  add(s.calm, 'air', { gain: 1 }); add(s.calm, 'glass', { pitch: 'C6', gain: 0.9 });
  for (const [b, c, n, to] of [[48, C, 3, 52], [52, G, -2, 54], [54, Fmaj, -4, 58], [58, G, -2, 62]]) {
    chord(b, c, 1, 1, 1.35); if (b + 2.5 < to) chord(b + 2.5, c, 0.14, 0.75, 1.3);
    for (const [at, up, long, v] of LIFT) if (b + at < to) {
      bass(b + at, n + up, long, 1.08 * v);
      if (v >= 0.85) add(b + at, 'growl', { pitch: fromA1(n + up + 12), seconds: long * 0.533, gain: 0.6 });
    }
  }
  groove(48, 62, 1.05, 1.15);
  s.split.forEach((b) => { add(b, 'glass', { pitch: 'E5', gain: 0.8, pan: -0.5 }); add(b, 'glass', { pitch: 'A5', gain: 0.8, pan: 0.5 }); }); // 두 줄로 갈라지면 두 음
  s.join.forEach((b) => add(b, 'glass', { pitch: 'D6', gain: 0.9 }));                                                                        // 포개지면 한 음

  // 9) 62~72박: 나무늘보가 돌아온다. 마지막 두 박은 베이스와 킥만 남아 처음으로 넘어간다
  add(s.suck, 'swish', { seconds: 0.3, gain: 0.9 }); add(s.home, 'click', { gain: 0.8 });
  hook(62, 72, 0.95); groove(62, 70, 0.92, 0.7); groove(70, 72, 0.9, 0.4);
  chord(s.home, Am, 0.5, 0.75); chord(66.5, Am, 0.14, 0.6); chord(68, Fmaj, 0.5, 0.65);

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
