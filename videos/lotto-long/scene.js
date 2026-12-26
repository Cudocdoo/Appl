// 첫 롱폼(가로 1920x1080). 물음표 공 여섯 개는 보는 사람이 고른 번호, 산호색은 돈이다. 돈의 높이는 금액에 비례한다.
// 말하는 절에서는 물체가 조용히 자리를 잡고, 비트가 터지는 후렴에서 답이 꽂힌다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing, random } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';

export const look = { targetY: 0.88, captionTop: 150, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const FONT = 'Pretendard Variable, Pretendard, sans-serif', CORAL = '#f0654a', INK = '#2f5fd0';
const SLOTH_X = -1.05, SLIP_X = 0.72;                 // 처음과 마지막의 자리
const R = 0.125, GAP = 0.285;                         // 공의 반지름과 줄 간격
const BANK = 1.6 / 21928257000;                       // 1원의 높이. 1등 상금 전체(219억)가 1.6
const POT = 1.6, RICH = 12361740000 * BANK, THIN = 0.007;   // 200만 원 아래는 선으로 보이는 가장 얇은 두께
const RANK5 = [7, 12, 15, 24, 25, 43], RANK4 = [1, 2, 3, 4, 5, 6], RANK3 = [7, 14, 21, 28, 35, 42], RANK2 = [4, 11, 18, 25, 32, 39], RANK1 = [1, 13, 17, 27, 34, 43];

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, BEAT = tl.framesPerBeat, N = tl.totalFrames;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY, percent: 0.125 });
  await document.fonts.load(`800 100px ${FONT}`, '0123456789?위');
  const tiny = (k) => Math.max(k, 1e-4), o = new THREE.Object3D();
  const rise = (f, at, long = 9) => smooth((f - at + long) / long);              // at에 도착한다
  const show = (f, from, to, long = 9) => rise(f, from, long) * (1 - rise(f, to, long));   // from에 와 있고 to에 다 사라져 있다
  const drop = (f, at, from, long = 9) => { const t = clamp((at - f) / long); return from * t * t; };
  const hop = (f, at, long, high) => high * Math.sin(Math.PI * clamp((f - at + long) / long));
  const beatHop = (f, high) => hop(f, (Math.floor(f / BEAT) + 1) * BEAT, BEAT, high);
  const between = (f, a, b) => f > a - 12 && f < b;

  // ── 공 ── 앞에는 숫자, 뒤에는 물음표. 바닥이 0
  const shell = plastic('#d5dbe3', { roughness: 0.3 }), sphere = new THREE.SphereGeometry(R, 40, 28);
  const patchGeo = (() => { const A = 0.92; return new THREE.SphereGeometry(R * 1.004, 24, 24, Math.PI / 2 - A, 2 * A, Math.PI / 2 - A, 2 * A); })();
  const patchMat = (text) => new THREE.MeshPhysicalMaterial({ transparent: true, roughness: 0.35, clearcoat: 0.4, map: drawing(1, 1, 256, (pen, w, h) => {
    pen.clearRect(0, 0, w, h); pen.fillStyle = '#ffffff'; pen.beginPath(); pen.arc(w / 2, h / 2, w * 0.48, 0, 7); pen.fill();
    pen.fillStyle = '#23262b'; pen.font = `800 ${w * (text.length > 1 ? 0.64 : 0.76)}px ${FONT}`; pen.fillText(text, w / 2, h * 0.54);
  }) });
  const asking = patchMat('?');
  const createSet = (numbers) => numbers.map((n) => {
    const g = new THREE.Group(), core = new THREE.Group(); core.position.y = R; g.add(core); put(core, sphere, shell);
    [[n === '?' ? asking : patchMat(String(n)), 0], [asking, Math.PI]].forEach(([m, turn]) => { const p = new THREE.Mesh(patchGeo, m); p.rotation.y = turn; p.receiveShadow = true; core.add(p); });
    scene.add(g); return { g, core };
  });
  const mine = createSet(Array(6).fill('?')), sets = { 5: createSet(RANK5), 4: createSet(RANK4), 3: createSet(RANK3), 1: createSet(RANK1) };
  const hide = (set) => set.forEach(({ g }) => { g.visible = false; });
  function ball({ g, core }, { x, y, z = 0, k = 1, q = 0, turn = 0 }) {          // turn 1이면 물음표가 앞
    g.visible = k > 0.01; if (!g.visible) return;
    g.position.set(x, y, z); g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k))); core.rotation.set(-0.12, turn * Math.PI, 0);
  }
  const row = (i) => (i - 2.5) * GAP;
  const PYRAMID = [[0, 2], [-0.5, 1], [0.5, 1], [-1, 0], [0, 0], [1, 0]].map(([x, y]) => ({ x: x * 2.05 * R, y: y * R * 1.74 }));

  // ── 용지 한 장 ── 일곱 칸씩 45칸. 두 번 접힌다. 표시는 칸마다 따로 붙는 조각
  const W = 0.98, H = 1.36, cell = (n) => ({ x: (-0.5 + 0.115 + ((n - 1) % 7) * 0.1283) * W, y: (0.5 - 0.17 - Math.floor((n - 1) / 7) * 0.118) * H });
  const paint = (numbers) => drawing(W, H, 900, (pen, w, h) => {
    pen.fillStyle = '#ffffff'; pen.fillRect(0, 0, w, h); pen.strokeStyle = '#aab4c1'; pen.lineWidth = w * 0.012; pen.strokeRect(0, 0, w, h);
    pen.fillStyle = '#8e99a8'; pen.fillRect(w * 0.07, h * 0.045, w * 0.3, h * 0.03);
    for (let n = 1; n <= 45; n++) { const c = cell(n), x = w / 2 + (c.x / W) * w, y = h / 2 - (c.y / H) * h; pen.strokeStyle = '#c3cbd6'; pen.lineWidth = w * 0.005; pen.strokeRect(x - w * 0.05, y - h * 0.047, w * 0.1, h * 0.094); if (numbers) { pen.fillStyle = '#7d8896'; pen.font = `600 ${w * 0.056}px ${FONT}`; pen.fillText(String(n), x, y + h * 0.003); } }
  });
  function createSheet() {
    const g = new THREE.Group(), face = matte('#ffffff', { map: paint(true) }), back = matte('#dfe5ec'), side = matte('#c4ccd6'); scene.add(g);
    // 네 칸: 위아래로 접고, 다시 좌우로 접는다
    const top = new THREE.Group(), quarter = [];
    const piece = (parent, qx, qy) => { const geo = new THREE.BoxGeometry(W / 2, H / 2, 0.008), uv = geo.attributes.uv; for (let i = 16; i < 20; i++) uv.setXY(i, (uv.getX(i) + qx) / 2, (uv.getY(i) + qy) / 2); const m = put(parent, geo, [side, side, side, side, face, back], (qx - 0.5) * W / 2, (qy ? 1 : -1) * H / 4, 0); quarter.push(m); return m; };
    const left = new THREE.Group(), right = new THREE.Group(); g.add(left, right);
    const tops = [left, right].map((half, qx) => { piece(half, qx, 0); const t = new THREE.Group(); half.add(t); piece(t, qx, 1); return t; });
    const marks = {};
    const mark = (n, color) => { const c = cell(n), m = new THREE.Mesh(box(W * 0.1, H * 0.094, 0.012, 0.005), plastic(color, { roughness: 0.5 })); m.position.set(c.x, c.y, 0.006); const map = drawing(1, 1, 128, (pen, w, h) => { pen.clearRect(0, 0, w, h); pen.fillStyle = '#ffffff'; pen.font = `800 ${w * 0.62}px ${FONT}`; pen.fillText(String(n), w / 2, h * 0.53); }); const t = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.094, W * 0.094), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); t.position.z = 0.0075; m.add(t); (c.x < 0 ? (c.y > 0 ? tops[0] : left) : c.y > 0 ? tops[1] : right).add(m); return m; };
    return { place({ x = 0, y = 0, z = 0, k = 1, ry = 0, fold = [0, 0], marks: on = [] }) {
      g.visible = k > 0.01; if (!g.visible) return;
      const drawn = H / 2 * k; g.position.set(x, y + drawn, z); g.scale.setScalar(k); g.rotation.set(-0.1, ry, 0);
      tops.forEach((t) => { t.rotation.x = fold[0] * (Math.PI - 0.04); t.position.z = fold[0] * 0.01; }); right.rotation.y = -fold[1] * (Math.PI - 0.06); right.position.z = fold[1] * 0.022;
      for (const m of Object.values(marks)) m.visible = false;
      for (const [n, v, color = '#23262b'] of on) { const id = `${n}${color}`; marks[id] ??= mark(n, color); marks[id].visible = v > 0.01; marks[id].scale.set(tiny(v), tiny(v), 1); }
    } };
  }
  const sheet = createSheet();

  // ── 용지 여러 장 ── 직접 고른 용지에는 파란 펜 자국이 있다
  const SW = 0.2, SH = 0.29;
  const smallMap = (pen0, tint) => drawing(SW, SH, 800, (pen, w, h) => {
    pen.fillStyle = tint; pen.fillRect(0, 0, w, h); pen.strokeStyle = '#aab4c1'; pen.lineWidth = w * 0.03; pen.strokeRect(0, 0, w, h); pen.fillStyle = '#8e99a8'; pen.fillRect(w * 0.14, h * 0.08, w * 0.72, h * 0.06);
    for (let i = 0; i < 45; i++) { pen.fillStyle = '#cfd6df'; pen.fillRect(w * (0.14 + (i % 7) * 0.107), h * (0.23 + Math.floor(i / 7) * 0.102), w * 0.075, h * 0.06); }
    if (pen0) [3, 11, 19, 22, 34, 40].forEach((i) => { const x = w * (0.1775 + (i % 7) * 0.107), y = h * (0.26 + Math.floor(i / 7) * 0.102); pen.strokeStyle = pen0; pen.lineCap = 'round'; pen.lineWidth = w * 0.055; pen.beginPath(); pen.moveTo(x - w * 0.045, y + h * 0.03); pen.lineTo(x + w * 0.05, y - h * 0.03); pen.stroke(); });
  });
  function createSlips(count, map, backColor = '#ffffff') {
    const side = matte('#c4ccd6'), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SW, SH, 0.006), [side, side, side, side, matte('#ffffff', { map }), matte(backColor)], count);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
    return { count, mesh, place(i, { x = 0, y = -5, z = 0, rx = 0, ry = 0, rz = 0, k = 0 } = {}) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(tiny(k)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.instanceMatrix.needsUpdate = true; if (k > 0.001) mesh.visible = true; } };
  }
  const plainMap = smallMap(null, '#ffffff'), handMap = smallMap(INK, '#eaf1ff');
  const slips = createSlips(720, plainMap), wall = createSlips(50, plainMap, '#dfe5ec'), hand = createSlips(50, handMap, '#dfe5ec');
  const AUTO = new Set([6, 13, 19, 22, 31, 35, 44, 48]);                         // 50장 중 자동과 반자동 8장
  // 더미의 크기는 팔린 장수에 비례한다: 11,232장은 506, 15,964장은 720
  const pileOf = (count, wide, high) => Array.from({ length: count }, (_, i) => { const level = i / count, r = wide * (1 - level * 0.82) * Math.sqrt(random(i, 1)), a = 6.283 * random(i, 2); return { x: r * Math.cos(a), z: r * Math.sin(a) * 0.6, y: 0.012 + high * level * (1 - 0.55 * (r / wide)), turn: 6.283 * random(i, 4), tx: 0.5 * (random(i, 5) - 0.5), tz: 0.5 * (random(i, 6) - 0.5) }; });
  const pile4 = pileOf(506, 1.12, 0.62), pile1 = pileOf(720, 1.28, 0.76), many = pileOf(520, 0.86, 0.66), heap = pileOf(230, 0.5, 0.3);
  function rain(f, pile, [from, to], { x = 0, z = -0.35, out = 0 } = {}) {
    slips.mesh.visible = false; if (!pile) return;                              // 화면에 없는 물체는 그리지 않아야 빨리 찍힌다
    for (let i = 0; i < slips.count; i++) {
      const p = pile?.[i]; if (!p) { slips.place(i); continue; }
      const at = mix(from, to, (i / pile.length) ** 0.8), t = clamp((at - f) / 13);
      slips.place(i, { x: x + p.x * (1 + 0.3 * t), y: p.y + 2.4 * t * t, z: z + p.z, rx: -Math.PI / 2 + p.tx + 2.5 * t * (random(i, 7) - 0.5), ry: p.turn + 3 * t * (random(i, 8) - 0.5), rz: p.tz, k: (f > at - 13 ? smooth((1 - t) * 4) : 0) * (1 - out) });
    }
  }

  // ── 돈 ── 묶음 쉰 개. 탑 하나는 묶음을 쌓은 것이고, 얇은 몫은 한 장
  const M = 50, UNIT = POT / M, coral = plastic(CORAL, { roughness: 0.5, clearcoat: 0.15 });
  function createTower() {
    const make = (g, m) => { const mesh = new THREE.InstancedMesh(g, m, M); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
    const notes = make(box(0.46, UNIT - 0.005, 0.24, 0.005), coral), bands = make(box(0.075, UNIT - 0.003, 0.246, 0.003), matte('#fbe9e2'));
    return (spot) => { notes.visible = bands.visible = Boolean(spot); if (!spot) return; for (let i = 0; i < M; i++) { const p = spot?.(i) ?? { k: 0 }; o.position.set(p.x ?? 0, p.y ?? -5, p.z ?? 0); o.rotation.set(0, 0, p.a ?? 0); o.scale.setScalar(tiny(p.k ?? 1)); o.updateMatrix(); notes.setMatrixAt(i, o.matrix); bands.setMatrixAt(i, o.matrix); } notes.instanceMatrix.needsUpdate = bands.instanceMatrix.needsUpdate = true; };
  }
  const towerL = createTower(), towerR = createTower(), note = put(scene, box(0.46, THIN, 0.24, 0.003), coral);
  const stack = (i, x, y, z, q = 0) => ({ x: x + 0.01 * (random(i, 3) - 0.5) * (1 + 3 * q), y: y + (i + 0.5) * UNIT * (1 - q), z });
  function flyNote(f, at, to, x, z) { const t = clamp((at - f) / 16); note.visible = f > at - 16 && f < to; if (note.visible) { note.position.set(x + 0.2 * Math.sin(t * 7), 1.9 * t + THIN / 2, z); note.rotation.set(0.5 * Math.sin(t * 9) * t * 2, 0, 0.9 * Math.sin(t * 9) * Math.min(1, t * 3)); note.scale.setScalar(tiny(1 - rise(f, to, 8))); } }

  // ── 순위 단 ── 다섯 칸 계단으로 솟고, 자기 차례가 온 칸만 넓어져 무대가 된다
  const stone = plastic('#dde3ea', { roughness: 0.6, clearcoat: 0.1 }), HIGH = { 5: 0.24, 4: 0.32, 3: 0.4, 2: 0.48, 1: 0.62 };
  const steps = [5, 4, 3, 2, 1].map((n, i) => {
    const g = new THREE.Group(); scene.add(g); const slab = put(g, box(1, 1, 0.42, 0.02), stone, 0, 0.5, 0);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.22), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: drawing(1, 0.5, 400, (pen, w, h) => { pen.clearRect(0, 0, w, h); pen.fillStyle = '#6f7a88'; pen.font = `800 ${h * 0.8}px ${FONT}`; pen.fillText(`${n}위`, w / 2, h * 0.54); }) }));
    g.add(label); return { n, i, g, slab, label };
  });
  const STAGE = { 5: [s.five, s.s4], 4: [s.s4 + BEAT, s.rain4[0] + 4], 3: [s.s5 + BEAT, s.sheet], 1: [s.podium, s.rain1[0] + 4] };
  function placeSteps(f) {
    for (const { n, i, g, slab, label } of steps) {
      const [a, b] = STAGE[n] ?? [1e9, 1e9], stair = rise(f, s.stairs[i]) * (1 - rise(f, s.five, 8)), stage = show(f, a, b, 9), up = Math.max(stair, stage);
      g.visible = up > 0.01; if (!g.visible) continue;
      const wide = n === 5 && f < s.s4 && f > s.five - 10 ? rise(f, s.five, 10) : stage > stair ? 1 : 0, high = mix(0.16 + 0.16 * i, HIGH[n], wide) * (n === 5 && f < s.s4 && f > s.stairs[0] ? 1 - rise(f, s.s4, 9) : up);
      const q = [...(s[`c${n}`] ?? []), s.stairs[i]].reduce((v, at) => v + spring(f - at, 0.05), 0);
      g.position.x = mix((i - 2) * 0.52, 0, wide); slab.scale.set(mix(0.51, 1.95, wide), tiny(high * (1 - q)), 1); slab.position.y = (high * (1 - q)) / 2; label.position.set(0, Math.max(0.1, high * (1 - q) - 0.13), 0.215); label.visible = high > 0.12;
    }
  }

  // ── 우승컵과 펜 ──
  const cup = new THREE.Group(); scene.add(cup);
  { const gold = new THREE.MeshPhysicalMaterial({ color: '#e8b23a', metalness: 0.75, roughness: 0.28 });
    put(cup, new THREE.LatheGeometry([[0.001, 0], [0.13, 0], [0.13, 0.05], [0.05, 0.08], [0.03, 0.17], [0.07, 0.21], [0.15, 0.3], [0.17, 0.46], [0.15, 0.46], [0.12, 0.3], [0.001, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 48), gold);
    [-1, 1].forEach((d) => { const h = put(cup, new THREE.TorusGeometry(0.075, 0.016, 12, 32), gold, d * 0.17, 0.36, 0); h.scale.y = 1.15; }); }
  const pen = new THREE.Group(); scene.add(pen);
  put(pen, new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), plastic(INK, { roughness: 0.4 }), 0, 0.36, 0); put(pen, new THREE.ConeGeometry(0.035, 0.1, 6), matte('#f0d9b5'), 0, 0.06, 0).rotation.x = Math.PI; put(pen, new THREE.ConeGeometry(0.013, 0.037, 6), matte(INK), 0, 0.028, 0).rotation.x = Math.PI;

  function placeSloth(f) {
    const b = (f / BEAT) % 4, here = f < N / 2 ? 1 - rise(f, s.s1 + 4, 10) : rise(f, s.s10, 10);
    sloth.place({ beat: f / BEAT, energy: 0.4, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
  }

  const COLS = { 3: RANK3, 2: RANK2 };
  function placeSheet(f) {
    const folded = { x: SLOTH_X + 0.62, z: 0.25, k: 0.62 };
    if (f < s.s1 + 6) {                                                          // 빈 용지를 접어 나무늘보 앞에 둔다
      const t = smooth((f - s.fold[1] - 4) / 14), fold = s.fold.map((at) => rise(f, at, 7));
      return sheet.place({ x: mix(SLIP_X, folded.x + 0.15, t), y: drop(f, 0, 0) + 0.25 * Math.sin(Math.PI * t), z: mix(-0.2, folded.z, t), k: mix(1, folded.k, t) * (1 - rise(f, s.s1 + 4, 8)), fold });
    }
    if (between(f, s.sheet, s.away)) {                                           // 세로 한 줄. 1위도 줄인 줄 알고 그었다가 지운다
      const out = rise(f, s.away, 9), clear = 1 - rise(f, s.s6 + 4, 6), marks = [];
      for (const n of [3, 2]) COLS[n].forEach((c, i) => marks.push([c, rise(f, s[`line${n}`] + i * 4, 4) * clear, n === 3 && f >= s.line2 ? '#a3adba' : INK]));   // 둘째 줄이 그어지면 첫 줄은 물러난다
      [1, 8, 15, 22, 29, 36].forEach((c, i) => marks.push([c, rise(f, s.trace + i * 4, 4) * (1 - rise(f, s.erase + 4 + i * 2, 4)), INK]));
      sheet.place({ x: -0.75, y: drop(f, s.sheet, 2.6), k: (f > s.sheet - 9 ? 1.12 : 0) * (1 - out), marks });
      return;
    }
    if (f > s.s10 - 12) {                                                        // 접어 둔 용지를 편다. 끝에는 다시 접는다
      const shut = s.open.slice(0, 2).map((at, i) => rise(f, at, 7) * (1 - rise(f, s.s11 + 3 * BEAT + (1 - i) * 8, 7))), t = Math.min(shut[0], 1) * 1, u = smooth(t);
      return sheet.place({ x: mix(folded.x + 0.15, SLIP_X, u), y: drop(f, s.s10 + 8, 2.2), z: mix(folded.z, -0.2, u), k: (f > s.s10 - 1 ? 1 : 0) * mix(folded.k, 1, u), fold: [1 - shut[1], 1 - shut[0]], marks: RANK1.map((n) => [n, shut[1] > 0.5 ? 1 : 0, INK]) });
    }
    sheet.place({ k: 0 });
  }

  function placeBalls(f) {
    [mine, ...Object.values(sets)].forEach(hide);
    const shrug = (i, high = 0.05) => beatHop(f, high * ((i + Math.floor(f / BEAT)) % 2));
    if (f < s.s1 + 6) mine.forEach((b, i) => ball(b, { x: SLIP_X + row(i), y: drop(f, s.pick[i], 1.2) + (f > s.pick[5] ? shrug(i) : 0), z: 0.45, k: rise(f, s.pick[i] - 3, 6) * (1 - rise(f, s.s1 + 4, 8)), q: spring(f - s.pick[i], 0.24) }));
    // 5위
    if (between(f, s.c5[0], s.s4)) sets[5].forEach((b, i) => ball(b, { x: row(i), y: HIGH[5] + drop(f, s.c5[i], 2.4) + (f > s.past ? shrug(i, 0.07) : 0), z: 0.05, k: (f > s.c5[i] - 9 ? 1 : 0) * (1 - rise(f, s.s4, 8)), q: spring(f - s.c5[i], 0.24) }));
    // 4위: 물음표로 기다리다가 북마다 하나씩 돌아선다. 용지가 쏟아지면 바닥 앞으로 내려온다
    if (between(f, s.guess, s.s5)) sets[4].forEach((b, i) => { const at = s.c4[i], t = smooth((f - s.rain4[0] + 2) / 14); ball(b, { x: row(i), y: mix(HIGH[4], 0, t * t) + 0.2 * Math.sin(Math.PI * t) + drop(f, s.guess + i * 2, 2.4) + hop(f, at, 6, 0.16) + (f < at && f > s.guess + 20 ? shrug(i) : 0), z: mix(0.05, 0.8, t), k: (f > s.guess + i * 2 - 9 ? 1 : 0) * (1 - rise(f, s.s5, 8)), q: spring(f - at, 0.2), turn: 1 - smooth((f - at + 6) / 6) }); });
    // 3위: 물음표로 올라와, 말하는 숫자에 맞춰 하나씩 돌아선다
    if (between(f, s.ask3, s.sheet)) sets[3].forEach((b, i) => { const on = s.ask3 + i * 2, at = s.say[i]; ball(b, { x: row(i), y: HIGH[3] + drop(f, on, 2.4) + hop(f, at, 6, 0.14) + (f < at && f > s.ask3 + 20 ? shrug(i, 0.03) : 0), z: 0.05, k: (f > on - 9 ? 1 : 0) * (1 - rise(f, s.sheet - 2, 8)), q: spring(f - on, 0.18) + spring(f - at, 0.16), turn: 1 - smooth((f - at + 6) / 6) }); });
    // 1위: 물음표로 기다리다가, 정적 속에서 떠오르고, 북마다 숫자로 내리꽂힌다
    if (between(f, s.ask1, s.s7)) sets[1].forEach((b, i) => {
      const on = s.ask1 + i * BEAT / 2, at = s.c1[i], t = smooth((f - s.rain1[0] + 2) / 14), fall = clamp((at - f) / 6), lift = 0.62 * smooth((f - s.hush) / (1.6 * BEAT)) * (1 - (1 - fall) ** 2);
      ball(b, { x: row(i), y: mix(HIGH[1], 0, t * t) + 0.2 * Math.sin(Math.PI * t) + drop(f, on, 2.2) + lift + (f > s.ask1 + 3 * BEAT && f < s.hush ? shrug(i, 0.04) : 0) + s.cheer.reduce((v, c) => v + hop(f, c, 10, 0.16), 0), z: mix(0.05, 0.85, t), k: (f > on - 9 ? 1 : 0) * (1 - rise(f, s.s7, 8)), q: spring(f - on, 0.18) + spring(f - at, 0.28), turn: 1 - smooth((f - at + 6) / 6) });
    });
    // 확률은 똑같다: 두 무더기가 같은 높이로 번갈아 뛴다
    if (between(f, s.same, s.s9)) [[sets[1], -0.62, 0], [mine, 0.62, 1]].forEach(([set, x, odd]) => set.forEach((b, i) => { const p = PYRAMID[i], jump = f > s.same && Math.floor(f / BEAT) % 2 === odd ? beatHop(f, 0.3) : 0; ball(b, { x: x + p.x * 1.35, y: (p.y * 1.35) + jump + drop(f, s.same, 2.4), z: 0, k: (f > s.same - 9 ? 1.35 : 0) * (1 - rise(f, s.s9 - 2, 8)), q: spring(f - s.same, 0.16) }); }));
    // 나만의 번호인 줄 알았는데
    if (between(f, s.mine, s.s10)) mine.forEach((b, i) => ball(b, { x: row(i), y: drop(f, s.mine, 2.4) + (f < s.crowd[0] ? shrug(i, 0.05) : 0), z: 0.1, k: (f > s.mine - 9 ? 1 : 0) * (1 - rise(f, s.s10, 8)), q: spring(f - s.mine, 0.18) }));
    // 접어 둔 용지의 정체
    if (f > s.s10 - 12) {
      const gone = rise(f, s.open[0] - 4, 8), shut = rise(f, s.s11 + 3 * BEAT, 8);
      mine.forEach((b, i) => ball(b, { x: SLIP_X + row(i), y: drop(f, s.s10 + BEAT * 1.5, 2.4) + shrug(i, 0.04), z: 0.45, k: (f > s.s10 + BEAT * 1.5 - 9 ? 1 : 0) * (1 - gone), q: spring(f - s.s10 - BEAT * 1.5, 0.18) }));
      if (f > s.open[0]) sets[1].forEach((b, i) => { const at = s.open[1] + i * 8; ball(b, { x: SLIP_X + row(i), y: drop(f, at, 2.4), z: 0.45, k: (f > at - 9 ? 1 : 0) * (1 - shut), q: spring(f - at, 0.24) }); });
    }
  }
  // 번호를 담을 빈칸 여섯 개
  const dishes = Array.from({ length: 6 }, (_, i) => { const m = put(scene, new THREE.TorusGeometry(0.095, 0.011, 10, 40), matte('#c9d1db'), SLIP_X + row(i), 0.011, 0.45); m.rotation.x = Math.PI / 2; return m; });
  const placeDishes = (f) => { const k = f < N / 2 ? 1 - rise(f, s.s1 + 4, 8) : rise(f, s.s10 + BEAT, 8) * (1 - rise(f, s.s11 + 3 * BEAT, 8)); dishes.forEach((m) => { m.visible = k > 0.01; m.scale.setScalar(tiny(k)); }); };
  // 똑같이 고른 사람들: 내 줄 위로 같은 줄이 쌓인다
  const CROWD = 24, crowdBalls = new THREE.InstancedMesh(sphere, shell, CROWD), crowdFaces = new THREE.InstancedMesh(patchGeo, asking, CROWD);
  [crowdBalls, crowdFaces].forEach((m) => { m.castShadow = m === crowdBalls; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  function placeCrowd(f) {
    crowdBalls.visible = crowdFaces.visible = between(f, s.crowd[0], s.s10); if (!crowdBalls.visible) return;
    for (let i = 0; i < CROWD; i++) { const r = Math.floor(i / 6) + 1, at = mix(s.crowd[0], s.crowd[1], (r - 1) / 3) + (i % 6), on = f > at - 9 && between(f, s.crowd[0], s.s10); o.position.set(row(i % 6), R + r * 2.02 * R + drop(f, at, 2.2), 0.1); o.rotation.set(-0.12, 0, 0); o.scale.setScalar(tiny(on ? 1 - rise(f, s.s10, 8) : 0)); if (!on) o.position.y = -5; o.updateMatrix(); crowdBalls.setMatrixAt(i, o.matrix); crowdFaces.setMatrixAt(i, o.matrix); }
    crowdBalls.instanceMatrix.needsUpdate = crowdFaces.instanceMatrix.needsUpdate = true;
  }

  function placeWall(f) {
    for (let i = 0; i < 50; i++) { wall.place(i); hand.place(i); }
    wall.mesh.visible = hand.mesh.visible = false;
    const grid = (i) => ({ x: ((i % 10) - 4.5) * 0.262, y: 0.16 + Math.floor(i / 10) * 0.335 });
    if (between(f, s.two[0], s.rich + 11 * BEAT)) for (const i of [0, 1]) wall.place(i, { x: (i - 0.5) * 1.3, y: 0.24 + drop(f, s.two[i], 2.4), z: 0.35, rx: -0.08, k: (f > s.two[i] - 9 ? 1.6 : 0) * (1 - rise(f, s.wall[0] - 6, 8)) });
    if (between(f, s.wall[0], s.s2)) for (let i = 0; i < 50; i++) {              // 50장, 그리고 저마다의 몫
      const g = grid(i), at = s.wall[Math.floor(i / 10)] + (i % 5) * 0.4; if (f < at - 9) continue;
      wall.place(i, { x: g.x, y: g.y + drop(f, at, 2.2) + (f > s.wall[4] ? beatHop(f, 0.035 * ((i + Math.floor(f / BEAT)) % 2)) : 0), rx: -0.08, k: 1 - rise(f, s.s2, 8) });
    }
    if (between(f, s.dozen, s.back)) for (let i = 0; i < 12; i++) wall.place(i, { x: ((i % 6) - 2.5) * 0.34, y: 0.2 + Math.floor(i / 6) * 0.42 + drop(f, s.dozen + (i % 6), 2.2), rx: -0.08, k: (f > s.dozen + (i % 6) - 9 ? 1.2 : 0) * (1 - rise(f, s.back - 2, 8)) });
    if (between(f, s.back, s.s3)) for (let i = 0; i < 50; i++) {                 // 뒷면으로 섰다가 박자마다 두 줄씩 뒤집힌다
      const g = grid(i), at = s.flip + Math.floor((i % 10) / 2) * BEAT, up = f > s.back + (i % 10) - 9 ? 1 : 0, auto = AUTO.has(i), leave = auto ? rise(f, s.front, 9) : 0;
      (auto ? wall : hand).place(i, { x: g.x, y: g.y + drop(f, s.back + (i % 10), 2.2) + hop(f, at, 8, 0.05) + (f > s.front ? beatHop(f, 0.03 * ((i + Math.floor(f / BEAT)) % 2)) : 0), rx: -0.08, ry: Math.PI * (1 - smooth((f - at + 8) / 8)), k: up * (1 - leave) * (1 - rise(f, s.s3, 8)) });
    }
    if (between(f, s.lone, s.s8)) wall.place(0, { x: 0.62, y: 0.235 + drop(f, s.lone, 2.4) + (f > s.lone ? beatHop(f, 0.04) : 0), z: 0.5, rx: -0.08, k: (f > s.lone - 9 ? 1.5 : 0) * (1 - rise(f, s.s8, 8)) });
    if (between(f, s.s9, s.mine)) wall.place(0, { x: 0.8, y: 0.2 + drop(f, s.s9 + 8, 2.2), z: 0.4, rx: -0.08, k: (f > s.s9 ? 1.2 : 0) * (1 - rise(f, s.mine - 2, 8)) });
  }

  function placeMoney(f) {
    let L = null, Rr = null; note.visible = false;
    if (between(f, s.rich, s.wall[0])) [L, Rr] = [-0.65, 0.65].map((x) => (i) => (i < Math.round(RICH / UNIT) ? { ...stack(i, x, drop(f, s.rich, 2.6), -0.1, spring(f - s.rich, 0.1)), k: (f > s.rich - 9 ? 1 : 0) * (1 - rise(f, s.wall[0] - 6, 8)) } : null));
    else if (between(f, s.pot, s.s2)) L = (i) => {                               // 1등 상금 전체가 50장에 하나씩 나뉜다
      const t = smooth((f - s.split - (i % 10) * 0.5 + 8) / 12), a = stack(i, 0, drop(f, s.pot, 2.4), 0.55, spring(f - s.pot, 0.08)), x = ((i % 10) - 4.5) * 0.262, y = 0.075 + Math.floor(i / 10) * 0.335;
      return { x: mix(a.x, x, t), y: mix(a.y, y, t) + 0.12 * Math.sin(Math.PI * t), z: mix(0.55, 0.07, t), k: (f > s.pot - 9 ? 1 : 0) * mix(1, 0.44, t) * (1 - rise(f, s.s2, 8)) };
    };
    else if (between(f, s.big, s.s8)) L = (i) => ({ ...stack(i, 1.12, 0, 0, spring(f - s.big, 0.08)), y: stack(i, 1.12, 0, 0).y + drop(f, s.big, 2.4), k: (f > s.big - 9 ? 1 : 0) * (1 - rise(f, s.s8, 8)) });
    else if (between(f, s.s9, s.mine)) {                                         // 같은 상금, 다른 사람 수
      const k = (f > s.s9 - 9 ? 1 : 0) * (1 - rise(f, s.mine - 2, 8)), base = (i, x) => stack(i, x, drop(f, s.s9, 2.4), -0.15, spring(f - s.s9, 0.08));
      Rr = (i) => ({ ...base(i, 0.8), k });
      L = (i) => { const go = clamp((f - mix(s.cut[0], s.cut[1] - 10, (M - 1 - i) / (M - 1))) / 10), p = base(i, -0.8), d = i % 2 ? 1 : -1; return { ...p, x: p.x + d * 0.75 * go * (2 - go), y: p.y + 0.2 * Math.sin(Math.PI * go * 0.8), a: -d * 0.9 * go, k: k * (1 - smooth((go - 0.35) / 0.65)) }; };
      if (f > s.cut[0]) flyNote(Math.max(f, s.cut[0] + 20), s.cut[0], s.mine - 2, -0.8, -0.15);
    }
    towerL(L); towerR(Rr);
    if (between(f, s.m4 - 8, s.s5)) flyNote(f, s.m4, s.s5, 1.22, 0.85);
    if (between(f, s.m2 - 8, s.s6)) flyNote(f, s.m2, s.s6, 0.85, 0.3);
    if (between(f, s.m1 - 8, s.s7)) flyNote(f, s.m1, s.s7, 1.28, 0.9);
    if (between(f, s.big - 8, s.s8)) flyNote(f, s.big - BEAT, s.s8, -0.9, 0.68);
  }

  function placeRain(f) {
    if (between(f, s.rain4[0], s.s5)) rain(f, pile4, s.rain4, { out: rise(f, s.s5, 9) });
    else if (between(f, s.rain1[0], s.s7)) rain(f, pile1, s.rain1, { out: rise(f, s.s7, 9) });
    else if (between(f, s.s7 + BEAT, s.s8)) rain(f, many, [s.s7 + BEAT, s.lone - 2 * BEAT], { x: -0.9, z: -0.1, out: rise(f, s.s8, 9) });
    else if (between(f, s.s9 + 8, s.mine)) rain(f, heap, [s.s9 + 8, s.cut[1]], { x: -0.8, z: 0.45, out: rise(f, s.mine - 2, 8) });
    else rain(f, null, [0, 0]);
  }

  function update(frame) {
    const at = ((frame % N) + N) % N, f = at > N - 0.5 ? 0 : at;                 // 첫 장의 모션 블러에 마지막 장면이 겹치지 않게 한다
    placeSloth(f); placeSheet(f); placeDishes(f); placeBalls(f); placeCrowd(f); placeSteps(f); placeWall(f); placeMoney(f); placeRain(f);
    const c = between(f, s.past, s.s4); cup.visible = c; if (c) { cup.position.set(1.35, drop(f, s.past, 2.4), 0.1); cup.scale.setScalar(tiny((f > s.past - 9 ? 1.25 : 0) * (1 - rise(f, s.s4, 8)))); cup.rotation.y = 0.35; }
    const p = between(f, s.front, s.s3); pen.visible = p; if (p) { pen.position.set(1.62, drop(f, s.front, 2.4) + beatHop(f, 0.05), 0.35); pen.rotation.z = -0.3; pen.scale.setScalar(tiny((f > s.front - 9 ? 1.3 : 0) * (1 - rise(f, s.s3, 8)))); }
  }

  // ── 자막의 자리 ── [첫 단어, 글자 크기, 가로(%), 세로(px)]
  const BODY = 92, BIG = 130;
  const LOW = 250;                                     // 물체가 낮은 장면은 글자도 내려와 가까이 선다
  const PLACE = { '123억 원': [BIG], '50장': [BIG], '한 장에': [BIG], '1등이었다면,': [BIG], '2022년 6월': [BODY, 50, 480], '보통은 12장': [BODY, 50, LOW], '이미 1등이었던 번호': [BODY, 50, LOW], '만 천 장': [BODY, 50, LOW], '가장 자주 나온': [BODY, 50, LOW], '약 만 6천 장': [BODY, 50, LOW],
    '나만의 번호인 줄 알았는데,': [BODY, 50, LOW], '다들 고른 번호': [BODY, 50, LOW], '3위': [BODY, 66, 400], '2위': [BODY, 66, 400], '그냥, 한 줄': [BODY, 66, 540], '1위도': [BODY, 66, 470], '137만 원': [56, 35, 515] };
  let ready = false;
  function overlay(frame) {
    document.querySelector('.caption').style.visibility = frame > N / 2 && frame < N ? 'hidden' : 'visible';   // 첫 제목이 마지막 장면에 미리 나오지 않게 한다
    if (ready) return; ready = true;
    const style = document.createElement('style'); style.textContent = '.caption .money{color:#f0654a}'; document.head.append(style);
    document.querySelectorAll('.caption').forEach((el, i) => {
      const first = el.children[0].textContent, last = tl.captions[i].words.at(-1).text, side = last === '171만 원', low = ['195만 원', '137만 원'].includes(last) && first !== last;
      const [size, x = 50, y = look.captionTop] = side ? [104, 66, 625] : low ? [BIG, 50, LOW] : PLACE[first] ?? [BODY];
      Object.assign(el.style, { fontSize: `${size}px`, marginTop: '0', left: `${x}%`, top: `${y}px`, ...(side && { flexDirection: 'column', alignItems: 'center', gap: '0.1em' }) });
      for (const w of el.children) if (/[억만] ?.*원$/.test(w.textContent)) w.classList.add('money');
      const r = el.getBoundingClientRect(); if (r.left < 60 || r.right > tl.width - 60) throw new Error(`자막이 화면을 벗어나요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
