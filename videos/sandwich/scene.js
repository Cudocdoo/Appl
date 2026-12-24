// "빵은 몇 장?": 같은 빵이 두 장, 세 장으로 쌓이다가, 다 덜어낸 한 장 위에서 가장 활짝 핀다.
import * as THREE from 'three';

export const look = { targetY: 1.0, captionTop: 1340, shadowOpacity: 0.36, environment: 'studio', samples: 32 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const during = (f, [from, to]) => (f - from) / (to - from);
const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

const BREAD = 0.17;                  // 빵 한 장의 두께
const SMALL = 0.6;                   // 셋이 나란히 설 때의 크기
const YAW = -0.5;                    // 비스듬히 돌려 두께와 윗면을 함께 보여준다
const FALL = 13;                     // 화면 밖에서 떨어지는 프레임 수
const FAR = 6.5;                     // 화면 밖까지의 거리
// 층 높이: 재료마다 아래에서부터 얼마나 떨어져 있는지
const CROQUE = { ham: BREAD, cheese: BREAD + 0.085, top: BREAD + 0.15 };
const CLUB = { lettuce1: 0.17, tomato1: 0.26, turkey: 0.35, middle: 0.47, bacon: 0.64, lettuce2: 0.72, tomato2: 0.81, third: 0.9, pick: 1.07 };

// ── 재료 만들기 ──
const colored = (roughness, extra = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, ...extra });
const MATTE = colored(0.75), MOIST = colored(0.32, { clearcoat: 0.5, clearcoatRoughness: 0.25 });
const mesh = (geometry, material) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; return m; };

// 둥글납작한 조각. 가장자리의 물결(wave)과 네모난 정도(square)를 바꿔 여러 재료가 된다. 바닥이 y=0.
function disc({ r, h, wave = 0, waves = 7, square = 2, wobble = 0, stretch = 1, paint, seed = 0, material = MOIST }) {
  const AROUND = 120, RINGS = 22;
  const position = [], color = [], index = [], c = new THREE.Color();
  for (let i = 0; i <= 2 * RINGS; i++) {
    const t = i <= RINGS ? i / RINGS : 2 - i / RINGS;
    const rho = 1 - (1 - t) ** 2, side = i <= RINGS ? 1 : -1;
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      const plan = (Math.abs(ca) ** square + Math.abs(sa) ** square) ** (-1 / square);
      const R = r * plan * rho * (1 + wobble * Math.sin(3 * a + seed) + 0.6 * wobble * Math.sin(5 * a + 2 * seed));
      const y = h / 2 + side * (h / 2) * Math.sqrt(Math.max(0, 1 - rho ** 8))
        + wave * rho ** 3 * (Math.sin(waves * a + seed) + 0.5 * Math.sin((2 * waves + 1) * a + 3 * seed));
      position.push(R * ca * stretch, y, R * sa);
      c.set(paint(rho, a, R * ca * stretch, R * sa));
      color.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < 2 * RINGS; i++) for (let j = 0; j < AROUND; j++) {
    const p = i * AROUND + j, q = i * AROUND + ((j + 1) % AROUND);
    index.push(p, q, p + AROUND, q, q + AROUND, p + AROUND);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return mesh(g, material);
}

// 길쭉한 띠(베이컨, 연어). 길이를 따라 물결친다.
function strip({ length, width, h, wave, waves, paint, curl = 0 }) {
  const g = new THREE.BoxGeometry(length, h, width, 90, 1, 24);
  const p = g.attributes.position, color = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), u = x / length, v = z / width;
    p.setY(i, p.getY(i) + h / 2 + wave * (1 + Math.sin(u * waves * 2 * Math.PI + v * 1.2)));
    p.setZ(i, z * (1 - 0.35 * (2 * Math.abs(u)) ** 6) + curl * Math.sin(u * 5));
    c.set(paint(u, v)); color.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return mesh(g, MOIST);
}
const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const at = (m, x, y, z, turn = 0) => { m.position.set(x, y, z); m.rotation.y = turn; return m; };
const blend = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

const makeHam = () => group(
  at(disc({ r: 0.56, h: 0.045, square: 3, wave: 0.012, waves: 5, wobble: 0.03, seed: 1, paint: (rho) => blend('#ee9c98', '#f7d3cb', (rho - 0.93) * 20) }), 0.02, 0, 0),
  at(disc({ r: 0.55, h: 0.045, square: 3, wave: 0.014, waves: 6, wobble: 0.035, seed: 3, paint: (rho) => blend('#f0a5a0', '#f8d8d0', (rho - 0.93) * 20) }), -0.02, 0.04, 0.01, 0.2));
const makeTurkey = () => group(...[0, 1, 2].map((i) =>
  at(disc({ r: 0.55 - 0.01 * i, h: 0.04, square: 2.7, wave: 0.014, waves: 4 + i, wobble: 0.05, seed: 2 * i, material: MATTE, paint: (rho) => blend('#f3dcc0', '#d9a56f', (rho - 0.9) * 9) }), 0.02 * (i - 1), 0.035 * i, 0.02 * (1 - i), i)));
const makeLettuce = (seed) => disc({ r: 0.62, h: 0.03, square: 2.8, wave: 0.032, waves: 11, wobble: 0.04, seed, material: colored(0.5),
  paint: (rho, a) => blend('#d5e8a0', '#5fa63a', rho ** 2.2 * 1.05 + 0.12 * Math.sin(a * 9)) });
const tomatoSlice = (seed) => disc({ r: 0.275, h: 0.08, seed, paint: (rho, a) => {
  if (rho > 0.9) return '#cf2a1c';
  return blend('#ea5540', '#f29a5c', rho > 0.32 && rho < 0.74 ? 1.5 * (0.5 + 0.5 * Math.cos(6 * a)) - 0.35 : 0);
} });
const makeTomato = (seed) => group(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => at(tomatoSlice(seed + i), 0.285 * x, 0, 0.28 * z, i + seed)));
const makeBacon = () => group(...[-0.42, -0.14, 0.14, 0.42].map((z, i) => at(strip({ length: 1.27, width: 0.23, h: 0.025, wave: 0.02, waves: 3.5,
  paint: (u, v) => blend('#8f2f1c', '#ecc099', 1.6 * Math.sin(v * 9 + 0.7 * Math.sin(u * 7 + i)) - 0.35) }), 0.02 * (i % 2 ? 1 : -1), 0, z)));
function makePick() {
  const stick = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#d9b27c', roughness: 0.7 }));
  stick.position.y = 0.12;
  const olive = mesh(new THREE.SphereGeometry(0.085, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#7d9a35', roughness: 0.3, clearcoat: 0.6 }));
  olive.position.y = 0.36; olive.scale.y = 1.2;
  return group(stick, olive);
}

// 치즈: 녹으면(melt 0→1) 옆으로 방울이 흘러내린다
function makeCheese(size, drops) {
  const g = group(disc({ r: size, h: 0.055, square: 9, paint: () => '#eda022' }));
  const material = new THREE.MeshPhysicalMaterial({ color: '#eda022', roughness: 0.3, clearcoat: 0.5 });
  const drips = drops.map(([side, along, length, width]) => {
    // 위는 넓게 퍼지고, 목은 가늘고, 끝에 둥근 방울이 맺힌다. 길이 방향으로만 늘어난다.
    const tip = width / length;
    const line = [[1.9, 0], [1.25, -0.1], [0.85, -0.3], [0.8, -0.55], [0.95, -1 + tip]].map(([r, y]) => new THREE.Vector2(r * width, Math.max(y, -1 + tip)));
    const points = new THREE.SplineCurve(line).getPoints(24);
    for (let i = 1; i <= 10; i++) { const q = (i / 10) * (Math.PI / 2); points.push(new THREE.Vector2(0.95 * width * Math.cos(q), -1 + tip - tip * Math.sin(q))); }
    const d = mesh(new THREE.LatheGeometry(points, 28), material);
    const edge = size - 0.004;
    d.position.set([edge, -edge, along, along][side], 0.05, [along, along, edge, -edge][side]);
    g.add(d);
    return { d, length };
  });
  g.userData.melt = (m) => drips.forEach(({ d, length }) => {
    d.visible = m > 0.01;
    d.scale.set(1, Math.max(0.001, length * m), 1);
  });
  return g;
}
const makeMiddleCheese = () => makeCheese(0.585, [[0, -0.3, 0.13, 0.04], [0, 0.12, 0.2, 0.05], [0, 0.38, 0.1, 0.035], [2, -0.36, 0.17, 0.045], [2, 0.02, 0.1, 0.04], [2, 0.3, 0.22, 0.05], [1, 0.1, 0.15, 0.045]]);
// 윗면에 얹혀 노릇하게 녹은 치즈
const makeCrown = () => disc({ r: 0.53, h: 0.05, square: 3.4, wobble: 0.045, wave: 0.006, waves: 5, seed: 2,
  paint: (rho, a, x, z) => blend('#e9a42c', '#9a4a14', 1.5 * (Math.sin(x * 13 + 2) * Math.sin(z * 15 + 1) + 0.5 * Math.sin(x * 29) * Math.sin(z * 25 + 2)) - 0.55) });

// ── 빵: 겉은 껍질, 속은 작은 구멍이 난 흰 살 ──
function crumb(base, dots, seeds) {
  const size = 768, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  pen.fillStyle = base; pen.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    pen.fillStyle = dots[i % dots.length];
    pen.globalAlpha = 0.12 + 0.3 * random(i, 4);
    pen.beginPath();
    pen.ellipse(size * random(i, 1), size * random(i, 2), 1 + 5 * random(i, 3) ** 3, 1 + 3.5 * random(i, 5) ** 3, 3 * random(i, 6), 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
  for (let i = 0; i < seeds; i++) {
    pen.fillStyle = i % 2 ? '#d9b98a' : '#3a2115';
    pen.beginPath(); pen.ellipse(size * random(i, 7), size * random(i, 8), 8, 4, 3 * random(i, 9), 0, 7); pen.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / 1.7, 1 / 1.7); map.offset.set(0.5, 0.5); map.anisotropy = 4;
  return map;
}
function extrude(shape, face, crust) {
  const bevel = 0.035;
  const g = new THREE.ExtrudeGeometry(shape, { depth: BREAD - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 20 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
  return mesh(g, [face, crust]);
}
function toastShape() { // 식빵: 위쪽 두 귀가 볼록하다
  const s = new THREE.Shape();
  s.moveTo(-0.5, -0.6);
  s.lineTo(0.5, -0.6); s.quadraticCurveTo(0.59, -0.6, 0.59, -0.51);
  s.lineTo(0.57, 0.24);
  s.bezierCurveTo(0.7, 0.36, 0.64, 0.6, 0.4, 0.6);
  s.bezierCurveTo(0.2, 0.6, 0.15, 0.57, 0, 0.57);
  s.bezierCurveTo(-0.15, 0.57, -0.2, 0.6, -0.4, 0.6);
  s.bezierCurveTo(-0.64, 0.6, -0.7, 0.36, -0.57, 0.24);
  s.lineTo(-0.59, -0.51); s.quadraticCurveTo(-0.59, -0.6, -0.5, -0.6);
  return s;
}
function ryeShape() {
  const s = new THREE.Shape(), w = 0.74, h = 0.47, r = 0.12;
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}
let whiteCrumb;
function makeSlice() {
  whiteCrumb ??= crumb('#fff6e2', ['#e6cf9f', '#ffffff', '#efdcb4'], 0);
  const face = new THREE.MeshPhysicalMaterial({ map: whiteCrumb, roughness: 0.9 });
  const crust = new THREE.MeshPhysicalMaterial({ roughness: 0.65 });
  const slice = extrude(toastShape(), face, crust);
  const [f0, f1, c0, c1] = ['#eddcc0', '#c9853c', '#c98a45', '#874a1a'].map((c) => new THREE.Color(c));
  slice.userData.toast = (t) => { face.color.copy(f0).lerp(f1, t); crust.color.copy(c0).lerp(c1, t); };
  slice.userData.toast(0);
  return slice;
}

// ── 오픈 샌드위치 재료의 자리 [x, 높이, z] ──
function makeToppings() {
  const salmon = () => {
    const paint = (u, v) => blend('#f58a52', '#ffd2b0', 5 * Math.sin(u * 46 + 5 * v * v) - 3.6);
    return group(
      at(strip({ length: 0.82, width: 0.34, h: 0.03, wave: 0.055, waves: 3, paint }), -0.27, 0, 0.13, 0.25),
      at(strip({ length: 0.82, width: 0.34, h: 0.03, wave: 0.055, waves: 3, paint }), 0.26, 0.01, 0.17, -0.2));
  };
  const egg = (i) => group(
    disc({ r: 0.2, h: 0.05, stretch: 1.12, seed: i, paint: () => '#ece8dd' }),
    at(disc({ r: 0.115, h: 0.045, seed: i, material: MATTE, paint: (rho) => blend('#ec930f', '#efa92e', (rho - 0.75) * 4) }), 0.01, 0.022, 0));
  const cucumber = (i) => disc({ r: 0.165, h: 0.035, seed: i, paint: (rho, a) => (rho > 0.9 ? '#3f7d2c' : blend('#d8ecb4', '#b4d888', rho < 0.55 ? 0.6 + 0.6 * Math.cos(9 * a) : 0)) });
  const radish = (i) => disc({ r: 0.115, h: 0.028, seed: i, paint: (rho) => (rho > 0.86 ? '#d92b62' : '#fff4f5') });
  const dill = () => {
    const green = new THREE.MeshStandardMaterial({ color: '#4c8a2c', roughness: 0.7 });
    const g = new THREE.Group();
    [[-0.42, 0.24, 0.3], [0.06, 0.12, -0.5], [0.45, 0.24, 0.9]].forEach(([x, z, turn]) => {
      const sprig = new THREE.Group();
      const add = (length, px, pz, a) => {
        const m = mesh(new THREE.CylinderGeometry(0.004, 0.008, length, 6), green);
        m.position.set(px + (Math.cos(a) * length) / 2, 0.012 * Math.sin(px * 40), pz - (Math.sin(a) * length) / 2);
        m.rotation.set(0, a, -Math.PI / 2, 'YXZ');
        sprig.add(m);
      };
      add(0.34, -0.17, 0, 0);
      for (let i = 0; i < 9; i++) for (const k of [-1, 1]) add(0.11 - 0.008 * i, -0.13 + i * 0.034, 0, k * 0.9);
      sprig.position.set(x, 0.13, z); sprig.rotation.y = turn;
      g.add(sprig);
    });
    return g;
  };
  return {
    leaf: [disc({ r: 0.5, h: 0.025, square: 2.8, stretch: 1.55, wave: 0.028, waves: 12, wobble: 0.04, seed: 4, material: colored(0.5), paint: (rho, a) => blend('#cfe596', '#5fa63a', rho ** 2 + 0.1 * Math.sin(9 * a)) }), 0, 0.02, 0, 0],
    salmon: [salmon(), 0, 0.05, 0, 0],
    egg0: [egg(0), -0.47, 0.12, -0.2, 0.3], egg1: [egg(1), -0.02, 0.12, -0.23, -0.2], egg2: [egg(2), 0.44, 0.12, -0.2, 0.5],
    cucumber0: [cucumber(0), -0.56, 0.17, 0.12, 0, 0.35], cucumber1: [cucumber(1), 0.02, 0.19, 0.03, 0, 0.4], cucumber2: [cucumber(2), 0.57, 0.17, 0.12, 0, 0.35],
    radish0: [radish(0), -0.25, 0.2, 0.1, 0, 0.3], radish1: [radish(1), 0.3, 0.2, 0.1, 0, 0.3], radish2: [radish(2), 0.13, 0.19, 0.3, 0, 0.2],
    dill: [dill(), 0, 0.06, 0, 0],
  };
}

const makeClubFilling = { lettuce1: () => makeLettuce(1), tomato1: () => makeTomato(0), turkey: makeTurkey, bacon: makeBacon, lettuce2: () => makeLettuce(5), tomato2: () => makeTomato(2), pick: makePick };

export function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames;
  const since = (f, start) => (((f - start) % N) + N) % N; // 원형 시계: 끝난 박자의 여운이 처음으로 이어진다

  // 주인공 자리: 식빵 세 장과 재료, 그리고 호밀빵
  const hero = new THREE.Group(), body = new THREE.Group();
  hero.add(body); scene.add(hero);
  const [base, top, third] = [makeSlice(), makeSlice(), makeSlice()];
  const crown = makeCrown();
  top.add(crown); crown.position.y = BREAD - 0.012;
  const made = { ham: makeHam(), cheese: makeMiddleCheese() };
  for (const [name, make] of Object.entries(makeClubFilling)) made[name] = make();
  const heights = { ...CROQUE, ...CLUB };
  const flat = new THREE.Group(); // 뒤집히는 바닥 빵
  const ryeFace = new THREE.MeshPhysicalMaterial({ map: crumb('#8d5a35', ['#5d3720', '#a87348', '#6f4527'], 170), roughness: 0.9 });
  const rye = extrude(ryeShape(), ryeFace, new THREE.MeshPhysicalMaterial({ color: '#5a3219', roughness: 0.7 }));
  const butter = at(disc({ r: 0.43, h: 0.03, square: 6, stretch: 1.58, wobble: 0.01, paint: () => '#fbe9a0' }), 0, BREAD - 0.008, 0);
  rye.add(butter);
  base.position.y = rye.position.y = -BREAD / 2;
  flat.add(base, rye);
  body.add(flat, top, third, ...Object.values(made));
  const toppings = makeToppings();
  for (const [m] of Object.values(toppings)) body.add(m);

  // 마지막에 나란히 서는 완성품
  const slices = (g, toast, ys) => ys.forEach((y) => { const b = makeSlice(); b.userData.toast(toast); b.position.y = y; g.add(b); });
  const croque = new THREE.Group(), club = new THREE.Group();
  slices(croque, 1, [0, CROQUE.top]);
  const cheese = makeMiddleCheese(); cheese.userData.melt(1);
  croque.add(at(makeHam(), 0, CROQUE.ham, 0), at(cheese, 0, CROQUE.cheese, 0), at(makeCrown(), 0, CROQUE.top + BREAD - 0.012, 0));
  slices(club, 0.38, [0, CLUB.middle, CLUB.third]);
  for (const [name, make] of Object.entries(makeClubFilling)) club.add(at(make(), 0, CLUB[name], 0));
  const guests = [['croque', croque, -1.02], ['club', club, 1.02]];
  for (const [, g] of guests) scene.add(g);

  // 떨어져 닿고(land), 튕겨 나간다(leave). 화면 밖이면 숨긴다.
  function place(m, f, { land, leave, side, name }, x, y, z, spin = 0) {
    const out = f - leave, left = land - f;
    m.visible = left < FALL && out < FALL + 3;
    if (!m.visible) return;
    m.position.set(x, y, z); m.rotation.set(spin, m.userData.turn ?? 0, 0);
    if (left > 0) {
      const u = left / FALL; // 1이면 화면 밖, 0이면 닿음
      if (side === 'top') { m.position.y += FAR * (1 - (1 - u) ** 2); m.rotation.z = 0.5 * u; }
      else {
        const dir = side === 'left' ? -1 : 1;
        // 화면의 좌우로 곧게 들어오도록 비스듬히 선 몸통의 각도를 되돌린다
        m.position.x += dir * 5 * u * Math.cos(YAW); m.position.z += dir * 5 * u * Math.sin(YAW);
        m.position.y += 2.6 * u * (1.25 - u); m.rotation.z = -dir * 0.7 * u;
      }
    } else if (out > 0) {
      const u = out / FALL, dir = name.charCodeAt(name.length - 1) % 2 ? 1 : -1;
      m.position.y += FAR * 1.15 * (0.45 * u + 0.7 * u * u);
      m.position.x += dir * 1.5 * u; m.rotation.z = -dir * 1.7 * u;
    }
  }
  // 닿을 때마다 몸이 살짝 눌렸다 돌아온다
  const presses = [
    [0, 1], ...s.top.map((h) => [h.land, 0.8]), [s.third.land, 1.1], [s.turnRye[1], 1.5], [s.turnBread[1], 1],
    ...s.fillings.map((x) => [x.land, 0.4]), ...s.toppings.map((x) => [x.land, 0.35]),
    ...s.hops.filter((h) => h.who === 'hero' || h.who === 'all').map((h) => [h.frame, 0.5 + h.height]),
  ];
  const squash = (f, list) => list.reduce((sum, [b, power]) => {
    const t = since(f, b);
    return t < 26 ? sum + 0.1 * power * Math.exp(-t / 4.2) * Math.cos(t * 0.75) : sum;
  }, 0);
  const hopAt = (f, who) => s.hops.reduce((up, h) => {
    if (h.who !== who && h.who !== 'all') return up;
    const air = Math.round(7 + 12 * h.height), p = (f - h.frame + air) / air;
    return p > 0 && p < 1 ? Math.max(up, h.height * 4 * p * (1 - p)) : up;
  }, 0);

  const RAD = Math.PI / 180, distance = camera.position.distanceTo(new THREE.Vector3(0, look.targetY, 0));
  const target = new THREE.Vector3(0, look.targetY, 0);

  function update(frame) {
    const f = ((frame % N) + N) % N;

    // 카메라: 빵 한 장이 남으면 위로 올라가 윗면을 보여준다
    let pitch = mix(20, 47, smooth(during(f, s.cameraUp)));
    pitch = mix(pitch, 27, smooth(during(f, s.cameraLine)));
    pitch = mix(pitch, 20, smooth(during(f, s.cameraDown))) * RAD;
    camera.position.set(0, target.y + distance * Math.sin(pitch), distance * Math.cos(pitch));
    camera.lookAt(target);

    // 몸통: 뛰고, 눌리고, 천천히 돌며 옆면을 보여준다
    const k = squash(f, presses);
    const scale = mix(mix(1, SMALL, smooth(during(f, s.shrink))), 1, smooth(during(f, s.grow)));
    hero.position.y = hopAt(f, 'hero');
    hero.scale.set(scale * (1 + k * 0.45), scale * (1 - k), scale * (1 + k * 0.45));
    hero.rotation.y = YAW + 0.1 * Math.sin((2 * Math.PI * f) / 128) + 0.28 * smooth(during(f, s.turnRye)) * (1 - smooth(during(f, s.turnBread)));

    // 구워진 정도
    const golden = smooth(during(f, s.toast));
    const toast = f < s.turnRye[1] ? mix(golden, 0.38, smooth(during(f, s.untoast))) : 0;
    base.userData.toast(toast);
    top.userData.toast(f < s.topLeave + 40 ? toast : 0);
    third.userData.toast(0.38);

    // 바닥 빵: 한 장만 남으면 공중에서 한 바퀴 돌아 호밀빵이 되고, 끝에 다시 식빵으로 돌아온다
    const flip = (range) => clamp(during(f, range));
    const a = flip(s.turnRye), b = flip(s.turnBread);
    const isRye = a > 0.326 && b < 0.326; // 옆면만 보이는 순간에 바꿔 티가 나지 않는다
    base.visible = !isRye; rye.visible = isRye;
    const p = b > 0 ? b : a;
    flat.rotation.x = 2 * Math.PI * (p < 1 ? p * p * (3 - 2 * p) : 0);
    flat.position.y = BREAD / 2 + 4 * 1.5 * p * (1 - p);

    // 덮개 빵
    const last = s.top.filter((h) => f >= h.start).at(-1);
    const index = s.top.indexOf(last);
    const level = (i) => ({ bare: BREAD, croque: CROQUE.top, middle: CLUB.middle })[i < 0 ? 'bare' : s.top[i].to];
    top.visible = f < s.topLeave + FALL + 3 || f > N - 18;
    top.position.set(0, level(index), 0); top.rotation.set(0, 0, 0);
    if (last && f < last.land) {
      const q = during(f, [last.start, last.land]);
      top.position.y = mix(level(index - 1), level(index), q) + 4 * last.height * q * (1 - q);
      top.rotation.z = 0.12 * Math.sin(2 * Math.PI * q) * last.height;
    }
    if (f > N - 18) { const u = (N - f) / 18; top.position.y = BREAD + 7 * (1 - (1 - u) ** 2); top.rotation.z = 0.4 * u; }
    else if (f > s.topLeave) place(top, f, { land: -99, leave: s.topLeave, name: 'b' }, 0, CLUB.middle, 0);
    place(third, f, { ...s.third, side: 'top', name: 'c' }, 0, CLUB.third, 0);

    // 녹는 치즈
    const melt = smooth(during(f, s.melt));
    made.cheese.userData.melt(melt);
    const melted = melt * (1 - smooth(during(f, [s.untoast[0], s.untoast[0] + 8])));
    crown.visible = melted > 0.01;
    crown.scale.set(mix(0.3, 1, melted), Math.max(0.01, melted), mix(0.3, 1, melted));

    for (const item of s.fillings) place(made[item.name], f, item, 0, heights[item.name], 0);
    for (const item of s.toppings) {
      const [m, x, y, z, turn, tilt = 0] = toppings[item.name];
      m.userData.turn = turn;
      place(m, f, item, x, BREAD + y, z, tilt);
    }

    // 나란히 서는 두 샌드위치: 위에서 떨어져 닿고, 다시 뛰어올라 떠난다
    for (const [name, g, x] of guests) {
      const land = s.guests[name], left = land - f, out = f - s.leave;
      g.visible = left < 16 && out < 16;
      const q = squash(f, [[land, 1.2], ...s.hops.filter((h) => h.who === name || h.who === 'all').map((h) => [h.frame, 0.5 + h.height])].filter(([at]) => f >= at));
      g.scale.set(SMALL * (1 + q * 0.45), SMALL * (1 - q), SMALL * (1 + q * 0.45));
      g.rotation.y = YAW;
      const u = clamp(left / 16);
      g.position.set(x, left > 0 ? 7 * (1 - (1 - u) ** 2) : hopAt(f, name), 0);
      if (out > 0) g.position.y += 8 * (0.4 * (out / 16) + 0.7 * (out / 16) ** 2);
    }
    shadows();
  }

  // 높이 뜬 물체의 그림자는 여러 조각으로 흩어져 얼룩이 되므로, 바닥 가까이 있을 때만 그린다
  const casters = [top, third, croque, club, ...Object.values(made), ...Object.values(toppings).map(([m]) => m)]
    .map((g) => { const list = []; g.traverse((o) => o.isMesh && list.push(o)); return [g, list]; });
  const spot = new THREE.Vector3();
  function shadows() {
    for (const [g, list] of casters) { const near = g.getWorldPosition(spot).y < 2.4; for (const m of list) m.castShadow = near; }
  }

  const labels = [['빵 2장', -1.02], ['빵 1장', 0], ['빵 3장', 1.02]].map(([text, x]) => {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: `${540 + x * 180}px`, top: '1232px', transform: 'translate(-50%,-50%)', font: '600 32px/1 "Pretendard"', letterSpacing: '-.02em', color: '#1d1d1f', whiteSpace: 'nowrap' });
    d.textContent = text;
    document.body.append(d);
    return d;
  });
  function overlay(frame) {
    const f = ((frame % N) + N) % N;
    labels.forEach((d, i) => { d.style.opacity = smooth((f - s.labels[0] + 2 - [0, 4, 8][i]) / 6) * (1 - smooth((f - s.labels[1]) / 8)); });
  }
  return { update, overlay };
}
