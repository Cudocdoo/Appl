// "소리를, 하나 더": 산호색 소음 물결에 정반대인 파란 물결을 더하면 한 줄로 평평해진다.
// 두 줄의 높이는 실제로 더한 값(noise + 반대 소리)이다. 평평해지는 척하는 그림이 아니다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createNod } from '/videos/sloth/nod.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const CORAL = new THREE.Color('#f0654a'), BLUE = new THREE.Color('#2374f2'), CALM = new THREE.Color('#5b616c');
const BEADS = 43, STEP = 0.066, R = 0.042;         // 줄 하나의 폭은 약 2.8로 화면 폭(6)의 절반을 넘지 않는다
const HIGH = 0.25;                                 // 물결의 높이
const TEXT = 0.75;                                 // 자막 크기. 1이 처음 크기이고, 사용자가 더 작게 해 달라고 했다
const SWAY = 0.4;                                  // 나무늘보가 머리를 미는 폭. 1이 nod.js의 원래 폭이고, 사용자가 반 이하로 줄여 달라고 했다
const X = (i) => (i - (BEADS - 1) / 2) * STEP;

// 특정 제품을 닮지 않은 단순한 헤드폰. 바닥이 0, 높이 약 1.15, 폭 약 1.2
function createHeadphone() {
  const group = new THREE.Group(), shell = plastic('#c9cdd5'), pad = matte('#3f434b'), band = plastic('#b4b9c3');
  const arc = put(group, new THREE.TorusGeometry(0.46, 0.042, 20, 64, Math.PI), band, 0, 0.6, 0);
  arc.scale.set(1, 1.1, 1.5);
  for (const side of [-1, 1]) {
    put(group, new THREE.CapsuleGeometry(0.034, 0.2, 8, 20), band, side * 0.46, 0.53, 0);
    const shape = [[0, 0.09], [0.17, 0.088], [0.24, 0.07], [0.275, 0.025], [0.28, -0.04], [0.26, -0.07], [0, -0.07]].reverse().map(([r, y]) => new THREE.Vector2(r, y));   // 아래에서 위로 돌려야 겉면이 바깥을 본다
    const cup = put(group, new THREE.LatheGeometry(shape, 64), shell, side * 0.5, 0.29, 0);
    cup.rotation.z = -side * Math.PI / 2; cup.scale.set(1, 1, 0.88);
    const cushion = put(group, new THREE.TorusGeometry(0.19, 0.065, 20, 48), pad, side * 0.405, 0.29, 0);
    cushion.rotation.y = Math.PI / 2; cushion.scale.x = 0.88;
  }
  const light = new THREE.MeshStandardMaterial({ color: '#a9aeb8', emissive: BLUE, emissiveIntensity: 0, roughness: 0.4 });
  const mic = put(group, new THREE.SphereGeometry(0.05, 32, 20), light, -0.592, 0.34, 0.0);
  mic.scale.x = 0.4; mic.castShadow = false;
  group.rotation.y = 0.62;                         // 마이크가 있는 왼쪽 덮개를 보이게 돌린다
  return { group, mic, light };
}

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const H = createHeadphone(); scene.add(H.group);

  const bead = new THREE.SphereGeometry(1, 24, 16);
  const line = (count, shadow) => {
    const m = new THREE.InstancedMesh(bead, plastic('#ffffff', { roughness: 0.45 }), count);
    m.frustumCulled = false; m.castShadow = shadow;
    for (let i = 0; i < count; i++) m.setColorAt(i, CORAL);
    scene.add(m);
    return m;
  };
  const noiseLine = line(BEADS, false), antiLine = line(BEADS, false);
  const HITS = 5, small = line(s.knocks.length * HITS, true);
  // 마이크가 소리를 들을 때마다 퍼지는 파란 고리
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 12, 64), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(ring);

  const rise = (f, at, len = 7) => smooth((f - at + len) / len);     // at에 딱 도착한다
  // 프레임과 프레임 사이에서 시작해야 모션 블러 때문에 두 겹으로 찍히지 않는다
  const pulse = (f, times, fade) => times.reduce((top, t) => (f + 0.5 >= t ? Math.max(top, Math.exp(-Math.max(0, f - t) / fade)) : top), 0);
  const m4 = new THREE.Matrix4(), color = new THREE.Color(), micAt = new THREE.Vector3(), inside = new THREE.Vector3(0, 0.45, 0);
  const set = (mesh, i, x, y, z, r) => mesh.setMatrixAt(i, m4.makeScale(r, r, r).setPosition(x, y, z));

  // 소음: 두 박에 한 번 되풀이되어 영상의 끝과 처음이 이어진다
  const noise = (x, f) => {
    const t = (2 * Math.PI * f) / (BEAT * 2), k = 5.6;
    const edge = 0.3 + 0.7 * smooth((1.42 - Math.abs(x)) / 0.4);
    return HIGH * edge * (0.86 * Math.sin(k * x - t) + 0.3 * Math.sin(1.9 * k * x - 2 * t + 0.8));
  };

  function placeActors(f) {
    const here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home, 8);
    const b = (f / BEAT) % 8;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, blink: smooth((b - 5.6) / 0.4) * (1 - smooth((b - 6.6) / 0.6)) });
    // 헤드폰: 5박에 떨어져 닿고, 나무늘보가 돌아오면 자리를 비킨다
    const fall = clamp((s.land - f) / 14), gone = smooth((f - s.home + 11) / 7);
    H.group.visible = f > s.land - 14 && gone < 1;
    const push = spring(f - s.land, 0.2) + 0.05 * pulse(f, s.bops, 3) + 0.05 * pulse(f, [s.emit, ...s.pulses], 3) + 0.03 * pulse(f, s.knocks, 2);
    const size = Math.max(1 - gone, 1e-4);
    H.group.scale.set(size * (1 + push * 0.5), size * (1 - push), size * (1 + push * 0.5));
    H.group.position.set(0.02 * pulse(f, s.knocks, 2.5), 4.6 * fall * fall, 0);
    const on = smooth((f - s.mic + 1) / 3) * (1 - smooth((f - s.suck) / 10));
    const blink = pulse(f, [s.mic, ...s.hear], 5);
    H.light.color.set('#a9aeb8').lerp(BLUE, on); H.light.emissiveIntensity = on * (0.35 + 1.1 * blink);
    H.mic.scale.set(0.4, 1 + 0.4 * on * blink, 1 + 0.4 * on * blink);
    H.group.updateMatrixWorld(true); micAt.setFromMatrixPosition(H.mic.matrixWorld);
    const last = [s.mic, ...s.hear].filter((t) => t <= f).at(-1), k = last === undefined ? 1 : (f - last) / 13;
    ring.visible = k < 1 && f < s.copy;
    ring.position.copy(micAt); ring.quaternion.copy(H.group.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)));
    ring.scale.setScalar(0.05 + 0.27 * smooth(k)); ring.material.opacity = 0.9 * (1 - clamp(k));
  }

  // 작은 구슬(높은 소리)은 덮개에 맞고 튕겨 나온다
  function placeSmall(f) {
    s.knocks.forEach((at, n) => {
      for (let j = 0; j < HITS; j++) {
        const hit = at + j * 0.6, t = f - hit, y0 = 0.34 + 0.055 * (j - 2), wall = -0.6, IN = 13;
        let x = wall + 0.075 * t, y = y0, r = 0.028;
        if (t < 0) r *= smooth((t + IN) / 4);
        else {
          x = wall - (0.045 + 0.02 * random(n * 9 + j, 1)) * t;
          y = Math.max(0.028, y0 + (0.05 + 0.035 * random(n * 9 + j, 2)) * t - 0.0055 * t * t);
          r *= 1 - smooth((t - 10) / 6);
        }
        set(small, n * HITS + j, x, y, 0.36 + 0.02 * (j % 2), t > -IN && t < 16 ? r : 0);
      }
    });
    small.visible = f > s.knocks[0] - 14 && f < s.knocks.at(-1) + 20;
    small.instanceMatrix.needsUpdate = true;
  }

  const LONE = 2.2, MID = 2.2, GAP = 0.78, PASS = 0.34, REST = 1.72, OPEN = 2.42;   // 줄이 머무는 높이
  function placeLines(f) {
    // 두 줄이 한 걸음씩 다가서고, 정적 한 박 동안 포개진다
    const [n1, n2, n3] = s.near;
    let gap = GAP * rise(f, s.copy, 10);
    gap = mix(gap, 0.6, rise(f, n1, 5)); gap = mix(gap, 0.42, rise(f, n2, 5)); gap = mix(gap, 0.26, rise(f, n3, 5));
    const meet = smooth((f - s.stop) / (s.calm - s.stop));
    let sum = meet;                                                  // 1이면 상대의 소리가 온전히 더해진 상태
    s.split.forEach((at, i) => { sum = Math.min(sum, 1 - rise(f, at, 6) * (1 - rise(f, s.join[i], 7))); });
    const parted = f > s.calm ? 1 - sum : 0;
    gap = mix(gap, 0, meet) + 0.62 * parted;
    const center = f < N * 0.98 && f > s.calm ? mix(MID, REST, smooth((f - s.calm) / 6)) + 0.32 * parted : MID;
    const loud = 1 + 0.12 * pulse(f, s.pulses, 5) + 0.3 * smooth((f - n1 + 6) / 40) * (f > s.calm ? 0 : 1) + 0.12 * pulse(f, s.near, 5);
    const crouch = smooth((f - s.crouch + 8) / 8), snap = smooth((f - s.flip + 3.5) / 3.5);
    const sign = f < s.flip ? mix(mix(1, 0.3, crouch), -1, snap) : -1 - spring(f - s.flip, 0.5);   // +1은 똑같은 소리, -1은 정반대
    const dive = smooth((f - s.dive + 4) / 14);

    for (let i = 0; i < BEADS; i++) {
      const x = X(i), wave = noise(x, f) * loud, out = Math.abs(x) / 1.4;
      // ── 산호색 소음 ──
      let y, r = R, nx = x, nz = 0;
      const opening = f < s.pass - 8 || f >= s.again - 2;
      if (opening) {
        const back = smooth((f - s.again - out * 6) / 7), up = smooth((f - s.again - 4) / 16);
        const grow = f < N / 2 ? 1 - smooth((f - s.leave + 4 - out * 3) / 6) : back;
        y = OPEN + noise(x, f) * 1.1 * (f < N / 2 ? 1 : up); r *= grow;
      } else {
        const front = mix(-1.5, 1.6, clamp((f - s.pass + 4) / (2 * BEAT))), lift = rise(f, s.mic, 9);
        r *= smooth((front - x) / 0.12);
        y = mix(PASS, mix(LONE, MID, smooth((f - s.calm) / 4)), lift) ;
        if (f > s.calm) y = center;
        y += gap / 2 + wave + sum * -wave;                          // 소음 + 반대 소리
        y += 0.007 * sum * Math.sin(5.6 * x - (2 * Math.PI * f) / (BEAT * 2)) * smooth((f - s.calm) / 8);   // 0은 아니다: 아주 조금 남는다
        y -= spring(f - s.calm, 0.14) * (1 - out * out);
        // 듣는 동안 네 박에 한 번, 마이크가 줄을 훑고 지나간다
        const scan = f > s.mic && f < s.copy ? Math.exp(-(((x - mix(-1.7, 1.7, ((f - s.mic) / (4 * BEAT)) % 1)) / 0.16) ** 2)) : 0;
        r *= 1 + 0.45 * scan;
        color.copy(CORAL).lerp(BLUE, 0.85 * scan).lerp(CALM, f > s.stop ? smooth(sum * 1.6 - 0.6) : 0);
      }
      if (opening) color.copy(CORAL);
      const leave = f > s.suck - 10 && !opening ? smooth((f - s.suck + 8 - (1 - out) * 6) / 9) : 0;
      if (leave) { nx = mix(x, inside.x, leave); y = mix(y, inside.y, leave); r *= 1 - smooth((leave - 0.55) / 0.4); }
      set(noiseLine, i, nx, y, nz, r); noiseLine.setColorAt(i, color);

      // ── 파란 반대 소리: 마이크에서 날아와 반 박마다 세 알씩 놓인다 ──
      const at = s.copy + Math.floor(i / 3) * (BEAT / 2), come = smooth((f - at + 7) / 7);
      let ax = x, ay = (f > s.calm ? center : MID) - gap / 2 + sign * wave * (1 - sum), az = 0.002, ar = R * come * (1 + spring(f - at, 0.4));
      if (f > s.calm) ay += 0.007 * sum * Math.sin(5.6 * x - (2 * Math.PI * f) / (BEAT * 2)) * smooth((f - s.calm) / 8);
      ay -= spring(f - s.calm, 0.14) * (1 - out * out);
      if (come < 1) { ax = mix(micAt.x, x, come); ay = mix(micAt.y, ay, come) + 0.35 * Math.sin(Math.PI * come); az = mix(micAt.z, 0, come); }
      // 36박: 헤드폰 속으로 들어갔다가 가운데부터 뿜어져 나온다
      const hide = dive * (1 - smooth((f - s.emit - out * 5 + 1) / 8));
      if (f > s.dive - 5 && f < s.emit + 16) { ax = mix(ax, inside.x, hide); ay = mix(ay, inside.y, hide); ar *= 1 - smooth((hide - 0.6) / 0.35); }
      const age = f - (s.pulses.filter((t) => t <= f).at(-1) ?? 1e6);
      if (age >= 0 && f < s.near[0]) ar *= 1 + 0.55 * Math.exp(-(((out * 1.4 - age * 0.13) / 0.16) ** 2));   // 박자마다 가운데에서 바깥으로
      if (leave) { ax = mix(ax, inside.x, leave); ay = mix(ay, inside.y, leave); ar *= 1 - smooth((leave - 0.55) / 0.4); }
      set(antiLine, i, ax, ay, az, ar);
      antiLine.setColorAt(i, color.copy(BLUE).lerp(CALM, f > s.stop ? smooth(sum * 1.6 - 0.6) : 0));
    }
    antiLine.visible = f > s.copy - 8 && f < s.suck + 12;
    noiseLine.visible = f < s.leave + 8 || (f > s.pass - 6 && f < s.suck + 12) || f > s.again - 1;
    for (const m of [noiseLine, antiLine]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeActors(f); placeSmall(f); placeLines(f);
  }

  let laid = false;
  function overlay() {
    if (laid) return;
    laid = true;
    const PLACE = { 0: [92, -8], 1: [92, 102], 3: [34, 122], 9: [128, -20], 10: [34, 150], 11: [34, 198], 12: [74, 0], 13: [30, 122] };   // 줄마다 [글자 크기, 내려오는 만큼]
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? [82, 0], small = size < 40;       // 작은 글씨는 휴대폰에서 읽히게 덜 줄인다
      el.style.fontSize = `${Math.round(size * (small ? Math.max(TEXT, 0.88) : TEXT))}px`; el.style.marginTop = '0';
      el.style.top = `${look.captionTop + down * TEXT + (i === 11 ? 48 * (0.88 - TEXT) : 0)}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
