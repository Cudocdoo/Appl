// "테스트만 100번 넘게 한 이유"의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
export default function score({ story, toFrame, beats }) {
  const { hops, ...rest } = story;
  const frames = Object.fromEntries(Object.entries(rest).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return {
    ...frames,
    hops: hops.map(([beat, who, height]) => ({ frame: toFrame(beat), who, height })), // [바닥에 닿는 박자, 뛰는 물체, 높이]
    mixer: 'studio',
    silence: [[toFrame(story.freeze), toFrame(story.blink)], [toFrame(story.blink + 0.25), toFrame(story.stick)]], // 사이에 달칵 하나만
    lufs: -14.8,
    sounds: makeSounds({ story, toFrame, beats }),
  };
}

// 주인공은 두 마디짜리 베이스 한 소절. 첫 박부터 바로 달리고, 낮은 음과 옥타브 위를 빠르게 오간다.
const HOOK = [ // [박자, 반음(A에서), 길이(박), 세기, 미끄러짐]
  [0, 0, 0.3, 1], [0.75, 0, 0.12, 0.65], [1, 12, 0.14, 0.8], [1.5, 7, 0.25, 0.9], [2.25, 0, 0.12, 0.65], [2.5, 10, 0.25, 0.9], [3, 7, 0.2, 0.8], [3.5, 3, 0.3, 0.85, -1],
  [4, 0, 0.3, 1], [4.75, 0, 0.12, 0.65], [5, 12, 0.14, 0.8], [5.5, 10, 0.25, 0.9], [6.25, 7, 0.12, 0.65], [6.5, 5, 0.3, 0.95, -2], [7.25, 3, 0.12, 0.65], [7.5, -2, 0.3, 0.9],
];
const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
const fromA1 = (n) => NAMES[((n % 12) + 12) % 12] + (1 + Math.floor((n + 9) / 12)); // 옥타브 숫자는 C에서 바뀐다
// 묻는 동안은 단조, 답이 나오는 12박부터 장조. 음계 밖의 음은 가까운 음으로 옮긴다
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
const fit = (n, bright) => { const on = (k) => (bright ? MAJOR : MINOR).includes(((k % 12) + 12) % 12); return on(n) ? n : on(n + 1) ? n + 1 : n - 1; };
// 화음의 흐름: Am → (12박) A → F#m → D → E → A
const ROOT = [[0, 0], [12, 0], [16, -3], [20, 5], [24, 7], [26, 0]];

function makeSounds({ story, toFrame, beats }) {
  const sounds = [];
  const LEVEL = [[0, 0.84], [4, 0.8], [8, 0.78], [12, 1], [26, 0.86]];
  const last = (list, beat) => list.filter(([from]) => from <= beat).at(-1)[1];
  // 1/4박 자리는 반 프레임(16ms)만 늦춘다. onGrid는 그림과 만나는 소리라 늦추지 않는다
  const add = (beat, kind, { gain = 1, onGrid, ...options } = {}) => sounds.push({
    frame: toFrame(beat), kind, ...(beat % 0.5 && !onGrid ? { shift: 16 } : {}), ...options, gain: gain * last(LEVEL, beat),
  });
  const each = (list, kind, options) => list.forEach((b) => add(b, kind, options));
  const hook = (from, to, { gain = 1, bite = 1, start = from } = {}) => {
    for (let base = start; base < to; base += 8) for (const [b, n, long, v, slide = 0] of HOOK)
      if (base + b >= from && base + b < to) add(base + b, 'bass', { pitch: fromA1(fit(n + last(ROOT, base + b), base + b >= 12 && base + b < 26)), seconds: long * 0.533, gain: v * gain, slide, bite });
  };
  const hats = (from, to, gain) => { for (let b = from; b < to; b += 0.5) add(b + 0.25, 'hat', { gain: gain * (b % 1 ? 0.75 : 0.45), pan: 0.22 }); };
  const growl = (b, pitch, seconds, gain, slide = 0) => add(b, 'growl', { pitch, seconds, gain, slide });
  const guitar = (notes, gain) => notes.forEach(([b, pitch], i) => add(b, 'guitar', { pitch, gain, pan: i % 2 ? 0.5 : -0.5 }));

  // 1) 0~8박: 도입 없이 바로 달린다. 패치가 붙을 때마다 착, 떨어질 때마다 툭
  hook(0, 11);
  each([0, 2, 3.5, 4, 6, 7], 'kick', { gain: 1 }); each([1, 3, 5], 'snap', { gain: 0.9 });
  hats(0, 6, 0.8);
  const CLIMB = ['A4', 'A4', 'C5', 'C5', 'D5', 'D5', 'E5', 'E5', 'A4', 'C5', 'D5', 'E5', 'G5', 'E5', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'];
  story.tries.forEach((b, i) => add(b, b < 4 && b % 1 === 0 ? 'stick' : 'paper', { ...(b < 4 && b % 1 === 0 ? {} : { pitch: CLIMB[i], onGrid: true }), gain: i ? (b < 4 && b % 1 === 0 ? 0.75 : 1.05) : 1, pan: i ? (i % 2 ? 0.3 : -0.3) : 0 }));
  const Am = ['G3', 'C4', 'E4', 'B4'];
  add(0, 'chord', { pitches: Am, seconds: 0.35, gain: 0.8 }); each([2.25, 5.25], 'chord', { pitches: Am, seconds: 0.12, gain: 0.65 });
  add(4, 'chord', { pitches: ['F3', 'A3', 'C4', 'G4'], seconds: 0.35, gain: 0.8 });
  [6.5, 7, 7.25, 7.5, 7.75].forEach((b, i) => add(b, 'snap', { gain: 0.45 + 0.1 * i, onGrid: true }));
  add(7.75, 'swish', { seconds: 0.3, gain: 1.2 });                                                      // 화면이 휙 넘어간다

  // 2) 8~11박: 챙길 것이 쌓인다
  each([8, 9, 10], 'kick', { gain: 1 }); each([9], 'snap', { gain: 0.85 });
  add(8, 'book', { pitch: 'A2', gain: 1, pan: -0.35 }); add(8.5, 'tap', { pitch: 'E5', gain: 1, pan: 0.35 }); add(9, 'glass', { pitch: 'A5', gain: 0.8, pan: 0.35 });
  add(9.5, 'click', { gain: 1, pan: -0.35 });
  add(10, 'book', { pitch: 'C3', gain: 1 }); add(10.25, 'book', { pitch: 'E3', gain: 1, onGrid: true }); add(10.5, 'book', { pitch: 'G3', gain: 1 }); add(10.75, 'bell', { strikes: 2, gain: 0.6, onGrid: true });
  add(8, 'chord', { pitches: Am, seconds: 0.3, gain: 0.75 }); add(10, 'chord', { pitches: ['G#3', 'D4', 'E4', 'B4'], seconds: 0.35, gain: 0.85 });
  hats(8, 10, 0.8);

  // 3) 11~12박: 한 박만 비운다. 눈 깜빡
  add(story.blink, 'click', { gain: 0.6 });

  // 4) 12~26박: 착! 같은 소절이 장조로 돌아온다
  add(12, 'stick', { gain: 1.3 }); add(12, 'swish', { seconds: 0.4, gain: 1.2 }); add(12, 'air', { gain: 1.1 });
  hook(12, 26, { gain: 1.1, bite: 1.3 });
  for (let b = 12; b < 26; b++) if (b !== 19) add(b, 'kick', { gain: b % 2 ? 0.9 : 1.08 });
  each([14.5, 18.5, 22.5], 'kick', { gain: 0.8 });
  for (let b = 13; b < 26; b += 2) add(b, 'snap', { gain: 1.08 });
  hats(12, 26, 1);
  for (let b = 20.5; b < 26; b++) add(b, 'hat', { seconds: 0.13, gain: 0.7, pan: -0.25 });
  const VOICING = { 12: ['A3', 'C#4', 'E4', 'B4'], 16: ['F#3', 'A3', 'C#4', 'E4'], 20: ['F#3', 'A3', 'D4', 'E4'], 24: ['G#3', 'B3', 'E4', 'F#4'] };
  for (const [b, pitches] of Object.entries(VOICING)) {
    add(+b, 'chord', { pitches, seconds: 0.6, gain: 1, bright: 1.35 });
    if (+b !== 24) add(+b + 2.25, 'chord', { pitches, seconds: 0.13, gain: 0.75, bright: 1.3 });
  }
  add(13, 'tap', { pitch: 'A3', gain: 1.1, pan: -0.35 }); add(14, 'stick', { gain: 0.7 }); add(15, 'tap', { pitch: 'A3', gain: 0.8 });
  // 실패작이 개발자에게만 우수수. 음계를 타고 오르내린다
  const FALLS = ['C#5', 'E5', 'F#5', 'A5', 'C#6', 'A5', 'F#5', 'E5', 'C#5', 'B4', 'A4', 'F#4'];
  story.rain.forEach((b, i) => add(b, 'paper', { pitch: FALLS[i], gain: 0.75, pan: -0.45 + 0.03 * i, onGrid: true }));
  add(18, 'stick', { gain: 0.8, pan: 0.3 });
  add(20, 'book', { pitch: 'D3', gain: 1.25 }); add(20, 'air', { gain: 0.9 });
  add(22, 'stick', { gain: 0.8 }); add(24, 'stick', { gain: 0.7 }); add(24, 'air', { gain: 0.7 });
  guitar([[13.25, 'E5'], [13.75, 'C#5'], [15.25, 'A4'], [15.75, 'B4'], [19.25, 'C#5'], [19.5, 'E5'], [21.25, 'F#5'], [21.75, 'A5'], [23.25, 'F#5'], [23.5, 'D5'], [25.25, 'G#5'], [25.5, 'B5']], 0.75);
  growl(13.75, 'A2', 0.2, 0.9); growl(15.25, 'E3', 0.2, 0.95, -2); growl(19, 'F#2', 0.25, 0.95); growl(20.25, 'D3', 0.25, 1); growl(23, 'A2', 0.2, 0.95); growl(24.25, 'E3', 0.3, 1);

  // 5) 26~28박: 비트를 끊지 않고 처음으로 넘긴다
  hook(26, 28, { start: 20 });
  add(26, 'chord', { pitches: Am, seconds: 0.35, gain: 0.85 }); add(26, 'swish', { gain: 1, pan: 0.4 });
  each([26, 27.5], 'kick', { gain: 1 }); add(27, 'snap', { gain: 0.9 }); hats(26, 28, 0.8);
  add(27.5, 'snap', { gain: 0.5 }); add(27.75, 'snap', { gain: 0.7, onGrid: true });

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
