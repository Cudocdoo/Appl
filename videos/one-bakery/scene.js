// "대전 빵집 하나가, 파리바게뜨와 뚜레쥬르보다 더 남겼대요": 노란 차양의 작은 빵집 하나와 회색 가게 수십 개.
//   동전 하나는 약 50억 원. 회색 쪽 11개(542억), 빵집 13개(643억)라 두 탑의 높이가 실제 비율과 거의 같다. 빵 쟁반 열 장과 한 장은 매출(약 10.5배)이다.
//   52박 전에는 가방을 들고 나가는 손님을 보여주지 않는다(답이 샌다). 손님은 모두 빈손이다.
// 산호색은 동전과 진행자의 헤드폰에만 쓴다. 가게에는 글자도 로고도 없다. 제빵 모자를 쓴 까딱늘보가 빵집 주인이다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth, mix, random, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.78, FAR_AWAY = -26, SHOPS = 64;

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['stand', 'carry', 'side', 'hold', 'push', 'shrug', 'fold', 'phone', 'point', 'walk-a', 'look', 'thumb'] });
  const baker = cast.actor(40), crowd = Array.from({ length: 14 }, (_, i) => cast.actor(10 + 2 * i));

  // ── 움직임 ── at은 늘 닿는 순간이다
  const glide = (f, at, long = 12) => { const c = clamp((f - at + long) / long); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const between = (f, a, b) => f > a && f < b;
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
  const hop = (f, beat, high) => high * arc((f - beat * BEAT + 9) / 9);
  const drop = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;     // 1이면 하늘, 0이면 닿았다

  // ── 노란 차양의 빵집 ── 원점은 바닥 가운데. 폭 1.1, 높이 1.05. 문은 오른쪽, 진열창은 왼쪽
  const cream = matte('#e6d5b8'), yellow = matte('#e79a17', { roughness: 0.6 }), white = matte('#f7f0e2'), wood = matte('#9a6a3f'), warm = new THREE.MeshStandardMaterial({ color: '#ffe3a6', emissive: '#ffc861', emissiveIntensity: 0.35, roughness: 0.8 });
  const crust = matte('#c98d45', { roughness: 0.75 }), crumb = matte('#e0ab62', { roughness: 0.9 }), shutter = matte('#a9adb2');
  function awning(parent, w, y, z, stripes, a, b) {                              // 줄무늬 차양: 비스듬한 판 여러 장과 둥근 끝
    const step = w / stripes, g = group(parent); g.position.set(0, y, z); g.rotation.x = 0.62;
    for (let i = 0; i < stripes; i++) { const x = (i - (stripes - 1) / 2) * step, m = i % 2 ? b : a; put(g, box(step * 1.01, 0.025, 0.34, 0.006), m, x, 0, 0.15); const e = put(g, new THREE.CylinderGeometry(step / 2, step / 2, 0.025, 28), m, x, 0, 0.32); e.scale.z = 0.8; }
  }
  const bunShape = new THREE.SphereGeometry(1, 40, 26); { const p = bunShape.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.035 * Math.sin(11 * x + 2) * Math.sin(12 * z) * smooth(y * 2 + 0.6); p.setXYZ(i, x * k, Math.max(y, -0.35) * 0.62 * k + 0.217, z * k); } bunShape.computeVertexNormals(); }
  function createBakery() {
    const g = group(), W = 1.1, H = 1.0, D = 0.6; put(g, box(W, H, 0.05, 0.015), cream, 0, H / 2, -D / 2); for (const e of [-1, 1]) put(g, box(0.05, H, D, 0.015), cream, e * (W / 2 - 0.025), H / 2, 0);
    put(g, box(W + 0.06, 0.07, D + 0.06, 0.02), wood, 0, H + 0.02, 0); put(g, box(W, 0.24, 0.05, 0.012), cream, 0, H - 0.12, D / 2); put(g, box(0.6, 0.3, 0.05, 0.012), cream, -0.22, 0.15, D / 2); put(g, box(0.07, H, 0.05, 0.012), cream, 0.105, H / 2, D / 2); put(g, box(0.07, H, 0.05, 0.012), cream, 0.515, H / 2, D / 2);
    put(g, box(W - 0.08, H - 0.08, 0.02, 0.004), warm, 0, H / 2, -D / 2 + 0.05); put(g, box(0.58, 0.03, 0.2, 0.008), wood, -0.24, 0.31, D / 2 + 0.03);
    [[-0.42, 0], [-0.24, 0], [-0.06, 0]].forEach(([x], i) => { const m = put(g, bunShape, i % 2 ? crumb : crust, x, 0.325, D / 2 + 0.03); m.scale.setScalar(0.08); });
    awning(g, W + 0.1, H - 0.1, D / 2 + 0.0, 9, yellow, white);
    const door = group(g); door.position.set(0.48, 0, D / 2); put(door, box(0.34, 0.74, 0.04, 0.012), wood, -0.17, 0.38, 0); put(door, box(0.22, 0.36, 0.046, 0.01), warm, -0.17, 0.5, 0); put(door, new THREE.SphereGeometry(0.022, 16, 12), yellow, -0.3, 0.32, 0.035);
    const blind = put(g, box(W - 0.06, 0.84, 0.03, 0.008), shutter, 0, 0.42, D / 2 + 0.06); blind.visible = false; blind.geometry.translate(0, -0.42, 0); blind.position.y = 0.84;
    return { g, door, blind };
  }
  const main = createBakery(), branches = [0, 1, 2, 3].map(createBakery);

  // ── 회색 가게 떼와 작은 노란 가게 ── 한 채를 합쳐 한꺼번에 찍는다. 폭 1
  function tiny(wall, roof, dark) {
    const paint = (geo, color, x, y, z, rx = 0) => { const q = geo.index ? geo.toNonIndexed() : geo; q.rotateX(rx); q.translate(x, y, z); const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
    const b = (w, h, d) => new THREE.BoxGeometry(w, h, d); return mergeGeometries([paint(b(1, 0.92, 0.6), wall, 0, 0.46, 0), paint(b(1.06, 0.07, 0.66), roof, 0, 0.95, 0), paint(b(1.08, 0.03, 0.34), roof, 0, 0.74, 0.42, 0.55), paint(b(0.5, 0.34, 0.02), dark, -0.17, 0.42, 0.305), paint(b(0.24, 0.58, 0.02), dark, 0.29, 0.29, 0.305)]);
  }
  const swarm = (geo) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), SHOPS); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); let n = 0; const o = new THREE.Object3D();
    return { start: () => { n = 0; }, put: (x, y, z, k, q = 0, turn = 0) => { if (k < 0.01) return; o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.set(k * (1 + q * 0.4), k * (1 - q), k * (1 + q * 0.4)); o.updateMatrix(); m.setMatrixAt(n++, o.matrix); }, done: () => { m.count = n; m.instanceMatrix.needsUpdate = true; } }; };
  const grays = swarm(tiny('#cfd3d8', '#858c95', '#5f666f')), golds = swarm(tiny('#e6d5b8', '#e79a17', '#8a5c34'));

  // ── 빵 쟁반 ── 쟁반 한 장에 빵 셋. 폭 0.62
  const steel = plastic('#c3c8ce', { roughness: 0.4 });
  function createTray() { const g = group(); put(g, box(0.64, 0.022, 0.24, 0.008), steel, 0, 0.011, 0); for (let i = 0; i < 3; i++) put(g, bunShape, i % 2 ? crumb : crust, (i - 1) * 0.2, 0.02, 0).scale.setScalar(0.092); return g; }
  const trays = Array.from({ length: 10 }, createTray), single = createTray();
  const hero = group(); put(hero, bunShape, crust).scale.setScalar(0.48); for (let i = 0; i < 90; i++) { const a = 2.4 * i, r = 0.44 * Math.sqrt((i + 0.5) / 90), h = 0.48 * (0.62 * Math.sqrt(Math.max(0, 1 - (r / 0.49) ** 2)) + 0.217), m = put(hero, new THREE.DodecahedronGeometry(0.03 + 0.022 * random(i, 1), 0), crumb, r * Math.cos(a), h, r * Math.sin(a)); m.rotation.set(6 * random(i, 2), 6 * random(i, 3), 0); }
  const paper = matte('#ffffff', { roughness: 0.9 }), tag = group(); put(tag, box(0.92, 0.42, 0.03, 0.02), matte('#3d444c'), 0, 0.26, 0); put(tag, box(0.96, 0.05, 0.16, 0.015), wood, 0, 0.03, 0);
  { const m = put(tag, new THREE.PlaneGeometry(0.86, 0.36), new THREE.MeshBasicMaterial({ map: drawing(0.86, 0.36, 700, (pen, w, h) => { pen.fillStyle = '#3d444c'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#fff'; pen.font = '700 190px Pretendard, sans-serif'; pen.fillText('1,700', w / 2, h / 2 + 8); }), toneMapped: false }), 0, 0.26, 0.018); m.castShadow = false; }

  // ── 갈색 종이 가방 ── 폭 0.34, 높이 0.4. 빵이 위로 살짝 보인다
  const kraft = matte('#c39a68', { roughness: 0.9 }), fold = matte('#a98253'), cord = matte('#efe5d2');
  function createBag() {
    const g = group(); put(g, box(0.34, 0.38, 0.2, 0.008), kraft, 0, 0.19, 0); put(g, box(0.345, 0.03, 0.205, 0.006), fold, 0, 0.365, 0); for (const x of [-0.08, 0.08]) put(g, bunShape, crumb, x, 0.36, 0).scale.setScalar(0.078);
    for (const z of [-0.085, 0.085]) { const m = put(g, new THREE.TorusGeometry(0.075, 0.009, 8, 26, Math.PI), cord, 0, 0.375, z); m.scale.y = 1.35; } put(g, new THREE.CylinderGeometry(0.075, 0.075, 0.006, 32), cord, 0, 0.19, 0.1).rotation.x = Math.PI / 2; return g;
  }
  const bags = crowd.map(createBag), gift = createBag();

  // ── 백화점 ── 큰 건물이 오른쪽 아래에 환한 빈자리를 비워 두고 내민다
  const store = group(), stone = matte('#dfe1e4'), pane = matte('#aeb8c2', { roughness: 0.4 }), slate = matte('#8d949c'); put(store, box(1.5, 2.0, 0.6, 0.03), stone, 0, 1.0, -0.1); put(store, box(1.58, 0.1, 0.7, 0.03), slate, 0, 2.03, -0.1); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) put(store, box(0.16, 0.2, 0.02, 0.006), pane, (i - 2.5) * 0.23, 0.95 + r * 0.27, 0.205); put(store, box(1.5, 0.08, 0.66, 0.02), slate, 0, 0.72, -0.05);
  const slot = group(store); put(slot, box(0.9, 0.62, 0.02, 0.008), warm, 0, 0.33, 0); for (const e of [-1, 1]) put(slot, box(0.04, 0.64, 0.4, 0.01), slate, e * 0.46, 0.32, 0.18); put(slot, box(0.96, 0.04, 0.42, 0.01), slate, 0, 0.655, 0.18); put(slot, box(0.96, 0.03, 0.42, 0.01), white, 0, 0.015, 0.18);

  // ── 휴대폰과 사진 ──
  const black = plastic('#2e3238', { roughness: 0.3 }), phone = group(); put(phone, box(0.13, 0.23, 0.02, 0.012), black); put(phone, new THREE.CylinderGeometry(0.018, 0.018, 0.008, 20), pane, 0.035, 0.08, 0.012).rotation.x = Math.PI / 2;
  const shot = new THREE.MeshBasicMaterial({ map: drawing(0.3, 0.3, 500, (pen, w, h) => { pen.fillStyle = '#fff3d6'; pen.fillRect(0, 0, w, h); pen.fillStyle = '#c98d45'; pen.beginPath(); pen.ellipse(w / 2, h * 0.56, w * 0.34, h * 0.23, 0, 0, 7); pen.fill(); pen.fillStyle = '#e6b46d'; for (let i = 0; i < 26; i++) { pen.beginPath(); pen.arc(w * (0.27 + 0.46 * random(i, 1)), h * (0.4 + 0.2 * random(i, 2)), 5, 0, 7); pen.fill(); } }), toneMapped: false });
  const photos = [0, 1, 2, 3].map(() => { const g = group(); put(g, box(0.3, 0.35, 0.012, 0.006), paper); put(g, new THREE.PlaneGeometry(0.25, 0.25), shot, 0, 0.03, 0.008).castShadow = false; return g; });

  // ── 동전 ──
  const coins = createCoins(scene, 60); let used = 0; const coin = (o) => coins.place(used++, o);
  const CK = 1.05, CH = THICK * CK;

  // ── 제빵 모자 ── 머리 위에 얹는다
  const cloth = matte('#dfe3e8', { roughness: 0.95 }), hat = group(baker.body); put(hat, new THREE.CylinderGeometry(0.2, 0.185, 0.14, 44), cloth, 0, 0.05, 0); put(hat, new THREE.CylinderGeometry(0.192, 0.19, 0.05, 44), yellow, 0, 0.012, 0); put(hat, new THREE.SphereGeometry(0.17, 32, 20), cloth, 0, 0.17, 0); for (let i = 0; i < 8; i++) { const q = (i / 8) * 2 * Math.PI; put(hat, new THREE.SphereGeometry(0.1, 24, 16), cloth, 0.14 * Math.cos(q), 0.165, 0.12 * Math.sin(q)); }
  const HAT = { side: 505, thumb: 508, look: 510 };

  const ROW = { left: -0.36, right: 0.5 };              // 쟁반과 동전 탑의 자리
  function placeShops(f, w) {
    grays.start(); golds.start();
    // 0~4: 뒤에 회색 가게가 줄줄이 선다. 4~8: 오른쪽을 가득 채운다
    const early = w > -14 && w < s.sell + 4;
    if (early) for (let i = 0; i < 42; i++) {
      const col = i % 6, r = Math.floor(i / 6), first = i < 32, lane = Math.floor(i / 8), at0 = [0, s.gray1, s.gray2, s.gray3][lane], at = s.fill + 4 + i - 32, gx = 0.12 + col * 0.285, gz = 0.6 - r * 0.6;
      const u = first ? rush(w, at0) : 1, move = first ? glide(w, s.leave + 6 + Math.round(i * 0.7), 13) : 1, inn = first ? 1 : smooth((w - at + 5) / 5), away = exit(w, s.sell - 1 + 4 * random(i, 1), 9);
      grays.put(mix(-1.4 + (i % 8) * 0.4 + 0.2 * (lane % 2), gx, move), (first ? 0 : 0.5 * drop(w, at, 7)) + 0.25 * arc(first ? move : 0), mix(-3.4 - 1.5 * lane, gz, move) + FAR_AWAY * (1 - u) + FAR_AWAY * away, mix(0.34, 0.24, move) * inn, jelly(w - (first ? at0 : at), 0.18));
    }
    if (between(f, s.leave - 2, s.sell + 4)) for (let i = 0; i < 16; i++) { const col = i % 4, r = Math.floor(i / 4), at = s.many - 8 + i, back = glide(f, s.sell - 1, 9); golds.put(mix(-1.5 + col * 0.285, -1.25, back), 0.4 * drop(f, at, 7), mix(0.6 - r * 0.6, -0.2, back), 0.24 * smooth((f - at + 5) / 5) * (1 - back), jelly(f - at, 0.18)); }
    // 8~32: 두 회사의 가게 둘. 26박에 뒤로 작은 가맹점들이 선다
    if (between(f, s.sell - 12, s.bun + 2)) {
      const z = FAR_AWAY * (1 - rush(f, s.sell)) + FAR_AWAY * exit(f, s.bun, 12); [[1.05, -0.1], [1.42, 0.25]].forEach(([x, z0], i) => grays.put(x, 0.0, z0 + z, 0.46, jelly(f - s.sell, 0.08) + jelly(f - s.sweep - 2 * i, 0.06) + jelly(f - s.share, 0.08)));
      for (let i = 0; i < 5; i++) { const at = s.share + 4 + i * 6; grays.put(0.72 + i * 0.235, 0.4 * drop(f, at - 6, 7), 0.85 + z, 0.2 * smooth((f - at + 11) / 5), jelly(f - at + 6, 0.18) + jelly(f - at - 8, 0.14)); }
    }
    // 64~72: 회색 가게들이 멀어진다
    if (between(f, s.line - 14, s.line2 + 12)) for (let i = 0; i < 24; i++) { const col = i % 8, r = Math.floor(i / 8); grays.put(-1.4 + col * 0.4 + 0.2 * (r % 2), 0, -3.2 - r * 1.5 + FAR_AWAY * (1 - rush(f, s.line - 4)) + 1.7 * FAR_AWAY * exit(f, s.line2 + r * 4, 14), 0.34, jelly(f - s.line - col, 0.1)); }
    grays.done(); golds.done();
  }

  function placeBakery(f, w) {
    let k = 0, x = 0, z = 0, y = 0, q = 0, open = 0; const W = w;
    if (w > s.off - N - 16 && w < s.many - 3) { const m = glide(w, s.leave + 8, 13); x = mix(0.52, -1.06, m); z = 0; k = mix(0.8, 0, smooth((w - s.many + 13) / 8)) * smooth((W - s.again + N + 14) / 5); z = FAR_AWAY * (1 - rush(w, s.again - N + 2, 15)); q = jelly(w - s.again + N - 2, 0.1) + jelly(w - s.gray1, 0.05) + jelly(w - 2.5 * BEAT, 0.06); }
    if (between(f, s.sell - 12, s.bun + 2)) { x = -1.22; z = -0.15 + FAR_AWAY * exit(f, s.bun, 12); k = 0.62 * smooth((f - s.sell + 8) / 8); q = jelly(f - s.sell, 0.12) + jelly(f - s.rise, 0.14) + jelly(f - s.both, 0.1) + jelly(f - 25 * BEAT, 0.08); }
    if (between(f, s.grow - 14, s.home + 2)) {
      const side = glide(f, s.snap, 14), cen = glide(f, s.line2, 16), off = glide(f, s.store, 14), ret = glide(f, s.back + 6, 14); k = 0.86; x = mix(mix(mix(mix(0, -0.92, off), 0, ret), -1.0, side), -0.55, cen); z = FAR_AWAY * (1 - rush(f, s.grow)) + FAR_AWAY * exit(f, s.home, 12) - 0.25;
      q = jelly(f - s.grow, 0.1) + jelly(f - s.alone, 0.06) + jelly(f - s.open, 0.2) + jelly(f - s.hop, 0.16) + jelly(f - s.pay, 0.05) + (between(f, s.open + 2, s.snap - 8) ? jelly((f - s.open) % 8, 0.03) : 0); y = 0.22 * arc((f - s.hop + 10) / 10);
      open = f > s.open - 1 ? (1 - (1 - clamp((f - s.open + 1) / 5)) ** 3) : 0;
    }
    for (const b of [19, 50.5]) { q += 0.09 * arc((f - b * BEAT) / 7); y += 0.1 * arc((f - b * BEAT + 8) / 8); }   // 가만히 있는 사이 한 번 들썩인다
    size(main.g, k, q); main.g.position.set(x, y, z); main.g.rotation.y = 0.0; main.door.rotation.y = 1.9 * open + jelly(f - s.open - 4, 0.3);
    branches.forEach((b, i) => {
      const at = s.grow + 8 + i * 14, on = between(f, at - 12, s.alone + 14), px = [-0.92, 0.92, -0.5, 0.5][i], pz = [-0.3, -0.3, -1.6, -1.6][i], shut = s.shut + i * 8, away = exit(f, s.alone + 2 + 2 * i, 12);
      size(b.g, on ? 0.62 : 0, jelly(f - at, 0.14) + jelly(f - shut, 0.1)); if (!on) return; b.g.position.set(px, 1.6 * drop(f, at, 11), pz + FAR_AWAY * away); const v = clamp((f - shut + 6) / 6) ** 2; b.blind.visible = v > 0.01; b.blind.scale.y = Math.max(v, 0.01);
    });
  }

  function placeGoods(f) {
    // 쟁반: 저쪽 열 장, 이쪽 한 장
    trays.forEach((g, i) => { const at = s.sell + 2 + i * 5, on = between(f, at - 12, s.sweep + 14), away = exit(f, s.sweep + 2 + i * 0.5, 12); size(g, on ? 0.98 : 0, jelly(f - at, 0.16) + jelly(f - s.stare - i * 0.6, 0.05)); if (!on) return; g.position.set(ROW.right + 3.8 * away, i * 0.135 + 2.6 * drop(f, at), 0.3); g.rotation.set(0, 0.12 * (random(i, 1) - 0.5), -away * 0.6); });
    { const at = s.sell + 8, on = between(f, at - 12, s.sweep + 14); size(single, on ? 0.98 : 0, jelly(f - at, 0.2) + jelly(f - 10.5 * BEAT, 0.1)); if (on) single.position.set(ROW.left - 3.6 * exit(f, s.sweep + 6, 12), 2.6 * drop(f, at) + hop(f, 13, 0.12), 0.3); }
    // 동전 탑: 11개와 13개
    if (between(f, s.coins - 14, s.bun + 4)) {
      const gone = exit(f, s.bun, 12), tower = (n, x, when, from) => { for (let i = 0; i < n; i++) { const at = when(i); if (f < at - 10) continue; const u = clamp((f - at + 10) / 10), wave = 0.05 * arc((f - s.both - i * 1.2 + 6) / 10) * i * 0.35 + (n === 11 ? 0.05 * arc((f - 18 * BEAT - i + 5) / 9) * i * 0.35 : i > 10 ? (0.16 + 0.12 * (i - 11)) * arc((f - 24.5 * BEAT + 11) / 11) : 0); coin({ x: x + 0.012 * Math.sin(i * 2.3), y: CH * (i + 0.5) + from * (1 - u * u) + wave, z: 0.3 + FAR_AWAY * gone, turn: i, k: CK, a: 0.4 * (1 - u) }); } };
      tower(11, ROW.right, (i) => s.coins + i * 4, 2.2); tower(13, ROW.left, (i) => s.rise + 2 + i * 3, 2.2);
      for (let i = 0; i < 5; i++) { const at = s.share + 10 + i * 6, u = clamp((f - at + 12) / 12); if (u > 0 && u < 1) coin({ x: mix(1.15, 0.72 + i * 0.235, u), y: mix(0.45, 0.12, u) + 0.55 * arc(u), z: mix(0.2, 0.85, u), stand: 1, turn: 6 * u, k: 0.42 }); }   // 가맹점 몫. 탑의 동전은 줄지 않는다(이미 나눈 뒤의 숫자다)
    }
    // 빵 하나와 가격표
    const on = between(f, s.bun - 14, s.grow + 2); size(hero, on ? 1 : 0, jelly(f - s.bun, 0.16) + jelly(f - s.tag, 0.07) + jelly(f - s.spin - 4, 0.08)); if (on) { hero.position.set(0.12, 0.02 + 0.28 * arc((f - s.spin + 8) / 12), 0.2 + FAR_AWAY * (1 - rush(f, s.bun)) + 15 * exit(f, s.grow, 11)); hero.rotation.set(0.25, 0.4 + 6.28 * glide(f, s.spin + 4, 14), 0); }
    const t = between(f, s.tag - 10, s.grow + 2); size(tag, t ? 0.9 : 0, jelly(f - s.tag, 0.18) + jelly(f - s.spin - 4, 0.06)); if (t) { tag.position.set(1.02 + 3.4 * exit(f, s.grow, 11), 2.4 * drop(f, s.tag), 0.35); tag.rotation.y = -0.16; }
    // 만 원에 4원, 13원: 아주 작은 동전이 톡
    [[s.pay, 0.62, 0.9, 0.13, s.snap - 6], [s.ad, -0.42, 0.85, 0.2, s.line - 4]].forEach(([at, x, z, k, end]) => { if (!between(f, at - 14, end + 6)) return; const u = clamp((f - at + 14) / 14); coin({ x: mix(x - 0.5, x, u), y: 0.24 * k * 1.6 + mix(0.5, 0, u) + 0.5 * arc(u) + 0.12 * arc((f - at) / 8), z, stand: 1, turn: 0.2 + 9 * u, k: k * 1.6 * (1 - smooth((f - end) / 5)) }); });
    // 백화점이 빈자리를 내민다
    const d = between(f, s.store - 14, s.back + 14); size(store, d ? 0.95 : 0, jelly(f - s.store, 0.06) + jelly(f - s.fold, 0.04)); if (d) { store.position.set(0.78, 0, -0.5 + FAR_AWAY * (1 - rush(f, s.store)) + FAR_AWAY * exit(f, s.back + 8, 14)); store.rotation.y = -0.12; slot.position.z = 0.2 + 0.42 * glide(f, s.offer, 9) - 0.42 * glide(f, s.back, 9) + 0.1 * arc((f - s.fold - 8) / 10); }
    // 사진이 날아가면 손님이 온다
    photos.forEach((g, i) => { const from = s.snap + 6 + i * BEAT, at = s.join + i * BEAT, u = clamp((f - from) / (at - from)); size(g, u > 0 && u < 1 ? 0.9 * smooth(u * 5) * (1 - smooth((u - 0.8) * 5)) : 0); g.position.set(mix(-0.1, 0.62 + i * 0.4, u), 0.55 + 0.9 * arc(u), 0.7); g.rotation.set(0, 6.28 * smooth(u), 0.3 * (1 - u)); });
  }

  // ── 가방을 들고 나가는 손님들 ── [떠나는 때(박), 가는 방향 x, z]. z가 크면 화면 쪽으로 스쳐 간다
  const OUT = [[52, 3.9, 0.6], [52, -3.9, 0.7], [52.5, 2.7, 12.2], [52.75, 3.9, 1.6], [53, -3.9, 1.7], [53.25, -2.9, 12.2], [53.75, 3.9, 0.9], [54, -3.9, 0.9], [54.5, 2.8, 12.2], [54.75, -3.9, 1.8], [55, 3.9, 1.8], [55.75, 3.9, 0.7], [56, -3.9, 0.8], [56.25, -2.8, 12.2]];
  const stride = (f) => (Math.floor(Math.round(f) / 8) % 2 ? 'walk-a' : 'side');
  function person(i, o, bag) {
    crowd[i].place(o); const g = bags[i], on = bag && (o.scale ?? 1) > 0.01; size(g, on ? 0.74 * (o.scale / 0.6) * bag : 0); if (!on) return;
    const front = o.pose === 'carry', e = o.flip ? -1 : 1, [hx] = crowd[i].at(front ? 262 : 790, 700); g.position.set(o.x + e * hx * o.scale, (o.y ?? 0) + 0.07 * o.scale, (o.z ?? 0) + 0.12); g.rotation.set(0, front ? 0.2 : e * 0.5, 0.05 * Math.sin((o.beatF ?? 0) / 5));
  }
  function placePeople(f, w) {
    const F = Math.round(f), hide = { pose: 'stand', scale: 0 }; crowd.forEach((_, i) => person(i, hide, 0));
    let b = null; const step = (a, c) => F >= a && F < c;
    // 0~4: 빵집 앞 손님. 85박에 들어와 처음으로 이어진다
    if (w > s.again - N - 20 && w < s.leave + 8) { const at = s.again - N + 6, walk = w < at; person(0, { pose: walk ? stride(f) : 'side', flip: true, x: 1.3 + 2.6 * (1 - rush(w, at, 24)) + 2.8 * exit(w, s.leave + 7, 11), z: 0.35, scale: 0.6, squash: jelly(w - at, 0.06) + jelly(w - 1.5 * BEAT, 0.05), head: 0, y: hop(w, 3, 0.1) }, 0); }
    if (between(f, s.stare - 14, s.bun + 2)) { const up = f > s.rise - 2, z = 0.75 + FAR_AWAY * exit(f, s.bun, 12); b = { pose: F < s.both ? 'side' : 'shrug', x: -0.92, z, y: hop(f, s.stare / BEAT, 0.25) + hop(f, 23.5, 0.12), scale: 0.5 * smooth((f - s.stare + 10) / 7), squash: jelly(f - s.stare, 0.12) + jelly(f - s.coins, 0.04) + jelly(f - s.rise - 2, 0.08) + jelly(f - s.both, 0.12), head: up ? 6 * arc((f - s.rise) / 60) : 14 * arc((f - 12.75 * BEAT) / 18), lean: 0 }; }
    if (between(f, s.bun - 14, s.grow + 2)) b = { pose: F < s.tag ? 'stand' : 'point', x: -0.85 - 3 * (1 - rush(f, s.bun + 4)) - 3 * exit(f, s.grow - 2, 10), z: 0.2, scale: 0.72, squash: jelly(f - s.bun - 4, 0.07) + jelly(f - s.tag, 0.1) + jelly(f - s.spin, 0.05), y: 0 };
    if (between(f, s.grow - 8, s.snap - 6)) {
      const off = glide(f, s.store + 2, 14), ret = glide(f, s.back + 8, 14), aside = f > s.open - 2 ? glide(f, s.open + 2, 7) : 0, pose = F < s.shut ? 'hold' : F < s.shut + 24 ? 'side' : F < s.store + 4 ? 'stand' : F < s.fold ? 'side' : F < s.open - 1 ? 'fold' : 'thumb';
      b = { pose, flip: F >= s.shut + 8 && F < s.shut + 16, x: mix(mix(0, -0.35, off), 0, ret) - 0.78 * aside, z: 0.75, scale: 0.62 * smooth((f - s.grow + 8) / 8), y: 0.14 * arc((f - s.grow + 6) / 12) + 0.16 * arc(aside), squash: jelly(f - s.grow - 6, 0.1) + [0, 1, 2, 3].reduce((q, i) => q + jelly(f - s.grow - 8 - i * 14, 0.05) + jelly(f - s.shut - i * 8, 0.07), 0) + jelly(f - s.alone, 0.05) + jelly(f - s.fold, 0.12) + jelly(f - s.open - 2, 0.1) + jelly(f - s.pay, 0.06) };
      if (f > s.snap - 14) b.scale *= 1 - smooth((f - s.snap + 14) / 7);
    }
    if (between(f, s.open - 1, s.snap + 4)) OUT.forEach(([at, tx, tz], i) => {
      const t = f - at * BEAT, long = tz > 5 ? 38 : 34, u = t / long; if (t < -1 || u > 1) return; const front = tz > 5, away = exit(f, s.snap + 2, 8), v = front ? u ** 1.7 : u ** 1.1;
      person(i, { pose: front ? 'carry' : stride(f + i * 3), flip: tx < 0, x: mix(0.27, tx, front ? u ** 0.5 : v) * (1 + away), z: mix(0.15, tz, Math.min(1, front ? v : u * 1.5)), y: 0.07 * arc((((t + i) % 8) + 8) % 8 / 8), scale: mix(0.4, 0.6, clamp(u * 3)) * smooth(t / 3 + 0.4), lean: front ? 0.05 * Math.sin(t / 2.5) : 0, squash: 0, beatF: f }, 1);
    });
    // 58~72: 빵을 찍는 손님, 뒤로 이어지는 줄
    if (between(f, s.snap - 14, s.home + 2)) {
      const cen = glide(f, s.line2, 16), z0 = FAR_AWAY * exit(f, s.home, 12);
      for (let i = 0; i < 9; i++) {
        const early = i < 5, at = i === 0 ? s.snap : early ? s.join + (i - 1) * BEAT : s.line2 + (i - 5) * 8, x1 = i === 0 ? -0.2 : 0.36 + i * 0.31 - 0.15, x2 = 0.24 + (i % 5) * 0.31, r = Math.floor(i / 5), x = mix(x1, x2, cen), enter = rush(f, at, 14); if (f < at - 14) continue;
        const pose = i === 0 && F < s.line ? 'phone' : 'side', click = i === 0 ? [0, 1, 2, 3].reduce((q, n) => q + jelly(f - s.snap - 6 - n * BEAT, 0.05), 0) : 0;
        person(i, { pose: f < at ? stride(f) : pose, flip: pose === 'side', x: (early ? x : x2 + (r ? 0.18 : 0)) + 3.4 * (1 - enter), z: (early ? mix(0.35, 0.3, cen) : 0.95) + z0, scale: 0.56, squash: click + jelly(f - at, 0.08) + jelly(f - s.hop - i, 0.09) + jelly(f - s.line - i, 0.05), y: 0.1 * arc((f - 67.5 * BEAT - i * 1.5) / 9) }, 0);
      }
      if (f > s.line2 - 12) b = { pose: F < s.hop - 1 ? 'stand' : 'hold', x: -1.22, z: 0.6 + z0, scale: 0.56 * smooth((f - s.line2 + 12) / 9), squash: jelly(f - s.line2, 0.1) + jelly(f - 68 * BEAT, 0.07) + jelly(f - s.hop, 0.1), y: 0.12 * arc((f - s.line2 + 9) / 9) };
    }
    baker.place(b ?? hide); if (b) { const px = HAT[b.pose] ?? 511, [hx, hy] = baker.at(px, 176); hat.position.set((hx + (b.head ?? 0) * 0.0019), hy + baker.card.position.y, 0.03); hat.rotation.set(-0.05, 0, b.pose === 'side' ? -0.03 : 0); }
    const ph = between(f, s.snap - 14, s.line); size(phone, ph ? 0.9 * 1 : 0); if (ph) { const [hx, hy] = crowd[0].at(512, 590); phone.position.copy(crowd[0].group.position).add(new THREE.Vector3(hx * 0.56, hy * 0.56, 0.22)); phone.rotation.set(-0.15, 0, 0.0); }
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= N / 2 && f >= s.home - 14 ? f - N : f, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 8) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    used = 0; placeShops(f, w); placeBakery(f, w); placeGoods(f); placePeople(f, w); coins.mesh.count = used; coins.done();
    // 마지막: 진행자 옆의 빵 봉투
    const on = f >= s.home - 12 && f < s.again + 8; size(gift, on ? 1.5 * (1 - smooth((f - s.again + 2) / 7)) : 0, jelly(f - s.home, 0.16) + jelly(f - s.bag1, 0.12) + jelly(f - s.bag2, 0.12)); if (on) { gift.position.set(0.42, 2.8 * drop(f, s.home) + hop(f, s.bag1 / BEAT, 0.22) + hop(f, s.bag2 / BEAT, 0.22), 0.1); gift.rotation.y = -0.25 + 0.5 * glide(f, s.bag1, 9) - 0.5 * glide(f, s.bag2, 9); }
  }

  // ── 화면 글자 ──
  let ready = false;
  function overlay(frameNo) {
    update(frameNo);
    if (ready) return; ready = true;
    const UP = [84, -14], UNDER = [84, 96], PLACE = { 0: [94, -44], 1: [90, 68], 2: [94, 180], 10: [128, 106], 21: UP };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i] ?? (i % 2 ? UP : UNDER);
      el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
