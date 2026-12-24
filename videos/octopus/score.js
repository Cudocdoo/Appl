// "생각하는 팔"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame }) {
  const { stage, ...rest } = story;
  return {
    ...Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)])),
    // stage: [옮기기 시작, 도착, 화면 높이(px, 양수면 아래로)]. 물체와 자막이 늘 화면 가운데에 오게 한다
    stage: stage.map(([a, b, level]) => ({ from: toFrame(a), to: toFrame(b), level })),
    mixer: 'studio', // audio/studio.py로 섞는다
    silence: [[toFrame(story.freeze), toFrame(story.twitch)], [toFrame(story.twitch + 0.25), toFrame(story.burst)]], // 사이에 뽁 하나만
    lufs: -14.5,
    sounds: makeSounds({ story, toFrame }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 팔처럼 반음씩 미끄러져 올라간다.
// 네 번째와 여덟 번째 박(3~4, 7~8)은 비워 두고, 그 자리에서 팔이 대답한다.
const HOOK = [ // [박자, 반음(C에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.4, 1], [0.5, 0, 0.16, 0.55], [0.75, 3, 0.2, 0.75], [1.25, 5, 0.16, 0.6], [1.5, 6, 0.2, 0.9], [1.75, 7, 0.4, 0.95, -1], [2.5, 10, 0.22, 0.8],
  [4, 0, 0.4, 1], [4.5, 12, 0.16, 0.85], [4.75, 10, 0.2, 0.7], [5.5, 7, 0.35, 0.95, -2], [6, 5, 0.18, 0.7], [6.25, 3, 0.18, 0.65], [6.5, -2, 0.4, 0.9],
];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const fromC2 = (n) => NAMES[((n % 12) + 12) % 12] + (2 + Math.floor(n / 12));
// 화음의 흐름: Cm → A♭ → E♭ → B♭ → Cm. 밝은 화음 위에서는 어두운 음을 가까운 밝은 음으로 고친다
const ROOT = [[0, 0], [24, -4], [28, 3], [30, -2], [32, 0]];
const BRIGHT = { 3: 4, 5: 4, 6: 7, 10: 9, '-2': -3 };

function makeSounds({ story, toFrame }) {
  const sounds = [];
  // 앞은 눌러 두었다가 빛이 팔에 박히는 16박에서 연다
  const LEVEL = [[0, 0.78], [4, 0.72], [8, 0.76], [12, 0.8], [16, 1], [32, 0.86], [36, 0.76]];
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춰 그루브를 만든다. onGrid는 그림과 만나는 소리라 늦추지 않는다
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (beats, kind, options) => beats.forEach((b) => add(b, kind, options));
  const hook = (from, to, { gain = 1, bite = 1 } = {}) => {
    for (let base = from; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK) {
      if (base + b >= to) continue;
      const root = last(ROOT, base + b);
      add(base + b, 'bass', { pitch: fromC2((root ? BRIGHT[n] ?? n : n) + root), seconds: long * 0.533, gain: v * gain, slide, bite });
    }
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  const growl = (b, pitch, seconds, gain, slide = 0, pan = 0) => add(b, 'growl', { pitch, seconds, gain, slide, pan });
  const pops = (notes, gain) => notes.forEach(([b, pitch], i) => add(b, 'sucker', { pitch, gain, pan: i % 2 ? 0.4 : -0.4 }));

  // 1) 0~4박: 문어 혼자. 내려앉는 찰싹과 고갯짓
  add(0, 'slap', { pitch: 'C3', gain: 1.2 }); add(0, 'kick', { gain: 0.9 }); add(0, 'bass', { pitch: 'C2', seconds: 0.2, gain: 0.8 });
  add(1, 'slap', { pitch: 'D#3', gain: 0.6, pan: 0.2 }); add(2, 'slap', { pitch: 'C3', gain: 0.7, pan: -0.2 });
  each([1, 3], 'snap', { gain: 0.5 }); each([1.5, 2], 'kick', { gain: 0.75 });
  pops([[1.5, 'G4'], [2.5, 'C5'], [2.75, 'A#4']], 0.8);
  add(3.25, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.75 }); add(3.5, 'bass', { pitch: 'B1', seconds: 0.2, gain: 0.95 }); // 다음 마디로 끌어당긴다

  // 2) 4~14박: 베이스 소절이 등장한다
  hook(4, 14);
  each([4, 5.75, 6.5, 8, 9.75, 10.5, 12, 13], 'kick', { gain: 0.98 });
  each([5, 7, 9, 11], 'snap', { gain: 0.85 });
  each([5, 6, 7], 'glass', { pitch: 'C6', gain: 0.4 });                                          // 남은 빛이 깜빡인다
  // 소절이 쉬는 7, 11박에는 팔이 바닥을 치고 윗베이스가 대답한다
  each([7, 11], 'kick', { gain: 0.9 }); each([7, 11], 'slap', { pitch: 'C3', gain: 0.8 });
  growl(7.5, 'G2', 0.2, 0.9, -4); growl(11, 'D#2', 0.13, 0.85); growl(11.5, 'G2', 0.2, 0.95, -4);
  // 알갱이 한 묶음이 빠져나올 때마다 뽁. 여덟 음이 계단처럼 올라간다
  story.leave.forEach((b, i) => add(b, 'sucker', { pitch: ['C4', 'D#4', 'F4', 'G4', 'A#4', 'C5', 'D#5', 'F5'][i], gain: 1.05, pan: i % 2 ? 0.35 : -0.35, onGrid: true }));
  hats(8, 14, 0.8);
  add(8, 'chord', { pitches: ['A#3', 'D#4', 'G4'], seconds: 0.35, gain: 0.75 }); add(10.25, 'chord', { pitches: ['A#3', 'D#4', 'G4'], seconds: 0.12, gain: 0.6 });
  add(12, 'chord', { pitches: ['B3', 'F4', 'G4'], seconds: 0.4, gain: 0.8 });                     // 풀리지 않은 화음으로 궁금하게 한다
  story.perk.forEach((b, i) => add(b, 'sucker', { pitch: ['G4', 'B4', 'D5', 'F5', 'G5', 'B5'][i], gain: 0.85 + 0.06 * i, pan: i % 2 ? 0.45 : -0.45, onGrid: true }));

  // 3) 14~16박: 정적. 15박에 뽁 하나
  add(story.twitch, 'sucker', { pitch: 'C5', gain: 0.9, pan: 0.25 });

  // 4) 16~32박: 같은 소절이 가장 크게 돌아온다
  add(16, 'slap', { pitch: 'C3', gain: 1.4 }); add(16, 'air', { gain: 1.1 }); add(16, 'glass', { pitch: 'G6', gain: 0.9 });
  hook(16, 32, { gain: 1.1, bite: 1.3 });
  for (let b = 16; b < 32; b++) if (b !== 27) add(b, 'kick', { gain: b % 2 ? 0.9 : 1.08 });      // 27박은 비워 28박을 키운다
  each([18.5, 22.5, 26.5, 30.5], 'kick', { gain: 0.8 });
  for (let b = 17; b < 32; b += 2) add(b, 'snap', { gain: 1.05 });
  hats(16, 32, 1);
  for (let b = 25.5; b < 32; b += 2) add(b, 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  story.slaps.forEach((b, i) => add(b, 'slap', { pitch: ['D#3', 'C3', 'G3'][i], gain: 1.15 }));    // 두 팔씩 바닥을 친다
  const VOICING = { 16: ['A#3', 'C4', 'D#4', 'G4'], 20: ['A#3', 'D4', 'D#4', 'G4'], 24: ['G3', 'C4', 'D#4', 'A#4'], 28: ['A#3', 'D4', 'F4', 'G4'], 30: ['A#3', 'C4', 'D4', 'F4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 0.95, bright: 1.3 });
    if (+b === 16) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.7, bright: 1.3 });
  }

  // 여덟 팔 = 여덟 연주자. 춤을 시작하는 차례대로 한 소리씩. scene.js의 ORDER, DANCER와 같은 순서다
  const PLAYERS = [
    (b, g) => growl(b, 'C3', 0.22, g, -5, -0.4),                                                  // 뻗기: 미끄러져 올라가는 윗베이스
    (b, g) => { add(b, 'shake', { gain: 1.2 * g, pan: 0.5 }); add(b + 0.25, 'shake', { gain: g, pan: 0.5 }); }, // 흔들기: 셰이커
    (b, g) => add(b, 'glass', { pitch: 'D#6', gain: 0.95 * g, pan: -0.5 }),                         // 돌리기: 유리 소리
    (b, g) => { add(b, 'guitar', { pitch: 'G4', gain: g, pan: 0.5 }); add(b + 0.25, 'guitar', { pitch: 'A#4', gain: 0.85 * g, pan: 0.5 }); }, // 꼬기: 기타
    (b, g) => add(b, 'slap', { pitch: 'G3', gain: 1.15 * g, pan: -0.4 }),                           // 두드리기: 찰싹
    (b, g) => { add(b, 'sucker', { pitch: 'C5', gain: 1.1 * g, pan: 0.45 }); add(b + 0.25, 'sucker', { pitch: 'G5', gain: g, pan: 0.45 }); }, // 튕기기: 뽁뽁
    (b, g) => growl(b, 'D#3', 0.2, g, 3, -0.25),                                                  // 말기: 감아 내리는 윗베이스
    (b, g) => add(b, 'guitar', { pitch: 'C5', gain: g, pan: 0.25 }),                               // 물결: 높은 기타
  ];
  story.dance.forEach((b, i) => PLAYERS[i](b, 1));

  // 24~32박: 소절이 쉬는 자리(27, 31박)와 박자 사이에서 팔들이 돌아가며 대답한다
  add(24, 'air', { gain: 0.8 }); growl(24, 'G#2', 0.3, 0.95);
  pops([[24.5, 'G4'], [25.5, 'D#5'], [27, 'D#5'], [27.25, 'C5'], [27.5, 'G5']], 0.85);
  growl(19, 'C3', 0.13, 1); growl(19.5, 'G2', 0.25, 1.05, 5); growl(23.5, 'G2', 0.25, 0.9, 5);
  growl(27, 'C3', 0.13, 1); growl(27.5, 'A#2', 0.22, 1, -4);
  add(26, 'guitar', { pitch: 'D#5', gain: 0.8, pan: 0.5 }); add(26.25, 'guitar', { pitch: 'C5', gain: 0.7, pan: 0.5 });
  add(28, 'slap', { pitch: 'C3', gain: 1.4 }); add(28, 'air', { gain: 1 }); // 온몸이 함께 내려앉는다
  story.sides.forEach((b, i) => add(b, 'slap', { pitch: ['D#3', 'F3', 'D3'][i], gain: 1.1, pan: i % 2 ? 0.45 : -0.45 }));
  pops([[29.5, 'G5'], [31.25, 'A#4'], [31.75, 'F5']], 0.85);
  growl(28, 'D#3', 0.3, 0.95); growl(30, 'A#2', 0.3, 0.95); growl(31, 'F2', 0.13, 0.9); growl(31.5, 'G2', 0.22, 1, 5);

  // 5) 32~36박: 팔이 하나씩 제 소리를 마지막으로 내고 쉰다. 빛이 머리에 닿을 때마다 음이 내려온다
  hook(32, 36, { gain: 0.95 });
  story.home.forEach((b, i) => { PLAYERS[i](b, 0.8 - 0.03 * i); });
  story.home.slice(1).forEach((b, i) => add(b, 'glass', { pitch: ['G6', 'D#6', 'C6', 'A#5', 'G5', 'D#5', 'C5'][i], gain: 0.4, pan: i % 2 ? 0.3 : -0.3 }));
  each([32, 33, 34, 35], 'kick', { gain: 0.9 }); each([33, 35], 'snap', { gain: 0.75 }); 

  // 6) 36~40박: 다시 문어 혼자. 뛰어올라 첫 박에 내려앉는다
  add(36, 'glass', { pitch: 'C6', gain: 0.7 }); add(36, 'chord', { pitches: ['A#3', 'D#4', 'G4'], seconds: 0.4, gain: 0.7 });
  add(36, 'bass', { pitch: 'C2', seconds: 0.25, gain: 1 }); add(36.75, 'bass', { pitch: 'D#2', seconds: 0.12, gain: 0.7 });
  add(37.5, 'bass', { pitch: 'G2', seconds: 0.15, gain: 0.8 }); add(38, 'bass', { pitch: 'F2', seconds: 0.25, gain: 0.85 });
  each([36, 37.5, 38], 'kick', { gain: 0.88 }); each([37, 39], 'snap', { gain: 0.65 });
  add(37, 'slap', { pitch: 'D#3', gain: 0.65, pan: 0.2 }); add(38, 'slap', { pitch: 'C3', gain: 0.75, pan: -0.2 });
  pops([[36.5, 'G4'], [37.75, 'A#4'], [38.5, 'C5']], 0.75);
  add(39, 'sucker', { pitch: 'G5', gain: 1.1 }); add(39, 'swish', { seconds: 0.4, gain: 0.9 });     // 뽁 하고 뛰어오른다
  add(39.25, 'bass', { pitch: 'G1', seconds: 0.1, gain: 0.75 }); add(39.5, 'bass', { pitch: 'B1', seconds: 0.2, gain: 0.95 });
  return sounds;
}
