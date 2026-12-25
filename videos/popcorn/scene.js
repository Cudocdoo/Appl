// "팝콘이 비싼 진짜 이유": 시소 위에서는 높이가 곧 값이다. 팝콘을 내리면 표가 올라간다.
// 산호색은 동전에만 쓴다. 표와 통에는 글자를 넣지 않아 다른 언어로도 그대로 쓸 수 있다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                     // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.62, SIDE_X = 0.82;              // 처음과 마지막: 나무늘보는 왼쪽, 그 편의 물건은 오른쪽
const COIN = 0.1;                                  // 동전 두께
const PIVOT = 0.56, ARM = 0.98, HIGH = 0.33;       // 시소 받침 높이, 물건이 앉는 거리, 가장 기운 각도
const PILE = 1.08;                                 // 극장 더미와 배급사 더미의 자리

function createBucket() {
  const group = new THREE.Group();
  const stripes = drawing(8, 1, 128, (pen, w, h) => {
    for (let i = 0; i < 24; i++) { pen.fillStyle = i % 2 ? '#fdfdfd' : '#b9bec9'; pen.fillRect((i * w) / 24, 0, w / 24 + 1, h); }
  });
  const body = put(group, new THREE.CylinderGeometry(0.42, 0.31, 0.82, 72, 1, true), plastic('#ffffff', { map: stripes, side: THREE.DoubleSide }), 0, 0.41, 0);
  body.rotation.y = 0.13;
  put(group, new THREE.CylinderGeometry(0.31, 0.31, 0.02, 48), matte('#dfe2e8'), 0, 0.011, 0);
  const rim = put(group, new THREE.TorusGeometry(0.42, 0.018, 12, 72), plastic('#eceef2'), 0, 0.82, 0);
  rim.rotation.x = Math.PI / 2;
  const heap = kernels(46); group.add(heap);
  const m = new THREE.Object3D();
  for (let i = 0; i < 46; i++) {                   // 해바라기 씨처럼 고르게 흩어 둥근 더미를 만든다
    const r = 0.37 * Math.sqrt((i + 0.5) / 46), a = i * 2.39996;
    m.position.set(r * Math.cos(a), 0.84 + 0.2 * (1 - (r / 0.4) ** 2) + 0.03 * random(i, 1), r * Math.sin(a));
    m.rotation.set(6 * random(i, 2), 6 * random(i, 3), 6 * random(i, 4)); m.scale.setScalar(0.9 + 0.25 * random(i, 5)); m.updateMatrix();
    heap.setMatrixAt(i, m.matrix);
  }
  return group;
}

// 팝콘 한 알: 둥근 덩어리 다섯과 가운데 노란 껍질
function kernels(count) {
  const parts = [[0, 0.03, 0, 0.052], [0.05, 0, 0.012, 0.046], [-0.045, 0.008, 0.022, 0.047], [0.008, -0.008, 0.05, 0.044], [-0.01, 0.0, -0.048, 0.046], [0.01, -0.04, 0, 0.034]];
  const at = [], normal = [], paint = [], index = [];
  parts.forEach(([x, y, z, r], n) => {
    const s = new THREE.SphereGeometry(r, 14, 10), base = at.length / 3, c = new THREE.Color(n === 5 ? '#e2ab4c' : n % 2 ? '#fff3d3' : '#fbe7b4');
    for (let i = 0; i < s.attributes.position.count; i++) {
      at.push(s.attributes.position.getX(i) + x, s.attributes.position.getY(i) + y, s.attributes.position.getZ(i) + z);
      normal.push(s.attributes.normal.getX(i), s.attributes.normal.getY(i), s.attributes.normal.getZ(i)); paint.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < s.index.count; i++) index.push(s.index.getX(i) + base);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setIndex(index);
  const m = new THREE.InstancedMesh(g, matte('#ffffff', { vertexColors: true, roughness: 0.7 }), count);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

// 영화표: 양옆이 둥글게 파이고 뜯는 선이 있는 종이. 바닥이 0, 폭 0.86, 높이 0.46
function createTicket() {
  const W = 0.43, H = 0.46, r = 0.07, c = 0.035, p = new THREE.Shape();
  p.moveTo(-W + c, 0); p.lineTo(W - c, 0); p.quadraticCurveTo(W, 0, W, c);
  p.lineTo(W, H / 2 - r); p.absarc(W, H / 2, r, -Math.PI / 2, -Math.PI * 1.5, true); p.lineTo(W, H - c); p.quadraticCurveTo(W, H, W - c, H);
  p.lineTo(-W + c, H); p.quadraticCurveTo(-W, H, -W, H - c);
  p.lineTo(-W, H / 2 + r); p.absarc(-W, H / 2, r, Math.PI / 2, -Math.PI / 2, true); p.lineTo(-W, c); p.quadraticCurveTo(-W, 0, -W + c, 0);
  const group = new THREE.Group(), ink = matte('#b8934f');
  put(group, new THREE.ExtrudeGeometry(p, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 24 }), matte('#f5dfa8'), 0, 0.008, -0.025);
  for (const z of [0.035, -0.035]) {
    for (let i = 0; i < 6; i++) put(group, box(0.012, 0.036, 0.004, 0.001), ink, 0.2, 0.06 + i * 0.07, z);
    const play = new THREE.Shape(); play.moveTo(-0.06, -0.085); play.lineTo(0.09, 0); play.lineTo(-0.06, 0.085); play.closePath();   // 재생 표시: 글자 없이 "영화"
    put(group, new THREE.ShapeGeometry(play), matte('#b8934f', { side: THREE.DoubleSide }), -0.12, 0.238, z);
  }
  return group;
}

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const bucket = createBucket(), ticket = createTicket(); scene.add(bucket, ticket);

  const seesaw = new THREE.Group(), grey = plastic('#cfd3db'); scene.add(seesaw);
  const wedge = new THREE.Shape(); wedge.moveTo(-0.27, 0); wedge.lineTo(0.27, 0); wedge.lineTo(0.03, PIVOT - 0.05); wedge.lineTo(-0.03, PIVOT - 0.05); wedge.closePath();
  put(seesaw, new THREE.ExtrudeGeometry(wedge, { depth: 0.34, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }), plastic('#aeb4c0'), 0, 0.015, -0.17);
  const plank = put(seesaw, box(2.86, 0.07, 0.5, 0.03), grey, 0, PIVOT, 0);

  const profile = [[0, -0.048], [0.07, -0.048], [0.085, -0.034], [0.17, -0.034], [0.185, -0.048], [0.218, -0.048], [0.23, -0.036], [0.23, 0.036], [0.218, 0.048], [0.185, 0.048], [0.17, 0.034], [0.085, 0.034], [0.07, 0.048], [0, 0.048]].map(([r, y]) => new THREE.Vector2(r, y));
  const coins = new THREE.InstancedMesh(new THREE.LatheGeometry(profile, 56), plastic('#f0654a', { roughness: 0.4 }), 20);
  coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; scene.add(coins);
  const flying = kernels(6); scene.add(flying);

  // at에 딱 도착한다
  const rise = (f, at, len = 7) => smooth((f - at + len) / len);
  const hits = (f, times, power) => times.reduce((sum, t) => sum + spring(f - t, power), 0);
  // 자리 옮기기: keys는 [도착 프레임, 걸리는 프레임, 튀는 높이, 자리(f)]. 자리는 { x, y, z, a(기울기), k(크기) }
  const travel = (f, keys) => {
    let now = keys[0][3](f);
    for (const [at, len, hop, place] of keys.slice(1)) {
      if (f <= at - len) break;
      const t = clamp((f - at + len) / len), e = hop ? t : smooth(t), to = place(f), next = {};
      for (const key of ['x', 'y', 'z', 'a', 'k']) next[key] = mix(now[key] ?? (key === 'k' ? 1 : 0), to[key] ?? (key === 'k' ? 1 : 0), e);
      next.y += hop * 4 * t * (1 - t);
      now = next;
    }
    return now;
  };
  const still = (x, y = 0, z = 0, k = 1) => () => ({ x, y, z, a: 0, k });

  // 시소의 기울기. 0보다 크면 팝콘(왼쪽)이 높다 = 비싸다
  const LEAN = [[s.seat, -0.2, 4], [s.weigh, HIGH, 4], [s.back - 20, 0, 1], [s.seat2, -0.2, 4], [s.weigh2, HIGH, 4], [s.steps[0], 0.24, 5], [s.steps[1], 0.16, 5], [s.steps[2], 0.08, 5], [s.steps[3], 0, 5],
    [s.up, -HIGH, 5], [s.give[0], -0.12, 5], [s.give[1], 0.1, 5], [s.give[2], HIGH, 5]];
  function lean(f) {
    let a = 0;
    for (const [at, to, len] of LEAN) { const e = clamp((f - at + len) / len); a = mix(a, to, e * e); a += spring(f - at, Math.abs(to) >= HIGH ? 0.05 * -Math.sign(to) : 0.025); }
    for (const t of s.twitch) a -= 0.035 * Math.sin(Math.PI * clamp((f - t + 4) / 12));
    return a;
  }
  const onPlank = (u, lift = 0) => (f) => {
    const a = lean(f), up = 0.036 + lift;
    return { x: u * Math.cos(a) + up * Math.sin(a), y: PIVOT - u * Math.sin(a) + up * Math.cos(a), z: 0, a: -a, k: 0.86 };
  };
  const set = (group, p, squash = 0) => {
    group.visible = p.k > 0.002;
    group.position.set(p.x, p.y, p.z); group.rotation.set(0, p.turn ?? 0, p.a);
    const k = Math.max(p.k, 1e-4); group.scale.set(k * (1 + squash * 0.5), k * (1 - squash), k * (1 + squash * 0.5));
  };

  const m = new THREE.Object3D();
  // stand: 1이면 앞을 보고 서고, 0이면 눕는다
  const coin = (i, { x, y, z = 0, a = 0, k = 1 }, stand = 0) => {
    m.position.set(x, y, z); m.rotation.set(stand * Math.PI / 2, stand * 0.5, a, 'YZX'); m.scale.setScalar(Math.max(k, 1e-5)); m.updateMatrix();
    coins.setMatrixAt(i, m.matrix);
  };

  function update(frame) {
    const f = ((frame % N) + N) % N, g = f < N / 2 ? f : f - N;      // g: 처음을 0으로 놓고, 끝부분은 음수로 센다
    // ── 나무늘보 ──
    const here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8), b = (f / BEAT) % 8;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 5.6) / 0.4) * (1 - smooth((b - 6.6) / 0.6)) });

    // ── 처음: 동전이 끼어들 때마다 통이 한 칸씩 높아진다 ──
    const UNDER = [-8, 0, 16, 32, 48], lift = UNDER.reduce((y, t) => y + COIN * 1.25 * rise(g, t, 5), 0);
    UNDER.forEach((t, i) => {
      const come = rise(g, t, 6), above = UNDER.slice(i + 1).reduce((y, u) => y + COIN * 1.25 * rise(g, u, 5), 0);   // 새 동전은 늘 맨 밑으로 들어온다
      const gone = smooth((g - s.leave - 1) / 6);
      coin(i, { x: SIDE_X + 0.75 * (1 - come), y: (COIN * 0.625 + above) * (1 - gone), k: f < s.land || g < 0 ? 1.25 * smooth((g - t + 6) / 3) * (1 - gone) : 0 });
    });

    // ── 시소 ──
    const first = f < s.back - 20, grow = smooth((f - (first ? s.land : s.back) + 9) / 9);
    const out = first ? smooth((f - s.away + 10) / 10) : smooth((f - s.clear + 9) / 9);
    seesaw.visible = grow > 0 && out < 1;                           // 통이 뛰어오른 사이에 바닥에서 솟는다
    seesaw.scale.setScalar(Math.max(grow * (1 - out) * (1 + hits(f, [s.land, s.back], 0.1)), 1e-4)); plank.rotation.z = -lean(f);

    // ── 팝콘 통 ──
    const start = () => ({ x: SIDE_X, y: lift, z: 0, a: 0, k: 1 });
    let p;
    if (g < 0 && g > -60) p = { x: SIDE_X, y: lift + 4.8 * clamp((-16 - g) / 13) ** 2, z: 0, a: 0, k: g < -30 ? 0 : 1 };
    else if (f < s.away) p = travel(f, [[0, 0, 0, start], [s.seat, 19, 1.0, onPlank(-ARM)], [s.away, 10, 0, still(0, 0.4, 0, 0)]]);
    else if (f < s.up) { p = travel(f, [[0, 0, 0, still(0, 0, 0, 1.1)], [s.seat2, 19, 1.0, onPlank(-ARM)]]); if (f < s.pop) p.y += 5 * clamp((s.pop - f) / 14) ** 2; if (f < s.pop - 14) p.k = 0; }
    else p = travel(f, [[0, 0, 0, onPlank(-ARM)], [s.clear, 9, 0, still(0, 0.4, 0, 0)]]);
    set(bucket, p, spring(g + 16, 0.16) + hits(g, [0, 16, 32, 48], 0.06) + hits(f, [s.seat, s.pop, s.seat2], 0.16) + hits(f, s.pops, 0.07) + hits(f, [s.up], 0.1) + hits(f, s.steps, 0.05));

    // ── 영화표 ──
    let q;
    if (f < s.coins) {
      q = travel(f, [[0, 0, 0, onPlank(ARM)], [s.front, 14, 0.35, still(0, 0.5, 0.3, 1.45)]]);
      if (f < s.weigh) q.y += 5 * clamp((s.weigh - f) / 12) ** 2;
      if (f < s.weigh - 12) q.k = 0;
      const turn = smooth((f - s.coins + 8) / 8); q.turn = turn * Math.PI * 1.5; q.k *= 1 - turn ** 4;
    } else if (f < s.weigh2 - 12) q = { x: 0, y: 0, z: 0, a: 0, k: 0 };
    else {
      q = travel(f, [[0, 0, 0, onPlank(ARM)], [s.home, 14, 0.5, still(SIDE_X, 0, 0, 1.1)]]);
      if (f < s.weigh2) q.y += 5 * clamp((s.weigh2 - f) / 12) ** 2;
      const t = clamp((f - s.up + 1) / (s.fall - s.up + 1)); q.y += 0.95 * 4 * t * (1 - t); q.turn = Math.PI * 2 * smooth(t);   // 튀어 올랐다가 높은 자리에 내려앉는다
      q.k *= 1 - smooth((f - s.swap + 6) / 8);
    }
    set(ticket, q, hits(f, [s.weigh, s.front, s.weigh2, s.fall, s.home], 0.13) + hits(f, s.give, 0.05));

    // ── 표 값: 동전 여섯 닢이 반으로 갈라져 두 더미가 된다 ──
    const vanish = 1 - smooth((f - s.back + 10) / 8);
    for (let i = 0; i < 6; i++) {
      const mine = i < 3, side = mine ? -1 : 1, slot = mine ? i : i - 3, row = (i - 2.5) * 0.42;
      const go = mine ? s.left : s.right, leave = mine ? s.split : s.part[2 - slot];   // 맨 오른쪽 닢부터 떠난다
      const c = travel(f, [[0, 0, 0, still(0, 0.8, 0.3, 0)], [s.coins + 2, 8, 0, still(row, 0.6, 0, 0.86)], [s.split, 5, 0, still(row + side * 0.1, 0.6, 0, 0.86)],
        ...(mine ? [] : [[leave, 7, 0.25, still(row + 0.3, 0.6, 0, 0.86)]]), [go + slot * 2, 12, 0.35, still(side * PILE, COIN / 2 + slot * COIN)]]);
      const bop = s.bounce.filter((_, n) => (n % 2 === 0) === mine).reduce((y, t) => y + 0.13 * (slot + 1) * Math.max(0, Math.sin(Math.PI * clamp((f - t + 5) / 10))), 0);
      coin(5 + i, { ...c, y: (c.y + bop) * vanish, k: f < s.coins - 6 ? 0 : c.k * vanish }, 1 - smooth((f - go - slot * 2 + 9) / 8));
    }

    // ── 팝콘 값: 튄 팝콘이 날아가며 동전이 되고, 모두 극장 더미에 쌓인다 ──
    s.pops.forEach((at, i) => {
      const t = clamp((f - at + 13) / 13), x = mix(-0.1, -PILE, t), y = mix(1.05, COIN / 2 + (3 + i) * COIN, t) + 1.0 * 4 * t * (1 - t) * 0.62;
      const turned = smooth((t - 0.42) / 0.2), live = f > at - 13 ? 1 : 0;
      coin(11 + i, { x, y: y * vanish, k: live * turned * vanish }, (1 - t) * 4);
      m.position.set(x, y, 0.02); m.rotation.set(t * 5, i, t * 4); m.scale.setScalar(Math.max(live * 1.5 * (1 - turned), 1e-5)); m.updateMatrix(); flying.setMatrixAt(i, m.matrix);
    });

    // ── 팝콘을 산 사람의 동전: 팝콘 곁에 놓였다가 표 쪽으로 건너가 표를 눌러 내린다 ──
    s.pay.forEach((from, i) => {
      const to = s.give[2 - i], scale = 0.72, h = COIN * scale, NEAR = 0.33;
      const c = travel(f, [[0, 0, 0, onPlank(-NEAR, h / 2 + i * h)], [to, 14, 0.7, onPlank(NEAR, h / 2 + (2 - i) * h)]]);
      c.y += 4.6 * clamp((from - f) / 12) ** 2; c.k = scale * (f > from - 12 ? 1 : 0) * (1 - smooth((f - s.clear + 9) / 8));
      coin(17 + i, c);
    });
    coins.instanceMatrix.needsUpdate = true; flying.instanceMatrix.needsUpdate = true;
  }

  let laid = false;
  function overlay() {
    if (laid) return;
    laid = true;
    // 줄마다 [글자 크기, 내려오는 만큼, 옆으로 옮기는 만큼]
    const PLACE = { 0: [92, -8], 1: [92, 102], 6: [34, 122], 8: [34, 122], 10: [128, -20], 11: [34, 170], 14: [32, 122], 16: [38, -150, -PILE], 17: [38, -150, PILE] };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down, side = 0] = PLACE[i] ?? [82, 0], small = size < 40;       // 작은 글씨는 휴대폰에서 읽히게 덜 줄인다
      el.style.fontSize = `${Math.round(size * (small ? Math.max(TEXT, 0.88) : TEXT))}px`; el.style.marginTop = '0';
      el.style.top = `${look.captionTop + down * TEXT}px`;
      if (side) el.style.marginLeft = `${side * 180}px`;                           // 화면 폭 6이 1080px이라 1은 180px
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
