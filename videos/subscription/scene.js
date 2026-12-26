// "구독료 줄이는 방법, 알려드릴게요.": 산호색 동전이 저절로 나가는 구독료다. 구독 상자는 재생 세모가 있는 작은 네모.
// 움직임의 규칙: 박자마다 까딱이지 않는다. 가만히 있다가 뜻이 있는 한 번만 움직이고, 앞뒤 깊이로 들어오고 나간다.
//   끊는 사람은 돌아서서 멀리 가거나 이쪽으로 우르르 나오고, 돈은 늘 보는 사람 쪽으로 새어 나온다.
// 36박(답) 전에는 새 카드, 빈 번호 칸, 지갑이 보이지 않는다. 34~36박에는 시간이 멈추고 카메라만 옆으로 돈다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, random } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, RADIUS } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.8, HOME_X = 0.82;                  // 처음과 마지막의 자리
const T = 0.44, STEP = 0.47;                          // 구독 상자의 크기와 쌓는 간격
const SMALL = 0.6, CELL = 0.283;                      // 열 줄로 늘어설 때의 배율과 간격
const MUTED = ['#8fa3bb', '#a9b7a2', '#b7a7b9', '#9db4ba', '#c0b49e', '#8d9cae', '#a5b0c8', '#9caf9f', '#b3a9a2', '#94aab0'];
const CARD = '#4f5d70';

export async function createScene({ scene, camera, renderer, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;

  // ── 카메라 ── 가까이서 넓게 본다. 가운데 물체의 크기는 다른 편과 같고, 앞뒤 움직임만 크게 느껴진다
  const FOV = 40, PITCH = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), aim = new THREE.Vector3(0, look.targetY, 0), eye = new THREE.Vector3();
  function placeCamera(near = 1, orbit = 0) {
    const d = FAR * near; eye.set(d * Math.cos(PITCH) * Math.sin(orbit), aim.y + d * Math.sin(PITCH), d * Math.cos(PITCH) * Math.cos(orbit)); camera.position.copy(eye); camera.lookAt(aim);
  }
  camera.fov = FOV; camera.updateProjectionMatrix(); placeCamera(); const HOME_EYE = eye.clone();
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });

  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const gone = (f, at, long = 8) => 1 - rise(f, at, long);                      // at에 다 사라져 있다
  const glide = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long) => 1 - (1 - clamp((f - at + long) / long)) ** 3;    // 빠르게 와서 at에 스르르 선다
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const sum = (list, fn) => list.reduce((q, x, i) => q + fn(x, i), 0);
  const tiny = (k) => Math.max(k, 1e-4);
  // 찌그러짐은 프레임과 프레임 사이(반 프레임 앞)에서 시작한다. 한 프레임 안에서 시작하면 두 겹으로 찍힌다
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));
  // 보는 사람의 눈에서 물체를 잇는 선을 따라 멀어진다. 화면의 자리는 그대로인데 아득히 작아진다
  const beyond = (p, t) => ({ x: p.x + (p.x - HOME_EYE.x) * t, y: p.y + (p.y - HOME_EYE.y) * t, z: (p.z ?? 0) + ((p.z ?? 0) - HOME_EYE.z) * t });

  // ── 바닥 틈 ── 틈으로 빠지는 물체는 바닥 아래를 잘라 낸다
  renderer.localClippingEnabled = true;
  const sinks = { clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], clipShadows: true };
  const hole = new THREE.Group(); scene.add(hole);
  const oval = (w, d, color, y) => { const r = d / 2, p = new THREE.Shape(); p.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); p.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); const m = put(hole, new THREE.ShapeGeometry(p, 24), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 0, y, 0); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = false; };
  oval(1.5, 0.42, '#c9cfd8', 0.003); oval(1.42, 0.34, '#2b3038', 0.005);
  const WALLET_OUT = -1.95;
  function placeHole(f) {
    const open = (a, b) => rise(f, a + 5, 5) * gone(f, b, 5);
    const [x, z, k] = f < s.newCard ? [0, 0, open(s.drop + 3, s.sink + 15)] : f < s.home ? [0, 0, open(s.periscope - 5, s.half + 2.4 * BEAT)] : [WALLET_OUT, -0.5, 0.72 * open(s.peek + 5, s.lost + 13)];
    hole.visible = k > 0.01; hole.position.set(x, 0, z); hole.scale.set(tiny(k), 1, tiny(k));
  }

  // ── 구독 상자 ── 이름도 상표도 없이 세모 하나
  const M = 100, o = new THREE.Object3D(), tint = new THREE.Color();
  const pool = (geometry, material) => { const mesh = new THREE.InstancedMesh(geometry, material, M); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const tri = new THREE.Shape(); tri.moveTo(-0.062, -0.09); tri.lineTo(0.1, 0); tri.lineTo(-0.062, 0.09); tri.closePath();
  const face = new THREE.ExtrudeGeometry(tri, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.016, bevelSegments: 3 }); face.translate(0, 0, 0.082);
  const bodies = pool(box(T, T, 0.17, 0.075), plastic('#ffffff', { roughness: 0.42 })), faces = pool(face, matte('#ffffff', { roughness: 0.5 }));
  for (let i = 0; i < M; i++) bodies.setColorAt(i, tint.set(MUTED[i % 10]));
  // x, y는 상자 바닥의 가운데
  function tile(i, { x = 0, y = 0, z = 0, k = 1, q = 0, a = 0, turn = 0, rx = 0 }) {
    const h = (T / 2) * k * (1 - q); o.position.set(x, y + h, z); o.rotation.set(rx, turn, a, 'YZX'); o.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k))); o.updateMatrix(); bodies.setMatrixAt(i, o.matrix); faces.setMatrixAt(i, o.matrix);
  }
  // 우르르: 이쪽으로 튀어나와 보는 사람 옆을 스쳐 지나간다
  function burst(f, at, i, p) {
    const u = (f - at) / 15; if (u <= 0) return p; if (u >= 1) return { ...p, k: 0 };
    const side = i % 2 ? 1 : -1, go = u * u * (1.6 - 0.6 * u), lift = 1.9 + 1.5 * random(i, 3);
    return { ...p, x: mix(p.x, side * 3.3, go), y: mix(p.y, lift, u ** 1.4), z: mix(p.z ?? 0, 8.5, go), a: -side * 1.1 * u, turn: side * 0.7 * u, rx: -0.5 * u };
  }
  // 조용히: 돌아서서 제자리 구멍 속으로 아득히 멀어진다
  function leave(f, at, p) {
    const t = f - at; if (t <= 0) return p; const u = clamp((t - 5) / 17); if (u >= 1) return { ...p, k: 0 };
    return { ...p, ...beyond(p, 5 * u ** 1.7), turn: Math.PI * glide(t / 9), k: p.k * (1 - smooth((u - 0.75) / 0.25)) };
  }
  const PILE = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]].map(([x, y]) => ({ x: x * STEP, y: y * (T + 0.005) }));
  const BLOCK = [0, 2, 3, 4, 7, 5, 1, 6].map((n) => ({ x: ((n % 4) - 1.5) * STEP, y: Math.floor(n / 4) * (T + 0.005) }));   // 더미의 상자가 여덟 칸으로 자리를 바꾼다
  const TWO = [36, 63], MANY = [24, 57, 72, 45, 81, 18, 66, 33], RAISED = [3, 6];
  function placeTiles(f) {
    for (let i = 0; i < M; i++) tile(i, { y: -5, k: 0 });
    if (f < s.train - 14 || f > s.lost) for (let i = 0; i < 8; i++) {           // 0~12박과 73박부터
      const g = f < N / 2 ? f + N : f, at = i < 6 ? s.pile[i] : N + s.eight + 2, u = rush(g, at, 13); if (g < at - 13) continue;
      const p = PILE[i] ?? BLOCK[i], c = f < N / 2 ? glide((f - s.leave + 6) / 14) : 0, swap = f < N / 2 && i < 6 ? glide((f - s.eight + 7) / 10) : 0;
      let v = { x: mix(HOME_X * (i < 6 ? 1 - c : 0) + p.x, BLOCK[i].x, swap), y: mix(p.y, BLOCK[i].y, swap), z: -24 * (1 - u) + 0.7 * arc(swap) * (i % 2 ? 1 : -1), k: 1, q: jelly(g - at, 0.1) };
      if (i === 5 && f < N / 2) {                                               // 밀어내면 저 멀리 점이 됐다가, 아무 일 없었다는 듯 돌아와 앉는다
        const away = glide((f - s.push + 3) / 17), back = clamp((f - s.back + 14) / 14);
        if (away > 0 && back < 1) { const far = back ? 4.2 * (1 - glide(back * 1.15)) : 4.2 * away, b = beyond(v, far); v = { ...v, ...b, z: b.z + 2.6 * arc((back - 0.45) / 0.55), y: b.y + 0.35 * arc((back - 0.45) / 0.55), turn: back ? 0 : 0.5 * arc(away) }; }
        v.q += jelly(f - s.back, 0.16);
      } else if (i < 5 && f < N / 2) v.q += jelly(f - s.back, 0.06);
      tile(i, f < N / 2 ? burst(f, s.spill[[2, 0, 5, 3, 6, 1, 7, 4][i]], i, v) : v);
    }
    if (f > s.train - 15 && f < s.reader + 2) for (let i = 0; i < 100; i++) {   // 12~28박: 한 줄로 와서 펼쳐지고, 백 개가 된다
      const c = i % 10, r = Math.floor(i / 10), open = glide((f - s.fan + 2 - Math.abs(c - 4.5) * 1.3) / 12) * (1 - glide((f - s.fold - Math.abs(4.5 - c) * 0.8) / 8)), cell = (c - 4.5) * CELL;
      if (!r) {
        const come = rush(f, s.train, 15), off = clamp((f - s.fold - 9) / 7) ** 2, n = RAISED.indexOf(c);
        const z = -24 * (1 - come) - 34 * off - 0.2 * Math.abs(c - 4) * (1 - open), up = n >= 0 ? rise(f, s.raise[n] + 7, 6) * gone(f, s.eat, 6) : 0;   // 값이 오른 둘만 고개를 들어 본다. 나머지는 꿈쩍도 안 한다
        tile(i, { x: cell * open, z, turn: Math.PI * 2 * glide((f - s.check[c] + 4) / 11), k: SMALL * (f > s.reader - 1 ? 0 : 1), rx: -0.42 * up, q: n >= 0 ? jelly(f - s.raise[n], 0.2) + jelly(f - s.eat, -0.22) : 0 }); continue;
      }
      const at = s.grid[r - 1], up = rise(f, at + 3, 6) * gone(f, s.row - (9 - r) * 0.4, 6); if (f < at - 3 || up <= 0) continue;
      let v = { x: cell, y: (r - 1 + up) * CELL * (f > s.row - 11 ? gone(f, s.row, 10) : 1), z: -0.22 * (1 - up), k: SMALL, q: 0 };
      const a = TWO.indexOf(i), m = MANY.indexOf(i);
      if (a >= 0) v = f < s.refill - 9 ? leave(f, s.two[a], v) : { ...v, ...beyond(v, 4 * (1 - rush(f, s.refill + a * 3, 10))) };
      if (m >= 0) v = burst(f, s.many[m], i + m, v);
      tile(i, v);
    }
    if (f > s.queue - 17 && f < s.periscope) for (let i = 0; i < 5; i++) {      // 48~52박: 저 멀리서 걸어와 줄을 서고, 셋은 돌아서 왔던 길로 간다
      const at = s.queue + [6, 2, 0, 3, 7][i], n = [4, 0, 2].indexOf(i), t = n >= 0 ? f - s.quit[n] + 4 : -1, u = clamp((t - 5) / 19), come = rush(f, at, 17), last = gone(f, s.periscope - 1, 5);
      tile(i, { x: (i - 2) * 0.62 * (1 + 0.25 * (1 - come)), z: -2.6 - 26 * (1 - come) - 30 * u ** 1.6, y: 0.05 * Math.abs(Math.sin(u * 14)) + 0.04 * Math.abs(Math.sin((1 - come) * 16)), k: (1 - smooth((u - 0.7) / 0.3)) * last, turn: Math.PI * glide(t / 9), q: jelly(f - at, 0.08) });
    }
    if (f > s.sort - 13 && f < s.home + 2) for (let i = 0; i < 5; i++) {        // 57~60박: 보고 싶은 둘만 앞으로, 나머지는 뒤로 물러난다
      const keep = i === 1 || i === 3, come = rush(f, s.sort + Math.abs(i - 2), 13), go = glide((f - s.forward + 7) / 14), off = keep ? 0 : clamp((f - s.forward - 10) / 18) ** 1.6, last = glide((f - s.pair + 12) / 13), exit = clamp((f - s.home + 9) / 9) ** 2;
      let v = { x: (i - 2) * 0.62, y: 0, z: -24 * (1 - come) + (keep ? 0.8 * go : -7 * go - 26 * off), k: 1 - smooth((off - 0.75) / 0.25) };
      if (i === 3) v = { x: mix(v.x, 1.0, last), y: 0, z: mix(v.z, 0, last) - 26 * exit, k: mix(1, 1.45, last) * (f > s.home ? 0 : 1), q: sum(s.flow, (at) => jelly(f - at - 13, -0.07)) + jelly(f - s.vanish - 9, -0.1) };
      else if (keep) v = last < 1 ? burst(f, s.pair - 13, 0, v) : { k: 0 };
      tile(i, v);
    }
    for (const m of [bodies, faces]) m.instanceMatrix.needsUpdate = true;
  }

  // ── 카드 ── 숫자 대신 점. 바닥이 0
  const CW = 1.08, CH = 0.68;
  function createCard(color, light) {
    const g = new THREE.Group(); scene.add(g);
    put(g, box(CW, CH, 0.035, 0.016), plastic(color, { roughness: 0.35, ...sinks }), 0, CH / 2, 0);
    put(g, box(CW, 0.13, 0.006, 0.002), plastic('#2f3640', { roughness: 0.4, ...sinks }), 0, CH * 0.76, -0.018);      // 뒷면의 자기 띠
    put(g, box(0.16, 0.12, 0.012, 0.005), plastic('#d9cda8', { roughness: 0.35, ...sinks }), -0.34, CH * 0.63, 0.018);
    const dots = Array.from({ length: 16 }, (_, i) => { const d = put(g, new THREE.SphereGeometry(0.016, 14, 10), matte(light, sinks), -0.4 + (i % 4) * 0.044 + Math.floor(i / 4) * 0.225, CH * 0.3, 0.018); d.castShadow = false; return d; });
    return { g, dots };
  }
  const old = createCard(CARD, '#dfe5ec'), fresh = createCard('#5f8f86', '#e4f0ed');
  const lay = (c, { x = 0, y = 0, z = 0, k = 1, q = 0, a = 0, turn = 0, rx = 0 }) => { c.g.visible = k > 0.01; c.g.position.set(x, y, z); c.g.rotation.set(rx, turn, a, 'YXZ'); squash(c.g, q, k); };

  // ── 긁는 기계 ── 가운데 홈으로 카드가 오간다
  const reader = new THREE.Group(), shell = plastic('#c3cbd6', { roughness: 0.38 }); scene.add(reader);
  put(reader, box(1.25, 0.3, 0.2, 0.05), shell, 0, 0.15, 0.17); put(reader, box(1.25, 0.42, 0.2, 0.05), shell, 0, 0.21, -0.13); put(reader, box(1.2, 0.08, 0.2, 0.02), matte('#5b6572'), 0, 0.05, 0.02);
  const lamp = put(reader, new THREE.SphereGeometry(0.028, 18, 12), matte('#8c97a5'), 0.48, 0.17, 0.27), SWING = 0.62;
  function swing(f) {                                                            // 긁을 때마다 반대쪽 끝으로 간다
    const n = s.swipe.findLastIndex((at) => at <= f), at = s.swipe[n] ?? s.swipe[0], next = s.swipe[n + 1] ?? s.hush + 8, side = n % 2 ? 1 : -1, long = Math.min(next - at, 10);
    return n < 0 ? -SWING : side * SWING * (1 - 2 * smooth((f - at) / long));
  }
  function placeCards(f) {
    lay(old, { k: 0 }); lay(fresh, { k: 0 });
    const still = Math.min(f, s.hush), acting = f > s.reader - 15 && f < s.drop - 0.5;
    reader.visible = acting; const far = -26 * (1 - rush(f, s.reader, 15)); reader.position.set(0, 0, far);
    lamp.scale.setScalar(1 + sum(s.swipe, (at) => 0.8 * Math.exp(-Math.max(still - at, 0) / 3) * (still >= at)));
    if (acting) lay(old, { x: swing(still), y: 0.1, z: 0.02 + far });
    else if (f >= s.drop - 0.5 && f < s.newCard - 14) {                          // 답: 발밑이 열린 줄도 모르고 둘러보다가, 한 박 늦게 쏙
      const t = f - s.drop, d = Math.max(f - s.sink + 1, 0); lay(old, { y: 0.02 - 0.02 * d * d, turn: 0.55 * rise(f, s.drop + 7, 4) - 1.1 * rise(f, s.drop + 12, 4) + 0.55 * rise(f, s.sink, 3), q: t > 14.5 ? -0.14 * clamp(d / 4) : 0, k: d > 7 ? 0 : 1 });
    } else if (f > s.newCard - 14 && f < s.queue + 2) {                          // 새 카드: 보는 사람 어깨 너머에서 날아와 꽂힌다
      const u = clamp((f - s.newCard + 13) / 13), e = 1 - (1 - u) ** 2.2, back = glide((f - s.ask + 7) / 14), off = clamp((f - s.queue + 8) / 10) ** 1.6;
      lay(fresh, { x: 1.5 * (1 - e), y: 3.6 * (1 - e) * (1 - 0.25 * u), z: 8 * (1 - e) - 6 * back - 26 * off, rx: 0.7 * (1 - e), a: -0.35 * (1 - e), turn: Math.PI * 2 * glide((f - s.twirl + 6) / 17), q: jelly(f - s.newCard, 0.16), k: 1.12 * (off < 1 ? 1 : 0) });
      fresh.dots.forEach((d, i) => { d.visible = f < s.ask - 4 + i * 0.4; });    // 번호는 카드에서 빠져나가 빈칸이 된다
    } else if (f > s.periscope - 1 && f < s.sort - 2) {                          // 잠망경처럼 빼꼼, 좌우를 살피고, 도로 숨는다
      const up = glide((f - s.periscope + 1) / 13), duck = rise(f, s.half + 3, 6), off = rise(f, s.half + 2.2 * BEAT, 7);
      lay(old, { y: -0.72 + 0.46 * up - 0.2 * duck + 0.17 * arc((f - s.half - 0.9 * BEAT) / 14) - 0.36 * off, turn: 0.6 * rise(f, s.look[0], 5) - 1.2 * rise(f, s.look[1], 5) + 0.6 * rise(f, s.half + 1, 5) });
    } else if (f > s.pair - 14 && f < s.home) { const exit = clamp((f - s.home + 9) / 9) ** 2; lay(old, { x: -1.0, z: -24 * (1 - rush(f, s.pair, 14)) - 26 * exit, turn: 0.22 }); }
  }

  // ── 빈 번호 칸 ── 네 칸이 비어 있고 커서만 깜빡인다
  const field = new THREE.Group(), cursor = put(field, box(0.022, 0.2, 0.012, 0.004), matte('#23262b', sinks), -0.86, 0.24, 0.05); scene.add(field);
  put(field, box(1.98, 0.48, 0.06, 0.028), plastic('#cdd5df', { roughness: 0.5, ...sinks }), 0, 0.24, 0);
  const slots = [0, 1, 2, 3].map((i) => put(field, box(0.42, 0.32, 0.02, 0.009), matte('#ffffff', { roughness: 0.6, ...sinks }), -0.705 + i * 0.47, 0.24, 0.03));
  function placeField(f) {
    field.visible = false; field.rotation.set(0, 0, 0); let k = 0, q = 0, x = 0, y = 0, z = 0;
    if (f > s.ask - 5 && f < s.periscope) {                                      // 카드의 번호 줄에서 앞으로 빠져나와 커지고, 천천히 이쪽으로 다가온다
      const u = glide((f - s.ask + 5) / 13), lean = smooth((f - s.ask - BEAT) / 40) * (1 - glide((f - s.queue + 14) / 13));
      k = mix(0.42, 1, u); y = mix(0.13, 0, u) - 0.55 * rise(f, s.periscope - 1, 7); z = mix(0.02, 1.0, u) + 0.8 * lean; y += 0.16 * lean; q = jelly(f - s.ask - 8, 0.08);
      slots.forEach((m, i) => { m.scale.setScalar(tiny(smooth((f - s.ask + 3 - i * 1.6) / 6))); });
    } else if (f > s.pair && f < s.vanish + 9) {                                 // 카드와 상자 사이를 막는 차단기. 안 물어보면 바닥으로 내려간다
      const up = rush(f, s.gate, 9) * (1 - glide((f - s.vanish + 2) / 9)); k = 0.86; y = -0.44 * (1 - up); x = 0.12; field.rotation.y = -1.08; slots.forEach((m) => m.scale.setScalar(1)); if (up <= 0) k = 0;
    }
    field.visible = k > 0.01; field.position.set(x, y, z); squash(field, q, k); cursor.visible = f % BEAT < BEAT * 0.55;
  }

  // ── 동전 ── 저절로 나가는 돈은 늘 보는 사람 쪽으로 새어 나온다
  const coins = createCoins(scene, 40), FROM = [2, 4, 0, 3, 1, 2, 4, 0]; let used = 0;
  function toward(f, at, p, { side = 1, n = 0, long = 26 } = {}) {
    const u = (f - at) / long; if (u <= 0 || u >= 1) return; const go = u ** 1.7;
    coins.place(used++, { x: mix(p.x, side * (2.9 + 0.5 * random(n, 5)), go), y: mix(p.y, 2.0 + 0.7 * random(n, 6), u) + 0.55 * Math.sin(Math.PI * Math.min(u * 1.5, 1)), z: mix(p.z ?? 0.3, 8.6, go), stand: 1, turn: side * 0.2 * (f - at), k: 0.7 * smooth(u * 9) });
  }
  const rollAt = (x, z, k, from = x) => ({ x, y: RADIUS * k, z, stand: 1, turn: 0, k });
  function placeCoins(f) {
    used = 0; const wrapped = f > N / 2 ? f - N : f;
    s.leak.forEach((at, n) => { const p = PILE[FROM[n]], c = glide((at - s.leave + 6) / 14); toward(wrapped, at, { x: HOME_X * (1 - c) + p.x, y: p.y + T / 2 }, { n, side: at >= s.leave && n % 2 ? -1 : 1 }); });
    s.raise.forEach((at, n) => {                                                 // 앞에서 슬쩍 얹고, 상자는 꿀꺽
      if (f < at - 13 || f > s.eat + 2) return; const u = clamp((f - at + 13) / 13), e = 1 - (1 - u) ** 2, down = smooth((f - s.eat + 7) / 8);
      coins.place(used++, { x: mix((n ? 1.6 : -1.6), (RAISED[n] - 4.5) * CELL, e), y: mix(2.9, T * SMALL + 0.036, e) - 0.2 * down, z: mix(6, 0, e), a: 0.8 * (1 - e), k: 0.72 * (1 - 0.6 * down) });
    });
    const still = Math.min(f, s.hush); if (f > s.reader && f < s.drop - 0.5) s.swipe.forEach((at, n) => toward(still, at, { x: 0, y: 0.35, z: 0.3 }, { n: n + 9, side: n % 2 ? -1 : 1, long: 30 }));
    if (f > s.roll - 6 && f < s.newCard) {                                       // 저 멀리서 동전 하나가 눈치 없이 굴러와 눕는다
      const u = rush(f, s.settle, s.settle - s.roll + 6), lean = smooth((f - s.settle + 3) / 9), k = 0.8; coins.place(used++, { x: 1.7 * (1 - u) - 0.1 + 0.45 * Math.sin(u * 5), z: -20 * (1 - u) + 0.4, y: mix(RADIUS, 0.05, lean) * k, stand: 1 - lean, turn: 1.2 * Math.sin(u * 5) + 1.6 * lean, k: k * gone(f, s.newCard - 1, 5) });
    }
    if (f > s.gate && f < s.home) {                                              // 차단기 앞에서 멈춰 기다리다가, 내려가자마자 줄줄이 간다
      const lane = (x, end = 0.62) => { if (x > -0.75 && x < end) coins.place(used++, { ...rollAt(x, 0.42, 0.7), turn: 1.2 - 0.9, a: 0, k: 0.7 * smooth((x + 0.75) / 0.12) * (1 - smooth((x - end + 0.16) / 0.16)) }); };
      const wait = mix(-0.75, -0.22, rush(f, s.wait, 14)) + 0.035 * arc((f - s.wait - 7) / 6); lane(f < s.vanish + 2 ? wait : wait + 0.07 * (f - s.vanish - 2)); s.flow.forEach((at) => lane(-0.75 + 0.088 * (f - at + 3)));
    }
    for (let i = used; i < 40; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  // ── 지갑 ── 나무늘보 등 뒤로 슬그머니 돌아가 반대편에서 빠진다. 나무늘보는 쳐다보지도 않는다
  const wallet = new THREE.Group(), leather = (color) => plastic(color, { roughness: 0.6, clearcoat: 0.15, ...sinks }); scene.add(wallet);
  put(wallet, box(0.5, 0.3, 0.02, 0.008), plastic(CARD, sinks), 0.02, 0.36, 0); put(wallet, box(0.72, 0.48, 0.13, 0.05), leather('#7a5641'), 0, 0.24, 0); put(wallet, box(0.24, 0.13, 0.05, 0.022), leather('#5f412f'), 0.26, 0.25, 0.065);
  put(wallet, new THREE.SphereGeometry(0.026, 18, 12), plastic('#d9cda8', sinks), 0.2, 0.25, 0.092);
  function placeWallet(f) {
    wallet.visible = f > s.wallet - 13 && f < s.lost + 8; if (!wallet.visible) return;
    const e = 1 - (1 - clamp((f - s.wallet + 12) / 12)) ** 2.2, u = glide((f - s.sneak) / (s.peek - s.sneak)), d = Math.max(f - s.lost + 1, 0);
    wallet.position.set(mix(1.9, 0.5, e) * (1 - u) + WALLET_OUT * u + 0.25 * Math.sin(Math.PI * u), 2.6 * (1 - e) - 0.016 * d * d, mix(7, 0.45, e) - 0.95 * smooth(u * 3.2));
    wallet.rotation.set(0.4 * (1 - e), -0.75 * Math.sin(Math.PI * clamp(u * 1.05)), -0.3 * (1 - e)); squash(wallet, jelly(f - s.wallet, 0.12) - 0.14 * clamp(d / 4));
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    // 28~34박에 천천히 다가가고, 시간이 멈추면 옆으로 돌아본다. 36박에 뚝 끊고 처음 자리로
    const film = f > s.reader && f < s.drop - 0.5; const around = 0.42 * smooth((f - s.grid[8]) / (s.many[3] - s.grid[8])) * (1 - glide((f - s.many[7] - 2) / 17));   // 백 개를 옆으로 돌아본다
    placeCamera(film ? 1 - 0.2 * smooth((f - s.reader) / (s.hush - s.reader)) : 1, film ? 0.62 * smooth((f - s.hush + 5) / (s.drop - s.hush + 8)) : around);
    placeHole(f); placeTiles(f); placeCards(f); placeField(f); placeCoins(f); placeWallet(f);
  }

  let ready = false;
  function overlay() {
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96];                                    // 줄마다 [글자 크기, 내려오는 만큼]
    const PLACE = { 0: [94, 0], 1: TOP, 2: UNDER, 3: TOP, 4: UNDER, 5: TOP, 6: UNDER, 8: [100, 0], 9: TOP, 10: UNDER, 12: [120, 0], 13: TOP, 14: UNDER, 16: TOP, 17: UNDER, 18: TOP, 19: UNDER, 20: TOP, 21: UNDER, 22: TOP, 23: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
