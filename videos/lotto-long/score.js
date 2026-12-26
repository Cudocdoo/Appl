// 첫 롱폼의 안무 시간표와 소리. 박자를 프레임 번호로 바꾼다.
// 절에서는 두 박마다 심장 박동과 작은 물체 소리만 나고, 목소리가 멈추면 후렴에서 드럼이 전부 터진다.
// 후렴마다 북 가락이 다르다. 북과 물체 소리는 화면의 착지와 같은 박자를 쓴다.
const VOICE = [[1, 8683], [2, 18209], [3, 39813], [4, 57466], [5, 73939], [6, 91066], [7, 111440], [8, 133213], [9, 149423], [10, 166816], [11, 176733]];   // [절, 시작(ms)]
const VERSES = [[16, 31], [34, 57], [75, 94], [108, 125], [139, 153], [171, 191], [209, 226], [250, 262], [280, 295], [313, 323]];   // 심장 박동이 깔리는 곳

export default function score({ story, toFrame, beats }) {
  const frames = Object.fromEntries(Object.entries(story).map(([name, b]) => [name, Array.isArray(b) ? b.map(toFrame) : toFrame(b)]));
  return { ...frames, mixer: 'studio', lufs: -13.5, master: -15, silence: [[toFrame(story.hush), toFrame(story.drop)], [toFrame(330), toFrame(story.s11)]], voice: { folder: 'videos/lotto-long/voice/takes', rms: 0.13, takes: VOICE }, sounds: makeSounds({ s: story, toFrame, beats }) };
}

// 한 마디 북 가락 [박, 음]
const RIFF = {
  call: [[0, 'D2'], [0.75, 'D2'], [1.5, 'A2'], [2, 'D2'], [2.75, 'F2'], [3.25, 'A2'], [3.5, 'D3'], [3.75, 'F3']],
  flip: [[0, 'D2'], [0.5, 'A2'], [0.75, 'A2'], [1.5, 'D2'], [2.25, 'F2'], [2.5, 'F2'], [3.5, 'A2']],
  roll: [[0, 'F2'], [0.25, 'F2'], [1, 'D2'], [1.75, 'A2'], [2, 'F2'], [2.25, 'F2'], [3, 'D2'], [3.75, 'D3']],
  fall: [[0, 'F3'], [0.25, 'D3'], [0.5, 'A2'], [0.75, 'D2'], [2, 'D2'], [2.5, 'A2'], [2.75, 'F2'], [3.5, 'D2']],
};
const UP = ['D2', 'F2', 'A2', 'C3', 'D3', 'F3', 'A3', 'C4'], NOTE = ['D4', 'F4', 'G4', 'A4', 'C5', 'D5'], side = (i) => (i - 2.5) * 0.16;

function makeSounds({ s, toFrame, beats }) {
  const sounds = [], add = (b, kind, gain = 1, pan = 0, more = {}) => sounds.push({ frame: toFrame(b), kind, gain, pan, ...more });
  const tom = (b, pitch, gain = 1, pan = 0) => add(b, 'tom', gain, pan, { pitch });
  const ball = (b, i, gain = 1) => add(b, 'ball', 1.6 * gain, side(i), { pitch: NOTE[i] });
  const paper = (b, gain = 1, pan = 0) => add(b, 'paper', gain, pan);
  const boom = (b, g = 1) => { add(b, 'kick', 1.8 * g); tom(b, 'D2', 2 * g); add(b, 'snare', 1.1 * g); add(b, 'bass', 1.3 * g, 0, { pitch: 'D1', seconds: 0.6 }); };
  const fill = (from, long, g = 1) => { for (let i = 0; i < long * 4; i++) { const t = i / (long * 4); add(from + i / 4, 'snare', (0.45 + 0.7 * t) * g); tom(from + i / 4, UP[Math.floor(t * 8)], (0.9 + 0.4 * t) * g, i % 2 ? 0.3 : -0.3); } };
  // 후렴의 바탕: 북 가락, 킥, 스네어와 박수, 하이햇, 베이스. 베이스는 두 마디째에 내려앉는다
  function groove(from, to, name, g = 1, answer = ['D3', 'F3']) {
    for (let c = from; c < to; c += 4) {
      const go = (u, fn) => { if (c + u < to) fn(c + u); }, root = ((c - from) / 4) % 2 ? 'A#0' : 'D1';
      for (const [u, p] of RIFF[name]) go(u, (b) => tom(b, p, 1.25 * g, /3/.test(p) ? 0.3 : p === 'A2' ? 0.2 : -0.15));
      for (const [u, v] of [[0, 1], [0.75, 0.7], [2, 0.9], [2.75, 0.75]]) go(u, (b) => add(b, 'kick', 1.25 * v * g));
      for (const u of [1, 3]) go(u, (b) => { add(b, 'snare', 1.35 * g); add(b, 'snap', 1.1 * g, 0.1); });
      for (let u = 0.25; u < 4; u += 0.25) if (u % 1) go(u, (b) => add(b, 'hat', u % 0.5 ? 0.34 : 0.5, 0.3));
      for (const [u, v] of [[0, 1], [0.75, 0.6], [2.5, 0.85]]) go(u, (b) => add(b, 'bass', 1.15 * v * g, 0, { pitch: root, seconds: 0.3 }));
      [1.75, 3.75].forEach((u, i) => go(u, (b) => add(b, 'growl', 0.8 * g, -0.15, { pitch: answer[i], seconds: 0.16 })));
    }
  }

  // ── 절: 두 박마다 심장 박동 ──
  for (const [from, to] of VERSES) for (let b = from; b < to; b += 2) { add(b, 'kick', 0.42); add(b + 0.25, 'kick', 0.2); }

  // 1. 고르기: 발소리와 박수로 시작하고, 공마다 한 칸씩 오르는 북
  boom(0, 0.9);
  for (let b = 0; b < 14; b += 0.5) add(b, b % 1 ? 'hat' : 'step', b % 1 ? 0.6 : 0.8, b % 1 ? 0.3 : 0);
  for (let b = 1; b < 14; b += 2) { add(b, 'snap', 1); if (b < 8) add(b, 'snare', 0.7); }
  for (let c = 0; c < 8; c += 4) for (const [u, p] of RIFF.flip) tom(c + u, p, c ? 1.05 : 0.9, p === 'A2' ? 0.2 : -0.15);
  for (const b of [0.75, 2, 2.75, 4, 4.75, 6, 6.75]) add(b, 'kick', 1.05);
  s.pick.forEach((b, i) => { ball(b, i, 1.1); tom(b, UP[i], 1.7, side(i)); add(b, 'kick', 1.1); }); tom(14, 'D2', 1.6); add(14, 'kick', 1.3);
  s.fold.forEach((b) => paper(b, 0.7, 0.3));

  // 2. 사건: 용지와 돈이 놓이고, 50장이 쏟아진 다음 돈이 쪼개진다
  s.two.forEach((b, i) => paper(b, 0.8, i ? 0.3 : -0.3)); add(s.rich, 'book', 0.8, 0, { pitch: 'D3' });
  boom(58); s.wall.forEach((b, i) => { paper(b, 1.2, i % 2 ? 0.4 : -0.4); tom(b, UP[i], 1.4, i % 2 ? 0.3 : -0.3); });
  groove(60, 66, 'call', 0.95); fill(65, 1); boom(s.pot, 1.05); add(67, 'snare', 1.2); add(67, 'snap', 1);
  add(s.split - 0.25, 'chop', 1.3); boom(s.split, 1.1); for (let i = 1; i < 6; i++) paper(s.split + i / 4, 0.9, i % 2 ? 0.4 : -0.4); add(s.split, 'coin', 1.1, 0.2);
  groove(s.split, 74, 'call');

  // 3. 의심: 한 박마다 두 줄씩 뒤집히는 종이
  [0, 1, 2].forEach((i) => paper(s.dozen + i / 4, 0.55, side(i * 2))); for (let i = 0; i < 4; i++) paper(s.back + i / 4 - 0.5, 0.5, i % 2 ? 0.3 : -0.3);
  boom(95, 0.95); groove(95, 107, 'flip', 0.95, ['A2', 'D3']); for (let i = 0; i < 5; i++) { paper(s.flip + i, 1.6, -0.4 + i * 0.2); add(s.flip + i, 'chop', 0.6, -0.4 + i * 0.2); }
  boom(s.front, 0.95); add(s.front, 'stick', 1, 0.4); fill(106, 1, 0.9);

  // 4. 5위: 여섯 번 꽂히고, 이미 1등이었던 번호
  s.stairs.forEach((b, i) => { add(b, 'step', 0.6, (i - 2) * 0.15); tom(b, UP[i], 0.55); }); add(s.five, 'step', 0.7);
  s.c5.forEach((b, i) => { ball(b, i, 1.1); tom(b, UP[i], 1.7, side(i)); add(b, 'kick', 1); }); fill(129, 1, 0.9);
  boom(s.past); add(s.past, 'bell', 0.8, 0.3); groove(s.past, 138, 'roll', 0.95);

  // 5. 4위: 북 하나에 숫자 하나. 용지가 쏟아지는 동안 몰아친다
  s.c4.forEach((b, i) => { ball(b, i, 1.2); tom(b, UP[i], 1.85, side(i)); add(b, 'kick', 1.25); add(b + 0.5, 'snap', 0.8); if (i > 2) add(b + 0.75, 'hat', 0.5, 0.3); });
  for (let b = 160; b < 162; b += 0.5) paper(b, 0.9, b % 1 ? 0.4 : -0.4); fill(160, 2); boom(162, 1.1); groove(162, 170, 'call'); boom(s.m4, 1); paper(s.m4, 1.4, 0.3); fill(165, 1, 0.9);

  // 6. 3위와 2위: 위에서 아래로 떨어지는 북 여섯 번
  add(s.ask3 + 0.5, 'step', 0.5); s.say.forEach((b, i) => ball(b, i, 0.4)); add(s.sheet, 'book', 0.8, -0.2, { pitch: 'D3' });
  [[s.line3, 0.35], [s.line2, 0]].forEach(([at, pan]) => { for (let i = 0; i < 6; i++) { tom(at + i / 4, UP[7 - i], 1.75, pan); add(at + i / 4, 'chop', 0.8, pan); } boom(at + 1.5, 0.95); add(at + 2.25, 'kick', 0.9); add(at + 2.5, 'snare', 1); add(at + 2.5, 'snap', 0.9); });
  boom(s.join); groove(s.join + 2, 208, 'fall', 1, ['A2', 'F2']); add(s.join + 1, 'snare', 1.1); boom(s.m2, 1); paper(s.m2, 1.4, 0.2); fill(203, 1, 0.9);

  // 7. 1위: 줄을 긋다 지우고, 정적 다음에 가장 큰 북
  for (let i = 0; i < 6; i++) { add(s.trace + i / 4, 'chop', 0.3, -0.2); } for (let i = 0; i < 3; i++) add(s.erase + 0.25 + i / 4, 'swish', 0.3, -0.2, { seconds: 0.1 });
  add(s.podium, 'step', 0.7); for (let i = 0; i < 6; i++) ball(s.ask1 + i / 2, 0, 0.35);
  add(s.drop, 'air', 1.1); s.c1.forEach((b, i) => { ball(b, i, 1.4); tom(b, ['D2', 'A2', 'D2', 'A2', 'F2', 'D2'][i], 2.1, side(i)); add(b, 'kick', i ? 1.5 : 1.9); add(b, 'snare', 0.7); if (i % 2 === 0) add(b, 'bass', 1.3, 0, { pitch: 'D1', seconds: 0.35 }); });
  fill(232, 1, 1); boom(s.cheer[0], 1.2); groove(233, 249, 'call', 1.12); s.cheer.slice(1).forEach((b) => { ball(b, 5, 1.1); add(b, 'air', 0.6); });
  for (let b = s.rain1[0]; b < s.rain1[1]; b += 0.5) paper(b, 0.9, b % 1 ? 0.4 : -0.4); fill(240, 1, 1.05); fill(244, 1, 1.1); boom(s.m1, 1.25); paper(s.m1, 1.4, 0.3);

  // 8. 반대쪽: 텅 빈 데서 종이 한 장. 쉬었다가 219억이 떨어진다
  for (let b = 251; b < 261; b += 2) paper(b, 0.3, -0.35);
  add(s.lone, 'step', 1.1, 0.2); paper(s.lone, 1.6, 0.2); tom(s.lone, 'A2', 1); add(264.5, 'rim', 0.8, 0.2); add(265, 'snap', 0.8); add(266, 'rim', 1, -0.2); tom(266, 'D2', 1.1); add(266, 'kick', 0.9); add(267, 'snap', 0.9); add(267.5, 'rim', 0.8); add(268, 'kick', 0.9); tom(268, 'D2', 1.1);
  fill(269, 2, 1.05); boom(s.big, 1.35); add(s.big, 'air', 1); add(s.big, 'coin', 1.3, 0.3); groove(s.big, 279, 'roll', 1.08);

  // 9. 뜻: 돈이 나뉘고, 내 줄 위로 똑같은 줄이 쌓인다
  for (let b = 282; b < 295; b += 1) add(b, 'ball', 0.35, b % 2 ? 0.4 : -0.4, { pitch: 'D4' });
  boom(296); groove(296, 302, 'call', 0.95); add(s.cut[0], 'swish', 1.1, -0.3, { seconds: 0.6 }); for (let i = 0; i < 6; i++) paper(s.cut[0] + i / 2, 1, i % 2 ? -0.5 : -0.2);
  boom(s.mine, 0.9); ball(s.mine, 2, 1); for (const b of [303, 305]) { add(b, 'snare', 1); add(b, 'snap', 1); } for (const b of [302.75, 304, 304.75]) { add(b, 'kick', 1); tom(b, 'D2', 1.1); } fill(306, 1, 1);
  for (let i = 0; i < 4; i++) { const b = s.crowd[0] + [0, 0.75, 1.25, 2][i]; ball(b, i + 1, 1.2); tom(b, UP[i + 1], 1.7, i % 2 ? 0.25 : -0.25); } boom(307, 1.05); groove(307, 312, 'call', 1);

  // 10~11. 접어 둔 용지: 북에 맞춰 펴고, 정적 속 한마디, 두둥 탁
  paper(s.s10 + 0.5, 0.6, -0.2); ball(s.s10 + 1.5, 0, 0.4);
  s.open.slice(0, 2).forEach((b) => paper(b, 1.5, 0.2)); add(324, 'kick', 1.2); tom(324, 'D2', 1.6);
  for (let i = 0; i < 6; i++) { const b = s.open[1] + i / 2; ball(b, i, 1.2); tom(b, UP[i], 1.7, side(i)); add(b, 'kick', 1); } boom(328, 1.1); add(329, 'snap', 0.9);
  tom(s.s11, 'A2', 1.5); tom(s.s11 + 0.5, 'D2', 1.8); add(s.s11 + 0.5, 'kick', 1.5); add(s.s11 + 1, 'snare', 1.8); add(s.s11 + 1, 'snap', 1.5);
  [2.5, 3].forEach((u) => paper(s.s11 + u, 0.9, 0.1));

  // 같은 프레임에 같은 악기(북은 같은 음)가 겹치면 센 것만 남긴다
  const best = new Map();
  for (const c of sounds) { const key = `${c.frame} ${c.kind} ${c.kind === 'tom' ? c.pitch : ''}`; if (!best.has(key) || best.get(key).gain < c.gain) best.set(key, c); }
  return [...best.values()].filter((c) => c.frame < toFrame(beats));
}
