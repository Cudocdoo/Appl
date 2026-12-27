// 샌드위치 재료. 모양은 videos/sandwich/scene.js에서 옮겨 왔다(그 영상을 건드리지 않으려고 복사했다).
import * as THREE from 'three';
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const BREAD = 0.17;                  // 빵 한 장의 두께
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

const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const at = (m, x, y, z, turn = 0) => { m.position.set(x, y, z); m.rotation.y = turn; return m; };
const blend = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

const makeHam = () => group(
  at(disc({ r: 0.56, h: 0.045, square: 3, wave: 0.012, waves: 5, wobble: 0.03, seed: 1, paint: (rho) => blend('#ee9c98', '#f7d3cb', (rho - 0.93) * 20) }), 0.02, 0, 0),
  at(disc({ r: 0.55, h: 0.045, square: 3, wave: 0.014, waves: 6, wobble: 0.035, seed: 3, paint: (rho) => blend('#f0a5a0', '#f8d8d0', (rho - 0.93) * 20) }), -0.02, 0.04, 0.01, 0.2));
const makeLettuce = (seed) => disc({ r: 0.62, h: 0.03, square: 2.8, wave: 0.032, waves: 11, wobble: 0.04, seed, material: colored(0.5),
  paint: (rho, a) => blend('#d5e8a0', '#5fa63a', rho ** 2.2 * 1.05 + 0.12 * Math.sin(a * 9)) });
const tomatoSlice = (seed) => disc({ r: 0.275, h: 0.08, seed, paint: (rho, a) => {
  if (rho > 0.9) return '#cf2a1c';
  return blend('#ea5540', '#f29a5c', rho > 0.32 && rho < 0.74 ? 1.5 * (0.5 + 0.5 * Math.cos(6 * a)) - 0.35 : 0);
} });
const makeTomato = (seed) => group(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => at(tomatoSlice(seed + i), 0.285 * x, 0, 0.28 * z, i + seed)));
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

export { BREAD, makeHam, makeLettuce, makeTomato, makeMiddleCheese, makeSlice };
