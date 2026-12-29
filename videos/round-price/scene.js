// "중고로 팔 때, 10만 원이라고 쓰시죠?": 똑같은 의자 둘. 왼쪽은 100,000, 오른쪽은 97,000에 내놓는다.
//   36박 전에는 두 봉투와 두 손님을 똑같이 둔다(답이 샌다). 동전 여섯과 일곱은 실제 비율이 아니다.
// 산호색은 동전과 진행자의 헤드폰에만 쓴다. 손님은 파란 모자를 쓴 까딱늘보, 파는 쪽은 모자가 없다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast, PX } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.66, FAR_AWAY = -26;
const COIN = 0.66, H = THICK * COIN * 1.15, STACK = 6;
const ROUND = '100000', ODD = ' 97000';

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  await document.fonts.load('600 100px "Pretendard"', '0123456789,');
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['side', 'push', 'look', 'hand-up', 'give', 'stand', 'hold', 'fold', 'shrug', 'walk-a'] });
  const seller = cast.actor(8), buyers = [cast.actor(6), cast.actor(6)];

  // ── 움직임 ── at은 늘 닿는 순간이다
  const glide = (f, at, long = 12) => { const c = clamp((f - at + long) / long); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;
  const drop = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const between = (f, a, b) => f > a && f < b;
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };

  // ── 의자 ── 원점은 바닥 가운데. 폭 0.66, 높이 1.12
  const teal = plastic('#2f8f8b', { roughness: 0.45 }), wood = matte('#d9bd94'), white = plastic('#fbfbfa', { roughness: 0.6 }), rim = matte('#c9ced4'), cord = matte('#9aa3ab'), blue = matte('#4d7fb0'), navy = matte('#3c6590');
  function createChair() {
    const g = group(), leg = new THREE.CylinderGeometry(0.03, 0.022, 0.5, 20);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = put(g, leg, wood, x * 0.25, 0.25, z * 0.21); m.rotation.set(z * -0.07, 0, x * 0.07); }
    put(g, box(0.66, 0.07, 0.56, 0.03), teal, 0, 0.52, 0);
    for (const x of [-0.24, 0.24]) { const m = put(g, new THREE.CylinderGeometry(0.024, 0.024, 0.42, 20), wood, x, 0.72, -0.25); m.rotation.x = -0.08; }
    const back = put(g, box(0.66, 0.34, 0.05, 0.024), teal, 0, 0.95, -0.27); back.rotation.x = -0.08;
    return g;
  }
  const chairs = [createChair(), createChair()];

  // ── 가격표 ── 숫자 한 칸씩 따로 넘어간다. 폭 1.06, 매달린 윗변 가운데가 원점이다
  const glyph = (text, color = '#1d1d1f') => { const c = document.createElement('canvas'); c.width = 128; c.height = 192; const p = c.getContext('2d'); p.fillStyle = color; p.font = '600 172px "Pretendard"'; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.fillText(text, 64, 156); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }); };
  const GLYPH = Object.fromEntries([...'0123456789 ,'].map((c) => [c, glyph(c)])), CELL = new THREE.PlaneGeometry(0.152, 0.228);
  const CX = [-0.4, -0.255, -0.105, 0.115, 0.265, 0.415].map((x) => x - 0.0075);
  function createTag() {
    const g = group(), card = group(g); put(card, box(1.08, 0.36, 0.03, 0.014), rim, 0, -0.2, -0.004); put(card, box(1.05, 0.33, 0.034, 0.013), white, 0, -0.2, 0);
    const cells = CX.map((x) => { const m = put(card, CELL, GLYPH[0], x, -0.2, 0.0185); m.castShadow = m.receiveShadow = false; m.renderOrder = 2; return m; });
    const comma = put(card, CELL, GLYPH[','], 0.003, -0.2, 0.0185); comma.castShadow = comma.receiveShadow = false; comma.renderOrder = 2;
    const tail = group(card); tail.position.set(-0.2, -0.355, 0); const tri = (w, h, d) => { const t = new THREE.Shape(); t.moveTo(-w, 0.02); t.lineTo(w, 0.02); t.lineTo(-w * 1.25, -h); t.closePath(); return new THREE.ExtrudeGeometry(t, { depth: d, bevelEnabled: false }); };
    put(tail, tri(0.105, 0.2, 0.026), rim, 0, 0, -0.018); put(tail, tri(0.085, 0.165, 0.034), white, 0, 0.004, -0.017);
    // text: 여섯 글자. tail은 말풍선 꼬리가 나온 정도. turn(i)는 0~1로 넘어가는 정도, messy(i)는 비뚤어진 정도
    return { g, card, set(text, { turn = () => 0, messy = () => 0, tail: out = 0 } = {}) {
      tail.visible = out > 0.01; tail.scale.set(1, Math.max(out, 0.01), 1);
      cells.forEach((m, i) => { m.material = GLYPH[text[i]]; m.scale.y = Math.max(0.02, Math.abs(Math.cos(turn(i) * Math.PI))); m.position.y = -0.2 + 0.05 * messy(i) * (i % 2 ? 1 : -1); m.rotation.z = 0.42 * messy(i) * (i % 2 ? 1 : -1); });
    } };
  }
  const tags = [createTag(), createTag()];
  // from에서 to로, 바뀌는 칸이 at부터 반 박마다 하나씩 넘어간다
  function turning(f, at, from, to, step = 8) {
    let n = 0; const when = [...from].map((c, i) => (c === to[i] ? null : at + step * n++));
    return { text: [...from].map((c, i) => (when[i] !== null && f >= when[i] - 3 ? to[i] : c)).join(''), turn: (i) => (when[i] === null ? 0 : clamp((f - when[i] + 6) / 6)) };
  }

  // ── 작은 가격표 여럿 ── 흥정하는 물건 천만 개
  const PRICES = ['100,000', '97,000', '50,000', '200,000', '83,000', '142,000', '300,000', '68,000'];
  const faces = PRICES.map((t) => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const p = c.getContext('2d'); p.fillStyle = '#c9ced4'; p.fillRect(0, 0, 512, 192); p.fillStyle = '#fbfbfa'; p.beginPath(); p.roundRect(7, 7, 498, 178, 16); p.fill(); p.fillStyle = '#3c434a'; p.font = '600 112px "Pretendard"'; p.textAlign = 'center'; p.fillText(t, 256, 134); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, roughness: 0.8 }); });
  const COLS = 5, ROWS = 8, minis = Array.from({ length: COLS * ROWS }, (_, i) => { const g = group(); put(g, box(0.5, 0.188, 0.02, 0.008), rim); const m = put(g, new THREE.PlaneGeometry(0.496, 0.184), faces[(i * 5 + Math.floor(i / 8)) % 8], 0, 0, 0.0112); m.castShadow = false; return g; });
  const ORDER = minis.map((_, i) => i).sort((a, b) => random(a, 2) - random(b, 2));       // 붙는 순서. 처음 넷은 반 박, 그다음은 1/4박에 둘, 넷씩
  const LAND = ORDER.map((_, n) => (n < 4 ? n * 8 : n < 20 ? 32 + Math.floor((n - 4) / 2) * 4 : 64 + Math.floor((n - 20) / 3) * 4));
  function placeMinis(f) {
    ORDER.forEach((slot, n) => {
      const g = minis[slot], at = s.many + LAND[n], on = between(f, at - 13, s.sweep + 6); g.visible = on; if (!on) return;
      const col = slot % COLS, row = Math.floor(slot / COLS), x = (col - (COLS - 1) / 2) * 0.55, y = 1.92 - row * 0.235, away = drop(f, at, 13), e = random(slot, 3) - 0.5, side = x + 0.01 > 0 ? 1 : -1, off = exit(f, s.sweep + 3 + 3 * random(slot, 9), 13);
      g.position.set(x + e * 5 * away + side * 5 * off, y + (random(slot, 4) - 0.5) * 3 * away, (n % 2 ? 6 : -14) * away + 2 * off); g.rotation.set(1.4 * away, e * 3 * away, e * 2 * away - side * 0.6 * off); size(g, 1, jelly(f - at, 0.16));
    });
  }

  // ── 봉투 ── 동전 탑을 통째로 덮는다
  const paper = matte('#e6d3b1'), fold = matte('#d3bc93');
  const FLAP = new THREE.Shape(); FLAP.moveTo(-0.29, 0.462); FLAP.lineTo(0.29, 0.462); FLAP.quadraticCurveTo(0.03, 0.2, 0, 0.2); FLAP.quadraticCurveTo(-0.03, 0.2, -0.29, 0.462);
  const envelopes = [0, 1].map(() => {
    const g = group(); put(g, box(0.62, 0.48, 0.34, 0.02), paper, 0, 0.24, 0); const flap = put(g, new THREE.ExtrudeGeometry(FLAP, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2 }), fold, 0, 0, 0.168); flap.castShadow = false; const seal = put(g, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 28).rotateX(Math.PI / 2), white, 0, 0.235, 0.188); seal.castShadow = false;
    return g;
  });

  // ── 달력 ──
  const sheet = (() => { const c = document.createElement('canvas'); c.width = c.height = 420; const p = c.getContext('2d'); p.fillStyle = '#fbfbfa'; p.fillRect(0, 0, 420, 420); p.fillStyle = '#8fb9d6'; p.fillRect(0, 0, 420, 90); p.fillStyle = '#c3cbd3'; for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { p.beginPath(); p.roundRect(38 + k * 60, 122 + r * 70, 42, 42, 8); p.fill(); } const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide }); })();
  const calendar = group(), PAGE = new THREE.PlaneGeometry(0.42, 0.42); put(calendar, box(0.46, 0.47, 0.06, 0.014), wood, 0, 0.235, -0.035); put(calendar, PAGE, sheet, 0, 0.225, 0.002).castShadow = false; put(calendar, box(0.3, 0.03, 0.09, 0.01), cord, 0, 0.455, -0.02);
  const TEARS = [s.wait, s.wait + 8, s.wait + 16, s.sold + BEAT, s.sold + 2 * BEAT, s.sold + 3 * BEAT], loose = TEARS.map(() => put(scene, PAGE, sheet));
  function placeCalendar(f) {
    const on = between(f, s.wait - 13, s.high + 2), x = 0, z = 0.72 + FAR_AWAY * (1 - rush(f, s.wait - 1)) + FAR_AWAY * exit(f, s.high, 11);
    size(calendar, on ? 0.86 : 0, TEARS.reduce((q, at) => q + jelly(f - at, 0.07), 0)); calendar.position.set(x, 0, z);
    loose.forEach((m, i) => { const u = (f - TEARS[i]) / 22, e = i % 2 ? 1 : -1; m.visible = u > 0 && u < 1; if (!m.visible) return; m.position.set(e * (0.25 * u + 0.8 * u ** 3), 0.2 + 0.35 * arc(u * 0.8) - 0.6 * u ** 2, 0.78 + 2.6 * u ** 2); m.rotation.set(-0.8 * u - 0.5 * Math.sin(u * 7), 0.4 * Math.sin(u * 6) * e, -e * 0.9 * u); m.scale.setScalar(0.86 * (1 - 0.7 * smooth((u - 0.7) / 0.3))); });
  }

  // ── 자리 ──
  const HOME = 0.52, PAIR = 0.52, PK = 0.8, BX = 1.2, BK = 0.56;   // 첫 장면의 의자, 나란히 선 의자와 크기, 손님
  const ZP = 0.72;                                                   // 봉투와 동전 탑이 놓이는 앞자리
  const zoom = (f, inAt, outAt) => FAR_AWAY * (1 - rush(f, inAt)) + FAR_AWAY * exit(f, outAt, 12);

  const pop = (f, at) => { const c = clamp((f - at + 5) / 9) - 1; return f < at - 5 ? 0 : 1 + 2.4 * c ** 3 + 1.4 * c ** 2; };

  // 기다리는 동안 한 번씩 튀는 자리: at에 닿는다
  const hop = (f, beat, high) => high * arc((f - beat * BEAT + 9) / 9), nudge = (f, beat, power) => jelly(f - beat * BEAT, power);

  // 의자와 가격표. 두 벌 모두 { x, y, z, k, q }로 답한다
  const lift = (f) => clamp((f - s.sold + 5) / 12), LEFT = (f) => 3.2 * exit(f, s.sold + 3 * BEAT + 4, 40);
  function placeChairs(f, w) {
    const seat = [null, null], sign = [{ text: ROUND }, { text: ROUND }], extra = [{ swing: 0, spin: 0 }, { swing: 0, spin: 0 }];
    // 첫 장면 → 가운데 → 왼쪽
    if (w < s.many + 2 && w > s.home - N - 14) {
      const a = glide(w, s.leave + 5, 13), b = rush(w, s.come + 1, 12), c = glide(w, s.lose + 2, 13); let x = mix(HOME, 0, a), k = mix(1, 1.32, a);
      x = mix(x, -0.7, b); k = mix(k, 1.08, b); x = mix(x, -1.02, c); k = mix(k, 0.8, c);
      seat[0] = { x, y: 0, z: FAR_AWAY * (1 - rush(w, s.home - N)) + FAR_AWAY * exit(w, s.many - 1, 12), k, q: jelly(w - s.leave - 5, 0.05) + jelly(w - s.come - 1, 0.04) + jelly(w - s.home + N, 0.08) };
      const back = turning(w, s.again - N, ODD, ROUND); sign[0] = w < 0 ? back : { text: ROUND };
      if (between(w, s.leave, s.snap + 2.5 * BEAT)) { const at = [0, 1, 2, 3, 4, 5].map((i) => s.snap + (i - 1) * 8), m = smooth((w - s.leave - 1) / 7); sign[0].messy = (i) => m * (i ? 1 - smooth((w - at[i] + 4) / 4) : 0); extra[0].swing = [1, 2, 3, 4, 5].reduce((q, i) => q + jelly(w - at[i], 0.035), 0); }
      extra[0].spin = 2 * Math.PI * glide(w, s.spin + 2, 14) * (w < s.spin + 8 ? 1 : 0); extra[0].swing += jelly(w - s.spin - 2, 0.08) + jelly(w, 0.05);
    }
    // 오른쪽 의자가 오고, 값이 바뀌고, 동전 셋이 빠진다
    if (between(f, s.come - 13, s.many + 2)) {
      const c = glide(f, s.lose + 2, 13); seat[1] = { x: mix(0.7, 0, c), y: hop(f, 12, 0.07) + hop(f, 13, 0.07), z: zoom(f, s.come, s.many - 1), k: mix(1.08, 0.95, c), q: jelly(f - s.come, 0.12) };
      sign[1] = turning(f, s.flip, ROUND, ODD); extra[1].swing = [0, 1, 2].reduce((q, i) => q + jelly(f - s.flip - 8 * i, 0.05) + jelly(f - s.lose - i * BEAT, 0.09), 0) + nudge(f, 12, 0.1) + nudge(f, 13, -0.1);
    }
    // 나란히: 묻고, 연다. 오른쪽은 46박에 물러나고 왼쪽만 가운데로 온다
    if (between(f, s.ask - 14, s.wait - 6)) {
      const near = glide(f, s.why, 13), p = [glide(f, s.push1, 9), glide(f, s.push2, 9), rush(f, s.quick, 9)], left = glide(f, s.seller, 12);
      seat[0] = { x: mix(mix(-PAIR, 0, near), 0.44, left) + 0.02 * p[2], y: hop(f, 55, 0.09) + hop(f, 56, 0.09), z: FAR_AWAY * (1 - rush(f, s.ask - 1)) + 0.35 * (p[0] + p[1] + p[2]) + FAR_AWAY * exit(f, s.wait - 7, 9), k: mix(PK, 1.05, near) + 0.12 * p[0] + 0.12 * p[1] + 0.26 * p[2], q: jelly(f - s.push1, 0.05) + jelly(f - s.push2, 0.05) + jelly(f - s.quick, 0.1) + nudge(f, 55, 0.07) + nudge(f, 56, 0.07) };
      extra[0].swing = jelly(f - s.push1, 0.12) + jelly(f - s.push2, 0.12) + jelly(f - s.quick, 0.2) + jelly(f - s.why, 0.08) + nudge(f, 55, -0.12) + nudge(f, 56, 0.12);
      extra[1].swing = nudge(f, 38, 0.1);
      sign[0].tail = pop(f, s.quick);
      if (f < s.why + 3) seat[1] = { x: PAIR, y: 0, z: zoom(f, s.ask - 1, s.why + 1), k: PK, q: 0 }; sign[1] = { text: ODD };
    }
    // 팔린다: 왼쪽 의자는 손님이 들고 나가고, 가격표만 남는다
    let bare = null;
    if (between(f, s.wait - 14, s.home)) {
      const z = FAR_AWAY * (1 - rush(f, s.wait - 1)), u = lift(f), gone = LEFT(f), m = glide(f, s.merge, 12), out = FAR_AWAY * exit(f, s.home - 1, 12), y = 0.2 + PK * 1.03;
      if (gone < 3.1) seat[0] = { x: mix(-PAIR, -BX, smooth(u)) - gone, y: 0.05 * smooth(u) + 0.35 * arc(u), z: mix(z, 0.32, u), k: mix(PK, 0.44, u), q: 0 };
      if (f < s.merge + 3) seat[1] = { x: PAIR, y: 0, z: z + FAR_AWAY * exit(f, s.merge + 1, 12), k: PK, q: 0 };
      const fall = clamp((f - s.sold - 4) / 12) ** 2, stand = mix(PK * 1.0, 0.31 * PK, fall); bare = [{ x: mix(-PAIR, 0, m), y: mix(stand, 1.2, m), z: z + mix(0.1, 0.35, fall) + out + 0.05 * m, k: mix(PK, 1.8, m) }, f > s.merge - 12 && f < s.merge + 2 ? { x: mix(PAIR, 0, m), y: mix(PK * 1.0, 1.2, m), z: 0.1, k: mix(PK, 1.8, m) } : null];
      sign[1] = { text: ODD }; const t1 = turning(f, s.face, ROUND, ODD, 4), t2 = turning(f, s.face + BEAT, ODD, ROUND, 4); sign[0] = f < s.face + 12 ? t1 : t2;
      extra[0].swing = jelly(f - s.sold - BEAT, 0.12) + jelly(f - s.merge, 0.1) + jelly(f - s.face, 0.06); sign[0].tail = pop(f, s.merge + 1.5 * BEAT);
      if (f > s.home - 13 && seat[0]) bare[1] = { ...seat[0], y: seat[0].k * 1.0, z: seat[0].z + 0.1 };   // 첫 장면의 의자가 제 가격표를 달고 들어온다
    }
    chairs.forEach((g, i) => { const p = seat[i]; size(g, p ? p.k : 0, p?.q ?? 0); if (!p) return; g.position.set(p.x, p.y, p.z); g.rotation.y = i ? -0.32 : 0.32; if (f < s.leave + 40 || f > s.home - 14) g.rotation.y = i ? -0.32 : mix(-0.32, 0.32, glide(w, s.leave + 5, 13)); });
    tags.forEach(({ g, set }, i) => {
      const p = bare ? bare[i] ?? (i && seat[1] ? { ...seat[1], y: PK * 1.0, z: seat[1].z + 0.1 } : null) : seat[i] && { ...seat[i], y: seat[i].y + seat[i].k * 1.0, z: seat[i].z + 0.1 };
      size(g, p ? p.k : 0); if (!p) return; g.position.set(p.x, p.y + 0.08 * p.k, p.z); g.rotation.set(extra[i].swing * 1.6, extra[i].spin, extra[i].swing); set(sign[i].text, sign[i]);
    });
  }

  // ── 봉투와 동전 ──
  function placeEnvelopes(f) {
    envelopes.forEach((g, i) => {
      const e = i ? 1 : -1, at = s.drop + i * BEAT, u = clamp((f - at + 10) / 10), v = clamp((f - s.open + 1) / 12), on = between(f, s.ask - 12 + i * BEAT, s.open + 11), wob = between(f, s.shake, s.hush) ? 0.09 * Math.sin((f - s.shake) * 1.2) * Math.exp(-((f - s.shake) % BEAT) / 5) : 0;
      size(g, on ? mix(0.55, 1, smooth(u)) : 0, jelly(f - at, 0.12)); const hx = e * (BX - 0.42) + e * 2.4 * (1 - rush(f, s.ask + i * BEAT, 13));
      g.position.set(mix(hx, e * PAIR, smooth(u)) + e * 0.9 * v ** 2, mix(0.42, 0, u ** 2) + 0.3 * arc(u) + 2.6 * v ** 1.5, mix(0.3, ZP, u) + 5 * v ** 2); g.rotation.set(-0.9 * v, 0, wob * e - e * 0.8 * v);
    });
  }
  const coins = createCoins(scene, 40), c = new THREE.Object3D(); let used = 0;
  const lay = (x, y, z, { stand = 0, turn = 0, tip = 0, k = 1 } = {}) => { c.position.set(x, y, z); c.rotation.set(stand * Math.PI / 2, turn, tip, 'YZX'); c.scale.set(COIN * k, COIN * 1.15 * k, COIN * k); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); };
  const R = 0.23 * COIN;
  function placeCoins(f) {
    used = 0;
    for (let i = 0; i < 3; i++) {                        // 3천 원: 가격표에서 떨어져 굴러 나간다
      const at = s.lose + i * BEAT, u = clamp((f - at + 9) / 9), v = clamp((f - at) / 40); if (!between(f, at - 9, at + 40)) continue;
      const x0 = 0.32, dist = 2.6 * v ** 1.25; lay(x0 + dist, mix(0.72, R, u ** 2) + 0.16 * arc((f - at) / 9), 0.62 + 1.1 * v ** 2, { stand: 1, turn: -0.35, tip: -dist / R });
    }
    if (between(f, s.open - 1, s.why + 4)) {
      const gone = clamp((f - s.count) / 8);             // 반 박에 한 쌍씩 맨 아래에서 빠진다
      [-1, 1].forEach((e, side) => { for (let n = 0; n < STACK; n++) {
        const at = s.count + n * 8, v = clamp((f - at) / 12); if (v >= 1) continue; const sunk = Array.from({ length: n }, (_, j) => smooth((f - s.count - j * 8 - 1) / 5)).reduce((a, b) => a + b, 0);
        lay(e * PAIR + e * 2.2 * v ** 1.8, H * (n - sunk + 0.5) * (1 - jelly(f - s.open, 0.14)) + 0.25 * arc(v), ZP + 2.2 * v ** 2, { stand: smooth(v * 3), turn: 5 * v });
      } });
      const fall = Array.from({ length: STACK }, (_, j) => smooth((f - s.count - j * 8 - 1) / 5)).reduce((a, b) => a + b, 0), m = glide(f, s.one, 13), past = exit(f, s.why + 3, 12);
      if (f > s.extra - 11) lay(mix(PAIR, 0, m) + 1.4 * past, mix(H * (STACK - fall + 0.5) + 1.8 * drop(f, s.extra, 11), 0.45, m) + 0.06 * arc((f - s.extra) / 8) + hop(f, 38, 0.3) + hop(f, 39, 0.3) + 0.5 * past, mix(ZP, 1.6, m) + 9 * past, { stand: m, turn: 0.35 * m + 2 * Math.PI * (m + glide(f, 45 * BEAT, 14)), k: 1 + 0.9 * m });
    }
    [[1, s.high, STACK + 1], [-1, s.fast, STACK]].forEach(([e, at, count]) => {   // 비싸게(높은 탑), 빨리(낮은 탑)
      if (!between(f, at - 14, s.merge + 3)) return; for (let n = 0; n < count; n++) { const land = at - (count - 1 - n) * 1.2; lay(e > 0 ? PAIR : -BX, H * (n + 0.5) * (1 - jelly(f - at, 0.1)) + 2.2 * drop(f, land, 9) + (n === count - 1 ? hop(f, e > 0 ? 67 : 66.5, 0.26) : 0), ZP + FAR_AWAY * exit(f, s.merge + 2, 12)); }
    });
    while (used < 40) { c.position.set(0, -5, 0); c.scale.setScalar(1e-4); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); } coins.done();
  }

  // ── 손님(파란 모자) ──
  const hats = buyers.map((a) => { const g = group(a.body), dome = put(g, new THREE.SphereGeometry(0.375, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), blue); dome.scale.set(0.98, 0.66, 0.5); const brim = put(g, new THREE.SphereGeometry(0.29, 40, 20), navy, 0, -0.012, 0.24); brim.scale.set(1, 0.12, 0.85); brim.rotation.x = 0.28; const [x, y] = a.at(505, 238); g.position.set(x, y, 0.02); return g; });
  const HAT = { 'hand-up': [498, 0], give: [505, 0.1], side: [520, 0.35], 'walk-a': [505, 0.35], hold: [505, 0], stand: [505, 0] };
  const step = (f, from) => Math.floor((Math.round(f) - from) / 8) % 2;
  function placeBuyers(f, w) {
    const P = [{ pose: 'stand', scale: 0 }, { pose: 'stand', scale: 0 }];
    if (w < s.leave + 3 && w > s.again - N - 14) P[1] = { pose: 'hand-up', x: 1.4, z: -0.1 + FAR_AWAY * (1 - rush(w, s.again - N)) + FAR_AWAY * exit(w, s.leave + 1, 12), scale: 0.66, squash: jelly(w - s.again + N, 0.09) + jelly(w - BEAT, 0.05), bends: [{ x: 720, y: 190, r: 120, dx: 26 * Math.sin((w / BEAT) * Math.PI * 2) * (w > 0 ? 1 - smooth((w - 28) / 6) : 0) }] };
    if (between(f, s.ask - 14, s.why + 4)) [0, 1].forEach((i) => {
      const e = i ? 1 : -1, at = s.ask + i * BEAT, u = rush(f, at, 13), out = exit(f, s.why + 2, 12), let0 = s.drop + i * BEAT - 8; if (f < at - 13) return;
      P[i] = { pose: Math.round(f) >= let0 + 8 ? 'stand' : 'give', x: e * (BX + 2.4 * (1 - u)) + e * 2.6 * out, y: 0.05 * Math.abs(Math.sin(u * 9)) * (1 - u), scale: BK, flip: !!i, squash: jelly(f - at, 0.09) + jelly(f - s.open, 0.05) + jelly(f - let0 - 8, 0.04), head: Math.round(f) >= s.extra ? (i ? 0 : 18) * smooth((f - s.extra) / 6) : 0 };
    });
    if (between(f, s.wait - 14, s.sold + 3 * BEAT + 6)) { const go = LEFT(f), walk = f > s.sold + 14; P[0] = { pose: Math.round(f) < s.sold - 2 ? 'give' : 'hold', x: -BX - 2.4 * (1 - rush(f, s.wait)) - go, scale: BK, squash: jelly(f - s.wait, 0.08) + jelly(f - s.sold - 6, 0.09), y: walk ? 0.04 * Math.abs(Math.sin(((f - s.sold) / 8) * Math.PI)) : 0 }; }
    buyers.forEach((a, i) => { a.place(P[i]); const [px, yaw] = HAT[P[i].pose]; hats[i].position.x = (px - 512) * PX + ((P[i].head ?? 0) * PX); hats[i].rotation.y = yaw; });
  }

  // ── 파는 까딱늘보 ──
  function placeSeller(f) {
    const F = Math.round(f); let p = { pose: 'stand', scale: 0 };
    if (between(f, s.lose - 12, s.many + 2)) p = { pose: F >= s.glance - 6 ? 'look' : 'side', flip: F < s.glance - 6, x: 0.98 + 2.4 * (1 - rush(f, s.lose + 4, 14)), z: FAR_AWAY * exit(f, s.many, 12), scale: 0.74, squash: jelly(f - s.lose - 4, 0.08) + jelly(f - s.glance + 6, 0.07), head: F >= s.glance - 6 ? 16 * smooth((f - s.glance) / 5) : 0 };
    if (between(f, s.seller - 12, s.wait - 6)) { const q = [glide(f, s.push1, 9), glide(f, s.push2, 9), rush(f, s.quick, 9)], z = q[0] + q[1] + q[2]; p = { pose: F < s.seller + 8 ? 'side' : 'push', x: mix(-2.8, -0.72, rush(f, s.seller, 13)) - 0.09 * z, z: 0.2 + 0.3 * z + FAR_AWAY * exit(f, s.wait - 7, 9), scale: 0.8 + 0.07 * z, squash: jelly(f - s.seller, 0.08) + jelly(f - s.push1, 0.06) + jelly(f - s.push2, 0.06) + jelly(f - s.quick, 0.1), lean: -0.05 * (arc((f - s.push1 + 9) / 14) + arc((f - s.push2 + 9) / 14) + arc((f - s.quick + 9) / 16)) }; }
    if (between(f, s.wait - 14, s.merge + 3)) p = { pose: 'fold', x: BX + 0.02 + 2.4 * (1 - rush(f, s.wait)), z: FAR_AWAY * exit(f, s.merge + 1, 12), scale: BK, squash: jelly(f - s.wait, 0.08) + jelly(f - s.high, 0.06), head: -22 * (smooth((f - s.sold - BEAT + 4) / 5) - smooth((f - s.sold - 3 * BEAT + 4) / 5)) };
    if (between(f, s.home + 12, s.off + 3)) p = { pose: F < s.shrug - 1 ? 'stand' : 'shrug', x: 1.34 + 2 * (1 - rush(f, s.home + 2 * BEAT, 14)), z: -0.1 + FAR_AWAY * exit(f, s.off + 1, 12), scale: 0.66, squash: jelly(f - s.home - 2 * BEAT, 0.07) + jelly(f - s.shrug, 0.1) };
    seller.place(p);
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= N / 2 && f >= s.home - 14 ? f - N : f, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 8) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeChairs(f, w); placeMinis(f); placeEnvelopes(f); placeCoins(f); placeCalendar(f); placeBuyers(f, w); placeSeller(f);
  }

  // ── 화면 글자 ──
  let ready = false;
  function overlay(frameNo) {
    update(frameNo);
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], PLACE = { 0: [94, -14], 1: [94, 108], 2: [84, 30], 11: [128, 30], 14: [94, 30], 17: [112, 30] };
    for (const a of [3, 5, 7, 9, 12, 15, 18, 20, 22, 24]) { PLACE[a] = TOP; PLACE[a + 1] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
