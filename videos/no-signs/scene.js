// "우유 하나 사러 갔다가, 8만 원 썼어요.": 산호색 선이 카트가 걸어온 길이다. 길이 길어질수록 카트가 찬다.
// 카트는 화면 가운데 머물고 매장이 지나간다. 48박에 위에서 내려다보면 헤맨 길이 한눈에 보이고, 빈 카트가 그 길을 다시 달리며 물건을 줍는다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                     // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.85, SIDE_X = 0.95;              // 처음과 마지막: 나무늘보와 카트의 자리
const CORAL = '#f0654a', PALE = '#fbd3ca', MAP = 0.4, LOW = 13, HIGH = 64;   // 길과 돈에만 쓰는 색, 위에서 볼 때의 축척, 카메라 각도(도)

// ── 카트: 바퀴 바닥이 0, 앞이 +x, 길이 약 1.15 ──
const steel = () => plastic('#9aa3b0', { roughness: 0.25, metalness: 0.55 });
function rod(parent, a, b, r, material) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), m = put(parent, new THREE.CylinderGeometry(r, r, from.distanceTo(to), 10), material);
  m.position.copy(from).add(to).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  return m;
}
function createCart() {
  const cart = new THREE.Group(), metal = steel(), dark = plastic('#4c535e', { roughness: 0.5 }), wheels = [];
  const T = 0.92, B = 0.45, at = (u, v, side) => { const h = v, back = mix(-0.4, -0.48, h), front = mix(0.38, 0.54, h); return [mix(back, front, u), mix(B, T, h), side * mix(0.22, 0.28, h)]; };
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 9; i++) rod(cart, at(i / 9, 0, side), at(i / 9, 1, side), i % 9 ? 0.008 : 0.014, metal);
    for (const v of [0, 0.33, 0.66, 1]) rod(cart, at(0, v, side), at(1, v, side), v === 1 ? 0.018 : 0.009, metal);
    rod(cart, [-0.4, B, side * 0.2], [-0.42, 0.16, side * 0.22], 0.018, metal); rod(cart, [-0.42, 0.16, side * 0.22], [0.42, 0.16, side * 0.2], 0.018, metal); rod(cart, [0.36, B, side * 0.2], [0.2, 0.16, side * 0.2], 0.014, metal);
    rod(cart, at(0, 1, side), [-0.62, 1.03, side * 0.28], 0.016, metal);
    for (const x of [-0.4, 0.4]) {
      const wheel = put(cart, new THREE.CylinderGeometry(0.075, 0.075, 0.045, 28), dark, x, 0.075, side * 0.21); wheel.rotation.x = Math.PI / 2; wheels.push(wheel);
      put(wheel, new THREE.CylinderGeometry(0.03, 0.03, 0.052, 16), plastic('#dfe3ea'));
      put(wheel, box(0.018, 0.054, 0.1, 0.004), plastic('#dfe3ea'));
    }
  }
  for (const u of [0, 1]) { for (const v of [0, 0.33, 0.66, 1]) rod(cart, at(u, v, -1), at(u, v, 1), v === 1 ? 0.018 : 0.009, metal); for (const s of [-0.5, 0, 0.5]) rod(cart, at(u, 0, s), at(u, 1, s), 0.008, metal); }
  for (let i = 1; i < 9; i++) rod(cart, at(i / 9, 0, -1), at(i / 9, 0, 1), 0.007, metal);
  rod(cart, [-0.62, 1.03, -0.3], [-0.62, 1.03, 0.3], 0.034, dark);
  return { cart, wheels };
}

// ── 물건: 바닥이 0. 상표와 글자는 넣지 않고 채도를 낮춘다 ──
const GOODS = [
  () => { const g = new THREE.Group(); put(g, box(0.3, 0.44, 0.14, 0.012), plastic('#d3b26f'), 0, 0.22, 0); put(g, box(0.2, 0.2, 0.012, 0.005), plastic('#f4ead2'), 0, 0.25, 0.07); return g; },                         // 시리얼
  () => { const g = new THREE.Group(); for (const y of [0.1, 0.3]) for (const x of [-0.1, 0.1]) { put(g, new THREE.CylinderGeometry(0.1, 0.1, 0.19, 32), matte('#f2f0ec'), x, y, 0); put(g, new THREE.CylinderGeometry(0.036, 0.036, 0.193, 20), matte('#b9a78e'), x, y, 0); } return g; },   // 휴지
  () => { const g = new THREE.Group(); put(g, new THREE.CylinderGeometry(0.115, 0.115, 0.28, 36), plastic('#a7785c'), 0, 0.14, 0); put(g, new THREE.CylinderGeometry(0.118, 0.118, 0.14, 36), plastic('#eee3cf'), 0, 0.14, 0); put(g, new THREE.CylinderGeometry(0.105, 0.105, 0.07, 36), plastic('#6f8a78'), 0, 0.315, 0); return g; },   // 땅콩버터
  () => { const g = new THREE.Group(), bag = put(g, new THREE.SphereGeometry(0.2, 40, 28), plastic('#7f9bb3', { roughness: 0.3 }), 0, 0.24, 0); bag.scale.set(0.85, 1.1, 0.42); for (const y of [0.03, 0.45]) put(g, box(0.3, 0.05, 0.02, 0.008), plastic('#6c88a1'), 0, y, 0); return g; },   // 과자
  () => {   // 큰 곰 인형
    const g = new THREE.Group(), fur = matte('#b08e6d'), pale = matte('#dcc7ab'), ink = plastic('#2b2723');
    put(g, new THREE.SphereGeometry(0.17, 36, 26), fur, 0, 0.17, 0); put(g, new THREE.SphereGeometry(0.15, 36, 26), fur, 0, 0.43, 0); const m = put(g, new THREE.SphereGeometry(0.066, 24, 18), pale, 0, 0.4, 0.125); m.scale.z = 0.7; put(g, new THREE.SphereGeometry(0.02, 16, 12), ink, 0, 0.418, 0.172);
    for (const s of [-1, 1]) { put(g, new THREE.SphereGeometry(0.058, 24, 18), fur, s * 0.115, 0.55, 0); put(g, new THREE.SphereGeometry(0.015, 16, 12), ink, s * 0.055, 0.465, 0.137); const arm = put(g, new THREE.SphereGeometry(0.062, 24, 18), fur, s * 0.165, 0.25, 0.05); arm.scale.y = 1.6; arm.rotation.z = s * 0.5; }
    return g;
  },
  () => { const g = new THREE.Group(); put(g, new THREE.CylinderGeometry(0.075, 0.08, 0.32, 32), plastic('#8c9a6b'), 0, 0.16, 0); put(g, new THREE.CylinderGeometry(0.03, 0.07, 0.09, 28), plastic('#8c9a6b'), 0, 0.36, 0); put(g, new THREE.CylinderGeometry(0.034, 0.034, 0.05, 24), plastic('#efe9dc'), 0, 0.42, 0); return g; },   // 기름
  () => { const g = new THREE.Group(); put(g, box(0.38, 0.2, 0.26, 0.03), plastic('#b7a5b8'), 0, 0.1, 0); put(g, box(0.1, 0.206, 0.266, 0.02), plastic('#e9dfe8'), 0, 0.1, 0); return g; },   // 선물 상자
];
function createMilk() {   // 우유갑: 흰 몸통에 하늘색 띠, 지붕 모양
  const g = new THREE.Group(), white = plastic('#fbfbf9', { roughness: 0.4 }), blue = plastic('#8db4cf');
  put(g, box(0.2, 0.3, 0.2, 0.008), white, 0, 0.15, 0); put(g, box(0.204, 0.11, 0.204, 0.008), blue, 0, 0.12, 0);
  const roof = new THREE.Shape(); roof.moveTo(-0.1, 0); roof.lineTo(0.1, 0); roof.lineTo(0.012, 0.1); roof.lineTo(-0.012, 0.1); roof.closePath();
  put(g, new THREE.ExtrudeGeometry(roof, { depth: 0.2, bevelEnabled: false }), blue, 0, 0.3, -0.1); put(g, box(0.02, 0.06, 0.2, 0.004), white, 0, 0.42, 0);
  return g;
}
// 카트 안의 자리 [x, y, z, 기울기]. 아래부터 차곡차곡 쌓여 위로 넘친다
const SLOTS = [[-0.24, 0.47, 0.02, 0.06], [0.1, 0.47, 0.02, 0], [0.36, 0.5, 0.06, -0.12], [-0.08, 0.72, 0.1, 0.2], [0.2, 0.84, -0.02, -0.06], [-0.32, 0.74, -0.08, 0.16], [-0.07, 1.0, -0.08, -0.08]];
const EXTRA = [[5, [0.4, 0.8, 0.1, -0.22]], [3, [-0.36, 1.06, 0.06, 0.2]], [0, [0.02, 1.2, -0.04, 0.12]]];   // 첫 장면에서 더 얹히는 물건 [종류, 자리]

function createShelf(seed) {   // 선반 하나. 안내할 글자는 어디에도 없다
  const g = new THREE.Group(), frame = plastic('#c3cad4', { roughness: 0.5 }), tones = ['#e3ded4', '#d5dbe2', '#dfe3dc', '#e6dcd6'];
  for (const x of [-0.7, 0.7]) for (const z of [-0.2, 0.2]) put(g, box(0.05, 1.9, 0.05, 0.01), frame, x, 0.95, z);
  for (const [k, y] of [0.12, 0.74, 1.36].entries()) {
    put(g, box(1.44, 0.05, 0.46, 0.012), frame, 0, y, 0);
    for (let i = 0; i < 4; i++) { const h = 0.3 + 0.13 * ((seed * 3 + i * 5 + k * 7) % 3) / 2; put(g, box(0.29, h, 0.34, 0.014), matte(tones[(seed + i + k * 2) % 4]), -0.5 + i * 0.333, y + 0.025 + h / 2, 0); }
  }
  return g;
}

function createSign() {   // 비어 있는 안내판. 원점은 판의 가운데 위
  const g = new THREE.Group(), board = new THREE.Group(); g.add(board);
  put(board, box(1.15, 0.42, 0.05, 0.022), plastic('#66758a', { roughness: 0.5 }), 0, -0.21, 0); put(board, box(1.05, 0.32, 0.02, 0.008), plastic('#f5f7f9', { roughness: 0.5 }), 0, -0.21, 0.022);
  const strings = [-0.42, 0.42].map((x) => { const m = put(g, new THREE.CylinderGeometry(0.008, 0.008, 6, 8), matte('#8a93a0'), x, 3, 0); m.castShadow = false; return m; });
  return { g, board, strings };
}

export async function createScene({ scene, camera, tl }) {
  await document.fonts.load('700 100px "Pretendard"', '₩80,000');
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const { cart, wheels } = createCart(), sign = createSign(), milk = createMilk(), lost = createMilk(), coins = createCoins(scene, s.coins.length);
  const inCart = GOODS.map((make) => { const g = make(); cart.add(g); return g; }), onMap = GOODS.map((make) => { const g = make(); scene.add(g); return g; });
  const extra = EXTRA.map(([kind]) => { const g = GOODS[kind](); cart.add(g); return g; });
  scene.add(cart, sign.g, lost, milk);
  const far = camera.position.distanceTo(new THREE.Vector3(0, look.targetY, 0));

  const rise = (f, at, long) => smooth((f - at + long) / long);          // at에 도착한다
  const pulse = (f, amount) => amount * Math.exp(-(((f % BEAT) + 0.5) / 3));
  const drop = (f, at, from, long = 9) => { const t = clamp((at - f) / long); return from * t * t; };
  const beatOf = (f) => f / BEAT;

  // ── 걸어온 길 ── 매장 바닥 위의 구불구불한 선. t는 0~1
  const curve = new THREE.CatmullRomCurve3([[-3, 0], [0, 0], [3.0, 0], [4.4, 0.3], [4.4, 1.7], [3, 2.0], [0.6, 2.0], [-1.0, 1.7], [-2.6, 2.3], [-2.6, 3.6], [-1.2, 4.0], [0.6, 3.8], [1.4, 3.0], [2.2, 3.2], [2.2, 4.4], [1.2, 5.0], [-0.6, 5.2], [-2.2, 5.6], [-1.6, 6.7], [0.4, 6.6], [2.4, 6.2], [4.2, 6.4]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const STEPS = 360, road = curve.getSpacedPoints(STEPS), MID = new THREE.Vector3(0.9, 0, 3.3);
  const roadAt = (t, out = new THREE.Vector3()) => { const u = clamp(t) * STEPS, i = Math.min(STEPS - 1, Math.floor(u)); return out.lerpVectors(road[i], road[i + 1], u - i); };
  // 카트가 길의 어디쯤인가 [박, 위치]. 물건을 집을 때마다 잠깐 느려진다
  const START = 0.095, WALK = [[s.go, START], [s.grab[0], 0.28], [s.grab[1], 0.42], [s.grab[2], 0.49], [s.grab[4], 0.6], [s.miss, 0.7], [s.stop, 0.75], [s.goOn, 0.75], [s.more[0], 0.83], [s.more[1], 0.93], [s.hush, 1]];
  const walked = (f) => {
    if (f <= WALK[0][0]) return START; if (f >= WALK.at(-1)[0]) return 1;
    const i = WALK.findIndex(([at]) => at > f), [a, p] = WALK[i - 1], [b, q] = WALK[i], u = (f - a) / (b - a);
    return mix(p, q, 0.45 * u + 0.55 * smooth(u));
  };
  // 위에서 본 길을 다시 달린다. 정적 동안 출발점으로 껑충 뛰어 48박에 내려앉고, 한 박에 물건 하나씩 줍는다
  const MARK = s.run.map((_, i) => mix(START, 1, (i + 0.85) / (s.run.length + 0.35))), RERUN = [[s.drop, START], ...s.run.map((at, i) => [at, MARK[i]]), [s.flat - 4, 1]];
  const leap = (f) => (f >= s.drop ? 1 : clamp((f - s.hush - 8) / (s.drop - s.hush - 8)));
  const rerun = (f) => {
    if (f < s.drop) return mix(1, START, smooth(leap(f))); if (f >= RERUN.at(-1)[0]) return 1;
    const i = RERUN.findIndex(([at]) => at > f), [a, p] = RERUN[i - 1], [b, q] = RERUN[i], u = (f - a) / (b - a); return mix(p, q, 0.7 * u + 0.3 * smooth(u));
  };
  const ribbon = new THREE.BufferGeometry(), spots = new Float32Array((STEPS + 1) * 6), index = [];
  for (let i = 0; i < STEPS; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  const tint = new Float32Array((STEPS + 1) * 6), full = new THREE.Color(CORAL), pale = new THREE.Color(PALE);
  ribbon.setAttribute('position', new THREE.BufferAttribute(spots, 3)); ribbon.setAttribute('color', new THREE.BufferAttribute(tint, 3)); ribbon.setIndex(index);
  const trail = new THREE.Mesh(ribbon, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })); trail.frustumCulled = false; scene.add(trail);

  const up = (f) => smooth((f - s.hush - 2) / (s.drop - s.hush - 2)) * (1 - smooth((f - s.flat + 4) / 18));   // 카메라가 위로 올라가 있는 정도
  const mapped = (f) => smooth((f - s.hush - 2) / (s.drop - s.hush - 2));                                       // 매장이 지도로 줄어든 정도
  const flat = (f) => rise(f, s.flat + 46, 50), curl = (f) => rise(f, s.settle, 58);
  const GAP = 0.31;                                      // 재어 볼 때의 한 칸(17미터). 한 칸에 동전 하나
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  const lineEnd = (f) => { let n = 0.1; s.roll.forEach((at) => { n += rise(f, at, 14) * 0.4; }); s.coins.forEach((at) => { n += rise(f, at, 12); }); return -1.45 + GAP * n; };
  function trailAt(t, f) {     // 화면 위의 길: 걷는 동안 → 지도 → 곧은 선 → 카트를 감싸는 고리
    const m = mapped(f), here = roadAt(walked(f), Q), size = mix(1, MAP, m);
    const p = roadAt(t, P); p.set(mix(p.x - here.x, p.x - MID.x, m) * size, 0.012, mix(p.z - here.z, p.z - MID.z, m) * size);
    const a = flat(f); if (a > 0) { p.x = mix(p.x, mix(-1.45, lineEnd(f), t), a); p.z = mix(p.z, 0.5, a); }
    const c = curl(f); if (c > 0) { const turn = -Math.PI * 0.9 + 0.035 * Math.max(0, f - s.curl) + t * Math.PI * 5.6, r = mix(1.42, 0.8, t); p.x = mix(p.x, r * Math.cos(turn), c); p.z = mix(p.z, 0.1 + r * 0.92 * Math.sin(turn), c); }
    return p;
  }
  function placeTrail(f) {
    const w = walked(f), from = mix(START, 0, flat(f)) , gone = smooth((f - s.home + 8) / 8), start = mix(from, 1, gone);
    trail.visible = f > s.go && gone < 1; if (!trail.visible) return;
    const wide = mix(0.034, 0.03, mapped(f)), pts = []; for (let i = 0; i <= STEPS; i++) pts.push(trailAt(mix(start, w, i / STEPS), f).clone());
    for (let i = 0; i <= STEPS; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(STEPS, i + 1)], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, nx = (-dz / d) * wide, nz = (dx / d) * wide, p = pts[i];
      spots.set([p.x + nx, p.y, p.z + nz, p.x - nx, p.y, p.z - nz], i * 6);
      const c = f > s.hush && f < s.flat && mix(start, w, i / STEPS) > rerun(f) ? pale : full; tint.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    }
    ribbon.attributes.position.needsUpdate = ribbon.attributes.color.needsUpdate = true;
  }

  // ── 카트와 물건 ──
  const PICK = [...s.grab, ...s.more], loopTime = (f) => (f > N / 2 ? f - N : f);     // 첫 장면은 영상 끝에서 이어진다
  function placeCart(f) {
    const m = mapped(f), again = f > s.hush && f < s.flat + 60, w = again ? rerun(f) : walked(f), g0 = loopTime(f), a = roadAt(w - 0.006, new THREE.Vector3()), b = roadAt(w + 0.006, new THREE.Vector3()), moving = f > s.go && f < s.hush;
    let yaw = f <= s.go ? 0 : Math.atan2(-(b.z - a.z), b.x - a.x), x = 0, z = 0, k = 1;
    if (f <= s.go) yaw = s.look.reduce((sum, at, i) => sum + (i % 2 ? -1 : 1) * (i ? 1 : 0.5) * rise(f, at, 7), 0) + 0.5 * rise(f, s.go, 7);       // 두리번거린다
    const side = f < N / 2 ? 1 - rise(f, s.cart, 14) : rise(f, s.home + 4, 14);
    x = SIDE_X * side; 
    if (m > 0) { const end = trailAt(1, f).clone().lerp(trailAt(START, f), f < s.drop ? smooth(leap(f)) : 0), c = curl(f); if (f >= s.drop && f < s.flat) end.copy(trailAt(w, f)); k = mix(mix(1, 0.62, m), 1, c); x = mix(mix(0, end.x, m), 0, c) + SIDE_X * side; z = mix(mix(0, end.z, m), 0.05, c); yaw = mix(yaw * (1 - flat(f)), 0, c); }
    const away = flat(f) * (1 - curl(f)); x += 0.2 * away; const step = (f < s.drop ? 1.5 * Math.sin(Math.PI * leap(f)) : 0) + away * 0.08 * [...s.roll, ...s.coins].reduce((sum, at) => sum + Math.sin(Math.PI * clamp((f - at + 10) / 10)), 0);   // 선 끝의 카트가 한 박에 한 칸씩 나아간다
    const land = PICK.reduce((q, at) => q + spring(f - at, 0.07), 0) + s.run.reduce((q, at) => q + spring(f - at, 0.1), 0) + s.extra.reduce((q, at) => q + spring(g0 - at, 0.06), 0) + spring(f - s.drop, 0.2) + spring(f - s.settle, 0.1), q = land + (moving ? 0 : pulse(f, 0.014));
    cart.visible = k > 0.01; cart.position.set(x, step, z); cart.rotation.set(0, yaw - 0.22 * (1 - Math.abs(Math.sin(yaw))), 0);
    cart.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4)));
    const roll = (w * 26 + x) / 0.075; wheels.forEach((wheel) => { wheel.rotation.y = -roll; });

    // 물건은 세 번 담긴다: 첫 장면에는 이미 가득, 헤매는 동안 하나씩, 위에서 본 길에서 한 박에 하나씩
    const leaving = smooth((f - s.clear) / 10);
    inCart.forEach((g, i) => {
      const [sx, sy, sz, tilt] = SLOTS[i], opening = f < s.clear + 10, back = f >= s.run[i], at = opening || back ? -1 : PICK[i], out = opening ? leaving : back ? 0 : smooth((f - s.hush) / 14), on = opening || back || (f > at - 10 && f < s.hush + 14);
      g.visible = on && out < 1; if (!g.visible) return;
      const fly = opening || back ? 0 : clamp((at - f) / 10);
      g.position.set(sx + 0.5 * fly, sy + 1.3 * fly * fly + 0.25 * Math.sin(Math.PI * fly) + 2.6 * out * out, sz - 0.5 * fly);
      g.rotation.set(0, 0.22, tilt + 1.2 * fly + out * (i % 2 ? 1 : -1)); g.scale.setScalar(Math.max((1 - smooth((out - 0.4) / 0.6)) * smooth((1 - fly) * 3), 1e-4));
    });
    // 첫 장면: 이미 넘치는 카트에 박자마다 하나씩 더 떨어진다
    extra.forEach((g, i) => {
      const [sx, sy, sz, tilt] = EXTRA[i][1], at = s.extra[i], fly = clamp((at - g0) / 13), out = smooth((g0 - s.clear) / 10);
      g.visible = g0 > at - 13 && out < 1; if (!g.visible) return;
      g.position.set(sx + 0.15 * fly, sy + 1.7 * fly * fly + 2.6 * out * out, sz); g.rotation.set(0, 0.22, tilt + 0.9 * fly - out); g.scale.setScalar(Math.max((1 - smooth((out - 0.4) / 0.6)) * smooth((1 - fly) * 4), 1e-4));
    });
  }
  // 끝내 사지 못한 우유: 78박에 톡 놓이고, 밑에서 올라오는 영수증에 떠밀려 올라가다 82박에 튕겨 나간다
  function placeMilk(f) {
    const off = clamp((f - s.toss) / 13); milk.visible = f > s.milk - 10 && off < 1; if (!milk.visible) return;
    const q = spring(f - s.milk, 0.2), hop = f > s.milk + BEAT / 2 && f < s.receipt[0] ? 0.1 * Math.abs(Math.sin((Math.PI * f) / BEAT)) : 0, k = 1 - smooth((off - 0.45) / 0.55);
    milk.position.set(0.1 + 0.5 * off, RH * printed(f) + drop(f, s.milk, 2.6) + hop + 1.5 * off - 0.9 * off * off, 0.42); milk.rotation.set(0, 0.35, -2.2 * off);
    milk.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4)));
  }
  // 위에서 본 길: 물건이 내려앉아 기다리다가 카트가 오면 폴짝 뛰어 담긴다
  const slot = new THREE.Vector3();
  function placeSpots(f) {
    cart.updateMatrixWorld();
    onMap.forEach((g, i) => {
      g.visible = f > s.drop - 8 && f < s.run[i]; if (!g.visible) return;
      const p = trailAt(MARK[i], f), u = clamp((f - s.run[i] + 9) / 9), jump = f > s.drop + BEAT ? 0.12 * Math.abs(Math.sin((Math.PI * f) / BEAT)) * (1 - u) : 0;
      g.position.set(p.x, drop(f, s.drop, 3.4, 8) + jump, p.z); g.rotation.set(0, 0.2, 0);
      if (u > 0) { const [x, y, z, tilt] = SLOTS[i]; cart.localToWorld(slot.set(x, y, z)); g.position.lerp(slot, smooth(u)); g.position.y += 0.7 * Math.sin(Math.PI * u); g.rotation.z = tilt * u; }
      const q = spring(f - s.drop, 0.25), k = mix(0.82, 0.62, u); g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4)));
    });
  }

  // ── 선반 ── 카트 뒤로 지나간다. 화면 가운데를 벗어나면 접힌다. [길에서의 x, z, 처음 보이는 때, 사라지는 때(없으면 화면을 벗어날 때)]
  const RACKS = [[0.15, -1.15, s.rack], [2.3, -1.15, s.go], [2.4, 0.95, s.go + 20], [0.2, 0.95, s.go + 20], [-1.6, 0.7, s.go + 20], [0, 2.75, s.grab[1], s.miss - 12], [2.0, 1.95, s.grab[2], s.miss - 12], [-0.6, 4.0, s.miss - 30], [-1.4, 4.3, s.goOn], [1.6, 5.2, s.goOn]].map(([x, z, from, until = Infinity], i) => { const g = createShelf(i); scene.add(g); return { g, x, z, from, until }; });
  function placeShelves(f) {
    const here = roadAt(walked(f), new THREE.Vector3()), end = smooth((f - s.hush + 4) / 14);
    for (const r of RACKS) {
      const x = r.x - here.x, z = r.z - here.z, on = rise(f, r.from + 6, 8) * (1 - end) * smooth((1.75 - Math.abs(x)) / 0.55) * smooth((-0.62 - z) / 0.25) * smooth((z + 2.3) / 0.4);
      r.g.visible = on > 0.01 && f < Math.min(s.drop, r.until); if (!r.g.visible) continue;
      r.g.position.set(x, 0, z); r.g.scale.setScalar(Math.max(0.8 * on, 1e-4));
    }
    // 아무도 알아채지 못한 우유
    const at = roadAt(walked(s.miss), new THREE.Vector3()), p = { x: at.x - here.x + 0.05, z: at.z - here.z + 0.62 }, show = rise(f, s.miss - 8, 14) * (1 - smooth((f - s.stop) / 8));
    lost.visible = show > 0.01; lost.position.set(p.x, 0, p.z); lost.scale.setScalar(Math.max(show, 1e-4)); lost.rotation.y = -0.4;
  }

  function placeSign(f) {
    // [도착, 떠남, x, 높이]
    const SHOW = [[s.sign, s.go, 0, 2.35], [s.signBack, s.fall + 30, 0, 2.15]];
    const on = SHOW.find(([from, to]) => f > from - 9 && f < to + 9); sign.g.visible = Boolean(on); if (!on) return;
    const [from, to, x, high] = on, last = on === SHOW[1], off = last ? 0 : clamp((f - to) / 9), y = high + drop(f, from, 3) + 3 * off * off;
    sign.g.position.set(x, y, last ? 0.42 : 0.05); sign.g.scale.setScalar(1);
    const free = last ? clamp((f - s.unhook) / 6) : 0, fall = last ? clamp((f - s.fall + 9) / 9) : 0, t = f - s.unhook, hang = last && t >= 0 ? 0.75 * (1 - Math.exp(-t / 34) * Math.cos((Math.PI * t) / BEAT)) : 0;   // 남은 줄 하나에 매달려 박자에 맞춰 크게 흔들린다
    sign.strings[0].visible = !(last && f > s.unhook); sign.strings[1].visible = !(last && f > s.fall - 9);
    const swing = 0.03 * Math.sin((Math.PI * f) / BEAT) + spring(f - from, 0.12), end = last ? smooth((f - s.fall - 40 + 12) / 10) : 0;
    const b = sign.board; const angle = mix(swing + hang * free, 0.07, smooth(fall)), hold = free * (1 - fall); b.rotation.set(0, 0, angle);
    b.position.set(0.42 * (1 - Math.cos(angle)) * hold, -0.42 * Math.sin(angle) * hold - (y - 0.42) * fall * fall, 0.55 * fall); b.scale.setScalar(Math.max(1 - end, 1e-4));
    if (f > s.fall - 1 && last) b.position.y += Math.abs(spring(f - s.fall, 0.12));
  }

  function placeCoins(f) {
    const gone = smooth((f - s.curl + 4) / 10);
    s.coins.forEach((at, i) => { const on = f > at - 9; coins.place(i, { x: -1.45 + GAP * (i + 1.3), z: 0.5, y: (THICK * 0.62) / 2 + 0.02 + drop(f, at, 2.6) + (f > at + 4 ? 0.07 * Math.abs(Math.sin((Math.PI * f) / BEAT)) * (1 - gone) : 0), a: clamp((at - f) / 9) * Math.PI, k: on ? 0.62 * (1 - gone) : 0 }); });
    coins.done();
  }

  // ── 영수증 ── 카트 앞에서 위로 한 줄씩 밀려 올라온다. 먼저 찍힌 합계가 맨 위에 있다
  const RW = 0.52, RH = 1.75, print = drawing(RW, RH, 700, (pen, w, h) => {
    pen.fillStyle = '#ffffff'; pen.fillRect(0, 0, w, h); pen.fillStyle = CORAL; pen.font = `700 ${w * 0.215}px Pretendard, sans-serif`; pen.fillText('₩80,000', w / 2, h * 0.115);
    pen.fillStyle = '#c9ced6'; pen.fillRect(w * 0.1, h * 0.19, w * 0.8, 3);
    for (let i = 0; i < 14; i++) { const y = h * (0.235 + i * 0.054); pen.fillStyle = '#c3c8d0'; pen.fillRect(w * 0.1, y, w * (0.28 + 0.12 * ((i * 7) % 3)), h * 0.014); pen.fillRect(w * 0.72, y, w * 0.18, h * 0.014); }
  });
  const paper = new THREE.Group(); paper.visible = false; scene.add(paper);
  const sheet = put(paper, box(RW + 0.02, RH, 0.012, 0.004), matte('#e9ebee'), 0, -RH / 2, 0), face = put(paper, new THREE.PlaneGeometry(RW, RH), new THREE.MeshBasicMaterial({ map: print, toneMapped: false }), 0, -RH / 2, 0.0075); face.castShadow = face.receiveShadow = false;
  // 끝에서 대부분 밀려 올라오고, 첫 장면에서 박자마다 조금씩 더 나온다
  function printed(f) {
    if (f > N / 2) return (0.82 * s.receipt.reduce((sum, at) => sum + rise(f, at + 2, 4), 0)) / s.receipt.length;
    return (0.82 + 0.06 * s.print.reduce((sum, at) => sum + rise(f, at + 2, 5), 0)) * (1 - smooth((f - s.clear) / 10));
  }
  function placePaper(f) {
    const out = printed(f);
    paper.visible = out > 0.01; if (!paper.visible) return;
    paper.position.set(0.1, 0, 0.42); paper.position.y = RH * out; paper.rotation.set(0, 0.03 * Math.sin((Math.PI * f) / BEAT), 0);
    // 종이는 늘어나지 않고 위에서부터 보이게 한다
    sheet.scale.y = out; sheet.position.y = (-RH * out) / 2; face.scale.y = out; face.position.y = (-RH * out) / 2; print.repeat.y = out; print.offset.y = 1 - out;
  }

  function aim(f) {
    const a = THREE.MathUtils.degToRad(mix(LOW, HIGH, up(f)) + 15 * flat(f) * (1 - rise(f, s.settle + 8, 30))), y = mix(look.targetY, 0.1, up(f));
    camera.position.set(0, y + far * Math.sin(a), far * Math.cos(a)); camera.lookAt(0, y, 0);
  }
  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = beatOf(f) % 4;
    aim(f);
    sloth.place({ beat: beatOf(f), energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(beatOf(f) / 4) % 2) });
    placeTrail(f); placeCart(f); placeMilk(f); placeSpots(f); placeShelves(f); placeSign(f); placeCoins(f); placePaper(f);
  }

  let ready = false;
  function overlay() {
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96];                                                    // 줄마다 [글자 크기, 내려오는 만큼]
    const PLACE = { 0: [88, -14], 1: [88, 100], 2: TOP, 3: UNDER, 10: TOP, 11: UNDER, 13: [116, 0], 15: TOP, 16: UNDER, 17: TOP, 18: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
