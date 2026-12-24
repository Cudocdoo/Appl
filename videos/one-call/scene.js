// "전화 한 통": 전화기 위로 앱과 설명서가 쌓여 휘청이다가, 벨이 울리는 순간 모두 튕겨 나간다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const look = { targetY: 1.15, captionTop: 1360, shadowOpacity: 0.36, environment: 'studio', samples: 32 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

const TOP = 0.87;   // 수화기 윗면의 높이. 짐은 여기부터 쌓인다
const CENTER = 0.05; // 왼쪽으로 나온 줄까지 합쳐 가운데에 오게 하는 만큼
const YAW = -0.3;   // 전화기가 살짝 돌아선 각도
const INK = '#8b8e94';

const plastic = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25, ...extra });
const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
function put(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 5, r);
// 종이에 그린 그림을 물체 앞면에 붙인다
function printed(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * 640); c.height = Math.round(h * 640);
  const pen = c.getContext('2d');
  pen.textAlign = 'center'; pen.textBaseline = 'middle';
  draw(pen, c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.8, transparent: true }));
  m.receiveShadow = true;
  return m;
}

// ── 전화기 ──
function createPhone(color) {
  const green = plastic(color), dark = plastic(new THREE.Color(color).multiplyScalar(0.5)), white = plastic('#fbfbf9');
  const phone = new THREE.Group();

  // 옆모습을 그려 옆으로 쭉 뽑은 몸통. 위로 갈수록 좁아진다
  const side = new THREE.Shape([[-0.44, 0.05], [0.44, 0.05], [0.44, 0.13], [-0.1, 0.5], [-0.44, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  const shell = new THREE.ExtrudeGeometry(side, { depth: 0.94, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 8 });
  shell.translate(0, 0, -0.47).rotateY(-Math.PI / 2);
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.3 * clamp(p.getY(i) / 0.55)));
  shell.computeVertexNormals();
  put(phone, shell, green);

  // 비스듬한 앞면의 숫자판
  const pad = new THREE.Group();
  const slope = Math.atan2(0.37, 0.54);
  pad.position.set(0, 0.315 + 0.05 * Math.cos(slope), 0.17 + 0.05 * Math.sin(slope));
  pad.rotation.x = slope;
  phone.add(pad);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    put(pad, box(0.145, 0.05, 0.088, 0.022), white, (c - 1) * 0.185, 0.018, (r - 1.5) * 0.122);

  // 수화기를 받치는 두 받침
  for (const x of [-0.27, 0.27]) put(phone, box(0.13, 0.14, 0.34, 0.04), dark, x, 0.59, -0.26);

  // 수화기: 손잡이와 양 끝의 둥근 머리
  const handset = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([[-0.5, -0.02], [-0.36, 0.055], [0, 0.085], [0.36, 0.055], [0.5, -0.02]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  put(handset, new THREE.TubeGeometry(curve, 48, 0.088, 20), green);
  const cup = new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, 0.12], [0.09, 0.11], [0.15, 0.05], [0.172, -0.05], [0.165, -0.11]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24), 40);
  for (const x of [-0.5, 0.5]) {
    put(handset, cup, green, x, -0.02, 0);
    put(handset, new THREE.CylinderGeometry(0.163, 0.15, 0.035, 40), dark, x, -0.14, 0);
  }
  phone.add(handset);

  // 꼬불꼬불한 줄. 수화기가 움직이면 따라 늘어난다
  const cord = put(phone, new THREE.BufferGeometry(), dark);
  const end = new THREE.Vector3();
  let was = '';
  function stretch() {
    handset.updateMatrix();
    end.set(-0.62, -0.08, 0).applyMatrix4(handset.matrix);
    const key = end.toArray().map((v) => v.toFixed(4)).join();
    if (key === was) return;
    was = key;
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.5, 0.12, 0.05), new THREE.Vector3(-0.68, 0.07, 0.12),
      new THREE.Vector3(-0.8, mix(0.1, end.y, 0.35), 0.06), new THREE.Vector3(end.x - 0.1, end.y - 0.12, end.z + 0.06), end.clone()]);
    const TURNS = 17, points = [];
    const spot = new THREE.Vector3(), along = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), front = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i <= 272; i++) {
      const t = i / 272, a = t * TURNS * 2 * Math.PI, r = 0.036 * smooth(t * 12) * smooth((1 - t) * 12);
      path.getPoint(t, spot); path.getTangent(t, along);
      u.crossVectors(along, front).normalize(); v.crossVectors(along, u);
      points.push(spot.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(v, r * Math.sin(a)));
    }
    cord.geometry.dispose();
    cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 408, 0.0125, 6);
  }
  return { phone, handset, stretch };
}

// ── 짐: 앱과 설명서 ──
const GLYPHS = [
  (p) => { p.beginPath(); p.arc(0, 0, 0.23, 0, 7); p.lineWidth = 0.09; p.stroke(); },
  (p) => { for (let i = 0; i < 3; i++) p.fillRect(-0.25 + i * 0.19, 0.24, 0.12, -[0.2, 0.34, 0.48][i]); },
  (p) => { p.beginPath(); p.moveTo(-0.17, -0.24); p.lineTo(0.27, 0); p.lineTo(-0.17, 0.24); p.fill(); },
  (p) => { for (const x of [-0.14, 0.14]) for (const y of [-0.14, 0.14]) p.fillRect(x - 0.1, y - 0.1, 0.2, 0.2); },
  (p) => { p.lineWidth = 0.1; p.lineCap = 'round'; p.beginPath(); p.moveTo(-0.22, 0); p.lineTo(0.22, 0); p.moveTo(0, -0.22); p.lineTo(0, 0.22); p.stroke(); },
];
const APP = 0.54;
function createApp(i) {
  const g = new THREE.Group();
  put(g, box(APP, APP, 0.2, 0.09), plastic(['#e3e5e8', '#d3d6da', '#ebecee'][i % 3]));
  const face = printed(APP * 0.8, APP * 0.8, (p, w) => { p.translate(w / 2, w / 2); p.scale(w, w); p.fillStyle = p.strokeStyle = INK; GLYPHS[i % 5](p); });
  face.position.z = 0.102;
  g.add(face);
  return g;
}
const THICK = 0.21;
function createBook(i) {
  const g = new THREE.Group();
  const w = [1.12, 0.98, 1.16, 0.94, 1.06][i % 5], cover = matte(['#b9bdc3', '#cdd0d4', '#a9adb4'][i % 3]);
  put(g, box(w - 0.04, THICK - 0.05, 0.68, 0.01), matte('#f6f5f1'), 0, 0, -0.02);
  for (const y of [-1, 1]) put(g, box(w, 0.03, 0.74, 0.012), cover, 0, y * (THICK / 2 - 0.015), 0);
  put(g, box(w, THICK, 0.04, 0.015), cover, 0, 0, 0.36);
  const title = printed(w * 0.8, THICK * 0.8, (p, W, H) => { p.fillStyle = '#5c6067'; p.font = `600 ${H * 0.82}px Pretendard`; p.fillText('사용 설명서', W / 2, H * 0.54); });
  title.position.z = 0.382;
  g.add(title);
  return g;
}
const book = (n) => TOP + 0.03 + APP * 2.96 + THICK * (n + 0.5);
// [종류, x, y, z, 기울기, 돌아선 각도]. 뒤의 여섯은 전화기 앞과 옆을 가린다
const LOAD = [
  ['app', -0.29, TOP + APP / 2, -0.14, 0.03, 0.12], ['app', 0.29, TOP + APP / 2, -0.12, -0.03, -0.08],
  ['app', -0.25, TOP + APP * 1.5, -0.13, 0.04, -0.1], ['app', 0.31, TOP + APP * 1.5, -0.14, -0.04, 0.1], ['app', 0.02, TOP + APP * 2.5, -0.13, 0.03, 0.05],
  ['book', 0.04, book(0), -0.13, 0.02, 0.1], ['book', -0.06, book(1), -0.13, -0.02, -0.14], ['book', 0.05, book(2), -0.13, 0.02, 0.06],
  ['book', -0.05, book(3), -0.13, -0.03, -0.1], ['book', 0.03, book(4), -0.13, 0.02, 0.16],
  ['app', -0.86, APP / 2, 0.42, 0, 0.25], ['app', 0.88, APP / 2, 0.36, 0, -0.25], ['app', -0.31, APP / 2, 0.82, 0, 0.1], ['app', 0.3, APP / 2, 0.84, 0, -0.08],
  ['book', 0.0, APP + THICK / 2, 0.76, 0.01, 0.05], ['app', -0.06, APP * 1.5 + THICK, 0.74, 0.08, -0.1],
];

// ── 전화가 해 주는 일: 기차표와 증명서 ──
const card = (w, h, draw) => {
  const g = new THREE.Group();
  put(g, box(w, h, 0.035, 0.015), matte('#ffffff'), 0, h / 2, 0);
  const face = printed(w, h, draw);
  face.position.set(0, h / 2, 0.019);
  g.add(face);
  return g;
};
const createTicket = (color) => card(0.92, 0.5, (p, w, h) => {
  p.fillStyle = color; p.fillRect(w * 0.02, h * 0.04, w * 0.96, h * 0.27);
  p.fillStyle = '#fff'; p.font = `700 ${h * 0.17}px Pretendard`; p.fillText('기차표', w / 2, h * 0.185);
  p.fillStyle = '#1d1d1f'; p.font = `700 ${h * 0.23}px Pretendard`; p.fillText('서울 → 부산', w / 2, h * 0.55);
  p.fillStyle = '#c9ccd1'; p.fillRect(w * 0.1, h * 0.78, w * 0.5, h * 0.05); p.fillRect(w * 0.68, h * 0.78, w * 0.22, h * 0.05);
});
const createPaper = (color) => card(0.62, 0.84, (p, w, h) => {
  p.strokeStyle = '#c9ccd1'; p.lineWidth = w * 0.014; p.strokeRect(w * 0.06, h * 0.045, w * 0.88, h * 0.91);
  p.fillStyle = '#1d1d1f'; p.font = `700 ${h * 0.135}px Pretendard`; p.fillText('증명서', w / 2, h * 0.2);
  p.fillStyle = '#c9ccd1';
  [0.36, 0.45, 0.54].forEach((y, i) => p.fillRect(w * 0.18, h * y, w * [0.64, 0.64, 0.4][i], h * 0.025));
  p.strokeStyle = color; p.lineWidth = w * 0.035; p.beginPath(); p.arc(w * 0.68, h * 0.76, w * 0.12, 0, 7); p.stroke();
  p.beginPath(); p.moveTo(w * 0.62, h * 0.76); p.lineTo(w * 0.67, h * 0.79); p.lineTo(w * 0.745, h * 0.725); p.stroke();
});

// ── 전화 말고도: 말풍선(메신저)과 TV ──
function createBubble(color) {
  const g = new THREE.Group();
  const s = new THREE.Shape(), W = 0.36, L = 0.16, H = 0.68, R = 0.17;
  s.moveTo(-W + R, L); s.lineTo(-0.12, L); s.lineTo(-0.02, 0.02); s.lineTo(0.12, L); s.lineTo(W - R, L);
  s.absarc(W - R, L + R, R, -Math.PI / 2, 0); s.absarc(W - R, H - R, R, 0, Math.PI / 2);
  s.absarc(-W + R, H - R, R, Math.PI / 2, Math.PI); s.absarc(-W + R, L + R, R, Math.PI, 1.5 * Math.PI);
  put(g, new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 8, curveSegments: 24 }), plastic('#e3e5e8'), 0, 0.01, -0.06);
  for (const x of [-0.17, 0, 0.17]) put(g, new THREE.SphereGeometry(0.055, 24, 16), plastic(color), x, 0.42, 0.1).scale.z = 0.5;
  return g;
}
function createTV(color) {
  const g = new THREE.Group(), body = plastic('#3a3d42');
  put(g, box(0.92, 0.58, 0.09, 0.035), body, 0, 0.44, 0);
  put(g, box(0.1, 0.16, 0.06, 0.02), body, 0, 0.1, -0.01);
  put(g, box(0.42, 0.035, 0.24, 0.015), body, 0, 0.018, 0);
  const screen = printed(0.84, 0.5, (p, w, h) => {
    p.fillStyle = '#f4f6f5'; p.beginPath(); p.roundRect(0, 0, w, h, h * 0.05); p.fill();
    p.fillStyle = color;
    for (const x of [-1, 0, 1]) { p.beginPath(); p.arc(w / 2 + x * h * 0.23, h / 2, h * 0.075, 0, 7); p.fill(); }
  });
  screen.position.set(0, 0.44, 0.047);
  g.add(screen);
  return g;
}

export async function createScene({ scene, camera, tl }) {
  await document.fonts.load('700 50px "Pretendard"', '사용설명서기차표울부산증→');
  await document.fonts.load('600 50px "Pretendard"', '사용설명서톡박이음큐브에닷올전화');
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat, color = tl.object.color;

  const { phone, handset, stretch } = createPhone(color);
  phone.rotation.y = YAW;
  scene.add(phone);
  let apps = 0, books = 0;
  const load = LOAD.map(([kind, x, y, z, roll, yaw], i) => {
    const g = kind === 'app' ? createApp(apps++) : createBook(books++);
    scene.add(g);
    return { g, x, y, z, roll, yaw, land: s.drops[i], tower: i < 10 };
  });
  const gifts = [[createTicket(color), -1.13, 0.12], [createPaper(color), 1.16, -0.12]].map(([g, x, yaw], i) => ({ g, x, yaw, side: i ? 1 : -1, land: s.gifts[i] }));
  const guests = [[createBubble(color), -1.12, 0.14, 'bubble'], [createTV(color), 1.1, -0.14, 'tv']].map(([g, x, yaw, name], i) =>
    ({ g, x, yaw, name, side: i ? 1 : -1, land: s.guests[i], leave: s.guestsLeave[i] }));
  [...gifts, ...guests].forEach(({ g }) => scene.add(g));

  // 벨이 울릴 때 양옆에 퍼지는 소리 표시
  const waves = [-1, 1].flatMap((side) => [0, 1].map((ring) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.2 + 0.17 * ring, 0.022, 10, 40, 1.3), new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.rotation.z = side > 0 ? -0.65 + 0.45 : Math.PI - 0.65 - 0.45;
    scene.add(m);
    return { m, side, ring };
  }));

  // 박자에 "닿도록" 거꾸로 계산해 미리 뛰어오른다
  const hopAt = (f, name) => s.hops.reduce((up, { frame, who, height }) => {
    if (who !== name && who !== 'all') return up;
    const air = height > 0.3 ? 14 : 10, p = (f - frame + air) / air;
    return p > 0 && p < 1 ? Math.max(up, height * 4 * p * (1 - p)) : up;
  }, 0);
  // 부딪힌 뒤 눌렸다가 돌아오는 정도
  const spring = (t, power) => (t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75));

  // 짐 더미의 흔들림. 정적에서 가장 크게 기운 채 멈춘다
  const swayAt = (f) => {
    const t = Math.min(f, s.freeze);
    return 0.17 * clamp((t - s.drops[4]) / (s.freeze - s.drops[4])) ** 1.3 * Math.cos(Math.PI * (t - s.freeze) / BEAT) + 0.02 * smooth((f - s.freeze) / 32);
  };
  const phoneHits = [...s.hops.filter((h) => h.who === 'phone' || h.who === 'all').map((h) => [h.frame, 0.07]), [0, 0.07], [N, 0.07], [s.hangUp, 0.07],
    ...s.drops.slice(0, 10).map((d) => [d, 0.06])];

  // 화면 높이: 물체는 카메라를 따라 부드럽게 옮겨 가고, 자막은 줄이 바뀔 때만 자리를 옮긴다
  const HOME = s.stage.at(-1).level, PIXEL = 180 * Math.cos(13 * Math.PI / 180), eye = camera.position.y;
  const levelAt = (f) => s.stage.reduce((now, { from, to, level }) => mix(now, level, smooth((f - from) / (to - from))), HOME);
  const lineLevel = (f) => s.stage.filter(({ from }) => from <= f).at(-1)?.level ?? HOME;

  const FALL = 13;
  function placeLoad(f, squash) {
    const sway = swayAt(f);
    load.forEach((it, i) => {
      const { g, land, tower } = it, left = land - f, gone = f - s.burst;
      g.visible = left < FALL && gone < 40;
      if (!g.visible) return;
      const h = tower ? it.y - TOP : 0;
      g.position.set(it.x + (tower ? CENTER : 0) + sway * h * (0.75 + 0.12 * h), it.y - (tower ? 0.5 * sway * sway * h + squash * TOP : 0), it.z);
      g.rotation.set(0, it.yaw, it.roll - (tower ? sway : 0));
      if (left > 0) { g.position.y += 6.5 * (1 - (1 - left / FALL) ** 2); g.rotation.z += 0.35 * (random(i, 1) - 0.5) * (left / FALL); }
      g.scale.set(1, 1 - spring(f - land, 0.12), 1);
      if (gone > 0) { // 벨 소리에 사방으로 튕겨 나간다
        const side = tower ? (i % 2 ? 1 : -1) : Math.sign(it.x || 1);
        g.position.x += side * gone * mix(0.13, 0.24, random(i, 2));
        g.position.y += gone * mix(0.08, 0.24, random(i, 3)) - 0.0035 * gone * gone;
        g.position.z += gone * mix(-0.03, 0.05, random(i, 4));
        g.rotation.x += gone * mix(-0.12, 0.12, random(i, 5));
        g.rotation.z -= side * gone * mix(0.05, 0.16, random(i, 6));
      }
    });
  }

  function placePhone(f) {
    const squash = phoneHits.reduce((sum, [hit, power]) => sum + spring(f - hit, power), 0);
    const ring = s.rings.filter((b) => b <= f).at(-1);
    const shake = ring === undefined ? 0 : Math.exp(-(f - ring) / 7) * (f < s.answer + 4 ? 1 : 0);
    const twitch = f >= s.twitch && f < s.twitch + 8 ? Math.sin((f - s.twitch) * 1.6) * Math.exp((s.twitch - f) / 3) : 0;
    phone.position.set(CENTER + 0.03 * shake * Math.sin(f * 2.4) + 0.03 * twitch, hopAt(f, 'phone'), 0);
    // 셋이 설 때는 자리를 내주려고 조금 작아진다
    const size = 1 - 0.14 * smooth((f - s.guests[0] + 12) / 12) * (1 - smooth((f - s.guestsLeave[1]) / 12));
    phone.scale.set(size * (1 + 0.4 * squash), size * (1 - squash), size * (1 + 0.4 * squash));
    phone.rotation.z = 0.05 * shake * Math.sin(f * 2.4 + 1);
    // 무엇이 오나 올려다본다. 첫 앱을 맞고 제자리로
    phone.rotation.x = f < s.drops[0] + 6 ? -0.13 * smooth((f - s.lookUp[0]) / 10) * (1 - smooth((f - s.drops[0]) / 4)) : 0;

    // 수화기: 벨에 들썩이고, 받으면 떠오르고, 끊으면 내려앉는다
    let up = shake * 0.1 * Math.abs(Math.sin((f - (ring ?? 0)) * 0.8)), roll = 0;
    const held = smooth((f - s.answer) / 11) * (f < s.hangUp ? 1 - clamp((f - s.hangUp + 7) / 7) ** 2 : 0);
    const lifted = f < s.lift ? 0 : smooth((f - s.lift) / 10) * (1 - clamp((f - N + 7) / 7) ** 2);
    up += 0.62 * held + 0.55 * lifted + 0.03 * held * Math.sin(((f - s.answer) / BEAT) * Math.PI);
    roll = 0.3 * held + 0.16 * lifted;
    handset.position.set(0, 0.78 - 0.02 + up, -0.26);
    handset.rotation.z = roll;
    stretch();
    return squash;
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    camera.position.y = eye + levelAt(f) / PIXEL;
    placeLoad(f, placePhone(f));

    for (const { g, x, yaw, side, land } of gifts) { // 전화기에서 튀어나와 옆에 선다
      const p = (f - land + 11) / 11, out = (f - s.giftsLeave) / 14;
      g.visible = p > 0 && out < 1;
      if (!g.visible) continue;
      const q = clamp(p);
      g.position.set(x * q + side * 3.6 * clamp(out) ** 2, 0.35 * (1 - q) + 1.5 * 4 * q * (1 - q) * 0.6 + hopAt(f, 'gifts') + 0.5 * clamp(out), mix(-0.1, 0.25, q));
      g.scale.setScalar(mix(0.15, 0.88, smooth(q * 1.4)));
      g.scale.y *= 1 - spring(f - land, 0.12);
      g.rotation.set(-0.06, yaw + side * 3 * (1 - q), side * -0.5 * clamp(out));
    }
    for (const { g, x, yaw, name, side, land, leave } of guests) { // 위에서 내려와 양옆에 선다
      const left = land - f, out = (f - leave) / 15;
      g.visible = left < FALL && out < 1;
      if (!g.visible) continue;
      g.position.set(x + side * 3.4 * clamp(out) ** 2, (left > 0 ? 6.5 * (1 - (1 - left / FALL) ** 2) : 0) + hopAt(f, name) + 0.6 * clamp(out), 0.1);
      g.scale.set(0.84, 0.84 - spring(f - land, 0.12) - s.hops.reduce((sum, h) => sum + (h.who === name || h.who === 'all' ? spring(f - h.frame, 0.07) : 0), 0), 1);
      g.rotation.set(0, yaw, side * -0.4 * clamp(out));
    }
    for (const { m, side, ring } of waves) {
      const b = s.rings.filter((r) => r <= f).at(-1), t = b === undefined || f >= s.answer ? 99 : f - b - ring * 2;
      m.visible = t >= 0 && t < 14;
      if (!m.visible) continue;
      m.position.set(side * (0.66 + 0.012 * t), 0.86, 0);
      m.scale.setScalar(0.8 + 0.4 * (1 - Math.exp(-t / 3)));
      m.material.opacity = 1 - smooth((t - 6) / 8);
    }
    // 높이 뜬 물체의 그림자는 여러 조각으로 흩어지므로 가까이 있을 때만 그린다
    for (const { g } of [...load, ...gifts, ...guests]) { const near = g.position.y < 3.7; g.traverse((o) => { if (o.isMesh) o.castShadow = near && !o.material.map; }); }
  }

  // 마지막 장면의 작은 글씨
  const note = (text, x, y, size, weight, tone) => {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, transform: 'translate(-50%,-50%)', font: `${weight} ${size}px/1 "Pretendard"`, letterSpacing: '-.015em', color: tone, whiteSpace: 'nowrap', opacity: 0 });
    d.textContent = text;
    document.body.append(d);
    return d;
  };
  const [from, to] = s.labels;
  const notes = [
    [s.guests[0], '카카오톡', '톡톡박사', -1.08], [from, '1532-1000', 'SKT 에이닷올', 0], [s.guests[1], 'TV', 'KT 이음큐브', 1.1],
  ].flatMap(([at, big, small, x]) => [[note(big, 540 + x * 190, 1222, 40, 600, '#1d1d1f'), at], [note(small, 540 + x * 190, 1267, 32, 500, '#6e6e73'), at]]);
  notes.push([note('개인이 만든 소개 영상입니다', 540, 1482, 34, 500, '#6e6e73'), from], [note('출처: 정책브리핑, 2026년 12월 기준', 540, 1528, 28, 500, '#6e6e73'), from]);
  notes.forEach(([d]) => { d.style.top = `${parseFloat(d.style.top) + lineLevel(from)}px`; });
  let lines;
  function overlay(frame) {
    if (!lines) { // 공용 자막 줄을 그 줄이 나오는 장면의 높이에 놓는다
      lines = [...document.querySelectorAll('.caption')];
      lines.forEach((line, i) => {
        // 휴대폰에서 잘 읽히도록 이 영상만 글자를 키운다
        const { style } = tl.captions[i];
        line.style.fontSize = `${{ title: 84, sub: 34 }[style] ?? 64}px`;
        if (style === 'sub') line.style.marginTop = '78px';
        // 마지막 줄은 위의 서비스 이름과 붙지 않게 조금 내린다
        line.style.top = `${look.captionTop + (i === lines.length - 1 ? 26 : 0) + lineLevel(tl.captions[i].words[0].frame)}px`;
      });
    }
    const f = ((frame % N) + N) % N;
    notes.forEach(([d, at]) => { d.style.opacity = smooth((f - at + 1) / 6) * (1 - smooth((f - to) / 8)); });
  }
  return { update, overlay };
}
