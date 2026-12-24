// "당신이 심장입니다"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { pulses, presses, stage, notes, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  const [first, last] = presses;
  return {
    ...frames,
    // pulses: [심장이 스스로 뛰는 박자, 세기]
    pulses: pulses.map(([beat, power]) => ({ frame: toFrame(beat), power })),
    // presses: 첫 압박부터 마지막 압박까지, 반드시 정박에 한 번씩(분당 112.5회)
    presses: Array.from({ length: last - first + 1 }, (_, i) => toFrame(first + i)),
    // stage: [옮기기 시작, 도착, 바닥이 놓이는 화면 높이(px)]
    stage: stage.map(([a, b, level]) => ({ from: toFrame(a), to: toFrame(b), level })),
    notes: notes.map(([a, b, ...lines]) => ({ from: toFrame(a), to: toFrame(b), lines })),
    mixer: 'studio', // audio/studio.py로 섞는다
    silence: [[toFrame(story.raise), toFrame(first)]],
    lufs: -14.5,
    sounds: makeSounds({ story, toFrame }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 첫 두 음이 심장처럼 '두-둥' 하고 붙어 있다.
const HOOK = [ // [박자, 으뜸음에서 반음, 길이(박), 세기, 미끄러짐]
  [0, 0, 0.3, 1], [0.5, 0, 0.2, 0.65], [1.5, 7, 0.22, 0.85], [1.75, 9, 0.15, 0.5], [2.5, 12, 0.3, 0.95, -2], [3.25, 7, 0.15, 0.55], [3.5, 4, 0.3, 0.8],
  [4, 0, 0.3, 1], [4.5, 0, 0.2, 0.65], [5.25, 0, 0.15, 0.5], [5.5, 4, 0.45, 0.95, -1], [6.5, 2, 0.25, 0.8], [7.25, -5, 0.15, 0.6], [7.5, -3, 0.35, 0.85],
];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const fromC2 = (n) => NAMES[((n % 12) + 12) % 12] + (2 + Math.floor(n / 12));
// 화음의 흐름: C(살아 있음) → Am(멈춤) → 정적 → F → G → C(당신이) → F → G → C
const ROOT = [[0, 0], [4, -3], [16, -7], [20, -5], [24, 0], [28, -7], [30, -5], [32, 0]];
const MINOR = { 9: 10, 4: 3, '-3': -2 }; // 어두운 화음에서는 밝은 음을 고친다

function makeSounds({ story, toFrame }) {
  const sounds = [];
  // 앞은 눌러 두었다가 첫 압박에서 연다
  const LEVEL = [[0, 0.8], [4, 0.7], [8, 0.74], [12, 0.78], [16, 1], [32, 0.85], [34, 0.8]];
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춰 그루브를 만든다. 그림과 만나는 정박과 1/2박은 늦추지 않는다
  const add = (beat, kind, { gain = 1, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const hook = (from, to, { gain = 1, bite = 1 } = {}) => {
    for (let base = from; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK) {
      if (base + b >= to) continue;
      const root = last(ROOT, base + b), note = root + (root === -3 ? MINOR[n] ?? n : n);
      add(base + b, 'bass', { pitch: fromC2(note < -8 ? note + 12 : note), seconds: long * 0.533, gain: v * gain, slide, bite });
    }
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  // 119 버튼의 리듬(톡, 톡-톡). 뒤에서는 기타가 같은 리듬으로 답한다
  const call = (b, pitches, gain) => pitches.forEach((pitch, i) => add(b + i / 2, 'guitar', { pitch, gain, pan: i % 2 ? 0.4 : -0.4 }));

  // 1) 0~4박: 심장이 킥이다. 3박에 약해진다
  story.pulses.forEach(([b, power]) => add(b, 'heart', { gain: 1.15 * power }));
  each([0, 1, 2, 34, 35], 'kick', { gain: 0.55 });
  each([0.5, 1.5, 2.5], 'shake', { gain: 0.8, pan: 0.25 }); hats(0, 3, 0.5);
  each([1, 35], 'snap', { gain: 0.5 });
  add(0, 'chord', { pitches: ['E3', 'G3', 'C4', 'D4'], seconds: 0.4, gain: 0.6 });
  add(0, 'bass', { pitch: 'C2', seconds: 0.18, gain: 0.8 }); add(0.5, 'bass', { pitch: 'C2', seconds: 0.1, gain: 0.55 });
  add(1.5, 'bass', { pitch: 'G2', seconds: 0.12, gain: 0.7 }); add(2.5, 'bass', { pitch: 'E2', seconds: 0.15, gain: 0.7 });
  add(3.5, 'bass', { pitch: 'B1', seconds: 0.22, gain: 0.85, slide: 2 });

  // 2) 4~14박: 심장 소리가 사라지고 베이스 소절이 낮게 들어온다
  add(4, 'book', { pitch: 'A2', gain: 1.1 });
  hook(4, 14);
  each([4, 6.5, 8, 10, 11, 12, 13], 'kick', { gain: 0.95 });
  each([5, 7, 9, 11, 13], 'snap', { gain: 0.8 });
  each([4.5, 5.5, 6.5, 7.5], 'shake', { gain: 0.7, pan: 0.25 });
  add(4, 'chord', { pitches: ['G3', 'C4', 'E4'], seconds: 0.4, gain: 0.7 });
  story.keys.forEach((b, i) => { add(b, 'key', { pitch: ['E5', 'E5', 'A5'][i], gain: 1.05, pan: (i - 1) * 0.35 }); add(b, 'tap', { pitch: ['E4', 'E4', 'A4'][i], gain: 0.9, pan: (i - 1) * 0.35 }); });
  each(story.keyHops, 'tap', { pitch: 'E4', gain: 0.8 });
  hats(8, 14, 0.8);
  each([10.25], 'chord', { pitches: ['G3', 'C4', 'E4'], seconds: 0.12, gain: 0.7 });
  add(11.5, 'swish', { gain: 0.8 });                                                                 // 버튼이 떠난다
  each(story.hands, 'push', { gain: 0.8 });                                                          // 손이 하나씩 얹힌다
  add(12, 'chord', { pitches: ['F3', 'A3', 'C4', 'E4'], seconds: 0.35, gain: 0.85 });
  add(13, 'chord', { pitches: ['G3', 'B3', 'D4', 'F4'], seconds: 0.35, gain: 0.95 });                 // 풀리지 않은 화음에서 뚝 끊긴다
  each([13.5, 13.75], 'snap', { gain: 0.6 });

  // 3) 14~16박: 정적

  // 4) 16~33박: 매 정박에 한 번씩 누른다. 압박 소리가 킥과 겹친다
  for (let b = story.presses[0]; b <= story.presses[1]; b++) {
    add(b, 'push', { gain: b === 16 ? 1.25 : 1 });
    add(b, 'kick', { gain: b % 2 ? 0.88 : 1.05 });
  }
  add(16, 'air', { gain: 1.1 }); add(16, 'book', { pitch: 'F2', gain: 1 });
  hook(16, 32, { gain: 1.12, bite: 1.3 });
  for (let b = 17; b < 33; b += 2) add(b, 'snap', { gain: 1.05 });
  hats(16, 32, 0.95);
  for (let b = 24.5; b < 32; b++) add(b, 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  const VOICING = { 16: ['F3', 'A3', 'C4', 'E4'], 20: ['G3', 'B3', 'D4', 'E4'], 24: ['E3', 'G3', 'C4', 'D4', 'G4'], 28: ['F3', 'A3', 'C4', 'E4', 'G4'], 30: ['G3', 'B3', 'D4', 'E4', 'A4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 1, bright: 1.35 });
    if (+b < 28) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  add(24, 'air', { gain: 0.9 }); add(24, 'glass', { pitch: 'G5', gain: 0.8 }); add(28, 'air', { gain: 0.9 });
  call(18, ['C5', 'C5', 'F5'], 0.75); call(22, ['D5', 'D5', 'G5'], 0.8);
  call(26, ['E5', 'E5', 'G5'], 0.9); call(30, ['D5', 'D5', 'B4'], 0.9);
  add(19, 'growl', { pitch: 'C3', seconds: 0.13, gain: 0.85 }); add(23, 'growl', { pitch: 'D3', seconds: 0.13, gain: 0.9 });
  add(24, 'growl', { pitch: 'C3', seconds: 0.3, gain: 1 }); add(27, 'growl', { pitch: 'G2', seconds: 0.13, gain: 0.9 });
  add(28, 'growl', { pitch: 'F2', seconds: 0.3, gain: 1 }); add(31.25, 'growl', { pitch: 'D3', seconds: 0.2, gain: 0.95, slide: -3 });

  // 5) 32~36박: 악기가 하나씩 빠지고, 심장이 다시 킥이 된다
  add(32, 'chord', { pitches: ['E3', 'G3', 'C4', 'D4'], seconds: 0.6, gain: 0.95 });
  add(32, 'bass', { pitch: 'C2', seconds: 0.25, gain: 1 }); add(32.5, 'bass', { pitch: 'C2', seconds: 0.1, gain: 0.65 });
  add(33.5, 'bass', { pitch: 'G1', seconds: 0.2, gain: 0.8 }); add(33.5, 'swish', { seconds: 0.4, gain: 0.9 }); // 손이 물러난다
  add(34, 'glass', { pitch: 'C6', gain: 0.5 }); add(34, 'bass', { pitch: 'A1', seconds: 0.25, gain: 0.8 });
  each([32.5, 33.5, 34.5, 35.5], 'shake', { gain: 0.8, pan: 0.25 });
  add(35.25, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.7 }); add(35.5, 'bass', { pitch: 'B1', seconds: 0.2, gain: 0.95 });
  return sounds;
}
