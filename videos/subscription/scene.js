// "구독료 줄이는 방법, 알려드릴게요.": 산호색 동전이 저절로 나가는 구독료다. 구독 상자는 재생 세모가 있는 작은 네모.
// 36박(답) 전에는 새 카드, 빈 번호 칸, 지갑이 보이지 않는다. 34~36박에는 공중의 동전까지 그대로 멈춘다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, random } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, RADIUS } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.8, HOME_X = 0.82;                  // 처음과 마지막의 자리
const T = 0.44, STEP = 0.47;                          // 구독 상자의 크기와 쌓는 간격
const SMALL = 0.6, CELL = 0.283;                      // 열 줄로 늘어설 때의 배율과 간격
const MUTED = ['#8fa3bb', '#a9b7a2', '#b7a7b9', '#9db4ba', '#c0b49e', '#8d9cae', '#a5b0c8', '#9caf9f', '#b3a9a2', '#94aab0'];

export async function createScene({ scene, camera, renderer, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const gone = (f, at, long = 8) => 1 - rise(f, at, long);                      // at에 다 사라져 있다
  const drop = (f, at, from, long = 9) => { const t = clamp((at - f) / long); return from * t * t; };
  const hop = (f, at, long, high) => high * Math.sin(Math.PI * clamp((f - at + long) / long));
  const beatHop = (f, high) => high * Math.abs(Math.sin((Math.PI * f) / BEAT));  // 박자마다 바닥에 닿는다
  const sum = (list, fn) => list.reduce((q, x, i) => q + fn(x, i), 0);
  const tiny = (k) => Math.max(k, 1e-4);
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));

  // ── 바닥 틈 ── 틈으로 빠지는 물체는 바닥 아래를 잘라 낸다
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], sinks = { clippingPlanes: cut, clipShadows: true };
  const hole = new THREE.Group(); scene.add(hole);
  const oval = (w, d, color, y) => { const r = d / 2, p = new THREE.Shape(); p.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); p.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); const m = put(hole, new THREE.ShapeGeometry(p, 24), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 0, y, 0); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = false; };
  oval(1.5, 0.42, '#c9cfd8', 0.003); oval(1.42, 0.34, '#2b3038', 0.005);
  function placeHole(f) {
    const open = (a, b) => rise(f, a + 5, 6) * gone(f, b, 6);
    const now = f < s.newCard ? [0.45, open(s.drop, s.sink + 14), 1] : f < s.home ? [0, open(s.back - 6, s.sort), 1] : [1.05, open(s.slide[1], s.lost + 14), 0.72];
    hole.visible = now[1] > 0.01; hole.position.set(now[0], 0, 0.1); hole.scale.set(tiny(now[1] * now[2]), 1, tiny(now[1] * now[2]));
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
  // 끊긴 상자: 앞으로 툭 튀어나와 떨어지고, 바닥에서 한 번 튄 뒤 사라진다
  function fallen(f, at, i, p) {
    const t = f - at; if (t <= 0) return p;
    const side = i % 2 ? 1 : -1, g = 0.03, v = 0.07, hit = (v + Math.sqrt(v * v + 2 * g * p.y)) / g, u = t - hit;
    const y = u < 0 ? p.y + v * t - (g * t * t) / 2 : 0.3 * Math.sin(Math.PI * clamp(u / 9));
    return { ...p, x: p.x + side * (0.012 + 0.012 * random(i, 2)) * t, y: Math.max(y, 0), z: (p.z ?? 0) + Math.min(0.055 * t, 0.9), a: -side * 0.09 * t, k: p.k * (1 - smooth((u - 5) / 9)) };
  }
  const PILE = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]].map(([x, y]) => ({ x: x * STEP, y: y * (T + 0.005) }));
  const TWO = [36, 63], MANY = [24, 57, 72, 45, 81, 18, 66, 33];                // 백 개 가운데 떨어지는 자리
  function placeTiles(f) {
    for (let i = 0; i < M; i++) tile(i, { y: -5, k: 0 });
    const wrapped = f > N / 2 ? f - N : f, pulse = sum(s.leak, (at) => spring(wrapped - at, 0.05));
    if (f < s.eight || f > s.home) PILE.forEach((p, i) => {                     // 0~8박과 73박부터: 여섯 개 더미
      const t = f < N / 2 ? smooth((f - s.leave + 4) / 12) : 0, at = s.pile[i], late = f > N / 2; if (late && f < at - 9) return;
      let x = mix(HOME_X, 0, t) + p.x, y = p.y + (late ? drop(f, at, 2.8) : 0), a = 0;
      if (i === 5 && !late) s.boomerang.forEach((b, n) => { const u = clamp((f - b + 14) / 14), far = Math.sin(Math.PI * u), side = n ? -1 : 1; x += side * 1.25 * far; y += 0.3 * far; a -= side * 0.9 * far; });   // 밀어내도 돌아온다
      tile(i, { x, y, a, k: gone(f, s.eight, 6) || 1, q: pulse + (late ? spring(f - at, 0.2) : sum(s.boomerang, (b) => spring(f - b, i === 5 ? 0.25 : 0.1))) });
    });
    if (f >= s.eight && f < s.ten[0]) for (let i = 0; i < 8; i++) {             // 8~12박: 여덟이 우수수
      const up = rise(f, s.eight + 6, 6); tile(i, fallen(f, s.spill[i], i, { x: ((i % 4) - 1.5) * STEP * up, y: Math.floor(i / 4) * (T + 0.005) * up, k: up, q: spring(f - s.eight - 6, 0.1) }));
    }
    if (f > s.ten[0] - 9 && f < s.reader) for (let i = 0; i < 100; i++) {       // 12~28박: 열 가지 → 백 개 → 다시 열 가지
      const c = i % 10, r = Math.floor(i / 10), at = r ? s.grid[r - 1] : s.ten[c]; if (f < at - 9) continue;
      const out = r ? gone(f, s.row, 8) : gone(f, s.reader, 7), n = r ? 0 : s.raise.findIndex((b, j) => c === [3, 6][j]);
      let p = { x: (c - 4.5) * CELL, y: r * CELL * (r ? gone(f, s.row, 8) : 1) + drop(f, at, 2.4), k: SMALL * out, q: spring(f - at, r ? 0.05 : 0.2) };
      if (r) { const a = TWO.indexOf(i), b = MANY.indexOf(i); if (a >= 0 && f < s.refill - 6) p = fallen(f, s.two[a], i, p); else if (a >= 0) p.k *= rise(f, s.refill, 6); if (b >= 0) p = fallen(f, s.many[b], i, p); }
      else if (f > s.row) { p.q += n >= 0 ? spring(f - s.raise[n], 0.3) : 0; p.y += sum(s.shrug, (b) => hop(f, b + 8 + (c % 5), 9, 0.1)); }
      else if (f > s.ten[9] + 4 && f < s.grid[0] - 9) p.y += hop(f, s.ten[9] + 14 + c, 10, 0.12);
      tile(i, p);
    }
    if (f > s.queue - 6 && f < s.back) for (let i = 0; i < 5; i++) {            // 48~52박: 물어보자, 돌아서 나간다
      const at = s.queue + i * 2, n = [4, 0, 2].indexOf(i), leave = n >= 0 ? s.quit[n] : 1e9, u = clamp((f - leave + 4) / 14), side = i < 2 ? -1 : 1, last = gone(f, s.back, 6);
      tile(i, { x: (i - 2) * 0.56 + side * 0.8 * u * u, y: drop(f, at, 2.2) + (u ? 0.16 * Math.abs(Math.sin(u * 9)) : beatHop(f, 0.04)), z: 0.35, k: rise(f, at, 8) * (1 - smooth((u - 0.55) / 0.45)) * last, turn: side * Math.PI * 0.75 * smooth(u * 2.5), q: spring(f - at, 0.16) });
    }
    if (f > s.sort - 2 && f < s.pair) for (let i = 0; i < 5; i++) {             // 56.5~60박: 하나씩 짚어 보고, 둘만 남는다
      const keep = i === 1 || i === 3, at = s.pick[i], u = keep ? 0 : smooth((f - at - 2) / 9), k = rise(f, s.sort + 6, 7) * gone(f, s.pair, 6);
      tile(i, { x: (i - 2) * 0.56, y: (keep ? hop(f, at + 9, 9, 0.22) + (f > at + 9 ? beatHop(f, 0.09) : 0) : 0), z: 0.35 - 0.5 * u, k: k * (1 - u), a: keep ? 0 : 0.5 * u, q: spring(f - at, 0.1) + (keep ? spring(f - at - 9, 0.15) : 0) });
    }
    if (f >= s.pair - 5 && f < s.home) tile(0, { x: 0.95, y: drop(f, s.pair, 2.4) + beatHop(f, 0.02), k: 1.5 * (f > s.pair - 9 ? 1 : 0) * gone(f, s.home, 7), q: spring(f - s.pair, 0.16) + sum(s.flow, (at) => spring(f - at - 7, 0.05)) });
    for (const m of [bodies, faces]) m.instanceMatrix.needsUpdate = true;
  }

  // ── 카드 ── 숫자 대신 점. 바닥이 0
  const CW = 1.08, CH = 0.68;
  function createCard(color, light) {
    const g = new THREE.Group(), tilt = new THREE.Group(); scene.add(g); g.add(tilt);
    put(tilt, box(CW, CH, 0.035, 0.016), plastic(color, { roughness: 0.35, ...sinks }), 0, CH / 2, 0);
    put(tilt, box(0.16, 0.12, 0.012, 0.005), plastic('#d9cda8', { roughness: 0.35, ...sinks }), -0.34, CH * 0.63, 0.018);
    for (let i = 0; i < 16; i++) { const d = put(tilt, new THREE.SphereGeometry(0.016, 14, 10), matte(light, sinks), -0.4 + (i % 4) * 0.044 + Math.floor(i / 4) * 0.225, CH * 0.3, 0.018); d.castShadow = false; }
    return { g, tilt };
  }
  const old = createCard('#4f5d70', '#dfe5ec'), fresh = createCard('#5f8f86', '#e4f0ed');
  const lay = (c, { x = 0, y = 0, z = 0, k = 1, q = 0, a = 0, turn = 0 }) => { c.g.visible = k > 0.01; c.g.position.set(x, y, z); c.g.rotation.set(-0.03, turn, a); squash(c.g, q, k); };

  // ── 긁는 기계 ── 가운데 홈으로 카드가 오간다
  const reader = new THREE.Group(), shell = plastic('#c3cbd6', { roughness: 0.38 }); scene.add(reader);
  put(reader, box(1.25, 0.3, 0.2, 0.05), shell, 0, 0.15, 0.17); put(reader, box(1.25, 0.42, 0.2, 0.05), shell, 0, 0.21, -0.13); put(reader, box(1.2, 0.08, 0.2, 0.02), matte('#5b6572'), 0, 0.05, 0.02);
  const lamp = put(reader, new THREE.SphereGeometry(0.028, 18, 12), matte('#8c97a5'), 0.48, 0.17, 0.27);
  const SWING = 0.62;
  function swing(f) {                                                            // 긁을 때마다 반대쪽 끝으로 간다
    const n = s.swipe.findLastIndex((at) => at <= f), at = s.swipe[n] ?? s.swipe[0], next = s.swipe[n + 1] ?? s.hush + 8, side = n % 2 ? 1 : -1, long = Math.min(next - at, 10);
    return n < 0 ? -SWING : side * SWING * (1 - 2 * smooth((f - at) / long));      // 짝수 번은 왼쪽에서 오른쪽
  }
  function placeCards(f) {
    lay(old, { k: 0 }); lay(fresh, { k: 0 });
    const still = Math.min(f, s.hush), away = f < s.drop ? 1 : 1 - smooth((f - s.drop) / 6);     // 34박에 시간이 멈춘다
    reader.visible = f > s.reader - 9 && away > 0.01; reader.position.set(0, drop(f, s.reader, 2.8), 0); squash(reader, spring(f - s.reader, 0.12) + sum(s.swipe, (at) => spring(still - at, 0.03)), away);
    lamp.scale.setScalar(1 + sum(s.swipe, (at) => 0.7 * Math.exp(-Math.max(still - at, 0) / 3) * (still >= at)));
    if (f > s.reader - 9 && f < s.drop) lay(old, { x: swing(still), y: 0.1 + drop(f, s.reader, 2.8), z: 0.02 });
    else if (f >= s.drop && f < s.newCard - 9) {                                   // 답: 스르륵 미끄러져 틈으로 쏙
      const t = smooth((f - s.drop) / 12), d = Math.max(f - s.sink, 0), x0 = swing(s.hush);
      lay(old, { x: mix(x0, 0.45, t), y: 0.1 * (1 - t) + 0.22 * Math.sin(Math.PI * t) - 0.012 * d * d, z: mix(0.02, 0.1, t), a: -0.22 * Math.sin(Math.PI * t), k: d > 9 ? 0 : 1 });
    } else if (f > s.newCard - 9 && f < s.queue + 1) {                           // 새 카드, 그리고 빈 번호 칸
      const up = rise(f, s.ask, 9), k = 1.15 * gone(f, s.queue, 7); lay(fresh, { y: drop(f, s.newCard, 3.4) + up * 0.62 + (f > s.newCard + 6 && f < s.ask - 9 ? beatHop(f, 0.1) : 0), k, a: f > s.ask ? 0.03 * Math.sin((Math.PI * f) / BEAT) : 0, q: spring(f - s.newCard, 0.2) + (f < s.ask && f > s.newCard + BEAT / 2 ? spring(f % BEAT, 0.07) : 0) + spring(f - s.ask, 0.1) });
    } else if (f > s.back - 2 && f < s.sort + 1) {                               // 톡 돌아왔다가, 반만 숨는다
      const t = clamp((f - s.back + 2) / 12), pop = -0.75 + 1.05 * smooth(t) + hop(f, s.back + 14, 10, 0.25) - 0.3 * smooth((f - s.back - 10) / 5), hide = smooth((f - s.half + 5) / 7);
      lay(old, { y: Math.min(pop, 9) + (f > s.back + 16 && f < s.half - 6 ? beatHop(f, 0.08) : 0) - 0.3 * hide + (f > s.half ? 0.05 * Math.sin((Math.PI * 2 * f) / BEAT) : 0) - 0.5 * smooth((f - s.sort + 7) / 7), z: 0.1 });
    } else if (f > s.pair - 9 && f < s.home) lay(old, { x: -0.9, y: drop(f, s.pair, 2.4) + beatHop(f, 0.02), q: spring(f - s.pair, 0.16) + sum(s.flow, (at) => spring(f - at, 0.05)), k: gone(f, s.home, 7) });
  }

  // ── 빈 번호 칸 ── 네 칸이 비어 있고 커서만 깜빡인다
  const field = new THREE.Group(), cursor = put(field, box(0.022, 0.2, 0.012, 0.004), matte('#23262b'), -0.76, 0.24, 0.05); scene.add(field);
  put(field, box(1.98, 0.48, 0.06, 0.028), plastic('#cdd5df', { roughness: 0.5 }), 0, 0.24, 0);
  for (let i = 0; i < 4; i++) { put(field, box(0.42, 0.32, 0.02, 0.009), matte('#ffffff', { roughness: 0.6 }), -0.705 + i * 0.47, 0.24, 0.03); }
  function placeField(f) {
    let x = 0, y = 0, z = 0.1, k = 0, q = 0, slot = 0;
    if (f > s.ask - 9 && f < s.back) { y = 0.98 * rise(f, s.queue, 9); k = rise(f, s.ask, 8) * gone(f, s.back, 6); q = spring(f - s.ask, 0.15); }
    else if (f > s.sort - 2 && f < s.pair + 1) { y = 0.98; k = rise(f, s.sort + 6, 7) * gone(f, s.pair, 6); q = sum(s.pick, (at) => spring(f - at, 0.1)); x = 0; }
    else if (f >= s.pair && f < s.vanish + 6) { y = 1.05 + 0.03 * Math.sin((Math.PI * f) / BEAT); k = rise(f, s.pair + 6, 6) * (1 - smooth((f - s.vanish + 3) / 6)); }
    field.visible = k > 0.01; field.position.set(x, y, z); squash(field, q, k); cursor.visible = f % BEAT < BEAT * 0.55; cursor.position.x = -0.86 + slot * 0.47;
  }

  // ── 동전 ── 저절로 나가는 돈
  const coins = createCoins(scene, 40); let used = 0;
  // 톡 튀어나와 바닥에 서서 굴러 나간다
  function roll(f, at, x, y, { side = 1, z = 0.75, far = 1.0 } = {}) {
    const t = f - at; if (t < 0 || t > 30) return;
    const u = clamp(t / 9), v = Math.max(t - 9, 0), k = 0.78, size = k * smooth((t + 2) / 4) * (1 - smooth((v - 12) / 9)); if (size < 0.15) return; const go = side * (0.35 * u + far * smooth(v / 21));
    coins.place(used++, { x: x + go, y: mix(y, RADIUS * k, u * u) + 0.3 * Math.sin(Math.PI * u), z: mix(0.32, z, u), stand: 1, k: size });
  }
  function placeCoins(f) {
    used = 0; const wrapped = f > N / 2 ? f - N : f, FROM = [2, 4, 0, 3, 1, 2, 0, 4, 2];
    if (wrapped < s.eight) s.leak.forEach((at, n) => { if (wrapped < s.eight - 2 || at < s.eight - BEAT) { const p = PILE[FROM[n]], t = smooth((at - s.leave + 4) / 12); roll(wrapped, at, mix(HOME_X, 0, t) + p.x, p.y + T / 2, { side: at < s.leave ? -1 : n % 2 ? 1 : -1, far: at < s.leave ? 0.55 : 0.9 }); } });
    s.raise.forEach((at, n) => { const out = gone(f, s.reader, 7); if (f > at - 9 && f < s.reader) coins.place(used++, { x: ([3, 6][n] - 4.5) * CELL, y: T * SMALL * (1 - spring(f - at, 0.3)) + 0.05 * 0.72 + drop(f, at, 2.6) + sum(s.shrug, (b) => hop(f, b + 8 + ([3, 6][n] % 5), 9, 0.1)), k: 0.72 * out }); });
    if (f > s.reader && f < s.newCard) {
      const still = Math.min(f, s.hush); if (f < s.drop) s.swipe.forEach((at, n) => roll(still, at, 0, 0.3, { side: n % 2 ? -1 : 1, z: 0.85, far: 0.95 }));
      else {                                                                     // 하나만 남아 빙그르르 돌다가 눕는다
        const t = clamp((f - s.drop) / (s.settle - s.drop)), lean = t * t; coins.place(used++, { x: -0.75, y: mix(RADIUS, 0.05, lean) * 0.8, z: 0.7, stand: 1 - lean, turn: 26 * t * (1 - 0.35 * t), k: 0.8 * smooth((f - s.drop + 1) / 5) * gone(f, s.newCard, 6) });
      }
    }
    // 안 물어보자 다시 흐른다: 카드에서 상자로
    if (f > s.vanish && f < s.home) s.flow.forEach((at) => { const t = clamp((f - at + 9) / 16); if (t > 0 && t < 1) coins.place(used++, { x: mix(-0.6, 0.85, t), y: 0.42 + 0.75 * Math.sin(Math.PI * t), z: 0.42, stand: 1, turn: 3 * t, k: 0.72 * smooth(t * 5) * (1 - smooth((t - 0.88) / 0.12)) }); });
    for (let i = used; i < 40; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  // ── 지갑 ── 박자마다 한 칸씩 멀어지다 틈으로 쏙
  const wallet = new THREE.Group(), leather = (color) => plastic(color, { roughness: 0.6, clearcoat: 0.15, ...sinks }); scene.add(wallet);
  put(wallet, box(0.5, 0.3, 0.02, 0.008), plastic('#4f5d70', sinks), 0.02, 0.36, 0); put(wallet, box(0.72, 0.48, 0.13, 0.05), leather('#7a5641'), 0, 0.24, 0); put(wallet, box(0.24, 0.13, 0.05, 0.022), leather('#5f412f'), 0.26, 0.25, 0.065);
  put(wallet, new THREE.SphereGeometry(0.026, 18, 12), plastic('#d9cda8', sinks), 0.2, 0.25, 0.092);
  function placeWallet(f) {
    wallet.visible = f > s.home - 2 && f < s.lost + 9; if (!wallet.visible) return;
    const X = [0.45, 0.72, 1.05], x = X[0] + sum(s.slide, (at, n) => rise(f, at, 6) * (X[n + 1] - X[n])), d = Math.max(f - s.lost + 4, 0);
    wallet.position.set(x, drop(f, s.home + 6, 2.6) - 0.007 * d * d + sum(s.slide, (at) => hop(f, at, 6, 0.05)), 0.1); wallet.rotation.z = sum(s.slide, (at) => spring(f - at, 0.12)); squash(wallet, spring(f - s.home - 6, 0.18));
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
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
