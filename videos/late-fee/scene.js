// "벌금을 매겼더니, 더 늦게 왔습니다": 가방 하나가 아직 데리러 오지 않은 아이 하나다. 가방이 늘면 지각이 는 것이다.
// 걸음의 빠르기가 서두르는 마음이다. 미안할 때는 1/4박마다 뛰고, 돈으로 치른 뒤에는 한 박에 한 걸음 걷는다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createShoe } from '/videos/gym/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCoins, RADIUS, THICK } from '/videos/sloth/coin.js';
import { createClock } from '/web/clock.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                     // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.72, SIDE_X = 0.86;              // 처음과 마지막: 나무늘보와 가방의 자리
const ALONE = 1.12, MANY = 0.78, SHOE = 0.8;       // 가방이 하나일 때와 여럿일 때, 운동화의 크기
const COLORS = [['#8fa3bd', '#7188a6'], ['#a9b8a0', '#8b9d81'], ['#d3c3a5', '#b9a783'], ['#b7a5b8', '#9a869c']];   // 채도를 낮춘다. 산호색은 벌금표와 동전에만
const CORAL = '#f0654a';

// 아이 가방: 바닥이 0, 폭 0.8, 높이 약 1.05. 귀가 달려 있어 아이 것으로 보인다
function createBag([main, deep]) {
  const bag = new THREE.Group(), cloth = plastic(main, { roughness: 0.62, clearcoat: 0.12 }), dark = plastic(deep, { roughness: 0.6, clearcoat: 0.12 });
  put(bag, box(0.8, 0.9, 0.42, 0.19), cloth, 0, 0.46, 0);
  put(bag, box(0.6, 0.4, 0.14, 0.066), dark, 0, 0.27, 0.2);
  const zip = put(bag, new THREE.TorusGeometry(0.3, 0.012, 10, 60, Math.PI), plastic('#f3f1ec'), 0, 0.5, 0.206); zip.castShadow = false;
  for (const side of [-1, 1]) {
    const ear = put(bag, new THREE.SphereGeometry(0.135, 32, 24), cloth, side * 0.27, 0.9, 0); ear.scale.z = 0.62;
    const inner = put(bag, new THREE.SphereGeometry(0.078, 24, 18), dark, side * 0.27, 0.905, 0.062); inner.scale.z = 0.5;
    const strap = put(bag, new THREE.TorusGeometry(0.25, 0.042, 12, 40, Math.PI), dark, side * 0.33, 0.44, -0.12); strap.rotation.set(0, side * 0.75, -side * Math.PI / 2); strap.scale.y = 0.62;
  }
  put(bag, new THREE.TorusGeometry(0.095, 0.027, 12, 32, Math.PI), dark, 0, 0.895, 0);
  return bag;
}

// 선생님의 퇴근 가방: 바닥이 0, 폭 0.8. 이 가방이 나가지 못하는 것이 퇴근을 못 하는 것이다
function createTote() {
  const tote = new THREE.Group(), leather = plastic('#8a7563', { roughness: 0.55, clearcoat: 0.2 }), dark = plastic('#5f4f43', { roughness: 0.5 });
  put(tote, box(0.82, 0.6, 0.3, 0.07), leather, 0, 0.31, 0);
  put(tote, box(0.84, 0.13, 0.32, 0.05), dark, 0, 0.08, 0);
  put(tote, box(0.12, 0.17, 0.03, 0.013), dark, 0, 0.52, 0.155);
  put(tote, new THREE.SphereGeometry(0.026, 20, 14), plastic('#e6dcc8', { roughness: 0.25 }), 0, 0.475, 0.175);
  for (const z of [-0.09, 0.09]) { const strap = put(tote, new THREE.TorusGeometry(0.2, 0.024, 12, 48, Math.PI), dark, 0, 0.58, z); strap.scale.y = 1.5; }
  return tote;
}

// 벌금표: 손잡이에 끈으로 걸린 산호색 꼬리표. 글자 대신 돈 표시만 넣는다
function createTag() {
  const hang = new THREE.Group(), W = 0.36, H = 0.5, C = 0.1, shape = new THREE.Shape();
  hang.position.set(0, 0.97, 0.05);
  shape.moveTo(-W / 2, -H); shape.lineTo(W / 2, -H); shape.lineTo(W / 2, -C); shape.lineTo(W / 2 - C, 0); shape.lineTo(-W / 2 + C, 0); shape.lineTo(-W / 2, -C); shape.closePath();
  const hole = new THREE.Path(); hole.absarc(0, -0.065, 0.026, 0, Math.PI * 2, true); shape.holes.push(hole);
  const card = new THREE.Group(); card.position.set(0, -0.13, 0.27); hang.add(card);
  put(card, new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 3 }), plastic(CORAL, { roughness: 0.45 }));
  const mark = drawing(0.3, 0.3, 900, (pen, w, h) => { pen.fillStyle = '#ffffff'; pen.font = `700 ${h * 0.86}px Pretendard, sans-serif`; pen.fillText('₩', w / 2, h * 0.54); });
  const face = put(card, new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: mark, transparent: true, toneMapped: false }), 0, -0.285, 0.0305); face.castShadow = face.receiveShadow = false;
  for (const side of [-1, 1]) {
    const from = new THREE.Vector3(side * 0.03, 0.02, 0), to = new THREE.Vector3(side * 0.006, -0.19, 0.285), string = put(hang, new THREE.CylinderGeometry(0.008, 0.008, from.distanceTo(to), 8), matte('#f7f5f0'));
    string.position.copy(from).add(to).multiplyScalar(0.5); string.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); string.castShadow = false;
  }
  return hang;
}

export async function createScene({ scene, camera, tl }) {
  await document.fonts.load('700 100px "Pretendard"', '₩');
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const coins = createCoins(scene, 1), time = createClock();
  time.materials.shell.color.set('#dfe3ea'); time.materials.bell.color.set('#aab2c0'); time.materials.face.color.set('#ffffff'); scene.add(time.clock);
  const bags = COLORS.map((c) => { const bag = createBag(c), tag = createTag(); bag.add(tag); scene.add(bag); return { bag, tag }; });
  const tote = createTote(); scene.add(tote);
  const feet = [createShoe(), createShoe()]; scene.add(...feet);
  for (const shoe of feet) shoe.traverse((m) => { if (m.material?.color?.getHexString() === 'cdd4e0') m.material.color.set('#6d7a90'); });   // 흰 배경에 묻히지 않게 진하게

  const rise = (f, at, len = 7) => smooth((f - at + len) / len);                                  // at에 딱 도착한다
  const drop = (f, at, height, len = 9) => height * clamp((at - f) / len) ** 2;                   // at에 바닥에 닿는다
  const hits = (f, times, power) => times.reduce((sum, t) => sum + spring(f - t, power), 0);
  const pulse = (f, power, shift = 0) => spring((((f - shift * BEAT) % BEAT) + BEAT) % BEAT, power);  // 박자마다 작게 튄다

  // ── 걸음: [닿는 때, 닿는 곳]. 두 발이 번갈아 디디고, 마지막에 나란히 선다 ──
  const line = (times, to, stride) => times.map((t, i) => [t, to + stride * (times.length - 1 - i)]);
  const WALKS = [
    { path: line(s.run, 1.4, 0.4), dir: -1, lift: 0.3, until: s.carry[1] },
    { path: s.carry.map((t, i) => [t, 1.4 + 0.42 * Math.max(0, i - 1)]), dir: 1, lift: 0.22, until: s.first },
    { path: line(s.stroll, 1.02, 0.62), dir: -1, lift: 0.2, until: s.home, off: s.home - 8 },
  ];
  function step(path, i, f, lift) {
    const last = path.length - 1;
    let n = i; while (n + 2 <= last && path[n + 2][0] <= f) n += 2;
    if (n === last || f < path[n][0]) return { x: path[n][1], y: 0, u: 0 };
    const [start] = path[Math.min(n + 1, last)], end = n + 2 <= last ? path[n + 2] : [start + (start - path[last - 1][0]), path[last][1]];
    const u = clamp((f - start) / (end[0] - start));
    return { x: mix(path[n][1], end[1], smooth(u)), y: lift * Math.sin(Math.PI * u), u };
  }
  let carryX = 0, carryY = 0;
  function placeFeet(f) {
    const w = WALKS.find(({ path, until }, k) => f >= path[0][0] - (k === 1 ? 0 : 1) && f < until && !(k === 0 && f >= s.carry[0]));
    feet.forEach((shoe) => { shoe.visible = Boolean(w); });
    if (!w) return;
    const k = SHOE * (w.off ? 1 - smooth((f - w.off) / 8) : 1), at = feet.map((_, i) => step(w.path, i, f, w.lift));
    const turn = w.dir > 0 ? smooth((f - s.carry[0]) / BEAT) : 0, end = w.path.at(-1)[0], jolt = w.dir < 0 ? spring(f - end, 0.12) : 0;
    carryX = (at[0].x + at[1].x) / 2; carryY = (at[0].y + at[1].y) / 2;
    feet.forEach((shoe, i) => {
      const { x, y, u } = at[i], hop = w.dir > 0 ? 0.16 * Math.sin(Math.PI * clamp((f - s.carry[0]) / BEAT)) : 0;
      shoe.position.set(x, y + hop, i ? 0.2 : -0.17);
      shoe.rotation.set(0, Math.PI * (1 - turn) + (w.dir < 0 ? 0.32 : 0.32 - 0.64 * turn), Math.sin(Math.PI * u) * (u < 0.5 ? -0.5 : 0.3), 'YXZ');
      shoe.scale.set(Math.max(k * (1 + jolt * 0.4), 1e-4), Math.max(k * (1 - jolt), 1e-4), Math.max(k, 1e-4));
    });
  }

  // ── 가방 ──
  const ROW = [-1.08, -0.36, 0.36, 1.08], PAIR = [-0.9, -0.18];
  const ARRIVE = [s.first, s.second, s.third, s.fourth], FINE = [s.fine, s.secondFine, s.thirdFine, s.fourthFine];
  function bagAt(i, f) {
    const row = rise(f, s.third - 4, 10);
    if (i === 0 && (f < s.first - 10 || f >= s.home)) {
      const late = f >= s.home, k = late ? 1 : mix(1, ALONE, rise(f, s.leave + 8, 12));
      if (late) return { x: SIDE_X, y: drop(f, s.bag, 3.6), k: f > s.bag - 9 ? k : 0, squash: spring(f - s.bag, 0.16) };
      const t = smooth((f - s.carry[0]) / BEAT), x = mix(SIDE_X, 0.02, rise(f, s.leave + 8, 12));                // 들려서 운동화와 함께 떠난다
      return { x: mix(x, carryX, t), y: t * (0.62 + carryY) + 0.25 * Math.sin(Math.PI * t), k: f < s.first - 14 ? mix(k, 0.9, t) : 0, squash: 0 };
    }
    const gone = i ? 1 - smooth((f - s.single + 4) / 8) : 1 - smooth((f - s.home + 9) / 8), solo = i ? 0 : rise(f, s.single + 14, 14);
    const away = i === 1 && f > s.less && f < s.back - 10 ? (f - s.less) / BEAT : 0;             // 첫 주엔 조금 줄었다: 하나가 통통 뛰어 나갔다가 다시 온다
    const lift = f < s.drop ? 0.62 * smooth((f - s.cancel - 2) / (s.hush - s.cancel)) * (1 - clamp((f - s.drop + 5) / 5) ** 2) : 0;   // 떠날 듯 떠올랐다가, 한꺼번에 쿵
    const nervous = f > s.cancel - 4 * BEAT && f < s.cancel ? 0.05 * Math.abs(Math.sin((Math.PI * f) / BEAT + (i * Math.PI) / 2)) * (1 + (f - s.cancel + 4 * BEAT) / 64) : 0;
    const dance = f > s.drop + 1.8 * BEAT && f < s.single ? 0.14 * Math.max(0, Math.sin(Math.PI * (((f / BEAT + (i % 2)) % 2) - 1))) : 0;    // 번갈아 튄다
    return {
      x: mix(mix(i ? PAIR[i] ?? ROW[i] : mix(0, PAIR[0], rise(f, s.second - 6, 14) - rise(f, s.less + 18, 14) + rise(f, s.back - 4, 14)), ROW[i], row), -0.5, solo) + 2.2 * away ** 1.4, y: drop(f, i === 1 && f > s.back - 10 ? s.back : ARRIVE[i], 3.6) + 0.26 * Math.abs(Math.sin(Math.PI * 2 * away)) + lift + nervous + dance,
      k: f > ARRIVE[i] - 9 ? mix(MANY, ALONE * 0.95, solo) * gone : 0, squash: spring(f - ARRIVE[i], 0.16) + (i === 1 ? spring(f - s.back, 0.16) : 0) + spring(f - s.drop, 0.26), tilt: lift * [0.16, -0.12, 0.12, -0.16][i],
    };
  }
  // 벌금표가 걸려 있는 때: [걸림, 떼어짐]
  const TAGS = [[[s.again - N, s.leave - 4], [s.fine, s.cancel], [s.price, s.home], [s.again, N + s.leave]], ...[1, 2, 3].map((i) => [[FINE[i], s.cancel + i * 2]])];
  function placeBags(f) {
    bags.forEach(({ bag, tag }, i) => {
      const { x, y, k, squash, tilt = 0 } = bagAt(i, f), q = squash + (y < 0.01 ? pulse(f, 0.022) : 0);
      bag.visible = k > 0.002; bag.position.set(x, y, 0); bag.rotation.set(0, -0.16, tilt);
      bag.scale.set(...[1 + q * 0.45, 1 - q, 1 + q * 0.45].map((v) => Math.max(v * k, 1e-4)));
      const on = TAGS[i].find(([from, to]) => f > from - 7 && f < to + 9);
      tag.visible = Boolean(on); if (!on) return;
      const [from, to] = on, away = clamp((f - to) / 9);
      tag.position.y = 0.97 + drop(f, from, 1.3, 7) + 2.4 * away * away; tag.scale.setScalar(Math.max(1 - smooth((away - 0.4) / 0.6), 1e-4));
      tag.rotation.set(0, 0, spring(f - from, 0.5) + 0.07 * Math.sin((Math.PI * f) / BEAT) + 0.7 * away * (i % 2 ? -1 : 1));
    });
  }

  // 퇴근 가방: 나가려다 남은 아이 쪽으로 되돌아온다. 아이가 간 뒤에야 따라 나간다
  function placeTote(f) {
    const HOP = 8, out = s.carry[1] + 6, jump = (at) => Math.max(0, Math.sin(Math.PI * clamp((f - at + HOP) / HOP)));
    let x = mix(1, 0.78, rise(f, s.aside + 8, 12)), y = drop(f, s.teacher, 3.6), lean = 0;
    s.tryLeave.forEach((at, i) => {
      const go = rise(f, at + 8, 8) * (1 - rise(f, s.comeBack[i], 8));
      x += 0.5 * go; y += 0.2 * (jump(at + 8) + jump(s.comeBack[i])); lean -= 0.1 * go;
    });
    const leave = Math.max(0, f - out) / BEAT; x += 2.6 * leave ** 1.4; y += leave > 0 ? 0.24 * Math.abs(Math.sin(Math.PI * leave * 2)) : 0;
    tote.visible = f > s.teacher - 9 && f < s.first - 2;
    const q = hits(f, [s.teacher, ...s.tryLeave.map((t) => t + 8), ...s.comeBack], 0.13) + (y < 0.01 ? pulse(f, 0.02) : 0);
    tote.position.set(x, y, -0.42 * rise(f, s.aside + 8, 12)); tote.rotation.set(0, -0.14, lean); tote.scale.set(0.95 * (1 + q * 0.4), 0.95 * (1 - q), 0.95);
  }

  function placeCoin(f) {
    const K = 1.15, spin = clamp((f - s.pay + 9) / 9);
    coins.place(0, { x: 0.3, z: 0.3, y: (THICK * K) / 2 + drop(f, s.pay, 3.4) + 0.05 * Math.abs(hits(f, [s.pay], 1)), a: (1 - spin) * Math.PI, k: f > s.pay - 9 ? K * (1 - smooth((f - s.home + 8) / 7)) : 0 });
    coins.done();
  }

  function placeClock(f) {
    const show = rise(f, s.clock, 7) * (1 - smooth((f - s.carry.at(-1) + 9) / 8)), jolt = spring(f - s.clock, 0.14) + (f > s.clock ? pulse(f, 0.02) : 0);
    time.clock.visible = show > 0.002 && f < N / 2; time.clock.position.set(-1.02, 0, 0); time.clock.rotation.y = 0.2;
    time.clock.scale.set(...[1 + jolt * 0.4, 1 - jolt, 1].map((v) => Math.max(v * show * 0.86, 1e-4)));
    const beat = f / BEAT, tick = Math.floor(beat) - 1 + smooth((beat % 1) / 0.25), hours = 4 + ((tick - s.four / BEAT + 1) * 3) / 60 + 12 * smooth((f - s.nextDay) / (1.5 * BEAT));   // 한 박에 3분. 8박에 네 시를 넘기고, 16박에 한 바퀴 돌아 다른 날이 된다
    time.minuteHand.rotation.z = -hours * Math.PI * 2; time.hourHand.rotation.z = (-hours * Math.PI) / 6;
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeFeet(f); placeBags(f); placeTote(f); placeCoin(f); placeClock(f);
  }

  let ready = false;
  function overlay() {
    if (ready) return; ready = true;
    const PLACE = { 0: [92, -8], 1: [92, 102], 12: [128, -20], 14: [82, -8], 15: [82, 102] };          // 줄마다 [글자 크기, 내려오는 만큼]
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [82, 0];
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
