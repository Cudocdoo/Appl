// "볼보는 중국 차일까요, 스웨덴 차일까요?": 같은 차가 유럽 창구와 미국 창구를 지난다. 유럽은 만든 곳을, 미국은 주인까지 묻는다.
//   열쇠 = 주인, 이름표 = 국적, 산호색 동전 = 관세. 산호색은 동전, 판매 금지 구간, 진행자의 헤드폰에만 쓴다.
//   49박 전에는 미국이 주인을 묻는다는 것을, 95박 전에는 폴스타(흰 차)를 보이지 않는다(답이 샌다).
// 차는 앞을 오른쪽 앞(ROAD)으로 두고 서 있고, 차단기는 그 길을 가로막는다. 실제 차의 모양이나 로고는 쓰지 않는다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast, PX } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 0.02, captionTop: 1122, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const ZOOM = 0.92, TEXT = 0.72, SWAY = 0.4, FAR_AWAY = -26;
const MIDDLE = 476;                                    // 안전한 칸(65~888px)의 가운데. x = 0이 여기 온다
const SLOTH_X = -1.3, CAR_X = 0.72;                    // 첫 장면의 진행자와 차
const SPOT = 0.02, BOOTH = -1.42, YAW = -0.6;          // 창구 앞에서 차가 서는 곳, 창구, 차의 방향
const ROAD = [Math.cos(YAW), -Math.sin(YAW)], SIDE = [ROAD[1], -ROAD[0]];   // 차가 가는 방향과 그 옆 방향 (x, z)

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = ((3 / ZOOM) * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), CX = (540 - MIDDLE) * (6 / ZOOM / 1080);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(CX, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(CX, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['stand', 'think', 'shrug', 'hand-up', 'fold', 'point'] });
  await document.fonts.load('800 100px "Pretendard"', '?벨기에중국');

  // ── 움직임 ── at은 늘 닿는 순간이다
  const glide = (f, at, long = 12) => { const c = clamp((f - at + long) / long); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const drop = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;     // 1이면 하늘, 0이면 닿았다
  const pop = (f, at, gone = 1e9) => { const c = clamp((f - at + 7) / 7) - 1; return (1 + 2.4 * c ** 3 + 1.4 * c ** 2) * (1 - smooth((f - gone + 7) / 7)); };
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const between = (f, a, b) => f > a && f < b;
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
  const flat = (w, h, map, parent, x, y, z) => { const m = put(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }), x, y, z); m.castShadow = m.receiveShadow = false; return m; };

  const dark = plastic('#2f353b', { roughness: 0.5 }), steel = plastic('#aeb8c1', { roughness: 0.4, metalness: 0.2 }), pane = plastic('#33414f', { roughness: 0.12 }), white = plastic('#f3f4f5', { roughness: 0.5 }), gold = plastic('#dba63a', { roughness: 0.3 }), wood = matte('#c6a273');
  const teal = '#2c7a5a', navy = '#3a5a86', coral = '#f0654a';

  // ── 차 ── 길이 약 1.3, 원점은 바닥의 가운데, 앞은 +x
  const outline = (pts) => { const p = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const slab = (pts, depth, bevel) => new THREE.ExtrudeGeometry(outline(pts), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5 }).translate(0, 0, -depth / 2);
  const BODY = slab([[-0.58, 0.15], [0.58, 0.15], [0.6, 0.27], [0.53, 0.33], [0.27, 0.37], [-0.58, 0.37], [-0.6, 0.27]], 0.48, 0.035), CABIN = slab([[-0.54, 0.37], [0.27, 0.37], [0.08, 0.6], [-0.48, 0.6]], 0.38, 0.03);
  const GLASS = [[[-0.47, 0.41], [-0.22, 0.41], [-0.22, 0.565], [-0.44, 0.565]], [[-0.17, 0.41], [0.18, 0.41], [0.06, 0.565], [-0.17, 0.565]]].map((p) => slab(p, 0.444, 0.008));
  function createCar(color) {
    const g = group(), tilt = group(g), mat = plastic(color, { roughness: 0.3 }); put(tilt, BODY, mat); put(tilt, CABIN, mat); GLASS.forEach((m) => put(tilt, m, pane));
    const shield = put(tilt, box(0.012, 0.225, 0.34, 0.005), pane, 0.208, 0.487, 0); shield.rotation.z = 0.69;
    for (const z of [-0.19, 0.19]) { put(tilt, box(0.03, 0.05, 0.1, 0.012), white, 0.625, 0.285, z); put(tilt, box(0.02, 0.05, 0.08, 0.01), plastic('#a8483a'), -0.63, 0.3, z); }
    put(tilt, box(0.02, 0.04, 0.2, 0.01), dark, 0.632, 0.215, 0);
    const wheels = []; for (const x of [-0.37, 0.37]) for (const z of [-0.24, 0.24]) { const hub = group(tilt), w = group(hub); hub.position.set(x, 0.125, z); put(w, new THREE.CylinderGeometry(0.125, 0.125, 0.09, 32).rotateX(Math.PI / 2), dark); put(w, new THREE.CylinderGeometry(0.066, 0.066, 0.1, 24).rotateX(Math.PI / 2), steel); put(w, box(0.11, 0.022, 0.104, 0.008), dark); wheels.push([hub, w, x > 0]); }
    const mast = group(tilt); mast.position.set(-0.36, 0.63, 0); put(mast, new THREE.CylinderGeometry(0.008, 0.008, 0.2, 10), dark, 0, 0.1, 0); put(mast, new THREE.SphereGeometry(0.022, 16, 12), dark, 0, 0.2, 0);
    // go: 길을 따라 나아간 거리, lean: 앞이 들리는 각도, steer: 앞바퀴의 방향
    return { g, set({ x = SPOT, y = 0, z = 0, go = 0, yaw = YAW, lean = 0, k = 1, q = 0, steer = 0, aerial = 0 }) {
      size(g, k, q); g.position.set(x + ROAD[0] * go, y, z + ROAD[1] * go); g.rotation.y = yaw; tilt.rotation.z = lean; tilt.position.set(-0.5 * (1 - Math.cos(lean)), 0.5 * Math.sin(lean), 0);
      wheels.forEach(([hub, w, front]) => { w.rotation.z = -go / 0.125; hub.rotation.y = front ? steer : 0; }); mast.visible = aerial > 0.01; mast.scale.set(1, Math.max(aerial, 0.01), 1);
    } };
  }
  const blue = createCar('#4f93c9'), twin = createCar('#4f93c9'), pale = createCar('#d3d8dd');

  // ── 이름표 ── 끈에 매달린 꼬리표. 원점은 끈의 꼭대기이고 그 점을 중심으로 흔들린다
  const note = (text) => drawing(0.62, 0.42, 620, (pen, w, h) => { pen.fillStyle = '#4a3a22'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `800 ${h * (text.length > 2 ? 0.5 : text === '?' ? 0.9 : 0.62)}px "Pretendard"`; pen.fillText(text, w / 2, h * 0.55); });
  const NOTE = { '?': note('?'), 벨기에: note('벨기에'), 중국: note('중국') };
  const tag = group(), leaf = group(tag); put(tag, new THREE.TorusGeometry(0.075, 0.009, 10, 40), matte('#8a7350'), 0, -0.07, 0).scale.y = 1.5; leaf.position.y = -0.2;
  put(leaf, slab([[-0.33, -0.5], [0.33, -0.5], [0.33, -0.1], [0.2, 0.02], [-0.2, 0.02], [-0.33, -0.1]], 0.03, 0.012), matte('#ecd3a0')); put(leaf, new THREE.TorusGeometry(0.035, 0.012, 10, 28), steel, 0, -0.045, 0.03);
  const notes = [0, 1].map((i) => { const m = flat(0.62, 0.42, NOTE['?'], leaf, 0, -0.29, i ? -0.03 : 0.03); if (i) m.rotation.y = Math.PI; return m; });
  function showTag({ x, y, z = 0, from = '?', to = from, turn = 0, swing = 0, k = 1, q = 0 }) { notes[0].material.map = NOTE[from]; notes[1].material.map = NOTE[to]; size(tag, k, q); tag.position.set(x, y, z); tag.rotation.z = swing; leaf.rotation.y = turn * Math.PI; }

  // ── 열쇠 ── 주인. 가로로 길고 원점은 가운데
  function createKey() {
    const g = group(); put(g, new THREE.TorusGeometry(0.13, 0.042, 16, 44), gold, -0.22, 0, 0); put(g, box(0.44, 0.07, 0.06, 0.02), gold, 0.11, 0, 0); for (const [x, h] of [[0.2, 0.12], [0.3, 0.15]]) put(g, box(0.055, h, 0.055, 0.014), gold, x, -h / 2, 0);
    return { set({ x, y, z = 0, k = 1, q = 0, spin = 0, roll = 0 }) { size(g, k, q); g.position.set(x, y, z); g.rotation.set(0, spin, roll); } };
  }
  const key = createKey(), key2 = createKey();

  // ── 창구와 차단기 ── 창구의 원점은 바닥 가운데. 직원은 창구 안에 선다
  function createBooth(color, order) {
    const g = group(), paint = plastic(color, { roughness: 0.4 }); put(g, box(0.98, 0.5, 0.34, 0.03), paint, 0, 0.25, 0.2); put(g, box(1.08, 0.05, 0.46, 0.02), wood, 0, 0.52, 0.2);
    for (const x of [-0.47, 0.47]) put(g, box(0.045, 1.5, 0.045, 0.015), steel, x, 0.75, -0.2);
    const roof = group(g); roof.position.set(0, 1.5, 0.02); roof.rotation.x = 0.28; for (let i = 0; i < 6; i++) put(roof, box(0.187, 0.05, 0.62, 0.018), i % 2 ? white : paint, -0.465 + i * 0.186, 0, 0);
    const officer = cast.actor(order), cap = group(officer.body); const crown = put(cap, new THREE.CylinderGeometry(0.4, 0.35, 0.15, 48), paint, 0, 0.13, 0); crown.scale.z = 0.42; const band = put(cap, new THREE.CylinderGeometry(0.352, 0.36, 0.07, 48), dark, 0, 0.03, 0); band.scale.z = 0.44; const brim = put(cap, new THREE.SphereGeometry(0.27, 40, 16), dark, 0, -0.02, 0.15); brim.scale.set(1, 0.09, 0.55); brim.rotation.x = 0.35; put(cap, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24).rotateX(Math.PI / 2), gold, 0, 0.13, 0.17);
    return function set({ x = BOOTH, y = 0, z = 0, k = 1, q = 0, pose = 'stand', flip = false, hop = 0, head = 0 }) {
      size(g, k, q); g.position.set(x, y, z); officer.place({ pose, flip, x, y: y + hop + 0.16, z: z - 0.05, scale: 0.72 * k, squash: q, head, shadowK: 0 });
      const [px, py] = officer.at(505, 226); cap.position.set(px + head * PX, py, 0.02);
    };
  }
  const europe = createBooth(teal, 20), america = createBooth(navy, 24);
  const gate = group(), pole = group(gate), arm = group(pole); put(gate, box(0.17, 0.62, 0.17, 0.03), dark, 0, 0.31, 0); put(gate, box(0.28, 0.04, 0.28, 0.012), steel, 0, 0.02, 0); pole.position.y = 0.5; pole.rotation.y = -(Math.PI - Math.atan2(SIDE[1] * -1, SIDE[0]));
  for (let i = 0; i < 7; i++) put(arm, box(0.19, 0.085, 0.05, 0.012), i % 2 ? white : dark, 0.14 + i * 0.187, 0, 0); put(arm, box(0.24, 0.17, 0.1, 0.03), steel, -0.12, 0, 0);
  // up: 0이면 길을 막고 1이면 열렸다
  function showGate({ x = SPOT, y = 0, z = 0, up = 0, k = 1, q = 0, shake = 0 }) { size(gate, k, q); gate.position.set(x + ROAD[0] * 0.98 + SIDE[0] * 0.62, y, z + ROAD[1] * 0.98 + SIDE[1] * 0.62); arm.rotation.z = 1.35 * up + shake; }

  // ── 지분 눈금판 ── 반지름 0.66, 원점은 바늘의 축
  const dial = group(), turnOf = (p) => Math.PI * (1 - p / 100), ringPart = (a, b, color, r0 = 0.5, r1 = 0.66) => { const p = new THREE.Shape(), A = turnOf(a), B = turnOf(b); p.absarc(0, 0, r1, A, B, true); p.absarc(0, 0, r0, B, A, false); p.closePath(); return put(dial, new THREE.ExtrudeGeometry(p, { depth: 0.05, bevelEnabled: false, curveSegments: 48 }), typeof color === 'string' ? plastic(color, { roughness: 0.4 }) : color); };
  ringPart(0, 100, '#d9dee3'); const banned = ringPart(25, 100, coral, 0.495, 0.668); banned.position.z = 0.008; const line = group(dial); line.rotation.z = turnOf(25); put(line, box(0.27, 0.03, 0.09, 0.01), dark, 0.6, 0, 0.03);
  const hand = group(dial); put(hand, box(0.5, 0.035, 0.03, 0.012), dark, 0.25, 0, 0.08); put(hand, new THREE.CylinderGeometry(0.07, 0.07, 0.08, 32).rotateX(Math.PI / 2), dark, 0, 0, 0.07);

  // ── 돋보기, 심사대, 서류, 조종기, 허가서와 도장 ──
  const lens = group(); put(lens, new THREE.TorusGeometry(0.2, 0.032, 16, 48), dark); const lensGlass = put(lens, new THREE.CircleGeometry(0.19, 40), new THREE.MeshBasicMaterial({ color: '#cfe6f5', transparent: true, opacity: 0.35, toneMapped: false })); lensGlass.castShadow = lensGlass.receiveShadow = false; const grip = put(lens, box(0.3, 0.065, 0.06, 0.025), wood, -0.26, -0.26, 0); grip.rotation.z = Math.PI / 4;
  const plate = group(); put(plate, new THREE.CylinderGeometry(0.86, 0.9, 0.12, 72), plastic('#b9c4cd', { roughness: 0.5 }), 0, 0.06, 0);
  const paperMap = (rows, seal) => drawing(0.6, 0.76, 520, (pen, w, h) => { pen.fillStyle = '#c3cad1'; for (let i = 0; i < rows; i++) pen.fillRect(w * 0.16, h * (0.16 + i * 0.1), w * (i % 3 === 2 ? 0.42 : 0.68), h * 0.03); if (seal) { pen.strokeStyle = teal; pen.lineWidth = w * 0.045; pen.lineCap = 'round'; pen.beginPath(); pen.arc(w * 0.62, h * 0.7, w * 0.2, 0, 7); pen.stroke(); pen.beginPath(); pen.moveTo(w * 0.52, h * 0.7); pen.lineTo(w * 0.6, h * 0.76); pen.lineTo(w * 0.73, h * 0.63); pen.stroke(); } });
  const LINES = paperMap(4), SEALED = paperMap(4, true), EMPTY = drawing(0.6, 0.76, 520, (pen, w, h) => { pen.fillStyle = '#8a929a'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `800 ${h * 0.5}px "Pretendard"`; pen.fillText('?', w / 2, h * 0.53); }), paper = matte('#fbf7ee'), rim = matte('#d8d2c4');
  const permit = group(); put(permit, box(0.64, 0.8, 0.016, 0.006), rim); put(permit, box(0.6, 0.76, 0.025, 0.01), paper); const permitFace = [flat(0.6, 0.76, LINES, permit, 0, 0, 0.016), flat(0.6, 0.76, EMPTY, permit, 0, 0, -0.021)]; permitFace[1].rotation.y = Math.PI;
  const stamp = group(); put(stamp, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 40).rotateX(Math.PI / 2), plastic(teal), 0, 0, 0.04); put(stamp, new THREE.CylinderGeometry(0.05, 0.085, 0.24, 32).rotateX(Math.PI / 2), wood, 0, 0, 0.2); put(stamp, new THREE.SphereGeometry(0.095, 32, 24), wood, 0, 0, 0.36);
  const sheets = Array.from({ length: 5 }, () => { const g = group(); put(g, box(0.27, 0.34, 0.014, 0.006), matte('#8fb9d6'), 0, 0, -0.006); put(g, box(0.245, 0.315, 0.016, 0.006), matte('#dcebf5')); flat(0.245, 0.315, paperMap(7), g, 0, 0, 0.011); return g; });
  const waves = Array.from({ length: 3 }, () => { const m = put(scene, new THREE.TorusGeometry(1, 0.035, 10, 64, Math.PI * 0.62).rotateZ(Math.PI * 0.19), plastic('#7fb4d8')); m.castShadow = false; return m; });
  const remote = group(); put(remote, box(0.56, 0.34, 0.13, 0.05), dark); const stick = group(remote); stick.position.set(-0.13, 0, 0.06); put(stick, new THREE.CylinderGeometry(0.02, 0.02, 0.13, 12).rotateX(Math.PI / 2), steel, 0, 0, 0.06); put(stick, new THREE.SphereGeometry(0.055, 24, 18), plastic('#7fb4d8'), 0, 0, 0.14); for (const [x, y] of [[0.11, 0.05], [0.18, -0.05]]) put(remote, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 24).rotateX(Math.PI / 2), steel, x, y, 0.07); put(remote, new THREE.CylinderGeometry(0.01, 0.01, 0.26, 10), steel, 0.2, 0.28, 0); put(remote, new THREE.SphereGeometry(0.025, 16, 12), steel, 0.2, 0.41, 0);

  const coins = createCoins(scene, 12), CK = 0.8, CH = THICK * CK;
  const sway = (f) => 0.09 * Math.sin((f / (4 * BEAT)) * 2 * Math.PI);

  // ── 차와 열쇠와 이름표 ──
  const SWAP_OUT = s.swap, KEY_UP = 1.18, KEEP = [BOOTH - 0.24, 0.63, 0.38];              // 직원이 열쇠를 치워 두는 창구 위
  const carry = (f, at, long, a, b, high) => { const u = glide(f, at, long); return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u) + high * arc(u), z: mix(a[2], b[2], u) }; };
  const HOVER = (x) => [x, KEY_UP, 0];

  function placeCars(f) {
    const hide = { k: 0 }; let a = hide, b = hide, c = hide;
    if (f < s.swap + 14) {                                                                // 첫 장면의 차 → 창구 앞 → 중국에서 만든 차로 물러난다
      const x = mix(CAR_X, SPOT, glide(f, s.key - 2, 14)), up = glide(f, s.peek, 9) * (1 - glide(f, s.peek + 24, 9));
      a = { x, lean: 0.3 * up, q: jelly(f - s.key, 0.07) + jelly(f - s.peek - 24, 0.08) + (f < s.leave ? jelly(f - 4 * BEAT, 0.05) : 0), z: FAR_AWAY * exit(f, s.swap + 8, 13) };
    }
    if (between(f, s.come - 14, s.pair - 2)) b = { z: FAR_AWAY * (1 - rush(f, s.come, 14)), q: jelly(f - s.come, 0.08), go: 5.2 * exit(f, s.go + 20, 22) };   // 벨기에에서 만든 차는 지나간다
    if (between(f, s.pair - 13, s.pair + 6 * BEAT + 12)) {                                 // 나란히 선 둘
      const out = s.pair + 6 * BEAT; a = { x: -0.78, z: FAR_AWAY * (1 - rush(f, s.pair)) + FAR_AWAY * exit(f, out + 6, 12), q: jelly(f - s.pair, 0.07) + jelly(f - s.keyA, 0.09), k: 0.94 };
      b = { x: mix(0.8, SPOT, glide(f, s.us - 2, 14)), z: FAR_AWAY * (1 - rush(f, s.pair + 4)), q: jelly(f - s.pair - 4, 0.07) + jelly(f - s.keyB, 0.09), k: mix(0.94, 1, glide(f, s.us - 2, 14)) };
    }
    if (f >= s.pair + 6 * BEAT + 12 && f < s.pass + 2 * BEAT) {                            // 미국 창구 앞
      const peek = glide(f, s.peek2, 9) * (1 - glide(f, s.peek2 + 20, 9)), knock = (b, far) => far * arc((f - b * BEAT + 8) / 14), nudge = knock(50.5, 0.08) + knock(54.75, -0.14) + knock(63, 0.08) + 0.2 * arc((f - s.bump + 8) / 14) + knock(66.5, 0.14) + knock(67.5, 0.2), on = glide(f, s.plate, 10) * (1 - glide(f, s.open, 8));
      const t = f - s.remote, turn = f > s.remote && f < s.stamp - 6 ? 0.42 * smooth((t - 5) / 5) * (1 - smooth((t - 18) / 5)) - 0.42 * smooth((t - 20) / 6) * (1 - smooth((t - 40) / 8)) : 0;
      b = { lean: 0.3 * peek - 0.05 * arc((f - s.slam) / 7), go: nudge + 5.4 * exit(f, s.pass + 20, 24), y: 0.12 * on, yaw: YAW + turn, steer: turn * 1.2, q: jelly(f - s.peek2 - 20, 0.07) + jelly(f - s.slam, 0.07) + jelly(f - s.bump, 0.07) + jelly(f - s.plate, 0.08) + jelly(f - s.docs, 0.05), aerial: pop(f, s.docs - 6, s.stamp - 6) };
    }
    if (between(f, s.polar - 14, s.both - 2)) c = { z: FAR_AWAY * (1 - rush(f, s.polar, 14)) + FAR_AWAY * exit(f, s.both - 3, 12), q: jelly(f - s.polar, 0.08) + jelly(f - s.slam2, 0.08), lean: -0.05 * arc((f - s.slam2) / 7), go: 0.16 * arc((f - 99 * BEAT + 8) / 14) + 0.16 * arc((f - 100 * BEAT + 8) / 14) };
    if (f > s.both - 14) { const h = glide(f, s.home + 6, 16); a = { x: mix(0, CAR_X, h), z: FAR_AWAY * (1 - rush(f, s.both, 14)), k: mix(0.9, 1, h), q: jelly(f - s.both, 0.08) + jelly(f - s.back, 0.06) + 0.5 * (jelly(f - s.left, 0.07) + jelly(f - s.right, 0.07)) }; }
    blue.set(a); twin.set(b); pale.set(c);
  }

  function placeKeys(f) {
    const off = { x: 0, y: 0, k: 0 }; let a = off, b = off; const bob = 0.02 * Math.sin((f / (2 * BEAT)) * 2 * Math.PI);
    if (between(f, s.key - 12, s.pair - 8)) { const p = carry(f, s.aside, 11, HOVER(SPOT), KEEP, 0.35), kept = glide(f, s.aside, 11); a = { ...p, y: p.y + 2.6 * drop(f, s.key) + bob * (1 - kept), q: jelly(f - s.key, 0.14) + jelly(f - s.aside, 0.1), k: mix(1, 0.72, kept), spin: 2 * Math.PI * glide(f, 13 * BEAT, 14), z: p.z + FAR_AWAY * exit(f, s.pair - 3, 11) }; }
    if (between(f, s.keyA - 12, s.us + 2)) a = { x: -0.78, y: KEY_UP + 2.6 * drop(f, s.keyA) + bob, z: FAR_AWAY * exit(f, s.pair + 6 * BEAT + 6, 12), q: jelly(f - s.keyA, 0.14), spin: 2 * Math.PI * glide(f, 41 * BEAT, 14) };
    if (between(f, s.keyB - 12, s.stamp - 6 * BEAT)) {
      const go = carry(f, s.aside2, 11, HOVER(mix(0.8, SPOT, glide(f, s.us - 2, 14))), KEEP, 0.3), HIGH = [BOOTH + 0.5, 1.02, 0.4], HUB = [SPOT + 0.02, 1.2, 0.12];
      let p = go; if (f > s.take - 9) p = carry(f, s.take, 9, KEEP, HIGH, 0.1); if (f > s.dial - 4) p = carry(f, s.dial + 8, 12, HIGH, HUB, 0.3);
      const held = glide(f, s.take, 9), sunk = smooth((f - s.dial - 7) / 5); b = { ...p, y: p.y + 2.6 * drop(f, s.keyB) + bob * (1 - glide(f, s.aside2, 11)), k: mix(1, 0.72, glide(f, s.aside2, 11)) * (1 + 0.45 * held) * (1 - sunk), q: jelly(f - s.keyB, 0.14) + jelly(f - s.take, 0.16), roll: 0.25 * held, spin: 2 * Math.PI * (glide(f, 41 * BEAT, 14) + glide(f, s.take + 32, 14)) };
    }
    if (between(f, s.polar - 14, s.both - 2)) b = { x: SPOT, y: KEY_UP + bob, z: FAR_AWAY * (1 - rush(f, s.polar, 14)) + 0, k: 1 - smooth((f - s.slam2 - 2.5 * BEAT) / 8), q: jelly(f - s.polar, 0.1) };
    key.set(a); key2.set(b);
  }

  const TAG_Y = 1.78, HEADPHONE = [SLOTH_X + 0.5, 1.3, 0.3];
  function placeTag(f) {
    if (f < s.leave + 6) return showTag({ x: CAR_X, y: TAG_Y, z: FAR_AWAY * exit(f, s.leave + 4, 12), swing: sway(f) + 0.14 * arc((f - 4 * BEAT + 4) / 14), turn: 2 * 0.5 * glide(f, 4 * BEAT + 4, 13) });
    if (between(f, s.both - 12, s.home + 1)) {                                            // 왼쪽 창구로 넘어가면 벨기에, 오른쪽 창구로 넘어가면 중국
      const l = glide(f, s.left, 10), r = glide(f, s.right, 11), lean = -0.3 * l + 0.6 * r, still = 1 - smooth((f - s.home + 8) / 8); return showTag({ x: -0.1 * l + 0.2 * r, y: TAG_Y - 0.1, z: FAR_AWAY * (1 - rush(f, s.both + 2, 13)), from: r > 0.01 ? '벨기에' : '?', to: r > 0.01 ? '중국' : '벨기에', turn: r > 0.01 ? r : l, swing: lean * still + jelly(f - s.left, 0.1) - jelly(f - s.right, 0.1), k: still, q: jelly(f - s.left, 0.08) + jelly(f - s.right, 0.08) });
    }
    if (f > s.hang - 12) { const p = carry(f, s.back, 14, [HEADPHONE[0], HEADPHONE[1] + 2.4 * drop(f, s.hang), HEADPHONE[2]], [CAR_X, TAG_Y, 0], 0.5), u = glide(f, s.back, 14); return showTag({ ...p, k: mix(0.62, 1, u), swing: sway(f) + jelly(f - s.hang, 0.3) * (1 - u) + 0.35 * arc(u), q: jelly(f - s.hang, 0.1) + jelly(f - s.back, 0.1) }); }
    size(tag, 0);
  }

  function placeBooths(f) {
    const off = { k: 0 }; let e = off, u = off, g = off;
    const blink = (at) => jelly(f - at, 0.07);
    if (between(f, s.booth - 12, s.pair)) {
      const z = FAR_AWAY * exit(f, s.pair - 2, 12), y = 2.9 * drop(f, s.booth); e = { y, z, q: blink(s.booth), pose: f < s.aside ? 'stand' : f < s.coin - 8 ? 'think' : f < s.swap ? 'fold' : f < s.lift - 8 ? 'think' : 'hand-up', hop: 0.08 * arc((f - s.coin + 12) / 9) + 0.08 * arc((f - s.lift + 12) / 9), head: 14 * arc((f - 17 * BEAT + 8) / 16) + 14 * arc((f - 20 * BEAT + 8) / 16) + 14 * arc((f - 27.75 * BEAT + 8) / 16) };
      g = { y: 2.9 * drop(f, s.booth + 4), z, q: jelly(f - s.booth - 4, 0.1), up: glide(f, s.lift, 9), shake: 0.05 * Math.sin(f * 0.9) * arc((f - s.lift - 1) / 12) };
    }
    if (between(f, s.us - 14, s.both - 2)) {
      const z = FAR_AWAY * (1 - rush(f, s.us, 14)) + FAR_AWAY * exit(f, s.both - 3, 12);
      const pose = f < s.peek2 - 8 ? 'stand' : f < s.slam ? 'think' : f < s.take - 6 ? 'fold' : f < s.dial ? 'hand-up' : f < s.lens - 6 ? 'fold' : f < s.stamp - 4 ? 'think' : f < s.slam2 - 4 ? 'hand-up' : f < s.shrug ? 'fold' : 'shrug';
      u = { z, q: blink(s.us) + blink(s.slam) * 0.8 + (pose === 'shrug' ? jelly(f - s.shrug - 2, 0.1) : 0), pose, head: -16 * arc((f - 51 * BEAT + 8) / 16) + 16 * arc((f - 59.25 * BEAT + 8) / 16) + 16 * arc((f - 68.5 * BEAT + 8) / 16) + 16 * arc((f - 73 * BEAT + 8) / 16), hop: 0.08 * arc((f - s.take + 9) / 9) + 0.08 * arc((f - 79 * BEAT + 9) / 9) + 0.1 * arc((f - s.shrug + 5) / 9) + 0.07 * arc((f - s.stamp + 9) / 9) };
      const half = 0.42 * smooth((f - s.rise) / (s.stuck - s.rise)), fall = clamp((f - s.slam + 5) / 5) ** 2, reopen = glide(f, s.open, 8) * (1 - clamp((f - s.slam2 + 6) / 6) ** 2);
      g = { z, q: blink(s.us), up: f < s.slam ? half * (1 - fall) : reopen, shake: f < s.slam ? 0 : jelly(f - s.slam, 0.16) + jelly(f - s.bump, 0.1) + jelly(f - 67.5 * BEAT, 0.1) + jelly(f - s.slam2, 0.16) + jelly(f - 99 * BEAT, 0.08) + jelly(f - 100 * BEAT, 0.08) };
    }
    if (f > s.both - 14 && f < s.home + 3) {
      const z = FAR_AWAY * (1 - rush(f, s.both, 14)) + FAR_AWAY * exit(f, s.home + 1, 12);
      e = { x: BOOTH, z, q: blink(s.both), pose: f < s.left ? 'stand' : 'think', hop: 0.1 * arc((f - s.left + 8) / 10), head: 14 * arc((f - 112 * BEAT + 8) / 16) }; u = { x: -BOOTH, z, q: blink(s.both), pose: f < s.right ? 'stand' : 'think', flip: true, hop: 0.1 * arc((f - s.right + 8) / 10), head: 14 * arc((f - 112.75 * BEAT + 8) / 16) };
    }
    europe(e); america(u); showGate(g);
  }

  function placeDial(f) {
    const on = between(f, s.dial - 8, s.lens + 2); size(dial, on ? 0.95 * pop(f, s.dial) : 0, jelly(f - s.zone, 0.05) + jelly(f - 62.5 * BEAT, 0.06) + jelly(f - s.full, 0.08) + jelly(f - 72.5 * BEAT, 0.07)); if (!on) return;
    dial.position.set(SPOT + 0.02, 1.14, -0.1 + FAR_AWAY * exit(f, s.lens, 12)); dial.rotation.x = -0.1;
    size(line, pop(f, s.mark)); line.rotation.z = turnOf(25); const fill = glide(f, s.zone, 10); banned.visible = fill > 0.02; banned.scale.set(1, 1, Math.max(fill, 0.01)); banned.position.z = mix(-0.06, 0.008, fill);
    const p = 79 * clamp((f - s.needle) / (s.full - s.needle)) ** 1.6 + 60 * jelly(f - s.full, 0.14) + 50 * jelly(f - 72.5 * BEAT, 0.12); hand.rotation.z = turnOf(Math.max(0, p));
  }

  function placeTools(f) {
    // 돋보기: 유럽과 미국 모두 차 밑을 본다. 심사에서는 서류를, 그다음 조종기를 본다
    let m = null; const under = (at, out) => ({ x: mix(-0.9, SPOT + 0.36, glide(f, at, 11)), y: 0.3, z: 0.62, k: pop(f, at - 6, out) });
    if (between(f, s.peek - 14, s.peek + 28)) m = under(s.peek, s.peek + 26); if (between(f, s.peek2 - 14, s.stuck + 2)) m = under(s.peek2, s.stuck);
    if (between(f, s.lens - 8, s.stamp - 2)) { const a = glide(f, s.docs, 11), b = glide(f, s.remote, 12); m = { x: mix(mix(-0.72, 0.9, a), 0.86, b) + 0.05 * Math.sin(f * 0.12), y: mix(mix(1.0, 1.5, a), 1.5, b), z: mix(0.5, 0.45, a), k: 1.25 * pop(f, s.lens, s.stamp - 4) }; }
    size(lens, m ? m.k : 0); if (m) lens.position.set(m.x, m.y, m.z); lens.quaternion.copy(camera.quaternion);
    { const k = between(f, s.plate - 12, s.pass + 6) ? 1 : 0, u = glide(f, s.plate, 10) * (1 - glide(f, s.pass + 2, 10)); size(plate, k); plate.scale.y = Math.max(u, 0.01); plate.position.set(SPOT, 0, 0); if (u < 0.02) plate.visible = false; }
    sheets.forEach((g, i) => { const t0 = s.docs + i * 9, u = clamp((f - t0) / 26); const on = u > 0 && u < 1 && f < s.remote + 6; size(g, on ? smooth(u / 0.2) * (1 - smooth((u - 0.8) / 0.2)) : 0); g.position.set(mix(-0.28, 1.25, u), 0.85 + 0.75 * Math.sin(u * 2.1) + 0.1 * Math.sin(u * 9), 0.15); g.rotation.set(-0.1, 0.3 * Math.sin(u * 6 + i), -0.25 + 0.4 * Math.sin(u * 5 + i)); });
    waves.forEach((g, i) => { const t = f - s.docs + 4, u = ((t + i * 8) % 24) / 24, on = between(f, s.docs - 4 + 24 - i * 8 - 16, s.stamp - 8); g.visible = on; if (on) { const r = f < s.remote - 4; g.position.set(r ? -0.28 : 0.2, r ? 0.98 : 1.96, 0); g.scale.set(...[0.1 + 0.34 * u, 0.1 + 0.34 * u, 1].map((v) => v * (1 - smooth((u - 0.8) / 0.2) * 0.999))); g.scale.z = 0.35; } });
    { const k = between(f, s.remote - 8, s.stamp) ? pop(f, s.remote, s.stamp - 4) : 0, t = f - s.remote, side = smooth((t - 1) / 4) * (1 - smooth((t - 16) / 4)) - smooth((t - 18) / 4) * (1 - smooth((t - 38) / 5)); size(remote, k); remote.position.set(SPOT, 1.5, 0.1); remote.rotation.x = -0.15; stick.rotation.y = 0.75 * side; }
    // 허가서: 90박에 도장. 폴스타 뒤에는 뒤집어도 빈 종이다
    let k = 0, turn = 0, seal = false, x = SPOT, y = 1.58;
    if (between(f, s.stamp - 16, s.hush2)) { k = pop(f, s.stamp - 6, s.hush2 - 4); seal = f >= s.stamp; } if (between(f, s.slam2 + 2 * BEAT, s.both)) { k = pop(f, s.slam2 + 3.5 * BEAT, s.both - 4); turn = glide(f, s.blank, 12); y = 1.42; }
    size(permit, k, jelly(f - s.stamp, 0.1)); permit.position.set(x, y, 0.1); permit.rotation.set(-0.1, turn * Math.PI, 0.03 + jelly(f - 105 * BEAT, 0.16)); permitFace[0].material.map = seal ? SEALED : LINES;
    const inn = clamp((f - s.stamp + 8) / 8) ** 2, out = smooth((f - s.stamp - 4) / 10), on = between(f, s.stamp - 10, s.stamp + 16); size(stamp, on ? 1.1 * smooth((f - s.stamp + 10) / 4) * (1 - out) : 0); stamp.position.set(SPOT + 0.08 + 0.6 * out, 1.43 + 0.5 * out, 0.14 + 1.9 * (1 - inn) + 1.2 * out); stamp.rotation.set(-0.1, 0.25 + 0.5 * out, 0);
  }

  function placeCoins(f) {
    const on = between(f, s.coin - 12, s.free + 16); coins.mesh.count = on ? 5 : 0; if (on) for (let i = 0; i < 5; i++) { const at = s.coin + i * 8, out = clamp((f - s.free - i * 1.5 + 6) / 14) ** 2, sky = drop(f, at); coins.place(i, { k: sky > 0.99 ? 0.001 : CK * (1 - smooth((out - 0.5) / 0.5)), x: 1.78 + 0.01 * Math.sin(i * 2.3) + 2.2 * out, y: CH * (i + 0.5) + 2.6 * sky + 1.2 * out, z: 0.2, turn: i + 6 * out }); } coins.done();
  }

  // 124~128박: 썸네일 장면. 첫 멘트가 커져 잠깐 멈췄다가 첫 장면으로 돌아간다
  const HOLD = 1.394, base = camera.position.clone(), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), UNIT = 6 / ZOOM / 1080;
  const grow = (f) => glide(f, s.big, 11) * (1 - glide(f, N, 14));
  function frameCamera(e) {
    const k = mix(1, HOLD, e), [dx, dy] = [(540 - (540 + HOLD * (448 - 540))) * e, (1230 - (960 + HOLD * (815 - 960))) * e];
    camera.zoom = k; camera.position.copy(base).addScaledVector(right, (-dx * UNIT) / k).addScaledVector(up, (dy * UNIT) / k); camera.updateProjectionMatrix();
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, big = grow(f), here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 4) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY * (1 - big), scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) * (1 - smooth(big * 4)) }); frameCamera(big);
    placeCars(f); placeKeys(f); placeTag(f); placeBooths(f); placeDial(f); placeTools(f); placeCoins(f);
  }

  // ── 화면 글자 ── 물체 이름표: [글, x, y, z, 나타나는 때, 사라지는 때, 색]
  const GREY = '#6e6e73', INK = '#1d1d1f', CARTAG = 1.02, AT = 0.5;
  const TAGS = [
    ['주인', SPOT, 1.52, 0, s.key + 4, s.aside - 12], ['유럽', BOOTH, 1.86, 0, s.booth + 3, s.pair - 12], ['주인', KEEP[0] - 0.3, 0.9, 0.36, 1e6, 1e6],
    ['중국에서 만든 전기차', SPOT + 0.24, 1.06, 0, 22 * BEAT, s.swap - 6], ['벨기에에서 만든 전기차', SPOT + 0.24, 1.06, 0, s.come, s.go - 2],
    ['중국에서 만든 차', -0.78, 1.66, 0, s.pair + 6, s.pair + 6 * BEAT - 8], ['벨기에에서 만든 차', 0.8, 1.66, 0, s.pair + 10, s.pair + 6 * BEAT - 8],
    ['미국', BOOTH, 1.86, 0, s.us + 3, s.both - 14], ['25%', SPOT - 0.62, 1.88, 0, s.mark, s.lens - 10, INK], ['판매 금지', SPOT + 0.02, 2.0, 0, s.zone, s.needle - 4, INK], ['79%', SPOT + 0.78, 1.72, 0, s.full - 4, s.lens - 10, INK], ['중국 지분', SPOT + 0.02, 0.97, 0, s.mark - 4, s.bump - 12], ['중국 지분', SPOT + 0.02, 0.97, 0, s.needle - 2, s.lens - 10],
    ['미국에서 만든 차', SPOT, 0.95, 0, s.bump - 6, s.needle - 6],
    ['볼보', SPOT - 0.1, 0.92, 0, s.stamp - 2, s.pass - 2], ['폴스타', SPOT, 0.86, 0, s.polar + 2, s.both - 14],
    ['어디서 만들었어요?', BOOTH - 0.06, 1.9, 0, s.both + 4, s.home - 10], ['주인이 누구예요?', -BOOTH + 0.06, 1.9, 0, s.both + 8, s.home - 10],
  ].filter((t) => t[4] < 1e5).map(([text, x, y, z, from, to, color = GREY]) => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:${color};opacity:0`; el.textContent = text; document.body.append(el); return { el, at: new THREE.Vector3(x, y, z), from, to }; });
  await document.fonts.load('600 34px "Pretendard"', TAGS.map((t) => t.el.textContent).join(''));
  const poster = document.createElement('div'); poster.style.cssText = 'position:absolute;left:540px;top:623px;opacity:0;text-align:center;white-space:nowrap;font:800 134px/1.14 "Pretendard";letter-spacing:-.045em;color:#1d1d1f';
  poster.innerHTML = '볼보는<br><span style="color:#f0654a">중국 차</span>일까요,<br>스웨덴 차일까요?'; document.body.append(poster);
  await document.fonts.load('800 134px "Pretendard"', poster.textContent);
  function showBig(f) {
    const e = grow(f), k = smooth((e - 0.5) / 0.45); poster.style.opacity = k; poster.style.transform = `translate(-50%,-50%) scale(${mix(0.72, 1, k)})`;
    [...document.querySelectorAll('.caption')].slice(0, 2).forEach((el) => { el.style.opacity = 1 - smooth(e / 0.22); });
  }
  const eye = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3(); let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    eye.position.copy(camera.position); eye.quaternion.copy(camera.quaternion); eye.updateMatrixWorld();
    for (const { el, at, from, to } of TAGS) { v.copy(at).project(eye); el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = smooth((f - from) / 6) * (1 - smooth((f - to) / 6)); }
    if (!ready) layout(); ready = true; showBig(f);
  }
  function layout() {
    const UP = [84, -10], UNDER = [84, 98], BIG = [112, 104], ONE = [92, 34];
    const PLACE = [[100, -10], [100, 108], UP, BIG, UP, BIG, UP, BIG, UP, BIG, UP, UNDER, UP, BIG, UP, BIG, UP, BIG, ONE, ONE, UP, UNDER, UP, UNDER, [112, 30], UP, BIG, UP, UNDER, UP, BIG, UP, UNDER], all = document.querySelectorAll('.caption');
    if (all.length !== PLACE.length) throw new Error(`자막은 ${all.length}개인데 자리는 ${PLACE.length}개예요`);
    all.forEach((el, i) => {
      const [px, down] = PLACE[i]; el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.left = `${MIDDLE}px`; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > 822) throw new Error(`자막이 안전한 칸보다 넓어요(${el.scrollWidth}px): ${el.textContent}`);
    });
  }
  return { update, overlay };
}
