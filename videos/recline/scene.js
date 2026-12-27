// "비행기 의자, 젖혀도 될까요?": 보는 사람은 늘 뒷자리(진한 의자)에 있다. 두 질문은 같은 화면에서 동전의 방향만 반대다.
//   첫째: 나 → 앞사람. 낮은 탑(18)이 앞사람 앞에 쌓인다. 둘째: 앞사람 → 나. 높은 탑(39)이 내 앞에 선다.
// 산호색은 무릎 앞 틈(블록)과 돈에만 쓴다. 블록은 끝까지 같은 크기다. 36박 전에는 39도 높은 탑도 보이지 않는다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.85, HOME_X = 0.82, PAID_X = 0.2;                 // 처음과 마지막의 자리
const SIZE = 1.05, YAW = 0.1;                         // 가운데 있을 때 의자의 크기, 살짝 튼 각도
const FRONT = -0.45, MINE = 0.55;                     // 앞 의자와 내 의자의 등받이 자리
const LOW = 18, HIGH = 39, FLAT = 0.44, WIDE = 0.78;  // 동전 하나 = 1달러. 두 탑의 높이는 실제 비율이다
const BLOCK = [0.2, 0.44, 0.5];                       // 무릎 앞 10cm
const FAR_AWAY = -26;

export async function createScene({ scene, camera, renderer, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;

  // ── 카메라 ──
  const FOV = 40, PITCH = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), aim = new THREE.Vector3(0, look.targetY, 0);
  function placeCamera(near = 1, orbit = 0) {
    const d = FAR * near; camera.position.set(d * Math.cos(PITCH) * Math.sin(orbit), aim.y + d * Math.sin(PITCH), d * Math.cos(PITCH) * Math.cos(orbit)); camera.lookAt(aim);
  }
  camera.fov = FOV; camera.updateProjectionMatrix(); placeCamera();
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });

  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const gone = (f, at, long = 8) => 1 - rise(f, at, long);
  const glide = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long) => 1 - (1 - clamp((f - at + long) / long)) ** 3;    // 빠르게 와서 at에 스르르 선다
  const exit = (f, at, long = 10) => clamp((f - at + long) / long) ** 2;         // 점점 빠르게 떠나 at에 사라진다
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const tiny = (k) => Math.max(k, 1e-4);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));

  // ── 의자 ── 왼쪽을 보고 앉는다. 원점은 등받이 아래 바닥
  function createSeat(parent, color, light, x) {
    const g = new THREE.Group(), back = new THREE.Group(), cloth = plastic(color, { roughness: 0.6, clearcoat: 0.15 }), pale = plastic(light, { roughness: 0.65, clearcoat: 0.1 }), dark = matte('#59616c', { roughness: 0.6 });
    parent.add(g); g.position.x = x; g.add(back); back.position.set(0, 0.42, 0);
    put(g, box(0.56, 0.15, 0.62, 0.06), cloth, -0.23, 0.42, 0);
    put(g, box(0.07, 0.36, 0.44, 0.02), dark, -0.06, 0.18, 0); put(g, box(0.07, 0.36, 0.44, 0.02), dark, -0.38, 0.18, 0);
    put(back, box(0.14, 0.86, 0.62, 0.06), cloth, 0, 0.42, 0); put(back, box(0.13, 0.2, 0.46, 0.05), pale, -0.035, 0.7, 0);
    for (const z of [-0.33, 0.33]) put(g, box(0.4, 0.05, 0.07, 0.022), dark, -0.2, 0.68, z);
    return { g, back };
  }
  const pair = new THREE.Group(); scene.add(pair); pair.rotation.y = YAW;
  const front = createSeat(pair, '#a9b5c2', '#e6eaef', FRONT), mine = createSeat(pair, '#4f6a8c', '#dfe6ee', MINE);
  const tray = put(pair, box(0.44, 0.03, 0.46, 0.012), plastic('#dfe3e8'), 0, 0.68, 0);
  const own = new THREE.Group(); scene.add(own); const ownSeat = createSeat(own, '#4f6a8c', '#dfe6ee', 0.2); own.rotation.y = YAW;

  function createCup(parent) {
    const g = new THREE.Group(); parent.add(g);
    const wall = [[0, 0], [0.042, 0], [0.05, 0.008], [0.066, 0.14], [0.06, 0.143], [0.046, 0.02], [0, 0.018]].map(([r, y]) => new THREE.Vector2(r, y));
    put(g, new THREE.LatheGeometry(wall, 48), plastic('#86a596', { side: THREE.DoubleSide })); const tea = put(g, new THREE.CylinderGeometry(0.058, 0.055, 0.004, 40), matte('#6b4a35', { roughness: 0.3 }), 0, 0.112, 0); tea.castShadow = false;
    const ear = put(g, new THREE.TorusGeometry(0.034, 0.009, 14, 32), plastic('#86a596'), 0.078, 0.078, 0); ear.scale.y = 1.15;
    return g;
  }
  const cup = createCup(pair);

  // 등받이가 뒤로 넘어간 각도
  function lean(f) {
    const w = f > N / 2 ? f - N : f;
    let a = 0.15 * rise(w, 0, 5) + 0.14 * rise(w, 2 * BEAT, 4) - 0.29 * rise(w, s.leave, 5); if (w > s.leave + 1 || w < -8) a = 0;
    a += 0.1 * rise(f, s.ask2, 4) * gone(f, s.same - BEAT, 8);                  // "그럼 젖힐게요": 덜컥 기울다 멈춘다
    a += 0.2 * smooth((f - s.tilt) / 26) * gone(f, s.stop, 4);
    const kick = jelly(w, 0.03) + jelly(w - 2 * BEAT, 0.04) + jelly(w - s.leave, -0.04) + jelly(f - s.ask2, 0.03) + jelly(f - s.stop, -0.05);
    return a + kick;
  }
  // 의자 둘이 있는 자리
  function pairAt(f) {
    const w = f > N / 2 ? f - N : f;
    if (f < s.compare + 2) { const c = glide((f - s.leave + 5) / 14); return { x: mix(HOME_X, 0, c), z: FAR_AWAY * exit(f, s.compare + 1), k: mix(0.86, SIZE, c) }; }
    if (f > s.seats - 14 && f < s.home) return { x: 0, z: FAR_AWAY * (1 - rush(f, s.seats, 13) + exit(f, s.home)), k: SIZE };
    if (f > s.again - 13) return { x: HOME_X, z: FAR_AWAY * (1 - rush(f, s.again, 13)), k: 0.86 };
    return { x: 0, z: 0, k: 0 };
  }
  function placeSeats(f) {
    const p = pairAt(f), a = lean(f); pair.visible = p.k > 0; pair.position.set(p.x, 0, p.z); pair.scale.setScalar(tiny(p.k));
    front.back.rotation.z = -a; mine.back.rotation.z = -0.02;
    const w = f > N / 2 ? f - N : f, shove = Math.sin(Math.max(a, 0)) * 0.26; tray.position.x = FRONT + 0.29 + shove;
    cup.position.set(FRONT + 0.4 + shove + 0.2 * Math.max(a, 0), 0.695, 0.06); cup.rotation.z = jelly(w - 1, -0.22) + jelly(w - 2 * BEAT - 1, -0.3);
    const come = rush(f, s.home + BEAT, 13), off = clamp((f - s.sell) / 13); own.visible = f > s.home + BEAT - 13 && off < 1;   // 나무늘보의 의자. 팔려서 쓱 빠져나간다
    own.position.set(HOME_X + 0.15 + 5.2 * off ** 2, 0, FAR_AWAY * (1 - come) + 2.5 * off ** 2); own.scale.setScalar(0.95); ownSeat.back.rotation.z = -0.02 + 0.12 * arc(off);
  }

  // ── 무릎 앞 10cm ──
  const block = put(scene, box(...BLOCK, 0.045), plastic('#f0654a', { roughness: 0.3 }));
  const spot = new THREE.Vector3(FRONT + 0.2, 0.96, 0), at = new THREE.Vector3();
  const SLAB = { w: 1.6, h: 0.78, notch: 0.54, deep: 0.46 };
  function placeBlock(f) {
    block.visible = false; block.rotation.set(0, YAW, 0);
    const show = (x, y, z, k, q = 0) => { block.visible = k > 0.01; block.position.set(x, y, z); squash(block, q, k); };
    if ((f > s.leave - 2 && f < s.compare + 2) || (f > s.stop - 12 && f < s.home)) {
      const p = pairAt(f), early = f < s.compare + 2, out = arc((f - s.out + 6) / 20), again = glide((f - s.same + 7) / 15), fall = early ? 0 : 1 - clamp((f - s.stop + 11) / 11) ** 2;
      const squeeze = early ? clamp(lean(f) / 0.14) * 0.16 : 0;                 // 기울어 오는 만큼 납작해진다
      at.copy(spot).applyAxisAngle(new THREE.Vector3(0, 1, 0), YAW).multiplyScalar(p.k); at.x += p.x; at.z += p.z;
      block.rotation.y = YAW + (early ? Math.PI * 2 * again : 0);
      show(at.x, at.y + 0.42 * out + 3.4 * fall + 0.42 * arc((f - s.same + 7) / 15), at.z + 0.9 * out + 1.0 * arc((f - s.same + 7) / 15), p.k * (early ? rise(f, s.out, 8) : 1), jelly(f - s.stop, 0.16)); block.scale.x *= 1 - squeeze;
    } else if (f > s.slab - 13 && f < s.pull + 18) {                            // 살 때: 톡 얹힌다. 내 것이 되어 스며든다. 팔 때: 뽑혀 나간다
      const drop = clamp((f - s.slab + 12) / 12) ** 2, sink = glide((f - s.sink + 6) / 13), u = clamp((f - s.pull) / 17), tug = 0.05 * smooth((f - s.pull + 6) / 6);
      block.rotation.set(0, Math.PI / 2, 0.5 * u); show(1.1 * u ** 2, SLAB.h + BLOCK[1] / 2 * SIZE + 3.6 * (1 - drop) - SLAB.deep * sink + tug + 2.4 * u ** 1.3, 0.12 + 8 * u ** 2, u < 1 ? SIZE : 0, jelly(f - s.slab, 0.14) - 0.12 * arc(u));
    }
  }

  // ── 판 ── 얹힐 땐 평평하고, 뽑히면 그 자리가 빈다
  const slab = new THREE.Group(), grey = plastic('#cfd7e0', { roughness: 0.55, clearcoat: 0.2 }); scene.add(slab);
  const shape = new THREE.Shape(), hw = SLAB.w / 2, hn = SLAB.notch / 2, base = SLAB.h - SLAB.deep;
  [[-hw, 0], [hw, 0], [hw, SLAB.h], [hn, SLAB.h], [hn, base], [-hn, base], [-hn, SLAB.h], [-hw, SLAB.h]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y))); shape.closePath();
  put(slab, new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3 }), grey, 0, 0, -0.03);
  put(slab, box(SLAB.w, SLAB.h, 0.1, 0.015), grey, 0, SLAB.h / 2, -0.09); put(slab, box(SLAB.notch, SLAB.deep, 0.01, 0.002), matte('#56616e'), 0, base + SLAB.deep / 2, -0.036);
  const pit = [put(slab, new THREE.BoxGeometry(SLAB.notch, 0.006, 0.3), matte('#5f6b78'), 0, base + 0.014, 0.12), ...[-1, 1].map((n) => put(slab, new THREE.BoxGeometry(0.006, SLAB.deep - 0.02, 0.3), matte('#8a96a3'), n * (hn - 0.013), base + SLAB.deep / 2 - 0.01, 0.12))];
  const filler = put(slab, new THREE.BoxGeometry(SLAB.notch - 0.004, 1, 0.31), grey, 0, 0, 0.127);
  function placeSlab(f) {
    slab.visible = f > s.slab - 16 && f < s.cup + 24; if (!slab.visible) return;
    const sink = glide((f - s.sink + 6) / 13), fill = SLAB.deep * (1 - sink); filler.visible = fill > 0.004; filler.scale.y = tiny(fill); filler.position.y = base + fill / 2; pit.forEach((m) => { m.visible = sink > 0.02; });
    slab.position.set(0, 0, FAR_AWAY * (1 - rush(f, s.slab - 3, 13)) - 30 * clamp((f - s.cup - 8) / 14) ** 2); squash(slab, jelly(f - s.slab, 0.05) + jelly(f - s.pull, -0.14));
  }

  // ── 중고 컵 셋 ── 똑같은 컵인데 내 가격표만 커진다
  const goods = [-1, 0, 1].map((n) => {
    const g = new THREE.Group(), body = createCup(g), tag = new THREE.Group(); scene.add(g); g.add(tag); body.scale.setScalar(3.6); body.rotation.y = 0.35;
    put(tag, box(0.2, 0.27, 0.025, 0.012), plastic('#f0654a', { roughness: 0.4 }), 0, 0.135, 0); const won = put(tag, new THREE.TorusGeometry(0.045, 0.012, 14, 36), matte('#ffffff'), 0, 0.115, 0.014), hole = put(tag, new THREE.CylinderGeometry(0.014, 0.014, 0.006, 20), matte('#ffffff'), 0, 0.235, 0.012); hole.rotation.x = Math.PI / 2; won.castShadow = hole.castShadow = false;
    return { g, tag, n };
  });
  function placeGoods(f) {
    for (const { g, tag, n } of goods) {
      g.visible = f > s.cup - 1 && f < s.seats - 2; if (!g.visible) continue;
      const leave = FAR_AWAY * exit(f, s.seats - 2, 11), when = s.cups + (n ? 3 + n : 0);
      if (n) g.position.set(n * 0.92, 0, FAR_AWAY * (1 - rush(f, s.cups - 2 + n, 13)) + leave);
      else { const up = glide((f - s.cup + 1) / 12), down = clamp((f - s.cup - 15) / 9) ** 2; g.position.set(0, mix(0.34, 1.0, up) * (1 - down), 0.12 + 0.3 * up + leave); squash(g, jelly(f - s.cup - 24, 0.12), mix(0.5, 1, up)); }
      const big = n ? 0 : glide((f - s.swell + 7) / 13) * (1 - glide((f - s.calm + 7) / 13)); tag.position.set(-0.17 * (1 - big), 0.6 * big, 0.34); tag.rotation.set(-0.12, 0.1, 0.06 - 0.06 * big);
      squash(tag, jelly(f - when, 0.2) + (n ? 0 : jelly(f - s.swell - 4, 0.1)), (f < when - 4 ? 0 : rise(f, when, 4)) * (1 + 2 * big));
    }
  }

  // ── 동전 ── 하나가 1달러
  const coins = createCoins(scene, 110), o = new THREE.Object3D(), H = THICK * FLAT; let used = 0;
  const flat = (x, y, z, { a = 0, turn = 0, k = 1 } = {}) => { o.position.set(x, y, z); o.rotation.set(0, turn, a); o.scale.set(tiny(WIDE * k), tiny(FLAT * k), tiny(WIDE * k)); o.updateMatrix(); coins.mesh.setMatrixAt(used++, o.matrix); };
  const SIDE = 1.22, LANE = 0.42, landAt = (n) => (n ? s.stack + (n - 1) * 4 : s.first + BEAT);   // 첫 탑: 1/4박마다 하나씩, 18박에 열여덟
  const lowCount = (f) => Array.from({ length: LOW }, (_, n) => f >= landAt(n)).filter(Boolean).length;
  const highCount = (f) => (f < s.drop ? 0 : Math.min(HIGH, Math.round(HIGH * (1 - (1 - clamp((f - s.drop + 1) / 11)) ** 2))));
  function towers(f) {                                                           // 두 탑의 자리. 40박부터 가운데로 모여 나란히 선다
    const c = glide((f - s.compare + 7) / 15), z = FAR_AWAY * exit(f, s.slab - 2, 11);
    return [{ x: mix(-SIDE, -0.45, c), z: LANE + z + 0.75 * arc((f - s.compare - 2) / 22) }, { x: mix(SIDE, 0.45, c), z: LANE + z + 0.75 * arc((f - s.taller + 3) / 22) }];
  }
  function fly(f, land, from, to, y, long = 13) {                                // 건네는 사람의 무릎에서 포물선으로 날아가 land에 닿는다
    const u = clamp((f - land + long) / long); if (u <= 0) return; if (u >= 1) return flat(to, y, LANE);
    flat(mix(from, to, u), mix(0.75, y, u) + 0.85 * arc(u), LANE + 0.35 * arc(u), { a: (to > from ? -1 : 1) * Math.PI * 2 * u, k: smooth(u * 6) });
  }
  function placeCoins(f) {
    used = 0; const t = towers(f);
    if (f > s.ask1 && f < s.slab - 2) for (let n = 0; n < LOW; n++) { const y = H * (n + 0.5); f < landAt(n) ? fly(f, landAt(n), 0.45, -SIDE, y) : flat(t[0].x, y, t[0].z); }
    if (f > s.back && f < s.slab - 2) {                                          // 둘째: 앞사람 쪽에서 내 쪽으로
      if (f < s.drop - 0.5) {
        const lift = glide((f - s.hover) / 14), still = Math.min(f, s.hush), y = H / 2 + 0.95 * lift;
        f < s.hover ? fly(f, s.back + BEAT, -0.55, SIDE, H / 2) : flat(SIDE, y, LANE, { a: Math.PI * 4 * glide((still - s.hover) / (s.hush - s.hover)) });
      } else { const up = f < s.drop + 14 ? 1 - (1 - clamp((f - s.drop + 1) / 11)) ** 2 : 1, high = Math.round(HIGH * 100 * up) / 100, stretch = 1 + jelly(f - s.drop - 9, 0.05); for (let n = 0; n < HIGH; n++) { const y = H * (n + 0.5) - H * (HIGH - high); if (y > 0) flat(t[1].x, y * stretch, t[1].z); } }
    }
    if (f > s.paid - 12 && f < s.again - 12) {                                        // 나무늘보가 받은 39달러. 의자 옆에 통째로 툭 떨어지면, 의자가 곧바로 빠진다
      const fall = 1 - clamp((f - s.paid + 11) / 11) ** 2, q = 1 - jelly(f - s.paid, 0.08), z = FAR_AWAY * exit(f, s.again - 13, 11);
      for (let n = 0; n < HIGH; n++) flat(PAID_X + 0.05 * Math.sin(n * 0.32) * jelly(f - s.paid, 1), H * (n + 0.5) * q + 5 * fall, z);
    }
    for (let i = used; i < 110; i++) coins.place(i, { x: 0, y: -5, k: 0 });
    coins.done();
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    const close = 0.16 * smooth((f - s.pull) / 40) * gone(f, s.cup + 10, 14), hold = f < s.drop - 0.5 ? 0.07 * smooth((f - s.hover) / (s.hush - s.hover)) : 0;
    placeCamera(1 - close - hold, 0.3 * smooth((f - s.slab + 4) / 50) * gone(f, s.cup + 12, 16));
    placeSeats(f); placeBlock(f); placeSlab(f); placeGoods(f); placeCoins(f);
  }

  // ── 화면 글자 ── 앞사람의 말풍선, 앞뒤 이름표, 탑의 값
  const tag = (css) => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:#6e6e73;opacity:0;${css}`; document.body.append(el); return el; };
  const bubble = tag('width:500px;height:210px;border-radius:44px;background:#eef1f5;left:360px;top:640px'), tail = document.createElement('div');
  tail.style.cssText = 'position:absolute;left:270px;top:196px;width:40px;height:40px;background:#eef1f5;transform:rotate(45deg) skew(12deg,12deg);border-radius:6px'; bubble.append(tail);
  const names = ['앞사람', '나'].map((text) => { const el = tag(''); el.textContent = text; return el; }), prices = [0, 1, 2].map(() => tag('color:#d9482c;font-size:40px')), kinds = ['살 때', '팔 때'].map((text) => { const el = tag(''); el.textContent = text; return el; });
  const lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  function pin(el, x, y, z, opacity) {
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set(x, y, z).project(lens);
    el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = opacity;
  }
  let ready = false;
  function overlay(frame) {
    const f = ((frame % N) + N) % N; update(f);                                  // 이름표가 이번 프레임의 카메라를 따르게 한다
    const during = (a, b, long = 6) => smooth((f - a + long / 2) / long) * (1 - smooth((f - b + long) / long));
    bubble.style.opacity = Math.max(during(s.ask1, s.ask2 - 4), during(s.ask2, s.compare));
    const p = pairAt(f), who = Math.max(during(s.names, s.compare - 4), during(s.seats + 6, s.home - 8)), t = towers(f), c = glide((f - s.compare + 7) / 15);
    pin(names[0], p.x + (FRONT - 0.2) * p.k, -0.2, 0.45, who); pin(names[1], p.x + (MINE - 0.2) * p.k, -0.2, 0.3, who);
    const n = lowCount(f), m = highCount(f); prices[0].textContent = `${n}달러`; prices[1].textContent = `${m}달러`; prices[2].textContent = `${HIGH}달러`;
    pin(prices[0], t[0].x - 0.12 * (1 - c), H * n + 0.2, t[0].z, during(landAt(0) + 2, s.slab - 8)); pin(prices[1], t[1].x, H * m + 0.2, t[1].z, during(s.drop + 2, s.slab - 8)); pin(prices[2], PAID_X, H * HIGH + 0.2, 0, during(s.paid + 4, s.again - 22));
    pin(kinds[0], t[0].x, -0.2, t[0].z, c * during(s.compare + 2, s.slab - 8)); pin(kinds[1], t[1].x, -0.2, t[1].z, during(s.taller, s.slab - 8));
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], UP = [84, 0, 360, 602], DOWN = [84, 0, 360, 682];   // [글자 크기, 내려오는 만큼, 가로 자리, 세로 자리]
    const PLACE = { 0: [94, 0], 1: TOP, 2: UNDER, 3: UP, 4: DOWN, 6: UP, 7: DOWN, 10: [110, 0], 13: TOP, 14: UNDER, 15: TOP, 16: UNDER, 17: TOP, 18: UNDER, 19: TOP, 20: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down, x, y] = PLACE[i] ?? [84, 0]; el.style.zIndex = 2;
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${y ?? look.captionTop + down * TEXT}px`; if (x) el.style.left = `${x}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
