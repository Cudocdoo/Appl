// "왜 아직 안 잘까?": "오늘은 진짜 일찍 잔다"를 쇼츠 성공법칙에 맞춰 다시 짠 판.
// 새벽 1시 58분에서 시작해 질문을 던지고, 나무늘보가 판을 긁으면 시간이 10시 30분으로 되감긴다. 답은 절반을 넘겨서 나온다.
// 소품은 early-sleep의 것을 함께 쓴다.
import * as THREE from 'three';
import { clamp, smooth, mix, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createDJ } from '/videos/sloth/dj.js';
import { createBed, createLamp, createClock, createPhone } from '/videos/early-sleep/scene.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const YELLOW = '#ffc93c', GRAY = '#d3d6db', FONT = 'Pretendard';
// 박자마다의 디제잉 포즈. 4박부터 반 박마다 판을 긁는다
const SET = [[0, 'drop'], [2, 'cue'], [4, 'scratch'], [4.5, 'double'], [5, 'scratch'], [5.5, 'double'], [6, 'hype'], [72, 'groove'], [74, 'scratch'], [75, 'double'], [76, 'hype'], [78, 'groove']];

export async function createScene({ scene, camera, tl }) {
  await Promise.all([700, 800].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`, '0123456789: 알람세탁기청소법무인도집짓기라면물계량고양이의하루돌쌓기시간문어심장은개출근일안내')));
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const dj = await createDJ({ scene, camera, tl, targetY: look.targetY });
  const B = createBed(), L = createLamp(), C = createClock(), P = createPhone();
  const room = new THREE.Group();
  room.add(B.bed, L.lamp); L.lamp.position.set(-1.36, 0, 0.05);
  scene.add(room, C.clock, P.phone);
  const cold = new THREE.PointLight('#a9d4ff', 0, 1.6, 1.5);         // 베개에 비치는 휴대폰 불빛
  cold.position.set(-0.25, 0.95, 0.75); B.bed.add(cold);

  // ── 하루를 나눈 시간 조각 ──
  const TW = 0.128, GAP = 0.15, tileShape = box(TW, 0.5, 0.1, 0.03), gray = new THREE.Color(GRAY), yellow = new THREE.Color(YELLOW), dark = new THREE.Color('#aab0ba');
  const tiles = s.tiles.map((at, i) => ({ at, i, mine: i >= 15, x: (i - 9) * GAP + (i >= 15 ? 0.06 : i >= 11 ? 0.02 : i >= 2 ? -0.02 : -0.06), m: put(scene, tileShape, matte(GRAY, { emissive: YELLOW, emissiveIntensity: 0 })) }));
  const labels = [['출근', 0, 1], ['일', 2, 10], ['집안일', 11, 14], ['내 시간', 15, 18]].map(([word, a, b]) => {
    const map = drawing(0.62, 0.17, 640, (p, w, h) => { p.fillStyle = a === 15 ? '#c98a00' : '#8a8d94'; p.font = `800 ${h * 0.92}px ${FONT}`; p.fillText(word, w / 2, h * 0.54); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.17), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
    m.position.set((tiles[a].x + tiles[b].x) / 2, 1.42, 0); m.quaternion.copy(camera.quaternion); scene.add(m);
    return { m, at: tiles[a].at };
  });
  // ── 아파트: 조각 열 개가 창문이 된다 ──
  const house = new THREE.Group();
  put(house, box(1.12, 2.2, 0.4, 0.05), matte('#eceef1'), 0, 1.1, 0);
  put(house, box(1.22, 0.08, 0.5, 0.03), matte('#c4c9d1'), 0, 2.22, 0);
  put(house, box(0.24, 0.3, 0.03, 0.012), matte('#9aa1ac'), 0, 0.15, 0.2);
  scene.add(house);
  const windowAt = (k) => [(k % 2 ? 1 : -1) * 0.26, 1.98 - Math.floor(k / 2) * 0.35];

  const rise = (f, at, len = 7) => smooth((f - at + len) / len);     // at에 딱 도착한다
  const show = (f, from, to) => rise(f, from) * (1 - smooth((f - to) / 7));
  const pulse = (f, times, fade) => times.reduce((top, t) => (f >= t ? Math.max(top, Math.exp((t - f) / fade)) : top), 0);
  const NIGHT = 238, LAY = 30;                                       // 밤 10시부터 흐른 분: 1시 58분, 10시 30분
  const MINUTES = [[0, LAY], [s.swipes[1], 100], [s.swipes[2], 170], [s.why, 200], [s.stop, NIGHT]];
  const minutesAt = (f) => {
    const tens = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : Math.min(NIGHT, Math.round(mix(a, b, k) / 10) * 10));
    if (f < s.bed) return tens(NIGHT, LAY, smooth((f + 0.5 - s.rewind) / (s.lay - s.rewind)));             // 판을 긁으면 시간이 되감긴다
    if (f >= s.home) return tens(LAY, NIGHT, smooth((f + 0.5 - s.again[0]) / (s.again[1] - s.again[0])));  // 다음 날 밤도 똑같다
    const i = MINUTES.findLastIndex(([at]) => f + 0.5 >= at), [at, now] = MINUTES[i], before = MINUTES[Math.max(0, i - 1)][1];
    const k = clamp((f - at) / 12);
    return k >= 1 || i < 1 || i === 4 ? now : Math.round(mix(before, now, k) / 10) * 10;     // 훌쩍 넘어가는 동안 숫자가 휘리릭
  };

  const djAt = (f) => (f < N / 2 ? 1 - smooth((f - s.bed + 9) / 9) : rise(f, s.home + 6, 9));
  function placeDJ(f) {
    dj.place({ set: SET, beat: f / BEAT, span: N / BEAT, scale: djAt(f) });
  }
  function placeRoom(f) {
    const hero = show(f, s.rise + 4, s.stop - 5), on = show(f, s.bed, s.leave - 4), top = djAt(f);
    // 휴대폰이 커지는 동안 침대는 자리를 비켜 준다
    const size = on * (1 - hero) * (1 + spring(f - s.bed, 0.08) + spring(f - s.stop, 0.06));
    room.visible = size > 0.002; room.scale.setScalar(Math.max(size, 1e-4)); room.position.set(0.3, 0, 0);
    const lamp = 1 - smooth(f - s.lampOff + 0.5);
    L.shade.color.set('#d9d6cf').lerp(new THREE.Color('#fbe9b7'), lamp);
    L.shade.emissiveIntensity = 0.85 * (1 - smooth(f - s.lampOff + 0.5));
    B.cover.scale.y = 1 + 0.045 * Math.sin((Math.PI * f) / BEAT / 2);
    // 사람은 나오지 않는다. 13박에 이불이 폭 가라앉고, 새벽에는 박자마다 뒤척인다
    B.cover.scale.y *= 1 + spring(f - s.close, 0.12);
    const toss = s.toss.filter((t) => t <= f);
    B.cover.rotation.z = toss.length ? 0.035 * Math.exp((toss.at(-1) - f) / 5) * (toss.length % 2 ? 1 : -1) : 0;
    cold.intensity = f >= s.glow ? 0.9 : 0;
    // 시계: 협탁 옆 바닥 → 휴대폰 옆 → 이불 위에 크게
    const big = rise(f, s.stop, 6), beat = pulse(f, s.toss, 3);
    const x = mix(mix(-1.06, 0.98, hero), 0.3, big), y = mix(mix(0.44, 0.42, hero), 1.42, big);
    const jump = Math.max(pulse(f, [s.swipes[1], s.swipes[2], s.why], 5), f < s.bed ? pulse(f, s.scratches, 4) : pulse(f, [s.again[0], s.again[1]], 5));
    // 디제잉할 때는 머리 위에 크게 떠 있다가, 침대가 나오면 협탁으로 내려앉는다
    const fall = f < N / 2 ? smooth((f - s.bed + 8) / 10) : 0, dance = 0.5 + 0.5 * Math.cos((2 * Math.PI * f) / BEAT);   // 부드럽게 까딱여야 첫 프레임의 숫자가 또렷하다
    if (f < s.bed + 3 || f >= s.home - 4) C.clock.position.set(mix(0, x, fall), mix(1.52, y, fall) + 0.05 * jump + 0.03 * dance * (1 - fall), 0.17);
    else C.clock.position.set(x, y + 0.06 * jump, mix(0.17, 0.25, hero));
    for (const foot of C.feet) foot.visible = hero < 0.01 && big < 0.01 && f >= s.bed - 2 && f < s.leave;
    const above = 1.4 * (f < N / 2 ? 1 : top) * (1 + 0.04 * dance);
    C.clock.scale.setScalar(Math.max(f < s.bed + 3 ? mix(above, 0.72, fall) : f >= s.home - 4 ? above
      : on * mix(mix(0.72, 1.15, hero), 1.55, big) * (1 + 0.05 * beat + spring(f - s.stop, 0.1)), 1e-4));
    C.clock.rotation.z = 0.05 * jump * Math.sin(f * 1.9);
    C.clock.visible = C.clock.scale.x > 0.002;
    C.show(minutesAt(f));
  }
  function placePhone(f) {
    const hero = show(f, s.rise + 4, s.stop - 5), on = show(f, s.glow, s.leave - 4);
    P.phone.visible = on > 0.002;
    P.phone.scale.setScalar(Math.max(on * mix(0.62, 2.9, hero), 1e-4) * (1 + spring(f - s.alarm, 0.02)));
    P.phone.position.set(mix(-0.02, -0.42, hero), mix(0.98, 1.12, hero) + 0.25 * Math.sin(Math.PI * hero), mix(0.5, 0.3, hero));
    P.phone.rotation.set(mix(-0.1, -0.14, hero), mix(-0.45, 0.1, hero), mix(0.1, 0, hero));
    const turns = s.swipes.reduce((k, t) => k + rise(f, t + 2, 6), 0), octopus = turns > 5.98 && f < s.stop + 1;
    P.screen.material = f + 0.5 < s.alarm ? P.alarms[0] : P.feed;
    P.scroll(turns);
    P.phone.rotation.z += 0.03 * pulse(f, s.swipes, 4);
    P.hearts.forEach((m, i) => {
      m.visible = turns > 5.98;
      m.scale.setScalar(0.72 + 0.5 * pulse(f, s.hearts.filter((_, k) => k % 3 === i), 3.5) * (octopus ? 1 : 0));
    });
  }
  function placeDay(f) {
    const turn = smooth((f - s.build + 4) / 14), sink = smooth((f - s.home + 10) / 10);
    for (const { at, i, mine, x, m } of tiles) {
      const come = rise(f, at, 5), k = i - 9, stay = k >= 0;
      m.visible = come > 0 && sink < 1 && (stay || turn < 1);
      const [wx, wy] = stay ? windowAt((k * 7) % 10) : [x, 1.0];
      const small = 1 - sink;                                            // 나갈 때는 건물과 창문이 한 덩어리로 줄어든다
      m.position.set(mix(x, wx, turn) * small, mix(1.0 + 0.5 * (1 - come), wy, turn) * small, mix(0, 0.21, smooth(turn * 4)) * small);
      const grow = come * (1 + spring(f - at, 0.16) + (mine ? 0.16 * pulse(f, s.dance.filter((_, n) => n % 4 === i - 15), 5) : 0));
      m.scale.set(mix(grow, 2.25, turn), mix(grow, 0.46, turn) , mix(1, 0.35, turn));
      if (!stay) m.scale.multiplyScalar(Math.max(1 - turn, 1e-4));
      m.scale.multiplyScalar(Math.max(small, 1e-4) * (k === 9 ? 1 + spring(f - s.back, 0.35) : 1));
      if (sink >= 1) continue;
      // 노란 넷은 이미 켜져 있고, 셋이 더 켜져 일곱이 된다. 나중에 하나씩 꺼지고 하나만 남는다
      const lit = mine ? 1 : k >= 0 && k < 3 ? smooth((f - s.lights[k] + 1) / 2) : 0;
      const LAST = 9, order = [0, 1, 2, 6, 7, 8].indexOf(k), gone = order >= 0 ? smooth((f - s.off[order] + 1) / 2) : k === LAST ? smooth((f - s.sleep + 1) / 2) * (1 - smooth((f - s.back + 1) / 2)) : 0;
      const glow = lit * (1 - gone);
      m.material.color.copy(gray).lerp(dark, turn).lerp(yellow, glow); m.material.emissiveIntensity = 0.45 * glow;
    }
    labels.forEach(({ m, at }) => { m.material.opacity = smooth((f - at) / 6) * (1 - smooth((f - s.build + 14) / 8)); m.visible = m.material.opacity > 0; });
    house.visible = f > s.build - 6 && sink < 1;
    house.scale.set(1, Math.max(smooth((f - s.build + 5) / 12), 1e-3) * (1 + spring(f - s.build - 8, 0.05)), 1);
    house.position.set(0, 0, 0);
    if (sink > 0) house.scale.setScalar(1 - 0.999 * sink);
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeDJ(f); placeRoom(f); placePhone(f); placeDay(f);
  }

  let laid = false;
  function overlay() {
    if (laid) return;
    laid = true;
    const PLACE = { 0: [92, -8], 1: [92, 102], 11: [84, 0], 12: [84, 104], 13: [100, -6], 14: [68, 118], 15: [28, 214] }; // 줄마다 [글자 크기, 내려오는 만큼]
    document.querySelectorAll('.caption').forEach((line, i) => {
      const [size, down] = PLACE[i] ?? [78, 0];
      line.style.fontSize = `${size}px`; line.style.marginTop = '0'; line.style.top = `${look.captionTop + down}px`;
      if (line.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${line.textContent}`);
    });
  }
  return { update, overlay };
}
