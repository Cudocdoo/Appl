// "허리케인이 오던 날, 테슬라가 갑자기 더 멀리 갔대요": 벽인 줄 알았던 배터리 끝이 문이었다.
//   36박 전에는 자물쇠, 열쇠, 다섯째 칸을 보여주지 않는다(답이 샌다). 배터리 한 칸은 15kWh, 넷(60)과 다섯(75)은 실제 비율이다.
//   54박부터는 배터리가 아니라 자율주행 보조 기능(운전대) 이야기다. 돈을 낸 달에만 자물쇠가 열리고 운전대가 저절로 돈다.
// 산호색은 열쇠와 동전, 나무늘보의 헤드폰에만 쓴다. 운전자도 까딱늘보다(헤드폰 없음). 차는 실제 차를 닮지 않은 장난감이다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4, SLOTH_X = -0.95, FAR_AWAY = -26;

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const driver = (await createCast({ scene, camera, names: ['phone', 'give'] })).actor(8);

  // ── 움직임의 도구 ──
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;   // 빠르게 와서 at에 스르르 선다
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;             // 점점 빠르게 떠나 at에 사라진다
  const drop = (f, at, long = 10) => 1 - clamp((f - at + long) / long) ** 2;         // 1에서 0으로 떨어져 at에 닿는다
  const glide = (f, at, long = 12) => smooth((f - at + long) / long);                // at에 도착
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const over = (t) => { const c = clamp(t) - 1; return 1 + 2.4 * c ** 3 + 1.4 * c ** 2; };
  const pop = (f, from, to = 1e9) => over((f - from + 5) / 9) * (1 - clamp((f - to + 6) / 6) ** 2);
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };

  // ── 재질 ──
  const paint = plastic('#8fbfdc', { roughness: 0.35 }), glass = plastic('#d6e6ef', { roughness: 0.15 }), dark = plastic('#2f353b', { roughness: 0.5 }), steel = plastic('#aeb8c1', { roughness: 0.4, metalness: 0.2 }), navy = plastic('#33465c', { roughness: 0.45 });
  const casing = plastic('#c3cbd2', { roughness: 0.5 }), deep = matte('#8c969f'), white = plastic('#f1f3f5', { roughness: 0.5 }), coral = plastic('#f0654a', { roughness: 0.38 }), cloudy = matte('#aab4bd'), rainy = matte('#9db7c8'), dotted = matte('#94a3af');
  const cell = () => plastic('#8ccf6a', { roughness: 0.35, emissive: '#5fae3c', emissiveIntensity: 0.25 });

  // ── 차 ── 지붕 없는 장난감. 오른쪽을 본다
  const face = await new THREE.TextureLoader().loadAsync('/videos/gas/img/head.png'); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8;
  const headMat = new THREE.MeshBasicMaterial({ map: face, alphaTest: 0.5, alphaToCoverage: true, toneMapped: false });
  function createCar(color) {
    const g = group(), body = group(g), mat = color ? plastic(color, { roughness: 0.35 }) : paint;
    put(body, box(0.62, 0.17, 0.32, 0.07), mat, 0, 0.15, 0); put(body, box(0.3, 0.03, 0.24, 0.012), dark, -0.04, 0.235, 0);
    put(body, box(0.03, 0.13, 0.27, 0.012), glass, 0.16, 0.28, 0).rotation.z = 0.35; put(body, box(0.02, 0.045, 0.22, 0.008), white, 0.305, 0.17, 0);
    const wheels = []; for (const x of [-0.18, 0.18]) for (const z of [-0.15, 0.15]) { const w = group(g); w.position.set(x, 0.065, z); put(w, new THREE.CylinderGeometry(0.065, 0.065, 0.05, 28).rotateX(Math.PI / 2), dark); put(w, box(0.055, 0.016, 0.054, 0.006), steel); wheels.push(w); }
    const head = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * (426 / 370), 0.3), headMat); body.add(head);
    // lean: 앞뒤로 쏠리는 각도, rider: 운전자가 타고 있는 정도
    return { g, set({ x, y = 0, z = 0, k = 1, q = 0, lean = 0, rider = 1 }) { size(g, k, q); g.position.set(x, y, z); body.rotation.z = lean; wheels.forEach((w) => { w.rotation.z = -x / (0.065 * Math.max(k, 0.1)); }); head.visible = rider > 0.02; head.position.set(-0.04, 0.375 - 0.12 * (1 - rider), 0.02); head.scale.setScalar(Math.max(rider, 1e-3)); head.quaternion.copy(camera.quaternion); } };
  }
  const car = createCar(), others = [createCar('#dfe4e8'), createCar('#a9b9c6')];

  // ── 먹구름 ── 작고 순하다
  const cloud = group(), blobs = [[-0.3, 0, 0.17], [-0.08, 0.09, 0.24], [0.18, 0.05, 0.2], [0.36, -0.02, 0.13], [0.03, -0.05, 0.18]].map(([x, y, r], i) => put(cloud, new THREE.SphereGeometry(r, 32, 24), cloudy, x, y, i % 2 ? 0.05 : -0.03));
  const drops = Array.from({ length: 6 }, () => put(cloud, new THREE.CapsuleGeometry(0.009, 0.07, 4, 10), rainy)); drops.forEach((d) => { d.castShadow = false; });
  function placeCloud(f, w) {
    let x, k = 1, z = -0.7;
    if (w < s.leave + 14) { x = mix(0.15, -1.3, glide(w, s.leave + 10, 20)); z = w < 0 ? FAR_AWAY * (1 - rush(w + N, s.back)) - 0.7 : z; } else if (f < s.lift + 4) x = -1.3 - 4 * exit(f, s.lift, 16);
    else { k = f > s.storm - 26 && f < s.over + 14 ? 1.15 : 0; x = f < s.storm ? mix(-4.4, -0.5, rush(f, s.storm, 26)) : mix(-0.5, 0.35, clamp((f - s.storm) / (s.over - s.storm))) + 4.6 * exit(f, s.over + 12, 20); }
    size(cloud, k); cloud.position.set(x, 1.78 + 0.03 * Math.sin((f / (4 * BEAT)) * 2 * Math.PI), z); blobs.forEach((b, i) => b.scale.setScalar(1 + 0.03 * Math.sin((f / (2 * BEAT)) * 2 * Math.PI + i)));
    drops.forEach((d, i) => { const u = (f / BEAT + i * 0.37) % 1; d.position.set(-0.32 + i * 0.13 - 0.1 * u, -0.2 - 0.55 * u, 0); d.rotation.z = -0.18; d.scale.setScalar(Math.max(1e-3, arc(u) ** 0.5)); });
  }

  // ── 충전 플러그 ── 다가왔다가 닿지도 않고 떨어진다
  const plug = group(); put(plug, box(0.2, 0.13, 0.12, 0.035), white, 0.1, 0, 0); for (const y of [-0.03, 0.03]) put(plug, new THREE.CylinderGeometry(0.011, 0.011, 0.09, 12).rotateZ(Math.PI / 2), steel, -0.035, y, 0);
  put(plug, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.18, 0, 0], [0.32, 0.01, 0], [0.46, -0.05, 0.03], [0.62, 0.02, 0], [0.8, 0, 0]].map((p) => new THREE.Vector3(...p))), 48, 0.018, 10), dark);
  function placePlug(f) {
    const on = f > s.plug - 14 && f < s.leave + 2; plug.visible = on; if (!on) return;
    const u = clamp((f - s.fall + 9) / 9) ** 2; plug.position.set(mix(4, 1.86, rush(f, s.plug)) + 3 * exit(f, s.leave + 1), mix(0.42, 0.065, u) + 0.05 * arc((f - s.fall) / 6), 0.1); plug.rotation.z = 0.14 * arc((f - s.fall + 9) / 9);
  }

  // ── 길과 깃발 ──
  const SOLID = [-0.04, 0.12, 0.28, 0.44], LACK = [0.6, 0.76, 0.92], ball = new THREE.CylinderGeometry(0.056, 0.056, 0.045, 32), dots = [...SOLID, ...LACK].map((x) => put(scene, ball, dotted, x, 0.015, 0.1)), rings = LACK.map((x) => { const m = put(scene, new THREE.TorusGeometry(0.052, 0.011, 10, 36).rotateX(Math.PI / 2), dotted, x, 0.01, 0.1); return m; });
  const cellDot = matte('#8ccf6a'); dots.slice(4).forEach((d) => { d.material = cellDot; });
  const flag = group(), cloth = new THREE.Shape(); cloth.moveTo(0, 0); cloth.lineTo(0.27, -0.1); cloth.lineTo(0, -0.2); cloth.closePath();
  put(flag, new THREE.CylinderGeometry(0.014, 0.014, 0.66, 16), steel, 0, 0.33, 0); put(flag, new THREE.CylinderGeometry(0.075, 0.085, 0.03, 32), steel, 0, 0.015, 0); const cloths = put(flag, new THREE.ExtrudeGeometry(cloth, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 3 }), navy, 0.012, 0.64, -0.006);
  function placeRoad(f) {
    const end = s.lift - 2;
    dots.forEach((d, i) => { const at = i < 4 ? s.alone + 6 + i * 3 : s.fill[i - 4]; size(d, f < at - 6 ? 0 : pop(f, at, end - (6 - i))); d.position.y = 0.015 + (i < 4 ? 0 : 0.8 * drop(f, at)); });
    rings.forEach((r, i) => size(r, f < s.gap - 6 ? 0 : pop(f, s.gap + i * 2, s.fill[i] + 2)));
    size(flag, f < s.flag - 6 ? 0 : pop(f, s.flag, end + 4), jelly(f - s.reach, 0.16)); flag.position.set(1.16, 0, 0); cloths.rotation.y = 0.25 * Math.sin((f / (2 * BEAT)) * 2 * Math.PI) - 0.2;
  }

  // ── 배터리 ── 네 칸과 벽. 벽은 오른쪽 끝에 경첩이 달린 문이다
  const CW = 0.205, BH = 0.36;
  function createBattery() {
    const g = group(), W = CW * 5 + 0.11; put(g, box(W, BH, 0.24, 0.035), deep, 0, BH / 2, -0.03);
    put(g, box(W, 0.05, 0.3, 0.02), casing, 0, 0.025, 0); put(g, box(W, 0.05, 0.3, 0.02), casing, 0, BH - 0.025, 0); put(g, box(0.05, BH, 0.3, 0.02), casing, -W / 2 + 0.025, BH / 2, 0);
    const cells = Array.from({ length: 5 }, (_, i) => put(g, box(CW - 0.035, BH - 0.13, 0.1, 0.03), cell(), (i - 2) * CW, BH / 2, 0.07));
    const door = group(g); door.position.set(2.5 * CW + 0.05, BH / 2, 0.13); put(door, box(CW + 0.05, BH, 0.05, 0.018), casing, -(CW + 0.05) / 2, 0, 0); put(g, box(0.03, BH, 0.24, 0.012), casing, W / 2 - 0.015, BH / 2, -0.02);
    // open: 문이 열린 정도, fifth: 다섯째 칸의 빛, door를 null로 주면 처음부터 다 열린 배터리
    return { g, set({ x, y = 0, z = 0, k, q = 0, open = 0, fifth = 0, doorless = false, tilt = 0, glow = 0 }) {
      size(g, k, q); g.position.set(x, y, z); g.rotation.z = tilt; door.visible = !doorless; door.rotation.y = 2.0 * open;
      cells.forEach((c, i) => { c.visible = i < 4 || fifth > 0.01 || open > 0.02 || doorless; const on = i < 4 || doorless ? 1 : fifth; c.material.emissiveIntensity = 0.25 * on + 0.5 * glow * (i === 4 ? 1 : 0.4); c.material.color.set('#dfe5e0').lerp(new THREE.Color('#8ccf6a'), on); });
    } };
  }
  const main = createBattery(), twin = createBattery(), DOOR = 2 * CW + 0.035;
  // 문: 36에 활짝, 41.5에 잠기고, 구름이 있는 동안 다시 열린다
  const openness = (f) => { const swing = (at) => over((f - at + 2) / 9); if (f < s.open - 3) return f > s.hush ? 0.02 * Math.abs(Math.sin((f - s.hush) * 1.6)) * (f < s.hush + 8 ? 1 : 0) : 0; if (f < s.shut - 9) return swing(s.open); if (f < s.storm - 3) return 1 - exit(f, s.shut, 9); if (f < s.close - 9) return swing(s.storm); return 1 - exit(f, s.close, 9); };
  let at = { x: 0, k: 1 };
  function placeBattery(f) {
    const on = f > s.lift - 10 && f < s.solo + 2;
    if (on) {
      const k = mix(mix(mix(0.92, 1.5, glide(f, s.near + 4, 14)), 0.98, glide(f, s.pair, 14)), 1.28, glide(f, s.key, 14)), x = mix(mix(0, 0.72, glide(f, s.pair, 14)), -0.25, glide(f, s.key, 14)), open = openness(f);
      at = { x: x - 0.12 * glide(f, s.near + 4) * (1 - glide(f, s.pair, 14)), k };
      main.set({ x: at.x, k: f < s.lift - 6 ? 0.02 : k * smooth((f - s.lift + 10) / 6), z: FAR_AWAY * exit(f, s.solo, 13), open, fifth: open > 0.5 ? 1 : clamp(open * 2), q: jelly(f - s.open, 0.12) + jelly(f - s.shut, 0.08) + jelly(f - s.storm, 0.06) + jelly(f - s.close, 0.08), glow: f > s.open ? Math.exp(-(f - s.open) / 14) : 0 });
    } else main.g.visible = false;
    if (f > s.spare - 14 && f < s.near) { const u = exit(f, s.near - 4, 24 + 0); twin.set({ x: mix(4, 1.22, rush(f, s.spare)) + 0.05 * Math.sin((f - s.away) * 1.3) * arc((f - s.away) / 12), y: 0.55 + 0.1 * arc((f - s.away) / 10) + 2.2 * u, z: -14 * u, k: 0.66, tilt: -0.12 - 0.6 * u }); }
    else if (f > s.pair - 14 && f < s.key + 2) twin.set({ x: mix(-4.2, -0.72, rush(f, s.pair)) - 4 * exit(f, s.key, 12), k: 0.98, doorless: true, q: jelly(f - s.pair, 0.06) });
    else twin.g.visible = false;
  }

  // ── 자물쇠 ──
  const lock = group(); put(lock, box(0.19, 0.16, 0.08, 0.03), navy, 0, 0.08, 0); put(lock, new THREE.CylinderGeometry(0.018, 0.018, 0.01, 24).rotateX(Math.PI / 2), white, 0, 0.095, 0.042); put(lock, box(0.014, 0.05, 0.01, 0.004), white, 0, 0.065, 0.042);
  const hoop = group(lock); put(hoop, new THREE.TorusGeometry(0.055, 0.014, 14, 40, Math.PI), steel, 0, 0.05, 0); for (const x of [-0.055, 0.055]) put(hoop, new THREE.CylinderGeometry(0.014, 0.014, 0.06, 14), steel, x, 0.02, 0);
  // 운전대의 자물쇠가 열린 정도. 한 번 샀을 때 58, 첫 달 61.5, 다시 내면 68.5에 열린다. 60과 64에 도로 잠긴다
  const freed = (f) => glide(f, s.turn1 + 3, 7) - glide(f, s.month, 7) + glide(f, s.turn2 + 3, 7) - glide(f, s.relock + 8, 7) + glide(f, s.turn3 + 3, 7);
  const WHEEL = [0.12, 0.68];
  function placeWheelLock(f) {
    const u = freed(f), z = FAR_AWAY * (1 - rush(f, s.solo + 4)) + FAR_AWAY * exit(f, s.home - 1, 11), shake = s.jerk.reduce((q, b) => q + jelly(f - b, 0.35), 0); lock.visible = true; lock.scale.setScalar(1.15);
    lock.position.set(WHEEL[0] - 0.02 * u, mix(0.13, 0, u) + 0.1 * arc(u), mix(0.07, 0.3, u) + z); hoop.position.y = 0.15 + 0.05 * u; hoop.rotation.z = -0.35 * u; lock.rotation.z = shake + jelly(f - s.month, 0.15) + jelly(f - s.relock - 8, 0.15);
  }
  function placeLock(f) {
    if (f > s.solo + 2 && f < s.home) return placeWheelLock(f);
    const on = f > s.lock - 12 && f < s.solo + 2; lock.visible = on; if (!on) return;
    const k = at.k, onDoor = f < s.storm ? glide(f, s.shut, 9) : f < s.close - 9 ? 1 - glide(f, s.storm + 6, 9) : glide(f, s.close, 9), ground = [at.x + 0.98 * k + 0.02, 0, 0.3];
    const hung = [at.x + DOOR * k, 0.075 * k, 0.17 * k + 0.05]; lock.scale.setScalar(1.05 * k); lock.position.set(...ground.map((v, i) => mix(v, hung[i], onDoor))); lock.position.y += 2.4 * drop(f, s.lock) * (f < s.lock ? 1 : 0) + 0.3 * arc(onDoor); lock.position.z += FAR_AWAY * exit(f, s.solo, 13);
    const loose = 1 - smooth((onDoor - 0.85) / 0.15); hoop.position.y = 0.15 + 0.05 * loose; hoop.rotation.y = 0; hoop.rotation.z = -0.35 * loose; lock.rotation.z = jelly(f - s.lock, 0.3) + jelly(f - s.shut, 0.12) + jelly(f - s.close, 0.12);
  }

  // ── 열쇠 ── 끝이 왼쪽을 본다
  const key = group(), hole = new THREE.Shape(); hole.absarc(0, 0, 0.12, 0, Math.PI * 2); const cut = new THREE.Path(); cut.absarc(0.025, 0, 0.055, 0, Math.PI * 2, true); hole.holes.push(cut); const FLAT = { depth: 0.035, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 4, curveSegments: 40 };
  put(key, new THREE.ExtrudeGeometry(hole, FLAT), coral, 0.16, 0, -0.018); put(key, box(0.36, 0.055, 0.045, 0.014), coral, -0.12, 0, 0); for (const [x, h] of [[-0.265, 0.1], [-0.19, 0.075]]) put(key, box(0.045, h, 0.04, 0.01), coral, x, -h / 2, 0);
  const HAND = [-0.4, 0.6, 0.35], KEEP = [1.12, 1.0, 0.2], USE = [0.52, 0.2, 0.34];      // 손, 열쇠가 있는 곳(달력 위), 자물쇠 앞
  function placeKey(f) {
    let p, k = 1, turn = 0, lean = 0; const bob = 0.02 * Math.sin((f / (2 * BEAT)) * 2 * Math.PI);
    if (f > s.key - 14 && f < s.storm + 2) p = [1.06, 0.72 + bob, 0.3 + FAR_AWAY * (1 - rush(f, s.key)) + FAR_AWAY * exit(f, s.storm + 1, 12)];
    else if (f > s.solo - 12 && f < s.home) {
      // 돈을 낸 동안만 자물쇠 앞에 와 있고, 달이 바뀌면 달력 위로 돌아간다
      const use = glide(f, s.turn1, 10) - glide(f, s.month - 2, 10) + glide(f, s.turn2, 7) - glide(f, s.relock + 6, 9) + glide(f, s.turn3, 7), shown = s.solo + 6;
      p = KEEP.map((v, i) => mix(v, USE[i], use)); p[1] += bob * (1 - use) + 0.2 * arc(use); p[2] += FAR_AWAY * (1 - rush(f, shown)) + FAR_AWAY * exit(f, s.home - 1, 10); k = mix(1, 0.85, use); turn = [s.turn1, s.turn2, s.turn3].reduce((q, b) => q + 0.5 * arc((f - b + 1) / 7), 0);
    } else if (f > s.pass - 26 && f < s.pass + 22) { const u = clamp((f - s.pass + 26) / 46); p = [mix(3.4, -4.2, u), 0.86 + 0.12 * Math.sin(u * 7), mix(-3, 3.2, u)]; k = 1.2; lean = 0.12 * Math.sin(u * 9); }
    key.visible = Boolean(p); if (!p) return; key.position.set(...p); key.scale.setScalar(k); key.rotation.set(0, turn, lean);
  }

  // ── 저절로 도는 운전대 ── 자율주행 보조 기능
  const wheel = group(), rim = group(wheel); put(rim, new THREE.TorusGeometry(0.3, 0.035, 20, 64), navy); put(rim, box(0.56, 0.06, 0.04, 0.02), steel); put(rim, box(0.06, 0.3, 0.04, 0.02), steel, 0, -0.14, 0); put(rim, new THREE.CylinderGeometry(0.085, 0.085, 0.07, 36).rotateX(Math.PI / 2), navy);
  // 자물쇠가 열려 있을 때만 저절로 돈다. 잠긴 채로는 덜컥거리기만 한다
  function placeWheel(f) {
    wheel.visible = f > s.solo - 10 && f < s.home + 1; if (!wheel.visible) return;
    wheel.scale.setScalar(1); wheel.position.set(...WHEEL, FAR_AWAY * (1 - rush(f, s.solo + 4)) + FAR_AWAY * exit(f, s.home - 1, 11)); wheel.rotation.x = -0.15;
    const spin = (a, b, turns) => turns * smooth((f - a) / (b - a)); rim.rotation.z = -2 * Math.PI * (spin(s.turn1 + 2, s.still, 1 / 3) + spin(s.turn2 + 2, s.relock - 2, 1) + spin(s.turn3 + 2, s.home + 8, 5 / 3)) + s.jerk.reduce((q, b) => q + jelly(f - b, 0.22), 0);
  }

  // ── 달력 ── 글자 없이 칸만. 한 장이 한 달
  const sheet = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, map: drawing(0.54, 0.44, 900, (p, w, h) => { p.fillStyle = '#fff'; p.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { p.fillStyle = r === 2 && c === 4 ? '#f0654a' : '#cfd6dc'; p.beginPath(); p.arc(w * (0.12 + c * 0.127), h * (0.2 + r * 0.2), r === 2 && c === 4 ? 27 : 15, 0, 7); p.fill(); } }) });
  const cal = group(); put(cal, box(0.6, 0.6, 0.08, 0.03), white, 0, 0.3, 0); put(cal, box(0.605, 0.12, 0.09, 0.03), navy, 0, 0.55, 0); put(cal, new THREE.PlaneGeometry(0.54, 0.44), sheet, 0, 0.255, 0.043); for (const x of [-0.17, 0.17]) put(cal, new THREE.TorusGeometry(0.035, 0.01, 12, 30), steel, x, 0.6, 0.02).rotation.y = Math.PI / 2;
  const page = group(cal); page.position.set(0, 0.485, 0.055); put(page, new THREE.PlaneGeometry(0.54, 0.44).translate(0, -0.23, 0), sheet);
  function placeCalendar(f) {
    const on = f > s.month - 12 && f < s.home + 2; cal.visible = on; if (!on) return;
    size(cal, 1.1, jelly(f - s.month, 0.12) + s.rent.reduce((q, b) => q + jelly(f - b, 0.05), 0)); cal.position.set(1.12, 2.6 * drop(f, s.month), 0.05 + FAR_AWAY * exit(f, s.home - 1, 11));
    const next = s.flips.find((b) => f < b + 5), u = next === undefined ? 0 : smooth((f - next + 6) / 11); page.visible = next !== undefined; page.rotation.x = -2.9 * u;
  }

  // ── 동전 ── 채널의 동전
  const coins = createCoins(scene, 16), c = new THREE.Object3D(), COIN = 0.62, H = THICK * COIN * 1.15; let used = 0;
  const lay = (x, y, z, k = 1, spin = 0) => { c.position.set(x, y, z); c.rotation.set(spin, 0, 0); c.scale.set(COIN * k, COIN * 1.15 * k, COIN * k); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); };
  function placeCoins(f) {
    used = 0;
    // 싸게 판 차: 셋과 둘 (실제 비율이 아니다)
    if (f > s.pair - 4 && f < s.key) [[-0.72, 3], [0.72, 2]].forEach(([x, n], side) => { for (let i = 0; i < n; i++) { const b = s.pair + 4 + i * 4 + side * 2; if (f < b - 10) continue; const out = exit(f, s.key, 12); lay(x + (side ? 0 : -4 * out), 0.98 * BH + H * (i + 0.5) + 2 * drop(f, b) + (side ? 3 * out : 0), 0, side ? Math.max(1e-4, 1 - out) : 1); } });
    s.pay.forEach((b, i) => { if (f > b - 10 && f < s.storm + 2) lay(1.06, H * (i + 0.5) + 2.4 * drop(f, b), 0.3 + FAR_AWAY * exit(f, s.storm + 1, 12)); });
    // 한 번에 살 때는 네 닢이 우르르, 이제는 달마다 한 닢씩
    [...s.buy, ...s.rent].forEach((b) => { const to = b < s.month ? 0.9 : 0.55, u = (f - b + 12) / 12; if (u > 0 && u < 1) lay(mix(HAND[0], 1.05, u), mix(HAND[1], to, u) + 0.6 * arc(u), mix(0.4, 0.16, u), 0.8 * smooth(u / 0.15) * (1 - smooth((u - 0.88) / 0.12) * 0.99), Math.PI / 2 + u * 5); });
    while (used < 16) { c.position.set(0, -5, 0); c.scale.setScalar(1e-4); c.updateMatrix(); coins.mesh.setMatrixAt(used++, c.matrix); } coins.done();
  }

  // ── 차의 길 ──
  const lunge = (f, b) => -0.12 * smooth((f - b + 14) / 9) * (f < b - 3 ? 1 : 0) + (f >= b - 3 ? mix(-0.12, 0.42, 1 - (1 - clamp((f - b + 3) / 11)) ** 3) : 0);
  const shove = (f, b) => 0.1 * arc((f - b + 3) / 12);                         // 튀어 나갈 때 앞이 들린다
  function placeCars(f, w) {
    if (w < s.leave + 1) car.set({ x: 0.4 + lunge(w, s.up0) + lunge(w, s.up1) + 4 * exit(w, s.leave, 12), z: w < 0 ? FAR_AWAY * (1 - rush(w + N, s.back)) : 0, k: 1.4, lean: shove(w, s.up0) + shove(w, s.up1) });
    else if (f < s.near + 2) {
      const out = f > s.call - 5 && f < s.ride - 3, park = glide(f, s.alone + 12, 16), go = glide(f, s.arrive, 20), up = glide(f, s.lift + 6, 12), mid = glide(f, s.lift - 2, 10);
      const x = mix(mix(mix(mix(-4.4, -0.95, rush(f, s.crowd[2], 15)), -0.55, park), 0.7, go), 0, mid);
      car.set({ x, y: 0.62 * up + 0.012 * Math.abs(Math.sin(f * 0.7)) * (f < s.alone ? 1 : 0) + 4 * exit(f, s.near + 1, 14), k: mix(1.15, 1.75, mid), q: jelly(f - s.ride, 0.12), lean: 0.05 * arc((f - s.arrive + 20) / 20), rider: out ? 0 : f < s.ride + 8 && f > s.call ? smooth((f - s.ride + 3) / 6) : 1 - smooth((f - s.call + 12) / 7) * (f < s.call ? 1 : 0) });
    } else car.g.visible = false;
    others.forEach((o, i) => { const on = f > s.crowd[i] - 15 && f < s.alone + 6; o.g.visible = on; if (on) o.set({ x: mix(-4.4, [0.95, 0][i], rush(f, s.crowd[i], 15)) + 5 * exit(f, s.alone + 4 + i, 16), y: 0.012 * Math.abs(Math.sin(f * 0.7 + i)), k: 1.15, z: -0.05 * i }); });
  }
  function placeDriver(f) {
    const g = Math.round(f);
    if (g > s.call - 8 && g < s.ride) driver.place({ pose: 'phone', x: -1.22, z: 0.2, scale: 0.62 * pop(f, s.call, s.ride - 1), squash: jelly(f - s.call, 0.08), bends: [{ x: 440, y: 560, r: 60, dy: f < s.fill[0] ? -7 * arc(((f - s.call) % 8) / 8) : 0 }] });
    else if (g > s.hand - 8 && g < s.home) driver.place({ pose: 'give', x: -0.95, z: 0.2, scale: 0.72 * pop(f, s.hand, s.home - 1), squash: jelly(f - s.hand, 0.08), bends: [{ x: 880, y: 530, r: 110, dy: [...s.buy, ...s.rent].reduce((q, b) => q - 16 * arc((f - b + 16) / 12), 0) }] });
    else driver.group.visible = false;
  }
  const handset = group(driver.body); put(handset, box(0.13, 0.22, 0.02, 0.012), dark); { const [x, y] = driver.at(506, 560); handset.position.set(x, y, 0.03); }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= N - 60 ? f - N : f, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 6) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeCloud(f, w); placePlug(f); placeRoad(f); placeBattery(f); placeLock(f); placeKey(f); placeWheel(f); placeCalendar(f); placeCoins(f); placeCars(f, w); placeDriver(f);
    handset.visible = f < N / 3;
  }

  // ── 화면 글자 ── 이름표
  const tag = document.createElement('div'); tag.style.cssText = 'position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 34px/1.2 "Pretendard";letter-spacing:-.02em;color:#6e6e73;opacity:0;'; tag.textContent = '50km'; document.body.append(tag);
  const lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set(LACK[1], -0.12, 0.3).project(lens);
    tag.style.left = `${((v.x + 1) / 2) * tl.width}px`; tag.style.top = `${((1 - v.y) / 2) * tl.height}px`; tag.style.opacity = smooth((f - s.gap) / 6) * (1 - smooth((f - s.fill[2]) / 6));
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], PLACE = { 0: [94, -14], 1: [94, 108], 11: [128, 30], 19: [116, 24] };
    for (const [a, b] of [[3, 4], [8, 9], [12, 13], [15, 16], [17, 18]]) { PLACE[a] = TOP; PLACE[b] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i] ?? [84, 0];
      el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
