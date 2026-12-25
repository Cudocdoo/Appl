// 나무늘보 DJ 캐릭터. 사용자가 준 3D 모델(sloth_plush.glb)을 불러와 머리, 팔, 표정을 움직일 수 있게 엮는다.
// 모델은 머리, 몸통, 팔, 다리가 따로 떨어진 인형이라, 목과 어깨에 축을 달아 돌리면 된다.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { smooth, mix, put } from '/videos/slimit-patch/scene.js';

export const HEIGHT = 1.72;                       // 발끝에서 정수리까지 (장면의 길이 단위)
const TALL = 4.28, UNIT = HEIGHT / TALL;          // 모델 안에서의 키와, 장면 단위로 바꾸는 비율
const NECK = new THREE.Vector3(0, 2.5, 0);        // 고개가 도는 축 (모델 단위)
const SHOULDER = (s) => new THREE.Vector3(s * 0.82, 2.42, 0);
const PHONES = { color: '#ee8763', pad: '#fbf3e2' };
const DEG = Math.PI / 180;
// 팔: 나무늘보답게 무릎 아래까지 내려오는 긴 팔. 모델의 통짜 팔 대신 마디가 이어진 사슬로 만들어 팔꿈치가 굽는다
const ARM = { seg: 32, ring: 28, length: 2.15 };
const armR = (t) => (0.29 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.2))) * (t > 0.88 ? Math.sqrt(Math.max(0, 1 - ((t - 0.88) / 0.12) ** 2)) : 1) * (t < 0.2 ? Math.sqrt(Math.max(0.05, 1 - (1 - t / 0.2) ** 2)) : 1);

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


let loading;
export async function createSloth({ headphones = true } = {}) {
  loading ??= new GLTFLoader().loadAsync('/videos/sloth-call/sloth_plush.glb');
  const source = (await loading).scene;
  const sloth = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  sloth.add(body); body.scale.setScalar(UNIT);
  head.position.copy(NECK); body.add(head);
  const spare = new THREE.Group(); // 쓰지 않는 모델의 통짜 팔

  // 부품마다 자리를 굳히고(모델은 Z가 위라 세워 준다), 이름을 보고 머리, 팔, 몸에 나눠 붙인다
  const parts = {};
  source.updateMatrixWorld(true);
  source.traverse((node) => {
    if (!node.isMesh) return;
    const geometry = node.geometry.clone().applyMatrix4(node.matrixWorld), mesh = new THREE.Mesh(geometry, node.material);
    mesh.castShadow = mesh.receiveShadow = true;
    const name = node.name, side = name.endsWith('_L') || /_L\d$/.test(name) ? 0 : 1;
    const parent = /^(Head|Eye|Nose|Embroidered)/.test(name) ? head : /^(Arm|Hand)/.test(name) ? spare : body;
    // 부품의 한가운데를 축으로 삼아, 제자리에서 키우거나 돌릴 수 있게 한다
    geometry.computeBoundingBox();
    const middle = geometry.boundingBox.getCenter(new THREE.Vector3());
    geometry.translate(-middle.x, -middle.y, -middle.z);
    mesh.position.copy(middle).sub(parent.position);
    parent.add(mesh); parts[name] = mesh;
  });
  const eyes = [parts.Eye_L, parts.Eye_R], smile = parts.Embroidered_smile;
  for (const eye of eyes) eye.material = new THREE.MeshPhysicalMaterial({ color: '#1b1918', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });

  // 졸린 눈꺼풀: 눈 위쪽 반을 덮는 반구. 눈가 무늬와 같은 갈색
  const lids = eyes.map((eye) => {
    const lid = put(head, new THREE.SphereGeometry(0.135, 32, 16, 0, 2 * Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a5a36', roughness: 0.95 }));
    lid.position.copy(eye.position); lid.castShadow = false;
    return lid;
  });
  const gasp = put(head, new THREE.SphereGeometry(0.075, 20, 16).scale(1, 1.25, 0.5), new THREE.MeshStandardMaterial({ color: '#3d2e22', roughness: 0.7 }));
  gasp.position.copy(smile.position); gasp.position.y -= 0.05; gasp.castShadow = false; gasp.visible = false;

  // 헤드폰: 우리 캐릭터의 표식. 머리를 따라다닌다
  const phones = new THREE.Group(); head.add(phones);
  if (headphones) {
    const hard = new THREE.MeshPhysicalMaterial({ color: PHONES.color, roughness: 0.45, clearcoat: 0.3 }), soft = new THREE.MeshStandardMaterial({ color: PHONES.pad, roughness: 0.9 });
    const W = 1.06, TOP = 1.0, Y = 3.34 - NECK.y; // 머리의 반 너비, 귀에서 정수리까지, 귀 높이
    put(phones, new THREE.TorusGeometry(W + 0.07, 0.075, 16, 64, Math.PI).scale(1, (TOP + 0.07) / (W + 0.07), 1.7), hard, 0, Y, 0);
    for (const s of [-1, 1]) {
      put(phones, new THREE.CylinderGeometry(0.36, 0.36, 0.16, 40).rotateZ(Math.PI / 2), soft, s * (W + 0.0), Y - 0.04, 0);
      put(phones, new THREE.CylinderGeometry(0.4, 0.36, 0.17, 40).rotateZ(s * -Math.PI / 2), hard, s * (W + 0.16), Y - 0.04, 0);
      put(phones, new THREE.CylinderGeometry(0.18, 0.18, 0.05, 32).rotateZ(Math.PI / 2), soft, s * (W + 0.26), Y - 0.04, 0);
    }
  }

  const Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0), spot = new THREE.Vector3();
  const arms = [-1, 1].map((s) => {
    const tube = createTube(ARM.seg, ARM.ring), chain = Array.from({ length: ARM.seg + 1 }, joint), hand = new THREE.Group();
    const skin = parts[s < 0 ? 'Arm_L' : 'Arm_R'].material.clone();
    const mesh = put(body, tube.geometry, skin); mesh.frustumCulled = false;
    [1, 2, 3].forEach((n, c) => { const claw = put(hand, parts[`Hand_claw_${s < 0 ? 'L' : 'R'}${n}`].geometry, parts.Hand_claw_L1.material, (c - 1) * 0.13, -0.1, 0.02); claw.rotation.z = (c - 1) * 0.12; });
    body.add(hand);
    return { s, tube, chain, hand };
  });

  const REST = { out: 13, fwd: 4, bend: 12 };
  // 자세: tilt는 고개 기울기, lean은 몸 기울기(라디안), nod는 끄덕임, squash는 눌림,
  // wide는 놀란 눈, sleepy는 눈꺼풀이 내려온 정도, grin은 미소가 번진 정도 (모두 0~1),
  // left/right는 팔 { out: 옆으로 벌린 각, fwd: 앞으로 든 각, bend: 팔꿈치부터 더 굽는 각 } (도). left는 화면 왼쪽 팔
  function pose({ tilt = 0, lean = -0.25 * tilt, nod = 0, squash = 0, wide = 0, sleepy = 0.4, grin = 0, left = REST, right = REST } = {}) {
    head.rotation.set(nod, 0, tilt);
    body.rotation.z = lean; body.position.x = -0.45 * lean;
    body.scale.set(UNIT * (1 + 0.4 * squash), UNIT * (1 - squash), UNIT * (1 + 0.4 * squash));
    for (const { s, tube, chain, hand } of arms) {
      const { out, fwd, bend } = { ...REST, ...(s < 0 ? left : right) };
      spot.copy(SHOULDER(s));
      chain.forEach((j, k) => {
        const t = k / ARM.seg, pitch = (fwd + bend * smooth((t - 0.25) / 0.5)) * DEG, o = out * DEG;
        j.along.set(s * Math.sin(o) * Math.cos(pitch), -Math.cos(o) * Math.cos(pitch), Math.sin(pitch));
        j.side.crossVectors(j.along, Z); if (j.side.lengthSq() < 1e-4) j.side.set(1, 0, 0); j.side.normalize();
        j.front.crossVectors(j.side, j.along).normalize();
        if (k) spot.addScaledVector(j.along, ARM.length / ARM.seg);
        j.at.copy(spot); j.rx = j.rz = armR(t); j.slope = (armR(t + 0.01) - armR(t - 0.01)) / (0.02 * ARM.length);
      });
      tube.shape(chain);
      const tip = chain.at(-1);
      hand.position.copy(tip.at).addScaledVector(tip.along, -0.12); hand.quaternion.setFromUnitVectors(DOWN, tip.along);
    }
    eyes.forEach((eye) => eye.scale.setScalar(1 + 0.35 * wide));
    const droop = sleepy * (1 - wide);
    lids.forEach((lid) => { lid.visible = droop > 0.04; lid.rotation.x = mix(-1.3, 0.25, droop); });
    gasp.visible = wide > 0.5; smile.visible = !gasp.visible;
    smile.scale.set(1 + 0.5 * grin, 1 + 0.9 * grin, 1);
  }
  pose();
  return { sloth, body, head, arms, eyes, phones, parts, pose };
}
