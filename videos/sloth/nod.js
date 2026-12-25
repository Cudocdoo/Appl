// 졸린 눈의 나무늘보. 몸은 가만히, 머리는 높이와 각도를 그대로 둔 채 좌우로만 쓱쓱 밀며 리듬을 탄다(사용자가 정함).
// 그림 한 장(img/sleepy.png)을 고무판처럼 휘어 움직인다. 눈을 감은 그림은 느린 깜빡임에만 쓴다.
import * as THREE from 'three';
import { pose as keyed } from '/videos/sloth/sloth.js';

const SIZE = 1024, FOOT = 904, MID = 508, WIDE = 600, GRID = 96;  // 그림의 크기, 발바닥 높이, 몸 가운데와 폭 (픽셀)
const CHIN = 455, SHOULDER = 590, REACH = 42;                     // 목 밑까지 통째로 움직이고 가슴 윗부분에서 풀린다. 미는 거리 (픽셀)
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
  const paint = document.createElement('canvas'); paint.width = 512; paint.height = 128;
  const pen = paint.getContext('2d'); pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(256, 256, 0, 256, 256, 256);
  glow.addColorStop(0, 'rgba(60,50,40,0.4)'); glow.addColorStop(0.45, 'rgba(60,50,40,0.18)'); glow.addColorStop(1, 'rgba(60,50,40,0)');
  pen.fillStyle = glow; pen.fillRect(0, 0, 512, 512);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(600 * UNIT, 110 * UNIT), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paint), transparent: true, depthWrite: false, depthTest: false }));
  shadow.position.y = 5 * UNIT; shadow.renderOrder = 4;
  group.add(shadow, awake, shut); scene.add(group);

  // beat: 지금 박자, blink: 눈을 감는 정도(0~1)
  function place({ beat, energy = 1, scale = 1, blink = 0, x = 0, y = 0 }) {
    const slide = REACH * energy * keyed(SIDES, beat, 0.6);        // 박자 직전에 쓱 밀고, 끝에서 능청스럽게 머문다
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * SIZE, py = (1 - uv.getY(i)) * SIZE, below = smooth((py - 405) / 50);
      // 턱 아래에서는 목과 가슴 윗부분만 따라가고 어깨와 팔은 제자리에 있다
      const own = (1 - smooth((py - CHIN) / (SHOULDER - CHIN))) * (1 - below * smooth((Math.abs(px - MID) - 110) / 110));
      position.setXYZ(i, (px + slide * own - MID) * UNIT, (FOOT - py) * UNIT, 0);
    }
    position.needsUpdate = true;
    shut.material.opacity = blink; shut.visible = blink > 0.001;
    group.scale.setScalar(Math.max(scale, 1e-4)); group.visible = scale > 0.001;
    group.position.set(x, y, 0);
  }
  return { place, group };
}
