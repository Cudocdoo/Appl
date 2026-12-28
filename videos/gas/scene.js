// "기름값이 확 뛰면, 주유소가 더 남길까요?": 간판의 높이가 기름값, 동전 탑의 높이가 남는 돈이다. 둘은 반대로 움직인다.
//   42박 전에는 간판이 내려오며 동전이 쌓이는 모습을 보여주지 않는다(답이 샌다). 동전 수는 실제 비율이 아니다.
// 산호색은 동전과 나무늘보의 헤드폰에만 쓴다. 운전자도 까딱늘보다. 헤드폰이 없고 머리만 보인다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.95, SIDE_X = 0.92;                 // 처음과 마지막의 자리
const LOW = 0.62, HIGH = 1.72, FAR_AWAY = -26;        // 간판 기둥의 높이
const COIN = 0.62, H = THICK * COIN * 1.15;

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), aim = new THREE.Vector3(0, look.targetY, 0);
  function placeCamera(near = 1) { const d = FAR * near; camera.position.set(0, aim.y + d * Math.sin(TILT), d * Math.cos(TILT)); camera.lookAt(aim); }
  camera.fov = FOV; camera.updateProjectionMatrix(); placeCamera();
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });

  const glide = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;   // 빠르게 와서 at에 스르르 선다
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;         // 점점 빠르게 떠나 at에 사라진다
  const drop = (f, at, long = 12) => 1 - clamp((f - at + long) / long) ** 2;     // 1에서 0으로 떨어져 at에 닿는다
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const tiny = (k) => Math.max(k, 1e-4);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));

  // ── 재질 ──
  const roof = plastic('#7fb0d0', { roughness: 0.45 }), white = plastic('#eef1f3', { roughness: 0.45 }), grey = matte('#c9d0d6'), slab = matte('#cdd5db'), navy = plastic('#33465c', { roughness: 0.45 }), pole = plastic('#aeb8c1', { roughness: 0.4, metalness: 0.2 });
  const sky = plastic('#9fc3dc', { roughness: 0.4 }), dark = plastic('#2f353b', { roughness: 0.5 }), cloud = matte('#e9edf0', { transparent: true });

  // ── 주유소 ── 지붕, 기둥 둘, 주유기. 왼쪽에 간판
  const drip = new THREE.Shape(); drip.moveTo(0, 0.15); drip.bezierCurveTo(0.03, 0.07, 0.1, 0.02, 0.1, -0.05); drip.absarc(0, -0.05, 0.1, 0, -Math.PI, true); drip.bezierCurveTo(-0.1, 0.02, -0.03, 0.07, 0, 0.15);
  const DRIP = new THREE.ExtrudeGeometry(drip, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 24 });
  function createStation(side = -1) {
    const g = new THREE.Group(), shop = new THREE.Group(), sign = new THREE.Group(), stick = new THREE.Group(), head = new THREE.Group(); scene.add(g); g.add(shop, sign); sign.add(stick, head);
    put(shop, box(0.86, 0.05, 0.6, 0.02), slab, 0, 0.025, 0);
    for (const x of [-0.27, 0.27]) put(shop, box(0.05, 0.56, 0.05, 0.015), grey, x, 0.33, -0.1);
    put(shop, box(0.84, 0.13, 0.58, 0.035), roof, 0, 0.66, 0); put(shop, box(0.85, 0.035, 0.59, 0.015), white, 0, 0.645, 0);
    put(shop, box(0.17, 0.32, 0.13, 0.03), sky, 0, 0.21, -0.04); put(shop, box(0.11, 0.075, 0.02, 0.008), dark, 0, 0.3, 0.03);
    const hose = new THREE.CatmullRomCurve3([[0.085, 0.27, 0], [0.16, 0.29, 0.02], [0.17, 0.13, 0.04], [0.11, 0.12, 0.03], [0.1, 0.22, 0.03]].map((p) => new THREE.Vector3(...p))); put(shop, new THREE.TubeGeometry(hose, 40, 0.011, 8), dark);
    sign.position.set(0.62 * side, 0, 0.12); put(sign, box(0.24, 0.06, 0.2, 0.02), slab, 0, 0.03, 0); put(stick, new THREE.CylinderGeometry(0.026, 0.026, 1, 20).translate(0, 0.5, 0), pole);
    put(head, box(0.36, 0.42, 0.075, 0.05), navy, 0, 0.19, 0); put(head, DRIP, white, 0, 0.18, 0.035);
    // height: 기둥의 높이, lean: 깃털처럼 기우는 각도
    return { g, sign, head, set(x, z, height, { k = 1, q = 0, lean = 0, hop = 0, bounce = 0 } = {}) { g.visible = k > 0.01 && z > FAR_AWAY + 1; g.position.set(x, 0, z); squash(shop, q, 1); g.scale.setScalar(tiny(k)); stick.scale.set(1, tiny(height), 1); head.position.set(0, height + hop, 0); sign.rotation.z = lean; head.rotation.z = -1.9 * lean; squash(head, bounce); } };
  }
  const main = createStation(), rivals = [createStation(), createStation(1)];

  // ── 깃털 ── 38박에 간판 위로 내려앉는다
  const plume = new THREE.Shape(); plume.moveTo(0, 0); plume.bezierCurveTo(0.12, 0.08, 0.12, 0.34, 0, 0.5); plume.bezierCurveTo(-0.1, 0.36, -0.11, 0.1, 0, 0);
  const feather = new THREE.Group(); scene.add(feather); const soft = matte('#f3f1ec'), quill = matte('#c8c1b4');
  put(feather, new THREE.ExtrudeGeometry(plume, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 24 }), soft, 0, 0, -0.004);
  put(feather, new THREE.CylinderGeometry(0.004, 0.008, 0.58, 8), quill, 0, 0.2, 0.013); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const m = put(feather, new THREE.CylinderGeometry(0.0022, 0.0022, 0.085, 6), quill, e * 0.034, 0.12 + i * 0.055, 0.011); m.rotation.z = -e * 0.95; m.castShadow = false; }

  // ── 연기 ── 간판이 솟는 순간 바닥에서 퍼진다
  const puffs = Array.from({ length: 9 }, () => put(scene, new THREE.SphereGeometry(0.1, 24, 16), cloud));
  function placeSmoke(f, x, z, starts) {
    const at = starts.findLast((a) => f >= a - 1), t = at === undefined ? 99 : f - at + 1;
    puffs.forEach((m, i) => { const u = clamp(t / 15), a = (i / 9) * 2 * Math.PI + 0.3, r = 0.3 * (1 - (1 - u) ** 2) * (0.8 + 0.5 * random(i, 1)); m.visible = u < 1; m.position.set(x + r * Math.cos(a), 0.06 + 0.1 * u * random(i, 2), z + 0.6 * r * Math.sin(a)); m.scale.setScalar(tiny((0.45 + 0.6 * random(i, 3)) * smooth(u / 0.2) * (1 - u ** 2))); });
  }

  // ── 간판의 높이 ── 움츠렸다가 at에 로켓처럼 솟는다. 내릴 때는 22박에 걸쳐 깃털처럼
  const launch = (f, at, from, to) => (f < at - 3 ? from - 0.13 * smooth((f - at + 14) / 9) : mix(from - 0.13, to, 1 - (1 - clamp((f - at + 3) / 9)) ** 3) + (f > at + 5 ? 0.09 * Math.exp(-(f - at - 5) / 4) * Math.sin((f - at - 5) * 0.8) : 0));
  const dips = [s.dip1, s.dip0, s.dip2], dipped = (f, i) => 0.17 * glide((f - dips[i] + 4) / 8);
  const falling = (f) => clamp((f - s.drop) / (s.ground - s.drop)), sway = (f) => (f < s.drop ? 0 : Math.sin(((f - s.drop) / (4 * BEAT)) * 2 * Math.PI) * smooth((f - s.drop) / 10) * (1 - smooth((f - s.ground + 14) / 14)));
  function height(f) {
    if (f < 0) return launch(f, 0, LOW, 1.25);
    if (f < s.leave + 1) return f < s.up1 - 14 ? launch(f, 0, LOW, 1.25) : launch(f, s.up1, 1.25, HIGH + 0.12);
    if (f < s.rocket + 40) return launch(f, s.rocket, LOW, HIGH);
    if (f < s.drop) return HIGH - dipped(f, 0) - 0.04 * smooth((f - s.feather) / 3) * (1 - smooth((f - s.feather - 3) / 8));
    if (f < s.ground + 12) { const u = falling(f), wave = 0.028 * Math.sin(u * 5.5 * 2 * Math.PI * 2) * (1 - u); return mix(HIGH - 0.17, LOW, u) + wave * smooth(u / 0.05); }
    if (f < s.low - 14) return launch(f, s.high, LOW, HIGH);
    return mix(HIGH, LOW, glide((f - s.low + 13) / 14)) - (f > s.low ? 0.5 * jelly(f - s.low, 0.1) : 0);
  }

  // ── 주유소 셋 ──
  const RIVAL_X = [-1.03, 1.03], RIVAL_K = 0.62;
  const mainX = (f) => (f < s.leave + 1 ? SIDE_X : mix(0.02, SIDE_X, glide((f - s.home + 8) / 16)));
  let spot = { x: 0, z: 0, h: 0 };
  function placeStations(f) {
    const w = f >= N - 14 ? f - N : f, first = w < s.leave + 1, h = height(w), x = mainX(first ? 0 : f), z = first ? 13 * exit(w, s.leave, 12) : FAR_AWAY * (1 - rush(f, s.come));
    const flying = [0, s.up1, s.rocket, s.high].reduce((q, at) => q + jelly(w - at - 5, 0.12) - 0.2 * arc((w - at + 3) / 9), 0), coins = f >= s.drop && f < s.ground ? jelly((f - s.drop) % BEAT, 0.025) : 0;
    main.set(x + (first ? 1.3 * exit(w, s.leave, 12) : 0), z, h, { q: jelly(f - s.come, 0.08) + coins, lean: 0.075 * sway(f), bounce: flying + jelly(f - s.feather, 0.07) });
    spot = { x, z, h };
    rivals.forEach((r, i) => {
      const at = s.rivals + i * BEAT, on = f > at - 13 && f < s.part + 2, away = exit(f, s.part + 1, 12); r.g.visible = on; if (!on) return;
      r.set(RIVAL_X[i], FAR_AWAY * (1 - rush(f, at)) + FAR_AWAY * away - 0.35, HIGH + 0.02 - 0.06 * i - dipped(f, i + 1) / RIVAL_K, { k: RIVAL_K, q: jelly(f - at, 0.1), bounce: jelly(f - dips[i + 1] - 1, 0.1) });
    });
    placeSmoke(w, x - 0.62, z + 0.12, [0, s.up1, s.rocket, s.high]);
    const u = clamp((f - s.feather + 44) / 44), gone = exit(f, s.home - 2, 12); feather.visible = f > s.feather - 44 && f < s.home;
    const top = new THREE.Vector3(0, h + 0.42, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.075 * sway(f)); const air = (1 - u) * 1.9, swing = Math.sin(u * 3 * Math.PI) * (1 - u) * 0.75;
    feather.position.set(x - 0.62 + top.x + swing + 0.03, top.y + air, z + 0.13 + 14 * gone); feather.rotation.set(0, 0.3, -0.62 + 0.9 * Math.cos(u * 3 * Math.PI) * (1 - u) - 0.25 * sway(f)); feather.scale.setScalar(0.82);
  }

  // ── 자동차 ── 지붕 없는 차. 운전석의 머리는 늘 화면을 본다
  const face = await new THREE.TextureLoader().loadAsync('/videos/gas/img/head.png'); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8;
  const CARS = 21, parts = [], o = new THREE.Object3D(), root = new THREE.Matrix4(), one = new THREE.Matrix4(), hide = new THREE.Matrix4().makeScale(1e-5, 1e-5, 1e-5);
  const part = (geometry, material, shadow = true) => { const m = new THREE.InstancedMesh(geometry, material, CARS); m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; scene.add(m); parts.push(m); return m; };
  const paint = plastic('#ffffff', { roughness: 0.35 }), body = part(box(0.62, 0.17, 0.32, 0.07).translate(0, 0.15, 0), paint), seat = part(box(0.3, 0.03, 0.24, 0.012).translate(-0.04, 0.235, 0), dark);
  part(box(0.03, 0.13, 0.27, 0.012).rotateZ(0.35).translate(0.15, 0.28, 0), plastic('#cfe2ee', { roughness: 0.15 })); for (const x of [-0.18, 0.18]) for (const z of [-0.15, 0.15]) part(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 24).rotateX(Math.PI / 2).translate(x, 0.065, z), dark);
  const heads = part(new THREE.PlaneGeometry(0.3 * (426 / 370), 0.3), new THREE.MeshBasicMaterial({ map: face, alphaTest: 0.5, alphaToCoverage: true, toneMapped: false }), false);
  const TONES = ['#a9c9de', '#dfe4e8', '#8fa9bd', '#c6d3dc', '#e9e2d4'].map((c) => new THREE.Color(c)); for (let i = 0; i < CARS; i++) body.setColorAt(i, TONES[i % 5]);
  function car(i, { x, y = 0, z, turn = 0, k = 1, up = 0, tip = 0 }) {
    o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.setScalar(tiny(k)); o.updateMatrix(); root.copy(o.matrix); for (const m of parts) if (m !== heads) m.setMatrixAt(i, root);
    o.position.set(x - 0.04 * k * Math.cos(turn), y + (0.375 + up) * k, z + 0.04 * k * Math.sin(turn)); o.quaternion.copy(camera.quaternion); o.rotateZ(tip); o.updateMatrix(); heads.setMatrixAt(i, one.copy(o.matrix));
  }
  // 세 주유소를 도는 길: 납작한 타원. 20대는 0.21박마다 한 대씩 늘어난다
  const RX = 1.36, RZ = 0.92, CZ = 0.1, SPIN = (2 * Math.PI) / (7 * BEAT), born = (i) => (i ? Math.round(s.swarm + ((i - 1) * 2.5 * BEAT) / 19) : s.first), stopped = (f) => Math.min(f, s.stop - 2) - 3 * Math.exp(-Math.max(0, f - s.stop + 2) / 3) * (f > s.stop - 2 ? 1 : 0) + (f > s.stop - 2 ? 3 : 0);
  function placeCars(f) {
    for (const m of parts) for (let i = 0; i < CARS; i++) m.setMatrixAt(i, hide);
    if (f > s.first - 12 && f < s.part + 6) for (let i = 0; i < 20; i++) {
      const at = born(i); if (f < at - 10) continue;
      const q = -Math.PI * 0.92 + (i / 20) * 2 * Math.PI * (i ? 1 : 0) + SPIN * (stopped(f) - s.first), a = -q, away = exit(f, s.part + 3, 13), side = Math.cos(a) >= 0 ? 1 : -1, bump = arc((f - s.stop - (i % 4)) / 7);
      const x = RX * Math.cos(a), z = CZ + RZ * Math.sin(a);
      car(i, { x: x + side * 4.5 * away, y: 3 * drop(f, at, 10) + 0.05 * bump, z, turn: -Math.atan2(-RZ * Math.cos(a), RX * Math.sin(a)), k: 0.5 * smooth((f - at + 10) / 6), up: 0.03 * smooth((f - s.stop) / 5), tip: (f > s.stop - 2 ? 0.16 * side * smooth((f - s.stop) / 6) : 0) });
    }
    // 덜 찾아보는 날: 한 대가 간판을 보지 않고 그대로 들어온다
    if (f > s.visit - 26 && f < s.home) { const u = rush(f, s.visit + 12, 38), out = exit(f, s.home - 1, 12); car(20, { x: mix(-3.8, 0.06, u) + 4 * out, z: 0.6, k: 0.84, y: 0.02 * arc((f - s.visit - 12) / 6) }); }
    for (const m of parts) m.instanceMatrix.needsUpdate = true;
  }

  // ── 동전 ── 남는 돈
  const coins = createCoins(scene, 20), c = new THREE.Object3D(); let used = 0;
  const lay = (x, y, z, { b = 0, k = 1 } = {}) => { c.position.set(x, y, z); c.rotation.set(b, 0, 0); c.scale.set(tiny(COIN * k), tiny(COIN * 1.15 * k), tiny(COIN * k)); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); };
  const START = 5, GROW = 11, R = 0.23 * COIN, TX = 0.66, TZ = 0.22;
  function placeCoins(f) {
    used = 0; const x0 = mainX(f) + TX, gone = exit(f, s.home + 1, 12);
    if (f > s.stack - 13 && f < s.home + 2) {
      for (let n = 0; n < START; n++) {
        const at = s.stack + n * 4, off = s.lose + (START - 1 - n) * 8; if (f < at - 10) continue;
        const t = n ? clamp((f - off) / 24) : 0; if (t >= 1) continue;
        const fall = clamp(t / 0.28), run = clamp((t - 0.18) / 0.82); lay(x0 + 0.34 * fall + 2.9 * run ** 1.5, t ? mix(H * (n + 0.5), R, fall ** 2) + 0.1 * arc(clamp((t - 0.28) / 0.22)) : H * (n + 0.5) + 2.8 * drop(f, at, 10), TZ + 0.45 * smooth(t / 0.2) + 14 * gone * (n ? 0 : 1), { b: (Math.PI / 2) * smooth(t / 0.2) });
      }
      for (let n = 0; n < GROW; n++) { const at = s.drop + n * BEAT; if (f < at - 9) continue; lay(x0, H * (n + 1.5) + 1.6 * drop(f, at, 9), TZ + 14 * gone); }
    }
    while (used < 20) { c.position.set(0, -5, 0); c.scale.setScalar(1e-4); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); }
    coins.done();
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 8) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeCamera(1 - 0.06 * smooth((f - s.feather) / (s.drop - s.feather)) * (f < s.drop - 0.5 ? 1 : 0));
    placeStations(f); placeCars(f); placeCoins(f);
  }

  // ── 화면 글자 ── 이름표
  const tag = (text, color = '#6e6e73') => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:${color};opacity:0;`; el.textContent = text; document.body.append(el); return el; };
  const price = tag('기름값'), left = tag('남는 돈', '#d9482c'), lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  function pin(el, x, y, z, opacity) {
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set(x, y, z).project(lens);
    el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = opacity;
  }
  let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    const during = (a, b, long = 6) => smooth((f - a + long / 2) / long) * (1 - smooth((f - b + long) / long)), on = during(s.come + 10, s.rivals - 6) + during(s.part + 8, s.home - 8);
    pin(price, spot.x - 0.62, -0.17, 0.3, on); pin(left, spot.x + TX, -0.17, 0.3, on);
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], BIG = [94, -14], PLACE = { 0: BIG, 1: [94, 108], 10: [128, 30] };
    for (const [a, b] of [[3, 4], [5, 6], [7, 8], [12, 13], [14, 15]]) { PLACE[a] = TOP; PLACE[b] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
