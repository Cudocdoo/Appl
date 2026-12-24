// "테스트만 100번 넘게 한 이유": 실패작 더미 속 개발자 → 짐에 파묻힌 손님 → 한 장. 100번은 만든 사람이, 당신은 한 장만.
// 인형, 패치, 상자는 slimit-patch, 안경과 짐은 slimit-story의 것을 쓴다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, surface, createDoll, createPatch, createBox } from '/videos/slimit-patch/scene.js';
import { wearGlasses, createBottle, createPills, createGlass, createClock } from '/videos/slimit-story/scene.js';

export const look = { targetY: 0.95, captionTop: 1290, shadowOpacity: 0.36, environment: 'studio', samples: 32 };

const LEFT = -0.92, RIGHT = 0.88; // 둘이 함께 설 때의 자리
const TOP = 1.88;                 // 머리 꼭대기의 높이

export async function createScene({ scene, tl }) {
  await Promise.all([800, 700, 600, 500].map((w) => document.fonts.load(`${w} 50px "Pretendard"`, '패칫슬림잇바디케어패치개입광고테스트회이상상품페이지기준장면은연출0123456789·,')));
  const s = tl.story, N = tl.totalFrames, color = tl.object.color;

  const maker = createDoll(), guest = createDoll();
  wearGlasses(maker.doll);
  scene.add(maker.doll, guest.doll);
  const pack = createBox(color);
  scene.add(pack);
  const belly = surface(0.3, 0.6, 0.014);
  const pale = (t) => new THREE.Color('#ecbfb3').lerp(new THREE.Color('#ec8a78'), t);
  const spotOf = (i, near, far) => [Math.cos(i * 2.4 + 0.4) * mix(near, far, random(i, 1)), 0.05 + 0.012 * (i % 5), 0.42 + 0.36 * Math.sin(i * 2.4 + 0.4)];

  // 시험: 붙었다가 떨어지는 패치. 더미: 첫 장면에 이미 쌓여 있고, 16박에 다시 떨어져 처음으로 이어진다
  const tries = s.tries.map((land, i) => {
    const g = createPatch(pale(i / (s.tries.length - 1)));
    maker.doll.add(g);
    return { g, land, drop: Math.min(s.tries[i + 1] ?? 999, land + 8), spot: spotOf(i + 20, 0.62, 1.0), spin: 6 * random(i, 2) };
  });
  const heap = s.rain.map((land, i) => {
    const g = createPatch(pale(random(i, 7)));
    scene.add(g);
    return { g, land, spot: spotOf(i, 0.55, 0.88), spin: 6 * random(i, 8) };
  });
  const own = createPatch(color);
  guest.doll.add(own);

  // [물체, x, y, z, 돌아선 각도, 머리 위인지]
  const clutter = [[createBottle(), -0.9, 0, 0.05, 0], [createPills(), 0.74, 0, 0.55, 0], [createGlass(), 0.96, 0, -0.05, 0], [createClock(), -0.66, 0, 0.6, 0.3],
    [createBottle(), 0.03, TOP, 0, 0, true], [createGlass(), -0.03, TOP + 0.56, 0, 0, true], [createBottle(), 0.04, TOP + 1.03, 0, 0, true], [createClock(), -0.02, TOP + 1.59, 0, 0, true]]
    .map(([g, x, y, z, yaw, head], i) => { scene.add(g); return { g, x, y, z, yaw, head, land: s.clutter[i] }; });

  // 박자에 "닿도록" 거꾸로 계산해 미리 뛰어오른다
  const hopAt = (f, name) => s.hops.reduce((up, { frame, who, height }) => {
    if (who !== name && who !== 'all') return up;
    const air = height > 0.3 ? 14 : 10, p = (f - frame + air) / air;
    return p > 0 && p < 1 ? Math.max(up, height * 4 * p * (1 - p)) : up;
  }, 0);
  // 눌리는 순간은 프레임과 프레임 사이에 둔다. 한 장 안에서 눌리면 눈이 두 겹으로 찍힌다
  const spring = (since, power) => { const t = since + 0.5; return t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75); };
  const landings = (name) => s.hops.filter((h) => h.who === name || h.who === 'all').map((h) => [h.frame, 0.05 + 0.08 * h.height]);
  const hits = {
    maker: [...landings('maker'), [N, 0.07], ...s.tries.map((t, i) => [t, i < 8 ? 0.06 : 0.035]), [s.join, 0.13], ...s.rain.map((t) => [t, 0.015])],
    guest: [...landings('guest'), [s.stick, 0.12], ...s.clutter.slice(4).map((t) => [t, 0.07])],
    box: [...landings('box'), [s.box, 0.1]],
  };
  const squashAt = (name, f) => hits[name].reduce((sum, [at, power]) => sum + spring(f - at, power), 0);
  const window01 = (f, a, b, soft) => smooth((f - a) / soft) * (1 - smooth((f - b) / soft));
  const blinkAt = (f, times) => times.reduce((low, at) => Math.min(low, clamp(Math.abs(f - at) / 3)), 1);
  const FALL = 13;

  // 화면을 옆으로 휙 넘긴다: 개발자는 왼쪽으로 나가고 손님이 오른쪽에서 들어온다
  const swipe = (f) => smooth((f - s.pan[0]) / (s.pan[1] - s.pan[0]));
  const makerX = (f) => (f < s.freeze ? -5.2 * swipe(f) : mix(LEFT, 0, smooth((f - s.home[0]) / (s.home[1] - s.home[0]))));
  const guestX = (f) => mix(5.2 * (1 - swipe(f)), RIGHT, smooth((f - s.stick - 5) / 11)) + 4.4 * clamp((f - s.home[0]) / 13) ** 2;

  function pose({ doll, arms, eyes }, { x, up, squash, lean = 0, turn = 0, tilt = 0, cheer = 0, blink = 1 }) {
    doll.position.set(x, up, 0);
    doll.scale.set(1 + 0.45 * squash, 1 - squash, 1 + 0.45 * squash);
    doll.rotation.set(lean, turn, tilt);
    arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * (0.3 + 2.0 * cheer + 1.5 * Math.min(up, 0.8)); });
    eyes.forEach((eye) => eye.scale.set(1, Math.max(0.1, blink) * 1.25, 0.6));
  }
  const swayOf = (f) => { // 머리 위 탑의 흔들림. 정적에서 가장 크게 기운 채 멈춘다
    const t = Math.min(f, s.freeze);
    return 0.13 * clamp((t - s.clutter[4]) / (s.freeze - s.clutter[4])) * Math.cos((Math.PI * (t - s.freeze)) / 8) + 0.02 * clamp((f - s.freeze) / 16);
  };

  function placeDolls(f) {
    const drop = f > s.freeze ? clamp((s.join - f) / FALL) : 0;                       // 13박에 위에서 내려앉는다
    maker.doll.visible = f < s.pan[1] || f > s.join - FALL;
    const quick = f < s.pan[1] ? smooth((f - s.tries[8]) / 24) : 0;
    const under = window01(f, s.rain[0] - 4, s.rain.at(-1) + 2, 6);                     // 쏟아지는 더미를 두 팔로 맞는다
    const beat = Math.sin((f / 32) * 2 * Math.PI);
    pose(maker, {
      x: makerX(f), up: hopAt(f, 'maker') + 6 * (1 - (1 - drop) ** 2), squash: squashAt('maker', f),
      lean: 0.1 * quick, tilt: 0.045 * beat, turn: 0,
      cheer: 0.75 * under + 0.5 * window01(f, s.stick + 20, s.hops[2].frame, 5) + 0.35 * quick, blink: blinkAt(f, [26, s.rain[6], s.box + 40]),
    });
    guest.doll.visible = f > s.pan[0] && f < s.home[0] + 14;
    const calm = f > s.stick + 60 ? 0.04 * beat * smooth((f - s.stick - 60) / 12) : 0;
    pose(guest, {
      x: guestX(f), up: hopAt(f, 'guest'), squash: squashAt('guest', f), tilt: calm - 0.25 * swayOf(f) * (f < s.stick - 0.5 ? 1 : 0),
      cheer: window01(f, s.stick, s.hops[2].frame, 5), blink: blinkAt(f, [s.blink + 2, s.rain[4], s.box + 30]),
    });
  }

  function placePatches(f) {
    tries.forEach(({ g, land, drop, spot, spin }, i) => {
      const now = i === 0 && f > N / 2 ? f - N : f;                                     // 첫 장은 영상 끝에서 이미 날아오고 있다
      const left = land - now, fallen = clamp((now - drop) / 8);
      g.visible = left < 6 && now < s.pan[1];
      if (!g.visible) return;
      g.position.copy(belly.at); g.rotation.copy(belly.turn); g.scale.setScalar(1 + spring(now - land, 0.3));
      if (left > 0) {
        const p = left / 6, side = i % 2 ? 1 : -1;
        g.position.x += side * 1.7 * p; g.position.y += 0.7 * p; g.position.z += 1.9 * p; g.rotation.y += side * 2 * p;
      }
      if (fallen > 0) {
        g.scale.setScalar(1);
        g.position.set(mix(belly.at.x, spot[0], smooth(fallen)), mix(belly.at.y, spot[1], fallen ** 1.8), mix(belly.at.z, spot[2] + 0.1, smooth(fallen * 1.5)));
        g.rotation.set(mix(belly.turn.x, -Math.PI / 2, smooth(fallen * 1.2)), mix(belly.turn.y, 0, fallen), spin * fallen);
      }
    });
    heap.forEach(({ g, land, spot, spin }, i) => {
      const early = f < s.pan[1], left = early ? 0 : clamp((land - f) / 11);
      g.visible = early || f > land - 11;
      const high = 1 - (1 - left) ** 2;
      g.position.set(makerX(f) + spot[0] + 0.25 * Math.sin(left * 5 + i) * left, spot[1] + 5.2 * high, spot[2]);
      g.rotation.set(-Math.PI / 2 + 2.2 * left, 0.8 * left, spin + 3 * left);
    });
    const left = s.stick - f; // 손님에게 붙는 단 한 장
    own.visible = left < 7;
    own.position.copy(belly.at); own.rotation.copy(belly.turn); own.scale.setScalar(1 + spring(f - s.stick, 0.4));
    if (left > 0) { const p = left / 7; own.position.x += 1.1 * p; own.position.y += 1.1 * p; own.position.z += 3.4 * p; own.rotation.y += 2.6 * p; }
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeDolls(f); placePatches(f);
    const sway = swayOf(f);
    clutter.forEach(({ g, x, y, z, yaw, head, land }, i) => {
      const left = land - f, gone = f - s.stick, h = head ? y - TOP + 0.4 : 0;
      g.visible = left < FALL && gone < 34;
      if (!g.visible) return;
      const shake = head ? 0 : i === 3 && f >= land ? Math.exp((land - f) / 6) * Math.sin(f * 2.4) : 0;
      g.position.set(guestX(Math.min(f, s.stick)) + x + 0.03 * shake + sway * h * (1 + 0.15 * h), y - (head ? TOP * squashAt('guest', Math.min(f, s.freeze)) : 0) + (left > 0 ? 6 * (1 - (1 - left / FALL) ** 2) : 0), z);
      g.rotation.set(0, yaw, 0.08 * shake - (head ? sway * 1.3 : 0) + (left > 0 ? 0.4 * (random(i, 1) - 0.5) * (left / FALL) : 0));
      g.scale.set(1, 1 - spring(f - land, 0.12), 1);
      if (gone > 0) { // 한 장이 붙는 순간 사방으로 날아간다
        const out = (head ? (i % 2 ? 1 : -1) : Math.sign(x)) * mix(0.15, 0.25, random(i, 2));
        g.position.x += out * gone; g.position.y += gone * mix(0.06, 0.17, random(i, 3)) - 0.003 * gone * gone; g.rotation.z -= out * gone * 0.8;
      }
    });
    { // 둘 사이에 내려앉는 상자
      const left = s.box - f, out = clamp((f - s.boxLeave) / 11), squash = squashAt('box', f), size = 0.74;
      pack.visible = left < FALL && out < 1;
      pack.position.set(0, (left > 0 ? 6 * (1 - (1 - left / FALL) ** 2) : 0) + hopAt(f, 'box') + 6 * out ** 2, 0.12);
      pack.scale.set(size * (1 + 0.3 * squash), size * (1 - squash), size);
      pack.rotation.set(0, 0.9 * clamp(left / FALL) + 1.5 * out ** 2, 0);
    }
    for (const g of [pack, maker.doll, ...heap.map((h) => h.g), ...clutter.map((c) => c.g)]) { // 높이 뜬 물체의 그림자는 흩어지므로 가까울 때만 그린다
      const near = g.position.y < 3.2;
      g.traverse((o) => { if (o.isMesh) o.castShadow = near && !o.material.map && !o.material.transparent; });
    }
  }

  const note = (top, size, weight, tone, text = '') => {
    const d = document.createElement('div');
    Object.assign(d.style, { position: 'absolute', left: '540px', top: `${top}px`, transform: 'translate(-50%,-50%)', font: `${weight} ${size}px/1 "Pretendard"`, letterSpacing: '-.02em', fontVariantNumeric: 'tabular-nums', color: tone, whiteSpace: 'nowrap' });
    d.textContent = text;
    document.body.append(d);
    return d;
  };
  note(330, 36, 600, '#6e6e73', '광고');
  const counter = note(610, 84, 700, '#1d1d1f'), source = note(1380, 34, 500, '#6e6e73', '테스트 100회 이상, 상품 페이지 기준 · 장면은 연출');
  const counts = s.tries.map((_, i) => Math.round(100 * ((i + 1) / s.tries.length) ** 1.4));

  // 마지막 세 번은 '100회 이상'으로 보여 읽을 시간을 준다
  let laid = false;
  function overlay(frame) {
    if (!laid) {
      laid = true;
      const PLACE = { 0: [78, 0], 1: [104, 0], 3: [120, 10], 4: [66, -14], 5: [104, 90], 6: [60, -10], 7: [112, 94], 8: [50, 201] }; // 줄마다 [글자 크기, 내려오는 만큼]
      document.querySelectorAll('.caption').forEach((line, i) => {
        const [size, down] = PLACE[i] ?? [tl.captions[i].style === 'title' ? 88 : 76, 0];
        line.style.fontSize = `${size}px`;
        line.style.top = `${look.captionTop + down}px`;
        if (i === 8) line.style.color = color;
      });
    }
    const f = ((frame % N) + N) % N, done = Math.max(1, s.tries.filter((t) => t <= f).length), end = s.pan[0] + 2;
    counter.textContent = done > s.tries.length - 3 ? '테스트 100회 이상' : `테스트 ${counts[done - 1]}회`;
    const early = f < N / 2;
    counter.style.opacity = early ? 1 - smooth((f - end) / 4) : 0;
    source.style.opacity = early ? 1 - smooth((f - end) / 4) : smooth((f - s.home[1]) / 6);
  }
  return { update, overlay };
}
