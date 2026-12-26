// "로또, 이 번호는 하지 마세요.": 산호색 지폐 탑 하나가 1등 한 장의 몫이다. 같은 번호가 많이 팔릴수록 탑이 얇아진다.
// 48박(답) 전에는 답 번호가 보이지 않는다. 처음의 공 여섯 개는 물음표 쪽으로 돌아서 있다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing, random } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.72, HOME_X = 0.95, NEAR_X = 0.66;   // 처음과 마지막의 자리
const CORAL = '#f0654a', FONT = 'Pretendard Variable, Pretendard, sans-serif';
const R = 0.19, GAP = 0.43;                           // 공의 반지름과 줄 간격
const TALL = 2.8, NW = 0.62, ND = 0.32;               // 4억 3,856만 원어치 지폐 탑의 높이, 지폐의 폭과 깊이
const FULL = 438565140, SHEET_A = TALL * 1952302 / FULL, SHEET_B = TALL * 1373607 / FULL;   // 높이는 금액에 그대로 비례한다
const NUM_A = [1, 2, 3, 4, 5, 6], NUM_B = [1, 13, 17, 27, 34, 43];

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  await document.fonts.load(`800 100px ${FONT}`, '0123456789?');
  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const gone = (f, at, long = 8) => 1 - rise(f, at, long);                      // at에 다 사라져 있다
  const drop = (f, at, from, long = 9) => { const t = clamp((at - f) / long); return from * t * t; };
  const hop = (f, at, long, high) => high * Math.sin(Math.PI * clamp((f - at + long) / long));
  const bob = (f, high, off = 0) => high * Math.abs(Math.sin((Math.PI * (f - off)) / BEAT));       // 박자마다 바닥에 닿는다
  const sum = (list, fn) => list.reduce((q, x, i) => q + fn(x, i), 0);
  const tiny = (k) => Math.max(k, 1e-4);

  // ── 공 ── 앞에는 숫자, 뒤에는 물음표. 바닥이 0
  const shell = plastic('#d5dbe3', { roughness: 0.3 });
  const patch = (text, turn) => {
    const A = 0.92, map = drawing(1, 1, 256, (pen, w, h) => {
      pen.clearRect(0, 0, w, h); pen.fillStyle = '#ffffff'; pen.beginPath(); pen.arc(w / 2, h / 2, w * 0.48, 0, 7); pen.fill();
      pen.fillStyle = '#23262b'; pen.font = `800 ${w * (text.length > 1 ? 0.64 : 0.76)}px ${FONT}`; pen.fillText(text, w / 2, h * 0.54);
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, 24, 24, Math.PI / 2 - A, 2 * A, Math.PI / 2 - A, 2 * A), new THREE.MeshPhysicalMaterial({ map, transparent: true, roughness: 0.35, clearcoat: 0.4 }));
    m.rotation.y = turn; m.receiveShadow = true; return m;
  };
  const createSet = (numbers) => numbers.map((n) => { const g = new THREE.Group(), core = new THREE.Group(); core.position.y = R; g.add(core); put(core, new THREE.SphereGeometry(R, 48, 32), shell); core.add(patch(String(n), 0), patch('?', Math.PI)); scene.add(g); return { g, core }; });
  const setA = createSet(NUM_A), setB = createSet(NUM_B);
  const row = (i) => ({ x: (i - 2.5) * GAP, y: 0, z: 0 });
  const PYRAMID = [[0, 2], [-0.5, 1], [0.5, 1], [-1, 0], [0, 0], [1, 0]].map(([x, y]) => ({ x: x * 2.05 * R, y: y * R * 1.74, z: 0, level: y }));
  function ball({ g, core }, { x, y, z = 0, k = 1, q = 0, turn = 0 }) {          // turn 1이면 물음표가 앞
    g.visible = k > 0.01; if (!g.visible) return;
    g.position.set(x, y, z); g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k))); core.rotation.set(-0.12, turn * Math.PI, 0);
  }

  // ── 지폐 탑 ── 묶음 마흔넷. 남의 몫은 위에서부터 양옆으로 날아간다
  const M = 44, UNIT = TALL / M, o = new THREE.Object3D();
  function createTower() {
    const make = (g, m) => { const mesh = new THREE.InstancedMesh(g, m, M); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
    const notes = make(box(NW, UNIT - 0.007, ND, 0.006), plastic(CORAL, { roughness: 0.5, clearcoat: 0.15 })), bands = make(box(0.1, UNIT - 0.004, ND + 0.008, 0.003), matte('#fbe9e2'));
    const sheet = put(scene, new THREE.BoxGeometry(NW, 1, ND), plastic(CORAL, { roughness: 0.5, clearcoat: 0.15 }));
    // spot(i): 묶음 하나의 자리 { x, y, z, a, k }. thin: 끝에 남는 몫의 높이(0이면 없음)
    const place = (spot, { x = 0, y = 0, z = 0, thin = 0, tilt = 0, k = 1 } = {}) => {
      for (let i = 0; i < M; i++) { const p = spot?.(i) ?? { k: 0 }; o.position.set(p.x ?? 0, p.y ?? -5, p.z ?? 0); o.rotation.set(0, p.turn ?? 0, p.a ?? 0); o.scale.setScalar(tiny(p.k ?? 1)); o.updateMatrix(); notes.setMatrixAt(i, o.matrix); bands.setMatrixAt(i, o.matrix); }
      notes.instanceMatrix.needsUpdate = bands.instanceMatrix.needsUpdate = true;
      sheet.visible = thin > 0 && k > 0.01; if (sheet.visible) { sheet.position.set(x, y + thin / 2, z); sheet.scale.set(tiny(k), thin, tiny(k)); sheet.rotation.set(tilt * 0.5, tilt * 0.6, tilt); }
    };
    return place;
  }
  const towerL = createTower(), towerR = createTower();
  const jitter = (i) => 0.012 * (random(i, 3) - 0.5);
  const stackAt = (i, x, y, z, q = 0) => ({ x: x + jitter(i) * (1 + 3 * q), y: y + (i + 0.5) * UNIT * (1 - q), z });
  // [from, to] 동안 위에서부터 하나씩 떠난다
  function sliced(f, i, [from, to], base, only = 0) {
    const go = clamp((f - mix(from, to - 10, (M - 1 - i) / (M - 1))) / 10); if (go <= 0) return base;
    const side = only || (i % 2 ? 1 : -1); return { ...base, x: base.x + side * 1.25 * go * (2 - go), y: base.y + 0.35 * Math.sin(Math.PI * go * 0.8), a: -side * 0.9 * go, k: 1 - smooth((go - 0.35) / 0.65) };
  }

  // ── 용지 ── 칸만 있는 종이. 바닥에 흩어져 더미가 된다
  const SW = 0.25, SH = 0.36;
  const slipMap = drawing(SW, SH, 700, (pen, w, h) => {
    pen.fillStyle = '#ffffff'; pen.fillRect(0, 0, w, h); pen.strokeStyle = '#aab4c1'; pen.lineWidth = w * 0.03; pen.strokeRect(0, 0, w, h); pen.fillStyle = '#8e99a8'; pen.fillRect(w * 0.14, h * 0.08, w * 0.72, h * 0.07);
    for (let i = 0; i < 45; i++) { pen.fillStyle = [3, 11, 19, 22, 34, 40].includes(i) ? '#3a414b' : '#cfd6df'; pen.fillRect(w * (0.14 + (i % 7) * 0.107), h * (0.23 + Math.floor(i / 7) * 0.102), w * 0.075, h * 0.06); }
  });
  function createSlips(count) {
    const side = matte('#c4ccd6'), face = matte('#ffffff', { map: slipMap }), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SW, SH, 0.006), [side, side, side, side, face, face], count);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
    const place = (i, { x = 0, y = -5, z = 0, rx = 0, ry = 0, rz = 0, k = 0 }) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(tiny(k)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };
    return { place, count, done: () => { mesh.instanceMatrix.needsUpdate = true; } };
  }
  const slips = createSlips(720), wall = createSlips(50);
  // 더미의 크기는 팔린 장수에 비례한다: 11,232장은 506, 15,964장은 720
  const pileOf = (count, wide, high) => Array.from({ length: count }, (_, i) => {
    const level = i / count, r = wide * (1 - level * 0.82) * Math.sqrt(random(i, 1)), a = 6.283 * random(i, 2);
    return { x: r * Math.cos(a), z: r * Math.sin(a) * 0.6, y: 0.012 + high * level * (1 - 0.55 * (r / wide)), turn: 6.283 * random(i, 4), tx: 0.5 * (random(i, 5) - 0.5), tz: 0.5 * (random(i, 6) - 0.5) };
  });
  const pileA = pileOf(506, 1.1, 0.72), pileB = pileOf(720, 1.24, 0.81), heap = pileOf(230, 0.56, 0.36);
  function rain(f, pile, [from, to], { x = 0, z = -0.35, out = 0 } = {}) {
    for (let i = 0; i < slips.count; i++) {
      const p = pile?.[i]; if (!p) { slips.place(i, {}); continue; }
      const at = mix(from, to, (i / pile.length) ** 0.8), t = clamp((at - f) / 13), pulse = bob(f, 0.03 * (i / pile.length));
      slips.place(i, { x: x + p.x * (1 + 0.3 * t), y: p.y + 3.2 * t * t + pulse, z: z + p.z, rx: -Math.PI / 2 + p.tx + 2.5 * t * (random(i, 7) - 0.5), ry: p.turn + 3 * t * (random(i, 8) - 0.5), rz: p.tz, k: (f > at - 13 ? smooth((1 - t) * 4) : 0) * (1 - out) });
    }
    slips.done();
  }

  // ── 시상대 두 칸 ── 높은 뒤 칸이 1위, 낮은 앞 칸이 1~6번이 오른 4위
  const LOW = 0.28, HIGH = 1.04, stone = plastic('#dde3ea', { roughness: 0.6, clearcoat: 0.1 });
  const steps = [['No.4', LOW, 0.35, 0.5, 0.135], ['No.1', HIGH, -0.2, 0.55, 0.85]].map(([text, h, z, d, ty]) => {
    const g = new THREE.Group(); scene.add(g); put(g, box(2.74, h, d, 0.035), stone, 0, h / 2, 0);
    const map = drawing(1.2, 0.4, 500, (pen, w, hh) => { pen.clearRect(0, 0, w, hh); pen.fillStyle = '#7d8896'; pen.font = `800 ${hh * 0.62}px ${FONT}`; pen.fillText(text, w / 2, hh * 0.54); });
    const m = put(g, new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), 0, ty, d / 2 + 0.004); m.castShadow = m.receiveShadow = false;
    return { g, h, z };
  });
  const stepUp = (f) => rise(f, s.steps, 9) * gone(f, s.rainB[0] + 4, 9);
  const knock = (f) => sum(s.knock, (at) => spring(f - at, 0.05)) + spring(f - s.steps, 0.1);
  function placeSteps(f) { const up = stepUp(f), jolt = sum(s.b, (at) => spring(f - at, 0.05)); steps.forEach(({ g, z }, i) => { g.visible = up > 0.01; g.position.set(0, 0, z); g.scale.set(1, tiny(up * (1 - (i ? knock(f) + jolt : 0))), 1); }); }

  function placeSetA(f) {
    const idle = f > s.a[5] + 4 && !(f >= s.hush && f < s.drop);
    setA.forEach((b, i) => {
      if (f < s.equal - 12) {
        const p = row(i), at = s.a[i], up = stepUp(f), out = 1 - gone(f, s.rainB[0] + 2, 9);
        const shrug = idle && f < s.steps ? hop(f, Math.ceil(f / BEAT + 1e-6) * BEAT, BEAT, 0.1 * ((Math.floor(f / BEAT) + i) % 2)) : idle && f >= s.steps + BEAT && f < s.hush ? hop(f, Math.ceil(f / BEAT + 1e-6) * BEAT, BEAT, (0.1 + 0.05 * (Math.floor(f / BEAT) - s.steps / BEAT)) * ((Math.floor(f / BEAT) + i) % 2)) : idle ? bob(f, 0.03) : 0;
        ball(b, { x: p.x, y: drop(f, at, 3.2) + LOW * up * (f > s.steps - 9 ? 1 : 0) + shrug + (f > at && f < s.a[5] ? bob(f, 0.03) : 0), z: mix(0.85, 0.35, up), k: (f > at - 9 ? 1 : 0) * (1 - out), q: spring(f - at, 0.24) + spring(f - s.steps, 0.14) });
      } else pair(f, b, i, -1);
    });
  }
  // 당첨될 확률은 똑같다: 두 무더기가 같은 높이로 번갈아 뛴다
  function pair(f, b, i, side) {
    const p = PYRAMID[i], out = 1 - gone(f, s.towers, 9), n = Math.floor(f / BEAT), jump = (n % 2 === 0) === (side < 0) && f >= s.equal ? hop(f, (n + 1) * BEAT, BEAT, 0.42) : 0;
    ball(b, { x: side * 0.78 + p.x, y: p.y * (1 + 0.12 * jump) + drop(f, s.equal, 2.6) + jump, k: (f > s.equal - 9 ? 1 : 0) * (1 - out), q: spring(f - s.equal, 0.18) });
  }
  function placeSetB(f) {
    setB.forEach((b, i) => {
      const p = PYRAMID[i], r = row(i);
      if (f < s.drop - 12) {                                                     // 처음: 물음표 쪽
        const t = smooth((f - s.leave + 4) / 12), out = 1 - gone(f, s.pot, 8);
        ball(b, { x: mix(HOME_X + p.x - (HOME_X - NEAR_X), r.x, t), y: mix(p.y, 0, t) + bob(f, 0.05 + 0.03 * p.level * (1 - t)) + 0.35 * Math.sin(Math.PI * t) + hop(f, s.billIn + 9, 9, 0.18), z: mix(0, 0.1, t), k: 1 - out, q: spring(f - s.billIn - 9, 0.12), turn: 1 });
      } else if (f < s.equal - 12) {
        const at = s.b[i], t = smooth((f - s.rainB[0] + 2) / 14), out = 1 - gone(f, s.equal - 3, 8);     // 1위 자리에 꽂혔다가, 용지 더미 앞으로 내려온다
        const cheer = sum(s.cheer, (c) => hop(f, c, 10, 0.3));
        ball(b, { x: r.x, y: drop(f, at, 3.2) + mix(HIGH, 0, t * t) + 0.3 * Math.sin(Math.PI * t) + cheer + (f > s.b[5] ? bob(f, 0.035) : 0), z: mix(-0.2, 0.95, t), k: (f > at - 9 ? 1 : 0) * (1 - out), q: spring(f - at, 0.26) + sum(s.cheer, (c) => spring(f - c, 0.16)) });
      } else if (f < s.home - 12) pair(f, b, i, 1);
      else {                                                                     // 끝: 숫자를 보였다가 하나씩 숨긴다
        const t = rise(f, s.near, 8), turn = smooth((f - s.turn[i] + 5) / 6);
        ball(b, { x: mix(HOME_X, NEAR_X, t) + p.x, y: p.y + drop(f, s.home, 2.8, 10) + bob(f, 0.05 + 0.03 * p.level) + hop(f, s.turn[i], 6, 0.1), k: f > s.home - 10 ? 1 : 0, q: spring(f - s.home, 0.2) + spring(f - s.gift, 0.1) + spring(f - s.near, 0.14), turn });
      }
    });
  }

  function placeMoney(f) {
    const land = (at) => drop(f, at, 3.4), hit = (at) => spring(f - at, 0.1);
    let left = null, right = null, thinL = {}, thinR = {};
    const flutter = (at) => clamp((at - f) / 16);
    if (f < s.pot - 8) { const t = flutter(s.billIn); if (f > s.billIn - 16) thinL = { x: 0.25 * Math.sin(t * 7), y: 2.6 * t, z: 0.85, thin: SHEET_B, tilt: 0.9 * Math.sin(t * 9) * Math.min(1, t * 3) }; }
    else if (f < s.wall[0]) {                                                    // 하나가 둘로, 넷으로 나뉜다
      const u = s.split.map((at) => rise(f, at, 9)), k = gone(f, s.wall[0], 8);
      thinL = { z: 0.85, thin: SHEET_B, k: gone(f, s.pot, 7) };
      left = (i) => { const h = i >= M / 2 ? 1 : 0, j = i % (M / 2), e = j >= M / 4 ? 1 : 0; return { x: (h - 0.5) * 1.42 * u[0] + (e - 0.5) * 0.71 * u[1] + jitter(i), y: (i + 0.5 - h * (M / 2) * u[0] - e * (M / 4) * u[1]) * UNIT * (1 - hit(s.pot)) + land(s.pot) + 0.25 * Math.sin(Math.PI * u[0]) * h + 0.2 * Math.sin(Math.PI * u[1]) * e + (u[1] >= 1 ? hop(f, (Math.floor(f / BEAT) + 1) * BEAT, BEAT, 0.06) : 0), k }; };
    } else if (f < s.rainA[0] + 2) { const k = gone(f, s.rainA[0], 8); left = (i) => ({ ...stackAt(i, 0, land(s.share) + bob(f, 0.0), -0.1, hit(s.share) + (f > s.share + BEAT ? spring(f % BEAT, 0.05) : 0)), k: (f > s.share - 9 ? 1 : 0) * k }); }
    else if (f > s.potA - 9 && f < s.steps) { left = (i) => sliced(f, i, s.cutA, stackAt(i, 0, land(s.potA), -0.1, hit(s.potA))); if (f > s.potA) thinL = { z: -0.1 + 1.5 * rise(f, s.cutA[1] + 6, 10), y: hop(f, s.cutA[1] + 6, 10, 0.75), thin: SHEET_A, k: gone(f, s.steps - 2, 8) }; }
    else if (f > s.potB - 9 && f < s.equal) { left = (i) => sliced(f, i, s.cutB, stackAt(i, 0, land(s.potB), -0.1, hit(s.potB))); if (f > s.potB) thinL = { z: -0.1 + 1.6 * rise(f, s.cutB[1] + 6, 10), y: hop(f, s.cutB[1] + 6, 10, 0.75), thin: SHEET_B, k: gone(f, s.equal - 2, 8) }; }
    else if (f > s.towers - 9 && f < s.home) {
      const k = gone(f, s.home - 2, 8), q = hit(s.towers) + spring(f % BEAT, 0.015);
      left = (i) => ({ ...stackAt(i, -0.75, land(s.towers), -0.25, q), k }); right = (i) => { const p = sliced(f, i, s.cut, stackAt(i, 0.75, land(s.towers), -0.25, q), 1); return { ...p, k: (p.k ?? 1) * k }; }; if (f > s.towers) thinR = { x: 0.75, y: hop(f, s.cut[1] + 6, 10, 0.75), z: -0.25 + 1.45 * rise(f, s.cut[1] + 6, 10), thin: SHEET_B, k };
    } else if (f > s.gift - 16) { const t = flutter(s.gift), u = rise(f, N - 8, 8); thinL = { x: 0.1 + 0.2 * Math.sin(t * 7), y: 2.4 * t, z: 0.85, thin: SHEET_B, tilt: 0.9 * Math.sin(t * 9) * Math.min(1, t * 3), k: 1 - u }; }
    towerL(left, thinL); towerR(right, thinR);
  }

  function placeWall(f) {   // 용지 50장: 열 장씩 다섯 줄. 한 장만 탑 앞에 남는다
    const back = rise(f, s.share, 9), out = 1 - gone(f, s.rainA[0], 8);
    for (let i = 0; i < 50; i++) {
      const c = i % 10, r = Math.floor(i / 10), at = s.wall[r], me = i === 5, X = (c - 4.5) * 0.265, Y = 0.18 + r * 0.38;
      if (f < s.wall[0] - 10 || f > s.rainA[0]) { wall.place(i, {}); continue; }
      const wave = f > s.wall[4] ? hop(f, (Math.floor(f / BEAT) + 1) * BEAT, BEAT, 0.05 * ((c + Math.floor(f / BEAT)) % 2)) : 0;
      if (me) wall.place(i, { x: mix(X, 0, back), y: mix(Y, 0.2, back) + drop(f, at, 2.6) + (back < 1 ? wave : hop(f, (Math.floor(f / BEAT) + 1) * BEAT, BEAT, 0.3)), z: mix(0.1, 0.55, back), rx: -0.08, k: (f > at - 9 ? 1 : 0) * mix(1, 1.15, back) * (1 - out) });
      else wall.place(i, { x: X * (1 + 0.5 * back), y: Y + drop(f, at + (c % 5) * 0.4, 2.6) + wave, z: 0.1, rx: -0.08, k: (f > at - 9 ? 1 : 0) * (1 - back) });
    }
    if (f > s.towers - 9 && f < s.home) { const k = gone(f, s.home - 2, 8); wall.place(0, { x: -0.75, y: 0.2 + drop(f, s.towers + 8, 2.4) + (f > s.towers + 8 ? bob(f, 0.05) : 0), z: 0.45, rx: -0.08, k: 1.15 * k }); }
    wall.done();
  }
  function placeRain(f) {
    if (f > s.rainA[0] - 12 && f < s.potA) rain(f, pileA, s.rainA, { out: 1 - gone(f, s.potA - 2, 9) });
    else if (f > s.rainB[0] - 12 && f < s.potB) rain(f, pileB, s.rainB, { out: 1 - gone(f, s.potB - 2, 9) });
    else if (f > s.towers && f < s.home) rain(f, heap, [s.towers + 8, s.cut[0] + 8], { x: 0.75, z: 0.5, out: 1 - gone(f, s.home - 2, 8) });
    else rain(f, null, [0, 0]);
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeSetA(f); placeSetB(f); placeSteps(f); placeMoney(f); placeWall(f); placeRain(f);
  }

  let ready = false;
  function overlay() {
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96];                                    // 줄마다 [글자 크기, 내려오는 만큼]
    const PLACE = { 0: [94, 0], 2: TOP, 3: UNDER, 6: TOP, 7: UNDER, 11: TOP, 12: UNDER, 14: [112, 0], 16: TOP, 17: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
