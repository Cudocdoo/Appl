// 사용자가 만들어 준 동작 그림으로 무엇을 할 수 있는지 보여주는 샘플. 세일에 간 까딱늘보의 하루. 올리는 영상이 아니다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createCast, PX } from '/videos/sloth/actor.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 16 };

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  const cast = await createCast({ scene, camera, names: ['stand', 'walk-a', 'side', 'back', 'reach', 'hold', 'look', 'think', 'desk', 'drive', 'sit', 'shrug', 'fold'] });
  const hero = cast.actor(8), crowd = [cast.actor(6), cast.actor(6), cast.actor(6)];

  const back = (t) => { const c = clamp(t) - 1; return 1 + 2.4 * c ** 3 + 1.4 * c ** 2; };                        // 살짝 넘쳤다가 제자리
  const pop = (f, from, to = 1e9) => back((f - from + 5) / 9) * (1 - clamp((f - to + 6) / 6) ** 2);              // from에 솟고 to에 사라진다
  const fall = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;
  const jelly = (t, power) => (t < -0.5 || t > 30 ? 0 : power * Math.exp(-(t + 0.5) / 3.6) * Math.cos((t + 0.5) * 0.7));
  const show = (g, k) => { g.visible = k > 0.01; g.scale.setScalar(Math.max(k, 1e-4)); };

  // ── 물건 ──
  const navy = plastic('#33465c', { roughness: 0.45 }), wood = matte('#dcc9ae'), steel = plastic('#aeb8c1', { roughness: 0.4 }), white = plastic('#eef1f3', { roughness: 0.45 }), sky = plastic('#8fb9d6', { roughness: 0.4 }), dark = plastic('#2f353b', { roughness: 0.5 }), carton = matte('#c99f6c'), tape = matte('#e9d9bd'), coral = plastic('#f0654a', { roughness: 0.4 }), leaf = matte('#a9c3a0');
  const print = (w, h, scale, draw) => new THREE.MeshBasicMaterial({ map: drawing(w, h, scale, draw), transparent: true, toneMapped: false });
  function parcel(parent, k = 1) { const g = new THREE.Group(); parent.add(g); put(g, box(0.5 * k, 0.4 * k, 0.36 * k, 0.02 * k), carton, 0, 0.2 * k, 0); put(g, box(0.09 * k, 0.404 * k, 0.364 * k, 0.012 * k), tape, 0, 0.2 * k, 0); return g; }
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
  // 세일 간판
  const sign = group(); put(sign, box(0.04, 0.9, 0.04, 0.01), steel, 0, 0.45, 0); put(sign, box(0.3, 0.04, 0.22, 0.015), steel, 0, 0.02, 0); put(sign, box(0.62, 0.4, 0.06, 0.05), navy, 0, 1.05, 0); const word = put(sign, new THREE.PlaneGeometry(0.52, 0.3), print(0.52, 0.3, 700, (p, w, h) => { p.fillStyle = '#fff'; p.font = '700 150px Pretendard'; p.fillText('세일', w / 2, h / 2 + 8); }), 0, 1.05, 0.035); word.castShadow = false;
  // 선반과 상자 다섯
  const shelf = group(), SX = 0.18; for (const y of [0.62, 1.22]) put(shelf, box(1.72, 0.05, 0.42, 0.015), wood, 0, y, 0); for (const x of [-0.84, 0.84]) put(shelf, box(0.05, 1.7, 0.42, 0.015), wood, x, 0.85, 0);
  const stock = [[-0.5, 0.645], [0.02, 0.645], [0.54, 0.645], [-0.5, 1.245], [0.02, 1.245]].map(([x, y]) => { const g = parcel(shelf, 0.78); g.position.set(x, y, 0); return g; }), last = parcel(scene, 0.78);
  // 가격표 (손에 든다)
  const tag = group(hero.body), shape = new THREE.Shape(); shape.moveTo(-0.13, -0.16); shape.lineTo(0.13, -0.16); shape.lineTo(0.13, 0.1); shape.lineTo(0.06, 0.18); shape.lineTo(-0.06, 0.18); shape.lineTo(-0.13, 0.1); shape.closePath(); put(tag, new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.006, bevelSegments: 3 }), coral); put(tag, new THREE.CircleGeometry(0.022, 24), white, 0, 0.12, 0.023);
  const won = put(tag, new THREE.PlaneGeometry(0.22, 0.2), print(0.22, 0.2, 1000, (p, w, h) => { p.fillStyle = '#fff'; p.font = '700 170px Pretendard'; p.fillText('₩', w / 2, h / 2 + 10); }), 0, -0.04, 0.024); won.castShadow = false;
  // 책상, 걸상, 노트북
  const desk = group(); put(desk, box(0.86, 0.05, 0.6, 0.02), wood, 0.72, 0.5, 0); for (const x of [0.36, 1.08]) put(desk, box(0.05, 0.48, 0.5, 0.015), steel, x, 0.24, 0); put(desk, box(0.5, 0.2, 0.5, 0.04), sky, -0.28, 0.1, -0.12);
  put(desk, box(0.36, 0.02, 0.4, 0.008), steel, 0.66, 0.535, 0); const lid = put(desk, box(0.02, 0.32, 0.4, 0.008), steel, 0.89, 0.68, 0); lid.rotation.z = -0.28;
  const finds = [0, 1, 2].map(() => parcel(scene, 0.4));
  // 자동차
  const car = group(hero.group); put(car, box(1.6, 0.36, 0.1, 0.05), sky, 0.02, 0.34, 0.12); put(car, box(0.42, 0.22, 0.1, 0.05), sky, 0.62, 0.52, 0.12); put(car, box(0.05, 0.3, 0.06, 0.02), steel, 0.5, 0.74, 0.05).rotation.z = 0.3; put(car, box(0.1, 0.08, 0.04, 0.015), white, 0.78, 0.44, 0.17);
  const wheels = [-0.48, 0.52].map((x) => { const g = group(car); g.position.set(x, 0.16, 0.2); put(g, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 40).rotateX(Math.PI / 2), dark); put(g, new THREE.CylinderGeometry(0.08, 0.08, 0.09, 30).rotateX(Math.PI / 2), white); for (let i = 0; i < 4; i++) { const b = put(g, box(0.02, 0.13, 0.02, 0.005), steel, 0, 0, 0.045); b.rotation.z = (i * Math.PI) / 4; } return g; });
  const helm = put(car, new THREE.TorusGeometry(0.13, 0.018, 14, 40), dark, 0.42, 0.72, 0.03); helm.rotation.y = 1.15;
  const trees = Array.from({ length: 5 }, () => { const g = group(); put(g, new THREE.CylinderGeometry(0.03, 0.04, 0.4, 12), wood, 0, 0.2, 0); put(g, new THREE.SphereGeometry(0.25, 28, 20), leaf, 0, 0.6, 0); return g; }), dashes = Array.from({ length: 7 }, () => put(scene, box(0.34, 0.012, 0.05, 0.005), matte('#d7dde1')));
  // 손에 든 상자와, 집에 있던 상자 셋
  const mine = parcel(hero.body), old = [0, 1, 2].map(() => parcel(scene));

  function update(frameNo) {
    const loop = ((frameNo % N) + N) % N, f = loop >= N - 0.5 ? loop - N : loop, w = f >= s.go ? f - N : f, on = (a, b) => f >= a && f < b, half = BEAT / 2, F = Math.round(f) % N;   // F: 동작은 프레임 사이에서 갈아 끼운다. 한 프레임 안에서 바뀌면 두 장이 겹쳐 찍힌다
    // 주인공의 동작을 고르는 표: [시작, 동작]. 시작 박에 딱 갈아 끼운다
    const POSES = [[0, 'walk'], [s.queue, 'side'], [s.shelf, 'back'], [s.reach, 'reach'], [s.grab, 'hold'], [s.look, 'look'], [s.think, 'think'], [s.desk, 'desk'], [s.drive, 'drive'], [s.hold, 'hold'], [s.drop, 'shrug'], [s.fold, 'fold'], [s.go, 'walk']];
    const k = POSES.findLastIndex(([at]) => F >= at), [since, name] = POSES[k], next = POSES[k + 1]?.[0] ?? N + 99, step = Math.floor(F / half), walking = name === 'walk';
    const p = { pose: walking ? (step % 2 ? 'side' : 'walk-a') : name, bends: [], turn: 0.9 * clamp((f - next + 4) / 4) ** 2 + (walking ? 0 : 0.9 * (1 - clamp((f - since + 1) / 4)) ** 2), squash: walking ? 0 : jelly(f - since, 0.09) };
    if (walking && f < s.go) p.turn = 0.9 * clamp((f - next + 4) / 4) ** 2;

    // 걷기: 두 장을 반 박마다 갈아 끼우고, 발을 디딜 때마다 살짝 내려앉는다. 땅은 뒤로 흐른다
    if (walking) { const u = (f % half) / half; p.y = 0.05 * Math.sin(Math.PI * u); p.lean = (step % 2 ? 1 : -1) * 0.025; }
    show(sign, w < s.queue ? 1 - clamp((f - s.queue + 6) / 6) ** 2 : 0); if (w > -40 && w < s.queue) { sign.visible = true; sign.scale.setScalar(Math.max(1e-4, (f >= s.go ? 1 : 1) * (1 - clamp((w - s.queue + 6) / 6) ** 2) * clamp((w + 34) / 8))); } sign.position.set(2.35 - (w / BEAT) * 0.24, 0, -0.35);
    p.x = walking ? -0.55 + 0.11 * (w / BEAT) : 0;

    // 줄 서기: 맨 앞사람이 빠질 때마다 한 걸음씩 앞으로
    const GAP = 0.66, moved = [0, 1, 2].reduce((n, i) => n + smooth((f - s.shift - i * BEAT + 5) / 7), 0), inQueue = on(s.queue - 5, s.shelf);
    crowd.forEach((a, i) => { const start = s.shift + i * BEAT - 5, gone = F > start ? clamp((f - start) / 10) : 0, slot = (3 - i) - 1.5 + moved * 0; a.place({ pose: gone > 0 ? 'walk-a' : 'side', x: slot * GAP + (gone > 0 ? 2.6 * gone ** 1.6 : 0) + Math.min(moved, i) * GAP * (gone > 0 ? 1 : 1) - 0, z: -0.02 * i, scale: inQueue ? 0.86 * back((f - s.queue - i * 3 + 5) / 9) * (1 - smooth((gone - 0.6) / 0.4)) : 0, y: 0.05 * Math.abs(Math.sin(gone * 9)), head: -16 * jelly(f - s.shift - i * BEAT, 0.6) }); });
    if (name === 'side') { p.scale = 0.86; p.x = -1.5 * GAP + moved * GAP * 0.75; p.head = 46 * smooth((f - s.queue - 14) / 6) * (1 - smooth((f - s.shift + 4) / 5)); p.y = 0.04 * [0, 1, 2].reduce((n, i) => { const u = (f - s.shift - i * BEAT + 5) / 8; return n + (u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0); }, 0); }

    // 선반: 상자가 하나씩 팔려 나가고, 마지막 하나에 손을 뻗는다
    const kShelf = pop(f, s.shelf, s.look); show(shelf, on(s.shelf - 5, s.look) ? kShelf : 0); shelf.position.set(SX + 0.02, 0, -0.75);
    stock.forEach((g, i) => { const at = s.sold + [3, 1, 4, 2, 0][i] * half; show(g, 1 - clamp((f - at + 3) / 5) ** 2); g.position.y = [0.645, 1.245][i > 2 ? 1 : 0] + 0.25 * clamp((f - at + 3) / 5); });
    if (name === 'back') p.head = 34 * smooth((f - s.sold + 2) / 5) - 60 * smooth((f - s.sold - 14) / 6) + 26 * smooth((f - s.sold - 30) / 6);
    if (name === 'reach') { const u = smooth((f - s.reach) / 7) * (1 - smooth((f - s.grab + 7) / 7)); p.bends.push({ x: 765, y: 160, r: 170, dy: -60 * u, dx: 6 * u }); p.y = 0.05 * u; }
    { const u = smooth((f - s.grab + 7) / 8), kLast = on(s.shelf - 5, s.desk) ? (f < s.look ? kShelf : 1) * (1 - clamp((f - s.desk + 6) / 6) ** 2) : 0; show(last, name === 'hold' && f < s.look ? 0 : kLast); const side = f >= s.look; last.position.set(side ? 0.95 : SX + 0.56 - 0.2 * u, side ? 1.2 * fall(f, s.look + 4, 9) : 1.245 - 0.4 * u, side ? 0.05 : -0.75 + 0.9 * u); last.rotation.y = side ? -0.3 : 0; }

    // 가격표를 보고, 고민한다
    const [hx, hy] = hero.at(372, 505); show(tag, name === 'look' ? back((f - s.look + 1) / 8) : 0); tag.position.set(hx + 0.04, hy - 0.06, 0.05); tag.rotation.set(0, 0.5 * Math.sin((f - s.look) / 9) * Math.exp(-(f - s.look) / 26), 0.2 + 0.25 * Math.sin((f - s.look) / 5) * Math.exp(-(f - s.look) / 16));
    if (name === 'think') { p.lean = 0.035 * (smooth((f - s.think - BEAT) / 6) * 2 - 1); p.bends.push({ x: 455, y: 430, r: 60, dy: -7 * Math.max(0, Math.sin((f / half) * Math.PI)) }); }

    // 검색: 두 손이 번갈아 두드리고, 똑같은 상자가 하나씩 떠오른다
    show(desk, on(s.desk - 5, s.drive) ? pop(f, s.desk, s.drive) : 0); desk.position.set(-0.12, 0, 0);
    if (name === 'desk') { const t = f - s.desk - BEAT, typing = t > 0 && Math.floor(t / 4) % 6 !== 5; p.x = -0.12; p.shadowK = 0; if (typing) { const a = Math.floor(t / 4) % 2; p.bends.push({ x: 700, y: 612, r: 70, dy: a ? 12 : -8 }, { x: 800, y: 570, r: 60, dy: a ? -8 : 12 }); } p.head = 10 * smooth((f - s.desk - 60) / 8); }
    finds.forEach((g, i) => { const at = s.desk + (2 + i) * BEAT; show(g, on(at - 5, s.drive) ? pop(f, at, s.drive) : 0); g.position.set(0.55 + i * 0.3, 1.25 + 0.03 * Math.sin(f / 9 + i), 0); g.rotation.y = f / 26 + i; });

    // 운전: 바퀴가 돌고 나무가 지나간다. 차가 울퉁불퉁한 길에서 덜컹인다
    show(car, name === 'drive' ? back((f - s.drive + 1) / 8) : 0); wheels.forEach((g) => { g.rotation.z = -f * 0.42; });
    if (name === 'drive') { const bump = 0.022 * Math.abs(Math.sin((f / BEAT) * Math.PI)); p.y = 0.12 + bump; car.position.set(0, bump * 0.6, 0); helm.rotation.x = 0.35 * Math.sin((f - s.drive) / 7); p.bends.push({ x: 720, y: 545, r: 110, dy: 14 * Math.sin((f - s.drive) / 7) }); p.x = 0.1 * Math.sin((f - s.drive) / 17) + 4 * clamp((f - s.hold + 6) / 6) ** 3 * 0; } else car.position.set(0, 0, 0);
    const road = on(s.drive - 4, s.hold) ? pop(f, s.drive, s.hold) : 0, run = (f - s.drive) * 0.07;
    trees.forEach((g, i) => { const x = 1.9 - ((((run + i * 0.95) % 4.75) + 4.75) % 4.75); show(g, road * (0.8 + 0.25 * (i % 3)) * smooth((1.75 - Math.abs(x)) / 0.35)); g.position.set(x, 0, -1.1 - 0.35 * (i % 2)); });
    dashes.forEach((m, i) => { const x = 1.9 - ((((run * 1.35 + i * 0.6) % 4.2) + 4.2) % 4.2); show(m, road * smooth((1.75 - Math.abs(x)) / 0.35)); m.position.set(x, 0.006, 0.62); });

    // 샀다: 상자가 두 팔에 떨어지고 무게에 눌린다. 집에는 똑같은 상자가 셋
    const [, by] = hero.at(512, 748), bought = f >= s.hold - 12 && f < s.drop, small = on(s.grab, s.look); show(mine, small ? 0.8 : bought && f >= s.hold - 2 ? 1 : 0); mine.position.set(0, by + (small ? 0.03 : 1.6 * fall(f, s.hold + 5, 9)), 0.03 + 0.12);
    if (name === 'hold' && !small) { p.squash = jelly(f - s.hold - 5, 0.13); p.bends.push({ x: 340, y: 650, r: 110, dy: 60 * jelly(f - s.hold - 5, 0.5) }, { x: 690, y: 650, r: 110, dy: 60 * jelly(f - s.hold - 5, 0.5) }); p.y = 0; }
    old.forEach((g, i) => { const at = s.drop + i * half; show(g, on(at - 10, s.go) ? 1 - clamp((f - s.go + 6) / 6) ** 2 : 0); g.position.set(1.02 + [0, 0.05, -0.03][i], 0.4 * i + 1.7 * fall(f, at, 10), -0.1); g.rotation.y = [-0.25, 0.1, -0.12][i]; });
    show(last, on(s.drop, s.go) ? 1 - clamp((f - s.go + 6) / 6) ** 2 : last.visible ? last.scale.x : 0); if (on(s.drop, s.go)) { last.scale.multiplyScalar(1.28); last.position.set(-1, 0, 0); last.rotation.y = 0.3; }
    if (name === 'shrug') { const u = smooth((f - s.drop - 2 * BEAT + 3) / 5) * (1 - smooth((f - s.drop - 3 * BEAT) / 10)); p.bends.push({ x: 180, y: 490, r: 130, dy: -34 * u }, { x: 850, y: 490, r: 130, dy: -34 * u }, { x: 345, y: 470, r: 110, dy: -14 * u }, { x: 690, y: 470, r: 110, dy: -14 * u }); }
    if (name === 'fold') p.head = -22 * smooth((f - s.fold - 2 * BEAT + 4) / 5) * (1 - smooth((f - s.fold - 3 * BEAT) / 8));
    hero.place(p);
  }

  let ready = false;
  function overlay(frameNo) {
    update(frameNo); if (ready) return; ready = true;
    document.querySelectorAll('.caption').forEach((el, i) => { const big = i === 8; el.style.fontSize = `${big ? 84 : i ? 64 : 68}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + (big ? 14 : 0)}px`; if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`); });
  }
  return { update, overlay };
}
