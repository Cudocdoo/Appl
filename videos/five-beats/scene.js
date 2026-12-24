// "다섯 박자": 페트병이 비우고, 헹구고, 떼고, 누르고, 닫는다. 천천히 한 번, 제 속도로 한 번, 다 함께 한 번.
import * as THREE from 'three';
import { createBottles } from '/web/bottle.js';

export const look = { targetY: 1.0, captionTop: 1260, floor: false, environment: 'studio', samples: 40 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const MINT = '#c9ebe0';
const INK = '#12403a';
const ROWS = 13;
const BIN = 2.05; // 수거함의 자리

const style = document.createElement('style');
style.textContent = `
.pretendard .caption{ color:${INK} }
.pretendard .caption.beat{ font-size:104px; font-weight:700; letter-spacing:-.045em }
.pretendard .caption.note{ font-size:36px; margin-top:104px; color:${INK} }
.pretendard .caption.basis{ font-size:27px; font-weight:500; letter-spacing:-.01em; margin-top:176px; color:#3d6b64 }`;

function createBin() {
  const bin = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.5, clearcoat: 0.2 });
  const [w, h, d, t] = [1.5, 1.2, 1.1, 0.07];
  const shape = new THREE.Shape();
  const corner = (s, W, D, r) => {
    s.moveTo(-W + r, -D); s.lineTo(W - r, -D); s.quadraticCurveTo(W, -D, W, -D + r); s.lineTo(W, D - r); s.quadraticCurveTo(W, D, W - r, D);
    s.lineTo(-W + r, D); s.quadraticCurveTo(-W, D, -W, D - r); s.lineTo(-W, -D + r); s.quadraticCurveTo(-W, -D, -W + r, -D);
  };
  corner(shape, w / 2, d / 2, 0.16);
  const hole = new THREE.Path();
  corner(hole, w / 2 - t, d / 2 - t, 0.11);
  shape.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 10 }), paint);
  wall.rotation.x = -Math.PI / 2;
  wall.position.y = 0.02;
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.05, d - 0.1), new THREE.MeshStandardMaterial({ color: '#5f8f86', roughness: 1 }));
  bottom.position.y = 0.05;
  const canvas = Object.assign(document.createElement('canvas'), { width: 768, height: 256 });
  const c = canvas.getContext('2d');
  c.fillStyle = INK; c.font = '700 132px Pretendard'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('투명 페트', 384, 134);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), new THREE.MeshBasicMaterial({ map, transparent: true }));
  sign.position.set(0, 0.62, d / 2 + 0.02);
  for (const m of [wall, bottom]) { m.castShadow = true; m.receiveShadow = true; }
  bin.add(wall, bottom, sign);
  return bin;
}

export async function createScene({ scene, camera, tl }) {
  document.head.append(style);
  await document.fonts.load('700 132px Pretendard', '투명 페트');
  const s = tl.story;
  const N = tl.totalFrames;
  const beat = tl.framesPerBeat;
  const land = tl.hits[0].frame;

  scene.background = new THREE.Color(MINT);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34, color: '#0b4a40' }));
  ground.receiveShadow = true;
  ground.renderOrder = 1;
  scene.add(ground);

  const root = new THREE.Group();
  scene.add(root);
  const solo = createBottles({ parent: root, count: 1, color: tl.object.color });
  const bin = createBin();
  root.add(bin);

  // 뒤에서 앞 순서로 놓아야 투명한 병이 바르게 겹친다
  const spots = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0, columns = r % 2 ? 6 : 5; c < columns; c++) { // 5병, 6병 줄을 번갈아 엇갈리게
      const x = (c - (columns - 1) / 2) * 2.6;
      const z = (r - (ROWS - 1) / 2) * 2.9;
      spots.push({ x, z, far: Math.hypot(x, z * 0.6), star: x === 0 && z === 0 });
    }
  const crowd = createBottles({ parent: root, count: spots.length, color: tl.object.color, fine: false });
  const farthest = Math.max(...spots.map((p) => p.far));

  // 카메라 거리와 각도는 처음 자리에서 재어 둔다
  const home = new THREE.Vector3(0, look.targetY, 0);
  const distance = camera.position.distanceTo(home);
  let sun;

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const place = (x, y, z, { squash = 1, turn = 0, size = 1 } = {}) =>
    new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, turn)), V(size / Math.sqrt(squash), size * squash, size / Math.sqrt(squash)));

  // 위에서 떨어져 land에 닿고, 비틀거리다 선다
  const drop = (f, at, fall) => {
    const t = f - at;
    if (t < 0) return place(0, 7 * (1 - (1 + t / fall) ** 2), 0, { squash: 1.04 });
    const squash = 1 - 0.2 * Math.exp(-((t / 2.6) ** 2)) + 0.05 * Math.sin(t * 0.8) * Math.exp(-t / 5);
    return place(0, 0, 0, { squash, turn: 0.13 * Math.sin(t * 0.5) * Math.exp(-t / 11) });
  };
  // 납작해진 병이 수거함으로 뛰어든다. 웅크림 → 포물선 → 쏙
  const leap = (f, from, to, x, z, height = 2.6) => {
    if (f >= to) return null;
    if (f < from) return place(x, 0, z, { squash: 1 - 0.18 * smooth((f - from + 7) / 6) });
    const p = (f - from) / (to - from);
    return place(mix(x, BIN, p), 4 * height * p * (1 - p) - 0.35 * p * p, mix(z, 0, p), { turn: -TURN * smooth(p), squash: 1 + 0.06 * Math.abs(1 - 2 * p), size: mix(1, 0.85, p) });
  };
  const TURN = 2 * Math.PI;
  const FALL = 2.5 * beat; // 첫 화면부터 병이 보이게 천천히 떨어진다

  function soloPlaces(f) {
    if (f >= N - 0.75 * beat) return [drop(f - N, land, FALL)];
    if (f < s.toBin[0] - 8) return [drop(f, land, FALL)];
    if (f < s.toBin[1]) return [leap(f, ...s.toBin, 0, 0)];
    if (f < s.second - 8) return [null];
    if (f < s.leave - 10) return [drop(f, s.second, 8)];
    const t = f - s.leave; // 할 일을 마치고 위로 훌쩍
    if (t > 9) return [null];
    return [t < 0 ? place(0, 0, 0, { squash: 1 - 0.25 * smooth((t + 9) / 8) }) : place(0, 1.05 * t, 0, { squash: 1.1 })];
  }

  function crowdPlaces(f) {
    if (f < s.crowd || f >= s.last[1]) return spots.map(() => null);
    return spots.map(({ x, z, far, star }) => {
      const wait = far / farthest;
      const pop = (f - s.crowd - 6 * wait) / 6;
      if (pop <= 0) return null;
      if (f < s.gather[0] - 8) return place(x, 0, z, { size: smooth(pop) * (1 + 0.12 * Math.sin(Math.PI * clamp(pop / 1.4))) });
      if (star) return leap(f, ...s.last, 0, 0);
      const flight = 15;
      const from = s.gather[0] + (s.gather[1] - s.gather[0] - 8 - flight) * wait;
      return leap(f, from, from + flight, x, z, 3.2);
    });
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;

    // 카메라: 군무 때 물러나며 위에서 내려다본다. 카메라 대신 세상을 줄여도 똑같이 보인다.
    const wide = smooth((f - s.crowd + 2) / 14) * (1 - smooth((f - s.gather[0] - 18) / (s.gather[1] - s.gather[0] - 14)));
    root.scale.setScalar(1 / mix(1, 2.75, wide));
    const pitch = mix(THREE.MathUtils.degToRad(13), THREE.MathUtils.degToRad(42), wide);
    const beside = smooth((f - s.toBin[0] + 14) / 12) * (1 - smooth((f - s.toBin[1] - 2) / 8))
      + smooth((f - s.gather[0] - 18) / 26) * (1 - smooth((f - s.last[1] - 1) / 9));
    const aim = V(0.98 * beside, mix(look.targetY, 0, wide), 0);
    camera.position.set(aim.x, aim.y + distance * Math.sin(pitch), distance * Math.cos(pitch));
    camera.lookAt(aim);
    camera.updateMatrixWorld();

    sun ??= scene.children.find((o) => o.isDirectionalLight);
    if (sun) {
      const reach = mix(4, 7.5, wide);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
      sun.shadow.camera.updateProjectionMatrix();
    }
    root.updateMatrixWorld(true);

    // 새 병은 처음 상태에서 시작한다
    const second = f >= s.toBin[1] && f < N - beat;
    const g = f >= N - beat ? f - N : f;
    solo.group.visible = f < s.crowd || f >= N - beat;
    if (solo.group.visible) solo.update({ f: g, at: second ? s.fast : s.slow, len: second ? beat : 2 * beat, places: soloPlaces(f), flyAway: 1 });
    crowd.group.visible = f >= s.crowd && f < s.last[1];
    if (crowd.group.visible) crowd.update({ f, at: s.dance, len: beat, places: crowdPlaces(f) });

    // 수거함: 오른쪽에서 미끄러져 들어오고, 병을 받으면 통 하고 눌린다
    const slide = (a, b) => 5 * (1 - smooth((f - a) / 11)) + 5 * smooth((f - b) / 10);
    const first = f < s.fast[0];
    bin.visible = first ? f > s.toBin[0] - 14 : f > s.gather[0] - 4 && f < s.last[1] + 12;
    const hit = f - (first ? s.toBin[1] : f < s.last[0] ? 1e9 : s.last[1]);
    const busy = f > s.gather[0] + 14 && f < s.gather[1] - 8 ? 0.05 * Math.sin(f * 1.6) : 0;
    const jolt = (hit > 0 ? 0.16 * Math.sin(hit * 0.75) * Math.exp(-hit / 4) : 0) + busy;
    bin.position.x = first ? BIN + slide(s.toBin[0] - 14, s.toBin[1] + 3) : BIN + 5 * smooth((f - s.last[1] - 2) / 10);
    bin.scale.set(1 + jolt * 0.5, 1 - jolt, 1 + jolt * 0.5);
    if (!first) bin.scale.multiplyScalar(Math.max(0.001, smooth((f - s.gather[0] + 4) / 8)));
  }
  return { update };
}
