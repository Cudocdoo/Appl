// "AI한테 떡볶이는, 피자보다 다섯 배 비싸대요.": 산호색 동전 하나가 AI가 세는 한 조각이다. 떡볶이 다섯, 피자 하나.
// 음식은 동전 위에 올라앉는다. 비쌀수록 높다. 칼과 잘린 조각은 48박(답)이 되어서야 처음 나온다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing, random } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.95, CUP_X = 0.25, PIZZA_X = 1.05;  // 처음과 마지막의 자리
const PAIR = 0.62;                                    // 둘만 있을 때 가운데에서 떨어진 거리
const SAUCE = '#c0431f', KO = 19, EN = 14;            // 35% 차이: 동전 열아홉 개와 열네 개

// ── 떡볶이 한 컵: 바닥이 0, 높이 약 0.95 ──
const glaze = () => plastic(SAUCE, { roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.18 }), rice = () => matte('#f7ead8', { roughness: 0.55 });
// 떡 한 토막: 양 끝에 하얀 속살이 보이고 겉에 깨가 붙는다. 길이 방향은 x
function createRice(parent, long, r, seed, ends = [1, 1]) {
  const g = new THREE.Group(), b = r * 0.22, h = long / 2; parent.add(g);
  const tip = (e, on) => (on ? [[r * 0.8, h * e], [r - b * 0.3, (h - b * 0.3) * e], [r, (h - b) * e]] : [[r, h * e]]);     // 끝을 둥글릴지, 이어 붙일 수 있게 곧게 둘지
  const line = [...tip(-1, ends[0]), ...tip(1, ends[1]).reverse()].map(([x, y]) => new THREE.Vector2(x, y));
  put(g, new THREE.LatheGeometry(line, 40), glaze()).rotation.z = -Math.PI / 2;
  [-1, 1].forEach((side, i) => { const R = ends[i] ? r * 0.81 : r * 0.985, m = put(g, new THREE.CylinderGeometry(R, R, 0.004, 40), rice(), side * (h - (ends[i] ? 0 : 0.003)), 0, 0); m.rotation.z = Math.PI / 2; });
  for (let i = 0; i < 5; i++) { const a = -0.5 + 2.2 * random(i, seed), seed2 = put(g, new THREE.SphereGeometry(0.0115, 10, 8), matte('#f3dfb4'), (random(i, seed + 9) - 0.5) * long * 0.75, r * Math.sin(a), r * Math.cos(a)); seed2.scale.set(1.5, 0.8, 0.8); seed2.rotation.z = i * 1.3; }
  return g;
}
function createCup() {
  const g = new THREE.Group(), paper = plastic('#f4efe6', { roughness: 0.6, clearcoat: 0.1 }), band = plastic('#d9cdb9', { roughness: 0.6, clearcoat: 0.1 });
  const r = (y) => mix(0.2, 0.3, y / 0.5);
  put(g, new THREE.CylinderGeometry(r(0.5), r(0), 0.5, 48, 1, true), paper, 0, 0.25, 0).material.side = THREE.DoubleSide;
  put(g, new THREE.CylinderGeometry(r(0.34) + 0.003, r(0.16) + 0.003, 0.18, 48, 1, true), band, 0, 0.25, 0);
  put(g, new THREE.TorusGeometry(0.3, 0.014, 12, 48), paper, 0, 0.5, 0).rotation.x = Math.PI / 2;
  put(g, new THREE.CylinderGeometry(0.2, 0.2, 0.01, 40), paper, 0, 0.005, 0);
  put(g, new THREE.CylinderGeometry(0.285, 0.27, 0.06, 40), glaze(), 0, 0.46, 0);
  // 떡 [x, z, 높이, 기울기, 방향]
  for (const [x, z, y, tilt, turn] of [[-0.13, 0.1, 0.55, 0.5, 0.2], [0.12, 0.13, 0.55, -0.62, 0.1], [0, -0.08, 0.6, 0.15, 0], [-0.17, -0.08, 0.57, 0.85, -0.3], [0.17, -0.06, 0.58, -0.9, 0.4], [0.01, 0.17, 0.52, 1.35, 0.15]]) {
    const cake = createRice(g, 0.31, 0.068, x * 10 + 3); cake.position.set(x, y, z); cake.rotation.set(0.12, turn - 0.35, tilt + Math.PI / 2);
  }
  const fish = new THREE.Shape(); fish.moveTo(-0.12, 0); fish.lineTo(0.12, 0); fish.lineTo(0, 0.21); fish.closePath();
  const sheet = put(g, new THREE.ExtrudeGeometry(fish, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 3 }), plastic('#cf9f62', { roughness: 0.5 }), 0.1, 0.55, -0.12); sheet.rotation.set(-0.15, -0.2, -0.25);
  for (let i = 0; i < 9; i++) { const a = random(i, 1) * 6.28, d = 0.06 + 0.17 * random(i, 2), leaf = put(g, new THREE.TorusGeometry(0.018, 0.007, 8, 16), plastic('#7d9a5b'), d * Math.cos(a), 0.6 + 0.05 * random(i, 3), d * Math.sin(a) + 0.03); leaf.rotation.set(1.2 + random(i, 4), 0, random(i, 5) * 3); }
  const stick = put(g, new THREE.CylinderGeometry(0.011, 0.011, 0.55, 10), matte('#d8b98a'), -0.1, 0.78, 0.03); stick.rotation.set(0.05, 0, 0.3);
  return g;
}

// ── 피자 한 판: 앞을 보고 서 있다. 바닥이 0, 반지름 0.4. 자른 금이 없다 ──
const PR = 0.4;
function createPizza() {
  const g = new THREE.Group(), face = new THREE.Group(); face.position.y = PR; face.rotation.x = Math.PI / 2 - 0.1; g.add(face);
  put(face, new THREE.CylinderGeometry(PR - 0.03, PR - 0.03, 0.05, 72), plastic('#d9b27a', { roughness: 0.7, clearcoat: 0 }));
  const crust = put(face, new THREE.TorusGeometry(PR - 0.045, 0.045, 18, 90), plastic('#cd9a58', { roughness: 0.65, clearcoat: 0.05 }), 0, 0.01, 0); crust.rotation.x = Math.PI / 2;
  put(face, new THREE.CylinderGeometry(PR - 0.075, PR - 0.075, 0.02, 72), plastic('#ecd28f', { roughness: 0.42 }), 0, 0.032, 0);
  for (let i = 0; i < 9; i++) { const a = i < 6 ? i * 1.047 + 0.3 : (i - 6) * 2.09 + 0.9, d = i < 6 ? 0.225 : 0.085; put(face, new THREE.CylinderGeometry(0.052, 0.052, 0.016, 28), plastic('#96493c', { roughness: 0.45 }), d * Math.cos(a), 0.046, d * Math.sin(a)); }
  for (let i = 0; i < 10; i++) { const a = i * 2.4 + 0.5, d = 0.05 + 0.25 * random(i, 7), bit = put(face, new THREE.SphereGeometry(0.02, 14, 10), plastic('#7b8f5c'), d * Math.cos(a), 0.046, d * Math.sin(a)); bit.scale.set(1.3, 0.35, 0.8); bit.rotation.y = i; }
  return g;
}

// ── 도마 위의 긴 떡: 다섯 조각이 이어져 하나로 보인다 ──
const CAKE = 1.4, BITS = 5, CR = 0.125;
function createCake(parent) {
  return Array.from({ length: BITS }, (_, i) => {
    const g = createRice(parent, CAKE / BITS, CR, i + 20, [i === 0, i === BITS - 1]), leaf = put(g, new THREE.TorusGeometry(0.026, 0.009, 8, 18), plastic('#7d9a5b'), 0.05 * (i % 2 ? 1 : -1), CR + 0.004, 0.02); leaf.rotation.set(1.45, 0, i);
    return g;
  });
}
function createKnife() {   // 날 끝이 원점. 끝이 뾰족한 부엌칼
  const g = new THREE.Group(), blade = new THREE.Shape(); blade.moveTo(-0.62, 0.05); blade.quadraticCurveTo(-0.4, 0, 0, 0); blade.lineTo(0.42, 0); blade.lineTo(0.42, 0.3); blade.lineTo(-0.1, 0.3); blade.quadraticCurveTo(-0.45, 0.26, -0.62, 0.05);
  const edge = new THREE.Shape(); edge.moveTo(-0.6, 0.052); edge.quadraticCurveTo(-0.4, 0, 0, 0); edge.lineTo(0.42, 0); edge.lineTo(0.42, 0.05); edge.lineTo(0, 0.05); edge.quadraticCurveTo(-0.38, 0.05, -0.6, 0.052);
  const steel = (color) => plastic(color, { metalness: 0.35, roughness: 0.3 });
  put(g, new THREE.ExtrudeGeometry(blade, { depth: 0.016, bevelEnabled: false }), steel('#b9c1cb'), 0, 0, -0.008); put(g, new THREE.ExtrudeGeometry(edge, { depth: 0.02, bevelEnabled: false }), steel('#eef1f5'), 0, 0, -0.01);
  put(g, box(0.5, 0.1, 0.07, 0.03), plastic('#4a3f38', { roughness: 0.55 }), 0.66, 0.24, 0); for (const x of [0.56, 0.76]) put(g, new THREE.CylinderGeometry(0.013, 0.013, 0.074, 14), steel('#dfe3ea'), x, 0.24, 0).rotation.x = Math.PI / 2;
  g.rotation.y = -0.8;      // 떡과 엇갈리게 비스듬히
  return g;
}

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cup = createCup(), pizza = createPizza(), coins = createCoins(scene, 48); scene.add(cup, pizza);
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

  // ── 글자 수: 아무것도 적지 않은 자판 ──
  const keyMat = plastic('#8f9bab', { roughness: 0.5 });
  const keys = [...s.cupKeys.map((at, i) => ({ at, x: -PAIR + (i - 1) * 0.215 })), ...s.pizzaKeys.map((at, i) => ({ at, x: PAIR + (i - 2) * 0.215 }))].map((k) => { const g = new THREE.Group(); put(g, box(0.19, 0.19, 0.12, 0.035), keyMat, 0, 0.095, 0); scene.add(g); return { ...k, g }; });
  function placeKeys(f) {
    const out = smooth((f - s.tank + 7) / 7);
    for (const { at, x, g } of keys) { g.visible = f > at - 9 && out < 1; if (!g.visible) continue; g.position.set(x, drop(f, at, 2.4), 0.72); squash(g, spring(f - at, 0.3), 1 - out); }
  }

  // ── 읽는 빛: 둘 위를 쓸고 지나간다 ──
  const beam = put(scene, new THREE.PlaneGeometry(0.05, 2.0), new THREE.MeshBasicMaterial({ color: '#7fa6d6', transparent: true, opacity: 0.8, depthWrite: false })); beam.castShadow = beam.receiveShadow = false;
  const glow = put(scene, new THREE.PlaneGeometry(0.5, 2.0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: drawing(0.5, 0.1, 400, (pen, w, h) => { const g = pen.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(127,166,214,0)'); g.addColorStop(1, 'rgba(127,166,214,0.5)'); pen.fillStyle = g; pen.fillRect(0, 0, w, h); }) })); glow.castShadow = glow.receiveShadow = false;
  function placeBeam(f) {
    const t = (f - s.scan + 6) / 26, on = smooth(t * 8) * (1 - smooth((t - 0.86) / 0.14)); beam.visible = glow.visible = t > 0 && t < 1; if (!beam.visible) return;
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
  const tankTop = (f) => (TH + 0.022) * rise(f, s.tank, 9) * (1 - smooth((f - s.page + 8) / 8));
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
    const out = smooth((f - s.board + 8) / 8);
    for (const { g, side } of pages) { const at = s.page + (side > 0 ? BEAT : 0); g.visible = f > at - 9 && out < 1; if (!g.visible) continue; g.position.set(side * PAIR, drop(f, at, 3.4) + 2.4 * out * out, -0.42); g.rotation.set(-0.06, 0, spring(f - at, 0.06) * side); g.scale.setScalar(Math.max(1 - smooth((out - 0.4) / 0.6), 1e-4)); }
  }
  const countKo = Array.from({ length: KO }, (_, i) => s.count + i * 4), countEn = countKo.slice(0, EN);

  // ── 도마, 긴 떡, 칼 ──
  const board = new THREE.Group(), BH = 0.09; scene.add(board);
  put(board, box(2.85, BH, 1.05, 0.04), plastic('#d9bd94', { roughness: 0.6, clearcoat: 0.1 }), 0, BH / 2, 0);
  for (const z of [-0.26, 0.02, 0.3]) put(board, box(2.7, 0.004, 0.012, 0.001), matte('#cbab7d'), 0, BH + 0.001, z);
  const cake = createCake(scene), knife = createKnife(); scene.add(knife);
  const CX = -0.52, PIECE = CAKE / BITS, SPLIT = 0.075;
  const split = (f, i) => s.chop.reduce((sum, at, k) => sum + (i > k ? 0.5 : -0.5) * smooth((f - at + 1) / 5), 0) * SPLIT;   // 잘린 자리에서 양쪽으로 벌어진다

  // ── 컨베이어와 읽는 기계 ──
  const belt = new THREE.Group(), LONG = 2.8, BY = 0.2; scene.add(belt);
  put(belt, box(LONG, 0.14, 0.62, 0.07), plastic('#c7cdd6', { roughness: 0.45 }), 0, 0.12, 0); put(belt, box(LONG - 0.16, 0.02, 0.5, 0.01), matte('#8d97a5'), 0, 0.191, 0);
  const ribs = Array.from({ length: 14 }, () => put(belt, box(0.02, 0.012, 0.5, 0.004), matte('#a5aebb'), 0, 0.203, 0));
  const reader = new THREE.Group(), head = new THREE.Group(), shell = plastic('#c3cbd6', { roughness: 0.35 }); scene.add(reader);
  put(reader, new THREE.CylinderGeometry(0.17, 0.19, 0.06, 40), shell, 0, 0.03, 0); put(reader, new THREE.CylinderGeometry(0.035, 0.035, 1.5, 24), plastic('#b6bec9', { roughness: 0.35 }), 0, 0.78, 0);
  reader.add(head); head.position.y = 1.52; put(head, box(0.5, 0.3, 0.34, 0.1), shell, 0, 0, 0.12); put(head, box(0.38, 0.18, 0.02, 0.05), plastic('#38414d', { roughness: 0.2 }), 0, 0, 0.29);
  const eyes = [-0.075, 0.075].map((x) => { const e = put(head, new THREE.CapsuleGeometry(0.017, 0.035, 6, 14), new THREE.MeshBasicMaterial({ color: '#dff0ff' }), x, 0, 0.305); e.castShadow = false; return e; });
  const steam = Array.from({ length: 6 }, () => { const m = put(scene, new THREE.SphereGeometry(0.09, 20, 16), new THREE.MeshBasicMaterial({ color: '#d5d9df', transparent: true, depthWrite: false })); m.castShadow = m.receiveShadow = false; return m; });
  const ride = (f, at) => (f - at) * 0.045;               // 기계 밑을 at에 지난다
  function placeReader(f) {
    const here = rise(f, s.belt, 9), away = smooth((f - s.home + 8) / 8), side = rise(f, s.gather + 6, 14), k = here * (1 - away);
    reader.visible = k > 0.01; if (!reader.visible) return;
    reader.position.set(mix(0, 0.78, side), 0, mix(-0.42, -0.05, side)); reader.scale.setScalar(Math.max(k, 1e-4));
    const reads = [s.whole, ...s.bits], nod = reads.reduce((q, at) => q + hop(f, at + 6, 12, 1), 0), sniff = s.sniff.reduce((q, at) => q + hop(f, at + 11, 20, 1), 0);
    // 떡볶이 쪽으로 기웃거린다
    head.position.set(-0.24 * sniff, 1.52 - 0.05 * nod - 0.22 * sniff, 0); head.rotation.set(0.3 * (1 - side) + 0.12 * nod, -0.75 * side, 0.34 * sniff);
    const blink = 1 - 0.85 * hop(f, s.sniff[1] - 4, 6, 1); eyes.forEach((e) => { e.scale.y = blink; });
  }
  function placeBelt(f) {
    const k = rise(f, s.belt, 9) * (1 - smooth((f - s.gather + 4) / 10)); belt.visible = k > 0.01; if (!belt.visible) return;
    belt.scale.set(k, Math.max(k, 1e-4), Math.max(k, 1e-4)); const run = LONG - 0.3;
    ribs.forEach((r, i) => { r.position.x = ((((i / ribs.length) * run + f * 0.045) % run) + run) % run - run / 2; });
  }

  function placeCakeAndKnife(f) {
    const on = f > s.cakeDown - 14 && f < s.full + 1; cake.forEach((g) => { g.visible = on; });
    const b = rise(f, s.board, 1), out = smooth((f - s.belt + 9) / 9);
    board.visible = f > s.board - 9 && out < 1; board.position.set(0, drop(f, s.board, 3), 0.05); squash(board, spring(f - s.board, 0.2) + s.chop.reduce((q, at) => q + spring(f - at, 0.09), 0), b * (1 - out));
    if (on) cake.forEach((g, i) => {
      const home = CX + (i - (BITS - 1) / 2) * PIECE + split(f, i), jolt = s.chop.reduce((sum, at) => sum + (f >= at ? hop(f, at + 8, 8, 0.05 + 0.04 * random(i, at)) : 0), 0) + (f > s.pay[0] && f < s.belt - 8 ? 0.05 * Math.abs(Math.sin((Math.PI * f) / BEAT)) : 0);
      const fly = clamp((s.cakeDown - f) / 14), at = s.bits[i];
      g.position.set(home - 0.1 * fly, BH + CR + drop(f, s.cakeDown, 2.2, 14) + jolt, 0.2); g.rotation.set(0, 0, 0); let k = smooth((1 - fly) * 4); if (f < s.cakeDown) g.position.x = CX + (home - CX) * k - 0.1 * fly;   // 아직 한 줄이다: 가운데를 중심으로 함께 커진다
      if (f > s.cakeDown && f < s.hush) g.position.y += hop(f, Math.ceil(f / BEAT) * BEAT, BEAT, 0.03);
      if (f >= s.belt - 9) {   // 하나씩 기계 밑을 지나간다
        const x = ride(f, at), edge = smooth((1.3 - Math.abs(x)) / 0.22), leave = smooth((f - s.belt + 9) / 9);
        if (leave < 1) { k = 1 - leave; g.position.y += 0.6 * leave; }
        else { g.position.set(x, BY + CR + 0.01, 0.05); g.rotation.y = 0.5; k = edge; }
      }
      g.scale.setScalar(Math.max(k, 1e-4));
    });
    // 칼: 정박에 도마에 닿는다. 48박 전에는 보이지 않는다
    const last = s.chop.at(-1), off = smooth((f - last - 5) / 9), next = s.chop.findIndex((at) => at >= f), i = next < 0 ? s.chop.length - 1 : next, at = s.chop[i], before = s.chop[i - 1];
    knife.visible = f > s.chop[0] - 6 && off < 1; if (!knife.visible) return;
    const spot = (k) => CX + (k + 1 - BITS / 2) * PIECE;
    let y = 0, x = spot(i);
    if (f < at) { const t = clamp((at - f) / 6); y = before === undefined ? 2.4 * t * t : 0.75 * Math.sin(Math.PI * Math.min(1, (at - f) / (at - before)) ** 0.6); if (before !== undefined) x = mix(spot(i - 1), spot(i), smooth((f - before - 3) / 9)); }
    knife.position.set(x + 0.02, BH + y + 2.6 * off * off, 0.2); knife.rotation.z = 0.12 * clamp(y); knife.scale.setScalar(0.92);
  }

  // ── 두 음식 ── 어디에 있는지는 이 함수 둘이 모두 정한다
  function placeFoods(f) {
    const g0 = wrap(f), start = f < N / 2, gone = smooth((f - s.leave + 5) / 12), sway = 0.045 * Math.sin((Math.PI * f) / BEAT);
    const offTower = smooth((f - s.tank + 9) / 9), offCount = smooth((f - s.board + 9) / 9);
    // 떡볶이 컵
    {
      let x, y = 0, z = 0, k = 1, tilt = sway, q = pulse(f, 0.02);
      if (start && f < s.tank) { x = mix(CUP_X, -PAIR, gone); y = tower(g0, x, [...s.coins.map((c) => c - N), s.last], { out: offTower }); tilt *= 1.6; q += [...s.coins.map((c) => c - N), s.last].reduce((p, at) => p + spring(g0 - at, 0.07), 0); }
      if (start && f >= s.tank - 9) { x = -PAIR; y = Math.max(y, tankTop(f)); s.sip.forEach((at) => { y += hop(f, at, 9, 0.12); q += spring(f - at, 0.1); }); }
      if (f >= s.page - 8 && f < s.gather) { x = -PAIR; if (f < s.board) y = Math.max(y, 0) + tower(f, x, countKo, { side: -1, k: 0.86, out: offCount }); k = 1 - smooth((f - s.board) / 12); y += 0.5 * smooth((f - s.board) / 12); }
      if (f >= s.gather - 8) { const back = rise(f, s.gather, 8), away = smooth((f - s.home + 6) / 8); x = -0.35; y = 0; k = back * (1 - away); q += spring(f - s.full, 0.14); }
      if (f >= s.cup - 10) { x = CUP_X; k = 1; y = drop(f, s.cup, 3, 10) + tower(f, x, [...s.coins, s.last + N]); q = pulse(f, 0.02) + spring(f - s.cup, 0.2) + [...s.coins, s.last + N].reduce((p, at) => p + spring(f - at, 0.07), 0); tilt = sway * 1.6; }
      cup.visible = k > 0.01 && x !== undefined; if (cup.visible) { cup.position.set(x, y, z); cup.rotation.z = tilt; squash(cup, q, k); }
    }
    // 피자: 끝까지 통째로다
    {
      let x, y = 0, z = 0, k = 1, tilt = -sway, q = pulse(f, 0.015);
      if (start && f < s.tank) { x = mix(PIZZA_X, PAIR, gone); y = tower(g0, x, [s.one - N], { out: offTower }); }
      if (start && f >= s.tank - 9) { x = PAIR; y = Math.max(y, tankTop(f)); s.sip.forEach((at) => { y += hop(f, at, 9, 0.12); q += spring(f - at, 0.1); }); }
      if (f >= s.page - 8 && f < s.pizzaDown) { x = PAIR; y = Math.max(y, 0) + tower(f, x, countEn, { side: 1, k: 0.86, out: offCount }); }
      if (f >= s.board - 9 && f < s.belt) {   // 도마로 건너간다
        const t = clamp((f - s.board + 9) / (s.pizzaDown - s.board + 9)), top = EN * THICK * 0.86; x = mix(PAIR, 0.92, smooth(t)); y = mix(top, BH, t * t) + 0.5 * Math.sin(Math.PI * t); z = 0.1 * t; q += spring(f - s.pizzaDown, 0.16);
        if (t >= 1) { y = BH; if (f < s.hush || f > s.payPizza) y += 0.03 * Math.abs(Math.sin((Math.PI * f) / BEAT)); s.chop.forEach((at) => { if (f >= at) y += hop(f, at + 8, 8, 0.05); }); }
      }
      if (f >= s.belt - 9) { const leave = smooth((f - s.belt + 9) / 9), rx = ride(f, s.whole); if (leave < 1) { k = 1 - leave; y += 0.6 * leave; } else { x = rx; y = BY; z = 0.05; k = smooth((1.3 - Math.abs(rx)) / 0.22); tilt = 0; } }
      if (f >= s.gather) k = 0;
      if (f >= s.pizza - 10) { x = PIZZA_X; k = 1; z = 0; y = drop(f, s.pizza, 3, 10) + tower(f, x, [s.one]); q = pulse(f, 0.015) + spring(f - s.pizza, 0.2) + spring(f - s.one, 0.08); tilt = -sway; }
      pizza.visible = k > 0.01; if (pizza.visible) { pizza.position.set(x, y, z); pizza.rotation.set(0, -0.12, tilt); squash(pizza, q, k); }
    }
  }
  // 조각마다 동전 하나. 48박 뒤에 답을 세어 보여 준다
  function placePay(f) {
    const out = smooth((f - s.belt + 9) / 9), put1 = (at, x) => { if (f > at - 9 && out < 1) coins.place(used++, { x, z: 0.84, y: 0.036 + drop(f, at, 2.6), a: clamp((at - f) / 9) * Math.PI, k: 0.62 * (1 - out) }); };
    s.pay.forEach((at, i) => put1(at, CX + (i - 2) * PIECE + split(f, i))); put1(s.payPizza, 0.92);
    // 기계가 하나 읽을 때마다 동전 하나가 벨트 앞에 떨어진다
    const end = smooth((f - s.gather + 6) / 10); [[s.whole, 0.95], ...s.bits.map((at, i) => [at, -1.05 + i * 0.32])].forEach(([at, x]) => { if (f > at - 7 && end < 1) coins.place(used++, { x, z: 0.62, y: 0.036 + drop(f, at + 2, 1.5, 9), a: clamp((at + 2 - f) / 9) * Math.PI, k: 0.62 * (1 - end) }); });
  }
  function placeSteam(f) {
    steam.forEach((m, i) => { const t = (((f - s.full) / 44 + i / steam.length) % 1 + 1) % 1, on = rise(f, s.full + 10, 10) * (1 - smooth((f - s.home + 10) / 8)); m.visible = on > 0.01; if (!m.visible) return; m.position.set(-0.35 + 0.09 * Math.sin(i * 2.1 + t * 5), 0.75 + 0.85 * t, -0.1); m.scale.setScalar(0.5 + 1.1 * t); m.material.opacity = 0.34 * on * Math.sin(Math.PI * t); });
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4; used = 0;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeFoods(f); placeKeys(f); placeBeam(f); placeTanks(f); placePages(f); placeCakeAndKnife(f); placeBelt(f); placeReader(f); placePay(f); placeSteam(f);
    for (let i = used; i < 48; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  let ready = false;
  function overlay() {
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96];                                                    // 줄마다 [글자 크기, 내려오는 만큼]
    const PLACE = { 0: [88, -14], 1: [88, 100], 2: TOP, 3: UNDER, 7: TOP, 8: UNDER, 13: [116, 0], 16: TOP, 17: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
