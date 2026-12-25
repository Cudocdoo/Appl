// 나무늘보 DJ 캐릭터. 문어(videos/octopus)처럼 공을 이어 붙이지 않고, 등뼈를 따라 이어진 한 장의 살갗으로 만든다.
// 등뼈가 휘면 목과 몸이 함께 휘어서 고개 까딱임이 자연스럽다. 팔도 마디가 이어진 사슬이라 부드럽게 굽는다.
import * as THREE from 'three';
import { clamp, smooth, mix, put, drawing } from '/videos/slimit-patch/scene.js';

export const COLORS = { coat: '#b9b08d', moss: '#9ea582', cream: '#f5ead0', patch: '#8a6746', blush: '#f6a8a4', nose: '#4a3a33', claw: '#eadfc6', phones: '#ee8763', pad: '#fbf3e2', ink: '#1b1918' };
const DEG = Math.PI / 180, FUR = { layers: 12, length: 0.05 };

// ── 털: 같은 살갗을 조금씩 부풀려 여러 겹 그리고, 겹마다 점무늬로 구멍을 낸다. 바깥 겹일수록 구멍이 많아 털끝처럼 보인다 ──
let strands;
function strandMap(rx, ry) {
  strands ??= (() => {
    const map = drawing(1, 1, 192, (p, w, h) => {
      const image = p.createImageData(w, h);
      let seed = 20261225; // 씨앗을 고정한 난수. 고르게 섞이지 않으면 털에 줄무늬가 생긴다
      const next = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      for (let i = 0; i < w * h; i++) { const v = 255 * next(); image.data.set([v, v, v, 255], i * 4); }
      p.putImageData(image, 0, 0);
    });
    map.colorSpace = THREE.NoColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.generateMipmaps = false; map.minFilter = map.magFilter = THREE.LinearFilter;
    return map;
  })();
  const map = strands.clone(); map.repeat.set(rx, ry); map.needsUpdate = true;
  return map;
}
// geometry 하나를 여러 겹이 함께 쓴다. 부풀리는 일은 그림 카드(셰이더)가 한다
function fuzzy(parent, geometry, { color = '#ffffff', map, length = FUR.length, repeat = [3, 2] } = {}) {
  const root = new THREE.Color(color).multiplyScalar(0.84), tip = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.18), alphaMap = strandMap(...repeat);
  const mesh = put(parent, geometry, new THREE.MeshStandardMaterial({ color: root, map, roughness: 1 }));
  mesh.frustumCulled = false; mesh.receiveShadow = false;
  for (let i = 1; i <= FUR.layers; i++) {
    const k = i / FUR.layers;
    const material = new THREE.MeshStandardMaterial({ color: root.clone().lerp(tip, k), map, roughness: 1, alphaMap, alphaTest: 0.1 + 0.82 * k ** 1.25 });
    material.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${(length * k).toFixed(5)};`); };
    material.customProgramCacheKey = () => `fur${(length * k).toFixed(5)}`;
    const hair = new THREE.Mesh(geometry, material);
    hair.frustumCulled = false; // 털은 그림자를 받지 않는다. 받으면 겹마다 그림자가 어긋나 줄무늬가 생긴다
    mesh.add(hair);
  }
  return mesh;
}

// ── 사슬 살갗: 마디마다 중심, 방향, 굵기를 주면 그 둘레에 고리를 세워 한 장으로 잇는다 ──
function createTube(SEG, RING, vOf = (k) => k / SEG) {
  const geometry = new THREE.BufferGeometry(), count = (SEG + 1) * (RING + 1), index = [];
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const uv = new Float32Array(count * 2);
  for (let k = 0; k <= SEG; k++) for (let j = 0; j <= RING; j++) uv.set([j / RING, vOf(k)], (k * (RING + 1) + j) * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (let k = 0; k < SEG; k++) for (let j = 0; j < RING; j++) { const a = k * (RING + 1) + j, b = a + 1, c = a + RING + 1, d = c + 1; index.push(a, b, c, b, d, c); }
  geometry.setIndex(index);
  const n = new THREE.Vector3();
  // joints[k] = { at, along, side, front, rx, rz, slope(굵기가 변하는 빠르기) }. 고리는 뒤(-front)에서 시작해 한 바퀴 돈다
  function shape(joints) {
    const p = geometry.attributes.position.array, q = geometry.attributes.normal.array;
    joints.forEach(({ at, along, side, front, rx, rz, slope }, k) => {
      for (let j = 0; j <= RING; j++) {
        const a = (j / RING) * 2 * Math.PI - Math.PI, s = Math.sin(a), c = Math.cos(a), o = (k * (RING + 1) + j) * 3;
        p[o] = at.x + side.x * rx * s + front.x * rz * c; p[o + 1] = at.y + side.y * rx * s + front.y * rz * c; p[o + 2] = at.z + side.z * rx * s + front.z * rz * c;
        n.set(0, 0, 0).addScaledVector(side, s / Math.max(rx, 1e-3)).addScaledVector(front, c / Math.max(rz, 1e-3)).normalize().addScaledVector(along, -slope).normalize();
        q[o] = n.x; q[o + 1] = n.y; q[o + 2] = n.z;
      }
    });
    geometry.attributes.position.needsUpdate = geometry.attributes.normal.needsUpdate = true;
  }
  return { geometry, shape };
}
const joint = () => ({ at: new THREE.Vector3(), along: new THREE.Vector3(), side: new THREE.Vector3(), front: new THREE.Vector3(), rx: 0, rz: 0, slope: 0 });

// ── 몸의 옆모습: 높이마다의 반지름. 발치에서 배, 목, 머리, 정수리까지 한 줄로 이어진다 ──
const FOOT = 0.2, CROWN = 1.72, NECK = 1.0, FACE = 1.33, DEPTH = 0.9;
const PROFILE = [[0.32, 0.36], [0.6, 0.46], [0.88, 0.42], [1.0, 0.395], [1.13, 0.43], [FACE, 0.475], [1.5, 0.43]];
function radius(y) {
  if (y <= 0.32) return 0.36 * Math.sqrt(Math.max(0, 1 - ((0.32 - y) / 0.12) ** 2));
  if (y >= 1.5) return 0.43 * Math.sqrt(Math.max(0, 1 - ((y - 1.5) / 0.22) ** 2));
  const i = PROFILE.findIndex(([at]) => at > y), [y0, r0] = PROFILE[i - 1], [y1, r1] = PROFILE[i];
  // 점과 점 사이를 기울기까지 이어지는 곡선으로 잇는다. 점마다 평평해지면 몸에 띠가 생긴다
  const m = (k) => (k <= 0 || k >= PROFILE.length - 1 ? 0 : (PROFILE[k + 1][1] - PROFILE[k - 1][1]) / (PROFILE[k + 1][0] - PROFILE[k - 1][0]));
  const h = y1 - y0, t = (y - y0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + t) * h * m(i - 1) + (-2 * t3 + 3 * t2) * r1 + (t3 - t2) * h * m(i);
}

// 살갗 그림: 가로는 몸 둘레(가운데가 정면), 세로는 발치에서 정수리. 배, 얼굴, 눈가 무늬, 볼을 번지게 칠한다
function coat() {
  const C = COLORS;
  return drawing(1, 1, 1024, (p, W, H) => {
    p.fillStyle = C.coat; p.fillRect(0, 0, W, H);
    const yOf = (y) => H * (1 - (y - FOOT) / (CROWN - FOOT));
    const spot = (x, y, w, h, color, blur, turn = 0, alpha = 1) => { // x는 정면에서 옆으로 잰 길이, y는 높이, w와 h는 크기
      p.save(); p.filter = `blur(${blur}px)`; p.globalAlpha = alpha; p.fillStyle = color;
      p.translate(W * (0.5 + x / (2 * Math.PI * radius(y))), yOf(y)); p.rotate(turn);
      p.beginPath(); p.ellipse(0, 0, (w / (2 * Math.PI * 0.44)) * W, (h / (CROWN - FOOT)) * H, 0, 0, 7); p.fill(); p.restore();
    };
    spot(0, 1.63, 0.5, 0.1, C.moss, 50, 0, 0.4);    // 등과 정수리의 풀빛
    spot(0, 0.62, 0.42, 0.37, C.cream, 16);                                                          // 배
    spot(0, 1.36, 0.43, 0.2, C.cream, 10); spot(0, 1.27, 0.36, 0.15, C.cream, 10);                   // 얼굴
    for (const s of [-1, 1]) {
      spot(s * 0.215, 1.325, 0.135, 0.05, C.patch, 5, s * 0.38);                                       // 눈가 무늬
      spot(s * 0.2, 1.235, 0.062, 0.037, C.blush, 9, 0, 0.9);                                        // 볼
    }
  });
}

export function createSloth({ headphones = true } = {}) {
  const C = COLORS, sloth = new THREE.Group(), SEG = 80, RING = 56;
  const yOf = (k) => FOOT + (CROWN - FOOT) * (0.5 - 0.5 * Math.cos(Math.PI * (k / SEG)));
  const torso = createTube(SEG, RING, (k) => (yOf(k) - FOOT) / (CROWN - FOOT)), spine = Array.from({ length: SEG + 1 }, joint);
  fuzzy(sloth, torso.geometry, { map: coat(), repeat: [3.4, 1.9] });

  // 팔: 어깨에서 늘어진 긴 사슬. 끝에 발톱 셋
  const ARM = { seg: 30, ring: 24, length: 0.78 };
  const armR = (t) => (0.105 + 0.02 * Math.sin(Math.PI * Math.min(1, t * 1.3))) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1) * smooth(t / 0.05 + 0.5);
  const claw = new THREE.ConeGeometry(0.024, 0.13, 12).translate(0, 0.065, 0), clawSkin = new THREE.MeshStandardMaterial({ color: C.claw, roughness: 0.55 });
  const arms = [-1, 1].map((s) => {
    const tube = createTube(ARM.seg, ARM.ring), chain = Array.from({ length: ARM.seg + 1 }, joint), hand = new THREE.Group();
    fuzzy(sloth, tube.geometry, { color: C.coat, repeat: [0.9, 1] });
    [-1, 0, 1].forEach((c) => { const m = put(hand, claw, clawSkin, c * 0.04, -0.02, 0); m.rotation.z = -c * 0.22; });
    sloth.add(hand);
    return { s, tube, chain, hand };
  });

  // 다리: 짧고 통통하다. 발톱 셋
  for (const s of [-1, 1]) {
    const leg = fuzzy(sloth, new THREE.CapsuleGeometry(0.15, 0.1, 12, 28).scale(1, 1, 1.12), { color: '#eadfc2', repeat: [1.2, 0.7] });
    leg.position.set(s * 0.21, 0.2, 0.02);
    [-1, 0, 1].forEach((c) => { const m = put(sloth, new THREE.ConeGeometry(0.024, 0.1, 12).rotateX(Math.PI / 2), clawSkin, s * 0.21 + c * 0.065, 0.045, 0.22 - 0.012 * Math.abs(c)); m.castShadow = false; });
  }

  // 얼굴: 머리 마디를 따라다니는 눈, 코, 입, 헤드폰
  const face = new THREE.Group(); sloth.add(face);
  const on = (a, h, lift) => { // 정면에서 옆으로 a(라디안) 돈 방향, 눈높이에서 h만큼 위, 살갗에서 lift만큼 밖
    const r = radius(FACE + h), n = new THREE.Vector3(Math.sin(a) / r, 0, Math.cos(a) / (r * DEPTH)).normalize();
    return { p: new THREE.Vector3(r * Math.sin(a), h, r * DEPTH * Math.cos(a)).addScaledVector(n, lift), n };
  };
  const stick = (mesh, { p, n }) => { mesh.position.copy(p); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); mesh.castShadow = mesh.receiveShadow = false; return mesh; };
  const ink = new THREE.MeshPhysicalMaterial({ color: C.ink, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }), line = new THREE.MeshStandardMaterial({ color: '#3d2e22', roughness: 0.7 });
  const eyes = [-1, 1].map((s) => {
    const eye = stick(put(face, new THREE.SphereGeometry(0.058, 32, 24), ink), on(s * 0.36, 0.005, 0.028));
    put(eye, new THREE.SphereGeometry(0.013, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), -0.02, 0.024, 0.047).castShadow = false;
    return eye;
  });
  const lids = eyes.map((eye) => { // 졸린 눈꺼풀: 눈 위쪽 반을 덮는 반구
    const lid = put(face, new THREE.SphereGeometry(0.064, 32, 16, 0, 2 * Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7d5d40', roughness: 0.9 }));
    lid.position.copy(eye.position); lid.quaternion.copy(eye.quaternion); lid.castShadow = false;
    const turn = lid.quaternion.clone();
    return { lid, turn };
  });
  stick(put(face, new THREE.SphereGeometry(0.05, 32, 24).scale(1.3, 0.85, 0.7), new THREE.MeshPhysicalMaterial({ color: C.nose, roughness: 0.35, clearcoat: 0.4 })), on(0, -0.035, FUR.length - 0.002));
  const mouth = stick(put(face, new THREE.TorusGeometry(0.1, 0.0095, 8, 32, 1.5).rotateZ(-Math.PI / 2 - 0.75), line), on(0, -0.045, FUR.length + 0.004));
  const gasp = stick(put(face, new THREE.SphereGeometry(0.032, 16, 12).scale(1, 1.25, 0.5), line), on(0, -0.145, FUR.length + 0.004));
  gasp.visible = false;
  const phones = new THREE.Group(); face.add(phones);
  if (headphones) {
    const hard = new THREE.MeshPhysicalMaterial({ color: C.phones, roughness: 0.45, clearcoat: 0.3 }), W = radius(FACE) + FUR.length, TOP = CROWN - FACE + FUR.length + 0.035;
    put(phones, new THREE.TorusGeometry(W + 0.03, 0.03, 16, 64, Math.PI).scale(1, TOP / (W + 0.03), 1.7), hard, 0, 0.02, 0);
    for (const s of [-1, 1]) {
      const pad = fuzzy(phones, new THREE.CylinderGeometry(0.15, 0.15, 0.07, 40).rotateZ(Math.PI / 2), { color: C.pad, length: 0.02, repeat: [6, 1] });
      pad.position.set(s * (W + 0.005), -0.01, 0);
      put(phones, new THREE.CylinderGeometry(0.165, 0.15, 0.07, 40).rotateZ(s * -Math.PI / 2), hard, s * (W + 0.07), -0.01, 0);
      put(phones, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 32).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: C.pad, roughness: 0.5 }), s * (W + 0.11), -0.01, 0);
    }
  }

  const REST = { out: 13, fwd: 4, bend: 12 };
  const spot = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  // 자세: tilt는 고개 기울기, lean은 몸 기울기(라디안), squash는 눌림, wide는 놀란 눈,
  // left/right는 팔 { out: 옆으로 벌린 각, fwd: 앞으로 든 각, bend: 팔꿈치부터 더 굽는 각 } (도)
  // sleepy는 눈꺼풀이 내려온 정도(0~1), grin은 미소가 옆으로 번진 정도(0~1)
  const X = new THREE.Vector3(1, 0, 0), tip = new THREE.Quaternion();
  function pose({ tilt = 0, lean = -0.25 * tilt, squash = 0, wide = 0, sleepy = 0.45, grin = 0, left = REST, right = REST } = {}) {
    const tall = 1 - squash, fat = 1 + 0.45 * squash;
    let shoulder, y0 = FOOT;
    spot.set(-0.5 * lean * 0.9, FOOT * tall, 0);
    spine.forEach((j, k) => {
      const y = yOf(k), mid = (y + y0) / 2;
      const turn = lean * smooth(mid / 0.9) + tilt * smooth((mid - 0.9) / 0.24);
      j.along.set(-Math.sin(turn), Math.cos(turn), 0); j.side.set(Math.cos(turn), Math.sin(turn), 0); j.front.copy(Z);
      spot.addScaledVector(j.along, (y - y0) * tall); y0 = y;
      j.at.copy(spot); j.rx = radius(y) * fat; j.rz = j.rx * DEPTH; j.turn = turn; j.y = y;
      j.slope = (radius(y + 0.004) - radius(y - 0.004)) / 0.008;
    });
    torso.shape(spine);
    const at = (y) => spine.reduce((best, j) => (Math.abs(j.y - y) < Math.abs(best.y - y) ? j : best));
    const head = at(FACE); face.position.copy(head.at); face.rotation.z = head.turn;
    shoulder = at(0.97);
    eyes.forEach((eye) => eye.scale.setScalar(1 + 0.4 * wide));
    gasp.visible = wide > 0.5; mouth.visible = !gasp.visible;
    const droop = sleepy * (1 - wide);
    lids.forEach(({ lid, turn }) => { lid.visible = droop > 0.04; lid.quaternion.copy(turn).multiply(tip.setFromAxisAngle(X, mix(-1.25, 0.3, droop))); });
    mouth.scale.set(1 + 0.9 * grin, 1 + 0.35 * grin, 1);

    for (const arm of arms) {
      const { s, chain, tube, hand } = arm, { out, fwd, bend } = { ...REST, ...(s < 0 ? left : right) };
      spot.copy(shoulder.at).addScaledVector(shoulder.side, s * 0.3 * fat).addScaledVector(shoulder.along, 0.02);
      chain.forEach((j, k) => {
        const t = k / ARM.seg, pitch = (fwd + bend * smooth((t - 0.25) / 0.5)) * DEG, o = out * DEG + shoulder.turn * -s;
        j.along.set(s * Math.sin(o) * Math.cos(pitch), -Math.cos(o) * Math.cos(pitch), Math.sin(pitch));
        j.side.crossVectors(j.along, Z).normalize(); if (j.side.lengthSq() < 0.5) j.side.set(1, 0, 0);
        j.front.crossVectors(j.side, j.along).normalize();
        if (k) spot.addScaledVector(j.along, ARM.length / ARM.seg);
        j.at.copy(spot); j.rx = j.rz = armR(t); j.slope = (armR(t + 0.01) - armR(t - 0.01)) / (0.02 * ARM.length);
      });
      tube.shape(chain);
      const tip = chain.at(-1);
      hand.position.copy(tip.at).addScaledVector(tip.along, -0.05); hand.quaternion.setFromUnitVectors(up, tip.along);
      arm.tip = tip.at;
    }
  }
  pose();
  return { sloth, face, arms, eyes, phones, pose, REST };
}
