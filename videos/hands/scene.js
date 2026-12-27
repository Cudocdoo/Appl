// "토스트 굽는 영상에, 왜 다들 반했을까요?": 똑같은 샌드위치 셋. 만드는 과정이 얼마나 보이는지만 다르다.
//   동전은 값이 아니라 "느낀 가치"다. 실험 점수 4.77, 4.79, 5.68의 비율로 10, 10, 12닢.
//   36박 전에는 셋째의 동전을 보여주지 않는다(답이 샌다). 58박에 사라지는 것은 늘어난 두 닢뿐이다.
// 산호색은 동전과 나무늘보의 헤드폰에만 쓴다. 손과 요리사는 누구인지 알 수 없는 인형으로 만든다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';
import { createWorkers } from '/videos/hands/worker.js';
import { BREAD, makeHam, makeLettuce, makeTomato, makeMiddleCheese, makeSlice } from '/videos/hands/food.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.95, GRILL_X = 0.88;                // 처음과 마지막의 자리
const PITCH = 1.08, FOOD = 0.46, FOOD_Z = 0.42;       // 세 자리의 간격, 샌드위치의 크기, 도마가 놓이는 깊이
const WIDE = 0.6, FLAT = 0.72, H = THICK * FLAT, R = 0.23 * WIDE;
const FAR_AWAY = -26;

export async function createScene({ scene, camera, renderer, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  renderer.localClippingEnabled = true;
  await document.fonts.load('800 100px "Pretendard"', '광고');

  // ── 카메라 ──
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), aim = new THREE.Vector3(0, look.targetY, 0);
  function placeCamera(near = 1) { const d = FAR * near; camera.position.set(0, aim.y + d * Math.sin(TILT), d * Math.cos(TILT)); camera.lookAt(aim); }
  camera.fov = FOV; camera.updateProjectionMatrix(); placeCamera();
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });

  const rise = (f, at, long) => smooth((f - at + long) / long);
  const glide = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;   // 빠르게 와서 at에 스르르 선다
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;         // 점점 빠르게 떠나 at에 사라진다
  const drop = (f, at, long = 12) => 1 - clamp((f - at + long) / long) ** 2;     // 1에서 0으로 떨어져 at에 닿는다
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const tiny = (k) => Math.max(k, 1e-4);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));
  const floor = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.001)];            // 바닥 아래로 내려간 것은 보이지 않는다

  // ── 재질 ──
  const glove = plastic('#cfe0e8', { roughness: 0.5, clearcoat: 0.25 }), sleeve = matte('#76877f'), cloth = matte('#8d9d95'), clay = matte('#ecd2b8', { roughness: 0.7 }), hatCloth = matte('#f1eee8'), eye = matte('#3b332d');
  const wood = plastic('#dcbb8d', { roughness: 0.6, clearcoat: 0.1 }), steel = plastic('#4a4f55', { roughness: 0.42, metalness: 0.25 }), rim = plastic('#33373c', { roughness: 0.5 }), silver = plastic('#c3c8cd', { roughness: 0.35, metalness: 0.4 });
  const panel = matte('#cfd5da', { clippingPlanes: floor, clipShadows: true }), post = matte('#b4bcc3', { clippingPlanes: floor, clipShadows: true });

  // ── 장갑 낀 손 ── 손바닥이 아래, 손가락이 앞(+z). 팔은 뒤로 이어진다
  const GEO = { palm: box(0.16, 0.07, 0.15, 0.034), finger: new THREE.CapsuleGeometry(0.0205, 0.075, 6, 14).rotateX(Math.PI / 2), thumb: new THREE.CapsuleGeometry(0.023, 0.06, 6, 14).rotateX(Math.PI / 2), cuff: new THREE.CylinderGeometry(0.066, 0.076, 0.05, 28).rotateX(Math.PI / 2), arm: new THREE.CapsuleGeometry(0.062, 0.26, 8, 24).rotateX(Math.PI / 2) };
  function createHand(side) {
    const g = new THREE.Group(); put(g, GEO.palm, glove);
    for (let i = 0; i < 4; i++) { const m = put(g, GEO.finger, glove, -0.059 + i * 0.0393, -0.008, 0.1 + [0, 0.014, 0.012, -0.008][side > 0 ? 3 - i : i]); m.rotation.x = 0.28; }
    const t = put(g, GEO.thumb, glove, -side * 0.088, -0.012, 0.03); t.rotation.set(0.2, -side * 0.55, 0);
    put(g, GEO.cuff, glove, 0, 0, -0.09); put(g, GEO.arm, sleeve, 0, 0.004, -0.26); g.rotation.order = 'YXZ';
    return g;
  }

  // ── 샌드위치 ── 도마 위. lift: 위쪽 빵이 들린 높이
  const BOARD = 0.055;
  function createSandwich() {
    const g = new THREE.Group(), food = new THREE.Group(), top = makeSlice(); scene.add(g); g.add(food); food.position.y = BOARD; food.scale.setScalar(FOOD); food.rotation.y = -0.38;
    put(g, box(0.74, BOARD, 0.68, 0.02), wood, 0, BOARD / 2, 0);
    const bottom = makeSlice(), cheese = makeMiddleCheese(); let y = BREAD; food.add(bottom); cheese.userData.melt(1);
    for (const [m, h] of [[makeLettuce(2), 0.075], [makeTomato(1), 0.085], [makeHam(), 0.085], [cheese, 0.06]]) { m.position.y = y; y += h; food.add(m); }
    top.position.y = y; food.add(top); for (const b of [bottom, top]) b.userData.toast(0.55);
    const TOP = y;
    return { g, top: BOARD + FOOD * (TOP + BREAD), set(x, y0, z, { k = 1, q = 0, lift = 0 } = {}) { g.visible = k > 0.01 && z > FAR_AWAY + 1; g.position.set(x, y0, z); squash(g, q, k); top.position.y = TOP + lift / FOOD; top.rotation.z = lift * 0.5; }, hide() { g.visible = false; } };
  }
  const plates = [0, 1, 2].map(createSandwich), TOP_Y = plates[0].top;

  // ── 요리사 ── 얼굴은 점 두 개뿐이다
  const hire = await createWorkers(), MODE = 'C';
  function createChef() {
    const w = hire(scene), hands = [createHand(-1), createHand(1)], furry = matte('#cbb795'), nail = matte('#e6cfb4', { roughness: 0.5 });
    const paws = [-1, 1].map((e) => { const p = new THREE.Group(); put(p, new THREE.CapsuleGeometry(0.075, 0.24, 10, 28).rotateX(Math.PI / 2), furry, 0, 0.01, -0.13); for (const k of [-1, 0, 1]) { const c = put(p, new THREE.ConeGeometry(0.019, 0.14, 16).rotateX(Math.PI / 2), nail, k * 0.042, -0.012, 0.115); c.rotation.x = 0.35; } p.rotation.order = 'YXZ'; return p; });
    if (MODE === 'B') { w.g.add(...paws); w.arms.forEach((a) => { a.mesh.visible = false; }); } if (MODE === 'C') w.g.add(...hands);
    return { g: w.g, set(x, y, z, { k = 1, q = 0, reach = 0, lift = 0, nod = 0, palm = 0 } = {}) {
      const g = w.g; g.visible = k > 0.01 && z > FAR_AWAY + 1; g.position.set(x, y, z); squash(g, q, k); w.head.position.y = -0.012 * nod; if (!g.visible) return;
      const deep = 0.42 - z;
      [0, 1].forEach((i) => { const e = i ? 1 : -1, p = 0, on = [e * 0.2, TOP_Y - 0.07 + lift];
        const to = [mix(e * 0.33, on[0], reach), mix(0.12, on[1], reach), mix(0.03, 0.95, reach)];
        if (MODE === 'B') { const m = paws[i]; m.position.set(to[0], to[1] + 0.05, to[2]); m.rotation.set(mix(1.4, 0.5, reach), -e * 0.45 * reach, 0); const c = new THREE.CatmullRomCurve3([[e * 0.2, 0.58, 0.04], [e * mix(0.33, 0.4, reach), mix(0.42, 0.4 + 0.5 * lift, reach), mix(0.04, 0.35, reach)], [to[0] + e * 0.05 * reach, to[1] + 0.09, to[2] - 0.12 * reach]].map((v) => new THREE.Vector3(...v))); m.tube ??= put(g, new THREE.BufferGeometry(), furry); m.tube.geometry.dispose(); m.tube.geometry = new THREE.TubeGeometry(c, 30, 0.078, 20); }
        else w.arms[i].place(to, 0.02, 0.9 * reach, mix(1, 0.74 - 0.5 * lift, reach));
        if (MODE === 'C') { const m = hands[i]; m.children.at(-1).visible = false; m.scale.setScalar(1.15); m.position.set(to[0] + e * 0.02, to[1] + 0.05, to[2] + 0.03); m.rotation.set(mix(1.3, 0.3, reach), -e * 0.5 * reach, 0); }
      });
    }, hide() { w.g.visible = false; } };
  }
  const chefs = [0, 1, 2].map(createChef);

  // ── 가림막 ── 첫째는 키가 커서 다 가리고, 둘째는 낮아서 얼굴만 남는다
  const screens = [1.42, 0.56].map((h) => {
    const g = new THREE.Group(); scene.add(g);
    for (const [x, a] of [[-0.215, 0.22], [0.215, -0.22]]) { const m = put(g, box(0.45, h, 0.035, 0.014), panel, x, h / 2 + 0.02, 0); m.rotation.y = a; }
    for (const x of [-0.43, 0, 0.43]) put(g, new THREE.CylinderGeometry(0.018, 0.018, h + 0.06, 16), post, x, h / 2 + 0.03, x ? -0.0 + 0.05 : -0.045);
    return g;
  });

  // ── 철판과 토스트 ──
  const grill = new THREE.Group(), deck = new THREE.Group(), toast = makeSlice(), turner = new THREE.Group(), cook = createHand(1); scene.add(grill); grill.add(deck); deck.add(toast, turner, cook); deck.position.set(0, 0.02, 0.12); deck.rotation.x = 0.36;   // 앞으로 기울여 빵의 모양이 보이게 한다
  put(deck, box(1.16, 0.1, 0.86, 0.035), rim, 0, 0.13, 0); put(deck, box(1.08, 0.03, 0.78, 0.014), steel, 0, 0.182, 0);
  for (const x of [-0.42, 0.42]) { put(grill, box(0.1, 0.36, 0.09, 0.03), rim, x, 0.18, -0.2); put(grill, box(0.1, 0.09, 0.09, 0.03), rim, x, 0.045, 0.42); }
  put(turner, box(0.26, 0.012, 0.24, 0.005), silver, 0, 0, 0); const neck = put(turner, box(0.035, 0.014, 0.3, 0.006), silver, 0, 0.075, -0.24); neck.rotation.x = 0.52; put(turner, new THREE.CapsuleGeometry(0.024, 0.18, 6, 16).rotateX(Math.PI / 2 + 0.52), rim, 0, 0.2, -0.45);
  toast.userData.toast(0.62); cook.scale.setScalar(1.55);
  const PLATE = 0.197, FLIP = 13;
  const flips = [s.flip0 - N, s.flip1, s.flip2, s.flip0], presses = [s.press1, s.press2, s.flip2 + 1.5 * BEAT];
  function placeGrill(f) {
    const w = f > N / 2 && f >= s.home + 4 * BEAT ? f - N : f;                     // 72박부터는 첫 장면으로 이어진다
    const first = f < s.leave + 1, last = f > s.clear - 2; grill.visible = first || last; if (!grill.visible) return;
    const go = first ? exit(f, s.leave, 12) : 0, move = last ? glide((f - s.home + 5) / 15) : 1, come = last ? rush(f, s.clear + 4) : 1, k = last ? mix(1.3, 1, move) : 1;
    grill.position.set(GRILL_X * move + 1.3 * go, 0, FAR_AWAY * (1 - come) + 13 * go); grill.rotation.y = -0.3 * move - 0.12 * (1 - move);
    let u = 0, hit = 0; for (const at of flips) { if (f >= at - FLIP && f < at) u = (f - at + FLIP) / FLIP; hit += jelly(f - at, 0.16); }
    let press = 0; for (const at of presses) press += smooth((f - at + 5) / 5) * (1 - smooth((f - at - 5) / 6));
    squash(grill, 0.12 * hit, k); squash(toast, hit + 0.12 * press, 0.56);
    toast.position.set(-0.1, PLATE + 0.62 * arc(u) + (u ? 0.04 : 0), 0.06); toast.rotation.set(0, 0.25, 0); toast.rotateZ(-Math.PI * smooth(u)); toast.position.y += 0.56 * BREAD * smooth(u) * (u ? 1 : 0);
    // 뒤집개: 날아가는 동안 튕겨 올랐다가 옆에서 기다린다. 누를 때는 빵 위로 온다
    const kick = arc(clamp((u ? u : 0) * 1.6)), wait = 1 - press, tx = mix(-0.06, 0.34, wait), ty = PLATE + mix(BREAD * 0.5 + 0.012, 0.05, wait) + 0.16 * kick + 0.1 * arc(press) * wait;
    turner.position.set(tx - 0.1 * kick, ty, mix(0.05, 0.1, wait)); turner.rotation.set(0.1 * wait - 0.35 * kick, -0.5, 0);
    cook.position.copy(turner.position).add(new THREE.Vector3(Math.sin(0.5) * 0.46, 0.235 + 0.1 * kick, -Math.cos(0.5) * 0.46)); cook.rotation.set(0.42 - 0.3 * kick, -0.5, 0.25);
  }

  // ── 세 자리 ──
  const X = [-PITCH, 0, PITCH].map((x) => x - 0.1), sets = [s.set1, s.set2, s.set3];
  const alone = (f) => glide((f - s.thank + 8) / 16);                            // 셋째만 가운데로 온다
  const LIFT = 0.26;
  function thirdLift(f) {                                                       // 셋째의 손이 위쪽 빵을 든 높이. 22, 36박에 덮는다. 액자 안에서는 박자마다 한 번씩
    const once = (from, at) => LIFT * smooth((f - from) / 7) * drop(f, at, 5) * (f < at ? 1 : 0);
    if (f < s.merge) return once(s.show3, s.cover);
    if (f < s.thank) return once(s.lift, s.clap);
    if (f > s.work - BEAT && f < s.hang - 4) { const at = s.work + 2 * BEAT * Math.floor((f - s.work + BEAT * 1.999) / (2 * BEAT)); return at < s.hang - 4 ? 0.8 * once(at - 12, at) : 0; }
    return 0;
  }
  function placeStations(f) {
    chefs.forEach((c) => c.hide()); plates.forEach((p) => p.hide()); screens.forEach((g) => { g.visible = false; });
    if (f < s.set1 - 13 || f > s.clear) return;
    const m = alone(f), gone = exit(f, s.clear - 1), lift = thirdLift(f), claps = jelly(f - s.cover, 0.07) + jelly(f - s.clap, 0.12) + jelly(f - s.work, 0.07) + jelly(f - s.work - 2 * BEAT, 0.07);
    for (const i of [0, 1, 2]) {
      const away = i < 2 ? FAR_AWAY * exit(f, s.thank + 2, 12) : FAR_AWAY * gone, x = i < 2 ? X[i] : mix(X[2], -0.14, m), up = rush(f, s.meet + i * 2, 12);
      const only = i === 2 ? 1 : 0, reach = only * glide((f - s.show3 + 8) / 10), give = only * glide((f - s.thank - 6) / 12) * (1 - glide((f - s.lose + 4) / 12)), working = only * smooth((f - s.show3) / 6);
      const hush = only * (f > s.hush && f < s.clap ? 1 : 0), beatNod = working * (0.5 + 0.5 * give);
      chefs[i].set(x, 0, mix(-0.12, FAR_AWAY, 1 - up) + away, { q: jelly(f - s.meet - i * 2 - 1, 0.05) + only * (jelly(f - s.clap, 0.05) + jelly(f - s.stamp, 0.08)), reach, lift: reach * lift, nod: beatNod + 0 * hush, palm: give });
      const c = glide((f - s.merge + 7) / 9) * (1 - glide((f - s.split + 7) / 9)), same = arc((f - s.merge + 9) / 11) + arc((f - s.split + 9) / 11);     // 셋이 하나로 겹쳤다가 다시 셋
      if (f > sets[i] - 13) plates[i].set(mix(x, X[1], c), 3.8 * drop(f, sets[i]) + 0.12 * same, FOOD_Z + 0.75 * c + away, { q: jelly(f - sets[i], 0.12) + jelly(f - s.merge - 2, 0.08) + jelly(f - s.split - 2, 0.08) + (only ? claps + jelly(f - s.stamp, 0.08) : 0), lift: only * lift });
    }
    screens.forEach((g, i) => { const at = i ? s.hide2 : s.hide1; g.visible = f > at - 12 && f < s.thank + 2; g.position.set(X[i], 3.8 * drop(f, at), 0.12 + FAR_AWAY * exit(f, s.thank + 2, 12)); squash(g, jelly(f - at, 0.08)); });
  }

  // ── 동전 ──
  const COUNT = 40, coins = createCoins(scene, COUNT), o = new THREE.Object3D(); let used = 0;
  const lay = (x, y, z, { k = 1, a = 0, b = 0, turn = 0 } = {}) => { o.position.set(x, y, z); o.rotation.set(b, turn, a); o.scale.set(tiny(WIDE * k), tiny(FLAT * k), tiny(WIDE * k)); o.updateMatrix(); coins.mesh.setMatrixAt(used++, o.matrix); };
  const TOWER = 0.53, EVERY = 3.2, pays = [s.pay1, s.pay2, s.pay3], NUM = [10, 10, 12];
  function placeCoins(f) {
    used = 0;
    if (f > s.pay1 - 13 && f < s.clear) for (const i of [0, 1, 2]) for (let n = 0; n < NUM[i]; n++) {
      const at = pays[i] + (i === 2 ? n * 4 : n * EVERY), extra = n >= 10; if (f < at - 10) continue;
      const m = i === 2 ? alone(f) : 0, x = (i < 2 ? X[i] : mix(X[2], -0.14, m)) + mix(TOWER, 0.82, m), z = FOOD_Z + 0.1 + (i < 2 ? FAR_AWAY * exit(f, s.thank + 2, 12) : FAR_AWAY * exit(f, s.clear - 1));
      if (z < FAR_AWAY + 1) continue;
      const q = 1 - jelly(f - at, 0.03), y = H * (n + 0.5) * q + 3 * drop(f, at, 10);
      if (!extra) { lay(x, y, z); continue; }
      const e = n - 10, u = glide((f - s.give - e * 4 + 12) / 13), lost = clamp((f - s.roll - e * 5) / 26), px = -0.14, py = 1.27 + H * (e + 0.5);   // 늘어난 두 닢: 손바닥으로 → 딱지가 붙자 굴러 나간다
      if (lost >= 1) continue;
      const fall = clamp(lost / 0.3), run = clamp((lost - 0.22) / 0.78);
      lay(mix(x, px, u) + 0.35 * fall + 3.1 * run ** 1.6, lost > 0 ? mix(py, R, fall ** 2) + 0.14 * arc(clamp((lost - 0.3) / 0.25)) : mix(y, py, u) + 0.25 * arc(u), mix(z, -0.1, u) + 0.72 * smooth(lost / 0.2), { b: (Math.PI / 2) * smooth(lost / 0.22), a: 0, turn: 0 });
    }
    // 돌아온 두 닢: 직접 찍은 영상 앞으로 굴러와 선다
    if (f > s.back - 16 && f < s.home) for (const e of [0, 1]) { const u = rush(f, s.back + e * 6, 16), out = exit(f, s.home, 10); lay(mix(3.9, 1.32 - e * 0.36, u) + 4.5 * out, R * 1.15, 0.86, { k: 1.15, b: Math.PI / 2 }); }
    for (let i = used; i < COUNT; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  // ── 광고 액자와 딱지 ──
  const frame = new THREE.Group(), edge = plastic('#3b4046', { roughness: 0.5 }), W = 2.3, HH = 1.68; scene.add(frame);
  for (const y of [0.035, HH]) put(frame, box(W + 0.07, 0.07, 0.09, 0.02), edge, 0, y, 0); for (const x of [-W / 2, W / 2]) put(frame, box(0.07, HH, 0.09, 0.02), edge, x, HH / 2 + 0.02, 0);
  function createTag() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 340; const p = c.getContext('2d');
    p.fillStyle = '#3b4046'; p.fillRect(0, 0, 640, 340); p.fillStyle = '#ffffff'; p.font = '800 220px "Pretendard"'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('광고', 320, 182);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const g = new THREE.Group(), body = box(0.64, 0.34, 0.06, 0.03); scene.add(g); put(g, body, edge, 0, 0.17, 0);
    const face = put(g, new THREE.PlaneGeometry(0.56, 0.2975), new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0.17, 0.0312); face.castShadow = false; face.material.color.set('#ffffff');
    return g;
  }
  const label = createTag();
  function placeAd(f) {
    const on = f > s.frame - 13 && f < s.clear; frame.visible = on; label.visible = false;
    const out = FAR_AWAY * exit(f, s.clear - 1);
    if (on) { frame.position.set(0.06, 0, 0.98 + 11.5 * (1 - rush(f, s.frame, 13)) + out); squash(frame, jelly(f - s.frame, 0.03) + jelly(f - s.stamp, 0.05)); }
    if (f > s.stamp - 26 && f < s.clear) {                                         // 위에서 내려와 멈췄다가 탁 붙는다
      const wait = 1 - rush(f, s.hang - 2, 12), slam = clamp((f - s.stamp + 4) / 4) ** 2;
      label.visible = true; label.position.set(-0.72, 1.5 + 2.4 * wait + 0.24 * (1 - slam), 1.06 + 0.9 * (1 - slam) + out); label.rotation.set(0, 0, mix(-0.16, 0.07, slam)); squash(label, jelly(f - s.stamp, 0.16), 1.15);
    }
    if (f > s.sign - 13 && f < s.sweep + 8) {                                      // 나무늘보 옆에 섰다가 혼자 넘어간다
      const fall = clamp((f - s.topple + 9) / 9) ** 2.4, bounce = 0.1 * arc((f - s.topple) / 7), away = exit(f, s.sweep + 6, 12);
      label.visible = true; label.position.set(-0.02 + 3.6 * (1 - rush(f, s.sign)) + 4 * away, 0, 0.72); label.rotation.set(-(Math.PI / 2 - 0.05) * fall + bounce, 0, 0); squash(label, jelly(f - s.sign, 0.1), 0.95);
    }
  }

  // ── 몸에 다는 작은 카메라 ── 누가 찍었는지 보여준다
  const cam = new THREE.Group(); scene.add(cam); put(cam, box(0.3, 0.22, 0.14, 0.035), rim, 0, 0.17, 0); put(cam, new THREE.CylinderGeometry(0.075, 0.075, 0.06, 32).rotateX(Math.PI / 2), silver, 0.05, 0.17, 0.08); put(cam, new THREE.SphereGeometry(0.052, 28, 18), plastic('#1c2126', { roughness: 0.12 }), 0.05, 0.17, 0.09); put(cam, box(0.2, 0.05, 0.16, 0.016), edge, 0, 0.03, 0);
  function placeCam(f) { cam.visible = f > s.camera - 13 && f < s.home; cam.position.set(-0.98 - 3.4 * exit(f, s.home, 10), 3.6 * drop(f, s.camera), 0.62); cam.rotation.y = 0.95; squash(cam, jelly(f - s.camera, 0.14), 1.05); }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeCamera(1 - 0.05 * smooth((f - s.lift) / (s.clap - s.lift)) * (f < s.clap - 0.5 ? 1 : 0) - 0.05 * smooth((f - s.hang + 14) / 24) * (f < s.stamp - 0.5 ? 1 : 0));
    placeStations(f); placeGrill(f); placeCoins(f); placeAd(f); placeCam(f);
  }

  // ── 화면 글자 ── 이름표
  const tag = (text, css = '') => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:#6e6e73;opacity:0;${css}`; el.textContent = text; document.body.append(el); return el; };
  const names = ['가림', '사람만', '손까지'].map((t) => tag(t)), thanks = tag('고마움', 'color:#d9482c;'), again = tag('고마움', 'color:#d9482c;');
  const lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  function pin(el, x, y, z, opacity) {
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set(x, y, z).project(lens);
    el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = opacity;
  }
  let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    const during = (a, b, long = 6) => smooth((f - a + long / 2) / long) * (1 - smooth((f - b + long) / long));
    names.forEach((el, i) => pin(el, X[i] + 0.1, -0.16, 0.9, during([s.hide1, s.hide2, s.show3][i] + 4, s.thank - 6) * (1 - during(s.merge - 4, s.split + 6))));
    pin(thanks, 0.32, 1.36, -0.1, during(s.give + 6, s.roll + 2)); pin(again, 1.14, 0.46, 0.86, during(s.back + 6, s.home - 4));
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], BIG = [94, -14], PAIRS = [[7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18]], PLACE = { 0: BIG, 1: [94, 108] };
    for (const [a, b] of PAIRS) { PLACE[a] = TOP; PLACE[b] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
