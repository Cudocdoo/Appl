// "생각하는 팔": 머리에 있던 빛 알갱이의 3분의 2가 빠져나와 여덟 팔에서 다시 켜진다.
import * as THREE from 'three';

export const look = { targetY: 0.36, captionTop: 1185, shadowOpacity: 0.3, environment: 'studio', samples: 32 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const DEG = Math.PI / 180;

// ── 팔: 짧은 마디가 이어진 사슬. 마디마다 꺾인 각도만 정하면 모양이 나온다 ──
const SEG = 44, RING = 14, LENGTH = 1.2, HIP = 0.27, HIP_Y = 0.27;
const thick = (t) => 0.15 * (1 - t) ** 0.8 + 0.022;
// 팔 번호 → 정면(0도)에서 벌어진 각도. 짝수는 왼쪽, 홀수는 오른쪽. 뒤로 숨는 팔이 없게 앞쪽으로 모은다
const AIM = [22, 56, 88, 116];
const pairOf = (i) => i >> 1, sideOf = (i) => (i % 2 ? 1 : -1);
// 자세: 뿌리, 가운데, 끝의 위아래 각도 / 옆으로 도는 각도 / 끝이 옆으로 말리는 각도 / 물결 크기
const POSE = (base, mid, tip, yaw = 0, bend = 0, wave = 0, stretch = 1) => [base, mid, tip, yaw, bend, wave, stretch];
const REST = [POSE(-62, 2, 120, 0, 15), POSE(-58, 2, 150, 0, 25), POSE(-55, 3, 135, 0, 30), POSE(-50, 5, 160, -12, 30)];
const OPEN = [POSE(-45, 4, 60, 4, 10), POSE(-32, 8, 75, 4, 0), POSE(-10, 26, 95, 0, 0), POSE(10, 58, 105, -14, 0)];
const AIR = POSE(-50, -72, -95, 0, 0);
const blend = (a, b, t) => a.map((x, k) => mix(x, b[k], t));

// 여덟 가지 춤. b는 박자, 돌려주는 값은 그 순간의 자세
const DANCES = [
  (b, o) => POSE(-40, 10, 190 - 150 * Math.cos(Math.PI * b), 0, 0),                                              // 말기
  (b, o) => POSE(-28, 14, 40, 0, 0, 1),                                                                          // 물결
  (b, o) => { const up = Math.abs(Math.sin(Math.PI * b)) ** 0.7; return POSE(-20 + 22 * up, 46 * up - 6, 70 * up - 12, 0, 0); }, // 두드리기
  (b, o) => { const r = 0.5 - 0.5 * Math.cos(Math.PI * b); return POSE(12, 62, 74 + 70 * r, -14, 0, 0, 1 + 0.1 * (1 - r)); },   // 뻗기
  (b, o) => POSE(-14 + 10 * Math.sin(Math.PI * b), 34, 110 + 70 * Math.sin(Math.PI * b), 0, 80 * Math.cos(Math.PI * b)),       // 돌리기
  (b, o) => POSE(-6, 28, 60 + 170 * Math.exp(-3.2 * (b % 1)), 0, 0),                                             // 튕기기
  (b, o) => POSE(14, 60 + 24 * Math.sin(2 * Math.PI * b), 95 - 60 * Math.sin(2 * Math.PI * b), -14, 0),         // 흔들기
  (b, o) => POSE(6, 46, 250 + 60 * Math.sin(Math.PI * b), -10, 40, 0.5),                                       // 꼬기
];
const DANCER = [0, 1, 2, 5, 4, 7, 3, 6]; // 팔마다 맡은 춤. 위로 드는 팔이 큰 춤을 춘다
const ORDER = [6, 7, 4, 5, 2, 3, 0, 1];  // 알갱이 묶음과 춤이 찾아가는 차례 (뒤쪽 팔부터)

function createArm(skin, i) {
  const geometry = new THREE.BufferGeometry();
  const count = (SEG + 1) * RING, index = [];
  for (const name of ['position', 'normal']) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  for (let k = 0; k < SEG; k++) for (let j = 0; j < RING; j++) {
    const a = k * RING + j, b = k * RING + ((j + 1) % RING);
    // 왼팔은 오른팔을 거울에 비춘 모양이라 면의 앞뒤도 뒤집는다
    index.push(...(sideOf(i) > 0 ? [a, b, a + RING, b, b + RING, a + RING] : [a, a + RING, b, b, a + RING, b + RING]));
  }
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, skin);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const line = Array.from({ length: SEG + 1 }, () => ({ at: new THREE.Vector3(), along: new THREE.Vector3(), under: new THREE.Vector3(), r: 0 }));
  return { mesh, line };
}

const side = new THREE.Vector3(), dir = new THREE.Vector3(), spot = new THREE.Vector3();
function bendArm(arm, i, pose, beat, lift) {
  const [base, mid, tip, yaw, bend, wave, stretch] = pose, s = sideOf(i);
  const p = arm.mesh.geometry.attributes.position.array, n = arm.mesh.geometry.attributes.normal.array;
  const aim = AIM[pairOf(i)] * DEG;
  spot.set(s * HIP * Math.sin(aim), HIP_Y, HIP * Math.cos(aim));
  const step = (LENGTH * stretch) / SEG;
  for (let k = 0; k <= SEG; k++) {
    const t = k / SEG, joint = arm.line[k];
    const swell = wave * Math.min(1, t * 2);
    const pitch = (t < 0.42 ? mix(base, mid, smooth(t / 0.42)) : mix(mid, tip, ((t - 0.42) / 0.58) ** 1.5)) * DEG + swell * 0.95 * Math.sin(7.5 * t - Math.PI * beat);
    const turn = aim + (yaw * t + bend * t * t) * DEG;
    dir.set(s * Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch));
    joint.r = thick(t);
    if (k) spot.addScaledVector(dir, step);
    if (spot.y < joint.r - lift) spot.y = joint.r - lift; // 바닥을 뚫지 않는다
    joint.at.copy(spot); joint.along.copy(dir);
    side.set(s * Math.cos(turn), 0, -Math.sin(turn));
    joint.under.crossVectors(side, dir).normalize();
    if (s < 0) joint.under.negate();
    for (let j = 0; j < RING; j++) {
      const a = (j / RING) * 2 * Math.PI, q = (k * RING + j) * 3, cu = Math.cos(a), cs = Math.sin(a);
      const nx = joint.under.x * cu + side.x * cs, ny = joint.under.y * cu + side.y * cs, nz = joint.under.z * cu + side.z * cs;
      n[q] = nx; n[q + 1] = ny; n[q + 2] = nz;
      p[q] = spot.x + nx * joint.r; p[q + 1] = spot.y + ny * joint.r; p[q + 2] = spot.z + nz * joint.r;
    }
  }
  arm.mesh.geometry.attributes.position.needsUpdate = arm.mesh.geometry.attributes.normal.needsUpdate = true;
}
const jointAt = (arm, t) => arm.line[Math.round(clamp(t) * SEG)];

// ── 머리 ──
const HEAD = { y: 0.93, rx: 0.6, ry: 0.63, rz: 0.56 };
function createHead(skin) {
  const head = new THREE.Group();
  const add = (geometry, material, x, y, z) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; head.add(m); return m; };
  add(new THREE.SphereGeometry(1, 64, 48), skin, 0, HEAD.y, 0).scale.set(HEAD.rx, HEAD.ry, HEAD.rz);
  // 머리에서 팔로 이어지는 목과 치마
  const neck = [[0.42, 0.72], [0.36, 0.52], [0.35, 0.4], [0.4, 0.28], [0.43, 0.19], [0.36, 0.13], [0.001, 0.12]].map(([r, y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(new THREE.SplineCurve(neck.reverse()).getPoints(40), 64), skin, 0, 0, 0);
  const white = new THREE.MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.2, clearcoat: 1 }), dark = new THREE.MeshPhysicalMaterial({ color: '#1d1d1f', roughness: 0.15, clearcoat: 1 });
  const eyes = [-1, 1].map((s) => {
    const eye = new THREE.Group();
    eye.position.set(s * 0.235, 0.61, 0.475); eye.rotation.y = s * 0.28;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 24), white); ball.scale.z = 0.7;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.074, 32, 24), dark); pupil.scale.set(1.15, 0.8, 0.5); pupil.position.z = 0.062; // 문어의 눈동자는 가로로 길다
    eye.add(ball, pupil); head.add(eye);
    return { eye, pupil };
  });
  return { head, eyes };
}

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const skin = new THREE.MeshPhysicalMaterial({ color: tl.object.color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const octopus = new THREE.Group();
  const { head, eyes } = createHead(skin);
  const arms = Array.from({ length: 8 }, (_, i) => createArm(skin, i));
  octopus.add(head, ...arms.map((a) => a.mesh));
  scene.add(octopus);

  // 빨판
  const CUPS = 11;
  const cups = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffd3c4', roughness: 0.6 }), 8 * CUPS);
  cups.frustumCulled = false; octopus.add(cups);

  // 알갱이 96개. 셋 중 하나(32개)는 끝까지 머리에 남고, 나머지 64개는 팔마다 8개씩 간다
  const grains = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshStandardMaterial({ roughness: 0.35 }), 96);
  grains.frustumCulled = false; scene.add(grains);
  const middle = new THREE.Vector3(0, 0.5, 1).normalize(), right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(middle, right);
  const movers = [];
  const seeds = Array.from({ length: 96 }, (_, i) => {
    const c = 1 - (1 - Math.cos(74 * DEG)) * ((i + 0.5) / 96), q = Math.sqrt(1 - c * c), a = i * Math.PI * (3 - Math.sqrt(5));
    const d = new THREE.Vector3().addScaledVector(middle, c).addScaledVector(right, q * Math.cos(a)).addScaledVector(up, q * Math.sin(a));
    const spotOnHead = new THREE.Vector3(d.x * HEAD.rx, HEAD.y + d.y * HEAD.ry, d.z * HEAD.rz);
    const g = { i, spotOnHead, stay: false };
    return g;
  });
  // 남는 32개는 서로 가장 먼 것부터 골라 머리에 고르게 퍼지게 한다
  for (let n = 0, pick = seeds[0]; n < 32; n++) {
    pick.stay = true;
    const gap = (g) => Math.min(...seeds.filter((o) => o.stay).map((o) => o.spotOnHead.distanceTo(g.spotOnHead)));
    pick = seeds.map((g) => [gap(g), g]).sort((a, b) => b[0] - a[0])[0][1];
  }
  movers.push(...seeds.filter((g) => !g.stay));
  movers.forEach((g, k) => { g.group = k % 8; g.slot = k >> 3; g.arm = ORDER[g.group]; });

  const wrap = (d) => ((d + N / 2) % N + N) % N - N / 2; // 원형 시계에서 가장 가까운 거리
  const spring = (t, power) => (t < -0.6 || t > 40 ? 0 : power * smooth((t + 0.6) / 2.2) * Math.exp(-t / 3.4) * Math.cos(t * 0.72));
  // 박자에 가장 납작하고, 그 앞에서 미리 살짝 올라간다
  const hits = [[0, 0.16], [s.burst, 0.13], [s.together, 0.15], ...s.nods.map((f) => [f, 0.05]), ...s.slaps.map((f) => [f, 0.06]), ...s.sides.map((f) => [f, 0.07])];
  const squashAt = (f) => hits.reduce((sum, [at, power]) => { const d = wrap(f - at); return sum + spring(d, power) - (d < 0 && d > -7 ? 0.4 * power * Math.sin(Math.PI * (d + 7) / 7) : 0); }, 0);
  const hop = (f, start, end, height) => { const p = (f - start) / (end - start); return p > 0 && p < 1 ? height * 4 * p * (1 - p) : 0; };
  const heightAt = (f) => hop(f, s.jump, N, 0.62) + hop(f, s.together - 12, s.together, 0.4);

  const eye = camera.position.y, PIXEL = 180 * Math.cos(13 * DEG);
  const levelAt = (f) => s.stage.reduce((now, { from, to, level }) => mix(now, level, smooth((f - from) / (to - from))), 0);
  const lineLevel = (f) => s.stage.filter(({ from }) => from <= f).at(-1)?.level ?? 0;

  function poseOf(i, f) {
    const pair = pairOf(i), rest = REST[pair], open = OPEN[pair], turn = ORDER.indexOf(i), beat = f / BEAT;
    let pose = rest;
    // 숨 쉬듯 박자마다 끝이 까딱인다
    const live = f >= s.freeze && f < s.burst ? s.freeze : f;
    pose = blend(pose, [pose[0], pose[1] + 3, pose[2] + 32, pose[3], pose[4], 0, 1], 0.5 - 0.5 * Math.cos((2 * Math.PI * live) / BEAT / 2 + i));
    // 갈 곳을 찾는 알갱이를 올려다보며 팔이 하나씩 고개를 든다
    if (turn < 6 && f < s.burst + 8) pose = blend(pose, POSE(-20, 52 + 8 * pair, 118 - 14 * pair, 0, 0), 0.78 * smooth((f - s.perk[turn] + 5) / 6));
    if (i === 3 && f >= s.twitch && f < s.burst) pose = blend(pose, [pose[0], pose[1], pose[2] + 130, pose[3], pose[4], 0, 1], Math.exp(-(f - s.twitch) / 4) * Math.sin(Math.min(1, (f - s.twitch + 1) / 3) * Math.PI / 2));
    // 빛이 박히는 순간 활짝 펴진다. 조금 넘쳤다 돌아온다
    const e = f - s.burst;
    if (e > -4) pose = blend(pose, open, e < 0 ? 0.35 * smooth((e + 4) / 4) : 1 - 0.65 * Math.exp(-e / 2.2) * Math.cos(e * 0.6));
    // 두 팔씩 바닥을 친다. 박자에 닿도록 미리 든다
    s.slaps.forEach((at, k) => { if (pair === [0, 1, 0][k]) pose = slap(pose, f - at); });
    const d = f - s.dance[turn];
    if (d > -5) pose = blend(pose, DANCES[DANCER[i]](beat, open), smooth((d + 5) / 6));
    s.sides.forEach((at, k) => { if (pair < 2 && sideOf(i) === (k % 2 ? 1 : -1)) pose = slap(pose, f - at); });
    const h = f - s.home[turn];
    if (h > -2) pose = blend(pose, rest, smooth((h + 2) / 12));
    if (h > 10) pose = blend(pose, [rest[0], rest[1] + 3, rest[2] + 32, rest[3], rest[4], 0, 1], (0.5 - 0.5 * Math.cos((2 * Math.PI * f) / BEAT / 2 + i)) * smooth((h - 10) / 8));
    // 떠 있을 때는 팔이 아래로 늘어진다
    const air = Math.max(smooth((f - s.jump) / 4) * (1 - smooth((f - N + 3) / 3)), 0.55 * smooth((f - s.together + 11) / 4) * (1 - smooth((f - s.together + 3) / 3)));
    return blend(pose, AIR, 0.8 * air);
  }
  const slap = (pose, d) => (d < -9 || d > 10 ? pose
    : d < 0 ? blend(pose, POSE(6, 50, 70), Math.sin((Math.PI * (d + 9)) / 9) ** 0.8)
    : blend(pose, POSE(-34, 0, 8), Math.exp(-d / 5)));

  const at = new THREE.Vector3(), was = new THREE.Vector3(), goal = new THREE.Vector3(), front = new THREE.Vector3(), q = new THREE.Quaternion(), size = new THREE.Vector3(), m = new THREE.Matrix4(), tint = new THREE.Color();
  const LIT = new THREE.Color(1.75, 0.98, 0.06), OFF = new THREE.Color('#a9adb4'), Z = new THREE.Vector3(0, 0, 1);
  const onHead = (g, out) => out.copy(g.spotOnHead).applyMatrix4(head.matrixWorld);
  function onArm(g, out) {
    const joint = jointAt(arms[g.arm], 0.2 + 0.105 * g.slot);
    front.set(0, 0.55, 1).addScaledVector(joint.along, -joint.along.dot(front.set(0, 0.55, 1))).normalize(); // 카메라에서 보이는 쪽
    return out.copy(joint.at).addScaledVector(front, joint.r * 0.94).applyMatrix4(octopus.matrixWorld);
  }
  function floating(g, f, out) { // 머리 위에서 여덟 묶음이 천천히 돈다
    const t = Math.min(f, s.freeze), a = (g.group / 8) * 2 * Math.PI + (t - s.leave[0]) * 0.022, b = g.slot * 2.4 + t * 0.03, r = 0.055 + 0.03 * g.slot ** 0.7;
    return out.set(1.05 * Math.cos(a) + r * Math.cos(b), 2.14 + 0.3 * Math.sin(a) + r * Math.sin(b) + 0.03 * Math.sin((Math.PI * t) / BEAT + g.group), 0.25 * Math.sin(a + 1));
  }

  function placeGrain(g, f) {
    const pulse = [s.dim, ...s.blinks, ...s.nods, ...s.sides, s.together, s.burst, 0].reduce((v, b) => { const d = wrap(f - b); return d >= 0 ? Math.max(v, Math.exp(-d / 5)) : v; }, 0);
    let light = 1, r = 0.036;
    if (g.stay) onHead(g, at);
    else {
      const leave = s.leave[g.group], home = s.home[g.group];
      light = 1 - smooth((f - s.dim + 1) / 4) * (1 - smooth((f - s.burst + 2) / 2));
      if (f < leave) onHead(g, at);
      else if (f < s.burst) {
        const out = clamp((f - leave) / 9), ease = 1 - (1 - out) ** 2.4;
        onHead(g, was); floating(g, f, goal);
        at.lerpVectors(was, goal, ease); at.z += 0.5 * Math.sin(Math.PI * ease) * 0.6;
        const fall = clamp((f - s.burst + 6 - 0.25 * (g.slot % 4)) / 6) ** 2;
        if (fall > 0) { onArm(g, goal); at.lerp(goal, clamp(fall)); }
        r = mix(0.036, 0.042, ease);
      } else if (f < home) onArm(g, at);
      else { // 빛이 머리로 돌아간다. 반 박자 뒤에 닿는다
        const back = smooth((f - home - 0.3 * g.slot) / (BEAT / 2 - 2.4 + 0.001));
        onArm(g, was); onHead(g, goal); at.lerpVectors(was, goal, back); at.z += 0.35 * Math.sin(Math.PI * back);
      }
    }
    r *= 1 + 0.28 * pulse * light;
    m.compose(at, q.identity(), size.setScalar(r)); grains.setMatrixAt(g.i, m);
    grains.setColorAt(g.i, tint.lerpColors(OFF, LIT, light * (0.86 + 0.14 * pulse)));
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, beat = f / BEAT;
    camera.position.y = eye + levelAt(f) / PIXEL;
    const squash = squashAt(f), height = heightAt(f);
    octopus.position.y = height;
    head.scale.set(1 + 0.45 * squash, 1 - squash, 1 + 0.45 * squash);
    // 3박에 갸웃한다. 춤출 때는 가만히 좌우로 끄덕인다
    const tilt = smooth((f - s.tilt[0]) / 8) * (1 - smooth((f - s.tilt[1] + 4) / 6));
    const sway = smooth((f - s.dance[0]) / 16) * (1 - smooth((f - s.home[0]) / 32));
    head.rotation.z = -0.17 * tilt + 0.05 * sway * Math.sin(Math.PI * beat);
    // 알갱이가 떠 있는 동안 올려다본다
    const gaze = smooth((f - s.leave[0]) / 8) * (1 - smooth((f - s.burst + 2) / 4));
    head.rotation.x = -0.1 * gaze;
    eyes.forEach(({ pupil }) => { pupil.position.y = 0.034 * gaze + 0.02 * tilt; pupil.position.x = 0.022 * gaze * Math.sin(Math.min(f, s.freeze) * 0.09) + 0.02 * tilt; });
    octopus.updateMatrixWorld(true);

    arms.forEach((arm, i) => {
      bendArm(arm, i, poseOf(i, f), beat, height);
      for (let k = 0; k < CUPS; k++) {
        const t = 0.2 + 0.07 * k, joint = jointAt(arm, t), r = joint.r * 0.42;
        at.copy(joint.at).addScaledVector(joint.under, joint.r * 0.97);
        m.compose(at, q.setFromUnitVectors(Z, joint.under), size.set(r, r, r * 0.45));
        cups.setMatrixAt(i * CUPS + k, m);
      }
    });
    cups.instanceMatrix.needsUpdate = true;
    seeds.forEach((g) => placeGrain(g, f));
    grains.instanceMatrix.needsUpdate = grains.instanceColor.needsUpdate = true;
  }

  let lines;
  function overlay() {
    if (lines) return;
    lines = [...document.querySelectorAll('.caption')]; // 휴대폰에서 잘 읽히게 이 영상만 글자를 키운다
    lines.forEach((line, i) => {
      const { style, words } = tl.captions[i];
      line.style.fontSize = `${{ title: 82, sub: 34, 'sub source': 28 }[style] ?? 64}px`;
      if (style?.startsWith('sub')) line.style.marginTop = style === 'sub' ? '84px' : '130px';
      line.style.top = `${look.captionTop + lineLevel(words[0].frame)}px`;
    });
  }
  return { update, overlay };
}
