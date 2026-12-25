// 고개 까딱 시험: 사용자가 준 그림을 오려 고무판처럼 휜다. 자른 자리가 없어서 목의 털이 끊기지 않는다.
import * as THREE from 'three';

export const look = { targetY: 1.5, floor: false, samples: 16 };

const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const SIZE = 1024, WIDE = 2.4, UNIT = WIDE / 614;    // 그림의 크기, 나무늘보의 폭(화면 폭이 6), 1픽셀의 길이
const FOOT = 888, MID = 512;                         // 발바닥의 높이와 몸 가운데 (그림의 픽셀)
const NECK = [505, 445], HEAD = [505, 305, 198, 172]; // 고개가 도는 축, 머리 타원
const GRID = 96;

export async function createScene({ scene, camera, tl }) {
  const N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const [open, closed] = await Promise.all(['open', 'closed'].map(async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth-bob/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return map;
  }));

  const geometry = new THREE.PlaneGeometry(1, 1, GRID, GRID), uv = geometry.attributes.uv, position = geometry.attributes.position;
  const material = new THREE.ShaderMaterial({
    uniforms: { open: { value: open }, closed: { value: closed }, lid: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // 눈꺼풀: lid 높이까지는 감은 그림, 그 아래는 뜬 그림
    fragmentShader: `uniform sampler2D open; uniform sampler2D closed; uniform float lid; varying vec2 vUv;
      void main(){ float y = (1. - vUv.y) * ${SIZE}.; float edge = mix(278., 348., lid);
        gl_FragColor = mix(texture2D(open, vUv), texture2D(closed, vUv), 1. - smoothstep(edge - 2., edge + 2., y)); }`,
  });
  const card = new THREE.Mesh(geometry, material);
  card.frustumCulled = false; card.renderOrder = 1;

  // 바닥 그림자: 발밑은 진하고 멀어질수록 옅다
  const paint = document.createElement('canvas'); paint.width = 512; paint.height = 128;
  const pen = paint.getContext('2d');
  pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(256, 256, 0, 256, 256, 256);
  glow.addColorStop(0, 'rgba(60,50,40,0.42)'); glow.addColorStop(0.45, 'rgba(60,50,40,0.2)'); glow.addColorStop(1, 'rgba(60,50,40,0)');
  pen.fillStyle = glow; pen.fillRect(0, 0, 512, 512);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.42), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paint), transparent: true, depthWrite: false }));
  shadow.position.y = 0.02;

  const stage = new THREE.Group();
  stage.quaternion.copy(camera.quaternion);          // 그림은 언제나 카메라를 똑바로 본다
  stage.add(shadow, card); scene.add(stage);

  function update(frame) {
    const f = ((frame % N) + N) % N;
    const side = Math.tanh(1.6 * Math.cos((Math.PI * f) / BEAT)) / Math.tanh(1.6);   // 정박마다 좌우 끝에 닿고 잠깐 머문다
    const down = 0.5 + 0.5 * Math.cos((2 * Math.PI * f) / BEAT);                     // 정박마다 몸이 눌린다
    const tilt = 0.17 * side, squash = 0.024 * (down - 0.5), sway = 13 * side;
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * SIZE, py = (1 - uv.getY(i)) * SIZE;
      let x = px, y = py;
      // 머리: 타원 안은 통째로 돌고, 밖으로 갈수록 천천히 풀린다
      const far = Math.hypot((px - HEAD[0]) / HEAD[2], (py - HEAD[1]) / HEAD[3]);
      const a = tilt * (1 - smooth((far - 0.95) / 0.75)), dx = x - NECK[0], dy = y - NECK[1];
      x = NECK[0] + dx * Math.cos(a) - dy * Math.sin(a); y = NECK[1] + dx * Math.sin(a) + dy * Math.cos(a);
      // 팔: 몸이 흔들릴 때 손끝이 조금 늦게 따라온다
      const arm = smooth((Math.abs(px - 505) - 150) / 130) * smooth((py - 480) / 260);
      x += arm * 9 * Math.cos((Math.PI * (f - 4)) / BEAT);
      // 몸: 발은 붙어 있고 위로 갈수록 머리 반대쪽으로 실린다. 눌리면 옆으로 퍼진다
      const up = (FOOT - py) / 740;
      x -= sway * smooth(up / 0.75) * (1 - 0.6 * smooth((up - 0.6) / 0.4));
      x = MID + (x - MID) * (1 + 0.6 * squash * smooth(up / 0.3)); y = FOOT + (y - FOOT) * (1 - squash);
      position.setXYZ(i, (x - MID) * UNIT, (FOOT - y) * UNIT, 0);
    }
    position.needsUpdate = true;
    const b = f - tl.story.blink;                    // 나무늘보답게 천천히 감았다 뜬다
    material.uniforms.lid.value = smooth(b / 9) * (1 - smooth((b - 14) / 10));
  }
  return { update };
}
