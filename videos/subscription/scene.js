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

  // ── 통통 튀는 움직임 ── 떨어질 땐 길어지고, 닿으면 납작해지고, 작게 두 번 더 튄다
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 45 ? 0 : power * Math.exp(-t / 5) * Math.cos(t * 0.68); };
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const fall = (f, at, from, high = 0.2) => (f < at ? drop(f, at, from) : high * (arc((f - at) / 10) + 0.28 * arc((f - at - 10) / 6)));
  const land = (f, at, power = 0.3) => (f < at - 0.5 ? -0.26 * clamp(1 - (at - f) / 9) * (f > at - 9) : jelly(f - at, power) + jelly(f - at - 10, power * 0.45) + jelly(f - at - 16, power * 0.2));
  const pop = (f, at) => { const t = f - at + 6; return t <= 0 ? 0 : 1 - Math.exp(-t / 3.4) * Math.cos(t * 0.62); };     // 0에서 살짝 넘쳤다가 1로
  const jump = (f, at, long, high) => { const u = (f - at + long) / long; return high * arc(u); };                       // at에 닿는다
  const leap = (f, at, long, power = 0.22) => { const t = f - at + long; return t < -0.5 ? (t > -5.5 ? power * Math.sin(Math.PI * (t + 5.5) / 5) : 0) : t < long - 0.5 ? -0.16 * Math.cos((Math.PI * t) / long) ** 2 : jelly(t - long, power); };   // 웅크림 → 늘어남 → 착지
  // 찌그러짐은 프레임과 프레임 사이(반 프레임 앞)에서 시작한다. 한 프레임 안에서 시작하면 두 겹으로 찍힌다
  const since = (f, late = 0) => ((((f - Math.round(late) + 0.5) % BEAT) + BEAT) % BEAT) - 0.5;
  const groove = (f, high, late = 0) => high * Math.abs(Math.sin((Math.PI * (f - Math.round(late))) / BEAT));
  const dip = (f, power, late = 0) => jelly(since(f, late), power);

  // ── 바닥 틈 ── 틈으로 빠지는 물체는 바닥 아래를 잘라 낸다
  renderer.localClippingEnabled = true;
  const cut = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], sinks = { clippingPlanes: cut, clipShadows: true };
  const hole = new THREE.Group(); scene.add(hole);
  const oval = (w, d, color, y) => { const r = d / 2, p = new THREE.Shape(); p.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); p.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); const m = put(hole, new THREE.ShapeGeometry(p, 24), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 0, y, 0); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = false; };
  oval(1.5, 0.42, '#c9cfd8', 0.003); oval(1.42, 0.34, '#2b3038', 0.005);
  function placeHole(f) {
    const open = (a, b) => rise(f, a + 5, 6) * gone(f, b, 6);
    const now = f < s.newCard ? [0.45, open(s.drop, s.sink + 14), 1] : f < s.home ? [0, open(s.back - 6, s.sort), 1] : [1.05, open(s.slide[1], s.lost + 14), 0.72];
    const gulp = jelly(f - s.sink - 9, 0.35) + jelly(f - s.lost - 5, 0.35) + jelly(f - s.drop - 5, 0.15) + jelly(f - s.back - 4, 0.25);
    hole.visible = now[1] > 0.01; hole.position.set(now[0], 0, 0.1); hole.scale.set(tiny(now[1] * now[2] * (1 - 0.5 * gulp)), 1, tiny(now[1] * now[2] * (1 + gulp)));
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
    const side = i % 2 ? 1 : -1, g = 0.03, v = 0.07, hit = Math.round((v + Math.sqrt(v * v + 2 * g * p.y)) / g), u = t - hit;
    const y = u < 0 ? p.y + v * t - (g * t * t) / 2 : 0.42 * arc(u / 10) + 0.14 * arc((u - 10) / 6);
    return { ...p, x: p.x + side * (0.014 + 0.014 * random(i, 2)) * t, y: Math.max(y, 0), z: (p.z ?? 0) + Math.min(0.055 * t, 0.9), a: -side * 0.1 * t, q: u < 0 ? -0.12 * clamp(t / 6) : jelly(u, 0.35) + jelly(u - 10, 0.2), k: p.k * (1 - smooth((u - 9) / 8)) };
  }
  const PILE = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]].map(([x, y]) => ({ x: x * STEP, y: y * (T + 0.005) }));
  const TWO = [36, 63], MANY = [24, 57, 72, 45, 81, 18, 66, 33];                // 백 개 가운데 떨어지는 자리
  function placeTiles(f) {
    for (let i = 0; i < M; i++) tile(i, { y: -5, k: 0 });
    const wrapped = f > N / 2 ? f - N : f;
    if (f < s.eight || f > s.home) PILE.forEach((p, i) => {                     // 0~8박과 73박부터: 여섯 개 더미
      const g = f < N / 2 ? f + N : f, at = s.pile[i], row = i < 3 ? 0 : i < 5 ? 1 : 2; if (g < at - 9) return;
      const t = f < N / 2 ? smooth((f - s.leave + 4) / 12) : 0, live = smooth((g - at - 14) / 8), spit = sum(s.leak, (b, n) => (FROM[n] === i ? jelly(wrapped - b, 0.3) - 0.16 * arc((wrapped - b + 5) / 5) : 0));
      let x = mix(HOME_X, 0, t) + p.x, y = p.y + fall(g, at, 2.8, 0.16) + live * groove(f, [0.03, 0.075, 0.13][row], row * 1.2), a = live * [0, 0.05, 0.1][row] * Math.sin((Math.PI * f) / BEAT + i), q = land(g, at, 0.28) + spit + live * dip(f, 0.07, row * 1.2);
      if (i === 5 && f < N / 2) s.boomerang.forEach((b, n) => { const u = clamp((f - b + 14) / 14), far = Math.sin(Math.PI * u), side = n ? -1 : 1; x += side * 1.25 * far; y += 0.34 * far; a -= side * Math.PI * 2 * smooth(u) * (u < 1); q += -0.18 * far; });   // 밀어내도 한 바퀴 돌아 제자리로
      s.boomerang.forEach((b, n) => { const push = jelly(f - b, 1); x += push * 0.08 * Math.sign(p.x || 0.01) * (i < 5); q += push * (i === 5 ? 0.35 : 0.16); a += push * 0.12 * (i % 2 ? 1 : -1); });
      tile(i, { x, y, a, k: f < N / 2 ? gone(f, s.eight, 5) : 1, q });
    });
    if (f >= s.eight - 3 && f < s.ten[0]) for (let i = 0; i < 8; i++) {         // 8~12박: 하나씩 뿅뿅, 바르르 떨다가 우수수
      const born = s.eight + 3 + i * 0.7, up = pop(f, born), shake = clamp((f - s.eight - 11) / 5) * 0.05 * Math.sin(f * 2.4 + i * 2);
      tile(i + 10, fallen(f, s.spill[i], i, { x: ((i % 4) - 1.5) * STEP, y: Math.floor(i / 4) * (T + 0.005) + jump(f, s.eight + 13 + (i % 4), 9, 0.12), a: shake, k: Math.max(up, 0), q: jelly(f - s.eight - 13 - (i % 4), 0.14) }));
    }
    if (f > s.ten[0] - 9 && f < s.reader + 6) for (let i = 0; i < 100; i++) {   // 12~28박: 열 가지 → 백 개 → 다시 열 가지
      const c = i % 10, r = Math.floor(i / 10), at = r ? s.grid[r - 1] : s.ten[c]; if (f < at - 9) continue;
      const fold = r ? gone(f, s.row, 8) : 1, out = r ? fold : f < s.reader - 7 ? 1 : gone(f, s.reader - 2 + c * 0.6, 6), cell = CELL * (1 - (f > s.grid[0] - 9 ? sum(s.grid, (b) => jelly(f - b, 0.022)) + jelly(f - s.grid[8], 0.07) : 0));
      let x = (c - 4.5) * CELL, y = r * cell * fold + (r ? drop(f, at, 2.4) : fall(f, at, 2.4, 0.26)), k = SMALL * Math.max(out, 0), q = r ? land(f, at, 0.1) * fold : land(f, at, 0.36), a = 0;
      if (!r) s.ten.forEach((b, j) => { const d = c - j; if (d < 0 && d > -4) { y += jump(f, b + 8 - d, 8, 0.1 / -d); q += jelly(f - b - 8 + d, 0.1 / -d); } });   // 하나가 떨어지면 옆이 들썩
      // 하나가 빠질 때마다 둘레가 물결처럼 밀렸다가 돌아온다
      if (f > s.two[0] && f < s.row) [[s.two, TWO], [s.many, MANY]].forEach(([times, spots]) => times.forEach((b, j) => { const dx = c - (spots[j] % 10), dy = r - Math.floor(spots[j] / 10), d = Math.hypot(dx, dy); if (d && d < 4.5) { const w = jelly(f - b - Math.round(d * 1.6), 0.075 / d); x += w * dx / d; if (r) y += w * dy / d; q += w * 0.9; } }));
      if (f > s.grid[8] + 8 && f < s.row - 8) { const w = dip(f, 0.13, (c + r) * 0.7); k *= 1 + w; }                                 // 박자마다 대각선으로 물결
      if (r) { const j = TWO.indexOf(i), m = MANY.indexOf(i); let v = { x, y, k, q }; if (j >= 0 && f < s.refill - 6) v = fallen(f, s.two[j], i, v); else if (j >= 0) v.k *= Math.max(pop(f, s.refill + j * 3), 0); if (m >= 0) v = fallen(f, s.many[m], i, v); tile(i, v); continue; }
      if (f > s.row) {                                                          // 동전이 얹혀도 푹 눌렸다가 도로 솟는다
        s.raise.forEach((b, j) => { const d = Math.abs(c - [3, 6][j]); if (d === 0) q += jelly(f - b, 0.5) + jelly(f - b - 11, 0.25); else if (d < 4) { y += jump(f, b + 8 + d * 2, 8, 0.12 / d); q += jelly(f - b - 8 - d * 2, 0.16 / d); } });
        s.shrug.forEach((b, j) => { const w = j ? 9 - c : c; y += jump(f, b + 3 + w, 9, 0.24); q += leap(f, b + 3 + w, 9, 0.16); a += 0.16 * (j ? 1 : -1) * arc((f - b + 6 - w) / 9); });
      }
      tile(i, { x, y, k, q, a });
    }
    if (f > s.queue - 9 && f < s.back) for (let i = 0; i < 5; i++) {            // 48~52박: 통통 뛰어와서, 돌아서 나간다
      const at = s.queue + i * 2, n = [4, 0, 2].indexOf(i), leave = n >= 0 ? s.quit[n] : 1e9, u = clamp((f - leave + 4) / 14), side = i < 2 ? -1 : 1, live = smooth((f - at - 14) / 6) * (u ? 0 : 1);
      tile(i, { x: (i - 2) * 0.56 + side * 0.9 * u * u, y: fall(f, at, 2.2, 0.26) + live * groove(f, 0.1, i * 1.1) + 0.3 * arc(u * 2) + 0.18 * arc(u * 2 - 1), z: 0.35, k: (f > at - 9 ? 1 : 0) * (1 - smooth((u - 0.6) / 0.4)) * gone(f, s.back, 6), a: live * 0.07 * Math.sin((Math.PI * f) / BEAT + i), turn: side * Math.PI * 0.75 * smooth(u * 2.5), q: land(f, at, 0.32) + live * dip(f, 0.1, i * 1.1) + 0.22 * arc((f - leave + 10) / 7) - 0.16 * arc(u * 2) });
    }
    if (f > s.sort - 2 && f < s.pair) for (let i = 0; i < 5; i++) {             // 56.5~60박: 하나씩 짚어 보고, 둘만 남아 신난다
      const keep = i === 1 || i === 3, at = s.pick[i], t = f - at, u = keep ? 0 : smooth((t - 5) / 7), k = Math.max(pop(f, s.sort + 5 + i), 0) * gone(f, s.pair, 6), high = t > 7.5 ? groove(f, 0.24) : 0;
      tile(i, { x: (i - 2) * 0.56, y: keep ? jump(f, at + 8, 8, 0.45) + high : 0, z: 0.35, k: k * (1 - u), a: keep ? -Math.PI * 2 * smooth(t / 8) * (t < 7.5) : 0, q: keep ? leap(f, at + 8, 8, 0.16) + (t > 7.5 ? dip(f, 0.16) : 0) : 0.75 * smooth(t / 5) });
    }
    if (f >= s.pair - 9 && f < s.home) tile(0, { x: 0.95, y: fall(f, s.pair, 2.6, 0.26) + (f > s.pair + 15.5 ? groove(f, f > s.vanish ? 0.03 : 0.15) : 0), k: 1.5 * gone(f, s.home, 7) * (1 + sum(s.flow, (at) => jelly(f - at - 7, 0.09))), q: land(f, s.pair, 0.3) + (f > s.pair + 15.5 ? dip(f, f > s.vanish ? 0.06 : 0.14) : 0) + sum(s.flow, (at) => jelly(f - at - 7, -0.16)) });   // 동전을 삼킬 때마다 볼록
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
    const still = Math.min(f, s.hush), away = f < s.drop - 0.5 ? 1 : 1 - smooth((f - s.drop) / 6);     // 34박에 시간이 멈춘다
    reader.visible = f > s.reader - 9 && away > 0.01; reader.position.set(0, drop(f, s.reader, 2.8), 0); reader.position.y = fall(f, s.reader, 2.8, 0.14) + sum(s.swipe, (at) => jump(still, at + 8, 7, 0.07)); reader.rotation.z = sum(s.swipe, (at, n) => jelly(still - at, 0.045) * (n % 2 ? 1 : -1)); squash(reader, land(f, s.reader, 0.26) + sum(s.swipe, (at) => jelly(still - at, 0.11)), away);
    lamp.scale.setScalar(1 + sum(s.swipe, (at) => 0.7 * Math.exp(-Math.max(still - at, 0) / 3) * (still >= at)));
    if (f > s.reader - 9 && f < s.drop - 0.5) lay(old, { x: swing(still), y: 0.1 + fall(f, s.reader, 2.8, 0.2) + reader.position.y * 0.6 * (f > s.reader + 16), z: 0.02, a: clamp(swing(still + 1) - swing(still - 1)) * -0.5 + clamp(swing(still - 1) - swing(still + 1)) * 0.5, q: land(f, s.reader, 0.12) });
    else if (f >= s.drop - 0.5 && f < s.newCard - 9) {                                   // 답: 스르륵 미끄러져 틈으로 쏙
      const t = smooth((f - s.drop) / 13), d = Math.max(f - s.sink + 1, 0), x0 = swing(s.hush);      // 껑충 뛰어 한 바퀴 돌고 머리부터
      lay(old, { x: mix(x0, 0.45, t), y: 0.1 * (1 - t) + 0.62 * arc((f - s.drop) / 14) - 0.018 * d * d, z: mix(0.02, 0.1, t), a: -Math.PI * 2 * smooth((f - s.drop) / 13) * (f < s.drop + 12.5), q: -0.12 * clamp(d / 5) + 0.12 * arc((f - s.drop) / 5), k: d > 8 ? 0 : 1 });
    } else if (f > s.newCard - 9 && f < s.queue + 1) {                           // 새 카드, 그리고 빈 번호 칸
      const up = pop(f, s.ask), live = f > s.newCard + BEAT - 0.5 && f < s.ask - 0.5 ? 1 : 0, n = Math.floor(f / BEAT) % 2 ? 1 : -1, sway = clamp((f - s.ask - 8) / 6);
      lay(fresh, { y: fall(f, s.newCard, 3.4, 0.24) + up * 0.62 + live * groove(f, 0.2) + sway * groove(f, 0.2), k: 1.15 * gone(f, s.queue, 7), a: live * 0.13 * n * Math.sin((Math.PI * (f % BEAT)) / BEAT) + sway * 0.11 * Math.sin((Math.PI * f) / BEAT), turn: Math.PI * 2 * clamp((s.newCard - f) / 9), q: land(f, s.newCard, 0.34) + live * dip(f, 0.18) + sway * dip(f, 0.17) + jelly(f - s.ask, 0.16) });
    } else if (f > s.back - 2 && f < s.sort + 1) {                               // 톡 돌아왔다가, 반만 숨는다
      const t = f - s.back, hide = smooth((f - s.half + 5) / 7), leave = smooth((f - s.sort + 7) / 7);      // 식빵처럼 튀어 올랐다가, 반만 숨어 빼꼼빼꼼
      lay(old, { y: t < 6 ? -0.75 + 1.35 * smooth((t + 2) / 8) : t < 15 ? 0.6 * (1 - ((t - 6) / 9) ** 2) : 0.2 * arc((t - 15) / 9) + 0.06 * arc((t - 24) / 6) - 0.4 * hide + 0.24 * hide * groove(f, 1) - 0.6 * leave, z: 0.1, a: 0.1 * Math.sin((Math.PI * f) / BEAT) * hide + 0.16 * arc((t + 2) / 17), q: (t < 6 ? -0.2 * smooth((t + 2) / 6) : 0) + jelly(t - 15, 0.26) + jelly(t - 24, 0.12) });
    } else if (f > s.pair - 9 && f < s.home) lay(old, { x: -0.9, y: fall(f, s.pair, 2.6, 0.26) + (f > s.pair + 15.5 ? groove(f, f > s.vanish ? 0.03 : 0.15) : 0), q: land(f, s.pair, 0.28) + (f > s.pair + 15.5 ? dip(f, f > s.vanish ? 0.06 : 0.14) : 0) + sum(s.flow, (at) => jelly(f - at + 6, 0.13)), a: sum(s.flow, (at) => jelly(f - at + 6, 0.07)), k: gone(f, s.home, 7) });
  }

  // ── 빈 번호 칸 ── 네 칸이 비어 있고 커서만 깜빡인다
  const field = new THREE.Group(), cursor = put(field, box(0.022, 0.2, 0.012, 0.004), matte('#23262b'), -0.76, 0.24, 0.05); scene.add(field);
  put(field, box(1.98, 0.48, 0.06, 0.028), plastic('#cdd5df', { roughness: 0.5 }), 0, 0.24, 0);
  const slots = [0, 1, 2, 3].map((i) => put(field, box(0.42, 0.32, 0.02, 0.009), matte('#ffffff', { roughness: 0.6 }), -0.705 + i * 0.47, 0.24, 0.03));
  function placeField(f) {
    let y = 0, k = 0, q = 0, a = 0;
    if (f > s.ask - 9 && f < s.back) { const lift = pop(f, s.queue); y = 0.98 * lift + (f > s.queue + 8 ? groove(f, 0.06) : 0); k = Math.max(pop(f, s.ask), 0) * gone(f, s.back, 6); q = jelly(f - s.ask, 0.3) + (f > s.ask + 10 ? dip(f, 0.09) : 0) - 0.2 * arc((f - s.queue + 6) / 8); }
    else if (f > s.sort - 2 && f < s.pair + 1) { k = Math.max(pop(f, s.sort + 4), 0) * gone(f, s.pair, 6); y = 0.98 - 0.13 * sum(s.pick, (at) => arc((f - at + 4) / 8)); q = sum(s.pick, (at) => jelly(f - at, 0.16)); a = sum(s.pick, (at, i) => jelly(f - at, 0.05) * (i - 2) * -0.5); }
    else if (f >= s.pair && f < s.vanish + 6) { y = 1.05 + groove(f, 0.09); k = Math.max(pop(f, s.pair + 6), 0) * (1 + 0.22 * arc((f - s.vanish + 7) / 7)) * (1 - smooth((f - s.vanish) / 4)); q = dip(f, 0.12); }
    field.visible = k > 0.01; field.position.set(0, y, 0.1); field.rotation.z = a; squash(field, q, k); slots.forEach((m, i) => { const w = arc((((f - i * 2) % BEAT) + BEAT) % BEAT / 8); m.position.z = 0.03 + 0.05 * w; m.position.y = 0.24 + 0.05 * w; }); cursor.visible = f % BEAT < BEAT * 0.55; cursor.position.set(-0.86, slots[0].position.y, slots[0].position.z + 0.02);
  }

  // ── 동전 ── 저절로 나가는 돈
  const coins = createCoins(scene, 40), FROM = [2, 4, 0, 3, 1, 2, 0, 4, 2]; let used = 0;
  // 톡 튀어나와 바닥에 서서 굴러 나간다
  function roll(f, at, x, y, { side = 1, z = 0.75, far = 1.0, high = 0.42 } = {}) {
    const t = f - at; if (t < 0 || t > 30) return;
    const u = clamp(t / 9), v = Math.max(t - 9, 0), k = 0.78, size = k * smooth((t + 2) / 4) * (1 - smooth((v - 12) / 9)); if (size < 0.15) return; const go = side * (0.35 * u + far * smooth(v / 21));
    coins.place(used++, { x: x + go, y: mix(y, RADIUS * k, u * u) + high * Math.sin(Math.PI * u) + 0.34 * arc(v / 9) + 0.15 * arc((v - 9) / 7), turn: side * 0.25 * t, z: mix(0.32, z, u), stand: 1, k: size });
  }
  function placeCoins(f) {
    used = 0; const wrapped = f > N / 2 ? f - N : f;
    if (wrapped < s.eight) s.leak.forEach((at, n) => { if (wrapped < s.eight - 2 || at < s.eight - BEAT) { const p = PILE[FROM[n]], t = smooth((at - s.leave + 4) / 12); roll(wrapped, at, mix(HOME_X, 0, t) + p.x, p.y + T / 2, { side: at < s.leave ? -1 : n % 2 ? 1 : -1, far: at < s.leave ? 0.55 : 0.9 }); } });
    s.raise.forEach((at, n) => { const out = gone(f, s.reader, 7); if (f > at - 9 && f < s.reader) coins.place(used++, { x: ([3, 6][n] - 4.5) * CELL, y: T * SMALL * (1 - clamp(jelly(f - at, 0.5) + jelly(f - at - 11, 0.25))) + 0.05 * 0.72 + (f < at ? drop(f, at, 2.6) : 0.42 * arc((f - at) / 11) + 0.14 * arc((f - at - 11) / 7)) + sum(s.shrug, (b, j) => jump(f, b + 4 + (j ? 9 - [3, 6][n] : [3, 6][n]), 11, 0.42)), k: 0.72 * out }); });
    if (f > s.reader && f < s.newCard) {
      const still = Math.min(f, s.hush); if (f < s.drop - 0.5) s.swipe.forEach((at, n) => roll(still, at, 0, 0.3, { side: n % 2 ? -1 : 1, z: 0.85, far: 0.95, high: 0.75 }));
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
  function placeWallet(f) {      // 나무늘보는 쳐다보지도 않는다
    wallet.visible = f > s.home - 2 && f < s.lost + 9; if (!wallet.visible) return;
    const X = [0.45, 0.72, 1.05], x = X[0] + sum(s.slide, (at, n) => rise(f, at, 8) * (X[n + 1] - X[n])), d = Math.max(f - s.lost + 4, 0);
    wallet.position.set(x, drop(f, s.home + 6, 2.6) - 0.007 * d * d + sum(s.slide, (at) => jump(f, at, 8, 0.24)) + 0.2 * arc((f - s.lost + 12) / 9) + (f > s.home + 6 ? 0.2 * arc((f - s.home - 6) / 10) : 0), 0.1); wallet.rotation.z = sum(s.slide, (at) => jelly(f - at, 0.12) - 0.22 * arc((f - at + 8) / 8)); squash(wallet, land(f, s.home + 6, 0.3) + sum(s.slide, (at) => leap(f, at, 8, 0.26)) - 0.2 * clamp(d / 6));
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
