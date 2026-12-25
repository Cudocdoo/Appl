// 고개 까딱 시험: 사용자가 준 그림을 오려 고무판처럼 휜다. 자른 자리가 없어서 목의 털이 끊기지 않는다.
import * as THREE from 'three';

export const look = { targetY: 1.5, floor: false, samples: 16 };

const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const SIZE = 1024, WIDE = 2.4, UNIT = WIDE / 614;    // 그림의 크기, 나무늘보의 폭(화면 폭이 6), 1픽셀의 길이
const FOOT = 888, MID = 512;                         // 발바닥의 높이와 몸 가운데 (그림의 픽셀)
const NECK = [505, 445], HEAD = [505, 305, 198, 172]; // 고개가 도는 축, 머리 타원
const GRID = 96;

export async function createScene({ scene, camera, tl }) {
  const N = tl.totalFrames, BEAT = tl.framesPerBeat, BEATS = N / BEAT;
  const [open, closed] = await Promise.all(['open', 'closed'].map(async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth-bob/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return map;
  }));

  const geometry = new THREE.PlaneGeometry(1, 1, GRID, GRID), uv = geometry.attributes.uv, position = geometry.attributes.position;
  const material = new THREE.ShaderMaterial({
    uniforms: { open: { value: open }, closed: { value: closed }, lid: { value: new THREE.Vector2() } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // 눈꺼풀: lid 높이까지는 감은 그림, 그 아래는 뜬 그림
    fragmentShader: `uniform sampler2D open; uniform sampler2D closed; uniform vec2 lid; varying vec2 vUv;
      void main(){ float y = (1. - vUv.y) * ${SIZE}.; float edge = mix(278., 348., vUv.x < 0.455 ? lid.x : lid.y); // 왼눈, 오른눈 따로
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

  // 박자마다의 자세 [박자, 값]. 다음 자세로는 박자 직전 0.55박 동안만 휙 가고, 나머지는 능청스럽게 머문다
  const pose = (keys, beat, move = 0.55) => {
    const b = ((beat % BEATS) + BEATS) % BEATS;
    const i = keys.findIndex(([at]) => at > b), next = i < 0 ? [BEATS, keys[0][1]] : keys[i], from = keys.at(i < 0 ? -1 : i - 1);
    const go = Math.min(move, next[0] - from[0]);
    return from[1] + (next[1] - from[1]) * smooth((b - next[0] + go) / go);
  };
  const TILT = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 0], [6, -1.35], [7.25, -1.35], [7.5, -0.4]];   // 고개 기울기
  const SLIDE = [[0, 0], [3.5, 0], [4, 1], [4.5, -1], [5, 1], [5.5, -1], [6, 0.35], [7.5, 0]];       // 목만 옆으로 밀기
  const HIPS = [[0, -1], [1, 1], [2, -1], [3, 1], [4, -0.35], [5, 0.35], [6, 1.1], [7.25, 1.1]];     // 골반
  const WINK = tl.story.blink;

  function update(frame) {
    const f = ((frame % N) + N) % N, beat = f / BEAT;
    const tilt = 0.185 * pose(TILT, beat), slide = 34 * pose(SLIDE, beat, 0.4);
    const hips = 30 * pose(HIPS, beat + 0.14, 0.75), hands = 16 * pose(HIPS, beat - 0.2, 0.8);       // 골반이 먼저, 손끝이 나중에
    const wink = smooth((f - WINK) / 7) * (1 - smooth((f - WINK - 13) / 8));
    const dip = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat), squash = 0.034 * (dip - 0.5) * (1 - 0.7 * wink); // 정박마다 무릎을 굽힌다
    const smirk = 5 + 11 * smooth((f - WINK + 6) / 8) * (1 - smooth((f - WINK - 16) / 8));
    const shrug = 13 * Math.sin(Math.PI * beat) * (1 - wink);                                          // 엇박에 어깨를 번갈아 으쓱
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * SIZE, py = (1 - uv.getY(i)) * SIZE, up = (FOOT - py) / 740;
      let x = px, y = py;
      // 한쪽 입꼬리와 볼을 올린다
      y -= smirk * Math.exp(-(((px - 507) / 34) ** 2) - ((py - 360) / 26) ** 2);
      // 머리: 타원 안은 통째로 움직이고, 밖으로 갈수록 천천히 풀린다
      const far = Math.hypot((px - HEAD[0]) / HEAD[2], (py - HEAD[1]) / HEAD[3]), own = 1 - smooth((far - 0.95) / 0.75);
      const a = tilt * own, dx = x - NECK[0], dy = y - NECK[1];
      x = NECK[0] + dx * Math.cos(a) - dy * Math.sin(a) + slide * own; y = NECK[1] + dx * Math.sin(a) + dy * Math.cos(a);
      // 어깨와 팔
      const outer = smooth((Math.abs(px - 505) - 110) / 110) * (1 - own) * smooth((up - 0.12) / 0.2);
      y -= outer * shrug * Math.sign(px - 505);
      x += smooth((Math.abs(px - 505) - 150) / 130) * smooth((py - 480) / 260) * (hands - hips * 0.5);
      // 골반: 발은 붙어 있고 배가 가장 많이 나가며, 어깨는 덜 나가 몸이 S자로 휜다
      x += hips * (smooth(up / 0.3) - 1.25 * smooth((up - 0.3) / 0.4));
      x = MID + (x - MID) * (1 + 0.7 * squash * smooth(up / 0.3)); y = FOOT + (y - FOOT) * (1 - squash);
      position.setXYZ(i, (x - MID) * UNIT, (FOOT - y) * UNIT, 0);
    }
    position.needsUpdate = true;
    // 늘 반쯤 감은 눈. 목을 밀 때는 더 지그시, 윙크는 한쪽만 천천히
    const cool = 0.36 + 0.07 * smooth((beat - 3.6) / 0.4) * (1 - smooth((beat - 5.7) / 0.4));
    material.uniforms.lid.value.set(cool - 0.1 * wink, cool + (1 - cool) * wink);
  }
  return { update };
}
