// "전화가 오면 생기는 일"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return {
    ...frames,
    mixer: 'studio',
    silence: [[toFrame(story.freeze), toFrame(story.peek2)], [toFrame(story.peek2 + 0.25), toFrame(story.pop)]], // 사이에 달칵 하나만
    lufs: -14.8,
    sounds: makeSounds({ story, toFrame, beats }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 거북이의 고개처럼 낮은 음과 높은 음을 번갈아 딛는다.
const HOOK = [ // [박자, 반음(B에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.3, 1], [0.75, 0, 0.12, 0.6], [1, 12, 0.14, 0.8], [1.5, 3, 0.2, 0.8], [2, 5, 0.25, 0.9], [2.75, 7, 0.12, 0.65], [3, 10, 0.3, 0.9, -2], [3.5, 7, 0.2, 0.75],
  [4, 0, 0.3, 1], [4.75, 0, 0.12, 0.6], [5, 12, 0.14, 0.8], [5.5, 10, 0.2, 0.85], [6, 7, 0.25, 0.9], [6.5, 5, 0.3, 0.9, -1], [7.25, 3, 0.12, 0.6], [7.5, -2, 0.3, 0.85],
];
const NAMES = ['B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#'];
const fromB1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 11) / 12)); // 옥타브 숫자는 C에서 바뀐다
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const fit = (n) => { const on = (k) => SCALE.includes(((k % 12) + 12) % 12); return on(n) ? n : on(n - 1) ? n - 1 : n + 1; };
// 화음의 흐름: Bm → (20박) G → A → Bm
const ROOT = [[0, 0], [20, -4], [24, -2], [26, 0]];

function makeSounds({ story, toFrame, beats }) {
  const sounds = [];
  const LEVEL = [[0, 0.84], [4, 0.8], [8, 0.78], [12, 0.82], [16, 1], [26, 0.86]];
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춘다. onGrid는 그림과 만나는 소리라 늦추지 않는다
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (list, kind, options) => list.forEach((b) => add(b, kind, options));
  const bass = (b, n, long, gain, slide = 0, bite = 1) => add(b, 'bass', { pitch: fromB1(n), seconds: long * 0.533, gain, slide, bite });
  const hook = (from, to, { gain = 1, bite = 1, start = from } = {}) => {
    for (let base = start; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK)
      if (base + b >= from && base + b < to) bass(base + b, fit(n + last(ROOT, base + b)), long, v * gain, slide, bite);
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  const growl = (b, pitch, seconds, gain, slide = 0) => add(b, 'growl', { pitch, seconds, gain, slide });
  const Bm = ['A3', 'D4', 'F#4', 'C#5'];

  // 1) 0~4박: 도입 없이 바로 디제잉
  hook(0, 4);
  each([0, 2, 3.5], 'kick', { gain: 1 }); each([1, 3], 'snap', { gain: 0.9 }); hats(0, 4, 0.8);
  add(0, 'chord', { pitches: Bm, seconds: 0.35, gain: 0.8 }); add(2.25, 'chord', { pitches: Bm, seconds: 0.12, gain: 0.65 });
  story.scratches.forEach((b) => add(b, 'scratch', { gain: 1, pan: -0.3, onGrid: true }));

  // 2) 4~8박: 전화가 울리고 판이 멈춘다. 벨이 박자를 이어받고, 킥은 심장처럼 두근거린다
  add(4, 'tapestop', { gain: 1 });
  story.rings.forEach((b, i) => { add(b, 'ring', { gain: 0.9, pan: 0.35, onGrid: true }); add(b, 'buzz', { gain: 0.5, pan: 0.35, onGrid: true }); });
  for (const b of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]) { add(b, 'kick', { gain: 0.85 }); add(b + 0.25, 'kick', { gain: 0.5 }); }
  add(story.hide, 'book', { pitch: 'B2', gain: 1 });                                              // 머리가 쏙
  add(story.phonesDrop, 'click', { gain: 1 });                                                    // 헤드폰이 등딱지에 걸린다

  // 3) 8~15박: 숨어서 기다린다. 베이스가 한 음으로 조마조마하게 돌아오고, 한 음씩 올라간다
  [[8, 0], [8.75, 0], [9.5, 0], [10.5, 0], [11.5, 0], [12, 2], [12.75, 2], [13, 3], [13.75, 3], [14, 5], [14.5, 6]]
    .forEach(([b, n]) => bass(b, n, 0.14, 0.75, 0, 0.6));
  add(story.peek[0], 'tap', { pitch: 'F#5', gain: 0.8 }); add(story.peek[1], 'book', { pitch: 'B2', gain: 0.8 });
  hats(12, 15, 0.8);
  each(story.scoots, 'shake', { gain: 1, pan: -0.3 });                                            // 슬금슬금
  add(12, 'chord', { pitches: ['A#3', 'E4', 'F#4', 'C#5'], seconds: 0.35, gain: 0.8 });           // 풀리지 않은 화음

  // 4) 15~16박: 한 박만 비운다. 눈만 빼꼼
  add(story.peek2, 'click', { gain: 0.6 });

  // 5) 16~26박: 같은 소절이 가장 크게. 자판 소리가 하이햇, 전송 소리가 심벌
  add(16, 'stick', { gain: 1.2 }); add(16, 'swish', { seconds: 0.35, gain: 1.2 }); add(16, 'air', { gain: 1.1 });
  hook(16, 26, { gain: 1.1, bite: 1.3 });
  for (let b = 16; b < 26; b++) add(b, 'kick', { gain: b % 2 ? 0.9 : 1.08 });
  each([18.5, 22.5], 'kick', { gain: 0.8 });
  for (let b = 17; b < 26; b += 2) add(b, 'snap', { gain: 1.08 });
  hats(18, 26, 1);
  const KEYS = ['E6', 'F#6', 'D6', 'A5', 'B5', 'F#6', 'A6'];
  story.types.forEach((b, i) => add(b, 'tick', { pitch: KEYS[i], gain: 1, pan: 0.3, onGrid: true }));
  add(story.send, 'send', { gain: 1.1, pan: 0.3 }); add(story.send, 'air', { gain: 0.8 });
  add(story.phonesOn, 'click', { gain: 1 });
  const VOICING = { 16: Bm, 20: ['G3', 'B3', 'D4', 'A4'], 24: ['G3', 'A3', 'C#4', 'E4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 1, bright: 1.35 });
    if (+b !== 24) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  // 말풍선 열 개가 서고, 일곱 개가 한 음씩 올라가며 켜진다
  add(story.bubbles, 'tap', { pitch: 'D4', gain: 1.1 });
  const COUNT = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'F#6'];
  story.lights.forEach((b, i) => add(b, 'tap', { pitch: COUNT[i], gain: 0.9, pan: -0.4 + 0.1 * i, onGrid: true }));
  growl(17.25, 'B2', 0.2, 0.9); growl(19.25, 'F#3', 0.2, 0.95, -2); growl(23, 'G2', 0.2, 0.95); growl(24.25, 'A2', 0.3, 1); growl(25, 'E3', 0.2, 0.95);

  // 6) 26~28박: 비트를 끊지 않고 처음으로. 휴대폰이 다시 떤다
  hook(26, 28, { start: 20 });
  add(26, 'chord', { pitches: Bm, seconds: 0.35, gain: 0.85 }); add(26, 'swish', { gain: 0.9 });
  each([26, 27.5], 'kick', { gain: 1 }); add(27, 'snap', { gain: 0.9 }); hats(26, 28, 0.8);
  add(story.buzz, 'buzz', { gain: 1.1, pan: 0.35 });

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
