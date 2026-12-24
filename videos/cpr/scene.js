// "당신이 심장입니다": 멈춰서 회색이 된 심장을 두 손이 눌러, 누를 때마다 빨강이 차오른다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const look = { targetY: 0, shadowOpacity: 0.34, environment: 'studio', samples: 32 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const GREY = '#c9ccd0', HAND = '#565c66', SLEEVE = '#a3abb6', INK = '#1d1d1f';
const HEIGHT = 1.1;  // 심장의 키
const SEAT = 0.93;   // 두 봉우리 사이, 손이 닿는 높이
const HOVER = 0.2;   // 살아 있는 심장이 떠 있는 높이

const plastic = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.3, ...extra });
const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
function put(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ── 찰흙 빚기: "겉면까지의 거리"를 알려주는 함수를 매끈한 입체로 바꾼다 ──
function sculpt(distance, [x0, y0, z0], [x1, y1, z1], cell) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1;
  const at = (i, j, k) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[at(i, j, k)] = distance(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const points = [], normals = [], faces = [];
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0; const s = [0, 0, 0];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue;
      const p = corner[a], q = corner[a | bit], u = d[at(i + p[0], j + p[1], k + p[2])], v = d[at(i + q[0], j + q[1], k + q[2])];
      if (u < 0 === v < 0) continue;
      const t = u / (u - v); n++;
      for (let e = 0; e < 3; e++) s[e] += p[e] + (q[e] - p[e]) * t;
    }
    if (!n) continue;
    id[at(i, j, k)] = points.length / 3;
    const x = x0 + (i + s[0] / n) * cell, y = y0 + (j + s[1] / n) * cell, z = z0 + (k + s[2] / n) * cell, h = cell * 0.6;
    const g = new THREE.Vector3(distance(x + h, y, z) - distance(x - h, y, z), distance(x, y + h, z) - distance(x, y - h, z), distance(x, y, z + h) - distance(x, y, z - h)).normalize();
    points.push(x, y, z); normals.push(g.x, g.y, g.z);
  }
  const step = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let e = 0; e < 3; e++) {
    const c = at(i, j, k), inside = d[c] < 0;
    if (inside === d[c + step[e]] < 0) continue;
    const u = step[(e + 1) % 3], v = step[(e + 2) % 3], q = [id[c - u - v], id[c - v], id[c], id[c - u]];
    faces.push(...(inside ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  return geometry;
}
// 두 덩어리를 찰흙처럼 이어 붙인다
const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const capsule = (a, b, r0, r1 = r0) => {
  const ab = b.map((v, i) => v - a[i]), len = ab.reduce((s, v) => s + v * v, 0);
  return (x, y, z) => {
    const t = clamp(((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / len);
    return Math.hypot(x - a[0] - ab[0] * t, y - a[1] - ab[1] * t, z - a[2] - ab[2] * t) - mix(r0, r1, t);
  };
};

// ── 심장. 아래 뾰족한 끝이 높이 0 ──
function createHeart(color) {
  const f = (x, y, z) => { const a = x * x + 2.25 * z * z + y * y - 1; return a - y * Math.cbrt(x * x + 0.1125 * z * z); };
  const geometry = sculpt(f, [-1.3, -1.15, -0.85], [1.3, 1.4, 0.85], 0.03);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox, k = HEIGHT / (max.y - min.y);
  geometry.translate(0, -min.y, 0).scale(k, k, k);
  const level = { value: 1 }, wave = { value: 0 };
  const material = plastic(color, { roughness: 0.28 });
  // 높이 level까지만 빨갛고 그 위는 회색
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { level, wave, grey: { value: new THREE.Color(GREY) } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform float level, wave; uniform vec3 grey;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float line = mix(-0.08, ${(HEIGHT + 0.08).toFixed(2)}, level) + 0.022 * sin(vSpot.x * 8. + wave) ;
        diffuseColor.rgb = mix(diffuseColor.rgb, grey, smoothstep(line - 0.008, line + 0.008, vSpot.y));`);
  };
  const heart = new THREE.Group();
  put(heart, geometry, material);
  return { heart, level, wave };
}

// ── 손. 손목 아래 두툼한 곳이 원점, 손가락은 왼쪽, 손등은 위 ──
function createHand(lean, curl) {
  const parts = [];
  const palm = (x, y, z) => { // 모서리가 둥근 납작한 상자
    const q = [Math.abs(x + 0.2) - 0.17, Math.abs(y) - 0.015, Math.abs(z) - 0.16];
    return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - 0.09;
  };
  const LENGTH = [0.29, 0.37, 0.4, 0.35];
  const fingers = LENGTH.map((len, i) => {
    const z = -0.19 + i * 0.128, knuckle = [-0.36, 0.02, z], mid = [-0.36 - len * 0.55, 0.02 - curl * 0.3, z * 1.12], tip = [-0.36 - len, -0.02 - curl, z * 1.16];
    const a = capsule(knuckle, mid, 0.067, 0.063), b = capsule(mid, tip, 0.063, 0.056);
    return (x, y, z2) => Math.min(a(x, y, z2), b(x, y, z2));
  });
  const thumb = capsule([-0.06, -0.01, 0.15], [-0.34, -0.03, 0.37], 0.088, 0.063);
  const up = [lean, 0.42, -0.03];
  const wrist = capsule([-0.02, 0.0, 0], up, 0.115, 0.105);
  parts.push(palm, wrist, thumb);
  const distance = (x, y, z) => blend(parts.reduce((d, p) => blend(d, p(x, y, z), 0.09), 9), Math.min(...fingers.map((g) => g(x, y, z))), 0.035);
  const hand = new THREE.Group();
  put(hand, sculpt(distance, [-0.9, -0.36, -0.36], [0.36, 0.62, 0.5], 0.014), matte(HAND));
  // 소매
  const sleeve = new THREE.Group();
  sleeve.position.set(lean * 0.62, 0.27, -0.02);
  sleeve.rotation.z = -Math.atan2(lean, 0.42);
  const profile = [[0.001, 0.0], [0.14, 0], [0.165, 0.02], [0.165, 0.11], [0.148, 0.13], [0.16, 0.44], [0.135, 0.47], [0.001, 0.47]].map(([r, y]) => new THREE.Vector2(r, y));
  put(sleeve, new THREE.LatheGeometry(profile, 48), matte(SLEEVE)).castShadow = false; // 높은 곳의 그림자는 흩어져 지저분하다
  hand.add(sleeve);
  return hand;
}

// ── 119 버튼 ──
const KEY = 0.5;
function createKey(text) {
  const g = new THREE.Group();
  put(g, new RoundedBoxGeometry(KEY, KEY, 0.2, 6, 0.09), plastic('#eceef0'), 0, KEY / 2, 0);
  const c = document.createElement('canvas');
  c.width = c.height = 320;
  const pen = c.getContext('2d');
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = INK; pen.font = '700 250px Pretendard';
  pen.fillText(text, 160, 172);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(KEY * 0.8, KEY * 0.8), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.7 }));
  face.position.set(0, KEY / 2, 0.102);
  g.add(face);
  return g;
}

export async function createScene({ scene, camera, tl }) {
  await document.fonts.load('700 50px "Pretendard"', '119');
  await document.fonts.load('500 50px "Pretendard"', '숨이');
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;

  const { heart, level, wave } = createHeart(tl.object.color);
  scene.add(heart);
  // 두 손은 한 묶음으로 누르고, 손등이 보이게 카메라 쪽으로 기울인다
  const hands = [[0.24, 0.04, 0, 0.2, 0.06], [0.25, 0.2, 0.0, -0.14, 0.12]].map(([x, y, z, lean, curl], i) => {
    const g = new THREE.Group();
    g.add(createHand(lean, curl));
    g.children[0].rotation.set(0.42, i ? -0.16 : 0.16, 0);
    scene.add(g);
    return { g, x, y: y + 0.05, z: z + 0.04, land: s.hands[i], side: i ? 1 : -1 };
  });
  const keys = ['1', '1', '9'].map((text, i) => {
    const g = createKey(text);
    scene.add(g);
    return { g, x: (i - 1) * 0.54, y: i === 1 ? SEAT + 0.03 : HEIGHT - 0.04, roll: (1 - i) * 0.1, land: s.keys[i], side: i - 1 };
  });

  // 바닥에 퍼지는 둥근 물결: [시작, 넓이, 진하기]
  const ripples = [
    ...s.echoes.map((f) => [f, 0.55, 0.4]),
    ...s.presses.flatMap((f) => (f >= s.wide ? [[f, 1.5, 1], [f + 4, 1.1, 0.8]] : f >= s.presses[4] ? [[f, 1.1, 0.9]] : [[f, 0.8, 0.6]])),
  ];
  const rings = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 128), new THREE.MeshBasicMaterial({ color: '#b4b8be', transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    return m;
  });

  const around = (t) => ((t + N / 2) % N + N) % N - N / 2; // 반복 이음매를 넘어 가까운 쪽으로 잰 시간
  const spring = (t, power) => (t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75));
  // 스스로 뛰는 박동: 직전에 살짝 움츠렸다가 박자에 부풀고, 작은 두 번째 박동이 따라온다
  const bump = (t) => (t < -4 || t > 14 ? 0 : t < -2 ? -0.35 * smooth((t + 4) / 2) : t < 0 ? mix(-0.35, 1, smooth((t + 2) / 2)) : Math.exp(-t / 2.6));
  const pulseAt = (f) => s.pulses.reduce((sum, { frame, power }) => { const t = around(f - frame); return sum + power * (bump(t) + 0.4 * bump(t - 5)); }, 0);
  // 압박: 5프레임 동안 점점 빠르게 내려가 박자에 가장 깊고, 힘을 풀어 끝까지 올라온다
  const pressAt = (f) => s.presses.reduce((most, p) => { const t = f - p; return Math.max(most, t < -5 || t > 9 ? 0 : t < 0 ? ((t + 5) / 5) ** 2 : 1 - smooth((t - 1) / 8)); }, 0);

  const eye = camera.position.y, PIXEL = 180 * Math.cos(13 * Math.PI / 180), HOME = s.stage.at(-1).level;
  const levelAt = (f) => s.stage.reduce((now, { from, to, level: l }) => mix(now, l, smooth((f - from) / (to - from))), HOME);
  const lineLevel = (f) => s.stage.filter(({ from }) => from <= f).at(-1)?.level ?? HOME;

  function update(frame) {
    const f = ((frame % N) + N) % N;
    camera.position.y = eye + (levelAt(f) - 960) / PIXEL;

    // 심장
    const press = pressAt(f), pulse = pulseAt(f);
    const alive = f < s.stop ? 1 - clamp((f - s.stop + 6) / 6) ** 2 : smooth((f - s.wake + 6) / 14);
    const hits = [[s.stop, 0.11], ...s.keys.map((k) => [k, 0.06]), ...s.keyHops.map((k) => [k, 0.07]), [s.hands[0], 0.07], [s.hands[1], 0.06]];
    const squash = 0.2 * press + hits.reduce((sum, [at, power]) => sum + spring(f - at, power), 0);
    const swell = 1 + 0.085 * pulse;
    heart.scale.set(swell * (1 + 0.45 * squash), swell * (1 - squash), swell * (1 + 0.35 * squash));
    heart.position.y = HOVER * alive + 0.05 * pulse * alive;
    const wobble = f >= s.stumble - 4 && f < s.stop + 2 ? Math.sin((f - s.stumble + 4) * 0.62) * smooth((f - s.stumble + 4) / 6) * 0.12 : 0;
    const slump = -0.13 * smooth((f - s.stop + 3) / 7) * (1 - smooth((f - s.keys[0] + 4) / 5));
    heart.rotation.z = wobble + slump;
    // 빨강: 멈추면 아래로 빠지고, 누를 때마다 한 칸씩 차오른다
    const steps = (s.full - s.presses[0]) / BEAT + 1;
    level.value = f < s.presses[0] - 4 ? 1 - smooth((f - s.stop + 2) / 9)
      : s.presses.slice(0, steps).reduce((sum, p) => sum + smooth((f - p + 2) / 6), 0) / steps;
    wave.value = (f / BEAT) * Math.PI;

    // 119 버튼
    for (const { g, x, y, roll, land, side } of keys) {
      const left = land - f, out = (f - s.keysLeave) / 11;
      g.visible = left < 12 && out < 1;
      if (!g.visible) continue;
      const hop = s.keyHops.reduce((up, h) => { const p = (f - h + 11) / 11; return p > 0 && p < 1 ? up + 0.22 * 4 * p * (1 - p) : up; }, 0);
      const away = clamp(out) ** 2;
      g.position.set(x + side * 1.2 * away, y * (1 - squash) + hop + (left > 0 ? 5.5 * (1 - (1 - left / 12) ** 2) : 0) + 6 * away, 0.02);
      g.rotation.z = roll + (left > 0 ? 0.02 * left * (side || 1) : 0) - side * 0.6 * away;
      g.scale.set(1, 1 - spring(f - land, 0.1), 1);
    }

    // 두 손
    const ready = smooth((f - s.raise) / 14) * (1 - clamp((f - s.presses[0] + 5) / 5) ** 2);
    const gone = clamp((f - s.handsLeave) / 14);
    for (const { g, x, y, z, land, side } of hands) {
      const left = land - f;
      g.visible = left < 13 && gone < 1 && f >= land - 13;
      if (!g.visible) continue;
      const fall = left > 0 ? 1 - (1 - left / 13) ** 2 : 0;
      g.position.set(x + side * (0.5 * fall + 0.4 * gone ** 2), SEAT * (1 - squash) + y + 5.5 * fall + 0.2 * ready + 6 * gone ** 2, z);
      g.rotation.z = -side * 0.2 * fall;
    }

    // 물결
    const live = ripples.map(([at, size, tone]) => ({ t: (f - at) / 20, size, tone })).filter(({ t }) => t > 0 && t < 1);
    rings.forEach((m, i) => {
      const r = live[i];
      m.visible = Boolean(r);
      if (!r) return;
      const grow = 1 - (1 - r.t) ** 2;
      m.scale.setScalar(mix(0.15, r.size, grow));
      m.position.y = 0.004 + i * 0.001;
      m.material.opacity = r.tone * (1 - smooth((r.t - 0.25) / 0.75));
    });

    // 높이 뜬 물체의 그림자는 여러 조각으로 흩어지므로 가까이 있을 때만 그린다
    for (const { g } of [...keys, ...hands]) { const near = g.position.y < 2.4; g.traverse((o) => { if (o.isMesh) o.castShadow = near && !o.material.map && o.geometry.type !== 'LatheGeometry'; }); }
  }

  // 작은 글씨
  const notes = s.notes.map(({ from, to, lines }) => {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: '540px', top: `${lineLevel(from) + 224}px`, transform: 'translateX(-50%)', textAlign: 'center', whiteSpace: 'nowrap',
      font: `500 ${lines.length > 1 ? 30 : 36}px/1.4 "Pretendard"`, letterSpacing: '-.015em', color: '#6e6e73', opacity: 0 });
    d.innerText = lines.join('\n');
    document.body.append(d);
    return { d, from, to };
  });
  let lines;
  function overlay(frame) {
    if (!lines) {
      lines = [...document.querySelectorAll('.caption')];
      lines.forEach((line, i) => {
        line.style.fontSize = `${tl.captions[i].style === 'title' ? 88 : 68}px`;
        line.style.top = `${lineLevel(tl.captions[i].words[0].frame) + 150}px`;
      });
    }
    const f = ((frame % N) + N) % N;
    notes.forEach(({ d, from, to }) => { d.style.opacity = smooth((f - from + 1) / 6) * (1 - smooth((f - to) / 6)); });
  }
  return { update, overlay };
}
