// "환불하려던 그 옷, 아직 집에 있죠?": 얇은 달력은 짧은 환불 기간, 두꺼운 달력은 긴 환불 기간이다.
//   36박 전에는 두 옷장을 똑같이 둔다(답이 샌다). 나간 상자 넷과 둘은 실제 비율이 아니다.
// 산호색은 동전과 진행자의 헤드폰에만 쓴다. 옷을 산 사람은 헤드폰 없는 까딱늘보이고, 한 달째부터 니트를 입고 있다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.62, FAR_AWAY = -26;
const WORN = '../../still-here/img/worn-';           // 니트를 입은 동작 그림 (dress.py)
const COIN = 0.5, H = THICK * COIN * 1.2;

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['side', 'push', 'look', ...['side', 'push', 'look', 'sleep', 'walk-a'].map((n) => WORN + n)] }), hero = cast.actor(8), crowd = [cast.actor(6), cast.actor(6), cast.actor(6)];

  // ── 움직임 ── at은 늘 닿는 순간이다
  const glide = (f, at, long = 12) => { const c = clamp((f - at + long) / long); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;
  const drop = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const pop = (f, from, to = 1e9) => { const c = clamp((f - from + 5) / 9) - 1; return (f < from - 5 ? 0 : 1 + 2.4 * c ** 3 + 1.4 * c ** 2) * (1 - clamp((f - to + 6) / 6) ** 2); };
  const between = (f, a, b) => f > a && f < b;
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };

  // ── 재질 ──
  const knitMap = drawing(1, 1, 256, (p, w) => {      // 뜨개 무늬: V자 코가 줄지어 있다
    p.fillStyle = '#e0a92f'; p.fillRect(0, 0, w, w); const n = 8, c = w / n; p.lineCap = 'round';
    for (let x = 0; x < n; x++) for (let y = -1; y <= n; y++) for (const e of [-1, 1]) { p.strokeStyle = e > 0 ? '#efc050' : '#d39a22'; p.lineWidth = c * 0.32; p.beginPath(); p.moveTo((x + 0.5) * c, (y + 0.95) * c); p.lineTo((x + 0.5 + e * 0.32) * c, (y + 0.25) * c); p.stroke(); }
  }); knitMap.wrapS = knitMap.wrapT = THREE.RepeatWrapping;
  const wool = (u, v = u) => { const map = knitMap.clone(); map.repeat.set(u, v); map.needsUpdate = true; return matte('#ffffff', { map, roughness: 0.95 }); };
  const knit = wool(4.5), knitTube = wool(5, 1.4), rib = matte('#c98f1c', { roughness: 0.95 });
  const carton = matte('#cda270'), inner = matte('#b58a5a'), tape = matte('#ead9ba'), wood = matte('#dcc9ae'), pale = matte('#efe5d4'), steel = plastic('#aeb8c1', { roughness: 0.4, metalness: 0.2 }), white = plastic('#f4f5f6', { roughness: 0.55 }), navy = plastic('#33465c', { roughness: 0.45 }), sky = plastic('#8fb9d6', { roughness: 0.45 }), edge = matte('#d5dadf');

  // ── 상자 ── open: 뚜껑이 열린 정도(0~1)
  function createBox(parent = scene, w = 0.5, h = 0.36, d = 0.4) {
    const g = group(parent), t = 0.018; put(g, box(w, t, d, 0.005), inner, 0, t / 2, 0);
    for (const e of [-1, 1]) { put(g, box(w, h, t, 0.006), carton, 0, h / 2, e * (d - t) / 2); put(g, box(t, h, d, 0.006), carton, e * (w - t) / 2, h / 2, 0); }
    const strip = put(g, box(0.07, h * 0.3, 0.004, 0.001), tape, 0, h * 0.85, d / 2 + 0.002);
    const flaps = [-1, 1].map((e) => { const p = group(g); p.position.set(e * (w / 2 - 0.004), h, 0); put(p, box(w / 2, t, d, 0.006), carton, -e * w / 4, 0, 0); put(p, box(0.036, 0.004, d, 0.001), tape, -e * (w / 2 - 0.018), t / 2 + 0.001, 0); return p; });
    return { g, h, set(open) { flaps.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * 2.25 * open; }); strip.visible = open < 0.3; } };
  }

  // ── 니트 ── 펼친 모습. 폭 약 0.9, 높이 약 0.62. 목이 (0, 0)이다
  const cut = new THREE.Shape(); cut.moveTo(-0.1, 0); cut.quadraticCurveTo(0, -0.075, 0.1, 0); cut.lineTo(0.24, -0.045); cut.quadraticCurveTo(0.31, -0.08, 0.335, -0.17); cut.lineTo(0.42, -0.46); cut.lineTo(0.315, -0.49); cut.lineTo(0.235, -0.235); cut.lineTo(0.235, -0.58); cut.lineTo(-0.235, -0.58); cut.lineTo(-0.235, -0.235); cut.lineTo(-0.315, -0.49); cut.lineTo(-0.42, -0.46); cut.lineTo(-0.335, -0.17); cut.quadraticCurveTo(-0.31, -0.08, -0.24, -0.045); cut.closePath();
  const FLATKNIT = new THREE.ExtrudeGeometry(cut, { depth: 0.035, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 20 });
  const NECK = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.105, 0.006, 0.05), new THREE.Vector3(0, -0.085, 0.075), new THREE.Vector3(0.105, 0.006, 0.05)), 24, 0.018, 10);
  function createKnit(parent = scene) {
    const g = group(parent); put(g, FLATKNIT, knit); put(g, NECK, rib); put(g, box(0.49, 0.055, 0.082, 0.02), rib, 0, -0.575, 0.018);
    for (const e of [-1, 1]) { const m = put(g, box(0.125, 0.05, 0.08, 0.018), rib, e * 0.367, -0.47, 0.018); m.rotation.z = e * 0.28; } return g;
  }
  // 상자 안의 개킨 니트. 소매 하나가 앞으로 넘어와 있다
  function createFolded(parent, sleeve = true) {
    const g = group(parent); put(g, box(0.4, 0.1, 0.3, 0.045), knit, 0, 0.05, 0); put(g, box(0.38, 0.09, 0.28, 0.04), knit, 0, 0.13, 0); put(g, new THREE.TorusGeometry(0.075, 0.018, 12, 36).rotateX(-Math.PI / 2 + 0.25), rib, 0, 0.18, 0.02);
    if (sleeve) { const path = new THREE.CatmullRomCurve3([[0.02, 0.14, 0.05], [0.07, 0.2, 0.16], [0.09, 0.17, 0.235], [0.1, 0.05, 0.265], [0.12, -0.07, 0.262]].map((p) => new THREE.Vector3(...p))); put(g, new THREE.TubeGeometry(path, 40, 0.045, 16), knitTube); const c = put(g, new THREE.CylinderGeometry(0.046, 0.043, 0.05, 20), rib, 0.124, -0.09, 0.262); c.rotation.z = 0.15; }
    return g;
  }
  // ── 달력 ── 종이가 두꺼울수록 기간이 길다
  const sheet = drawing(0.42, 0.44, 900, (p, w, h) => {
    p.fillStyle = '#fbfbfa'; p.fillRect(0, 0, w, h); p.fillStyle = '#8fb9d6'; p.fillRect(0, 0, w, h * 0.2);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { p.fillStyle = '#c3cbd3'; p.beginPath(); p.roundRect(w * (0.09 + c * 0.142), h * (0.29 + r * 0.165), w * 0.1, h * 0.1, 8); p.fill(); }
  });
  const face = new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.9, side: THREE.DoubleSide }), PAGE = new THREE.PlaneGeometry(0.42, 0.44, 12, 12);
  function createCalendar(parent = scene) {
    const g = group(parent), stack = group(g); put(g, box(0.5, 0.035, 0.34, 0.014), wood, 0, 0.018, 0); put(g, box(0.48, 0.52, 0.035, 0.014), wood, 0, 0.29, -0.12);
    const foot = put(g, box(0.5, 0.034, 0.5, 0.014), wood, 0, 0.0175, 0.12), lines = Array.from({ length: 9 }, () => put(stack, box(0.424, 0.444, 0.042, 0.004), white, 0, 0.29, 0)), front = put(stack, PAGE, face, 0, 0.29, 0), hook = put(g, box(0.3, 0.03, 0.05, 0.01), steel, 0, 0.525, -0.08); front.castShadow = false;
    lines.forEach((m, i) => { if (i % 2) m.material = edge; });
    return { g, front, set(thick) { const n = Math.round(thick * 9), depth = 0.044; foot.visible = n > 4; lines.forEach((m, i) => { m.visible = i < Math.max(n, 0); m.position.z = -0.08 + i * depth; }); front.visible = n > 0; front.position.z = -0.058 + (n - 1) * depth; hook.scale.z = (0.06 + Math.max(0, n - 1) * depth) / 0.05; hook.position.z = -0.08 + Math.max(0, n - 1) * depth * 0.5; } };
  }
  const calendar = createCalendar(), pair = [createCalendar(), createCalendar()], loose = Array.from({ length: 6 }, () => put(scene, PAGE, face));
  // 뜯긴 종이 한 장: at에 떨어져 나와 나풀거리며 이쪽으로 스쳐 간다
  function tear(m, f, at, from, k, side = 1, long = 26) {
    const u = (f - at) / long; m.visible = u > 0 && u < 1; if (!m.visible) return;
    m.position.set(from[0] + side * (0.5 * u + 1.5 * u ** 3), from[1] + 0.28 * k * arc(u * 0.8) - 0.75 * u ** 2, from[2] + 0.12 + 2.6 * u ** 2); m.rotation.set(-0.7 * u - 0.5 * Math.sin(u * 7), 0.4 * Math.sin(u * 6) * side - 0.35 * (1 - u), -side * 0.9 * u); m.scale.setScalar(k * (1 - 0.7 * smooth((u - 0.7) / 0.3)));
  }

  // ── 가게 ── 계산대와 줄무늬 차양
  const shop = group(); put(shop, box(0.72, 0.4, 0.34, 0.025), pale, 0, 0.2, 0); put(shop, box(0.8, 0.045, 0.42, 0.016), wood, 0, 0.42, 0); for (const x of [-0.33, 0.33]) put(shop, box(0.035, 1.02, 0.035, 0.01), steel, x, 0.51, -0.16);
  for (let i = 0; i < 6; i++) { const m = put(shop, box(0.145, 0.03, 0.44, 0.012), i % 2 ? white : sky, (i - 2.5) * 0.14, 1.0, 0.03); m.rotation.x = 0.42; const hem = put(shop, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), i % 2 ? white : sky, (i - 2.5) * 0.14, 0.915, 0.235); hem.castShadow = false; }

  // ── 옷장 둘 ── 세 칸씩 두 줄. 상자는 똑같이 여섯 개
  const CX = 0.27, CY = 0.32, SHELF = 0.045;
  function createWardrobe() {
    const g = group(), W = CX * 3 + 0.05, HH = CY * 2 + 0.09; for (let i = 0; i < 3; i++) put(g, box(W, 0.03, 0.32, 0.01), wood, 0, SHELF + i * CY, 0); for (let i = 0; i < 4; i++) put(g, box(0.026, HH - 0.06, 0.32, 0.008), wood, (i - 1.5) * CX, HH / 2, 0); put(g, box(W, HH - 0.06, 0.015, 0.005), pale, 0, HH / 2, -0.155);
    const cells = Array.from({ length: 6 }, (_, i) => { const x = ((i % 3) - 1) * CX, y = SHELF + 0.015 + Math.floor(i / 3) * CY, b = createBox(g, 0.21, 0.19, 0.2), k = createKnit(g), bar = put(g, new THREE.CylinderGeometry(0.006, 0.006, 0.2, 10), steel, x, y + 0.262, 0.03); bar.rotation.z = Math.PI / 2; b.set(0); return { x, y, b, k, bar }; });
    return { g, cells };
  }
  const wardrobes = [createWardrobe(), createWardrobe()], WX = 0.6;
  // 나가는 칸과, 옷이 남는 칸의 박자. 왼쪽은 넷, 오른쪽은 둘이 나간다
  const OUT = [{ 0: 0, 5: 0.5, 2: 1, 3: 1.5 }, { 4: 0, 2: 1 }].map((o, w) => Object.fromEntries(Object.entries(o).map(([i, b]) => [i, (w ? s.keep : s.open) + b * BEAT])));
  const STAY = [{ 1: s.open + 2 * BEAT, 4: s.open + 2.5 * BEAT }, { 0: s.hang, 1: s.hang + BEAT / 2, 3: s.hang + BEAT, 5: s.hang + 1.5 * BEAT }];
  // 기다리는 동안 두 옷장이 번갈아 들썩인다. 양쪽이 똑같아야 답이 새지 않는다
  const NUDGE = [0, 1, 2].map((i) => s.long + BEAT * 1.5 + i * BEAT), nudge = (f, side, power) => NUDGE.reduce((q, at) => q + jelly(f - at - side * 8, power), 0), hop = (f, side) => NUDGE.reduce((y, at) => y + 0.035 * arc((f - at - side * 8 + 7) / 7), 0);
  function placeWardrobes(f) {
    wardrobes.forEach((w, side) => {
      const at = side ? s.long : s.short, on = between(f, at - 6, s.near + 2), e = side ? 1 : -1, z = FAR_AWAY * exit(f, s.near + 1, 13); size(w.g, on ? pop(f, at) * 1.08 : 0, jelly(f - at, 0.1) + (side ? 0 : jelly(f - s.open, 0.08)) + nudge(f, side, 0.06)); w.g.position.set(e * WX, 0, z);
      const c = pair[side]; size(c.g, on ? pop(f, at + 4) * 0.78 : 0, jelly(f - at - 4, 0.1) + nudge(f, side, 0.1)); c.set(side ? 1 : 0.12); c.g.position.set(e * WX - (side ? 0.06 : 0), 0.8 + 0.8 * drop(f, at + 4, 8) + hop(f, side), z); c.g.rotation.y = -0.62;
      if (!on) return;
      w.cells.forEach(({ x, y, b, k, bar }, i) => {
        const out = OUT[side][i], stay = STAY[side][i], shake = between(f, s.shake, s.hush) ? 0.075 * Math.sin((f - s.shake) * 1.25 + (i % 3)) * Math.exp(-((f - s.shake) % BEAT) / 5) : 0;
        const u = out === undefined ? 0 : clamp((f - out + 2) / 17); b.g.position.set(x + e * 2.6 * u ** 2.2, y + 0.5 * arc(u * 0.7) * (u > 0 ? 1 : 0), 0.02 + 4.6 * u ** 1.6); b.g.rotation.set(-1.1 * u, e * 1.4 * u, shake);
        const open = stay === undefined ? 0 : clamp((f - stay + 5) / 5); size(b.g, u >= 1 ? 0 : 1 - open ** 2); b.set(0);
        size(k, stay === undefined || f < stay - 2 ? 0 : 0.3 * pop(f, stay)); k.position.set(x, y + 0.222, 0.05); k.rotation.z = jelly(f - stay, 0.5) || 0; bar.visible = stay !== undefined && f > stay - 2;
      });
    });
  }

  // ── 연구 스물한 편 ── 1/4박에 한 편씩 쌓인다
  const cover = drawing(0.42, 0.54, 700, (p, w, h) => { p.fillStyle = '#fbfbfa'; p.fillRect(0, 0, w, h); p.fillStyle = '#5b6b7c'; p.fillRect(w * 0.12, h * 0.1, w * 0.62, h * 0.05); p.fillRect(w * 0.12, h * 0.18, w * 0.4, h * 0.05); p.fillStyle = '#ccd3da'; for (let i = 0; i < 9; i++) p.fillRect(w * 0.12, h * (0.32 + i * 0.065), w * (i % 4 === 3 ? 0.45 : 0.76), h * 0.022); });
  const papers = Array.from({ length: 21 }, (_, i) => { const g = group(); put(g, box(0.62, 0.03, 0.46, 0.006), i % 3 === 1 ? sky : i % 3 ? edge : white); const top = put(g, new THREE.PlaneGeometry(0.46, 0.62).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cover, roughness: 0.9 }), 0, 0.0165, 0); top.castShadow = false; return g; });
  function placePapers(f) {
    papers.forEach((g, i) => { const at = s.study + i * 4, on = between(f, at - 14, s.short + 4); g.visible = on; if (!on) return;
      const u = clamp((f - at + 14) / 14), a = random(i, 4) * 2 * Math.PI, away = 1 - u ** 1.8, split = exit(f, s.short + 3, 12), e = i % 2 ? 1 : -1; g.position.set(1.9 * Math.cos(a) * away + e * 3 * split, 0.016 + i * 0.033 + (0.5 + 0.9 * random(i, 5)) * away, (i % 2 ? 4.2 : -7) * away); g.rotation.set(0.9 * away, 0.35 * (random(i, 6) - 0.5) + 2.2 * away, 0.5 * away * e); size(g, 1, 0); });
  }

  // ── 동전 ──
  const coins = createCoins(scene, 12), c = new THREE.Object3D(); let used = 0;
  const lay = (x, y, z, { stand = 0, turn = 0, tip = 0, k = 1 } = {}) => { c.position.set(x, y, z); c.rotation.set(stand * Math.PI / 2, turn, tip, 'YZX'); c.scale.set(COIN * k, COIN * 1.2 * k, COIN * k); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); };

  // ── 까딱늘보의 상자, 달력, 가게 ──
  const parcel = createBox(), folded = createFolded(parcel.g), knitInHand = createKnit(hero.body), returns = [0, 1, 2].map(() => createBox(scene, 0.34, 0.27, 0.3)), QX = [0.02, -0.5, -1.02], TOWER = 6;
  function placeQueue(f) {   // 8~20: 셋이 상자를 밀고 와 동전을 받아 간다. 상자는 가게 옆에 쌓인다
    const on = between(f, s.queue - 14, s.pile + 6), F = Math.round(f);
    crowd.forEach((a, i) => { const at = s.queue + i * BEAT, paid = s.refund + i * BEAT, u = rush(f, at, 14), gone = exit(f, s.pile + 1 + (2 - i), 12); a.place({ pose: F >= paid ? 'side' : 'push', x: mix(QX[i] - 2.6, QX[i] - 0.13, u) - 3.4 * gone, z: 0.05 * i, y: 0.05 * Math.abs(Math.sin(u * 9)) * (1 - u) + 0.05 * arc((f - paid) / 9), scale: on ? 0.52 : 0, squash: jelly(f - at, 0.1) + jelly(f - paid, 0.06), flip: F >= s.pile - 6 }); });
    returns.forEach((b, i) => { const at = s.queue + i * BEAT, land = s.pile + i * BEAT, u = rush(f, at, 14), v = clamp((f - land + 12) / 12), go = exit(f, s.study - 2, 12), vis = between(f, at - 14, s.study); size(b.g, vis ? 0.92 : 0, jelly(f - at, 0.08) + jelly(f - land, 0.14)); b.set(0);
      const from = [mix(QX[i] - 2.35, QX[i] + 0.17, u), 0, 0.2], to = [0.42, i * 0.25, 0.1]; b.g.position.set(mix(from[0], to[0], smooth(v)), mix(0, to[1], smooth(v)) + 0.75 * arc(v), mix(from[2], to[2], v) + FAR_AWAY * go); b.g.rotation.y = [0.12, -0.1, 0.06][i] * v + 2 * Math.PI * 0 * v; });
  }
  function placeShop(f) {
    const first = between(f, s.queue - 13, s.study), second = between(f, s.back - 2, s.home); if (!first && !second) { shop.visible = false; return; }
    const x = first ? mix(0.92, -0.24, glide(f, s.pile + 2, 14)) : mix(3.2, 0.95, rush(f, s.arrive, 58)), z = first ? FAR_AWAY * (1 - rush(f, s.queue - 1, 12)) + FAR_AWAY * exit(f, s.study - 2, 12) : FAR_AWAY * exit(f, s.home - 2, 12);
    size(shop, first ? 1 : 0.95, jelly(f - s.queue, 0.06) + [0, 1, 2].reduce((q, i) => q + jelly(f - s.refund - i * BEAT, 0.05), 0) + jelly(f - s.arrive, 0.05)); shop.position.set(x, 0, z - 0.1); return { x, z };
  }
  const COINHOP = [s.arrive + 8, s.glance + 16, s.glance + 32, s.past + 16];
  function placeCoins(f) {
    used = 0; const at = shop.visible ? shop.position : null;
    for (let i = 0; i < 3; i++) { const paid = s.refund + i * BEAT, u = clamp((f - paid + 9) / 9); if (between(f, paid - 9, s.pile + 4)) lay(mix(0.8, QX[i] + 0.02, u) - 3.4 * exit(f, s.pile + 1 + (2 - i), 12), mix(0.62, 0.36, u) + 0.5 * arc(u), 0.3, { stand: 1, turn: 0.35 + 5 * (1 - u) }); }
    if (between(f, s.pile - 12, s.study) && at) for (let n = 0; n < TOWER; n++) {   // 가게의 동전 탑이 낮아진다
      const off = s.drain + (TOWER - 1 - n) * 8, t = n >= 1 ? clamp((f - off) / 16) : 0; if (t >= 1) continue; const land = s.pile + 6 + n * 3; if (f < land - 9) continue;
      lay(-1.02 - 1.7 * t ** 1.6, H * (n + 0.5) + 1.6 * drop(f, land, 9) + 0.25 * arc(t * 0.9), 0.15 + 1.6 * t ** 2 + FAR_AWAY * exit(f, s.study - 2, 12), { stand: smooth(t * 3), turn: 4 * t });
    }
    if (between(f, s.back, s.home) && at) lay(at.x + 0.12, 0.443 * 0.95 + 0.115 + COINHOP.reduce((y, at) => y + 0.09 * arc((f - at + 9) / 9), 0), at.z + 0.13, { stand: 1, turn: 0.35 + 0.25 * Math.sin((f / BEAT) * Math.PI) * (f > s.arrive ? 1 : 0) });
    while (used < 12) { c.position.set(0, -5, 0); c.scale.setScalar(1e-4); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); } coins.done();
  }

  const HX = -0.42, HK = 0.8, BX = 0.42, HOME = [0.42, 1.06];   // 이야기의 자리, 첫 장면의 상자와 달력 자리
  function placeHero(f) {
    const F = Math.round(f), POSES = [[s.day1, 'side'], [s.day2, 'look'], [s.month, 'sleep'], [s.back, 'push'], [s.glance, 'look'], [s.turn, 'walk-a']], k = POSES.findLastIndex(([at]) => F >= at), on = between(f, s.day1 - 14, s.past + 2);
    const [since, pose] = POSES[Math.max(k, 0)], next = POSES[Math.max(k, 0) + 1]?.[0] ?? 1e9, p = { pose, x: HX, scale: on ? HK : 0, squash: k > 0 || f > s.day1 - 2 ? jelly(f - since, 0.09) : 0, bends: [], turn: Math.max(0.9 * clamp((f - next + 4) / 4) ** 2, k > 0 ? 0.9 * (1 - clamp((f - since + 1) / 4)) ** 2 : 0) };
    if (k <= 0) { p.x = mix(-2.7, HX, rush(f, s.day1, 14)); p.turn = 0.9 * clamp((f - next + 4) / 4) ** 2; }
    const u = rush(f, s.arrive, 58); if (f >= s.back) p.x = mix(HX, -0.36, u);
    if (pose === 'push') { p.y = 0.045 * Math.abs(Math.sin(((f - s.back) / BEAT) * Math.PI)) * (f < s.arrive ? 1 : 0); p.lean = -0.03; }
    if (pose === 'sleep') p.bends.push({ x: 500, y: 640, r: 190, dy: 7 * Math.sin(((f - since) / (2 * BEAT)) * Math.PI * 2) });
    if (pose === 'look') p.head = f < s.glance ? -10 * smooth((f - since - 8) / 6) : 16 * smooth((f - s.glance - 9) / 6) - 30 * smooth((f - s.glance - 25) / 6);
    if (pose === 'walk-a') { const v = clamp((f - s.turn) / (s.past - s.turn)), w = Math.floor((F - s.turn) / (BEAT / 2)); p.flip = true; p.pose = w % 2 ? 'side' : 'walk-a'; p.x = -0.36 - 0.35 * v - 2.6 * v ** 4; p.z = 0.5 * v + 5.2 * v ** 3; p.y = 0.05 * Math.abs(Math.sin(((f - s.turn) / (BEAT / 2)) * Math.PI)); if (F > s.turn + 5) p.turn = 0; p.squash = 0; }
    if (F >= s.month) p.pose = WORN + p.pose;           // 한 달째부터는 니트를 입고 있다
    hero.place(p);
    const held = F >= s.day2 && F < s.month; size(knitInHand, held ? 0.86 : 0); if (held) { const [x, y] = hero.at(372, 520); knitInHand.position.set(x - 0.12, y + 0.03, 0.1); knitInHand.rotation.set(0, 0.25 * Math.sin((f - s.day2) / 6) * Math.exp(-(f - s.day2) / 18), 0.14 * Math.sin((f - s.day2) / 5) * Math.exp(-(f - s.day2) / 14)); }
    return p;
  }
  function placeParcel(f, w) {
    let x = HOME[0], z = 0.05, k = 0, q = 0, open = 1, full = true, y = 0;
    if (w < s.leave + 1 && w > s.again - N - 14) { k = 1; z += FAR_AWAY * (1 - rush(w, s.again - N)) + FAR_AWAY * exit(w, s.leave, 12); q = jelly(w - s.again + N, 0.1) + jelly(w, 0.05) + jelly(w - s.tear1, 0.05); }
    else if (between(f, s.near - 13, s.home)) {
      k = 1; full = Math.round(f) < s.day2; x = mix(0, BX, glide(f, s.day1, 14)); z = FAR_AWAY * (1 - rush(f, s.near)) + FAR_AWAY * exit(f, s.home - 1, 12); q = jelly(f - s.near, 0.12) + jelly(f - s.arrive, 0.06) + jelly(f - s.shut, 0.16);
      open = 1 - glide(f, s.shut, 7); if (f > s.back) x = mix(BX, 0.24, rush(f, s.back + 8, 10)) ; if (f < s.day1 - 8) y = 0;
    }
    size(parcel.g, k, q); parcel.g.position.set(x, y, z); parcel.g.rotation.y = -0.2 * (f > s.back - 1 && f < s.home ? 0.4 : 1); parcel.set(open); folded.visible = full; folded.position.set(0, 0.17, 0); folded.rotation.y = 0;
  }
  function placeCalendar(f, w) {
    let x = HOME[1], z = -0.12, k = 0, y = 0, thick = 0.45, q = 0, ry = -0.62;
    if (w < s.queue && w > s.again - N - 10) {           // 첫 장면 → 가운데로 와서 두꺼워진다
      const m = glide(w, s.leave + 4, 14); x = mix(HOME[1], 0, m); k = mix(0.86, 1.25, m); y = 0; z = FAR_AWAY * (1 - rush(w, s.again + 8 - N)) - 0.12 + 12 * exit(w, s.queue - 1, 11);
      const n = [0, 1, 2].filter((i) => w >= s.slap + i * BEAT).length; thick = w < s.tear0 ? 0.45 : w < s.tear1 ? 0.34 : 0.23; if (n) thick = 0.23 + 0.257 * n; q = [0, 1, 2].reduce((a, i) => a + jelly(w - s.slap - i * BEAT, 0.12), 0) + jelly(w - s.tear0, 0.05) + jelly(w - s.tear1, 0.05);
    } else if (between(f, s.day1 - 12, s.back + 2)) { x = 1.06; k = 0.72; z = -0.15 + FAR_AWAY * (1 - rush(f, s.day1)) + FAR_AWAY * exit(f, s.back, 12); thick = f < s.day2 ? 1 : f < s.month ? 0.9 : Math.max(0.23, 0.78 - 0.11 * Math.floor((f - s.month) / 8)); q = [s.day2, s.month].reduce((a, b) => a + jelly(f - b, 0.06), 0); }
    else if (between(f, s.home - 13, s.last + 26)) { x = 0.55; k = 1; z = -0.1 + FAR_AWAY * (1 - rush(f, s.home)) + FAR_AWAY * exit(f, s.last + 24, 12); thick = f < s.last ? 0.12 : 0; q = jelly(f - s.home, 0.08) + jelly(f - s.last, 0.07); }
    size(calendar.g, k, q); calendar.g.position.set(x, y, z); calendar.g.rotation.y = ry; calendar.set(thick);
    loose.forEach((m) => { m.visible = false; });
    const from = [HOME[1], 0.27, 0.02]; if (w < s.tear1 + 28) { tear(loose[0], w, s.tear0, from, 0.86, 1); tear(loose[1], w, s.tear1, from, 0.86, 1); }
    [0, 1, 2].forEach((i) => { const at = s.slap + i * BEAT, u = clamp((w - at + 11) / 11); if (w > at - 11 && w < at) { const m = loose[2 + i]; m.visible = true; m.scale.setScalar(1.25); m.position.set((i - 1) * 1.6 * (1 - u), 0.37 + 0.7 * (1 - u), mix(3.6, 0.1, u ** 0.8)); m.rotation.set(0.5 * (1 - u), ry * u + (i - 1) * 0.8 * (1 - u), (1 - i) * 0.7 * (1 - u)); } });
    if (between(f, s.day1, s.back + 10)) { const src = [1.06, 0.24, 0.1]; tear(loose[0], f, s.day2, src, 0.72); tear(loose[1], f, s.month, src, 0.72); [1, 2, 3].forEach((i) => tear(loose[1 + i], f, s.month + i * 8, src, 0.72)); }
    if (between(f, s.last, s.last + 40)) tear(loose[5], f, s.last, [0.55, 0.3, 0.05], 1, -1, 34);
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= N / 2 ? f - N : f, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 8) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeQueue(f); placeShop(f); placeCoins(f); placePapers(f); placeWardrobes(f); placeHero(f); placeParcel(f, w); placeCalendar(f, w);
  }

  // ── 화면 글자 ── 이름표
  const tag = (text) => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:#6e6e73;opacity:0;'; el.textContent = text; document.body.append(el); return el; };
  const names = [tag('짧은 기간'), tag('긴 기간')], lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    names.forEach((el, i) => { lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set((i ? 1 : -1) * WX, 1.42, 0).project(lens); el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = smooth((f - (i ? s.long : s.short) - 4) / 6) * (1 - smooth((f - s.near + 12) / 6)); });
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], PLACE = { 0: [94, -14], 1: [94, 108], 13: [128, 30], 16: [94, 30], 6: [84, 30], 17: [94, 30] };
    for (const [a, b] of [[2, 3], [4, 5], [7, 8], [9, 10], [11, 12], [14, 15], [18, 19], [20, 21], [22, 23]]) { PLACE[a] = TOP; PLACE[b] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
