// 느린 DJ 나무늘보. 모든 편이 함께 쓴다.
// 사용자가 준 그림(img/)을 오려 고무판처럼 휘어 움직인다. 두 가지 모습이 있다.
//   전신(cam = 0): 처음에 등장해 능청스럽게 리듬을 탄다.
//   얼굴 캠(cam = 1): 스트리머처럼 오른쪽 아래 동그라미 안에서 얼굴로 리듬을 타고, 이야기에 반응한다.
import * as THREE from 'three';

const SIZE = 1024, UNIT = 1.75 / 615;                 // 그림의 크기, 1픽셀의 길이
const FOOT = 904, MID = 508;                          // 발바닥의 높이와 몸 가운데 (그림의 픽셀)
const NECK = [508, 440], HEAD = [508, 300, 222, 178]; // 고개가 도는 축, 머리 타원(헤드폰 포함)
const GRID = 96;
const FACE = [0, (FOOT - 318) * UNIT, 268 * UNIT];    // 얼굴 캠의 중심과 반지름 (그림 안의 길이)
export const PICTURES = ['base', 'closed', 'shock', 'hide', 'phone'];

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
// 눌리는 순간은 프레임과 프레임 사이에 둔다. 한 장 안에서 눌리면 그림이 두 겹으로 찍힌다
export const spring = (since, power) => { const t = since + 0.5; return t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75); };
// 박자마다의 자세 [박자, 값]. 다음 자세로는 박자 직전에만 휙 가고, 나머지는 능청스럽게 머문다
export const pose = (keys, beat, move = 0.55, span = 8) => {
  const b = ((beat % span) + span) % span;
  const i = keys.findIndex(([at]) => at > b), next = i < 0 ? [span, keys[0][1]] : keys[i], from = keys.at(i < 0 ? -1 : i - 1);
  const go = Math.min(move, next[0] - from[0]);
  return from[1] + (next[1] - from[1]) * smooth((b - next[0] + go) / go);
};
// 여덟 박짜리 춤: 고개 까딱 → 목만 옆으로 쓱쓱 → 고개를 기울인 채 느린 윙크
export const TILT = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 0], [6, -1.35], [7.25, -1.35], [7.5, -0.4]];
const SLIDE = [[0, 0], [3.5, 0], [4, 1], [4.5, -1], [5, 1], [5.5, -1], [6, 0.35], [7.5, 0]];
const HIPS = [[0, -1], [1, 1], [2, -1], [3, 1], [4, -0.35], [5, 0.35], [6, 1.1], [7.25, 1.1]];

// camAt: 얼굴 캠이 놓일 화면 위치 [가로 픽셀, 세로 픽셀, 지름 픽셀]. small: 전신일 때의 크기 배율
export async function createSloth({ scene, camera, tl, camAt = [895, 1695, 220], small = 0.7, targetY = 1.05, ring = '#ee7b5e' }) {
  const BEAT = tl.framesPerBeat;
  const maps = Object.fromEntries(await Promise.all(PICTURES.map(async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth/img/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return [name, map];
  })));
  const geometry = new THREE.PlaneGeometry(1, 1, GRID, GRID), uv = geometry.attributes.uv, position = geometry.attributes.position;
  const material = new THREE.ShaderMaterial({
    uniforms: { open: { value: maps.base }, closed: { value: maps.closed }, lid: { value: new THREE.Vector2() }, clip: { value: new THREE.Vector3(FACE[0], FACE[1], 99) } },
    transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; varying vec2 vAt; void main(){ vUv = uv; vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // 눈꺼풀: lid 높이까지는 감은 그림, 그 아래는 뜬 그림. 왼눈과 오른눈을 따로 감는다. clip: 얼굴 캠의 동그라미 밖은 지운다
    fragmentShader: `uniform sampler2D open; uniform sampler2D closed; uniform vec2 lid; uniform vec3 clip; varying vec2 vUv; varying vec2 vAt;
      void main(){ float y = (1. - vUv.y) * ${SIZE}.; float amount = vUv.x < 0.455 ? lid.x : lid.y; float edge = mix(278., 348., amount);
        gl_FragColor = mix(texture2D(open, vUv), texture2D(closed, vUv), step(0.001, amount) * (1. - smoothstep(edge - 2., edge + 2., y)));
        gl_FragColor.a *= 1. - smoothstep(clip.z - 0.006, clip.z, distance(vAt, clip.xy)); }`,
  });
  const card = new THREE.Mesh(geometry, material);
  card.frustumCulled = false; card.renderOrder = 11;
  const flat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 96), flat('#f1f2f4'));
  const rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.075, 96), flat(ring));
  disc.renderOrder = 10; rim.renderOrder = 12;
  for (const m of [disc, rim]) m.position.set(FACE[0], FACE[1], 0);
  const paint = document.createElement('canvas'); paint.width = 512; paint.height = 128;
  const pen = paint.getContext('2d'); pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(256, 256, 0, 256, 256, 256);
  glow.addColorStop(0, 'rgba(60,50,40,0.4)'); glow.addColorStop(0.45, 'rgba(60,50,40,0.18)'); glow.addColorStop(1, 'rgba(60,50,40,0)');
  pen.fillStyle = glow; pen.fillRect(0, 0, 512, 512);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.32), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paint), transparent: true, depthWrite: false }));
  shadow.position.y = 0.015;
  const stage = new THREE.Group();
  stage.quaternion.copy(camera.quaternion);            // 그림은 언제나 카메라를 똑바로 본다
  stage.add(shadow, disc, card, rim); scene.add(stage);

  // 얼굴 캠의 자리: 화면의 픽셀 위치를 무대의 위치로 바꾼다
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const far = camera.position.distanceTo(new THREE.Vector3(0, targetY, 0));
  const perPixel = (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / tl.height;
  const camScale = (camAt[2] * perPixel) / (2 * FACE[2]);
  const camSpot = camera.position.clone().addScaledVector(forward, far).addScaledVector(right, (camAt[0] - tl.width / 2) * perPixel).addScaledVector(up, (tl.height / 2 - camAt[1]) * perPixel)
    .addScaledVector(up, -FACE[1] * camScale);
  const home = new THREE.Vector3();

  // o: { picture, cam(0 전신 ~ 1 얼굴 캠), dj(춤추는 정도), beat(춤의 박자), x, hop, squash, wink(0~1), smirk(0~1), shiver, typing, lean }
  function place(o) {
    const { picture = 'base', cam = 0, dj = 1, beat = 0, x: at = 0, hop = 0, wink = 0, smirk: grin = 0, shiver = 0, typing = 0, lean = 0 } = o;
    material.uniforms.open.value = maps[picture];
    const tilt = 0.185 * dj * pose(TILT, beat), slide = 34 * dj * pose(SLIDE, beat, 0.4);
    const hips = 30 * dj * pose(HIPS, beat + 0.14, 0.75), hands = 16 * dj * pose(HIPS, beat - 0.2, 0.8);
    const dip = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
    const squash = 0.034 * (dip - 0.5) * dj * (1 - 0.7 * wink) + (o.squash ?? 0);
    const smirk = picture === 'base' ? 5 * dj + 11 * grin : 0, shrug = 13 * dj * Math.sin(Math.PI * beat) * (1 - wink);
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * SIZE, py = (1 - uv.getY(i)) * SIZE, high = (FOOT - py) / 760;
      let x = px, y = py;
      y -= smirk * Math.exp(-(((px - 507) / 34) ** 2) - ((py - 360) / 26) ** 2);                   // 한쪽 입꼬리와 볼
      // 머리: 타원 안은 통째로 움직이고, 밖으로 갈수록 천천히 풀린다
      const away = Math.hypot((px - HEAD[0]) / HEAD[2], (py - HEAD[1]) / HEAD[3]), own = 1 - smooth((away - 0.95) / 0.75);
      const a = tilt * own, dx = x - NECK[0], dy = y - NECK[1];
      x = NECK[0] + dx * Math.cos(a) - dy * Math.sin(a) + slide * own; y = NECK[1] + dx * Math.sin(a) + dy * Math.cos(a) + typing * own;
      // 어깨와 팔
      const outer = smooth((Math.abs(px - MID) - 110) / 110) * (1 - own) * smooth((high - 0.12) / 0.2);
      y -= outer * shrug * Math.sign(px - MID);
      x += smooth((Math.abs(px - MID) - 150) / 130) * smooth((py - 480) / 260) * (hands - hips * 0.5);
      // 골반: 발은 붙어 있고 배가 가장 많이 나가며, 어깨는 덜 나가 몸이 S자로 휜다
      x += hips * (smooth(high / 0.3) - 1.25 * smooth((high - 0.3) / 0.4)) + (shiver + lean) * smooth(high / 0.5);
      x = MID + (x - MID) * (1 + 0.7 * squash * smooth(high / 0.3)); y = FOOT + (y - FOOT) * (1 - squash);
      position.setXYZ(i, (x - MID) * UNIT, (FOOT - y) * UNIT, 0);
    }
    position.needsUpdate = true;
    // 늘 반쯤 감은 눈(리듬 탈 때만). 목을 밀 때는 더 지그시, 윙크는 한쪽만 천천히
    const b = ((beat % 8) + 8) % 8, cool = picture === 'base' ? 0.36 * Math.min(1, dj * 3) + 0.07 * dj * smooth((b - 3.6) / 0.4) * (1 - smooth((b - 5.7) / 0.4)) : 0;
    material.uniforms.lid.value.set(cool && cool - 0.1 * wink, cool && cool + (1 - cool) * wink);
    // 전신 ↔ 얼굴 캠
    const k = smooth(cam), radius = FACE[2] * (1 + 5 * (1 - k) ** 2);
    material.uniforms.clip.value.z = k > 0 ? radius : 99;
    home.set(at * small, hop * small, 0);
    stage.position.lerpVectors(home, camSpot, k);
    stage.scale.setScalar(small + (camScale - small) * k);
    for (const m of [disc, rim]) { m.visible = k > 0; m.scale.setScalar(radius); m.material.opacity = smooth(k * 2.5); }
    shadow.material.opacity = 1 - smooth(k * 3); shadow.position.x = 0;
  }
  return { place, BEAT };
}
