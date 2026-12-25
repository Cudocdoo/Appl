// 디제잉하는 나무늘보. 모든 편의 처음과 마지막에 나온다.
// 사용자가 준 포즈 그림(dj/)을 믹서 받침에 맞춰 오려 두었다. 박자에 맞춰 포즈를 바꿔 끼우고, 믹서는 두고 몸만 고무판처럼 휜다.
import * as THREE from 'three';
import { spring, pose as keyed } from '/videos/sloth/sloth.js';

const W = 720, H = 600, BASE = 590, DECK = 455, GRID = 72;   // 그림의 크기, 믹서 바닥과 윗면의 높이
// 포즈마다 머리의 가운데 [가로, 세로]
export const DJ = { scratch: [358, 189], groove: [342, 189], hype: [358, 189], mix: [372, 215], drop: [352, 205], mic: [366, 183], double: [391, 220], cue: [370, 215] };
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const SWAY = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 1], [5, -1], [6, 1], [7, -1]];

// percent: 믹서의 폭이 화면 폭에서 차지하는 비율
export async function createDJ({ scene, camera, tl, targetY, percent = 0.24 }) {
  const maps = Object.fromEntries(await Promise.all(Object.keys(DJ).map(async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth/dj/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return [name, map];
  })));
  const far = camera.position.distanceTo(new THREE.Vector3(0, targetY, 0));
  const UNIT = ((2 * far * Math.tan((camera.fov * Math.PI) / 360)) / tl.height) * ((tl.width * percent) / 630);
  const geometry = new THREE.PlaneGeometry(1, 1, GRID, GRID), uv = geometry.attributes.uv, position = geometry.attributes.position;
  const material = new THREE.MeshBasicMaterial({ map: maps.scratch, transparent: true, depthWrite: false, toneMapped: false });
  const card = new THREE.Mesh(geometry, material);
  card.frustumCulled = false; card.renderOrder = 5;
  const group = new THREE.Group();
  group.quaternion.copy(camera.quaternion);
  group.add(card); scene.add(group);

  // set: [[박자, 포즈], ...] 박자에 맞춰 갈아 끼울 순서. beat: 지금 박자, span: 되풀이되는 길이
  function place({ set, beat, span = 8, energy = 1, scale = 1, x = 0, y = 0, frames = 16 }) {
    const b = (((beat + 0.5 / frames) % span) + span) % span;          // 바꾸는 순간은 프레임과 프레임 사이에 둔다
    const now = set.filter(([at]) => at <= b).at(-1) ?? set.at(-1), name = now[1], head = DJ[name];
    material.map = maps[name];
    const pop = spring((b - now[0] - 0.5 / frames) * frames, 0.05);
    const tilt = 0.12 * energy * keyed(SWAY, beat, 0.6), slide = 15 * energy * keyed(SWAY, beat + 0.1, 0.7);
    const nod = energy * (0.5 + 0.5 * Math.cos(2 * Math.PI * beat));   // 정박마다 고개를 끄덕
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * W, py = (1 - uv.getY(i)) * H, up = smooth((DECK - py) / 230);   // 믹서에 닿은 손은 그대로, 위로 갈수록 많이
      const own = 1 - smooth((Math.hypot((px - head[0]) / 185, (py - head[1]) / 165) - 0.95) / 0.8);
      const neck = [head[0], head[1] + 130], a = tilt * own, dx = px - neck[0], dy = py - neck[1];
      let X = neck[0] + dx * Math.cos(a) - dy * Math.sin(a), Y = neck[1] + dx * Math.sin(a) + dy * Math.cos(a);
      X += slide * up; Y += 13 * nod * up;
      Y = DECK + (Y - DECK) * (1 - (Y < DECK ? pop : 0));
      position.setXYZ(i, (X - W / 2) * UNIT, (BASE - Y) * UNIT, 0);
    }
    position.needsUpdate = true;
    group.scale.setScalar(Math.max(scale, 1e-4)); group.visible = scale > 0.001;
    group.position.set(x, y, 0);
  }
  return { place, group };
}
