// 졸린 눈의 나무늘보. 머리는 높이와 각도를 그대로 둔 채 좌우로만 쓱쓱 밀며 리듬을 탄다(사용자가 정함). 목은 내려갈수록 덜 밀리고 몸은 가만히 있다.
// 그림 한 장(img/sleepy.png)을 고무판처럼 휘어 움직인다. 눈을 감은 그림은 느린 깜빡임에만 쓴다.
import * as THREE from 'three';
import { pose as keyed } from '/videos/sloth/sloth.js';

const SIZE = 1024, FOOT = 904, MID = 508, WIDE = 600, GRID = 96;  // 그림의 크기, 발바닥 높이, 몸 가운데와 폭 (픽셀)
const REACH = 44;                                                 // 머리끝이 미끄러지는 거리 (픽셀)
// 높이마다 밀리는 정도 [그림의 세로 위치, 정도]. 머리끝이 가장 많이, 턱과 목을 지나며 줄어 가슴 윗부분(590)에서 0. 그 아래 몸은 움직이지 않는다(사용자가 정함)
const FOLLOW = [[130, 1], [250, 0.97], [340, 0.92], [400, 0.84], [440, 0.72], [480, 0.51], [520, 0.28], [558, 0.09], [590, 0]];
const LAG = 0.08;                                                 // 아래쪽일수록 이만큼까지 늦게 따라온다 (박)
const SIDES = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 1], [5, -1], [6, 1], [7, -1]];  // 정박마다 끝에 닿는다

// 점들을 꺾임 없이 잇는 곡선
const curve = (keys, at) => {
  if (at <= keys[0][0]) return keys[0][1];
  if (at >= keys.at(-1)[0]) return keys.at(-1)[1];
  const slope = (n) => (n <= 0 || n >= keys.length - 1 ? 0 : (keys[n + 1][1] - keys[n - 1][1]) / (keys[n + 1][0] - keys[n - 1][0]));
  const i = keys.findIndex(([y]) => y > at) - 1, [a, p] = keys[i], [b, q] = keys[i + 1], w = b - a, t = (at - a) / w;
  return p * (1 + 2 * t) * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + w * (slope(i) * t * (1 - t) ** 2 - slope(i + 1) * t * t * (1 - t));
};

// percent: 몸의 폭이 화면 폭에서 차지하는 비율
export async function createNod({ scene, camera, tl, targetY, percent = 0.22 }) {
  const load = async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth/img/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return map;
  };
  const [open, closed] = await Promise.all(['sleepy', 'sleepy-closed'].map(load));
  const far = camera.position.distanceTo(new THREE.Vector3(0, targetY, 0));
  const UNIT = ((2 * far * Math.tan((camera.fov * Math.PI) / 360)) / tl.height) * ((tl.width * percent) / WIDE);
  const geometry = new THREE.PlaneGeometry(1, 1, GRID, GRID), uv = geometry.attributes.uv, position = geometry.attributes.position;
  const card = (map, order) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    m.frustumCulled = false; m.renderOrder = order;
    return m;
  };
  const awake = card(open, 5), shut = card(closed, 6), group = new THREE.Group();
  group.quaternion.copy(camera.quaternion);
  const paint = document.createElement('canvas'); paint.width = 512; paint.height = 128;
  const pen = paint.getContext('2d'); pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(256, 256, 0, 256, 256, 256);
  glow.addColorStop(0, 'rgba(60,50,40,0.4)'); glow.addColorStop(0.45, 'rgba(60,50,40,0.18)'); glow.addColorStop(1, 'rgba(60,50,40,0)');
  pen.fillStyle = glow; pen.fillRect(0, 0, 512, 512);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(600 * UNIT, 110 * UNIT), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paint), transparent: true, depthWrite: false, depthTest: false }));
  shadow.position.y = 5 * UNIT; shadow.renderOrder = 4;
  group.add(shadow, awake, shut); scene.add(group);

  const follow = Array.from({ length: GRID + 1 }, (_, row) => curve(FOLLOW, (row / GRID) * SIZE));

  // beat: 지금 박자, blink: 눈을 감는 정도(0~1)
  function place({ beat, energy = 1, scale = 1, blink = 0, x = 0, y = 0 }) {
    for (let row = 0; row <= GRID; row++) {
      const own = follow[row], slide = REACH * energy * own * keyed(SIDES, beat - LAG * (1 - own), 0.66);
      for (let col = 0; col <= GRID; col++) {
        const i = row * (GRID + 1) + col;
        position.setXYZ(i, (uv.getX(i) * SIZE + slide - MID) * UNIT, (FOOT - (1 - uv.getY(i)) * SIZE) * UNIT, 0);
      }
    }
    position.needsUpdate = true;
    shut.material.opacity = blink; shut.visible = blink > 0.001;
    group.scale.setScalar(Math.max(scale, 1e-4)); group.visible = scale > 0.001;
    group.position.set(x, y, 0);
  }
  return { place, group };
}
