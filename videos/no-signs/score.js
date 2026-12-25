// "안내판" 편의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 주인공은 베이스가 아니라 마림바다(사용자가 정함). 소절은 D장조인데 끝이 E로 올라가 묻는 듯 남고, 화음도 D를 피해 다닌다.
// 카트가 헤매는 동안 음악도 집을 못 찾다가, 영수증이 멈추는 80박에 처음 D에 내려앉는다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', silence: [[toFrame(story.hush), toFrame(story.drop)]], lufs: -14.8, sounds: makeSounds({ story, toFrame, beats }) };
}

// 마림바 소절 두 마디: [박, 음, 세기]. 세 칸씩 건너뛰어 네 박 위에서 비틀거린다
const HOOK = [
  [0, 'A4', 1], [0.75, 'B4', 0.6], [1.5, 'D5', 0.9], [2.25, 'B4', 0.55], [2.5, 'F#5', 1], [3.5, 'E5', 0.8],
  [4, 'A4', 1], [4.75, 'B4', 0.6], [5.5, 'D5', 0.9], [6.25, 'D5', 0.5], [6.5, 'F#5', 0.95], [7.5, 'E5', 0.9],
];
const UP = { A4: 'D5', B4: 'D5', D5: 'F#5', 'F#5': 'A5', E5: 'A5' };          // 넓어질 때 함께 치는 윗음
const G = ['B3', 'D4', 'F#4', 'A4'], A = ['A3', 'D4', 'E4', 'B4'], Bm = ['B3', 'D4', 'F#4', 'A4'], Em = ['G3', 'B3', 'D4', 'F#4'], D = ['A3', 'D4', 'F#4', 'A4'];
const ROOT = new Map([[G, 'G1'], [A, 'A1'], [Bm, 'B1'], [Em, 'E1'], [D, 'D2']]);

function makeSounds({ story: s, toFrame, beats }) {
  const sounds = [];
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({ frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain });
  const wide = (b) => b >= s.drop && b < s.home, quiet = (b) => (wide(b) ? 1 : 0.74);            // 앞을 눌러 두어야 48박이 크게 열린다
  const loop = (from, to, list, play) => { for (let base = Math.floor(from / 8) * 8; base < to; base += 8) for (const [b, ...rest] of list) if (base + b >= from && base + b < to) play(base + b, ...rest); };
  const mar = (b, pitch, gain, pan = 0) => add(b, 'marimba', { pitch, gain: 1.12 * gain * quiet(b), pan });
  const hook = (from, to, { gain = 1, skip = () => false, both = 0, sway = 0.12 } = {}) => loop(from, to, HOOK, (b, n, v) => {
    if (skip(b)) return;
    const pan = Math.floor(b * 2) % 2 ? sway : -sway;
    mar(b, n, v * gain, pan); if (both && v >= 0.8) mar(b, UP[n], v * gain * both, -pan * 2);
  });
  // 베이스는 킥 자리에서 짧게 받친다. 주인공이 아니다
  const under = (b, c, gain = 1) => { const p = ROOT.get(c); add(b, 'bass', { pitch: p, seconds: 0.26, gain: 1.0 * gain * quiet(b), bite: 0.6 }); add(b + 2.5, 'bass', { pitch: p, seconds: 0.16, gain: 0.8 * gain * quiet(b), bite: 0.6 }); };
  const KICK = [[0, 1], [2.5, 0.8], [4, 1], [5.5, 0.55], [6.5, 0.8]];
  const groove = (from, to, gain = 1, roll = 0) => {
    loop(from, to, KICK, (b, v) => add(b, 'kick', { gain: 0.92 * v * gain * (wide(b) ? 1 : 0.85), onGrid: true }));
    loop(from, to, [[1], [3], [5], [7]], (b) => add(b, 'snap', { gain: 1.05 * gain * (wide(b) ? 1 : 0.86) }));
    if (roll) loop(from, to, [[0.5, 1], [1.25, 0.45], [1.5, 0.85], [2.75, 0.45], [3.5, 1], [4.5, 1], [5.25, 0.45], [6.5, 0.9], [6.75, 0.45], [7.5, 1]], (b, v) => add(b, 'wheel', { gain: 1.3 * roll * v, pan: b % 0.5 ? -0.35 : 0.3 }));
  };
  const chord = (b, c, seconds, gain, bright = 1) => add(b, 'chord', { pitches: c, seconds, gain, bright });
  const pluck = (list, notes, gain, pan = -0.45) => list.forEach((b, i) => add(b, 'guitar', { pitch: notes[i % notes.length], seconds: 0.35, gain, pan }));
  const thud = (b, pitch, gain = 1, pan = 0) => add(b, 'satchel', { pitch, gain: 1.3 * gain, pan, onGrid: true });

  // 1) 0~4박: 첫 프레임부터 마림바와 비트
  hook(0, 4); groove(0, 4, 0.95, 0.5); under(0, G);
  // 2) 4~8박: 카트가 굴러와 선다
  hook(4, 8, { gain: 0.92 }); groove(4, 8, 0.9, 0.9); under(4, A); thud(s.cart, 'E3', 0.7);
  // 3) 8~12박: 빈 안내판이 툭. 소절의 끝을 한 번 더 올려 묻는다
  hook(8, 12, { skip: (b) => b === 11.5 }); mar(11, 'E5', 0.8, 0.1); mar(11.5, 'A5', 0.9, 0.2); groove(8, 12, 0.9); under(8, Bm);
  add(s.sign, 'chop', { gain: 1.1, onGrid: true }); add(s.sign, 'book', { pitch: 'A3', gain: 0.6, onGrid: true });
  // 4) 12~16박: 왼쪽, 오른쪽. 마림바도 고개를 돌린다
  groove(12, 16, 0.88); under(12, G); mar(12, 'A4', 1); mar(13, 'F#5', 0.95, -0.7); mar(13.25, 'E5', 0.6, -0.7); mar(14, 'F#5', 0.95, 0.7); mar(14.25, 'E5', 0.6, 0.7); [14.75, 15, 15.25, 15.5].forEach((b, i) => mar(b, ['A4', 'B4', 'D5', 'E5'][i], 0.6 + 0.1 * i, -0.2 + 0.15 * i));
  [15, 15.5, 15.75].forEach((b) => add(b, 'wheel', { gain: 1.1, pan: 0.2 }));
  // 5) 16~24박: 돌면서 담는다. 담길 때마다 툭, 통 하고 음이 높아진다
  hook(16, 24); groove(16, 24, 0.95, 1); under(16, G); under(20, A);
  s.grab.forEach((b, i) => { thud(b, ['D3', 'E3', 'F#3', 'A3', 'B3'][i], 1, -0.2 + 0.1 * i); add(b, 'pop', { pitch: ['A4', 'B4', 'D5', 'E5', 'F#5'][i], gain: 0.6, pan: 0.2, onGrid: true }); });
  // 6) 24~28박: 우유를 지나친다. 유리처럼 맑은 소리가 한 번 부르지만 듣지 못한다
  hook(24, 28, { gain: 0.9 }); groove(24, 28, 0.92, 0.9); under(24, Bm); add(s.miss, 'glass', { pitch: 'D6', gain: 0.9, pan: 0.45 }); pluck([26.5, 27], ['A4', 'F#4'], 0.7);
  // 7) 28~32박: 가벼워진다. 안내판이 다시 툭
  hook(28, 32, { gain: 0.95, skip: (b) => b % 1 === 0.75 || b % 1 === 0.25 }); under(28, G); add(28, 'kick', { gain: 0.8 }); [29, 31].forEach((b) => add(b, 'snap', { gain: 0.8 })); add(30.5, 'kick', { gain: 0.6 });
  add(s.signBack, 'chop', { gain: 1.1, onGrid: true }); add(s.signBack, 'book', { pitch: 'A3', gain: 0.6, onGrid: true });
  // 8) 32~40박: 화음이 들어온다. 줄이 '딱' 풀리고 안내판이 쿵 떨어진다
  hook(32, 40); groove(32, 40, 0.95); under(32, Em); under(36, A); chord(32, Em, 0.9, 0.8); chord(36, A, 0.7, 0.85); chord(38.5, A, 0.14, 0.6);
  add(s.unhook, 'click', { gain: 1.2, pan: -0.3, onGrid: true }); add(s.fall, 'book', { pitch: 'D3', gain: 1.3, onGrid: true }); thud(s.fall, 'A2', 1);
  // 9) 40~46박: 왜 그랬게요? 점점 촘촘해지며 오른다
  hook(40, 44, { gain: 0.95 }); under(40, Bm); chord(40, Bm, 0.5, 0.7); add(40, 'kick', { gain: 0.8 }); [41, 43].forEach((b) => add(b, 'snap', { gain: 0.85 })); add(42.5, 'kick', { gain: 0.7 });
  for (let b = 40.5; b < 46; b += 0.5) add(b, 'wheel', { gain: 0.9 + (b - 40) * 0.08, pan: b % 1 ? 0.3 : -0.3 });
  s.more.forEach((b, i) => { thud(b, ['A3', 'B3'][i], 1, 0.1); add(b, 'pop', { pitch: ['F#5', 'A5'][i], gain: 0.6, onGrid: true }); });
  for (let i = 0; i < 8; i++) { const b = 44 + i / 4; mar(b, ['A4', 'B4', 'D5', 'E5', 'B4', 'D5', 'E5', 'F#5'][i], 0.55 + 0.05 * i, i % 2 ? 0.25 : -0.25); if (i % 2 === 0) add(b, 'kick', { gain: 0.45 + 0.04 * i, onGrid: true }); }
  add(45, 'snap', { gain: 0.8 }); chord(44, A, 0.5, 0.7); add(s.hush, 'swell', { pitches: ['A3', 'D4', 'E4'], seconds: 1, gain: 0.8 });

  // 10) 48~56박: 물건이 모두 쿵. 마림바가 두 줄로 넓어지고 화음이 열린다
  add(s.drop, 'air', { gain: 1 }); thud(s.drop, 'G2', 1.4, -0.3); thud(s.drop, 'D3', 1.2, 0.3); add(s.drop, 'book', { pitch: 'G2', gain: 0.9 });
  const open = (b, c, gain = 1) => { under(b, c, 1.1 * gain); chord(b, c, 0.9, 1.05 * gain, 1.3); chord(b + 2.5, c, 0.14, 0.8 * gain, 1.25); };
  hook(48, 56, { gain: 1.12, both: 0.7, sway: 0.2 }); groove(48, 56, 1.08, 0.9); open(48, G); open(52, A);
  // 11) 56~68박: 재 본다. 비트를 조금 덜고, 카트가 한 칸 갈 때마다 동전이 음계를 오른다
  hook(56, 60, { gain: 1, both: 0.4 }); groove(56, 60, 0.98, 0.7); open(56, Bm, 0.85);
  hook(60, 68, { gain: 0.95, both: 0.35 }); groove(60, 68, 1, 0); open(60, Em, 0.9); open(64, A, 0.9);
  s.coins.forEach((b, i) => { add(b, 'coin', { pitch: ['D6', 'E6', 'F#6', 'A6', 'B6', 'D7'][i], gain: 1.7, pan: -0.4 + 0.14 * i, onGrid: true }); add(b - 0.5, 'wheel', { gain: 1.2, pan: -0.4 + 0.14 * i }); });
  // 12) 68~76박: 화음의 진행이 바뀐다. 72박에 카트가 선다
  hook(68, 76, { gain: 1.08, both: 0.65, sway: 0.2 }); groove(68, 76, 1.05, 0.8); open(68, Bm); open(72, G); thud(s.settle, 'D3', 1); pluck([69.25, 69.5, 73.25, 73.5], ['F#5', 'E5', 'D5', 'B4'], 0.8);

  // 13) 76~84박: 나무늘보. 영수증이 드르륵 오르고, 80박에 음악이 처음 D에 내려앉는다
  hook(76, 78); groove(76, 84, 0.92, 0); under(76, A); mar(78, 'D5', 1.05, -0.1); mar(78, 'D4', 0.9, 0.1);
  s.receipt.forEach((b, i) => add(b, 'printer', { gain: 1.1 + 0.03 * i, pan: 0.05, onGrid: true })); add(77, 'pop', { pitch: 'A5', gain: 0.8, pan: 0.35 });
  mar(s.receipt.at(-1), 'D5', 1.05, -0.1); mar(80, 'F#5', 0.7, 0.15); add(80, 'bell', { pitches: ['D6', 'F#6'], strikes: 1, gain: 0.55 }); add(80, 'bass', { pitch: 'D2', seconds: 0.35, gain: 0.8, bite: 0.6 }); chord(80, D, 0.5, 0.65);
  mar(80.75, 'D5', 0.55); mar(81.5, 'A4', 0.75, -0.15);
  add(s.clear, 'swish', { gain: 0.8, seconds: 0.35, pan: 0.3 }); mar(82, 'A4', 0.8); mar(82.5, 'D5', 0.85, 0.1); mar(83.5, 'E5', 0.9, 0.15); add(82.5, 'bass', { pitch: 'A1', seconds: 0.16, gain: 0.6, bite: 0.6 });
  add(s.again, 'chop', { gain: 1.1, pan: 0.3, onGrid: true }); add(s.again, 'book', { pitch: 'A3', gain: 0.6, pan: 0.3, onGrid: true });

  const LOUD = { snap: 1.4, wheel: 2, coin: 1.9, printer: 2.1, chord: 1.5, kick: 1.06, pop: 1.3, chop: 1.2, guitar: 1.2 };      // 물체와 박수가 마림바에 묻히지 않게
  for (const c of sounds) c.gain *= LOUD[c.kind] ?? 1;

  // 한 박에 열 개를 넘으면 가장 여린 바퀴 소리부터 뺀다
  for (let b = 0; b < beats; b++) {
    const here = () => sounds.filter((c) => c.frame >= toFrame(b) && c.frame < toFrame(b + 1));
    while (here().length > 10) {
      const least = here().filter((c) => c.kind === 'wheel').sort((x, y) => x.gain - y.gain)[0];
      if (!least) { console.log(`${b}박 소리 ${here().length}개: ${here().map((c) => c.kind).join(' ')}`); break; }
      sounds.splice(sounds.indexOf(least), 1);
    }
  }
  return sounds;
}
