// "1조를 하루 100만 원씩 쓰면, 언제 다 쓸까요?": 왼쪽 동전 더미를 꺼내 쓰면 오른쪽에 쇼핑백이 쌓인다.
//   동전 하나가 100만 원이다. 40박에 금고에서 쏟아지는 것도, 46박에 줄을 서는 것도 꼭 백 개(하루 이자 약 1억 원)다.
//   40박 전에는 돈이 늘어나는 모습을 보여주지 않는다(답이 샌다). 더미의 크기는 상징이고, 24.5박에 줄어드는 양은 부피로 23%다.
// 산호색은 동전과 진행자의 헤드폰에만 쓴다. 돈을 쓰는 까딱늘보는 회색 중절모를 쓰고, 20~28박에만 갓을 쓴다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast, PX } from '/videos/sloth/actor.js';
import { createCoins } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.78, FAR_AWAY = -26;
const COIN = 0.46, SLOPE = 0.78, TOP = 0.86, MAX = 900;   // 동전 크기, 더미의 비탈, 처음 더미의 높이
const LEFT = -0.98, HERO = 0.1, BAGS = 1.0;            // 더미, 까딱늘보, 쇼핑백의 자리

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['stand', 'carry', 'side', 'give', 'hold', 'flop', 'push', 'shrug', 'look'] });
  const hero = cast.actor(6);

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

  // ── 동전 ──
  const coins = createCoins(scene, MAX); { const old = coins.mesh.geometry, { points } = old.parameters; coins.mesh.geometry = new THREE.LatheGeometry(points, 26); old.dispose(); }   // 작게 보이는 동전이 수백 개라 모서리를 줄여 빨리 찍는다
  const c = new THREE.Object3D(); let used = 0;
  const lay = (x, y, z, { stand = 0, turn = 0, tip = 0, k = 1 } = {}) => { if (used >= MAX) throw new Error('동전이 모자라요'); c.position.set(x, y, z); c.rotation.set(stand * Math.PI / 2, turn, tip, 'YZX'); c.scale.setScalar(COIN * k); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); };
  // 더미: 꼭대기에서 내려오며 쌓은 껍질. 바닥 아래는 그리지 않으므로 top을 올리면 자라고 내리면 줄어든다
  const SHELL = []; for (let d = 0.02, l = 0; d < 1.8; d += 0.05, l++) { const r = 0.06 + SLOPE * d, n = Math.max(3, Math.round((2 * Math.PI * r) / 0.17)); for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (l % 2) + 0.35 * random(i, l)) / n) * Math.PI * 2; if (Math.sin(a) < -0.4) continue; SHELL.push({ d: d + 0.02 * random(i, l + 50), x: r * Math.cos(a), z: r * Math.sin(a), turn: 6.3 * random(i + 9, l), tip: 0.7 * (random(i, l + 90) - 0.5) }); } }
  const flesh = matte('#dd573c'), cores = [0, 1].map(() => put(scene, new THREE.ConeGeometry(SLOPE, 1, 60).translate(0, -0.5, 0), flesh));
  function heap({ x, z = 0, top, k = 1, shake = 0 }) {
    const on = top > 0.03; cores[0].visible = on; if (!on) return; const deep = Math.max(top - 0.05, 0.01); cores[0].position.set(x, deep * k, z); cores[0].scale.setScalar(deep * k);
    SHELL.forEach((p, i) => { const y = top - p.d; if (y < 0.005) return; lay(x + p.x * k, (y + shake * random(i, 7) * clamp(y * 3)) * k, z + p.z * k, { turn: p.turn, tip: p.tip, k: k * clamp(0.3 + y * 14) }); });
  }

  // ── 쇼핑백과 보따리 ── 원점은 바닥 가운데. 쇼핑백 폭 0.34, 몸통 높이 0.34
  const TEALS = ['#2f8f8b', '#57aaa4', '#24706d'].map((v) => matte(v, { roughness: 0.6 })), inside = matte('#1d5553'), cord = matte('#e9e4d8'), knotted = ['#8fa9b8', '#b9b19f', '#738f86'].map((v) => matte(v));
  function createBag(i) {
    const g = group(), cloth = TEALS[i % 3]; put(g, box(0.34, 0.34, 0.17, 0.012), cloth, 0, 0.17, 0); put(g, box(0.31, 0.006, 0.14, 0.002), inside, 0, 0.341, 0);
    for (const z of [-0.06, 0.06]) { const m = put(g, new THREE.TorusGeometry(0.075, 0.009, 8, 28, Math.PI), cord, 0, 0.335, z); m.scale.y = 1.35; }
    put(g, box(0.12, 0.12, 0.006, 0.003), cord, 0, 0.17, 0.085); return g;
  }
  function createBundle(i) {
    const g = group(), cloth = knotted[i % 3], m = put(g, new THREE.SphereGeometry(0.2, 40, 28), cloth, 0, 0.165, 0); m.scale.set(1.05, 0.84, 0.95);
    put(g, new THREE.SphereGeometry(0.05, 24, 18), cloth, 0, 0.345, 0); for (const e of [-1, 1]) { const ear = put(g, new THREE.ConeGeometry(0.055, 0.16, 20), cloth, e * 0.085, 0.385, 0); ear.rotation.z = e * 2.1; ear.scale.z = 0.5; }
    return g;
  }
  const rows = (counts, w, h) => counts.flatMap((n, r) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * w, r * h]));
  const BK = 0.62, stack = rows([5, 5, 5, 4, 4, 3, 1], 0.222, 0.213).map(([x, y], i) => ({ g: createBag(i), x, y, at: i < 7 ? s.pile + i * 8 : s.rush + (i - 7) * 4, k: BK }));
  const sacks = rows([4, 3, 2, 1], 0.33, 0.25).map(([x, y], i) => ({ g: createBundle(i), x, y, at: s.bundle + i * 8, k: 0.78 }));
  const flying = [];                                    // 더미에서 나와 짐이 되기 전까지의 동전
  function placeStack(f, list, gone, side) {
    list.forEach(({ g, x, y, at, k }, i) => {
      const u = clamp((f - at + 14) / 14), on = f > at - 14 && f < gone + 10; if (!on) return size(g, 0);
      const off = exit(f, gone + 4 + 3 * random(i, 5), 13), px = mix(LEFT + 0.1, BAGS + x, u), py = mix(TOP, y, u * u) + 1.15 * arc(u);
      if (u < 0.5) { size(g, 0); flying.push([px, py, 0.15 * u, 12 * u]); return; }
      size(g, k * smooth((u - 0.45) * 5), jelly(f - at, 0.16) + (f > at + 20 ? jelly(f - s.over, 0.04) : 0)); g.position.set(px + side * 4.6 * off, py + 1.2 * off * random(i, 6), 0.1 + 0.07 * (i % 2)); g.rotation.set(0, 0.24 * (random(i, 3) - 0.5) + 6 * (1 - u), -side * off * (0.5 + random(i, 8)));
    });
  }

  // ── 손에 든 쇼핑백 둘과 이야기에 나오는 하나 ──
  const held = [0, 1].map(createBag), extra = createBag(0), lone = createBundle(1);

  // ── 금고 ── 문은 앞면 오른쪽 경첩으로 열린다. 폭 0.95
  const steel = plastic('#aeb6bf', { roughness: 0.42 }), dark = matte('#3e464f'), trim = plastic('#7f8993', { roughness: 0.35 });
  const safe = group(); { const T = 0.09, W = 0.98, H = 0.98, D = 0.62; put(safe, box(W, T, D, 0.03), steel, 0, 0.08 + T / 2, 0); put(safe, box(W, T, D, 0.03), steel, 0, 0.08 + H - T / 2, 0); for (const e of [-1, 1]) { put(safe, box(T, H, D, 0.03), steel, e * (W - T) / 2, 0.08 + H / 2, 0); for (const z of [-0.2, 0.2]) put(safe, new THREE.CylinderGeometry(0.05, 0.04, 0.09, 24), dark, e * 0.36, 0.045, z); } put(safe, box(W - 0.04, H - 0.04, 0.05, 0.01), dark, 0, 0.08 + H / 2, -D / 2 + 0.03); }
  const door = group(safe); door.position.set(0.4, 0.57, 0.29); put(door, box(0.8, 0.8, 0.07, 0.03), trim, -0.4, 0, 0); put(door, box(0.68, 0.68, 0.03, 0.012), steel, -0.4, 0, 0.032);
  const wheel = group(door); wheel.position.set(-0.4, 0, 0.085); put(wheel, new THREE.TorusGeometry(0.15, 0.02, 14, 48), dark); put(wheel, new THREE.SphereGeometry(0.045, 24, 18), dark); for (let i = 0; i < 3; i++) { const m = put(wheel, new THREE.CylinderGeometry(0.013, 0.013, 0.3, 14), dark); m.rotation.z = (i * Math.PI) / 3; }
  const SAFE_X = 0.96;
  function placeSafe(f) {
    const on = between(f, s.safe - 13, s.wall + 1); size(safe, on ? 0.92 : 0, jelly(f - s.safe, 0.08) + [0, 1, 2].reduce((q, i) => q + jelly(f - s.pour - i * BEAT, 0.05), 0) + jelly(f - s.shut, 0.05) + jelly(f - s.open, 0.16)); if (!on) return;
    safe.position.set(SAFE_X, 0, -0.1 + FAR_AWAY * (1 - rush(f, s.safe)) + FAR_AWAY * exit(f, s.wall, 12)); safe.rotation.y = -0.34;
    const closed = glide(f, s.shut, 9), burst = f > s.open - 1 ? 1 - (1 - clamp((f - s.open + 1) / 5)) ** 3 : 0; door.rotation.y = 2 * (1 - closed) + 2 * burst + jelly(f - s.open - 4, 0.3); wheel.rotation.z = -4 * glide(f, s.shut + 8, 12) + 5 * burst;
  }

  // ── 백 개 ── 금고에서 쏟아져 까딱늘보를 묻고, 열 개씩 열 줄로 서고, 더미로 들어간다
  const BURY = []; [16, 15, 14, 13, 12, 10, 8, 7, 5].forEach((n, l) => { for (let i = 0; i < n; i++) { const a = mix(-0.35, Math.PI + 0.35, (i + 0.5) / n), r = 0.76 - 0.052 * l; BURY.push([r * Math.cos(a), 0.03 + 0.068 * l, 0.62 * r * Math.sin(a) + 0.1, 6 * random(i, l), 0.9 * (random(l, i) - 0.5)]); } });
  const WALL_X = 0.42, PITCH = 0.213, wallAt = (i) => { const r = Math.floor(i / 10); return [WALL_X + ((i % 10) - 4.5) * PITCH, 0.12 + r * PITCH, 0.25, s.wall + r * 8]; };
  const PILE2 = 0.42, pileTop = (f) => 0.62 + 0.13 * smooth((f - s.rain1) / 28) + 0.13 * smooth((f - s.rain2 + 4) / 20);
  function placeHundred(f) {
    if (between(f, s.open - 1, s.rain1 + 40)) for (let i = 0; i < 100; i++) {
      const b = BURY[i], at = s.open + 5 + Math.round(42 * (i / 99)), u = clamp((f - at + 12) / 12); if (u <= 0 || f < s.open - 2) continue;
      let x = mix(SAFE_X - 0.2, HERO + b[0], u), y = mix(0.55, b[1], u * u) + (1.1 + 0.7 * random(i, 2)) * arc(u), z = mix(0.3, b[2], u), turn = b[3], tip = b[4] + 9 * (1 - u), stand = 0;
      const [wx, wy, wz, when] = wallAt(i), v = glide(f, when + (i % 10) * 0.4, 13); if (v > 0) { x = mix(x, wx, v); y = mix(y, wy, v) + 0.5 * arc(v); z = mix(z, wz, v); stand = v; turn = mix(turn, 0, v); tip = mix(tip, 0, v); }
      const lift = glide(f, s.one, 14); y += 0.98 * lift + 0.13 * arc((f - 52.75 * BEAT - 0.9 * (i % 10)) / 8); const nod = Math.floor(i / 10); if (f > when + 10 && f < s.one) z += 0.12 * arc((f - 51 * BEAT - nod) / 10);
      const fall = clamp((f - s.rain1 + 5 - Math.round(24 * random(i, 4)) - 3 * (nod / 10)) / 10); if (fall >= 1) continue; if (fall > 0) { const a = 6.3 * random(i, 11), r = 0.4 * random(i, 12); x = mix(x, PILE2 + r * Math.cos(a), fall); y = mix(y, 0.6 - r, fall ** 2); z = mix(z, r * 0.6, fall); stand = 1 - fall; tip = 5 * fall; }
      lay(x, y, z, { stand, turn, tip });
    }
    [[s.rain2, PILE2, 0.7, 100], [s.more1, -1.0, 0.7, 100], [s.more2, -1.0, 0.85, 100], [s.rise1, 0, 1.1, 60], [s.rise2, 0, 1.4, 60], [s.rise3, 0, 1.6, 60]].forEach(([at, x0, high, n], m) => {   // 위에서 쏟아지는 돈
      if (!between(f, at - 12, at + 34)) return; for (let i = 0; i < n; i++) { const u = (f - at + 11 - (m > 2 ? 14 : 20) * (i / n)) / 11; if (u <= 0 || u >= 1) continue; const a = 6.3 * random(i, m), r = (m > 2 ? 0.45 + 0.5 * random(i, m + 20) : 0.42 * random(i, m + 20)); lay(x0 + r * Math.cos(a), mix(4.4, high - (m > 2 ? r : r * 0.8), u ** 1.6), r * Math.abs(Math.sin(a)) * 0.8, { turn: a * 3, tip: 8 * (1 - u) + a }); }
    });
  }
  // 하루에 하나: 더미에서 까딱늘보의 쇼핑백으로
  function single(f, at, from, to, high = 0.8) { const u = clamp((f - at + 13) / 13); if (u > 0 && u < 1) lay(mix(from[0], to[0], u), mix(from[1], to[1], u) + high * arc(u), mix(from[2], to[2], u), { stand: 1, turn: 6.3 * u }); }

  // ── 수레 ── 쇼핑백 열 개. 원점은 바닥 가운데, 손잡이는 왼쪽
  const cart = group(), rolls = []; put(cart, box(1.0, 0.05, 0.5, 0.02), steel, 0, 0.17, 0); for (const z of [-0.18, 0.18]) { const m = put(cart, new THREE.CylinderGeometry(0.018, 0.018, 0.68, 16), dark, -0.49, 0.5, z); m.rotation.z = 0.08; for (const x of [-0.36, 0.36]) { const w = put(cart, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 28), dark, x, 0.075, z); w.rotation.x = Math.PI / 2; put(w, box(0.03, 0.054, 0.1, 0.004), cord); rolls.push(w); } } { const m = put(cart, new THREE.CylinderGeometry(0.024, 0.024, 0.44, 16), dark, -0.517, 0.84, 0); m.rotation.x = Math.PI / 2; }
  const load = rows([4, 3, 2, 1], 0.222, 0.213).map(([x, y], i) => { const g = createBag(i); cart.add(g); g.position.set(x + 0.06, 0.196 + y, 0.02 * (i % 2)); g.scale.setScalar(BK); g.rotation.y = 0.2 * (random(i, 3) - 0.5); return { g, y: 0.196 + y }; });
  function placeCart(f) {
    const on = between(f, s.cart - 13, s.rise1 + 2); size(cart, on ? 0.92 : 0, jelly(f - s.cart, 0.06)); if (!on) return; const x = 0.98 - 4 * (1 - rush(f, s.cart)) + 0.1 * Math.sin((f - s.cart) / 11) * smooth((f - s.cart) / 8) + 3.4 * exit(f, s.rise1, 12);
    cart.position.set(x, 0, 0.15); cart.rotation.y = -0.16; rolls.forEach((w) => { w.rotation.y = -(f - s.cart) * 0.35; }); load.forEach(({ g, y }, i) => { g.position.y = y + 0.05 * arc(((f - s.cart + i * 3) % 16) / 7) * (f < s.turn ? 1 : 0) * (y > 0.3 ? 1 : 0.3); });
  }

  // ── 모자 ──
  const felt = matte('#8b929b'), ribbon = matte('#565d66'), horse = matte('#23211f');
  const fedora = group(hero.body); { const pts = [[0, 0.21], [0.12, 0.2], [0.2, 0.235], [0.245, 0.2], [0.285, 0]].map(([r, y]) => new THREE.Vector2(r, y)); const crown = put(fedora, new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(30), 56), felt); crown.material.side = THREE.DoubleSide; crown.scale.z = 0.85; const band = put(fedora, new THREE.CylinderGeometry(0.278, 0.291, 0.06, 56, 1, true), ribbon, 0, 0.032, 0); band.scale.z = 0.86; const brim = put(fedora, new THREE.CylinderGeometry(0.44, 0.43, 0.024, 64), felt, 0, 0, 0); brim.scale.z = 0.8; }
  const gat = group(hero.body); { put(gat, new THREE.CylinderGeometry(0.17, 0.205, 0.33, 48), horse, 0, 0.16, 0); put(gat, new THREE.CylinderGeometry(0.58, 0.6, 0.014, 72), horse, 0, 0, 0).scale.z = 0.8; put(gat, new THREE.CylinderGeometry(0.208, 0.21, 0.03, 48), ribbon, 0, 0.02, 0); for (const e of [-1, 1]) { const m = put(gat, new THREE.CylinderGeometry(0.008, 0.008, 0.62, 10), horse, e * 0.33, -0.29, 0.1); m.rotation.z = -e * 0.16; } }
  const HAT = { stand: [500, 0], carry: [505, 0], side: [500, 0.05], give: [505, 0], hold: [500, 0], push: [500, 0], shrug: [500, 0], look: [510, 0], flop: [340, 0.22] };

  // ── 까딱늘보와 돈 ──
  function placeStory(f, w) {
    const F = Math.round(f), step = (a, b) => F >= a && F < b; let p = { pose: 'stand', scale: 0 }, pile = { x: LEFT, top: 0 }, hands = 0, bag = null, sack = 0, gatted = step(s.gat, s.back);
    // 0~28: 꺼내 쓴다. 더미는 그대로다
    if (w < s.back - 14 + 2 * BEAT && w > s.off - N - 6) {
      const m = glide(w, s.leave + 6, 14), grow = rush(w, s.again - N + 4, 16);
      pile = { x: mix(0.42, LEFT, m), top: TOP * (w < 0 ? grow : 1) - 0.083 * TOP * glide(f, s.less, 10) * (w > 0 ? 1 : 0), k: 0.9, shake: 0.05 * (hop(w, 9.5, 1) + hop(w, 11.5, 1) + hop(w, 2, 1)) };
      p = { pose: 'carry', x: mix(1.42, HERO, m) + 2.4 * (1 - rush(w, s.again - N)), scale: mix(0.6, 0.78, m), y: 0.12 * arc((w - s.leave + 6) / 12), squash: jelly(w - s.again + N, 0.08) + jelly(w - 2 * BEAT, 0.05) + jelly(w - s.leave - 6, 0.07) + jelly(w - s.buy1, 0.05) + jelly(w - s.buy2, 0.05) }; hands = 1;
      if (f >= s.pile - 8 && f < N / 2) hands = 1 - smooth((f - s.pile + 8) / 6);
      if (step(s.pile - 2, s.back)) {
        p.pose = F < s.glance ? 'give' : F < s.rush ? 'side' : F < s.over ? 'give' : F < s.gat ? 'side' : F < s.less - 8 ? 'hold' : 'side'; p.flip = step(s.glance, s.rush) || step(s.less - 8, s.back); p.squash = [s.glance, s.over, s.gat, s.less - 8].reduce((q, at) => q + jelly(f - at, 0.09), 0) + (step(s.pile, s.glance) ? jelly((f - s.pile) % 8, 0.035) : 0) + (step(s.rush, s.over) ? jelly((f - s.rush) % 8, 0.05) : 0);
        p.y = 0; p.head = p.pose === 'side' ? 12 * smooth((f - s.glance) / 5) : 0; sack = step(s.gat, s.less - 8) ? 1 : 0; p.bends = p.pose === 'give' ? [{ x: 880, y: 520, r: 110, dy: -26 * arc((f % 8) / 8) }] : [];
      }
    }
    // 28~46: 뻗었다가, 은행에 넣고, 하나 꺼낸다
    if (f >= s.back - 14 + 2 * BEAT || f >= s.back) if (f < s.wall + 6) {
      const u = [0, 1, 2].map((i) => smooth((f - s.pour - i * BEAT + 10) / 10)); pile = { x: LEFT, k: 0.9, top: (TOP * 0.917) * (1 - (u[0] + u[1] + u[2]) / 3), shake: 0.05 * (hop(f, 31, 1) + hop(f, 33, 1)) };
      const pose = F < s.flop - 1 ? 'stand' : F < s.safe - 4 ? 'flop' : F < s.shut + 6 ? 'side' : 'give', drop = clamp((f - s.flop + 8) / 8);
      p = { pose, x: HERO + (pose === 'flop' ? 0.3 : 0), scale: 0.78, squash: jelly(f - s.back, 0.08) + jelly(f - s.flop, 0.2) + jelly(f - s.plop, 0.1) + jelly(f - s.safe + 4, 0.1) + jelly(f - s.shut - 6, 0.05) + jelly(f - s.open - 2, 0.05), lean: pose === 'stand' ? 0.5 * drop ** 2 : 0, y: 0, head: f > s.open ? 10 * (smooth((f - 43 * BEAT) / 4) - smooth((f - 44.5 * BEAT) / 4)) : 0 };
      if (step(s.plop - 12, s.safe)) bag = [HERO + 0.62, 0.45 + 2.6 * (1 - clamp((f - s.plop + 11) / 11) ** 2) + 2.8 * exit(f, s.safe, 10), 0.05, 0.62, jelly(f - s.plop, 0.2), -0.12];
    }
    // 46~58: 옆에서 세어 보고, 하나 쓰는 동안 백 개가 들어온다
    if (f >= s.wall + 6 - 6 && f < s.cart - 4) {
      const m = glide(f, s.wall + 12, 14), pose = F < s.wall + 6 ? 'give' : F < s.one - 4 ? 'side' : 'hold', out = 4 * exit(f, s.cart - 5, 9);
      p = { pose, x: mix(HERO, -1.12, m) - out, scale: mix(0.78, 0.6, m), squash: jelly(f - s.wall - 12, 0.08) + jelly(f - s.one, 0.08) + jelly(f - s.out2, 0.08) + jelly(f - s.rain1, 0.05) + jelly(f - s.rain2, 0.05), y: 0.1 * arc(m), head: F < s.one - 4 ? 10 * smooth((f - 49 * BEAT) / 5) : 0 };
      if (F >= s.one - 14) { pile = { x: PILE2, z: FAR_AWAY * (1 - rush(f, s.one - 2)) + FAR_AWAY * exit(f, s.cart - 5, 10), top: pileTop(f), shake: 0.04 * (f > s.rain1 && f < s.rain1 + 28 ? arc(((f - s.rain1) % 8) / 8) : 0) }; bag = F >= s.one - 4 ? [p.x + 0.0, 0.2 + 0.05 * arc((f - s.one) / 10), 0.2, 0.62, jelly(f - s.one, 0.14) + jelly(f - s.out2, 0.14), 0] : null; }
    }
    // 58~64: 열 배를 써도
    if (f >= s.cart - 14 && f < s.rise1 - 2) {
      if (F >= s.cart - 4) { p = { pose: F < s.turn - 3 ? 'push' : 'side', flip: F >= s.turn - 3, x: 0.02 - 4 * (1 - rush(f, s.cart)) + 0.1 * Math.sin((f - s.cart) / 11) * smooth((f - s.cart) / 8), scale: 0.72, squash: jelly(f - s.cart, 0.07) + jelly(f - s.turn + 3, 0.09), y: 0.04 * arc(((f - s.cart) % 8) / 8) * (F < s.turn - 3 ? 1 : 0), lean: F < s.turn - 3 ? -0.05 : 0 }; pile = { x: -1.0, z: FAR_AWAY * (1 - rush(f, s.cart + 6)), top: 0.55 + 0.17 * smooth((f - s.more1) / 20) + 0.17 * smooth((f - s.more2) / 20) }; }
    }
    // 64~72: 더미가 까딱늘보를 태우고 솟는다
    if (f >= s.rise1 - 2 && f < s.home + 2) {
      const up = [s.rise1, s.rise2, s.rise3].map((at) => clamp((f - at + 3) / 12)).map((v) => 1 - (1 - v) ** 3), top = 0.88 + 0.24 * (up[0] + up[1] + up[2]), z = FAR_AWAY * exit(f, s.home, 12), m = glide(f, s.rise1 + 4, 14), leap = clamp((f - s.rise1 + 2) / 10);
      pile = { x: mix(-1.0, 0, m), z, top }; p = { pose: F < s.shrug - 1 ? 'stand' : 'shrug', x: mix(0.02, 0, leap), y: 0, z, scale: mix(0.72, 0.62, leap), squash: jelly(f - s.rise1 - 8, 0.1) + jelly(f - s.rise2 - 3, 0.09) + jelly(f - s.rise3 - 3, 0.09) + jelly(f - s.shrug, 0.09) + jelly(f - 69.5 * BEAT, 0.1), shadowK: 0 }; p.lift = mix(0, top - 0.07, smooth(leap * 1.4)) + 0.4 * arc(leap) + 0.2 * arc((f - 69 * BEAT) / 8);
    }
    hero.place(p); if (p.lift) hero.group.position.y = p.lift;
    const [px, tilt] = HAT[p.pose], flopped = p.pose === 'flop', [hx, hy] = hero.at(px, flopped ? 372 : 212), twirl = 6.28 * (glide(f, s.gat + 4, 14) + glide(f, s.back + 4, 14)); for (const [g, on] of [[fedora, !gatted], [gat, gatted]]) { g.visible = on && p.scale > 0.01; g.position.set(hx + (p.head ?? 0) * PX, hy + hero.card.position.y + 0.3 * (arc((f - s.gat + 7) / 14) + arc((f - s.back + 7) / 14)), 0.02); g.rotation.set(0.2, twirl, tilt); }
    // 손에 든 짐
    held.forEach((g, i) => { size(g, hands * 0.62 * (p.scale / 0.7), jelly(f - (i ? s.buy2 : s.buy1), 0.2) + jelly(w - 2 * BEAT, i ? 0 : 0.2)); g.position.set(p.x + (i ? 0.47 : -0.49) * p.scale, (p.y ?? 0) + 0.01, 0.16); g.rotation.y = i ? -0.2 : 0.2; });
    size(extra, bag ? bag[3] : 0, bag?.[4] ?? 0); if (bag) { extra.position.set(bag[0], bag[1], bag[2]); extra.rotation.z = bag[5]; }
    size(lone, sack * 0.8 * smooth((f - s.gat) / 6 + 0.4), jelly(f - s.gat, 0.12)); lone.position.set(p.x, 0.3, 0.2);
    return { p, pile };
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= N / 2 && f >= s.home - 14 ? f - N : f, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 8) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    used = 0; flying.length = 0; cores.forEach((m) => { m.visible = false; });
    const { p, pile } = placeStory(f, w); if (pile.top > 0.03) heap(pile);
    placeStack(f, stack, s.sweep, 1); placeStack(f, sacks, s.clear, 1); flying.forEach(([x, y, z, turn]) => lay(x, y, z, { stand: 1, turn }));
    placeSafe(f); placeCart(f); placeHundred(f);
    if (between(f, s.open + 8, s.wall + 10)) { const fill = smooth((f - s.open - 8) / 50) * (1 - smooth((f - s.wall) / 8)); cores[1].visible = fill > 0.02; cores[1].position.set(HERO, 0.6 * fill, 0.12); cores[1].scale.set(0.82 * fill, 0.6 * fill, 0.5 * fill); }
    // 하루에 하나씩
    single(w, 2 * BEAT, [0.42, 0.8, 0.2], [1.13, 0.22, 0.2], 0.5); if (f < N / 2) { single(f, s.buy1, [LEFT, TOP, 0.2], [HERO - 0.36, 0.25, 0.2]); single(f, s.buy2, [LEFT, TOP, 0.2], [HERO + 0.36, 0.25, 0.2], 1.2); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 12; j++) single(f, s.pour + i * BEAT - 6 + j * 0.8, [LEFT + 0.3 * (random(j, i) - 0.5), 0.75 - i * 0.22, 0.2], [SAFE_X, 0.5, 0.1], 1.1 + 0.3 * random(i, j));
    if (between(f, s.open - 1, s.wall + 4)) { const u = clamp((f - s.open + 1) / 8), v = exit(f, s.wall + 3, 10), [hx, hy] = hero.at(915, 505); lay(mix(SAFE_X - 0.2, HERO + hx * 0.78, u), mix(0.6, hy * 0.78 + 0.1, u) + 0.35 * arc(u) + 0.5 * arc((f - 43.5 * BEAT) / 16) + 3 * v, 0.62, { stand: 1, turn: 6.3 * glide(f, 42 * BEAT, 12) + 12.6 * smooth((f - 43.5 * BEAT) / 16), k: 1.25 }); }
    for (const at of [s.one, s.out2]) single(f, at, [PILE2, 0.7, 0.2], [-1.12, 0.45, 0.2], 0.7);
    // 마지막: 진행자 옆에 동전 하나
    if (f >= s.home - 12 && f < s.again + 6) { const k = 1.9, y = 0.23 * COIN * k, a = f / BEAT; lay(0.45, y + 2.6 * (1 - clamp((f - s.home + 11) / 11) ** 2) + hop(f, 75, 0.3) + hop(f, 80, 0.3), 0.2, { stand: 1, turn: 0.4 + 6.28 * (glide(f, 75 * BEAT, 12) + glide(f, 80 * BEAT, 12)) + 0.5 * Math.sin((a - 72) * 0.8), k: k * (1 - smooth((f - s.again) / 6)) }); }
    coins.mesh.count = used; coins.done();
  }

  // ── 화면 글자 ──
  let ready = false;
  function overlay(frameNo) {
    update(frameNo);
    if (ready) return; ready = true;
    const UP = [84, -14], UNDER = [84, 96], PLACE = { 0: [94, -14], 1: [94, 108], 6: [94, 30], 9: [90, 30], 14: [128, 30] };
    for (const a of [2, 4, 7, 10, 12, 15, 17, 19, 21, 23]) { PLACE[a] = UP; PLACE[a + 1] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
