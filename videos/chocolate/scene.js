// "똑같은 초콜릿인데, 한국말로 하면 세 배래요.": 산호색 동전 하나가 AI가 세는 한 조각이다. 초콜릿 셋, Chocolate 하나.
// 바 하나는 여섯 칸 두 줄이라 둘이 똑같이 생겼다. 48박(답)에 왼쪽만 초|콜|릿으로 부러지고, 조각의 글자도 그때 처음 보인다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing, random } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.98, KO_X = 0.1, EN_X = 0.95, SMALL = 0.88;       // 처음과 마지막의 자리
const PAIR = 0.62;                                    // 둘만 있을 때 가운데에서 떨어진 거리
const KO = 19, EN = 14;                               // 35% 차이: 동전 열아홉 개와 열네 개
const W = 0.9, H = 0.42, D = 0.12, BROWN = '#6a3f2a';

// ── 초콜릿 바 ── 바닥이 0, 앞을 보고 선다. 세 토막이 이어져 있다
const cocoa = () => plastic(BROWN, { roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 });
const FONT = 'Pretendard Variable, Pretendard, sans-serif';
function label(parent, text, w, h, size, color, z, y) {      // 글자만 있는 투명한 판
  const map = drawing(w, h, 700, (pen, cw, ch) => { pen.clearRect(0, 0, cw, ch); pen.fillStyle = color; pen.font = `800 ${size * 700}px ${FONT}`; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(text, cw / 2, ch * 0.53); });
  const m = put(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), 0, y, z); m.castShadow = m.receiveShadow = false; return m;
}
function createBar(name, parts) {
  const g = new THREE.Group(), chunks = [0, 1, 2].map((i) => {
    const c = new THREE.Group(), w = W / 3; g.add(c); put(c, box(w - 0.002, H, D * 0.7, 0.012), cocoa(), 0, H / 2, 0);
    for (const x of [-1, 1]) for (const y of [-1, 1]) put(c, box(w / 2 - 0.02, H / 2 - 0.022, 0.05, 0.022), cocoa(), x * w / 4, H / 2 + y * H / 4, D * 0.35);
    c.userData.home = c.position.x = (i - 1) * w; return c;
  });
  const whole = put(g, box(W, H, D * 0.7 + 0.008, 0.012), cocoa(), 0, H / 2, 0);     // 부러지기 전까지 이음선을 가리는 통판
  const z = D * 0.35 + 0.032, CREAM = '#fff3dd';
  const words = parts.length === 3 ? parts.map((t, i) => label(chunks[i], t, W / 3, H, 0.25, CREAM, z, H / 2)) : [label(g, parts[0], W, H, parts[0].length > 4 ? 0.165 : 0.25, CREAM, z, H / 2)];
  const sleeve = new THREE.Group(), sw = W * 0.8; g.add(sleeve); sleeve.position.x = -W * 0.11;
  put(sleeve, box(sw, H + 0.03, D + 0.05, 0.014), matte('#eadbc0', { roughness: 0.75 }), 0, H / 2, 0.005);
  for (const y of [0.045, H - 0.045]) put(sleeve, box(sw + 0.002, 0.012, D + 0.054, 0.002), matte('#b99b72'), 0, y, 0.005);
  label(sleeve, name, sw, H, name.length > 4 ? 0.126 : 0.175, '#4a2c1e', D / 2 + 0.034, H / 2);
  return { g, chunks, words, sleeve, whole };
}
function createKnife() {   // 날 끝이 원점. 끝이 뾰족한 부엌칼
  const g = new THREE.Group(), blade = new THREE.Shape(); blade.moveTo(-0.62, 0.05); blade.quadraticCurveTo(-0.4, 0, 0, 0); blade.lineTo(0.42, 0); blade.lineTo(0.42, 0.3); blade.lineTo(-0.1, 0.3); blade.quadraticCurveTo(-0.45, 0.26, -0.62, 0.05);
  const edge = new THREE.Shape(); edge.moveTo(-0.6, 0.052); edge.quadraticCurveTo(-0.4, 0, 0, 0); edge.lineTo(0.42, 0); edge.lineTo(0.42, 0.05); edge.lineTo(0, 0.05); edge.quadraticCurveTo(-0.38, 0.05, -0.6, 0.052);
  const steel = (color) => plastic(color, { metalness: 0.35, roughness: 0.3 });
  put(g, new THREE.ExtrudeGeometry(blade, { depth: 0.016, bevelEnabled: false }), steel('#b9c1cb'), 0, 0, -0.008); put(g, new THREE.ExtrudeGeometry(edge, { depth: 0.02, bevelEnabled: false }), steel('#eef1f5'), 0, 0, -0.01);
  put(g, box(0.5, 0.1, 0.07, 0.03), plastic('#4a3f38', { roughness: 0.55 }), 0.66, 0.24, 0); for (const x of [0.56, 0.76]) put(g, new THREE.CylinderGeometry(0.013, 0.013, 0.074, 14), steel('#dfe3ea'), x, 0.24, 0).rotation.x = Math.PI / 2;
  g.rotation.y = -0.8;      // 초콜릿과 엇갈리게 비스듬히
  return g;
}

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  await document.fonts.load(`800 100px ${FONT}`, '초콜릿주세요Chocolate');
  const ko = createBar('초콜릿', ['초', '콜', '릿']), en = createBar('Chocolate', ['Chocolate']), please = [0, 1, 2].map(() => createBar('주세요', ['주세요'])), coins = createCoins(scene, 48);
  scene.add(ko.g, en.g, ...please.map((b) => b.g));
  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const drop = (f, at, from, long = 9) => { const t = clamp((at - f) / long); return from * t * t; };
  const pulse = (f, amount) => amount * Math.exp(-(((f % BEAT) + 0.5) / 3));
  const hop = (f, at, long, high) => high * Math.sin(Math.PI * clamp((f - at + long) / long));
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4)));
  const wrap = (f) => (f > N / 2 ? f - N : f);                                 // 첫 장면은 영상 끝에서 이어진다

  // ── 동전 탑 ── 새 동전이 옆에서 밑으로 끼어들며 음식을 한 칸 들어 올린다
  let used = 0;
  function tower(f, x, times, { side = 1, k = 0.92, out = 0, z = 0 } = {}) {
    const T = THICK * k, u = times.map((at) => smooth((f - at + 5) / 5)); let high = 0;
    for (let i = times.length - 1; i >= 0; i--) {
      if (f > times[i] - 5 && out < 1) coins.place(used++, { x: x + side * 0.75 * (1 - u[i]), z, y: T / 2 + high, k: k * (1 - out) * smooth(u[i] * 3) });
      high += u[i] * T;
    }
    return high * (1 - out);
  }

  // ── 글자 수: 아무것도 적지 않은 자판 ── 하나 끼어들 때마다 초콜릿이 한 칸 올라간다
  const KEY = 0.115, keyMat = plastic('#98a4b4', { roughness: 0.5 });
  const keys = [[s.koKeys, -1], [s.enKeys, 1]].map(([times, side]) => ({ times, side, list: times.map(() => { const m = put(scene, box(0.46, KEY - 0.012, 0.36, 0.035), keyMat); return m; }) }));
  function climb(f, { times, side, list }) {
    const out = smooth((f - s.page + 8) / 8), u = times.map((at) => smooth((f - at + 5) / 5)); let high = 0;
    for (let i = times.length - 1; i >= 0; i--) { const m = list[i]; m.visible = f > times[i] - 5 && out < 1; m.position.set(side * PAIR + side * 0.7 * (1 - u[i]), KEY / 2 + high * (1 - out), 0); m.scale.setScalar(Math.max((1 - out) * smooth(u[i] * 3), 1e-4)); high += u[i] * KEY; }
    return high * (1 - out);
  }
  // 값(동전)은 앞줄에 내려놓고 남겨 둔다. 높이는 글자 수, 동전은 값
  function setDown(f, x, n) {
    const t = smooth((f - s.koKeys[0] + 2 * BEAT) / BEAT), out = smooth((f - s.page + 8) / 8);
    for (let i = 0; i < n; i++) if (out < 1) coins.place(used++, { x: x + t * (i - (n - 1) / 2) * 0.3, z: 0.62 * t, y: mix(THICK * 0.92 * (i + 0.5), 0.036, t) + 0.25 * Math.sin(Math.PI * t), k: mix(0.92, 0.62, t) * (1 - out) });
    return n * THICK * 0.92 * (1 - t);
  }

  // ── 읽는 빛: 둘 위를 쓸고 지나간다 ──
  const beam = put(scene, new THREE.PlaneGeometry(0.05, 2.0), new THREE.MeshBasicMaterial({ color: '#7fa6d6', transparent: true, opacity: 0.8, depthWrite: false })); beam.castShadow = beam.receiveShadow = false;
  const glow = put(scene, new THREE.PlaneGeometry(0.5, 2.0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: drawing(0.5, 0.1, 400, (pen, w, h) => { const g = pen.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(127,166,214,0)'); g.addColorStop(1, 'rgba(127,166,214,0.5)'); pen.fillStyle = g; pen.fillRect(0, 0, w, h); }) })); glow.castShadow = glow.receiveShadow = false;
  function placeBeam(f) {
    const t = (f - s.scan + 4) / 40, on = smooth(t * 8) * (1 - smooth((t - 0.86) / 0.14)); beam.visible = glow.visible = t > 0 && t < 1; if (!beam.visible) return;
    const x = mix(-1.35, 1.35, smooth(t)); beam.position.set(x, 0.95, 0.62); glow.position.set(x - 0.25, 0.95, 0.61); beam.material.opacity = 0.8 * on; glow.material.opacity = on;
  }

  // ── 똑같은 물통 둘 ── 한 달 치. 한 모금마다 왼쪽이 35% 더 준다
  const TR = 0.33, TH = 1.15, FULL = 0.98, SIP = 0.105;
  const tanks = [-1, 1].map((side) => {
    const g = new THREE.Group(); scene.add(g);
    const water = put(g, new THREE.CylinderGeometry(TR - 0.03, TR - 0.03, 1, 48), plastic('#a9c3dc', { roughness: 0.2 }));
    const glass = put(g, new THREE.CylinderGeometry(TR, TR, TH, 56, 1, true), new THREE.MeshPhysicalMaterial({ color: '#dfe8f0', transparent: true, opacity: 0.26, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), 0, TH / 2, 0); glass.castShadow = false;
    for (const y of [0.02, TH]) put(g, new THREE.CylinderGeometry(TR + 0.02, TR + 0.02, 0.045, 56), plastic('#c5ccd6', { roughness: 0.4 }), 0, y, 0);
    return { g, water, side };
  });
  const tankTop = (f) => (TH + 0.022) * rise(f, s.tank, 9) * (1 - smooth((f - s.board + 8) / 8));
  function placeTanks(f) {
    const up = tankTop(f) / (TH + 0.022);
    for (const { g, water, side } of tanks) {
      g.visible = up > 0.01; if (!g.visible) continue;
      const level = Math.max(0.02, FULL - s.sip.reduce((sum, at) => sum + rise(f, at + 5, 8), 0) * SIP * (side < 0 ? KO / EN : 1));
      g.position.set(side * PAIR, 0, 0); g.scale.set(1, Math.max(up, 1e-4), 1); water.scale.y = level; water.position.y = 0.045 + level / 2;
    }
  }

  // ── 같은 글 두 장 ── 줄 모양만 있는 종이. 동전 탑 뒤에 선다
  const PW = 0.86, PH = 1.2, text = drawing(PW, PH, 500, (pen, w, h) => { pen.fillStyle = '#ffffff'; pen.fillRect(0, 0, w, h); for (let i = 0; i < 13; i++) { pen.fillStyle = i ? '#c9ced6' : '#9aa3b0'; pen.fillRect(w * 0.12, h * (0.09 + i * 0.066), w * (i ? 0.76 - 0.3 * ((i * 5) % 4 === 3) : 0.42), h * 0.018); } });
  const pages = [-1, 1].map((side) => { const g = new THREE.Group(); put(g, box(PW + 0.02, PH + 0.02, 0.02, 0.008), matte('#e4e7eb'), 0, PH / 2, 0); const face = put(g, new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: text, toneMapped: false }), 0, PH / 2, 0.0115); face.castShadow = face.receiveShadow = false; scene.add(g); return { g, side }; });
  function placePages(f) {
    const out = smooth((f - s.tank + 9) / 8);
    for (const { g, side } of pages) { const at = s.page + (side > 0 ? BEAT : 0); g.visible = f > at - 9 && out < 1; if (!g.visible) continue; g.position.set(side * PAIR, drop(f, at, 3.4) + 2.4 * out * out, -0.42); g.rotation.set(-0.06, 0, spring(f - at, 0.06) * side); g.scale.setScalar(Math.max(1 - smooth((out - 0.4) / 0.6), 1e-4)); }
  }
  const countKo = Array.from({ length: KO }, (_, i) => s.count + i * 4), countEn = countKo.slice(0, EN);

  // ── 도마와 칼 ──
  const board = new THREE.Group(), BH = 0.09; scene.add(board);
  put(board, box(2.85, BH, 0.9, 0.04), plastic('#d9bd94', { roughness: 0.6, clearcoat: 0.1 }), 0, BH / 2, 0);
  for (const z of [-0.22, 0.02, 0.26]) put(board, box(2.7, 0.004, 0.012, 0.001), matte('#cbab7d'), 0, BH + 0.001, z);
  const knife = createKnife(); scene.add(knife);
  const SIDE = 0.69, BIG = 1.2, GAP = 0.07, bits = (i, f) => (i - 1) * (W / 3) + s.chop.reduce((sum, at, k) => sum + (i > k ? 0.5 : -0.5) * smooth((f - at + 1) / 5), 0) * GAP;   // 부러진 자리에서 양쪽으로 벌어진다
  function placeBoard(f) {
    const out = smooth((f - s.gather + 9) / 9); board.visible = f > s.board - 9 && out < 1; if (!board.visible) return;
    board.position.set(0, drop(f, s.board, 3), 0.05); squash(board, spring(f - s.board, 0.2) + s.chop.reduce((q, at) => q + spring(f - at, 0.09), 0), 1 - out);
  }
  function placeKnife(f) {   // 두 번 자르고, 세 번째는 통째인 쪽에 맞아 튕긴다
    const hits = [...s.chop, s.ting], X = [-SIDE - (W / 6) * BIG, -SIDE + (W / 6) * BIG, SIDE], low = [BH, BH, BH + H * BIG], off = smooth((f - s.ting - 1) / 10), next = hits.findIndex((at) => at >= f), i = next < 0 ? 2 : next, at = hits[i], before = hits[i - 1];
    knife.visible = f > hits[0] - 6 && off < 1; if (!knife.visible) return;
    let y = low[i], x = X[i];
    if (f < at) { if (before === undefined) y += 2.4 * clamp((at - f) / 6) ** 2; else { const t = clamp((f - before) / (at - before)); y = mix(low[i - 1], low[i], t) + (i === 2 ? 1.0 : 0.8) * Math.sin(Math.PI * t ** 1.5); x = mix(X[i - 1], X[i], smooth((t - 0.15) / 0.6)); } }
    knife.position.set(x + 0.02, y + 2.6 * off * off, 0.12); knife.rotation.z = 0.12 * clamp(y - low[i]) + 0.9 * off; knife.scale.setScalar(0.85);
  }

  // ── 읽는 기계 ── 조각 하나에 고개 한 번
  const reader = new THREE.Group(), head = new THREE.Group(), shell = plastic('#c3cbd6', { roughness: 0.35 }); scene.add(reader);
  put(reader, new THREE.CylinderGeometry(0.17, 0.19, 0.06, 40), shell, 0, 0.03, 0); put(reader, new THREE.CylinderGeometry(0.035, 0.035, 1.5, 24), plastic('#b6bec9', { roughness: 0.35 }), 0, 0.78, 0);
  reader.add(head); head.position.y = 1.52; put(head, box(0.5, 0.3, 0.34, 0.1), shell, 0, 0, 0.12); put(head, box(0.38, 0.18, 0.02, 0.05), plastic('#38414d', { roughness: 0.2 }), 0, 0, 0.29);
  const eyes = [-0.075, 0.075].map((x) => { const e = put(head, new THREE.CapsuleGeometry(0.017, 0.035, 6, 14), new THREE.MeshBasicMaterial({ color: '#dff0ff' }), x, 0, 0.305); e.castShadow = false; return e; });
  function placeReader(f) {
    const k = rise(f, s.swap, 9) * (1 - smooth((f - s.home + 8) / 8)); reader.visible = k > 0.01; if (!reader.visible) return;
    reader.position.set(0, 0, -0.45); reader.scale.setScalar(Math.max(k, 1e-4));
    const go = (at, long = 8) => smooth((f - at + long) / long);
    // 왼쪽(-1)과 오른쪽(1) 가운데 어디를 보는지
    const turn = -go(s.readKo[0]) + 2 * go(s.readPl) - 1 * go(s.gather) + go(s.pile[0]) - 2 * go(s.glance);
    const nod = [...s.readKo, s.readPl, ...s.more, ...s.pile].reduce((q, at) => q + hop(f, at + 4, 8, 1), 0);
    head.position.set(0.1 * turn - 0.3 * go(s.more[0]) * (1 - go(s.gather)), 1.52 - 0.09 * nod, 0); head.rotation.set(0.32 + 0.16 * nod, 0.6 * turn, -0.12 * turn);
    const blink = 1 - 0.85 * hop(f, s.glance + 8, 6, 1); eyes.forEach((e) => { e.scale.y = blink; });
  }

  // ── 읽은 글 더미 ── 오른쪽(영어)이 훨씬 높이 쌓인다
  const SHEET = 0.15, stack = (side, times) => times.map((at, i) => { const g = new THREE.Group(); scene.add(g); put(g, box(1.02, SHEET - 0.01, 0.6, 0.012), matte('#f3f4f6'), 0, 0, 0); for (const y of [-0.045, -0.015, 0.015, 0.045]) put(g, box(1.024, 0.005, 0.604, 0.001), matte('#c3c9d2'), 0, y, 0); return { g, at, x: side * 0.86 + 0.03 * (random(i, side + 5) - 0.5), turn: 0.1 * (random(i, side + 8) - 0.5) }; });
  const less = stack(-1, [s.gather]), more = stack(1, [s.gather, ...s.pile.flatMap((at) => [at, at + BEAT / 2])]);
  function placeStack(f, list) {
    const out = smooth((f - s.home + 8) / 8), u = list.map(({ at }) => smooth((f - at + 5) / 5)); let high = 0;
    for (let i = list.length - 1; i >= 0; i--) { const { g, x, turn } = list[i]; g.visible = u[i] > 0 && out < 1; g.position.set(x + Math.sign(x) * 0.7 * (1 - u[i]), SHEET / 2 + high * (1 - out), 0); g.rotation.y = turn; g.scale.setScalar(Math.max((1 - out) * smooth(u[i] * 3), 1e-4)); high += u[i] * SHEET; }
    return high * (1 - out);
  }

  // ── 두 초콜릿 ── 어디에 있는지는 이 함수가 모두 정한다. side -1이 한국말, 1이 영어
  function placeBar(f, bar, side) {
    const left = side < 0, g0 = wrap(f), start = f < N / 2, gone = smooth((f - s.leave + 5) / 12), PX = side * PAIR;
    let x = PX, y = 0, z = 0, k = 1, tilt = -side * 0.03 * Math.sin((Math.PI * f) / BEAT), q = pulse(f, 0.03), bare = 0;
    const mine = left ? [...s.coins.map((c) => c - N), s.last] : [s.one - N], land = left ? s.koDown : s.enDown;
    if (f < s.page) {
      x = mix(left ? KO_X : EN_X, PX, gone); k = mix(SMALL, 1, gone);
      y = f < s.koKeys[0] - 2 * BEAT ? tower(g0, x, mine) : setDown(f, x, mine.length) + climb(f, keys[left ? 0 : 1]);
      mine.forEach((at) => { q += spring(g0 - at, 0.1); }); (left ? s.koKeys : s.enKeys).forEach((at) => { q += spring(f - at, 0.07); });
      const at = s.read[left ? 0 : 1]; y += hop(f, at + 8, 12, 0.13); q += spring(f - at - 8, 0.14);
    } else if (f < s.tank - 9) {
      y = tower(f, x, left ? countKo : countEn, { side, k: 0.86 });
    } else if (f < s.board - 9) {
      const t = smooth((f - s.tank + 9) / 9), top = (left ? KO : EN) * THICK * 0.86; if (t < 1) tower(f, x, left ? countKo : countEn, { side, k: 0.86, out: t });
      y = t < 1 ? mix(top, TH + 0.022, t) : tankTop(f); s.sip.forEach((at) => { y += hop(f, at, 9, 0.12); q += spring(f - at, 0.12); });
    } else if (f < s.gather) {
      const t = clamp((f - s.board + 9) / (land - s.board + 9)); bare = smooth((f - land + 3) / 9);
      x = mix(PX, side * SIDE, smooth(t)); y = mix(TH + 0.022, BH, t * t) + 0.35 * Math.sin(Math.PI * t); k = mix(1, BIG, smooth(t)); z = 0.12 * t; q += spring(f - land, 0.16); if (t >= 1) tilt = 0;
      if (t >= 1 && (f < s.hush || f > s.drop)) y += 0.035 * Math.abs(Math.sin((Math.PI * f) / BEAT));
      if (!left) { q += spring(f - s.ting, 0.22); const away = smooth((f - s.swap + 8) / 9); y += 1.6 * away * away; k *= 1 - away; }
      const join = smooth((f - s.gather + 7) / 7); if (left) { k = mix(k, 1, join); x = mix(x, side * 0.86, join); }
    } else if (f < s.home + 2) {
      x = side * 0.86; y = placeStack(f, left ? less : more); k = (left ? 1 : rise(f, s.gather + 6, 8)) * (1 - smooth((f - s.home + 8) / 8)); q += spring(f - s.gather, 0.14); (left ? [s.glance] : s.pile).forEach((at) => { q += spring(f - at, 0.1); });
    } else {
      const at = left ? s.koIn : s.enIn; x = left ? KO_X : EN_X; k = f > at - 10 ? SMALL : 0; y = drop(f, at, 3, 10) + (k ? tower(f, x, left ? [...s.coins, s.last + N] : [s.one]) : 0);
      q += spring(f - at, 0.2); (left ? [...s.coins, s.last + N] : [s.one]).forEach((c) => { q += spring(f - c, 0.1); });
    }
    if (f >= s.gather - 7) bare = Math.min(bare, 1 - smooth((f - s.gather + 7) / 7));
    // 새 일이 없는 박에는 둘이 번갈아 뛴다: 글자를 다 센 뒤(10~13박), 동전 탑이 다 선 뒤(25~27박)
    const n = Math.floor(f / BEAT), idle = (n >= 10 && n < 13) || (n >= 25 && n < 27);
    if (idle && n % 2 === (left ? 0 : 1)) y += hop(f, (n + 1) * BEAT, BEAT, 0.2);
    if (((n >= 11 && n < 14) || (n >= 26 && n < 28)) && (n - 1) % 2 === (left ? 0 : 1)) q += spring(f - n * BEAT, 0.12);
    dress(bar, { x, y, z, k, tilt, q, bare, f });
    if (left) { const cut = f >= s.chop[0] - 1 && f < s.gather + 1; bar.whole.visible = !cut; bar.chunks.forEach((c, i) => { const join = smooth((f - s.gather + 7) / 7); c.position.x = cut ? mix(bits(i, f), c.userData.home, join) : c.userData.home; c.position.y = cut ? s.chop.reduce((sum, at) => sum + (f >= at ? hop(f, at + 8, 8, 0.05 + 0.05 * random(i, at)) : 0), 0) + s.readKo.reduce((sum, at, n) => sum + (n === i ? hop(f, at + 6, 9, 0.12) : 0), 0) : 0; }); }
  }
  function dress(bar, { x, y, z, k, tilt, q, bare, f }) {     // bare 1이면 포장지가 벗겨졌다. 글자는 답(48박)부터 보인다
    bar.g.visible = k > 0.01; if (!bar.g.visible) return;
    bar.g.position.set(x, y, z); bar.g.rotation.set(-0.05, 0, tilt); squash(bar.g, q, k);
    bar.sleeve.visible = bare < 1; bar.sleeve.position.y = 0.9 * bare * bare; bar.sleeve.scale.setScalar(Math.max(1 - bare, 1e-4));
    const show = bare > 0.5 && f >= s.drop ? 1 : 0; bar.words.forEach((w) => { w.visible = show > 0; });
  }
  // 자주 본 말: 통째로 한 조각. 64박부터 같은 바가 또, 또 온다
  function placePlease(f) {
    const out = smooth((f - s.gather + 8) / 8);
    please.forEach((bar, i) => { const at = i ? s.more[i - 1] : s.please, k = f > at - 10 ? BIG * (1 - out) : 0; dress(bar, { x: SIDE, y: BH + i * (H * BIG + 0.012) + drop(f, at, 2.6, 10) + (i ? 0 : hop(f, s.readPl + 6, 9, 0.12)) + (f > at ? 0.03 * Math.abs(Math.sin((Math.PI * f) / BEAT)) : 0), z: 0.12, k, tilt: 0, q: spring(f - at, 0.16) + s.more.reduce((q, m) => q + (m > at ? spring(f - m, 0.08) : 0), 0), bare: 1, f }); });
  }
  // 조각마다 동전 하나
  function placePay(f) {
    const pay = (at, x, end) => { const out = smooth((f - end + 9) / 9); if (f > at - 9 && out < 1) coins.place(used++, { x, z: 0.74, y: 0.036 + drop(f, at, 2.6), a: clamp((at - f) / 9) * Math.PI, k: 0.62 * (1 - out) }); };
    const under = (i) => -SIDE + bits(i, s.ting) * BIG;
    s.payKo.forEach((at, i) => pay(at, under(i), s.swap)); pay(s.payEn, SIDE, s.swap);
    s.readKo.forEach((at, i) => pay(at + 4, under(i), s.gather)); pay(s.readPl + 4, SIDE, s.gather);
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4; used = 0;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    for (const { list } of keys) list.forEach((m) => { m.visible = false; }); for (const { g } of [...less, ...more]) g.visible = false;
    placeBar(f, ko, -1); placeBar(f, en, 1); placePlease(f); placeBeam(f); placeTanks(f); placePages(f); placeBoard(f); placeKnife(f); placeReader(f); placePay(f);
    for (let i = used; i < 48; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  let ready = false;
  function overlay() {
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96];                                                    // 줄마다 [글자 크기, 내려오는 만큼]
    const PLACE = { 0: [88, -14], 1: [88, 100], 2: TOP, 3: UNDER, 9: TOP, 10: UNDER, 17: TOP, 18: UNDER, 13: [116, 0] };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
