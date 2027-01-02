// "넷플릭스는 인수전에서 졌는데, 4조 원을 받았대요": 번호판을 든 까딱늘보 둘이 필름 통(회사)을 두고 다툰다.
//   번호판 = 부르는 값, 필름 통 = 회사, 산호색 동전 한 닢 = 1조 원, 회색 동전 = 아직 안 낸 돈이나 갚을 돈.
//   노란 비니 = 넷플릭스, 파란 비니 = 파라마운트. 연구 장면(88박부터)은 다른 회사들이라 민트와 보라로 바꾼다.
//   걷는 거리 = 주가. 114박에 놓친 쪽이 걸은 거리는 산 쪽의 1.24배다. 108박 전에는 누가 앞서는지 보이지 않는다(답이 샌다).
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast, PX } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 0.02, captionTop: 1122, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const ZOOM = 0.92, TEXT = 0.72, SWAY = 0.4, FAR_AWAY = -26;
const MIDDLE = 476;                                    // 안전한 칸(65~888px)의 가운데. x = 0이 여기 온다
const SLOTH_X = -1.25, PRIZE_X = 0.78;                 // 첫 장면의 진행자와 접시
const LEFT = -1.5, RIGHT = 1.5;                        // 번호판을 든 둘
const YELLOW = '#e9b93a', BLUE = '#4a7fc0', MINT = '#5fb594', VIOLET = '#8a7cc0', CORAL = '#f0654a';

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = ((3 / ZOOM) * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), CX = (540 - MIDDLE) * (6 / ZOOM / 1080);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(CX, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(CX, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['stand', 'think', 'shrug', 'hand-up', 'side', 'walk-a', 'walk-b', 'push', 'give'] });
  await document.fonts.load('800 100px "Pretendard"', '73');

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
  const look1 = (f, b, far = 14) => far * arc((f - b * BEAT + 8) / 16);            // 머리를 한 번 쓱 내밀었다 돌아온다. b는 박자
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
  const flat = (w, h, map, parent, x, y, z) => { const m = put(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }), x, y, z); m.castShadow = m.receiveShadow = false; return m; };
  const dark = plastic('#2f353b', { roughness: 0.5 }), steel = plastic('#aeb8c1', { roughness: 0.4, metalness: 0.2 }), gold = plastic('#dba63a', { roughness: 0.3 }), wood = matte('#c6a273'), paint = (c) => plastic(c, { roughness: 0.45 });

  // ── 필름 통 ── 앞을 보고 선 릴. 반지름 0.42, 원점은 가운데
  const DISC = new THREE.Shape(); DISC.absarc(0, 0, 0.42, 0, Math.PI * 2); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, h = new THREE.Path(); h.absarc(0.235 * Math.cos(a), 0.235 * Math.sin(a), 0.095, 0, Math.PI * 2, true); DISC.holes.push(h); }
  const DISC_GEO = new THREE.ExtrudeGeometry(DISC, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 48 }).translate(0, 0, -0.015);
  function createReel(mat) {
    const g = group(), wheel = group(g); for (const z of [-0.1, 0.1]) put(wheel, DISC_GEO, mat, 0, 0, z); put(wheel, new THREE.CylinderGeometry(0.36, 0.36, 0.15, 56).rotateX(Math.PI / 2), dark); put(wheel, new THREE.CylinderGeometry(0.07, 0.07, 0.28, 32).rotateX(Math.PI / 2), steel);
    return function set({ x = 0, y = 0, z = 0, k = 1, q = 0, roll = 0 }) { size(g, k, q); g.position.set(x, y + 0.42 * k * (1 - q), z); g.rotation.y = 0.28; wheel.rotation.z = roll; };
  }
  const reel = createReel(gold), better = createReel(plastic('#e3e7ea', { roughness: 0.25, metalness: 0.25 })), minis = [0, 1, 2].map(() => createReel(gold));
  const filmMap = drawing(1.7, 0.24, 500, (pen, w, h) => { pen.fillStyle = '#2f353b'; pen.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { pen.fillStyle = '#dfe5ea'; pen.fillRect(w * (i + 0.1) / 9, h * 0.24, (w * 0.8) / 9, h * 0.52); } pen.fillStyle = '#fff'; for (let i = 0; i < 36; i++) for (const y of [0.06, 0.84]) pen.fillRect(w * (i + 0.25) / 36, h * y, (w * 0.5) / 36, h * 0.1); });
  const film = group(), filmFace = flat(1, 0.24, filmMap, film, 0.5, 0, 0);

  // ── 번호판 ── 원점은 손잡이의 아래 끝. 앞뒤 모두 번호가 보인다
  function createPaddle(color, number) {
    const g = group(); put(g, box(0.07, 0.42, 0.045, 0.02), wood, 0, 0.19, 0); put(g, new THREE.CylinderGeometry(0.25, 0.25, 0.045, 56).rotateX(Math.PI / 2), paint(color), 0, 0.56, 0); put(g, new THREE.CylinderGeometry(0.195, 0.195, 0.05, 56).rotateX(Math.PI / 2), paint('#fbfaf6'), 0, 0.56, 0);
    flat(0.34, 0.34, drawing(0.34, 0.34, 700, (pen, w, h) => { pen.fillStyle = '#2f353b'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `800 ${h * 0.82}px "Pretendard"`; pen.fillText(number, w / 2, h * 0.54); }), g, 0, 0.56, 0.027);
    return g;
  }
  // ── 비니를 쓴 까딱늘보 ── 번호판은 손을 든 동작에서만 손에 있다
  function createBidder(color, number, order) {
    const who = cast.actor(order), cap = group(who.body), mat = matte(color, { roughness: 0.9 });
    const dome = put(cap, new THREE.SphereGeometry(0.385, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0, 0); dome.scale.set(1, 0.84, 0.4); put(cap, new THREE.TorusGeometry(0.365, 0.05, 16, 64).rotateX(Math.PI / 2), mat, 0, 0.01, 0).scale.set(1.02, 1.25, 0.44); put(cap, new THREE.SphereGeometry(0.075, 24, 18), mat, 0, 0.36, 0);
    const paddle = number ? createPaddle(color, number) : null; if (paddle) who.body.add(paddle);
    return function set({ pose = 'stand', x = 0, y = 0, z = 0, k = 1, q = 0, flip = false, hop = 0, head = 0, lean = 0, floor = 0, held = 1 }) {
      who.place({ pose, x, y: hop, z, scale: k, flip, squash: q, head, lean }); who.group.visible = k > 0.01; who.group.position.y = floor + y;
      const [px, py] = who.at(506, 232); cap.position.set(px + head * PX, py, 0.02); cap.rotation.z = pose === 'think' ? -0.03 : 0;
      if (paddle) { const up = pose === 'hand-up'; paddle.visible = up && held > 0.01; const [hx, hy] = who.at(772, 222); paddle.position.set(hx, hy - 0.06, 0.03); paddle.scale.set(flip ? -held : held, held, held); paddle.rotation.z = -0.06; }
    };
  }
  const netflix = createBidder(YELLOW, '7', 20), rival = createBidder(BLUE, '3', 24), loser = createBidder(MINT, null, 28), winner = createBidder(VIOLET, null, 32);
  const crowd = [0, 1, 2].map((i) => [createBidder(MINT, '5', 40 + i * 4), createBidder(VIOLET, '8', 42 + i * 4)]);
  const laid = createPaddle(YELLOW, '7');
  // 접거나 쓰러지지 않게 비스듬히 기대 놓는다
  function showLaid({ x, y = 0, z = 0, k = 1, tip = 0, q = 0 }) { size(laid, k, q); laid.position.set(x, y + 0.02, z); laid.rotation.set(-0.16, 0, tip); }

  // ── 계약서 ── 찢기면 두 조각이 된다
  const LINE = (pen, w, h) => { pen.fillStyle = '#c3cad1'; for (let i = 0; i < 5; i++) pen.fillRect(w * 0.16, h * (0.28 + i * 0.09), w * (i % 3 === 2 ? 0.42 : 0.68), h * 0.03); pen.fillStyle = '#6e6e73'; pen.fillRect(w * 0.3, h * 0.12, w * 0.4, h * 0.05); };
  const SEAL = (pen, w, h) => { pen.strokeStyle = '#c99a1f'; pen.lineWidth = w * 0.045; pen.lineCap = 'round'; pen.beginPath(); pen.arc(w * 0.7, h * 0.8, w * 0.13, 0, 7); pen.stroke(); pen.beginPath(); pen.moveTo(w * 0.64, h * 0.8); pen.lineTo(w * 0.69, h * 0.835); pen.lineTo(w * 0.77, h * 0.765); pen.stroke(); };
  const sheetMap = (sealed) => drawing(0.6, 0.76, 520, (pen, w, h) => { LINE(pen, w, h); if (sealed) SEAL(pen, w, h); }), BLANK = sheetMap(false), SEALED = sheetMap(true);
  const contract = group(); put(contract, box(0.64, 0.8, 0.016, 0.006), matte('#d8d2c4')); put(contract, box(0.6, 0.76, 0.025, 0.01), matte('#fbf7ee')); const contractFace = flat(0.6, 0.76, BLANK, contract, 0, 0, 0.016);
  const ZIG = [[0.04, -0.4], [-0.04, -0.27], [0.05, -0.14], [-0.04, 0], [0.05, 0.13], [-0.03, 0.26], [0.03, 0.4]];
  const halves = [-1, 1].map((side) => { const g = group(), p = new THREE.Shape(); p.moveTo(side * 0.32, -0.4); ZIG.forEach(([x, y]) => p.lineTo(x, y)); p.lineTo(side * 0.32, 0.4); p.closePath(); put(g, new THREE.ExtrudeGeometry(p, { depth: 0.014, bevelEnabled: false }), matte('#f3ecdc', { side: THREE.DoubleSide }), 0, 0, -0.007);
    flat(0.6, 0.76, drawing(0.6, 0.76, 520, (pen, w, h) => { pen.beginPath(); pen.moveTo(side < 0 ? 0 : w, h); ZIG.forEach(([x, y]) => pen.lineTo(w / 2 + (x / 0.6) * w, h / 2 - (y / 0.76) * h)); pen.lineTo(side < 0 ? 0 : w, 0); pen.closePath(); pen.clip(); LINE(pen, w, h); SEAL(pen, w, h); }), g, 0, 0, 0.012); return g; });
  const stamp = group(); put(stamp, new THREE.CylinderGeometry(0.1, 0.1, 0.07, 40).rotateX(Math.PI / 2), paint(YELLOW), 0, 0, 0.035); put(stamp, new THREE.CylinderGeometry(0.035, 0.06, 0.18, 32).rotateX(Math.PI / 2), wood, 0, 0, 0.16); put(stamp, new THREE.SphereGeometry(0.068, 32, 24), wood, 0, 0, 0.27);

  // ── 값 판, 접시, 동전, 수레 ──
  const PLATE = 0.11, plates = [YELLOW, YELLOW, BLUE, BLUE, BLUE].map((c) => { const g = group(); put(g, box(0.72, PLATE - 0.01, 0.42, 0.03), paint(c), 0, PLATE / 2, 0); return g; });
  const dish = group(); put(dish, new THREE.CylinderGeometry(0.5, 0.34, 0.07, 64), plastic('#b9c4cd', { roughness: 0.4 }), 0, 0.035, 0); put(dish, new THREE.CylinderGeometry(0.42, 0.42, 0.012, 64), plastic('#a3afb9', { roughness: 0.5 }), 0, 0.068, 0);
  const coins = createCoins(scene, 4), debts = createCoins(scene, 8); debts.mesh.material = plastic('#b4bcc4', { roughness: 0.45 });
  const cart = group(); put(cart, box(1.02, 0.07, 0.5, 0.025), wood, 0, 0.2, 0); const wheels = [-0.36, 0.36].flatMap((x) => [-0.2, 0.2].map((z) => { const w = group(cart); w.position.set(x, 0.085, z); put(w, new THREE.CylinderGeometry(0.085, 0.085, 0.06, 28).rotateX(Math.PI / 2), dark); put(w, box(0.1, 0.02, 0.066, 0.006), steel); return w; }));
  const grip = put(cart, box(0.045, 0.52, 0.045, 0.02), steel, -0.5, 0.44, 0); grip.rotation.z = 0.12; put(cart, box(0.05, 0.05, 0.46, 0.02), steel, -0.53, 0.69, 0);

  // ── 주가 선 ── 100에서 82로, 거기서 10% 올라 90.2로. 세로만 키워 그렸다
  const level = (v) => 0.62 + (v - 82) * 0.066, PTS = [[-0.62, level(100)], [0.0, level(100)], [1.12, level(82)], [1.5, level(90.2)]], lineMat = paint(YELLOW);
  const chart = group(), legs = [0, 1, 2].map((i) => { const [[x0, y0], [x1, y1]] = [PTS[i], PTS[i + 1]], g = group(chart), L = Math.hypot(x1 - x0, y1 - y0); g.position.set(x0, y0, 0); g.rotation.z = Math.atan2(y1 - y0, x1 - x0); const m = put(g, new THREE.CylinderGeometry(0.035, 0.035, L, 20).rotateZ(Math.PI / 2), lineMat, L / 2, 0, 0); put(g, new THREE.SphereGeometry(0.035, 20, 16), lineMat); return { g, m }; });
  const dot = put(chart, new THREE.SphereGeometry(0.085, 32, 24), paint('#2f353b'));

  // ── 걷기 길 ──
  const LANE = 1.84, START = -1.95, GATE = -0.05, K = 0.72, FAR_L = 3.8, FAR_W = FAR_L / 1.24;    // 놓친 쪽이 걸은 거리는 산 쪽의 1.24배
  const lanes = [0, 1].map(() => { const g = group(); put(g, box(4.5, 0.05, 0.5, 0.02), plastic('#dfe4e8', { roughness: 0.6 }), 0, -0.025, 0); return g; });
  const post = group(); put(post, box(0.03, 3.25, 0.03, 0.01), steel, 0, 1.62, -0.3);
  const ruler = group(); put(ruler, box(1, 0.025, 0.025, 0.008), dark); const ends = [-0.5, 0.5].map((x) => put(ruler, box(0.025, 0.16, 0.025, 0.008), dark, x, 0, 0));
  const strut = (b) => Math.floor(b) + smooth((b % 1) / 0.72);                               // 한 박에 한 걸음. 딛고 잠깐 멈춘다
  const step = (b) => (Math.floor(b * 2) % 2 ? 'walk-a' : 'walk-b');

  const HOME = (f) => mix(-1.35, -0.62, glide(f, s.gone + 2.5 * BEAT, 24));
  function race(f) {
    const b = f / BEAT, pre = clamp(strut(clamp((f - s.walk) / (s.halt - s.walk - 8)) * 8) / 8), go = clamp(strut(clamp((f - s.load - BEAT) / (s.gap - s.load - BEAT)) * 5) / 5), before = (GATE - 0.42 - START) * pre;
    return { l: START + before + (START + FAR_L - (GATE - 0.42)) * go, w: START + before + (START + FAR_W - (GATE - 0.42)) * go, moving: between(Math.round(f), s.walk, s.halt - 8) || between(Math.round(f), s.load + BEAT, s.gap), pose: step(Math.round(f) / BEAT) };
  }

  function placeBidders(f) {
    const off = { k: 0 }, F = Math.round(f); let a = off, c = off, l = off, w = off;   // 동작은 프레임 단위(F)로 갈아 끼운다. f로 하면 두 겹으로 찍힌다
    if (between(f, s.leave - 6, s.pairs - 2)) {                                             // 넷플릭스
      const chartOn = glide(f, s.part + 4, 14) * (1 - glide(f, s.alone, 14)), solo = glide(f, s.alone, 14), x = mix(mix(LEFT, -1.62, chartOn), -0.55, solo);
      const pose = F < s.contract ? 'stand' : F < s.down - 6 ? 'hand-up' : F < s.part ? (F < s.dish ? 'stand' : 'side') : F < s.alone ? 'side' : F < s.shrug ? 'think' : 'shrug';
      a = { pose, x, z: FAR_AWAY * (1 - rush(f, s.leave + 12, 14)) + FAR_AWAY * exit(f, s.pairs - 4, 12), k: mix(1, 0.94, chartOn), hop: 0.07 * arc((f - s.contract + 5) / 9) + 0.1 * arc((f - s.shrug + 5) / 9) + 0.05 * arc((f - s.jump + 4) / 9), q: jelly(f - s.leave - 12, 0.07) + jelly(f - s.down, 0.06) + jelly(f - s.shrug - 4, 0.08), head: look1(f, 19, 12) + look1(f, 30, 12) + look1(f, 39.5, 12) + look1(f, 50, 10) + look1(f, 64, 12) + look1(f, 73, 12) + look1(f, 82.5, 12) + look1(f, 52, 12) + look1(f, 54.5, 12) + look1(f, 75, 12) + look1(f, 78.75, 12) + look1(f, 79.75, 12) + look1(f, 86.5, 16) };
    }
    if (between(f, s.rival - 16, s.part + 2)) c = { pose: F < s.bid1 - 5 ? 'stand' : F < s.pick - 4 ? 'hand-up' : F < s.pay - 10 ? 'stand' : 'give', flip: true, x: RIGHT + 3.4 * (1 - rush(f, s.rival, 15)), z: FAR_AWAY * exit(f, s.part + 1, 12), hop: 0.08 * (arc((f - s.bid1 + 5) / 9) + arc((f - s.bid2 + 5) / 9) + arc((f - s.bid3 + 5) / 9)) + 0.06 * arc((f - s.pay + 8) / 9), q: jelly(f - s.rival, 0.07) + jelly(f - s.pick, 0.06), head: look1(f, 35, 12) + look1(f, 45, 12) + look1(f, 55.5, 12) + look1(f, 49, 12) + look1(f, 58, 12) + look1(f, 63, 12) };
    if (between(f, s.one - 2, s.home + 2)) {                                                // 연구 속의 둘
      const r = race(f), alone = glide(f, s.solo + 2, 14), b = f / BEAT, show = f < s.one + 8 ? pop(f, s.one + 7) : 1;
      if (f < s.solo + 10) l = { pose: r.moving ? r.pose : 'side', x: r.l + 4 * exit(f, s.solo + 8, 14), y: LANE, k: K * show, q: jelly(f - s.halt + 8, 0.05) + jelly(f - s.gap, 0.08), hop: r.moving ? 0.03 * arc((b * 2) % 1) : 0.08 * arc((f - s.gap + 2) / 9), head: look1(f, 107.5, 8) + look1(f, 117, 12) };
      const push = F > s.load - 3, sad = [s.w1, s.w2, s.w3, s.w4].reduce((q, at) => q + jelly(f - at, 0.06), 0);
      w = { pose: push ? 'push' : r.moving ? r.pose : 'side', x: mix(r.w, HOME(f), alone), y: 0, z: FAR_AWAY * exit(f, s.home - 3, 12), k: mix(K * show, 0.92, alone), q: jelly(f - s.halt + 8, 0.05) + jelly(f - s.load, 0.1) + sad, hop: r.moving ? 0.03 * arc((b * 2) % 1) : 0, lean: push && r.moving ? -0.05 * arc(b % 1) : -0.05 * arc((f - s.gone + 14) / 20), head: look1(f, 117.5, 12) + look1(f, 125, 12) + 22 * glide(f, s.better + 2, 10) * (1 - glide(f, s.gone + 18, 12)) + look1(f, 115.75, 14) + look1(f, 138.5, 12) + look1(f, 144, 12) };
    }
    netflix(a); rival(c); loser(l); winner(w);
    crowd.forEach((two, i) => two.forEach((set, j) => {                                     // 번호판을 든 세 쌍. 가운데 한 쌍이 걷기로 이어진다
      const at = s.pairs + i * BEAT, on = between(f, at - 8, s.one + 6), x = [-1.22, 0, 1.22][i] + (j ? 0.34 : -0.34); set(on ? { pose: 'hand-up', flip: j === 1, x, k: 0.41 * pop(f, at + j * 3, s.one + 4), hop: 0.1 * arc((f - (92.5 + i * 0.5 + j * 0.25) * BEAT + 5) / 9) + 0.1 * arc((f - (94 + i * 0.5 + j * 0.25) * BEAT + 5) / 9) } : off);
    }));
  }

  const HIGH = (f) => plates.reduce((y, _, i) => y + PLATE * clamp(pop(f, PLATE_AT[i])), 0), PLATE_AT = [s.contract, s.contract + 8, s.bid1, s.bid2, s.bid3];
  function placeReels(f) {
    const off = { k: 0 }; let r = off, n = off;
    if (between(f, s.reel - 14, s.part + 2)) {
      const u = glide(f, s.pick, 12), turn = glide(f, s.open + 20, 24) - glide(f, s.shut, 20);
      r = { x: 0.78 * u, y: 2.9 * drop(f, s.reel) + HIGH(f) * (1 - clamp((f - s.pick + 8) / 8) ** 2) + 0.28 * arc((f - s.pick + 12) / 12), z: 0.15 * u + FAR_AWAY * exit(f, s.part, 12), q: jelly(f - s.reel, 0.14) + jelly(f - s.pick, 0.12) + jelly(f - s.bid1, 0.04) + jelly(f - s.bid2, 0.04) + jelly(f - s.bid3, 0.06), roll: -5 * turn - 1.9 * u };
    }
    if (between(f, s.load - 12, s.home + 2)) { const c = cartAt(f); r = { x: c.x - 0.2 * c.k, y: c.y + 0.235 * c.k + 2.6 * drop(f, s.load), z: c.z, k: 0.8 * c.k, q: jelly(f - s.load, 0.12) + jelly(f - s.gap, 0.05) }; }
    if (between(f, s.better - 24, s.gone + 30)) { const u = rush(f, s.better, 22), out = exit(f, s.gone + 26, 28), x = mix(-4.2, 1.35, u) + 3.6 * out; n = { x, z: -1.5, k: 1.25, roll: -x / 0.52, y: 0.14 * arc((f - s.better - 10) / 12) + 0.14 * arc((f - s.better - 26) / 12), q: jelly(f - s.better - 22, 0.07) }; }
    reel(r); better(n);
    minis.forEach((set, i) => { const at = s.pairs + i * BEAT; set(between(f, at - 8, s.one + 6) ? { x: [-1.22, 0, 1.22][i], z: 0.1, k: 0.36 * pop(f, at + 5, s.one + 4) } : off); });
    plates.forEach((g, i) => { const k = between(f, PLATE_AT[i] - 8, s.tear) ? pop(f, PLATE_AT[i], s.tear - 8) : 0; size(g, k); g.position.set(0, PLATE * i, 0); });
    const out = glide(f, s.open + 14, 18) * (1 - glide(f, s.shut + 10, 18)), L = 1.15 * out; film.visible = out > 0.01; film.position.set(0.1, HIGH(f) + 0.14, 0.2); filmFace.scale.x = Math.max(L, 1e-3); filmFace.position.x = L / 2; filmMap.repeat.x = Math.max(L / 1.7, 0.01);
  }

  // 수레는 산 쪽의 손앞에 있다
  function cartAt(f) { const r = race(f), alone = glide(f, s.solo + 2, 14), k = mix(K, 0.92, alone); return { x: mix(r.w, HOME(f), alone) + 1.12 * k, y: 0, z: 0.12 + FAR_AWAY * exit(f, s.home - 3, 12), k, r }; }
  const STACK = (i) => 0.235 + THICK * 0.95 * (i + 0.5);
  function placeCart(f) {
    const on = between(f, s.load - 10, s.home + 2), c = cartAt(f); size(cart, on ? c.k * pop(f, s.load - 2) : 0, jelly(f - s.load, 0.1)); cart.position.set(c.x, c.y, c.z); wheels.forEach((w) => { w.rotation.z = -c.x / 0.085; });
    const W = [s.w1, s.w2, s.w3, s.w4]; debts.mesh.count = 8;
    for (let i = 0; i < 4; i++) {                                                            // 갚을 돈. 얹힌 차례의 반대로 한 닢씩 나간다
      const at = W[i], out = clamp((f - s.refund - (3 - i) * BEAT + 2) / 16), sky = drop(f, at), show = between(f, at - 11, s.home) && out < 1; debts.place(i, { x: c.x + 0.3 * c.k + 2.6 * out, y: c.y + STACK(i) * c.k + 2.6 * sky + 1.5 * arc(out * 0.72), z: c.z, k: show && sky < 0.99 ? 0.95 * c.k * (1 - smooth((out - 0.6) / 0.4)) : 0, turn: i, a: -5 * out });
    }
    for (let i = 0; i < 4; i++) { const at = s.owe + i * 4, k = between(f, at - 8, s.pay + (i + 1) * 8 + 2) ? pop(f, at, s.pay + i * 8 + 4) : 0; debts.place(4 + i, { ...COIN(i, DISH_X), k: k * CK }); }   // 줘야 할 돈(회색). 낸 만큼 산호색으로 바뀐다
    debts.done();
  }

  const DISH_X = -0.38, CK = 1.25, COIN = (i, x) => ({ x: x + 0.012 * Math.sin(i * 2.3), y: 0.075 + THICK * CK * (i + 0.5), z: 0.25, turn: i });
  function placeMoney(f) {
    let x = DISH_X, y = 0, z = 0, k = 0, q = 0, tilt = 0;
    if (between(f, s.dish - 12, s.pairs)) { const solo = glide(f, s.alone, 14), away = glide(f, s.part + 4, 14) * (1 - solo); x = mix(DISH_X, 0.75, solo); y = 2.9 * drop(f, s.dish); z = FAR_AWAY * (away + exit(f, s.pairs - 4, 12)); k = away > 0.97 ? 0 : 1; q = jelly(f - s.dish, 0.12); }
    if (f < s.leave + 6 || f > s.empty - 12) { x = PRIZE_X; k = 1.12; z = f < N / 2 ? FAR_AWAY * exit(f, s.leave + 4, 12) : 0; y = f > N / 2 ? 2.9 * drop(f, s.empty) : 0; const t = f - s.empty; tilt = t > 0 && t < 40 ? 0.16 * Math.exp(-t / 12) * Math.sin(t * 0.75) : 0; q = f > N / 2 ? jelly(f - s.empty, 0.1) : 0; }
    size(dish, k, q); dish.position.set(x, y, 0.25 + z); dish.rotation.z = tilt; coins.mesh.count = 4;
    for (let i = 0; i < 4; i++) {
      let c = { x: 0, y: 0, k: 0 }; const p = COIN(i, x);
      if (between(f, s.pay - 12, s.pairs)) { const u = clamp((f - s.pay - i * 8 + 12) / 12), fly = u * u * (3 - 2 * u); c = { ...p, x: mix(RIGHT - 0.35, x, fly), y: mix(0.9, p.y, fly) + 1.0 * arc(u), z: 0.25 + z, k: u > 0.01 && k ? CK : 0, a: 6.283 * (1 - fly) }; }
      if (f < s.leave + 6) c = { ...p, y: 0.085 + THICK * 1.45 * (i + 0.5), z: 0.25 + z, k: 1.45 };
      if (f > s.coins - 12) { const sky = drop(f, s.coins + i * 8); c = { ...p, y: 0.085 + THICK * 1.45 * (i + 0.5) + 2.9 * sky, k: sky > 0.99 ? 0 : 1.45 }; }
      coins.place(i, c);
    }
    coins.done();
    // 눕혀 놓은 번호판: 첫 장면에서는 접시 옆, 34박에는 넷플릭스 발 앞
    let pad = { x: 0, k: 0 };
    if (f < s.leave + 6) pad = { x: PRIZE_X + 1.0, z: 0.1 + FAR_AWAY * exit(f, s.leave + 4, 12), k: 1.25, tip: 0.4 };
    if (Math.round(f) >= s.down - 6 && f < s.part) { const u = clamp((f - s.down + 6) / 6) ** 2; pad = { x: mix(LEFT + 0.5, LEFT + 0.42, u), y: 1.25 * (1 - u), z: 0.55, k: 1 - smooth((f - s.tear) / 8), tip: mix(0, -1.25, u) + jelly(f - s.down, 0.25) }; }
    if (f > s.lay - 9) { const u = clamp((f - s.lay + 9) / 9) ** 2; pad = { x: PRIZE_X + 1.0, y: 2.2 * (1 - u), z: 0.1, k: 1.25, tip: mix(-0.5, 0.4, u) - jelly(f - s.lay, 0.25), q: 0.5 * jelly(f - s.empty, 0.06) }; }
    showLaid(pad);
  }

  function placePaper(f) {
    const Y = 1.98, on = between(f, s.contract - 12, s.tear), k = on ? pop(f, s.contract) : 0, swing = 0.03 * Math.sin((f / (4 * BEAT)) * 2 * Math.PI); size(contract, k, jelly(f - s.seal, 0.08)); contract.position.set(0, Y, 0.05); contract.rotation.set(-0.1, 0, swing + 0.05 * Math.sin(f * 1.3) * smooth((f - s.tear + 12) / 12)); contractFace.material.map = f >= s.seal ? SEALED : BLANK;
    const inn = clamp((f - s.seal + 8) / 8) ** 2, out = smooth((f - s.seal - 4) / 10), st = between(f, s.seal - 10, s.seal + 16); size(stamp, st ? smooth((f - s.seal + 10) / 4) * (1 - out) : 0); stamp.position.set(0.12 + 0.5 * out, Y - 0.23 + 0.4 * out, 0.08 + 1.9 * (1 - inn) + 1.2 * out); stamp.rotation.set(-0.1, 0.25 + 0.5 * out, 0);
    halves.forEach((g, i) => { const side = i ? 1 : -1, t = f - s.tear, open = rush(f, s.tear + 8, 9), fall = clamp((t - 14) / 22) ** 2; size(g, t >= 0 && t < 40 ? 1 - smooth((t - 28) / 10) : 0); g.position.set(side * (0.16 * open + 0.25 * fall), Y - 1.1 * fall, 0.05); g.rotation.set(-0.1, side * 0.5 * fall, -side * (0.2 * open + 0.7 * fall)); });
  }

  function placeChart(f) {
    const on = between(f, s.part + 2, s.alone + 4), x = 0.12; chart.visible = on; if (!on) return; chart.position.set(x, 0, FAR_AWAY * exit(f, s.alone + 1, 12));
    const step3 = (t) => (glide(f, s.sink, 9) + glide(f, s.sink + BEAT, 9) + glide(f, s.low, 9)) / 3, u = [glide(f, s.flat, 22), step3(), rush(f, s.jump, 7)]; legs.forEach(({ g }, i) => { g.visible = u[i] > 0.004; g.scale.x = Math.max(u[i], 0.004); });
    const i = u[2] > 0 ? 2 : u[1] > 0 ? 1 : 0, t = u[i]; dot.position.set(mix(PTS[i][0], PTS[i + 1][0], t), mix(PTS[i][1], PTS[i + 1][1], t) + 0.9 * jelly(f - s.jump, 0.12), 0.02); dot.scale.setScalar(pop(f, s.part + 12) * (1 + jelly(f - s.low, 0.2) + jelly(f - s.jump, 0.3)) + 1e-4);
  }

  function placeLanes(f) {
    const end = glide(f, s.solo + 2, 12); lanes.forEach((g, i) => { const k = between(f, s.one, s.solo + 4) ? smooth((f - s.one - i * 3) / 10) * (1 - end) : 0; g.visible = k > 0.01; g.scale.set(Math.max(k, 1e-3), 1, 1); g.position.set(0, i ? LANE : 0.004, 0); });
    const p = between(f, s.halt - 3.5 * BEAT, s.solo + 4) ? pop(f, s.halt - 3 * BEAT, s.solo) : 0; post.visible = p > 0.01; post.position.set(GATE, 0, 0); post.scale.set(1, Math.max(p, 1e-3), 1);
    const a = START + FAR_W, b = START + FAR_L, u = between(f, s.gap - 2, s.solo + 2) ? rush(f, s.gap + 6, 8) * (1 - smooth((f - s.solo + 6) / 6)) : 0; ruler.visible = u > 0.01; ruler.position.set(mix(a, (a + b) / 2, u), LANE - 0.17, 0.3); ruler.scale.set(Math.max((b - a) * u, 1e-3), 1, 1); ends.forEach((e) => { e.scale.x = 1 / Math.max((b - a) * u, 0.05); });
  }

  // 164~168박: 썸네일 장면. 첫 멘트가 커져 잠깐 멈췄다가 첫 장면으로 돌아간다
  const HOLD = 1.394, base = camera.position.clone(), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), UNIT = 6 / ZOOM / 1080;
  const grow = (f) => glide(f, s.big, 11) * (1 - glide(f, N, 14));
  function frameCamera(e) {
    const k = mix(1, HOLD, e), [dx, dy] = [(540 - (540 + HOLD * (470 - 540))) * e, (1230 - (960 + HOLD * (815 - 960))) * e];
    camera.zoom = k; camera.position.copy(base).addScaledVector(right, (-dx * UNIT) / k).addScaledVector(up, (dy * UNIT) / k); camera.updateProjectionMatrix();
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, big = grow(f), here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 4) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY * (1 - big), scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) * (1 - smooth(big * 4)) }); frameCamera(big);
    placeBidders(f); placeReels(f); placeCart(f); placeMoney(f); placePaper(f); placeChart(f); placeLanes(f);
  }

  // ── 화면 글자 ── 물체 이름표: [글, x, y, z, 나타나는 때, 사라지는 때, 색]
  const GREY = '#6e6e73', INK = '#1d1d1f', LOW = -0.2;
  const TAGS = [
    ['넷플릭스', LEFT, LOW, 0.2, s.leave + 14, s.part - 8], ['워너브라더스', 0, LOW, 0.2, s.reel + 4, s.pick - 10], ['파라마운트', RIGHT, LOW, 0.2, s.rival, s.part - 8],
    ['계약서', 0, 2.52, 0, s.contract + 2, s.tear - 4], ['위약금', DISH_X, LOW, 0.2, s.dish, s.owe - 6], ['위약금 4조 원', DISH_X, LOW, 0.2, s.owe, s.part - 8, INK],
    ['넷플릭스', -1.62, LOW, 0.2, s.part + 6, s.alone - 8], ['인수 발표', 0.12, level(100) + 0.24, 0, s.flat, s.alone - 10], ['-18%', 1.24, level(82) - 0.26, 0, s.low, s.alone - 10, INK], ['+10%', 1.72, level(90.2) + 0.28, 0, s.jump, s.alone - 10, INK],
    ['인수', GATE, 3.42, -0.3, s.halt - 2.5 * BEAT, s.solo - 8], ['놓친 쪽', -1.7, LANE + 0.5, 0, s.load + 1.5 * BEAT, s.solo - 8], ['산 쪽', -1.7, 0.5, 0, s.load + 1.5 * BEAT, s.solo - 8], ['24%', START + (FAR_W + FAR_L) / 2, LANE - 0.4, 0.3, s.gap, s.solo - 8, INK],
    ['산 쪽', HOME, LOW, 0.2, s.solo + 6, s.home - 14], ['빚', (f) => HOME(f) + 1.37, LOW, 0.2, s.w3, s.refund + 3 * BEAT], ['더 좋은 회사', 1.35, 1.72, -1.5, s.better, s.gone - 2],
  ].map(([text, x, y, z, from, to, color = GREY]) => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:${color};opacity:0`; el.textContent = text; document.body.append(el); return { el, at: new THREE.Vector3(typeof x === 'number' ? x : 0, y, z), move: typeof x === 'function' ? x : null, from, to }; });
  await document.fonts.load('600 34px "Pretendard"', TAGS.map((t) => t.el.textContent).join(''));
  const poster = document.createElement('div'); poster.style.cssText = 'position:absolute;left:540px;top:623px;opacity:0;text-align:center;white-space:nowrap;font:800 122px/1.16 "Pretendard";letter-spacing:-.045em;color:#1d1d1f';
  poster.innerHTML = '넷플릭스는<br>인수전에서 졌는데,<br><span style="color:#f0654a">4조 원</span>을 받았대요'; document.body.append(poster);
  await document.fonts.load('800 122px "Pretendard"', poster.textContent);
  function showBig(f) {
    const e = grow(f), k = smooth((e - 0.5) / 0.45); poster.style.opacity = k; poster.style.transform = `translate(-50%,-50%) scale(${mix(0.72, 1, k)})`;
    [...document.querySelectorAll('.caption')].slice(0, 2).forEach((el) => { el.style.opacity = 1 - smooth(e / 0.22); });
  }
  const eye = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3(); let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    eye.position.copy(camera.position); eye.quaternion.copy(camera.quaternion); eye.updateMatrixWorld();
    for (const { el, at, move, from, to } of TAGS) { if (move) at.x = move(f); v.copy(at).project(eye); el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = smooth((f - from) / 6) * (1 - smooth((f - to) / 6)); }
    if (!ready) layout(); ready = true; showBig(f);
  }
  function layout() {
    const UP = [84, -10], UNDER = [84, 98], BIG = [104, 102], MAIN = new Set([13, 27, 33]);      // 크게 쓰는 아랫줄: 4조 원이에요, 24% 앞섰대요, 갚아 나가는 거예요
    const all = document.querySelectorAll('.caption'); if (all.length !== 38) throw new Error(`자막은 ${all.length}개인데 38개를 예상했어요`);
    all.forEach((el, i) => {
      const [px, down] = i < 2 ? [[94, -10], [94, 102]][i] : i % 2 === 0 ? UP : MAIN.has(i) ? BIG : UNDER; el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.left = `${MIDDLE}px`; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > 822) throw new Error(`자막이 안전한 칸보다 넓어요(${el.scrollWidth}px): ${el.textContent}`);
    });
  }
  return { update, overlay };
}
