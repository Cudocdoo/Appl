// "백 번 넘게, 한 장": 안경 쓴 개발자가 붙이고 떨어뜨리기를 되풀이하다, 남은 한 장을 다른 이에게 건넨다.
// 인형, 패치, 상자는 slimit-patch의 것을 그대로 쓴다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box, surface, createDoll, createPatch, createBox } from '/videos/slimit-patch/scene.js';

export const look = { targetY: 0.95, captionTop: 1290, shadowOpacity: 0.36, environment: 'studio', samples: 32 };

export function wearGlasses(doll) {
  const frame = plastic('#2b2d31');
  for (const a of [-0.33, 0.33]) {
    const { at, turn } = surface(a, 1.54, 0.045);
    put(doll, new THREE.TorusGeometry(0.115, 0.014, 12, 48), frame, ...at).rotation.copy(turn);
  }
  put(doll, new THREE.CapsuleGeometry(0.012, 0.045, 6, 12).rotateZ(Math.PI / 2), frame, 0, 1.56, 0.445);
}

// ── 챙길 것들: 약병, 알약, 물컵, 알람 시계 ──
export function createBottle() {
  const g = new THREE.Group();
  put(g, new THREE.CylinderGeometry(0.2, 0.2, 0.42, 40), plastic('#d5d8dc'), 0, 0.22, 0);
  put(g, new THREE.CylinderGeometry(0.203, 0.203, 0.2, 40), matte('#f7f7f6'), 0, 0.21, 0);
  put(g, new THREE.CylinderGeometry(0.165, 0.165, 0.13, 40), plastic('#8f949b'), 0, 0.5, 0);
  return g;
}
export function createPills() {
  const g = new THREE.Group();
  [[-0.17, 0.06, 0.5], [0.12, 0.12, -0.6], [0.02, -0.14, 1.5]].forEach(([x, z, yaw]) => {
    const pill = new THREE.Group();
    pill.position.set(x, 0.07, z); pill.rotation.set(0, yaw, Math.PI / 2);
    put(pill, new THREE.CapsuleGeometry(0.068, 0.15, 10, 24), plastic('#eceae6'));
    put(pill, new THREE.CylinderGeometry(0.0695, 0.0695, 0.075, 24), plastic('#a4a9b0'), 0, 0.04, 0);
    g.add(pill);
  });
  return g;
}
export function createGlass() {
  const g = new THREE.Group();
  put(g, new THREE.CylinderGeometry(0.19, 0.15, 0.46, 40, 1, true), plastic('#dfe6ec', { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 0.24, 0);
  put(g, new THREE.CylinderGeometry(0.175, 0.145, 0.3, 40), plastic('#c4d3df'), 0, 0.17, 0);
  return g;
}
export function createClock() {
  const g = new THREE.Group(), shell = plastic('#b4b9c0'), dark = plastic('#5b5f66');
  const turn = (geo) => geo.rotateX(Math.PI / 2);
  put(g, turn(new THREE.CylinderGeometry(0.23, 0.23, 0.16, 48)), shell, 0, 0.29, 0);
  put(g, turn(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 48)), matte('#fbfbfa'), 0, 0.29, 0.081);
  put(g, box(0.022, 0.13, 0.012, 0.005), dark, 0, 0.345, 0.092);
  put(g, box(0.1, 0.022, 0.012, 0.005), dark, 0.045, 0.29, 0.092);
  for (const x of [-1, 1]) {
    put(g, new THREE.SphereGeometry(0.075, 24, 16), shell, x * 0.13, 0.53, 0);
    put(g, new THREE.CapsuleGeometry(0.022, 0.07, 6, 12), dark, x * 0.13, 0.055, 0).rotation.z = x * 0.4;
  }
  return g;
}

export async function createScene({ scene, tl }) {
  await Promise.all([800, 700, 600, 500].map((w) => document.fonts.load(`${w} 50px "Pretendard"`, '패칫슬림잇바디케어패치개입광고테스트회이상상품페이지기준장면은연출0123456789·,')));
  const s = tl.story, N = tl.totalFrames, color = tl.object.color;

  const maker = createDoll(), guest = createDoll();
  wearGlasses(maker.doll);
  scene.add(maker.doll, guest.doll);
  const pack = createBox(color);
  scene.add(pack);

  // [물체, x, y, z, 돌아선 각도]. 네 번째는 머리 위에 얹힌다
  const clutter = [[createBottle(), -0.92, 0, 0.05, 0], [createPills(), 0.74, 0, 0.55, 0], [createGlass(), 0.98, 0, -0.05, 0], [createBottle(), 0.02, 1.88, 0, 0], [createClock(), -0.66, 0, 0.6, 0.3]]
    .map(([g, x, y, z, yaw], i) => { scene.add(g); return { g, x, y, z, yaw, land: s.clutter[i] }; });

  // 시험용 패치: 회색에서 조금씩 붉어진다. 완성된 한 장만 진한 빨강
  const tries = s.tries.map((land, i) => {
    const n = s.tries.length - 1, tone = new THREE.Color('#cfcbc4').lerp(new THREE.Color('#eda394'), (i / n) ** 1.2);
    const g = createPatch(tone);
    maker.doll.add(g);
    const a = i * 2.4, wide = mix(0.62, 1.12, random(i, 1));
    const drop = i === 0 ? s.firstDrop : i === n ? s.lastDrop - 7 : Math.min(s.tries[i + 1], land + 12);
    return { g, land, drop, spot: [Math.cos(a) * wide, 0.05 + 0.012 * (i % 5), 0.42 + 0.42 * Math.sin(a)], spin: 6 * random(i, 2) };
  });
  const belly = surface(0.3, 0.6, 0.014);
  const own = createPatch(color), gift = createPatch(color);
  maker.doll.add(own);
  scene.add(gift);

  // 박자에 "닿도록" 거꾸로 계산해 미리 뛰어오른다
  const hopAt = (f, name) => s.hops.reduce((up, { frame, who, height }) => {
    if (who !== name && who !== 'all') return up;
    const air = height > 0.6 ? 16 : height > 0.3 ? 14 : 10, p = (f - frame + air) / air;
    return p > 0 && p < 1 ? Math.max(up, height * 4 * p * (1 - p)) : up;
  }, 0);
  // 눌리는 순간은 프레임과 프레임 사이에 둔다. 한 장 안에서 눌리면 눈이 두 겹으로 찍힌다
  const spring = (since, power) => { const t = since + 0.5; return t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75); };
  const landings = (name) => s.hops.filter((h) => h.who === name || h.who === 'all').map((h) => [h.frame, 0.05 + 0.08 * h.height]);
  const hits = {
    maker: [...landings('maker'), [0, 0.114], [s.stick, 0.1], [s.clutter[3], 0.08], ...s.tries.map((t) => [t, 0.03])],
    guest: [...landings('guest'), [s.guest, 0.09], [s.give, 0.08]],
    box: [...landings('box'), [s.box, 0.1]],
  };
  const squashAt = (name, f) => hits[name].reduce((sum, [at, power]) => sum + spring(f - at, power), 0);
  const placeAt = (f) => s.moves.reduce((x, m) => mix(x, m.x, smooth((f - m.from) / (m.to - m.from))), 0);
  const FALL = 13;
  const window01 = (f, a, b, soft) => smooth((f - a) / soft) * (1 - smooth((f - b) / soft));
  const blinkAt = (f, times) => times.reduce((low, at) => Math.min(low, clamp(Math.abs(f - at) / 3)), 1);

  function pose({ doll, arms, eyes }, { x, up, squash, lean = 0, turn = 0, tilt = 0, cheer = 0, blink = 1 }) {
    doll.position.set(x, up, 0);
    doll.scale.set(1 + 0.45 * squash, 1 - squash, 1 + 0.45 * squash);
    doll.rotation.set(lean, turn, tilt);
    arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * (0.3 + 2.0 * cheer + 1.5 * Math.min(up, 0.8)); });
    eyes.forEach((eye) => eye.scale.set(1, Math.max(0.1, blink) * 1.25, 0.6));
  }

  function placeMaker(f) {
    const [a, b] = s.spin, spin = f >= a ? 2 * Math.PI * smooth((f - a) / (b - a)) : 0;
    // 갸웃하는 질문, 떨어진 첫 패치를 내려다봄, 실패가 쌓일수록 숙이는 몸
    const wonder = window01(f, s.wonder[0], s.wonder[1] - 10, 10);
    const lookDown = window01(f, s.firstDrop, s.tries[1] - 8, 7);
    const weary = f < s.stick - 0.5 ? smooth((f - s.tries[4]) / 90) : 0;
    const giving = window01(f, s.give - 12, s.give + 4, 8);
    const dance = f > s.stick + 60 && f < s.spin[0] ? 0.035 * Math.sin((f / 32) * 2 * Math.PI) * smooth((f - s.stick - 60) / 16) * smooth((s.spin[0] - f) / 10) : 0;
    pose(maker, {
      x: placeAt(f), up: hopAt(f, 'maker'), squash: squashAt('maker', f),
      lean: 0.14 * lookDown + 0.13 * weary, turn: spin + 0.35 * giving, tilt: 0.13 * wonder + dance,
      cheer: window01(f, s.stick, s.hops[4].frame, 5) + 0.8 * window01(f, s.idea - 4, s.idea + 8, 5) + 0.5 * giving,
      blink: blinkAt(f, [28, s.lastDrop + 7, s.guest + 22, s.box + 50]),
    });
  }
  function placeGuest(f) {
    const p = clamp((f - s.guest + 14) / 14), out = (f - s.guestLeave) / 14;
    guest.doll.visible = p > 0 && out < 1;
    const step = smooth((f - s.box + 12) / 12);
    pose(guest, {
      x: mix(0.66, 0.9, step) + 3 * (1 - p) + 3.4 * clamp(out) ** 2,
      up: (p < 1 ? 0.7 * 4 * p * (1 - p) : hopAt(f, 'guest')) + 0.5 * clamp(out),
      squash: squashAt('guest', f), turn: -0.3 * window01(f, s.guest - 14, s.give + 6, 8), tilt: -0.3 * clamp(out),
      cheer: window01(f, s.give, s.hops[7].frame + 4, 5), blink: blinkAt(f, [s.guest + 14, s.box + 70]),
    });
  }

  function placeTries(f) {
    tries.forEach(({ g, land, drop, spot, spin }, i) => {
      const early = i ? 6 : land - s.idea + 8, left = land - f, fallen = clamp((f - drop) / 8), gone = f - s.stick;
      g.visible = left < early && gone < 34;
      if (!g.visible) return;
      g.position.copy(belly.at); g.rotation.copy(belly.turn); g.scale.setScalar(1 + spring(f - land, 0.25));
      if (left > 0 && i) { // 옆에서 날아와 붙는다
        const p = left / 6, side = i % 2 ? 1 : -1;
        g.position.x += side * 1.7 * p; g.position.y += 0.7 * p; g.position.z += 1.6 * p; g.rotation.y += side * 2 * p;
      } else if (left > 0) { // 첫 생각: 머리 위에 떠올랐다가 배로 내려온다
        const go = 1 - smooth(left / 9);
        g.position.set(mix(0, belly.at.x, go), mix(2.3 + 0.03 * Math.sin(f * 0.4), belly.at.y, go), mix(0.1, belly.at.z, go) + 0.9 * 4 * go * (1 - go) * 0.5);
        g.rotation.set(mix(0, belly.turn.x, go), mix(0, belly.turn.y, go), 0);
        const pop = clamp((f - s.idea + 8) / 8); g.scale.setScalar(1.25 * smooth(pop) * (1 - 0.2 * go) * (1 + spring(f - s.idea, 0.25)));
      }
      if (fallen > 0) { // 힘없이 떨어져 발밑에 쌓인다
        g.scale.setScalar(1);
        g.position.set(mix(belly.at.x, spot[0], smooth(fallen)), mix(belly.at.y, spot[1], fallen ** 1.8), mix(belly.at.z, spot[2] + 0.1, smooth(fallen * 1.5)));
        g.rotation.set(mix(belly.turn.x, -Math.PI / 2, smooth(fallen * 1.2)), mix(belly.turn.y, 0, fallen), spin * fallen);
      }
      if (gone > 0) { // 한 장이 붙는 순간 모두 날아간다
        const out = (Math.sign(spot[0]) || 1) * mix(0.12, 0.24, random(i, 3));
        g.position.x += out * gone; g.position.z += 0.02 * gone;
        g.position.y += gone * mix(0.08, 0.2, random(i, 4)) - 0.0035 * gone * gone;
        g.rotation.x += gone * mix(0.1, 0.22, random(i, 5)); g.rotation.y += out * gone;
      }
    });
  }

  const from = new THREE.Vector3(), to = new THREE.Vector3();
  function placePatches(f) {
    const left = s.stick - f, off = f - s.peel;
    own.visible = left < 7 && off < 22;
    own.position.copy(belly.at); own.rotation.copy(belly.turn); own.scale.setScalar(1 + spring(f - s.stick, 0.35));
    if (left > 0) { const p = left / 7; own.position.x += 1.1 * p; own.position.y += 1.1 * p; own.position.z += 3.4 * p; own.rotation.y += 2.6 * p; }
    if (off > 0) {
      own.position.x += 0.075 * off; own.position.y += 0.11 * off; own.position.z += 0.5 * smooth(off / 8);
      own.rotation.y += 0.28 * off; own.rotation.z -= 0.1 * off; own.scale.setScalar(1 - smooth((off - 9) / 12));
    }
    // 개발자의 손에서 손님의 배로 건너간다
    const p = clamp((f - s.give + 18) / 18);
    gift.visible = p > 0 && guest.doll.visible;
    if (!gift.visible) return;
    guest.doll.updateMatrixWorld(); maker.doll.updateMatrixWorld();
    to.copy(belly.at).applyMatrix4(guest.doll.matrixWorld);
    from.set(0.5, 1.0, 0.45).applyMatrix4(maker.doll.matrixWorld);
    const go = smooth(clamp((p - 0.35) / 0.65)) * 0.4 + clamp((p - 0.35) / 0.65) ** 1.5 * 0.6;
    gift.position.lerpVectors(from, to, go);
    gift.position.y += 0.22 * 4 * go * (1 - go); gift.position.z += 0.4 * 4 * go * (1 - go);
    if (go >= 1) gift.quaternion.copy(guest.doll.quaternion).multiply(new THREE.Quaternion().setFromEuler(belly.turn));
    else gift.rotation.set(0, belly.turn.y, 0.9 * (1 - go));
    gift.scale.copy(guest.doll.scale).multiplyScalar(smooth(p * 3) * (1 + spring(f - s.give, 0.35)));
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeMaker(f); placeGuest(f); placeTries(f); placePatches(f);

    clutter.forEach(({ g, x, y, z, yaw, land }, i) => { // 위에서 떨어지고, 8박에 모두 날아간다
      const left = land - f, gone = f - s.clear + 3, head = i === 3, shake = i === 4 && f >= land ? Math.exp((land - f) / 6) * Math.sin(f * 2.4) : 0;
      g.visible = left < FALL && gone < 34;
      if (!g.visible) return;
      g.position.set(x + 0.03 * shake, y - (head ? 1.88 * squashAt('maker', f) : 0) + (left > 0 ? 6 * (1 - (1 - left / FALL) ** 2) : 0), z);
      g.rotation.set(0, yaw, 0.08 * shake + (left > 0 ? 0.3 * (random(i, 1) - 0.5) * (left / FALL) : 0));
      g.scale.set(1, 1 - spring(f - land, 0.12), 1);
      if (gone > 0) {
        const out = (Math.sign(x) || 1) * mix(0.14, 0.24, random(i, 2));
        g.position.x += out * gone; g.position.y += gone * mix(0.1, 0.2, random(i, 3)) - 0.003 * gone * gone; g.rotation.z -= out * gone * 0.8;
      }
    });
    { // 둘 사이에 내려앉는 상자
      const left = s.box - f, out = clamp((f - s.boxLeave) / 13), squash = squashAt('box', f);
      pack.visible = left < FALL && out < 1;
      pack.position.set(0, (left > 0 ? 6 * (1 - (1 - left / FALL) ** 2) : 0) + hopAt(f, 'box') + 6 * out ** 2, 0.1);
      pack.scale.set(0.76 * (1 + 0.3 * squash), 0.76 * (1 - squash), 0.76);
      pack.rotation.set(0, 0.9 * clamp(left / FALL) + 1.5 * out ** 2, 0);
    }
    for (const g of [pack, ...clutter.map((c) => c.g)]) { const near = g.position.y < 3.2; g.traverse((o) => { if (o.isMesh) o.castShadow = near && !o.material.map && !o.material.transparent; }); }
  }

  const note = (top, size, weight, tone, text = '') => {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: '540px', top: `${top}px`, transform: 'translate(-50%,-50%)', font: `${weight} ${size}px/1 "Pretendard"`, letterSpacing: '-.02em', fontVariantNumeric: 'tabular-nums', color: tone, whiteSpace: 'nowrap' });
    d.textContent = text;
    document.body.append(d);
    return d;
  };
  note(330, 36, 600, '#6e6e73', '광고');
  const counter = note(610, 76, 700, '#1d1d1f'), source = note(1374, 34, 500, '#6e6e73', '테스트 100회 이상, 상품 페이지 기준 · 장면은 연출');
  // 시도할 때마다 오르는 숫자. 갈수록 성큼성큼 올라 마지막에 100
  const total = s.tries.length;
  const counts = s.tries.map((_, i) => Math.max(i + 1, Math.round(100 * ((i + 1) / total) ** 1.7)));

  let laid = false;
  function overlay(frame) {
    if (!laid) {
      laid = true;
      const PLACE = { 6: [60, -10], 7: [112, 94], 8: [50, 201] }; // 마지막 장면의 세 줄: [글자 크기, 내려오는 만큼]
      document.querySelectorAll('.caption').forEach((line, i) => {
        const [size, down] = PLACE[i] ?? [tl.captions[i].style === 'title' ? 88 : 70, 0];
        line.style.fontSize = `${size}px`;
        line.style.top = `${look.captionTop + down}px`;
        if (i === 8) line.style.color = color;
      });
    }
    const f = ((frame % N) + N) % N, done = s.tries.filter((t) => t <= f).length;
    counter.textContent = done === total ? '테스트 100회 이상' : `테스트 ${counts[Math.max(0, done - 1)]}회`;
    counter.style.opacity = source.style.opacity = smooth((f - s.count[0] + 1) / 5) * (1 - smooth((f - s.count[1]) / 8));
  }
  return { update, overlay };
}
