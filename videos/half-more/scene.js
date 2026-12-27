// "50% 더 주기, 35% 깎아 주기": 같은 로션 세 통의 값을 견준다.
//   동전 하나 = 500원. 한 통은 스무 닢(만 원). 50% 더 주기는 두 통 값 40닢에 세 통, 35% 할인은 통마다 7닢이 깎여 13닢 × 3 = 39닢.
//   비슷한 두 탑은 눈으로 구별되지 않으므로, 똑같이 내려보내고 마지막에 남는 한 닢으로 차이를 보여준다(38박).
//   선반에서 빠지는 통은 9개와 5개. 실제 16주 판매량(27개와 15개)의 비율이다.
// 산호색은 돈(동전)과 나무늘보의 헤드폰에만 쓴다. 36박 전에는 35% 쪽의 합계를 말하지 않는다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, random } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.95, HOME = [0.42, 1.42];           // 처음과 마지막의 자리: 50%의 통, 35%의 통
const FULL = 20, CUT = 13;                            // 한 통 값의 동전 수, 35% 깎은 뒤의 수
const WIDE = 0.62, FLAT = 0.42, H = THICK * FLAT;     // 동전의 폭과 두께
const PITCH = 0.92, FAR_AWAY = -26;

// 숫자를 입체 글자로 만든다. 자막과 같은 Pretendard의 윤곽(digits.json, digits.py로 뽑음)을 두께만큼 밀어낸다
function numberShape(font, text, size, depth) {
  const path = new THREE.ShapePath(); let pen = 0;
  for (const c of text) {
    for (const [kind, ...v] of font[c].path) { const p = v.map((n, i) => (i % 2 ? n : n + pen) * size); path[{ M: 'moveTo', L: 'lineTo', Q: 'quadraticCurveTo' }[kind]](...p); }
    pen += font[c].width - 0.03;
  }
  const g = new THREE.ExtrudeGeometry(path.toShapes(), { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3, curveSegments: 14 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  return g;
}

export async function createScene({ scene, camera, renderer, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  renderer.localClippingEnabled = true;

  // ── 카메라 ──
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), aim = new THREE.Vector3(0, look.targetY, 0);
  function placeCamera(near = 1) { const d = FAR * near; camera.position.set(0, aim.y + d * Math.sin(TILT), d * Math.cos(TILT)); camera.lookAt(aim); }
  camera.fov = FOV; camera.updateProjectionMatrix(); placeCamera();
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY }), font = await (await fetch('/videos/half-more/digits.json')).json();

  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const glide = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;   // 빠르게 와서 at에 스르르 선다
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;         // 점점 빠르게 떠나 at에 사라진다
  const drop = (f, at, long = 12) => 1 - clamp((f - at + long) / long) ** 2;     // 1에서 0으로 떨어져 at에 닿는다
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const tiny = (k) => Math.max(k, 1e-4);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));
  const wrap = (f) => (f > N / 2 ? f - N : f);

  // ── 로션 통 ── 모두 같은 로션이라 색도 크기도 하나뿐이다. 원점은 바닥, 높이 약 1
  const skin = plastic('#a3cab8', { roughness: 0.42 }), cream = plastic('#f3efe6', { roughness: 0.5 }), paper = matte('#f7f5f0', { roughness: 0.7 });
  const lathe = (points, n = 48) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
  const GEO = {
    body: lathe([[0, 0], [0.165, 0], [0.185, 0.02], [0.185, 0.56], [0.175, 0.62], [0.13, 0.675], [0.075, 0.7], [0.07, 0.73], [0, 0.73]]),
    label: lathe([[0.187, 0.15], [0.1885, 0.155], [0.1885, 0.455], [0.187, 0.46]]), collar: lathe([[0, 0.715], [0.085, 0.715], [0.088, 0.725], [0.088, 0.785], [0.08, 0.795], [0, 0.795]]),
    stem: new THREE.CylinderGeometry(0.022, 0.022, 0.14, 20), head: box(0.13, 0.05, 0.1, 0.02), spout: box(0.17, 0.034, 0.05, 0.015),
    drop: new THREE.CylinderGeometry(0.032, 0.032, 0.003, 28), line: new THREE.BoxGeometry(0.1, 0.008, 0.003),
  };
  function createBottle() {
    const g = new THREE.Group(), pump = new THREE.Group(); scene.add(g); g.add(pump);
    put(g, GEO.body, skin); put(g, GEO.label, paper); put(g, GEO.collar, cream);
    put(pump, GEO.stem, cream, 0, 0.84, 0); put(pump, GEO.head, cream, 0, 0.92, 0); put(pump, GEO.spout, cream, -0.12, 0.918, 0);
    const mark = put(g, GEO.drop, skin, 0, 0.345, 0.19); mark.rotation.x = Math.PI / 2; mark.castShadow = false;
    for (const y of [0.265, 0.24]) put(g, GEO.line, skin, 0, y, 0.189).castShadow = false;
    return { g, set(x, y, z, { k = 1, q = 0, a = 0 } = {}) { g.visible = k > 0.01; g.position.set(x, y, z); g.rotation.z = a; squash(g, q, k); }, hide() { g.visible = false; } };
  }
  const pair = [createBottle(), createBottle()], rowA = [0, 1, 2].map(createBottle), rowB = [0, 1, 2].map(createBottle), stock = Array.from({ length: 18 }, createBottle);

  // ── 숫자 ── 처음에는 두 숫자의 크기가 똑같다
  const ink = [new THREE.MeshBasicMaterial({ color: '#7c8590', toneMapped: false }), plastic('#d3d8dd', { roughness: 0.6, clearcoat: 0.1 })];   // 앞면은 자막보다 옅은 회색, 옆면은 더 밝게. 둘이 비슷하면 글자가 겹쳐 보인다(사용자가 짚음)   // 앞면은 자막처럼 진하게, 옆면은 밝게. 둘이 비슷하면 글자가 겹쳐 보인다(사용자가 짚음)   // 앞면은 자막처럼 진하게, 옆면은 밝게. 둘이 비슷하면 글자가 겹쳐 보인다(사용자가 짚음)   // 앞면은 자막처럼 진하게, 옆면은 밝게. 둘이 비슷하면 글자가 겹쳐 보인다(사용자가 짚음)   // 앞면은 자막처럼 진하게, 옆면은 밝게. 둘이 비슷하면 글자가 겹쳐 보인다(사용자가 짚음)   // 앞면은 자막처럼 진하게, 옆면은 밝게. 둘이 비슷하면 글자가 겹쳐 보인다(사용자가 짚음)
  const digits = ['50%', '35%'].map((t) => { const g = new THREE.Group(); scene.add(g); put(g, numberShape(font, t, 0.36, 0.1), ink); return g; });
  function setDigit(i, x, y, z, { k = 1, q = 0, turn = 0 } = {}) { const g = digits[i]; g.visible = k > 0.01; g.position.set(x, y, z); g.rotation.y = turn; squash(g, q, k); }

  function placePair(f) {
    const w = wrap(f); pair.forEach((b) => b.hide()); digits.forEach((d) => { d.visible = false; });
    if (f < s.price || f > s.fall1 - 13) {                                                          // 처음 ~ 고르기
      for (const i of [0, 1]) {
        const at = (i ? s.fall2 : s.fall1) - N, hopAt = i ? s.hop2 : s.hop1, c = glide((w - s.leave + 5) / 14), chosen = glide((w - s.pick + 6) / 12), fly = i ? exit(w, s.price - 1) : 0;
        const back = (i ? s.back2 : s.back1) - N, home = glide((w - back + 12) / 11);    // 끌려왔던 50%가 뛰어서 제자리로 돌아가며 첫 장면이 된다
        const pull = i ? 0 : (0.5 * glide((w - s.tug1 + N + 4) / 7) + 0.5 * glide((w - s.tug2 + N + 4) / 7)) * (1 - home);   // "끌리긴 하네요": 두 번에 걸쳐 나무늘보 쪽으로 끌려온다
        const high = 3.8 * drop(w, at) + 0.4 * arc((w - back + 13) / 13), lean = i ? 0 : 0.1 * (arc((w - s.tug1 + N + 4) / 9) + arc((w - s.tug2 + N + 4) / 9));
        const x = mix(mix(HOME[i], i ? 0.72 : -0.72, c), i ? 1.0 : -0.42, chosen) - 0.62 * pull, z = (i ? -1.6 : 1.1) * chosen + FAR_AWAY * fly + 0.42 * pull;
        const gone = i ? 0 : glide((w - s.price + 8) / 10), slot = i ? 0 : gone;
        const hit = jelly(w - at, 0.1) + jelly(w - hopAt, 0.1) + jelly(w - back, 0.1) + (i ? 0 : jelly(w - s.pick, 0.08));
        pair[i].set(mix(x, -PITCH - 0.17, slot), high, mix(z, 0, slot), { q: hit * 0.6, a: lean });
        const u = i ? 0 : gone;
        setDigit(i, x + 0.02, high + 0.5 * arc((w - hopAt + 14) / 14) + 2.5 * u, z + 0.42, { q: jelly(w - at, 0.16) + jelly(w - hopAt, 0.16) + jelly(w - back, 0.14) + (i ? 0 : jelly(w - s.pick, 0.12)), k: 1 - u });
      }
    } else if (f > s.big - 14 && f < s.home) {                                  // 숫자만 남는다 → 로션과 값에 가서 붙는다 → 옆으로 돌아 비켜선다
      const swell = glide((f - s.swell + 5) / 9) * (1 - glide((f - s.hang1 + 9) / 9)), off = FAR_AWAY * exit(f, s.home - 1);
      const come = [rush(f, s.big), rush(f, s.big + 3)], turn = glide((f - s.turn + 6) / 16);
      const hop = [arc((f - s.hang1 + 10) / 10), arc((f - s.hang2 + 10) / 10)], on = [glide((f - s.hang1 + 10) / 10), glide((f - s.hang2 + 10) / 10)];
      for (const i of [0, 1]) {
        const at = i ? s.hang2 : s.hang1, side = i ? 1 : -1;
        setDigit(i, mix(side * 0.56 + (i ? 0.16 : -0.02) * swell, side * 0.78, on[i]) + side * 0.62 * turn, 0.55 * hop[i], mix(i ? 0 : 0.35 * swell, 0.5, on[i]) - 0.35 * turn + FAR_AWAY * (1 - come[i]) + off,
          { k: 1.2 + (i ? -0.15 : 0.9) * swell, q: jelly(f - at, 0.14) + (i ? 0 : jelly(f - s.swell - 2, 0.1) + jelly(f - s.swell - BEAT, 0.12)), turn: -side * 1.25 * turn });
      }
      if (f > s.hang1 - 14) pair[0].set(-0.78, 0, FAR_AWAY * (1 - rush(f, s.hang1 - 1)) + 0.35 * turn + off, { k: 1 + 0.12 * turn, q: jelly(f - s.hang1, 0.07) + jelly(f - s.turn - 2 * BEAT, 0.1) });
    }
  }

  // ── 세 통씩 ── 두 줄 모두 왼쪽에 통, 오른쪽에 그 통의 값
  const slot = (i) => (i - 1) * PITCH;
  const together = (f) => glide((f - s.face + 12) / 14);                         // 나란히 서면 절반 크기
  function rowAt(f, b) {
    const t = together(f), leave = exit(f, s.merge + 14, 14);
    if (b) return { x: 0.82 * t, z: FAR_AWAY * leave, k: mix(1, 0.52, t) };
    const back = f > s.other + 8, off = back ? 1 - rush(f, s.face + 2) : exit(f, s.other - 1); return { x: back ? -0.82 : 0, z: FAR_AWAY * (off + leave), k: back ? 0.52 : 1, gone: off >= 1 };
  }
  const landA = [s.price, s.two, s.free], landB = [s.other, s.other + 8, s.other + 16];
  function placeRows(f) {
    [rowA, rowB].forEach((row, b) => row.forEach((bottle, i) => {
      const at = (b ? landB : landA)[i], from = b ? at - 13 : i ? at - 13 : at - 0.01; if (f < from || f > s.merge + 14) return bottle.hide();
      const p = rowAt(f, b); if (p.gone) return bottle.hide();
      const fall = b || i ? 3.8 * drop(f, at) : 0, bump = b ? jelly(f - s.cut - i * BEAT, 0.05) : jelly(f - s.sum - i * BEAT, i < 2 ? 0.05 : 0);
      bottle.set(p.x + (slot(i) - 0.17) * p.k, fall * p.k, p.z, { k: p.k, q: (b || i ? jelly(f - at, 0.12) : 0) + bump });
    }));
  }

  // ── 동전 ──
  const COUNT = 140, coins = createCoins(scene, COUNT), o = new THREE.Object3D(); let used = 0;
  coins.mesh.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.001)];     // 바닥 아래로 내려간 동전은 보이지 않는다
  const lay = (x, y, z, { k = 1, a = 0, b = 0, turn = 0 } = {}) => { o.position.set(x, y, z); o.rotation.set(b, turn, a); o.scale.set(tiny(WIDE * k), tiny(FLAT * k), tiny(WIDE * k)); o.updateMatrix(); coins.mesh.setMatrixAt(used++, o.matrix); };
  const TOWER = 0.62;                                                           // 합친 두 탑의 자리
  const sunk = (f) => { let n = 0; for (let i = 0; i < 8; i++) n += (i < 7 ? 5 : 4) * smooth((f - s.drop - i * 4 + 0.5) / 3); return n; };  // 1/4박마다 두 탑이 똑같이 내려간다
  function placeCoins(f) {
    used = 0;
    for (const b of [0, 1]) for (let i = 0; i < (b ? 3 : 2); i++) {
      const at = b ? landB[i] : i ? s.two : s.price, each = b ? CUT : FULL; if (f < at - 13 || f > s.left + 2) continue;
      const p = rowAt(Math.min(f, s.merge - 1), b), cutAt = s.cut + i * BEAT; if (p.gone) continue;
      const q = 1 - jelly(f - at, 0.08) - (b ? jelly(f - cutAt, 0.1) : jelly(f - s.sum - i * BEAT, 0.12));
      for (let n = 0; n < FULL; n++) {
        const x = p.x + (slot(i) + 0.2) * p.k, y = (H * (n + 0.5) * q + 3.8 * drop(f, at, 12 + n * 0.12)) * p.k;
        if (n >= each) {                                                       // 깎인 일곱 닢이 이쪽으로 스쳐 간다
          const u = clamp((f - cutAt + 0.5) / 15); if (u < 1) lay(x + (0.5 + 0.9 * random(n, i)) * u, y + (0.5 + 0.8 * random(n, 4)) * arc(u * 0.62) - 0.3 * u, p.z + 9 * u ** 1.8, { k: p.k, a: (random(n, 5) - 0.5) * 7 * u, b: 3 * u });
          continue;
        }
        const order = i * each + n, m = glide((f - s.merge - (order / 40) * 14) / 13), side = b ? 1 : -1, down = H * sunk(f);
        const top = H * (order + 0.5) - down, last = !b && order === 39;
        if (last && f > s.left - 4) continue;                                   // 남은 한 닢은 아래에서 따로 그린다
        lay(mix(x, side * TOWER, m), mix(y, top, m) + 0.35 * arc(m), mix(p.z, 0, m) + 0.5 * arc(m), { k: mix(p.k, 1, m) });
      }
    }
    // 남은 한 닢: 톡 뛰었다가 서서 이쪽으로 굴러와 눕는다
    if (f > s.left - 4 && f < s.shelf) {
      const up = glide((f - s.left - 6) / 9), r = clamp((f - s.roll) / (s.flop - s.roll)), go = glide(r), lie = clamp((f - s.flop + 5) / 5) ** 2, big = 1 + 0.9 * up, R = 0.23 * WIDE * big, stand = up * (1 - lie);
      lay(mix(-TOWER, 0, go), mix(H / 2 * big, R, stand) + 0.5 * arc((f - s.left) / 13), 1.5 * go + FAR_AWAY * exit(f, s.shelf - 1, 9), { k: big, b: (Math.PI / 2) * stand, a: 0, turn: 0.55 * stand - 5 * go * stand });
    }
    // 더 비싼 쪽: 그 한 닢이 텅 빈 50% 선반에 떨어진다
    if (f > s.extra - 12 && f < s.big) { const p = shelfAt(f), R = 0.23 * WIDE * 1.5; lay(-SIDE + p.x, TIER[1] + R + 3 * drop(f, s.extra), p.z + 0.12, { k: 1.5, b: Math.PI / 2 }); }
    // 값: 35%가 붙는 탑
    if (f > s.hang2 - 14 && f < s.home) { const t = glide((f - s.turn + 6) / 16), k = 1 + 0.12 * t; for (let n = 0; n < FULL; n++) lay(0.78, H * k * (n + 0.5) * (1 - jelly(f - s.hang2, 0.08) - jelly(f - s.turn - 2 * BEAT, 0.1)), FAR_AWAY * (1 - rush(f, s.hang2 - 1) + exit(f, s.home - 1)) + 0.35 * t, { k: k * 1.12 }); }
    for (let i = used; i < COUNT; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  // ── 가게 선반 ── 세 칸. 왼쪽은 50%, 오른쪽은 35%
  const shelf = new THREE.Group(), wood = plastic('#dcd8d0', { roughness: 0.6, clearcoat: 0.1 }), TIER = [0.1, 0.62, 1.14], SIDE = 0.56, SMALL = 0.42; scene.add(shelf);
  for (const y of TIER) put(shelf, box(2.28, 0.045, 0.34, 0.015), wood, 0, y - 0.0225, 0);
  for (const x of [-1.14, 0, 1.14]) put(shelf, box(0.04, 1.66, 0.34, 0.012), wood, x, 0.83, 0);
  const shelfAt = (f) => ({ x: 0, z: FAR_AWAY * (1 - rush(f, s.shelf) + exit(f, s.big - 1)) });
  const SOLD = [9, 5], GAP = [6, 10];                                            // 빠지는 통의 수, 빠지는 간격(프레임)
  function placeShelf(f) {
    shelf.visible = f > s.shelf - 13 && f < s.big; stock.forEach((b) => b.hide()); if (!shelf.visible) return;
    const p = shelfAt(f); shelf.position.set(p.x, 0, p.z); squash(shelf, jelly(f - s.extra, 0.03));
    stock.forEach((b, n) => {
      const side = n < 9 ? 0 : 1, i = n % 9, row = 2 - Math.floor(i / 3), col = i % 3, order = i, u = order < SOLD[side] ? clamp((f - s.sell - order * GAP[side] + 0.5) / 14) : 0; if (u >= 1) return;
      const x = (side ? SIDE : -SIDE) + (col - 1) * 0.31, wave = jelly(f - s.shelf - 20 - 12 * side, 0.12);
      b.set(x + (side ? 0.7 : -0.7) * u ** 1.5, TIER[row] + 0.25 * arc(u * 0.6), p.z + 0.02 + 11 * u ** 2, { k: SMALL, q: wave - 0.1 * arc(u) });
    });
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeCamera(1 - (f < s.drop - 0.5 ? 0.07 * smooth((f - s.merge - 8) / (s.hush - s.merge)) : 0));
    placePair(f); placeRows(f); placeCoins(f); placeShelf(f);
  }

  // ── 화면 글자 ── 이름표와 값
  const tag = (text, css = '') => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:#6e6e73;opacity:0;${css}`; el.textContent = text; document.body.append(el); return el; };
  const RED = 'color:#d9482c;font-size:40px;', names = ['50% 더 주기', '35% 깎아 주기'].map((t) => tag(t)), signs = ['50% 더 주기', '35% 깎아 주기'].map((t) => tag(t)), won = ['20,000원', '19,500원'].map((t) => tag(t, RED)), one = tag('10,000원', RED), gone = tag('500원', RED);
  const lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  function pin(el, x, y, z, opacity) {
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set(x, y, z).project(lens);
    el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = opacity;
  }
  let ready = false;
  function overlay(frame) {
    const f = ((frame % N) + N) % N; update(f);                                  // 이름표가 이번 프레임의 카메라를 따르게 한다
    const during = (a, b, long = 6) => smooth((f - a + long / 2) / long) * (1 - smooth((f - b + long) / long));
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, m = glide((f - s.merge) / 26);
      pin(names[i], side * mix(0.82, TOWER, m), -0.24, 0.3, during(s.face + 2, s.roll)); pin(signs[i], side * 0.6, 1.84, 0, during(s.shelf + 4, s.big - 10));
    }
    const top = (n) => Math.max(0, H * (n - sunk(f)));
    pin(won[0], -TOWER, top(40) + 0.2, 0, during(s.drop, s.left)); pin(won[1], TOWER, top(39) + 0.2, 0, during(s.drop, s.roll));
    pin(one, slot(0) + 0.42, H * FULL + 0.22, 0, during(s.price + 4, s.two - 2)); pin(gone, 0, 0.42, 1.5, during(s.flop + 1, s.shelf - 8));
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96];                                    // [글자 크기, 내려오는 만큼]
    const PLACE = { 0: [94, 0], 1: [94, 0], 4: TOP, 5: UNDER, 7: TOP, 8: UNDER, 10: [104, -20], 11: UNDER, 13: TOP, 14: UNDER, 18: TOP, 19: UNDER, 20: TOP, 21: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
