// 졸린 눈의 나무늘보. 몸은 가만히 두고 고개만 좌우로 까딱이며 리듬을 탄다.
// 그림 한 장(img/sleepy.png)을 고무판처럼 휘어 움직인다. 눈을 감은 그림은 느린 깜빡임에만 쓴다.
import * as THREE from 'three';
import { pose as keyed } from '/videos/sloth/sloth.js';

const SIZE = 1024, FOOT = 904, MID = 508, WIDE = 600, GRID = 96;  // 그림의 크기, 발바닥 높이, 몸 가운데와 폭 (픽셀)
const NECK = [500, 455], HEAD = [505, 298, 226, 180];              // 고개가 도는 축, 머리 타원(헤드폰 포함)
const SIDES = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 1], [5, -1], [6, 1], [7, -1]];  // 정박마다 끝에 닿는다
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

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
  group.add(awake, shut); scene.add(group);

  // beat: 지금 박자, blink: 눈을 감는 정도(0~1)
  function place({ beat, energy = 1, scale = 1, blink = 0, x = 0, y = 0 }) {
    const side = energy * keyed(SIDES, beat, 0.72), tilt = 0.2 * side, slide = 20 * energy * keyed(SIDES, beat + 0.06, 0.8);
    const drop = 7 * energy * (0.5 + 0.5 * Math.cos(2 * Math.PI * beat));      // 끝에 닿을 때 고개가 툭 떨어진다
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * SIZE, py = (1 - uv.getY(i)) * SIZE;
      const own = 1 - smooth((Math.hypot((px - HEAD[0]) / HEAD[2], (py - HEAD[1]) / HEAD[3]) - 0.95) / 0.7);
      const a = tilt * own, dx = px - NECK[0], dy = py - NECK[1];
      const X = NECK[0] + dx * Math.cos(a) - dy * Math.sin(a) + slide * own, Y = NECK[1] + dx * Math.sin(a) + dy * Math.cos(a) + drop * own;
      position.setXYZ(i, (X - MID) * UNIT, (FOOT - Y) * UNIT, 0);
    }
    position.needsUpdate = true;
    shut.material.opacity = blink; shut.visible = blink > 0.001;
    group.scale.setScalar(Math.max(scale, 1e-4)); group.visible = scale > 0.001;
    group.position.set(x, y, 0);
  }
  return { place, group };
}
