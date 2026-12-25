// 거북이 DJ 캐릭터. 사용자가 준 참고 그림처럼: 풀색 큰 머리, 크림색 통통한 몸, 등에 멘 등딱지, 보송한 털.
// 여기에 우리 표식인 헤드폰을 씌운다.
import * as THREE from 'three';
import { put, drawing } from '/videos/slimit-patch/scene.js';

export const COLORS = { head: '#a7bc7d', body: '#f4e9cf', shell: '#96ae6c', seam: '#7c9757', blush: '#f7b0ac', phones: '#ee8763', pad: '#fbf3e2', toe: '#e3cfa6', ink: '#1b1918' };
const FUR = { layers: 11, length: 0.036 };

// ── 털: 같은 모양을 조금씩 부풀려 여러 겹 겹치고, 겹마다 점무늬로 구멍을 낸다. 바깥 겹일수록 구멍이 많아 털끝처럼 보인다 ──
let strands;
function strandMap() {
  strands ??= (() => {
    const map = drawing(1, 1, 160, (p, w, h) => {
      const image = p.createImageData(w, h);
      for (let i = 0; i < w * h; i++) { const x = Math.sin(i * 12.9898 + (i % 131) * 78.233) * 43758.5453, v = 255 * (x - Math.floor(x)); image.data.set([v, v, v, 255], i * 4); }
      p.putImageData(image, 0, 0);
    });
    map.colorSpace = THREE.NoColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.generateMipmaps = false; map.minFilter = map.magFilter = THREE.LinearFilter;
    return map;
  })();
  return strands;
}
function fuzzy(parent, geometry, color, x = 0, y = 0, z = 0, { length = FUR.length, repeat = [5, 3], map } = {}) {
  const root = new THREE.Color(color).multiplyScalar(0.86), tip = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.22);
  const mesh = put(parent, geometry, new THREE.MeshStandardMaterial({ color: map ? '#d9d9d9' : root, map, roughness: 1 }), x, y, z);
  const alphaMap = strandMap().clone(); alphaMap.repeat.set(...repeat); alphaMap.needsUpdate = true;
  const from = geometry.attributes.position, normal = geometry.attributes.normal;
  for (let i = 1; i <= FUR.layers; i++) {
    const k = i / FUR.layers, layer = geometry.clone(), to = layer.attributes.position;
    for (let v = 0; v < to.count; v++) to.setXYZ(v, from.getX(v) + normal.getX(v) * length * k, from.getY(v) + normal.getY(v) * length * k, from.getZ(v) + normal.getZ(v) * length * k);
    const hair = new THREE.Mesh(layer, new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : root.clone().lerp(tip, k), map, roughness: 1, alphaMap, alphaTest: 0.12 + 0.8 * k ** 1.3 }));
    hair.receiveShadow = true;
    mesh.add(hair);
  }
  return mesh;
}
// 공의 꼭짓점(무늬가 뭉치는 곳)을 양옆으로 돌려 두고, 아래가 통통하게 부풀린다
function blob(r, sx, sy, sz, pear = 0) {
  const g = new THREE.SphereGeometry(r, 64, 48).rotateZ(Math.PI / 2).scale(sx, sy, sz), p = g.attributes.position;
  for (let v = 0; v < p.count; v++) { const k = 1 - pear * (p.getY(v) / (r * sy)); p.setX(v, p.getX(v) * k); p.setZ(v, p.getZ(v) * k); }
  return g;
}

// 등딱지 무늬: 가운데 육각 조각과 둘레 조각을 누빈 선
function scutes() {
  return drawing(1, 1, 512, (p, w) => {
    p.fillStyle = COLORS.shell; p.fillRect(0, 0, w, w);
    p.strokeStyle = COLORS.seam; p.lineWidth = w * 0.014; p.lineCap = p.lineJoin = 'round';
    const at = (r, a) => [w / 2 + r * w * Math.cos(a), w / 2 + r * w * Math.sin(a)];
    const ring = (r, turn) => { p.beginPath(); for (let i = 0; i <= 6; i++) p.lineTo(...at(r, turn + (i * Math.PI) / 3)); p.stroke(); };
    ring(0.15, Math.PI / 6); ring(0.345, Math.PI / 6);
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; p.beginPath(); p.moveTo(...at(0.15, a)); p.lineTo(...at(0.345, a)); p.stroke(); p.beginPath(); p.moveTo(...at(0.345, a)); p.lineTo(...at(0.5, a)); p.stroke(); }
  });
}
function softDot(color) {
  return drawing(1, 1, 128, (p, w) => {
    const g = p.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2), c = new THREE.Color(color), rgb = `${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0}`;
    g.addColorStop(0, `rgba(${rgb},0.8)`); g.addColorStop(0.5, `rgba(${rgb},0.42)`); g.addColorStop(1, `rgba(${rgb},0)`);
    p.fillStyle = g; p.fillRect(0, 0, w, w);
  });
}

export function createTurtle({ headphones = true } = {}) {
  const C = COLORS, turtle = new THREE.Group(), body = new THREE.Group();
  turtle.add(body);

  // 몸: 아래가 통통한 서양배 모양. 짧은 다리와 발가락, 늘어뜨린 팔
  fuzzy(body, blob(0.4, 1, 1.12, 0.92, 0.16), C.body, 0, 0.6, 0);
  const feet = [-1, 1].map((side) => {
    const foot = new THREE.Group();
    foot.position.set(side * 0.2, 0, 0.02);
    fuzzy(foot, blob(0.15, 1, 1.05, 1.1), C.body, 0, 0.16, 0, { repeat: [2, 1.4] });
    for (const t of [-1, 0, 1]) put(foot, new THREE.SphereGeometry(0.024, 16, 12).scale(1, 0.8, 1.3), new THREE.MeshStandardMaterial({ color: C.toe, roughness: 0.6 }), t * 0.06, 0.035, 0.2 - 0.012 * Math.abs(t)).castShadow = false;
    body.add(foot);
    return foot;
  });
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 0.88, 0.02);
    fuzzy(arm, new THREE.CapsuleGeometry(0.1, 0.24, 12, 24), C.body, 0, -0.2, 0, { repeat: [3, 2] });
    arm.rotation.z = side * 0.4;
    body.add(arm);
    return arm;
  });

  // 등딱지: 등에 멘 납작한 반구. 뒤에서 본 평면 그대로 무늬를 입힌다
  const dome = new THREE.SphereGeometry(0.52, 64, 40).scale(1, 1.08, 0.6), uv = dome.attributes.uv, pos = dome.attributes.position;
  for (let v = 0; v < uv.count; v++) uv.setXY(v, 0.5 - pos.getX(v) / 1.04, 0.5 + pos.getY(v) / 1.1232);
  const shell = new THREE.Group();
  shell.position.set(0, 0.64, -0.2);
  fuzzy(shell, dome, C.shell, 0, 0, 0, { length: 0.028, repeat: [5, 3], map: scutes() });
  fuzzy(shell, new THREE.TorusGeometry(0.5, 0.05, 16, 72).scale(1, 1.08, 1), C.shell, 0, 0, -0.01, { length: 0.025, repeat: [14, 1] });
  body.add(shell);
  fuzzy(body, new THREE.SphereGeometry(0.075, 24, 16).scale(1, 0.8, 1.5), C.shell, 0, 0.14, -0.47, { length: 0.025, repeat: [2, 1] }).rotation.x = -0.35;

  // 머리: 몸만큼 큰 풀색 머리. 목(pivot)에서 좌우로 까딱인다
  const neck = new THREE.Group(), head = new THREE.Group(), R = 0.43, S = [1.13, 0.93, 1.02];
  neck.position.set(0, 0.98, 0.02); head.position.y = R * S[1] * 0.78;
  body.add(neck); neck.add(head);
  fuzzy(head, blob(R, ...S), C.head, 0, 0, 0, { repeat: [5, 3] });
  // 얼굴의 한 점: 정면에서 옆(a), 위(b)로 돈 방향의 표면에서 털 위로 lift만큼
  const face = (a, b, lift) => {
    const u = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    const n = new THREE.Vector3(u.x / S[0], u.y / S[1], u.z / S[2]).normalize();
    return { p: new THREE.Vector3(R * S[0] * u.x, R * S[1] * u.y, R * S[2] * u.z).addScaledVector(n, lift), n };
  };
  const stick = (mesh, { p, n }) => { mesh.position.copy(p); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); mesh.castShadow = mesh.receiveShadow = false; return mesh; };
  const ink = new THREE.MeshPhysicalMaterial({ color: C.ink, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }), line = new THREE.MeshStandardMaterial({ color: '#3d2e22', roughness: 0.7 });
  const eyes = [-1, 1].map((side) => {
    const eye = stick(put(head, new THREE.SphereGeometry(0.056, 32, 24), ink), face(side * 0.5, 0.02, 0.022));
    const glint = put(eye, new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), -0.018, 0.022, 0.046);
    glint.castShadow = false;
    return eye;
  });
  const cheeks = [-1, 1].map((side) => stick(put(head, new THREE.PlaneGeometry(0.24, 0.2), new THREE.MeshBasicMaterial({ map: softDot(C.blush), transparent: true, depthWrite: false, toneMapped: false })), face(side * 0.72, -0.2, FUR.length + 0.004)));
  [-1, 1].forEach((side) => stick(put(head, new THREE.SphereGeometry(0.011, 12, 8), line), face(side * 0.07, -0.03, FUR.length - 0.004)));
  const mouth = stick(put(head, new THREE.TorusGeometry(0.085, 0.0095, 8, 32, 1.6).rotateZ(-Math.PI / 2 - 0.8), line), face(0, -0.12, FUR.length + 0.002));
  mouth.position.y += 0.04;
  const gasp = stick(put(head, new THREE.SphereGeometry(0.03, 16, 12).scale(1, 1.25, 0.5), line), face(0, -0.26, FUR.length));
  gasp.visible = false;

  // 헤드폰: 머리 위로 띠가 지나고 양옆에 폭신한 귀덮개
  const phones = new THREE.Group();
  if (headphones) {
    const shellColor = new THREE.MeshPhysicalMaterial({ color: C.phones, roughness: 0.45, clearcoat: 0.3 }), W = R * S[0] + FUR.length;
    put(phones, new THREE.TorusGeometry(W + 0.035, 0.03, 16, 64, Math.PI).scale(1, (R * S[1] + FUR.length + 0.04) / (W + 0.035), 1.6), shellColor, 0, 0.02, 0);
    for (const side of [-1, 1]) {
      fuzzy(phones, new THREE.CylinderGeometry(0.15, 0.15, 0.07, 40).rotateZ(Math.PI / 2), C.pad, side * (W + 0.005), -0.02, 0, { length: 0.02, repeat: [6, 1] });
      put(phones, new THREE.CylinderGeometry(0.165, 0.15, 0.07, 40).rotateZ(side * -Math.PI / 2), shellColor, side * (W + 0.07), -0.02, 0);
      put(phones, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 32).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: C.pad, roughness: 0.5 }), side * (W + 0.11), -0.02, 0);
    }
    head.add(phones);
  }

  // 자세: tilt는 고개 기울기(라디안), hide는 0(다 나옴)~1(쏙 숨음), wide는 놀란 눈, squash는 눌림
  function pose({ tilt = 0, hide = 0, wide = 0, squash = 0 } = {}) {
    neck.rotation.z = tilt; head.rotation.z = -0.3 * tilt;
    body.rotation.z = -0.2 * tilt; body.position.x = 0.16 * tilt;
    body.scale.set(1 + 0.4 * squash, 1 - squash, 1 + 0.4 * squash);
    neck.position.y = 0.98 - 0.5 * hide; neck.position.z = 0.02 + 0.06 * hide;
    head.scale.setScalar(1 - 0.3 * hide);
    arms.forEach((arm, i) => { arm.scale.setScalar(1 - 0.8 * hide); arm.rotation.z = (i ? 1 : -1) * (0.4 - 0.3 * hide); });
    feet.forEach((foot) => { foot.scale.setScalar(1 - 0.5 * hide); });
    eyes.forEach((eye) => eye.scale.setScalar(1 + 0.45 * wide));
    gasp.visible = wide > 0.5; mouth.visible = !gasp.visible;
  }
  pose();
  return { turtle, body, shell, neck, head, arms, feet, eyes, cheeks, mouth, phones, pose };
}
