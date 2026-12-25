// 졸린 눈의 나무늘보. 머리만 높이와 각도를 그대로 둔 채 좌우로 쓱쓱 밀며 리듬을 탄다. 몸은 전혀 움직이지 않는다(사용자가 정함).
// 머리와 몸을 따로 오린 그림(img/head.png, body.png)을 겹쳐 쓴다. 그림은 split.py로 나누었다. 눈을 감은 머리는 느린 깜빡임에만 쓴다.
import * as THREE from 'three';
import { pose as keyed } from '/videos/sloth/sloth.js';

const SIZE = 1024, FOOT = 904, MID = 508, WIDE = 600;             // 그림의 크기, 발바닥 높이, 몸 가운데와 폭 (픽셀)
const REACH = 38;                                                 // 머리가 미끄러지는 거리 (픽셀)
const SIDES = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 1], [5, -1], [6, 1], [7, -1]];  // 정박마다 끝에 닿는다

// percent: 몸의 폭이 화면 폭에서 차지하는 비율
export async function createNod({ scene, camera, tl, targetY, percent = 0.22 }) {
  const load = async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth/img/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return map;
  };
  const [body, open, closed] = await Promise.all(['body', 'head', 'head-closed'].map(load));
  const far = camera.position.distanceTo(new THREE.Vector3(0, targetY, 0));
  const UNIT = ((2 * far * Math.tan((camera.fov * Math.PI) / 360)) / tl.height) * ((tl.width * percent) / WIDE);
  const plane = new THREE.PlaneGeometry(SIZE * UNIT, SIZE * UNIT), group = new THREE.Group();
  const card = (map, order) => {
    const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    m.renderOrder = order;
    return m;
  };
  const torso = card(body, 5), awake = card(open, 6), shut = card(closed, 7), slide = { value: 0 };
  // 턱 그림자: 몸 위에만 지고, 머리를 따라다닌다
  torso.material.onBeforeCompile = (shader) => {
    shader.uniforms.head = { value: open }; shader.uniforms.slide = slide;
    shader.fragmentShader = 'uniform sampler2D head; uniform float slide;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float shade = 0.;
      for (int i = -1; i <= 1; i++) for (int k = 0; k < 5; k++)
        shade += texture2D(head, vMapUv + vec2(float(i) * 9. - slide, 2. + float(k) * 5.) / ${SIZE}.).a * (5. - float(k)) / 45.;
      diffuseColor.rgb *= mix(vec3(1.), vec3(0.5, 0.45, 0.36), 0.85 * shade);`);
  };
  group.quaternion.copy(camera.quaternion);
  const paint = document.createElement('canvas'); paint.width = 512; paint.height = 128;
  const pen = paint.getContext('2d'); pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(256, 256, 0, 256, 256, 256);
  glow.addColorStop(0, 'rgba(60,50,40,0.4)'); glow.addColorStop(0.45, 'rgba(60,50,40,0.18)'); glow.addColorStop(1, 'rgba(60,50,40,0)');
  pen.fillStyle = glow; pen.fillRect(0, 0, 512, 512);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(600 * UNIT, 110 * UNIT), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paint), transparent: true, depthWrite: false, depthTest: false }));
  shadow.position.y = 5 * UNIT; shadow.renderOrder = 4;
  for (const m of [torso, awake, shut]) m.position.set((SIZE / 2 - MID) * UNIT, (FOOT - SIZE / 2) * UNIT, 0);
  group.add(shadow, torso, awake, shut); scene.add(group);

  // beat: 지금 박자, blink: 눈을 감는 정도(0~1)
  function place({ beat, energy = 1, scale = 1, blink = 0, x = 0, y = 0 }) {
    slide.value = REACH * energy * keyed(SIDES, beat, 0.62);       // 박자 직전에 쓱 밀고, 끝에서 능청스럽게 머문다
    awake.position.x = shut.position.x = (SIZE / 2 - MID + slide.value) * UNIT;
    shut.material.opacity = blink; shut.visible = blink > 0.001;
    group.scale.setScalar(Math.max(scale, 1e-4)); group.visible = scale > 0.001;
    group.position.set(x, y, 0);
  }
  return { place, group };
}
