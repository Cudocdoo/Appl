// 일하는 까딱늘보. 몸통, 머리, 두 팔의 그림을 겹치고, 팔은 어깨에서 손까지 부드럽게 휘어 손을 원하는 자리에 놓는다.
// 주인공과 헷갈리지 않게 헤드폰 대신 요리사 모자를 쓴다. 그림은 cut.py와 videos/no-walls/cut.py로 만들었다.
import * as THREE from 'three';
import { clamp, mix, matte, plastic, put } from '/videos/slimit-patch/scene.js';

const PX = 0.8 / 600, MID = 508, FOOT = 904, LONG = 24;                         // 픽셀 하나의 크기, 몸 가운데와 발바닥, 팔을 나누는 칸 수
const X = (px) => (px - MID) * PX, Y = (px) => (FOOT - px) * PX;
const ARMS = [{ file: 'arm-left', box: [180, 400], from: [362, 452], to: [250, 750] }, { file: 'arm-right', box: [580, 400], from: [658, 452], to: [750, 776] }];
const load = async (path) => { const map = await new THREE.TextureLoader().loadAsync(path); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; };
const cardOf = (map, order, geometry) => { const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = order; m.frustumCulled = false; return m; };

// 팔 하나. place(손의 자리)를 주면 어깨 각도와 휘는 정도를 찾아 그 자리에 손이 닿게 한다
export async function createArms() {
  const maps = await Promise.all(ARMS.map((a) => load(`/videos/hands/img/${a.file}.png`)));
  return (side, order = 6) => {
    const a = ARMS[side], sx = X(a.from[0]), sy = Y(a.from[1]), dx = X(a.to[0]) - sx, dy = Y(a.to[1]) - sy, length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length;
    const g = new THREE.PlaneGeometry(256 * PX, 512 * PX, 12, 40), p = g.attributes.position, rest = [];
    for (let i = 0; i < p.count; i++) { const x = X(a.box[0] + 128) + p.getX(i) - sx, y = Y(a.box[1] + 256) + p.getY(i) - sy; rest.push([x * ux + y * uy, -x * uy + y * ux]); }   // [어깨에서 손 쪽으로, 팔의 옆으로]
    const mesh = cardOf(maps[side], order, g), way = side ? 1 : -1;
    let reachLong = 1, last = ''; const spine = (turn, bend) => { const line = [[0, 0, turn]]; for (let i = 1; i <= LONG; i++) { const t = (i - 0.5) / LONG, q = turn + bend * (3 * t * t - 2 * t ** 3), [x, y] = line[i - 1]; line.push([x + ((reachLong * length) / LONG) * (ux * Math.cos(q) - uy * Math.sin(q)), y + ((reachLong * length) / LONG) * (ux * Math.sin(q) + uy * Math.cos(q)), q]); } return line; };
    // at: 손의 자리 [x, y, z], depth: 어깨의 깊이
    function place(at, depth = 0.02, prefer = 0, short = 1) {
      const key = [...at, depth, prefer, short].map((v) => v.toFixed(5)).join(); if (key === last) return; last = key;
      reachLong = short;                                                       // 팔을 앞으로 뻗으면 짧아 보인다
      let best = null; const tx = at[0] - sx, ty = at[1] - sy;
      for (let i = 0; i <= 36; i++) for (let j = 0; j <= 36; j++) { const turn = way * mix(-0.9, 2.2, i / 36), bend = -way * mix(-0.3, 3, j / 36), end = spine(turn, bend)[LONG], cost = Math.hypot(end[0] - tx, end[1] - ty) + 0.012 * Math.abs(bend + way * prefer); if (!best || cost < best.cost) best = { cost, turn, bend }; }
      for (let step = 0.05; step > 0.002; step /= 2) for (let again = 0; again < 3; again++) for (const [i, j] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const end = spine(best.turn + i, best.bend + j)[LONG], cost = Math.hypot(end[0] - tx, end[1] - ty) + 0.012 * Math.abs(best.bend + j + way * prefer); if (cost < best.cost) best = { cost, turn: best.turn + i, bend: best.bend + j }; }
      const line = spine(best.turn, best.bend);
      rest.forEach(([along, off], i) => {
        const u = (along / length) * LONG, k = Math.min(LONG - 1, Math.max(0, Math.floor(u))), r = u - k, [x0, y0, q0] = line[k], [x1, y1, q1] = line[k + 1], q = mix(q0, q1, clamp(r)), cx = ux * Math.cos(q) - uy * Math.sin(q), cy = ux * Math.sin(q) + uy * Math.cos(q);
        p.setXYZ(i, sx + mix(x0, x1, r) - off * cy, sy + mix(y0, y1, r) + off * cx, mix(depth, at[2], clamp(along / length) ** 1.2));
      });
      p.needsUpdate = true;
    }
    return { mesh, place };
  };
}

// 철판 장면의 한 팔. 손목이 원점이고 화면을 바라본다
export async function createCookArm() {
  const g = new THREE.PlaneGeometry(256 * PX, 512 * PX); g.translate((708 - 738) * PX, (782 - 656) * PX, 0);
  return cardOf(await load('/videos/hands/img/arm-cook.png'), 6, g);
}

export async function createWorkers() {
  const [torso, face, arm] = await Promise.all([load('/videos/hands/img/torso.png'), load('/videos/no-walls/img/face.png'), createArms()]), sheet = new THREE.PlaneGeometry(1024 * PX, 1024 * PX), cloth = matte('#e6e1d8');
  return (parent) => {
    const g = new THREE.Group(), body = cardOf(torso, 2, sheet), head = new THREE.Group(), front = cardOf(face, 4, sheet), arms = [arm(0), arm(1)]; parent.add(g);
    body.position.set(X(512), Y(512), 0); front.position.set(X(512), Y(512), 0.01); g.add(body, head, ...arms.map((a) => a.mesh)); head.add(front);
    const hat = new THREE.Group(); head.add(hat); hat.position.set(X(505), Y(172), -0.02); hat.rotation.x = -0.05;
    put(hat, new THREE.CylinderGeometry(0.165, 0.155, 0.11, 40), cloth, 0, 0.03, 0); put(hat, new THREE.SphereGeometry(0.14, 32, 20), cloth, 0, 0.13, 0); for (let i = 0; i < 7; i++) { const q = (i / 7) * 2 * Math.PI; put(hat, new THREE.SphereGeometry(0.088, 24, 16), cloth, 0.11 * Math.cos(q), 0.125, 0.11 * Math.sin(q)); }
    return { g, head, hat, arms };
  };
}
