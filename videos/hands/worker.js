// 일하는 까딱늘보. 사용자가 준 그림(videos/sloth/pose/work.png)의 몸과 두 팔을 겹쳐 놓고, 팔만 앞으로 내밀거나 들어 올린다.
// 진행자와 헷갈리지 않게 헤드폰 대신 요리사 모자를 쓴다. 그림은 cut.py로 오렸다.
import * as THREE from 'three';
import { smooth, matte, put } from '/videos/slimit-patch/scene.js';

const PX = 0.8 / 600, MID = 512, FOOT = 900, LEAN = Math.tan((13 * Math.PI) / 180), AWAY = 14.6;   // 픽셀 하나의 크기, 몸 가운데와 발바닥, 카메라가 내려다보는 기울기와 거리
const X = (px) => (px - MID) * PX, Y = (px) => (FOOT - px) * PX;
const ARMS = [{ file: 'cook-left', elbow: [262, 612], hand: [340, 655], way: 1 }, { file: 'cook-right', elbow: [760, 612], hand: [676, 655], way: -1 }];
const load = async (path) => { const map = await new THREE.TextureLoader().loadAsync(path); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; };
const cardOf = (map, order, geometry) => { const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = order; m.frustumCulled = false; return m; };

// 팔 하나. front: 손이 몸 앞으로 나온 거리, lift: 손을 든 높이, low: 빵을 잡으려고 내린 만큼, side: 몸이 화면 가운데에서 떨어진 거리. 어깨는 붙어 있고 팔꿈치는 조금, 손은 많이 움직인다
function createArm({ elbow, hand, way }, map) {
  const g = new THREE.PlaneGeometry(1024 * PX, 1024 * PX, 48, 48), p = g.attributes.position, mesh = cardOf(map, 6, g); g.translate(X(512), Y(512), 0);
  const ex = X(elbow[0]), ey = Y(elbow[1]), reach = Math.abs(X(hand[0]) - ex), rest = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i)]);
  return { mesh, place(front, lift, low = 0, side = 0) {
    const turn = way * Math.asin(Math.min(0.75, (0.55 * lift) / reach));
    rest.forEach(([x, y], i) => {
      const down = smooth((Y(462) - y) / (Y(462) - Y(600))), fore = smooth(((x - ex) * way) / reach + 0.25) * down, q = turn * fore, dx = x - ex, dy = y - ey, far = front * (0.45 * down + 0.55 * fore) ;
      const wide = ex + dx * Math.cos(q) - dy * Math.sin(q);
      p.setXYZ(i, wide - ((side + wide) * far) / AWAY, ey + dx * Math.sin(q) + dy * Math.cos(q) + (0.45 * lift - low) * down + far * LEAN, 0.02 + far);   // 앞으로 나온 만큼 올리고 가운데로 당겨, 보는 사람에게는 같은 자리에 보이게 한다
    });
    p.needsUpdate = true;
  } };
}

// 철판 장면의 한 팔. 발톱이 뒤집개 손잡이를 쥔다. 손목이 원점이고 화면을 바라본다
export async function createCookArm() {
  const g = new THREE.PlaneGeometry(256 * PX, 512 * PX); g.translate((708 - 738) * PX, (782 - 656) * PX, 0);
  return cardOf(await load('/videos/hands/img/arm-cook.png'), 6, g);
}

export async function createWorkers() {
  const [body, ...sides] = await Promise.all(['cook-body', ...ARMS.map((a) => a.file)].map((n) => load(`/videos/hands/img/${n}.png`))), sheet = new THREE.PlaneGeometry(1024 * PX, 1024 * PX), cloth = matte('#e6e1d8');
  return (parent) => {
    const g = new THREE.Group(), front = cardOf(body, 2, sheet), arms = ARMS.map((a, i) => createArm(a, sides[i])); parent.add(g);
    front.position.set(X(512), Y(512), 0); g.add(front, ...arms.map((a) => a.mesh));
    const hat = new THREE.Group(); g.add(hat); hat.position.set(X(513), Y(172), -0.02); hat.rotation.x = -0.05;
    put(hat, new THREE.CylinderGeometry(0.165, 0.155, 0.11, 40), cloth, 0, 0.03, 0); put(hat, new THREE.SphereGeometry(0.14, 32, 20), cloth, 0, 0.13, 0); for (let i = 0; i < 7; i++) { const q = (i / 7) * 2 * Math.PI; put(hat, new THREE.SphereGeometry(0.088, 24, 16), cloth, 0.11 * Math.cos(q), 0.125, 0.11 * Math.sin(q)); }
    return { g, arms };
  };
}
