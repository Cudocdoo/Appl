// "벌금" 편의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 발소리가 마음이다: 미안할 때는 1/4박마다 뛰고, 돈으로 치르면 한 박에 한 걸음 걷는다. 그동안 베이스는 느려지지 않는다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 베이스 소절 두 마디 (A1에서 몇 반음 위인지): [박, 음, 길이, 세기, 미끄러짐]. 첫 박을 치고 능청스럽게 쉬었다가 엇박으로 걸어 내려온다
const HOOK = [
  [0, 0, 0.45, 1], [1.5, 12, 0.14, 0.85], [1.75, 10, 0.12, 0.6], [2.25, 7, 0.14, 0.75], [2.5, 5, 0.3, 0.95], [3.5, 3, 0.25, 0.85],
  [4, 0, 0.45, 1], [5.5, 7, 0.14, 0.85], [5.75, 5, 0.12, 0.6], [6.5, 3, 0.3, 0.95, 2], [7.25, -2, 0.12, 0.7], [7.5, -2, 0.28, 0.9],
];
const LIFT = [[0, 0, 0.42, 1], [0.75, 0, 0.12, 0.65], [1.5, 12, 0.16, 0.95], [1.75, 7, 0.12, 0.6], [2.5, 7, 0.25, 0.9], [3.25, 12, 0.12, 0.7], [3.5, 7, 0.25, 0.9]];
const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const fromA1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 9) / 12));   // 옥타브 숫자는 C에서 바뀐다
const Am = ['G3', 'C4', 'E4', 'B4'], F = ['A3', 'C4', 'E4', 'G4'], C = ['G3', 'C4', 'E4', 'D5'], G = ['G3', 'B3', 'D4', 'A4'];
const LOW = 1.9, BACK = 1.1;      // 베이스는 앞에, 화음은 한 걸음 뒤에

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const wide = (b) => b >= s.drop && b < s.home;
  const quiet = (b) => (wide(b) ? 1 : 0.74);                     // 앞을 눌러 두어야 60박이 크게 열린다
  const bass = (b, n, long, gain, slide = 0) => add(b, 'bass', { pitch: fromA1(n), seconds: long * 0.533 * 1.2, gain: gain * LOW * quiet(b), slide, onGrid: true });
  const loop = (from, to, list, play) => {
    for (let base = Math.floor(from / 8) * 8; base < to; base += 8) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest);
  };
  const hook = (from, to, gain = 1) => loop(from, to, HOOK, (b, n, long, v, slide) => bass(b, n, long, v * gain, slide));
  const KICK = [[0, 1], [1.5, 0.6], [2.5, 0.85], [4, 1], [5.5, 0.65], [6.5, 0.85], [7.25, 0.5]];            // 킥은 베이스가 치는 자리에만
  const HAT = [[0.5, 0.7], [1.25, 0.28], [1.5, 0.6], [2.5, 0.7], [2.75, 0.3], [3.5, 0.65], [4.5, 0.7], [5.25, 0.28], [5.5, 0.55], [6.5, 0.65], [6.75, 0.3], [7.5, 0.7]];
  const groove = (from, to, gain = 1, hat = 0.8) => {
    loop(from, to, KICK, (b, v) => add(b, 'kick', { gain: 0.95 * v * gain * (wide(b) ? 1 : 0.85), onGrid: true }));
    loop(from, to, [[1], [3], [5], [7]], (b) => add(b, 'snap', { gain: 1.12 * gain * (wide(b) ? 1 : 0.88) }));
    if (hat) loop(from, to, HAT, (b, v) => add(b, 'hat', { gain: hat * v, pan: b % 0.5 ? -0.3 : 0.22 }));
  };
  const chord = (b, pitches, seconds, gain, bright = 1) => add(b, 'chord', { pitches, seconds, gain: BACK * gain, bright });
  const pluck = (list, notes, gain, pan = -0.35) => list.forEach((b, i) => add(b, 'guitar', { pitch: notes[i % notes.length], seconds: 0.35, gain, pan }));
  const feet = (list, gain, from, to) => list.forEach((b, i) => add(b, 'step', { pitch: i % 2 ? 'D3' : 'B2', gain: gain * (list.length > 1 ? 0.65 + (0.35 * i) / (list.length - 1) : 1), pan: from + ((to - from) * i) / Math.max(1, list.length - 1), onGrid: true }));
  const tag = (b, pitch, pan = 0) => { add(b, 'chop', { gain: 0.8, pan, onGrid: true }); add(b, 'coin', { pitch, gain: 1.1, pan, onGrid: true }); };      // 벌금표가 '딸깍' 걸린다
  const lift = (parts, gain) => {
    for (const [b, c, n, to] of parts) {
      chord(b, c, 0.9, gain, 1.3); if (b + 2.5 < to) chord(b + 2.5, c, 0.14, 0.7 * gain, 1.25);
      for (const [at, up, long, v] of LIFT) if (b + at < to) {
        bass(b + at, n + up, long, 1.05 * v * gain);
        if (v >= 0.9 && at) add(b + at, 'growl', { pitch: fromA1(n + up + 12), seconds: long * 0.533, gain: 0.55 * gain });
      }
    }
  };

  // 1) 0~4박: 첫 프레임부터 비트
  hook(0, 4, 0.95); groove(0, 4, 0.92, 0.6); chord(0, Am, 0.35, 0.65); chord(2.5, Am, 0.12, 0.55);

  // 2) 4~12박: 시계 '똑딱'이 하이햇을 대신한다. 8박에 네 시를 넘긴다
  hook(4, 12, 0.92); groove(4, 12, 0.88, 0); add(s.clock, 'book', { pitch: 'E3', gain: 0.6, pan: -0.3 });
  for (let b = s.clock; b < 21; b += 0.5) add(b, 'clock', { pitch: b % 1 ? 'B5' : 'E6', gain: b % 1 ? 0.7 : 1, pan: -0.3 });
  add(s.four, 'glass', { pitch: 'E6', gain: 0.8, pan: -0.25 }); chord(8, F, 0.4, 0.6); chord(10.5, G, 0.14, 0.5);

  // 3) 12~20박: 선생님의 퇴근 가방. 나가려 할 때마다 음이 오르다 되돌아 내려온다
  hook(12, 20, 0.92); groove(12, 20, 0.9, 0); add(s.teacher, 'satchel', { pitch: 'E2', gain: 1.5, pan: 0.3 }); chord(12, Am, 0.4, 0.6); chord(16, F, 0.4, 0.65);
  s.tryLeave.forEach((b, i) => { add(b + 0.5, 'satchel', { pitch: 'A2', gain: 1.1, pan: 0.45 }); pluck([b, b + 0.5], ['C5', 'E5'], 0.75, 0.3); add(s.comeBack[i], 'satchel', { pitch: 'E2', gain: 1.2, pan: 0.3 }); pluck([s.comeBack[i]], ['A4'], 0.75, 0.3); });
  add(s.nextDay, 'swish', { gain: 0.8, seconds: 0.6, pan: -0.3 });

  // 4) 20~28박: 발소리가 멀리서 뛰어와 24박에 쿵. 가방을 들고 다시 뛰어간다
  hook(20, 28, 0.92); add(20, 'kick', { gain: 0.8 }); add(21, 'snap', { gain: 0.75 }); add(22.5, 'kick', { gain: 0.7 }); add(23, 'snap', { gain: 0.85 }); groove(24, 28, 0.9, 0);
  feet(s.run, 1.5, 0.75, 0.3); add(s.run.at(-1), 'kick', { gain: 0.6 }); chord(24, Am, 0.45, 0.7);
  add(25.25, 'swish', { gain: 0.6, pan: 0.2, onGrid: true }); feet(s.carry.slice(1).reverse(), 1.1, 0.8, 0.35);

  // 5) 28~36박: 가방이 놓이고 벌금표가 걸린다. 기타가 들어온다
  hook(28, 36, 0.92); groove(28, 36, 0.92, 0.7);
  add(s.first, 'satchel', { gain: 1.3 }); tag(s.fine, 'E6'); add(s.second, 'satchel', { pitch: 'C3', gain: 1.3, pan: 0.1 }); tag(s.secondFine, 'G6', 0.1);
  pluck([30.5, 31.25, 31.5, 32.5, 33.25, 33.5], ['A4', 'C5', 'E5', 'G4', 'B4', 'D5'], 0.75); chord(28, F, 0.4, 0.6); chord(32, G, 0.4, 0.6);

  // 6) 36~44박: 첫 주엔 조금 줄었다. 하이햇이 빠져 가벼워졌다가, 가방이 돌아오며 다시 찬다
  hook(36, 44, 0.95); groove(36, 40, 0.9, 0); groove(40, 44, 0.92, 0.6); chord(36, C, 0.4, 0.65); chord(40, Am, 0.4, 0.65);
  pluck([38, 38.5, 39, 39.5], ['C5', 'E5', 'G5', 'C6'], 0.8, 0.2); [38.5, 39].forEach((b) => add(b, 'satchel', { pitch: 'C3', gain: 0.8, pan: 0.4 }));
  add(s.back, 'satchel', { pitch: 'C3', gain: 1.4, pan: 0.1 }); add(s.back, 'book', { pitch: 'A2', gain: 0.6 });

  // 7) 44~52박: 가방이 더해질 때마다 화음이 하나씩 는다
  hook(44, 52, 0.95); groove(44, 52, 0.95, 0.85); chord(44, F, 0.4, 0.65);
  add(s.third, 'satchel', { pitch: 'E3', gain: 1.4, pan: 0.2 }); tag(s.thirdFine, 'A6', 0.2); chord(46, C, 0.6, 0.75, 1.1);
  add(s.fourth, 'satchel', { pitch: 'G3', gain: 1.4, pan: 0.35 }); tag(s.fourthFine, 'B6', 0.35); chord(48, G, 0.6, 0.8, 1.15);
  pluck([49.25, 49.5, 50.5, 51.25, 51.5], ['D5', 'G5', 'B4', 'D5', 'E5'], 0.75);

  // 8) 52~58박: 킥이 촘촘해지고, 벌금표가 한 장씩 날아가며 음이 오른다
  hook(52, 56, 0.88); add(52, 'kick', { gain: 0.8 }); add(53, 'snap', { gain: 0.8 }); add(55, 'snap', { gain: 0.85 }); add(54, 'kick', { gain: 0.7 }); add(54.5, 'kick', { gain: 0.6 });
  for (let b = 52.5; b < 56; b++) add(b, 'hat', { gain: 0.5 });
  [[56, 0], [56.5, 3], [57, 5], [57.25, 5], [57.5, 7], [57.75, 10]].forEach(([b, n], i) => { bass(b, n, 0.2, 0.46 + 0.03 * i); add(b, 'kick', { gain: 0.36 + 0.03 * i, onGrid: true }); });
  add(s.cancel, 'swish', { gain: 0.9, seconds: 0.35 }); [0, 2, 4, 6].forEach((n, i) => add(s.cancel + n / 16, 'coin', { pitch: ['E6', 'G6', 'A6', 'B6'][i], gain: 0.9, pan: -0.4 + 0.27 * i, onGrid: true }));
  add(57, 'snap', { gain: 0.7 }); add(s.hush, 'swell', { pitches: ['A3', 'C4', 'G4'], seconds: 1, gain: 0.9 });

  // 9) 60~68박: 가방 넷이 한꺼번에 쿵. 가장 풍성한 비트
  add(s.drop, 'air', { gain: 1 }); ['A2', 'E3'].forEach((pitch, i) => add(s.drop, 'satchel', { pitch, gain: 1.8, pan: i ? 0.4 : -0.4 })); add(s.drop, 'book', { pitch: 'A2', gain: 1 });
  lift([[60, F, -4, 64], [64, C, 3, 66], [66, G, -2, 68]], 1); groove(60, 68, 1.08, 1.05);
  [62.5, 63.5, 64.5, 65.5].forEach((b, i) => add(b, 'satchel', { pitch: i % 2 ? 'E3' : 'C3', gain: 0.8, pan: i % 2 ? 0.3 : -0.3 }));   // 번갈아 튄다

  // 10) 68~80박: 느긋한 걸음, 값, 동전. 화음의 진행이 바뀐다
  lift([[68, Am, 0, 72], [72, F, -4, 76], [76, C, 3, 78], [78, G, -2, 80]], 0.92); groove(68, 80, 0.98, 0.7);
  feet(s.stroll.slice(2), 1.6, 0.7, 0.35); tag(s.price, 'E6', -0.2); add(s.pay, 'coin', { pitch: 'A5', gain: 1.7, pan: 0.1 }); pluck([77.25, 77.5, 78.5], ['C5', 'E5', 'D5'], 0.75);

  // 11) 80~88박: 나무늘보. 베이스와 킥은 이어지고, 물음이 끝나면 벌금표가 '딸깍' 걸린다
  hook(80, 88, 0.95); groove(80, 88, 0.9, 0.5); chord(80, Am, 0.4, 0.7); chord(84, F, 0.35, 0.6);
  add(s.bag, 'satchel', { gain: 1.3, pan: 0.3 }); tag(s.again, 'E6', 0.3);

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
