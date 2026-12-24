// "이번엔 나에게": 다짐 쪽지로 뒤덮인 인형에게서 쪽지가 모두 날아가고, 패치 한 장이 붙는다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const look = { targetY: 0.95, captionTop: 1290, shadowOpacity: 0.36, environment: 'studio', samples: 32 };

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const plastic = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.3, ...extra });
export const matte = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
export function put(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 5, r);
export function drawing(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const pen = c.getContext('2d');
  pen.textAlign = 'center'; pen.textBaseline = 'middle';
  draw(pen, c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}

// ── 인형: 볼링핀 같은 몸통과 둥근 머리 ──
const BODY = new THREE.SplineCurve([[0.36, 0], [0.45, 0.06], [0.485, 0.3], [0.455, 0.65], [0.37, 0.98], [0.25, 1.2]].map(([r, y]) => new THREE.Vector2(r, y)));
const PROFILE = BODY.getPoints(200);
export const HEAD = { y: 1.5, r: 0.4 };
const radiusAt = (y) => (PROFILE.find((p) => p.y >= y) ?? PROFILE.at(-1)).x;
// 겉면의 한 점과 바깥 방향. y가 몸통보다 높으면 머리 위의 점
export function surface(angle, y, lift) {
  let r, slope;
  if (y > 1.2) { const h = y - HEAD.y; r = Math.sqrt(HEAD.r ** 2 - h * h); slope = Math.asin(h / HEAD.r); }
  else { r = radiusAt(y); slope = Math.atan2(radiusAt(Math.max(0.02, y - 0.03)) - radiusAt(Math.min(1.19, y + 0.03)), 0.06); }
  const n = new THREE.Vector3(Math.sin(angle) * Math.cos(slope), Math.sin(slope), Math.cos(angle) * Math.cos(slope));
  return { at: new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r).addScaledVector(n, lift), turn: new THREE.Euler(-slope, angle, 0, 'YXZ') };
}
export function createDoll() {
  const doll = new THREE.Group(), skin = plastic('#e9e6e1');
  put(doll, new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), ...BODY.getPoints(48)], 64), skin);
  put(doll, new THREE.SphereGeometry(HEAD.r, 48, 32), skin, 0, HEAD.y, 0);
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 0.95, 0);
    put(arm, new THREE.CapsuleGeometry(0.095, 0.4, 8, 24), skin, 0, -0.22, 0);
    doll.add(arm);
    return arm;
  });
  const eyes = [-0.33, 0.33].map((a) => {
    const { at, turn } = surface(a, 1.54, -0.012);
    const eye = put(doll, new THREE.SphereGeometry(0.045, 24, 16), plastic('#26272a'), ...at);
    eye.rotation.copy(turn);
    eye.castShadow = false;
    return eye;
  });
  return { doll, arms, eyes };
}

// ── 다짐 쪽지 ──
const SIZE = 0.4;
const TEXTS = [['운동', '시작!'], ['야식', '끊기'], ['만보', '걷기'], ['헬스', '등록'], ['일찍', '자기'], ['물', '마시기']];
const YELLOWS = ['#f7ecb0', '#f3e5a0', '#faf2c6'];
// [몸을 두른 각도, 높이, 기울기]. 마지막 네 장이 얼굴을 덮는다
const SPOTS = [
  [-0.35, 0.78, 0.12], [0.5, 0.42, -0.1], [-0.55, 0.36, -0.08], [0.45, 0.86, 0.14], [0.0, 0.58, 0.05], [-1.05, 0.62, 0.1],
  [1.1, 0.6, -0.12], [0.02, 0.24, -0.06], [-0.1, 1.0, -0.14], [0.85, 0.3, 0.16], [-0.95, 0.28, 0.14], [0.3, 0.66, -0.18],
  [-0.4, 0.55, 0.2], [0.55, 1.05, -0.06], [-0.85, 1.52, 0.12], [0.8, 1.42, -0.14], [-0.34, 1.6, 0.1], [0.36, 1.5, -0.12],
];
const LAST = SPOTS.length - 1; // 정적에 떨어지는 한 장
function noteShape() { // 몸을 따라 살짝 휘고, 아래쪽은 들뜬다
  const g = new THREE.PlaneGeometry(SIZE, SIZE, 12, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), down = 0.5 - p.getY(i) / SIZE;
    p.setZ(i, -x * x * 0.75 + 0.07 * down ** 2);
  }
  g.computeVertexNormals();
  return g;
}

// ── 패치와 상자. 상자 그림은 실제 상표 그림을 쓰지 않고 새로 그렸다 ──
export const PATCH = 0.2;
export function createPatch(color) {
  const g = new THREE.Group();
  const shape = new THREE.CircleGeometry(PATCH, 64);
  const dome = new THREE.SphereGeometry(PATCH, 64, 24, 0, 2 * Math.PI, 0, Math.PI / 2).rotateX(Math.PI / 2);
  for (const geo of [shape, dome]) { // 납작하게 누르고 몸을 따라 휜다
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.026 * Math.sqrt(clamp(p.getZ(i) / PATCH)) - p.getX(i) ** 2 * 0.95);
    geo.computeVertexNormals();
  }
  put(g, dome, plastic(color, { roughness: 0.42, side: THREE.DoubleSide }));
  put(g, shape, matte('#f3d9d2', { side: THREE.DoubleSide }));
  return g;
}
export const BOX = { w: 0.98, h: 1.36, d: 0.26 };
export function createBox(color) {
  const g = new THREE.Group();
  put(g, box(BOX.w, BOX.h, BOX.d, 0.02), matte('#f4f4f3', { roughness: 0.55 }), 0, BOX.h / 2, 0);
  const map = drawing(BOX.w, BOX.h, 640, (p, w, h) => {
    const r = w * 0.32, y = h * 0.34, glow = p.createRadialGradient(w * 0.4, y - r * 0.4, r * 0.1, w / 2, y, r);
    glow.addColorStop(0, '#ff7a52'); glow.addColorStop(1, color);
    p.fillStyle = glow; p.beginPath(); p.arc(w / 2, y, r, 0, 7); p.fill();
    p.fillStyle = '#1d1d1f'; p.font = `800 ${w * 0.17}px Pretendard`; p.fillText('패칫 슬림잇', w / 2, h * 0.7);
    p.fillStyle = '#6e6e73'; p.font = `600 ${w * 0.085}px Pretendard`; p.fillText('바디케어 패치 14개입', w / 2, h * 0.83);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BOX.w, BOX.h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6 }));
  face.position.set(0, BOX.h / 2, BOX.d / 2 + 0.002);
  face.receiveShadow = true;
  g.add(face);
  return g;
}

// ── 나갈 때(여행 가방), 일할 때(노트북) ──
function createCase() {
  const g = new THREE.Group(), shell = plastic('#c3c7cd'), dark = plastic('#5b5f66');
  put(g, box(0.62, 0.8, 0.3, 0.08), shell, 0, 0.5, 0);
  for (const x of [-0.18, 0, 0.18]) put(g, box(0.035, 0.62, 0.02, 0.009), plastic('#aeb3ba'), x, 0.5, 0.152);
  for (const x of [-0.14, 0.14]) put(g, new THREE.CylinderGeometry(0.016, 0.016, 0.34, 16), dark, x, 1.05, -0.05);
  put(g, box(0.36, 0.055, 0.07, 0.025), dark, 0, 1.22, -0.05);
  for (const x of [-0.22, 0.22]) put(g, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 24).rotateZ(Math.PI / 2), dark, x, 0.055, 0.06);
  return g;
}
function createLaptop() {
  const g = new THREE.Group(), metal = plastic('#c9cdd2');
  put(g, box(0.94, 0.045, 0.6, 0.02), metal, 0, 0.025, 0.12);
  put(g, box(0.8, 0.012, 0.26, 0.005), matte('#5b5f66'), 0, 0.048, 0.06);
  const lid = new THREE.Group();
  lid.position.set(0, 0.045, -0.17); lid.rotation.x = -0.22;
  put(lid, box(0.94, 0.62, 0.035, 0.016), metal, 0, 0.31, 0);
  const map = drawing(0.86, 0.54, 500, (p, w, h) => {
    p.fillStyle = '#f4f5f6'; p.fillRect(0, 0, w, h); p.fillStyle = '#c3c7cd';
    [0.6, 0.72, 0.42].forEach((l, i) => p.fillRect(w * 0.12, h * (0.24 + i * 0.2), w * l, h * 0.08));
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.54), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
  screen.position.set(0, 0.32, 0.019);
  lid.add(screen); g.add(lid);
  return g;
}

export async function createScene({ scene, tl }) {
  await Promise.all([800, 700, 600, 500].map((w) => document.fonts.load(`${w} 50px "Pretendard"`, `${TEXTS.flat().join('')}패칫슬림잇바디케어패치14개입광고`)));
  const s = tl.story, N = tl.totalFrames, color = tl.object.color;

  const { doll, arms, eyes } = createDoll();
  scene.add(doll);
  const shape = noteShape();
  const faces = TEXTS.map(([a, b], i) => drawing(1, 1, 256, (p, w, h) => {
    p.fillStyle = YELLOWS[i % 3]; p.fillRect(0, 0, w, h);
    p.fillStyle = 'rgba(120,100,20,.10)'; p.fillRect(0, 0, w, h * 0.17);
    p.fillStyle = '#4a4636'; p.font = `700 ${w * 0.27}px Pretendard`; p.fillText(a, w / 2, h * 0.42); p.fillText(b, w / 2, h * 0.72);
  }));
  const notes = SPOTS.map(([angle, y, roll], i) => {
    const spot = surface(angle, y, 0.035 + 0.006 * i);
    const g = new THREE.Group();
    put(g, shape, matte('#ffffff', { map: faces[i % 6], side: THREE.DoubleSide }));
    doll.add(g);
    return { g, spot, roll, angle, land: s.notes[i] };
  });
  const patch = createPatch(color), home = surface(0.3, 0.6, 0.012);
  doll.add(patch);
  const pack = createBox(color);
  scene.add(pack);
  const props = [[createCase(), -1.02, 0.3], [createLaptop(), 1.02, -0.3]].map(([g, x, yaw], i) => ({ g, x, yaw, side: i ? 1 : -1, land: s.props[i] }));
  props.forEach(({ g }) => scene.add(g));

  // 박자에 "닿도록" 거꾸로 계산해 미리 뛰어오른다
  const hopAt = (f, name) => s.hops.reduce((up, { frame, who, height }) => {
    if (who !== name && who !== 'all') return up;
    const air = height > 0.6 ? 16 : height > 0.3 ? 14 : 10, p = (f - frame + air) / air;
    return p > 0 && p < 1 ? Math.max(up, height * 4 * p * (1 - p)) : up;
  }, 0);
  // 눌리는 순간을 반 프레임 당겨 프레임과 프레임 사이에 둔다. 한 장 안에서 눌리면 눈이 두 겹으로 찍힌다
  const spring = (since, power) => { const t = since + 0.5; return t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75); };
  const landings = (name) => s.hops.filter((h) => h.who === name || h.who === 'all').map((h) => [h.frame, 0.05 + 0.08 * h.height]);
  const dollHits = [...landings('doll'), [0, 0.114], [s.stick, 0.1], ...s.notes.map((n) => [n, 0.025])];
  const packHits = [...landings('box'), [s.box, 0.1]];
  const squashAt = (hits, f) => hits.reduce((sum, [at, power]) => sum + spring(f - at, power), 0);
  const placeAt = (f) => s.moves.reduce((x, m) => mix(x, m.x, smooth((f - m.from) / (m.to - m.from))), 0);
  const FALL = 13;

  function placeNotes(f) {
    notes.forEach(({ g, spot, roll, angle, land }, i) => {
      const left = land - f, gone = f - s.stick, slip = i === LAST ? f - s.slip + 3 : -1;
      g.visible = left < 9 && gone < 36;
      if (!g.visible) return;
      g.position.copy(spot.at);
      g.rotation.copy(spot.turn);
      g.rotation.z = roll;
      if (left > 0) { // 앞쪽에서 날아와 붙는다
        const p = (left / 9) ** 0.8, side = i % 2 ? 1 : -1;
        g.position.x += side * 2.6 * p; g.position.y += 0.9 * p; g.position.z += 2.2 * p;
        g.rotation.z += side * 1.6 * p; g.rotation.x += 0.9 * p;
      } else g.scale.setScalar(1 + spring(f - land, 0.12));
      if (slip > 0) { // 얼굴의 한 장이 힘없이 미끄러져 바닥에 닿는다
        const p = clamp(slip / 13);
        g.position.set(spot.at.x + 0.12 * Math.sin(p * 5), mix(spot.at.y, 0.075, p ** 1.7), mix(spot.at.z, 0.95, smooth(p * 1.6)));
        g.rotation.set(mix(spot.turn.x, -Math.PI / 2, smooth(p * 1.1)), mix(spot.turn.y, 0, p), roll + 0.7 * p);
      }
      if (gone > 0) { // 한꺼번에 떨어져 날아간다
        const out = Math.sign(angle || 1) * mix(0.12, 0.24, random(i, 2));
        g.position.x += out * gone;
        g.position.y += gone * mix(0.07, 0.2, random(i, 3)) - 0.003 * gone * gone;
        g.position.z += gone * mix(-0.02, 0.05, random(i, 4));
        g.rotation.x += gone * mix(-0.18, 0.18, random(i, 5));
        g.rotation.z -= out * gone * 1.1;
      }
    });
  }

  function placePatch(f) {
    const left = s.stick - f, off = f - s.peel;
    patch.visible = left < 7 && off < 22;
    if (!patch.visible) return;
    patch.position.copy(home.at);
    patch.rotation.copy(home.turn);
    patch.scale.setScalar(1 + spring(f - s.stick, 0.35));
    if (left > 0) { const p = left / 7; patch.position.x += 1.1 * p; patch.position.y += 1.1 * p; patch.position.z += 3.4 * p; patch.rotation.y += 2.6 * p; }
    if (off > 0) { // 떼면 위로 팔랑 올라가 사라진다
      patch.position.x += 0.075 * off; patch.position.y += 0.11 * off; patch.position.z += 0.5 * smooth(off / 8);
      patch.rotation.y += 0.28 * off; patch.rotation.z -= 0.1 * off;
      patch.scale.setScalar(1 - smooth((off - 9) / 12));
    }
  }

  function placeDoll(f) {
    const squash = squashAt(dollHits, f), up = hopAt(f, 'doll');
    const [a, b] = s.spin, turn = f >= a ? 2 * Math.PI * smooth((f - a) / (b - a)) : 0;
    const weary = smooth((f - s.notes[7]) / 80) * (f < s.stick ? 1 : 0);  // 쪽지가 쌓일수록 앞으로 숙인다
    const sway = f < s.freeze || f > s.stick + 60 ? 0.035 * Math.sin((f / (2 * tl.framesPerBeat)) * 2 * Math.PI) : 0;
    const hold = f > s.freeze - 8 && f <= s.freeze ? 1 - smooth((f - s.freeze + 8) / 8) : 1;
    doll.position.set(placeAt(f), up, 0);
    doll.scale.set(1 + 0.45 * squash, 1 - squash, 1 + 0.45 * squash);
    doll.rotation.set(0.07 * weary, turn, sway * hold * (f > s.stick ? smooth((f - s.stick - 60) / 16) : 1) * smooth((N - f) / 16) * smooth(f / 8));
    // 붙는 순간 두 팔이 번쩍 들렸다가 내려온다
    const cheer = f >= s.stick ? smooth((f - s.stick) / 4) * (1 - smooth((f - s.hops[3].frame) / 10)) : 0;
    arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      arm.rotation.z = side * (0.3 + 2.0 * cheer + 1.5 * Math.min(up, 0.8) + 0.25 * weary * -1);
    });
    // 눈: 두 번 깜빡이고, 정적에서 한 번 더
    const blink = [40, s.slip + 7, s.props[0] + 24, s.box + 40].reduce((low, at) => Math.min(low, clamp(Math.abs(f - at) / 3)), 1);
    eyes.forEach((eye) => eye.scale.set(1, Math.max(0.1, blink) * 1.25, 0.6));
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeNotes(f); placePatch(f); placeDoll(f);

    { // 상자
      const left = s.box - f, out = (f - s.boxLeave) / 13, squash = squashAt(packHits, f);
      pack.visible = left < FALL && out < 1;
      pack.position.set(0.72 + 3.6 * clamp(out) ** 2, (left > 0 ? 6 * (1 - (1 - left / FALL) ** 2) : 0) + hopAt(f, 'box') + 0.5 * clamp(out), 0);
      pack.scale.set(1 + 0.3 * squash, 1 - squash, 1);
      pack.rotation.set(0, -0.3 + 0.9 * clamp(left / FALL), -0.4 * clamp(out));
    }
    for (const { g, x, yaw, side, land } of props) { // 옆에서 튀어 들어와 선다
      const p = clamp((f - land + 11) / 11), out = (f - s.propsLeave) / 13;
      g.visible = p > 0 && out < 1;
      g.position.set(x + side * 2.6 * (1 - p) + side * 3.4 * clamp(out) ** 2, 1.5 * 4 * p * (1 - p) * 0.6 + (f > land ? hopAt(f, 'props') : 0) + 0.4 * clamp(out), 0.1);
      const squash = spring(f - land, 0.12) + squashAt(landings('props'), f);
      g.scale.set(0.9, 0.9 * (1 - squash), 0.9);
      g.rotation.set(0, yaw, side * (-0.5 * (1 - p) - 0.4 * clamp(out)));
    }
    for (const g of [pack, ...props.map((p) => p.g)]) { const near = g.position.y < 3.2; g.traverse((o) => { if (o.isMesh) o.castShadow = near && !o.material.map; }); }
  }

  // 광고임을 처음부터 끝까지 알린다
  const mark = document.createElement('div');
  Object.assign(mark.style, { position: 'absolute', left: '540px', top: '330px', transform: 'translate(-50%,-50%)', font: '600 36px/1 "Pretendard"', color: '#6e6e73' });
  mark.textContent = '광고';
  document.body.append(mark);

  let laid = false;
  function overlay() {
    if (laid) return;
    laid = true;
    const PLACE = { 6: [66, -10], 7: [112, 98], 8: [50, 205] }; // 마지막 장면의 세 줄: [글자 크기, 내려오는 만큼]
    document.querySelectorAll('.caption').forEach((line, i) => {
      const { style } = tl.captions[i], [size, down] = PLACE[i] ?? [{ title: 88, sub: 34 }[style] ?? 70, 0];
      line.style.fontSize = `${size}px`;
      line.style.marginTop = style === 'sub' ? '84px' : '0';
      line.style.top = `${look.captionTop + down}px`;
      if (i === 8) line.style.color = color;
    });
  }
  return { update, overlay };
}
