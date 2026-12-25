// 나무늘보 DJ 캐릭터. 문어(videos/octopus)처럼 공을 이어 붙이지 않고, 등뼈를 따라 이어진 한 장의 살갗으로 만든다.
// 등뼈가 휘면 목과 몸이 함께 휘어서 고개 까딱임이 자연스럽다. 팔도 마디가 이어진 사슬이라 부드럽게 굽는다.
import * as THREE from 'three';
import { clamp, smooth, mix, put, drawing } from '/videos/slimit-patch/scene.js';

export const COLORS = { coat: '#b3a781', moss: '#8e9b77', cream: '#f8eed8', belly: '#f0e2c0', patch: '#8f6a45', blush: '#f7aca6', nose: '#4a3a33', claw: '#e4d4b3', phones: '#ee8763', pad: '#fbf3e2', ink: '#1b1918' };
const DEG = Math.PI / 180, LIFT = 0.004;

// ── 천: 번들거리지 않고 가장자리만 은은히 밝다. 잔 요철이 있어 펠트처럼 보인다 (털은 쓰지 않는다) ──
let grain;
function felt(parent, geometry, { color = '#ffffff', map, repeat = [6, 4] } = {}) {
  grain ??= drawing(1, 1, 256, (p, w, h) => {
    let seed = 20261225; // 씨앗을 고정한 난수
    const next = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const image = p.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = 128 + 100 * (next() - 0.5); image.data.set([v, v, v, 255], i * 4); }
    p.putImageData(image, 0, 0);
  });
  const bumpMap = grain.clone(); bumpMap.colorSpace = THREE.NoColorSpace; bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping; bumpMap.repeat.set(...repeat); bumpMap.needsUpdate = true;
  const mesh = put(parent, geometry, new THREE.MeshPhysicalMaterial({ color, map, roughness: 1, sheen: 0.2, sheenRoughness: 0.7, sheenColor: '#fff6e2', bumpMap, bumpScale: 0.5 }));
  mesh.frustumCulled = false;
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
const FOOT = 0.2, CROWN = 1.72, FACE = 1.35, DEPTH = 0.92;
const PROFILE = [[0.32, 0.37], [0.55, 0.435], [0.8, 0.405], [0.95, 0.35], [1.0, 0.335], [1.06, 0.36], [1.2, 0.435], [FACE, 0.455], [1.52, 0.41]];
function radius(y) {
  if (y <= 0.32) return 0.37 * Math.sqrt(Math.max(0, 1 - ((0.32 - y) / 0.12) ** 2));
  if (y >= 1.52) return 0.41 * Math.sqrt(Math.max(0, 1 - ((y - 1.52) / 0.2) ** 2));
  const i = PROFILE.findIndex(([at]) => at > y), [y0, r0] = PROFILE[i - 1], [y1, r1] = PROFILE[i];
  // 점과 점 사이를 기울기까지 이어지는 곡선으로 잇는다. 점마다 평평해지면 몸에 띠가 생긴다
  const m = (k) => (k <= 0 || k >= PROFILE.length - 1 ? 0 : (PROFILE[k + 1][1] - PROFILE[k - 1][1]) / (PROFILE[k + 1][0] - PROFILE[k - 1][0]));
  const h = y1 - y0, t = (y - y0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + t) * h * m(i - 1) + (-2 * t3 + 3 * t2) * r1 + (t3 - t2) * h * m(i);
}

// 팔의 살갗: 어깨는 풀빛, 손으로 갈수록 본래 색
function sleeve() {
  return drawing(1, 1, 64, (p, W, H) => { const g = p.createLinearGradient(0, H, 0, 0); g.addColorStop(0, COLORS.moss); g.addColorStop(0.45, COLORS.coat); g.addColorStop(1, COLORS.coat); p.fillStyle = g; p.fillRect(0, 0, W, H); });
}

// 살갗 그림: 가로는 몸 둘레(가운데가 정면), 세로는 발치에서 정수리. 배, 얼굴, 눈가 무늬, 볼을 번지게 칠한다
function coat() {
  const C = COLORS;
  return drawing(1, 1, 2048, (p, W, H) => {
    p.fillStyle = C.coat; p.fillRect(0, 0, W, H);
    const yOf = (y) => H * (1 - (y - FOOT) / (CROWN - FOOT));
    const spot = (x, y, w, h, color, blur, turn = 0, alpha = 1) => { // x는 정면에서 옆으로 잰 길이, y는 높이, w와 h는 크기
      p.save(); p.filter = `blur(${blur}px)`; p.globalAlpha = alpha; p.fillStyle = color;
      p.translate(W * (0.5 + x / (2 * Math.PI * radius(y))), yOf(y)); p.rotate(turn);
      p.beginPath(); p.ellipse(0, 0, (w / (2 * Math.PI * 0.44)) * W, (h / (CROWN - FOOT)) * H, 0, 0, 7); p.fill(); p.restore();
    };
    spot(0, 1.66, 0.6, 0.1, C.moss, 60, 0, 0.55);                                                    // 정수리의 풀빛
    for (const side of [-1, 1]) spot(side * 0.75, 0.95, 0.3, 0.1, C.moss, 60, 0, 0.7);               // 어깨의 풀빛
    spot(0, 0.63, 0.44, 0.36, C.belly, 10);                                                          // 배
    spot(0, 1.36, 0.35, 0.165, C.cream, 4); spot(0, 1.25, 0.3, 0.15, C.cream, 4);                      // 얼굴: 위는 넓고 턱은 갸름하다
    for (const side of [-1, 1]) {
      spot(side * 0.255, 1.325, 0.11, 0.058, C.patch, 3, side * 0.42); spot(side * 0.2, 1.35, 0.07, 0.06, C.patch, 3); // 눈가 무늬: 눈에서 바깥 아래로 흐른다
      spot(side * 0.235, 1.215, 0.05, 0.036, C.blush, 14, 0, 0.95);                                  // 볼
    }
  });
}

export function createSloth({ headphones = true } = {}) {
  const C = COLORS, sloth = new THREE.Group(), SEG = 80, RING = 56;
  const yOf = (k) => FOOT + (CROWN - FOOT) * (0.5 - 0.5 * Math.cos(Math.PI * (k / SEG)));
  const torso = createTube(SEG, RING, (k) => (yOf(k) - FOOT) / (CROWN - FOOT)), spine = Array.from({ length: SEG + 1 }, joint);
  felt(sloth, torso.geometry, { map: coat(), repeat: [9, 5] });

  // 팔: 어깨에서 늘어진 긴 사슬. 끝에 발톱 셋
  const ARM = { seg: 30, ring: 28, length: 0.78 };
  const armR = (t) => (0.115 + 0.022 * Math.sin(Math.PI * Math.min(1, t * 1.3))) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1) * (t < 0.14 ? Math.sqrt(Math.max(0, 1 - (1 - t / 0.14) ** 2)) : 1); // 양 끝이 둥글다
  const claw = new THREE.ConeGeometry(0.036, 0.14, 16).translate(0, 0.07, 0), clawSkin = new THREE.MeshStandardMaterial({ color: C.claw, roughness: 0.55 });
  const arms = [-1, 1].map((s) => {
    const tube = createTube(ARM.seg, ARM.ring), chain = Array.from({ length: ARM.seg + 1 }, joint), hand = new THREE.Group();
    felt(sloth, tube.geometry, { map: sleeve(), repeat: [2.5, 2.5] });
    [-1, 0, 1].forEach((c) => { const m = put(hand, claw, clawSkin, c * 0.05, -0.04, 0); m.rotation.z = -c * 0.22; });
    sloth.add(hand);
    return { s, tube, chain, hand };
  });

  // 다리: 짧고 통통하다. 발톱 셋
  for (const s of [-1, 1]) {
    const leg = felt(sloth, new THREE.CapsuleGeometry(0.16, 0.1, 12, 28).scale(1, 1, 1.12), { color: C.belly, repeat: [3, 2] });
    leg.position.set(s * 0.21, 0.2, 0.02);
    [-1, 0, 1].forEach((c) => { const m = put(sloth, new THREE.ConeGeometry(0.034, 0.11, 16).rotateX(Math.PI / 2), clawSkin, s * 0.21 + c * 0.07, 0.04, 0.2 - 0.012 * Math.abs(c)); m.castShadow = false; });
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
    const eye = stick(put(face, new THREE.SphereGeometry(0.052, 32, 24), ink), on(s * 0.44, 0, 0.012));
    put(eye, new THREE.SphereGeometry(0.011, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), -0.018, 0.022, 0.042).castShadow = false;
    return eye;
  });
  const lids = eyes.map((eye) => { // 졸린 눈꺼풀: 눈 위쪽 반을 덮는 반구
    const lid = put(face, new THREE.SphereGeometry(0.058, 32, 16, 0, 2 * Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#86633f', roughness: 0.9 }));
    lid.position.copy(eye.position); lid.quaternion.copy(eye.quaternion); lid.castShadow = false;
    const turn = lid.quaternion.clone();
    return { lid, turn };
  });
  stick(put(face, new THREE.SphereGeometry(0.05, 32, 24).scale(1.35, 0.85, 0.75), new THREE.MeshPhysicalMaterial({ color: C.nose, roughness: 0.4, clearcoat: 0.3 })), on(0, -0.03, 0.012));
  const mouth = stick(put(face, new THREE.TorusGeometry(0.13, 0.0085, 8, 40, 1.1).rotateZ(-Math.PI / 2 - 0.55), line), on(0, 0.02, LIFT));
  const gasp = stick(put(face, new THREE.SphereGeometry(0.032, 16, 12).scale(1, 1.25, 0.5), line), on(0, -0.13, LIFT));
  gasp.visible = false;
  const phones = new THREE.Group(); face.add(phones);
  if (headphones) {
    const hard = new THREE.MeshPhysicalMaterial({ color: C.phones, roughness: 0.45, clearcoat: 0.3 }), W = radius(FACE) + 0.012, TOP = CROWN - FACE + 0.045;
    put(phones, new THREE.TorusGeometry(W + 0.03, 0.03, 16, 64, Math.PI).scale(1, TOP / (W + 0.03), 1.7), hard, 0, 0.02, 0);
    for (const s of [-1, 1]) {
      const pad = felt(phones, new THREE.CylinderGeometry(0.15, 0.15, 0.07, 40).rotateZ(Math.PI / 2), { color: C.pad, repeat: [4, 1] });
      pad.position.set(s * (W + 0.005), -0.01, 0);
      put(phones, new THREE.CylinderGeometry(0.165, 0.15, 0.07, 40).rotateZ(s * -Math.PI / 2), hard, s * (W + 0.07), -0.01, 0);
      put(phones, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 32).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: C.pad, roughness: 0.5 }), s * (W + 0.11), -0.01, 0);
    }
  }

  const REST = { out: 22, fwd: 3, bend: 8 };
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
    shoulder = at(0.94);
    eyes.forEach((eye) => eye.scale.setScalar(1 + 0.4 * wide));
    gasp.visible = wide > 0.5; mouth.visible = !gasp.visible;
    const droop = sleepy * (1 - wide);
    lids.forEach(({ lid, turn }) => { lid.visible = droop > 0.04; lid.quaternion.copy(turn).multiply(tip.setFromAxisAngle(X, mix(-1.25, 0.3, droop))); });
    mouth.scale.set(1 + 0.45 * grin, 1 + 0.5 * grin, 1);

    for (const arm of arms) {
      const { s, chain, tube, hand } = arm, { out, fwd, bend } = { ...REST, ...(s < 0 ? left : right) };
      spot.copy(shoulder.at).addScaledVector(shoulder.side, s * 0.28 * fat).addScaledVector(shoulder.along, 0.06);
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
