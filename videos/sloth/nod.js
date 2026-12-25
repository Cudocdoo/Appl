// 졸린 눈의 나무늘보. 머리만 높이와 각도를 그대로 둔 채 보는 사람 기준 왼쪽으로 쓱 밀었다가 가운데로 돌아오며 리듬을 탄다. 어깨만 아주 미세하게 따라오고 가슴 아래 몸은 움직이지 않는다(사용자가 정함).
// 머리와 몸을 따로 오린 그림(img/head.png, body.png)을 겹쳐 쓴다. 그림은 split.py로 나누었다. 눈을 감은 머리는 느린 깜빡임에만 쓴다.
import * as THREE from 'three';

const SIZE = 1024, FOOT = 904, MID = 508, WIDE = 600;             // 그림의 크기, 발바닥 높이, 몸 가운데와 폭 (픽셀)
const REACH = 62, SHOULDER = 10, LAG = 0.07;                       // 머리와 어깨가 왼쪽으로 나가는 거리 (픽셀), 어깨가 늦게 따라오는 만큼 (박)
// 컨셉(사용자가 정함): 나무늘보라 눈은 졸리지만 박자는 날렵하게 맞춘다. 박자마다 한 번.
// 5프레임에 걸쳐 나가 정박에 끝을 찍고, 7프레임에 걸쳐 돌아온 뒤 가운데서 4프레임쯤 멈췄다가 다음 박자로 간다. 더 빠르면 급해 보인다(사용자가 정함)
const ease = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const slip = (beat) => { const b = ((beat % 1) + 1) % 1; return b < 0.6 ? 1 - ease((b - 0.03) / 0.44) : ease((b - 0.7) / 0.3); };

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
  const torso = card(body, 5), awake = card(open, 6), shut = card(closed, 7), slide = { value: 0 }, shrug = { value: 0 };
  // 턱 그림자: 몸 위에만 지고, 머리를 따라다닌다
  torso.material.onBeforeCompile = (shader) => {
    shader.uniforms.head = { value: open }; shader.uniforms.slide = slide; shader.uniforms.shrug = shrug;
    shader.fragmentShader = 'uniform sampler2D head; uniform float slide; uniform float shrug;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      // 어깨: 어깨선(480)까지는 함께 가고 가슴(660)으로 내려가며 0이 된다
      float low = 1. - smoothstep(480., 660., (1. - vMapUv.y) * ${SIZE}.);
      diffuseColor *= texture2D(map, vMapUv - vec2(shrug * low / ${SIZE}., 0.));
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
    slide.value = -REACH * energy * slip(beat); shrug.value = -SHOULDER * energy * slip(beat - LAG);
    awake.position.x = shut.position.x = (SIZE / 2 - MID + slide.value) * UNIT;
    shut.material.opacity = blink; shut.visible = blink > 0.001;
    group.scale.setScalar(Math.max(scale, 1e-4)); group.visible = scale > 0.001;
    group.position.set(x, y, 0);
  }
  return { place, group };
}
