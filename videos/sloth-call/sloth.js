// 나무늘보 DJ 캐릭터. 사용자가 준 3D 모델(sloth_plush.glb)을 불러와 머리, 팔, 표정을 움직일 수 있게 엮는다.
// 모델은 머리, 몸통, 팔, 다리가 따로 떨어진 인형이라, 목과 어깨에 축을 달아 돌리면 된다.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mix, put } from '/videos/slimit-patch/scene.js';

export const HEIGHT = 1.72;                       // 발끝에서 정수리까지 (장면의 길이 단위)
const TALL = 4.28, UNIT = HEIGHT / TALL;          // 모델 안에서의 키와, 장면 단위로 바꾸는 비율
const NECK = new THREE.Vector3(0, 2.5, 0);        // 고개가 도는 축 (모델 단위)
const SHOULDER = (s) => new THREE.Vector3(s * 0.82, 2.42, 0);
const PHONES = { color: '#ee8763', pad: '#fbf3e2' };
const DEG = Math.PI / 180;

let loading;
export async function createSloth({ headphones = true } = {}) {
  loading ??= new GLTFLoader().loadAsync('/videos/sloth-call/sloth_plush.glb');
  const source = (await loading).scene;
  const sloth = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  sloth.add(body); body.scale.setScalar(UNIT);
  head.position.copy(NECK); body.add(head);
  const arms = [-1, 1].map((s) => { const arm = new THREE.Group(); arm.position.copy(SHOULDER(s)); body.add(arm); return arm; });

  // 부품마다 자리를 굳히고(모델은 Z가 위라 세워 준다), 이름을 보고 머리, 팔, 몸에 나눠 붙인다
  const parts = {};
  source.updateMatrixWorld(true);
  source.traverse((node) => {
    if (!node.isMesh) return;
    const geometry = node.geometry.clone().applyMatrix4(node.matrixWorld), mesh = new THREE.Mesh(geometry, node.material);
    mesh.castShadow = mesh.receiveShadow = true;
    const name = node.name, side = name.endsWith('_L') || /_L\d$/.test(name) ? 0 : 1;
    const parent = /^(Head|Eye|Nose|Embroidered)/.test(name) ? head : /^(Arm|Hand)/.test(name) ? arms[side] : body;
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

  const REST = { out: 0, fwd: 0 };
  // 자세: tilt는 고개 기울기, lean은 몸 기울기(라디안), nod는 끄덕임, squash는 눌림,
  // wide는 놀란 눈, sleepy는 눈꺼풀이 내려온 정도, grin은 미소가 번진 정도 (모두 0~1),
  // left/right는 팔 { out: 옆으로 벌린 각, fwd: 앞으로 든 각 } (도). left는 화면 왼쪽 팔
  function pose({ tilt = 0, lean = -0.25 * tilt, nod = 0, squash = 0, wide = 0, sleepy = 0.4, grin = 0, left = REST, right = REST } = {}) {
    head.rotation.set(nod, 0, tilt);
    body.rotation.z = lean; body.position.x = -0.45 * lean;
    body.scale.set(UNIT * (1 + 0.4 * squash), UNIT * (1 - squash), UNIT * (1 + 0.4 * squash));
    arms.forEach((arm, i) => { const s = i ? 1 : -1, { out, fwd } = { ...REST, ...(i ? right : left) }; arm.rotation.set(-fwd * DEG, 0, s * out * DEG, 'ZXY'); });
    eyes.forEach((eye) => eye.scale.setScalar(1 + 0.35 * wide));
    const droop = sleepy * (1 - wide);
    lids.forEach((lid) => { lid.visible = droop > 0.04; lid.rotation.x = mix(-1.3, 0.25, droop); });
    gasp.visible = wide > 0.5; smile.visible = !gasp.visible;
    smile.scale.set(1 + 0.5 * grin, 1 + 0.9 * grin, 1);
  }
  pose();
  return { sloth, body, head, arms, eyes, phones, parts, pose };
}
