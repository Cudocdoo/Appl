// "운동할 나": 동전 하나가 만 원. 월 회원권 일곱 닢은 그대로 있고, 갈 때마다 내는 돈만 간 횟수만큼 쌓인다.
// 아홉 번 갈 줄 알았을 때는 회원권이 낮고(이득), 네 번이 되면 회원권이 세 닢 높다(손해).
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, RADIUS, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                     // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const K = 1.45, H = THICK * K, R = RADIUS * K;     // 동전 배율과 그때의 두께, 반지름
const STRIDE = 1.1;                                // 운동할 나: 한 박에 벨트가 흐르는 거리
const SLOTH_X = -0.72, SIDE_X = 0.86;
const LABEL = [18, 19, 20];                        // 탑 밑에 붙는 이름 (자막 순서)

// 운동화: 발끝이 오른쪽(+x), 바닥이 0, 길이 약 0.92. 가로로 자른 단면을 이어 만든다
export function createShoe() {
  const group = new THREE.Group(), L = 0.92, ROWS = 48, COLS = 28;
  const lerp = (keys, u) => { const i = Math.max(1, keys.findIndex(([at]) => at >= u)), [a, p] = keys[i - 1], [b, q] = keys[i]; return mix(p, q, smooth((u - a) / (b - a))); };
  const wide = (u) => lerp([[0, 0.085], [0.12, 0.128], [0.42, 0.115], [0.72, 0.162], [0.9, 0.135], [1, 0.05]], u) * Math.min(1, Math.sqrt(Math.min(u, 1 - u) / 0.035 + 0.02));
  const high = (u) => lerp([[0, 0.3], [0.05, 0.37], [0.3, 0.35], [0.42, 0.3], [0.68, 0.18], [0.88, 0.14], [1, 0.05]], u);
  const at = [], index = [];
  for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) {
    const u = i / ROWS, v = (Math.PI * j) / COLS, c = Math.cos(v), n = Math.sin(v);
    at.push((u - 0.5) * L, 0.09 + high(u) * Math.pow(n, 0.62), Math.sign(c) * Math.pow(Math.abs(c), 0.72) * wide(u) * (1 - 0.32 * Math.pow(n, 3) * (u < 0.4 ? 1 : 0.4)));
    if (i < ROWS && j < COLS) { const a = i * (COLS + 1) + j, b = a + COLS + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  put(group, g, new THREE.MeshStandardMaterial({ color: '#cdd4e0', roughness: 0.75, side: THREE.DoubleSide }));
  const outline = new THREE.Shape(), top = [], bottom = [];
  for (let i = 0; i <= 60; i++) { const u = i / 60, w = wide(u) + 0.012; top.push([(u - 0.5) * L * 1.02, w]); bottom.unshift([(u - 0.5) * L * 1.02, -w]); }
  [...top, ...bottom].forEach(([x, z], i) => (i ? outline.lineTo(x, z) : outline.moveTo(x, z)));
  const sole = put(group, new THREE.ExtrudeGeometry(outline, { depth: 0.075, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 4 }), plastic('#f7f8fa'), 0, 0.09, 0);
  sole.rotation.x = Math.PI / 2;
  // 발목 구멍, 끈, 뒤꿈치 띠
  const hole = put(group, new THREE.SphereGeometry(1, 32, 20), matte('#4a505c'), -0.27, 0.425, 0); hole.scale.set(0.135, 0.045, 0.07); hole.rotation.z = -0.1;
  for (let i = 0; i < 4; i++) {
    const u = 0.5 + i * 0.062, lace = put(group, new THREE.CapsuleGeometry(0.0135, 0.115, 6, 12), plastic('#ffffff'), (u - 0.5) * L, 0.095 + high(u), 0);
    lace.rotation.set(Math.PI / 2, 0, 0);
  }
  for (const side of [-1, 1]) { const band = put(group, box(0.055, 0.2, 0.012, 0.005), plastic('#8a93a5'), -0.02, 0.2, side * 0.128); band.rotation.set(-side * 0.16, 0, -0.42); }
  return group;
}

// 러닝머신: 앞(계기판)이 오른쪽. 바닥이 0, 길이 약 1.7
function createTreadmill() {
  const group = new THREE.Group(), body = plastic('#c3c8d2'), dark = matte('#575d69'), light = plastic('#e3e6ec');
  put(group, box(1.72, 0.13, 0.66, 0.05), body, 0, 0.09, 0);
  const marks = drawing(1.5, 0.5, 256, (pen, w, h) => { pen.fillStyle = '#4b515c'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#7a818f'; for (let i = 0; i < 3; i++) pen.fillRect((i / 3) * w, 0, w * 0.03, h); });
  marks.wrapS = THREE.RepeatWrapping;
  const belt = put(group, new THREE.PlaneGeometry(1.5, 0.46), new THREE.MeshStandardMaterial({ map: marks, roughness: 0.85 }), -0.05, 0.158, 0);
  belt.rotation.x = -Math.PI / 2; belt.castShadow = false;
  for (const z of [-0.29, 0.29]) {
    const post = put(group, new THREE.CapsuleGeometry(0.032, 0.92, 8, 20), body, 0.74, 0.6, z); post.rotation.z = -0.1;
    const rail = put(group, new THREE.CapsuleGeometry(0.026, 0.42, 8, 20), dark, 0.56, 0.93, z); rail.rotation.z = Math.PI / 2;
  }
  const panel = put(group, box(0.07, 0.3, 0.68, 0.03), light, 0.8, 1.13, 0); panel.rotation.z = -0.35;
  const screen = put(group, box(0.012, 0.17, 0.4, 0.005), dark, 0.762, 1.145, 0); screen.rotation.z = -0.35;
  return { group, marks };
}

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const coins = createCoins(scene, 17), mill = createTreadmill(), stomp = createShoe(), pair = [createShoe(), createShoe()];
  scene.add(mill.group, stomp);
  const runner = new THREE.Group(); runner.add(...pair); scene.add(runner);
  const ruler = put(scene, box(1, 0.016, 0.016, 0.004), new THREE.MeshBasicMaterial({ color: '#3a3f49' })); ruler.castShadow = false; ruler.receiveShadow = false;

  const rise = (f, at, len = 7) => smooth((f - at + len) / len);                                  // at에 딱 도착한다
  const hits = (f, times, power) => times.reduce((sum, t) => sum + spring(f - t, power), 0);
  const drop = (f, at, height, len = 9) => height * clamp((at - f) / len) ** 2;                   // at에 바닥에 닿는다
  const VISITS = [s.step, ...s.steps];                                                            // 한 번 갈 때마다 동전 하나
  const middle = (f) => rise(f, s.center, 14);
  const leftX = (f) => mix(mix(0, -0.95, rise(f, s.aside, 10)), -0.56, middle(f));
  const rightX = (f) => mix(0.06, 0.62, middle(f));
  const PILE_X = -1.42;

  function placeCoins(f) {
    const gone = smooth((f - s.clear - 2) / 8), L = leftX(f), X = rightX(f);
    const bopL = hits(f, [s.bop, s.gain], 0.05);
    // ── 월 회원권: 일곱 닢 ──
    s.fee.forEach((at, i) => {
      let p = { x: L, y: (H / 2 + i * H) * (1 + bopL) + drop(f, at, 3.2), k: f > at - 9 ? K : 0 };
      if (i >= 4) {                                                                             // 넘친 세 닢: 튀어나와 옆에 쌓였다가 러닝머신 위로 간다
        const n = i - 4, out = s.extra[2 - n], t = clamp((f - out + 9) / 9), pile = { x: PILE_X, y: H / 2 + (2 - n) * H };
        p.x = mix(p.x, pile.x, t); p.y = mix(p.y, pile.y, t) + 0.45 * 4 * t * (1 - t); p.a = t * Math.PI * 2;
        const start = s.clear + n * 3, u = clamp((f - start) / 20), e = smooth(u), row = (n - 1) * 0.7;
        p.x = mix(p.x, row, e); p.y = mix(p.y, 0.18 + R + 0.02, e) + 0.5 * 4 * u * (1 - u); p.stand = smooth(u * 1.4); p.a -= u * Math.PI * 2;
        const melt = smooth((f - s.run + 7) / 7);                                               // 가운데로 모여 운동화가 된다
        p.x = mix(p.x, 0, melt); p.turn = melt * 5; p.k = p.k * (1 - melt);
      } else { p.k *= 1 - gone; p.y *= 1 - gone; }
      coins.place(i, p);
    });
    // ── 갈 때마다 낸 돈: 아홉 닢까지 쌓였다가 넷만 남는다 ──
    const held = Math.min(f, s.stop), grow = smooth((held - s.shake + 12) / (s.stop - s.shake + 12));
    const lean = f < s.four ? -Math.cos((Math.PI * held) / BEAT) * (held > s.shake - 12 ? 0.3 * grow ** 1.5 : 0) : 0;
    VISITS.forEach((at, i) => {
      let p = { x: X + lean * (i / 8) ** 1.6, y: H / 2 + i * H + drop(f, at, 1.5), k: f > at - 9 ? K : 0, a: -lean * 0.25 * (i / 8) };
      if (i >= 7) p.y += (0.16 + 0.06 * (i - 7)) * s.over.reduce((sum, t) => sum + Math.max(0, Math.sin(Math.PI * clamp((f - t + 4) / 9))), 0);
      if (i >= 4 && f > s.four) {
        const t = f - s.four, n = i - 4, x0 = X + 0.3 * (i / 8) ** 1.6, y0 = p.y, G = 0.0105, vy = 0.03 + 0.012 * n;
        const vx = 0.03 + 0.021 * n * (0.6 + 0.6 * random(n, 3)), vz = [0.012, -0.02, 0.022, -0.012, 0.006][n];
        const land = (vy + Math.sqrt(vy * vy + 4 * G * (y0 - H / 2))) / (2 * G), HOP = 15, after = t - land;
        p.y = after < 0 ? y0 + vy * t - G * t * t : H / 2 + (after < HOP ? 0.24 * 4 * (after / HOP) * (1 - after / HOP) : 0);
        const go = Math.min(t, land) + (after > 0 ? 11 * (1 - Math.exp(-after / 11)) : 0);
        p.x = x0 + vx * go; p.z = vz * go; p.a = -Math.PI * 2 * smooth(t / (land + HOP)) * (n % 2 ? 2 : 1); p.turn = n;
        p.k = K * (1 - smooth((f - s.swept + 8) / 9));
      } else { p.k *= 1 - gone; p.y *= 1 - gone; }
      coins.place(7 + i, p);
    });
    // ── 마지막: 나무늘보 곁의 한 닢 ──
    coins.place(16, { x: 0.52, y: R + 0.02 + drop(f, s.home + 4, 3.4), stand: 1, k: f > s.home - 5 && f < s.again ? K * (1 - smooth((f - s.swap + 3) / 7)) : 0 });
    coins.done();
  }

  function placeRuler(f) {
    const first = f < s.stop, on = first ? s.gain : s.line, off = first ? s.off : s.clear - 1, h = (first ? 7 : 4) * H;
    const grow = rise(f, on, 6), a = Math.min(leftX(f), rightX(f)) - R - 0.12, b = rightX(f) + R + 0.12;
    ruler.visible = grow > 0 && f < off + 6;
    ruler.scale.set(Math.max((b - a) * grow, 1e-4), 1 - smooth((f - off) / 6) || 1e-4, 1);
    ruler.position.set(a + ((b - a) * grow) / 2, h + 0.004, R + 0.02);
  }

  function placeShoes(f) {
    // 디디는 운동화: 박자마다 발을 들었다가 쿵 디딘다
    const next = VISITS.find((t) => t > f) ?? 1e6, lift = next < 1e6 && f > s.step ? Math.sin(Math.PI * clamp((f - next + 11) / 11)) : 0;
    const away = smooth((f - s.go) / 30), turn = smooth((f - s.go) / 10);
    const hop = Math.max(0, Math.sin(Math.PI * clamp((f - s.gain + 9) / 9)));                      // "이득!"에 신나서 한 번 뛴다
    stomp.visible = f > s.step - 12 && away < 1;
    const push = hits(f, [...VISITS, s.gain], 0.16), k = 0.92 * (1 - smooth((away - 0.55) / 0.4));
    stomp.position.set(1.02 + 1.1 * away, drop(f, s.step, 3.6, 11) + 0.3 * lift + 0.3 * hop + 0.1 * Math.abs(Math.sin(away * Math.PI * 2)) * (1 - away), 0.05);
    stomp.rotation.set(0, -0.42 + Math.PI * 0.72 * turn, 0.35 * lift * Math.cos(Math.PI * clamp((f - next + 11) / 11)), 'YXZ');
    stomp.scale.set(Math.max(k * (1 + push * 0.4), 1e-4), Math.max(k * (1 - push), 1e-4), Math.max(k * (1 + push * 0.4), 1e-4));

    // 운동할 나: 사람 없이 운동화만 달린다
    const show = rise(f, s.run + 1, 5) * (1 - smooth((f - s.home + 9) / 8));
    runner.visible = show > 0.002; runner.position.copy(mill.group.position); runner.rotation.copy(mill.group.rotation);
    runner.scale.setScalar(Math.max(show * mill.group.scale.x * (1 + spring(f - s.run - 1, 0.18)), 1e-4));
    pair.forEach((shoe, i) => {
      const p = (((f / BEAT + i * 0.5) % 1) + 1) % 1, swing = clamp((p - 0.5) / 0.5), down = p < 0.5;
      shoe.position.set(down ? 0.16 - STRIDE * p : mix(0.16 - STRIDE / 2, 0.16, smooth(swing)), 0.16 + (down ? 0 : 0.36 * Math.sin(Math.PI * swing)), i ? 0.13 : -0.13);
      shoe.rotation.z = down ? 0 : -0.75 * Math.sin(Math.PI * swing) * (1 - swing) * 1.6 + 0.35 * Math.sin(Math.PI * swing) * swing;
      shoe.scale.setScalar(0.84);
    });
  }

  function placeMill(f) {
    const mid = f > s.leave + 20 && f < s.home + 4;
    const grow = mid ? rise(f, s.machine, 8) * (1 - smooth((f - s.home + 9) / 8)) : f < N / 2 ? 1 - smooth((f - s.leave + 4) / 8) : rise(f, s.again, 8);
    const base = mid ? 1.05 : 0.78, jolt = hits(f, [s.machine, s.again], 0.1);
    mill.group.visible = grow > 0.002; mill.group.scale.set(...[1 + jolt * 0.4, 1 - jolt, 1 + jolt * 0.4].map((v) => Math.max(v * grow * base, 1e-4)));
    mill.group.position.set(mid ? 0 : SIDE_X, 0, 0); mill.group.rotation.y = -0.42;
    const moving = mid ? Math.max(0, f - s.run) : f;                                              // 디딘 발과 같은 빠르기로 벨트가 흐른다
    mill.marks.offset.x = ((moving / BEAT) * STRIDE / 1.5) % 1;
    if (!mid) mill.marks.offset.x = ((f / BEAT) * 0.5) % 1;                                       // 끝과 처음이 이어지게 한 박에 반 칸 (76박이면 38바퀴)
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeCoins(f); placeRuler(f); placeMill(f); placeShoes(f);
  }

  let labels = null;
  function overlay(frame) {
    if (!labels) {
      // 줄마다 [글자 크기, 내려오는 만큼]
      const small = [34, 122], PLACE = { 0: [92, -8], 1: [92, 102], 3: small, 5: small, 7: small, 10: [128, -20], 11: [34, 170], 13: small, 16: [32, 122] };
      const all = [...document.querySelectorAll('.caption')];
      all.forEach((el, i) => {
        const [size, down] = LABEL.includes(i) ? [38, -150] : PLACE[i] ?? [82, 0], tiny = size < 40;   // 작은 글씨는 휴대폰에서 읽히게 덜 줄인다
        el.style.fontSize = `${Math.round(size * (tiny ? Math.max(TEXT, 0.88) : TEXT))}px`; el.style.marginTop = '0';
        el.style.top = `${look.captionTop + down * TEXT}px`;
        if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
      });
      labels = LABEL.map((i) => all[i]);
    }
    const f = ((frame % N) + N) % N;
    [leftX(f), rightX(f), PILE_X].forEach((x, i) => { labels[i].style.marginLeft = `${x * 180}px`; });   // 화면 폭 6이 1080px이라 1은 180px
  }
  return { update, overlay };
}
