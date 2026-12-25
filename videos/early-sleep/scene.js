// "오늘은 진짜 일찍 잔다": 10시 30분에 누웠는데 알람만 맞추다 새벽 1시 58분. 알고 보니 그때서야 내 시간이 시작된 것이었다.
// 나무늘보는 처음과 마지막에만 나온다(videos/sloth/dj.js).
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { spring } from '/videos/sloth/sloth.js';
import { createDJ } from '/videos/sloth/dj.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const CORAL = '#ee8763', YELLOW = '#ffc93c', GRAY = '#d3d6db', INK = '#2b2d31', WOOD = '#d9b48a';
const FONT = 'Pretendard';
const basic = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
const SET = [[0, 'scratch'], [2, 'groove'], [4, 'double'], [5, 'cue'], [6, 'drop'], [7, 'hype']];

// ── 침대: 옆에서 본 모습. 머리는 왼쪽, 얼굴은 보는 사람 쪽 ──
function createBed() {
  const bed = new THREE.Group(), wood = matte(WOOD);
  put(bed, box(0.1, 0.95, 0.9, 0.04), wood, -0.95, 0.475, 0);
  put(bed, box(0.08, 0.5, 0.9, 0.035), wood, 0.95, 0.25, 0);
  put(bed, box(1.84, 0.14, 0.84, 0.04), wood, 0, 0.23, 0);
  put(bed, box(1.8, 0.22, 0.82, 0.09), matte('#f3f1ec'), 0, 0.38, 0);
  const pillow = put(bed, box(0.46, 0.2, 0.62, 0.095), matte('#cfdbe8'), -0.63, 0.55, 0.02);
  pillow.rotation.z = 0.22;
  const cover = new THREE.Group();                                   // 이불: 숨을 쉬듯 오르내린다
  cover.position.set(0.24, 0.44, 0);
  put(cover, box(1.3, 0.36, 0.9, 0.17), matte(CORAL), 0, 0.13, 0);
  put(cover, box(0.2, 0.33, 0.915, 0.15), matte('#fbf4ea'), -0.58, 0.16, 0);
  bed.add(cover);
  const head = new THREE.Group();
  head.position.set(-0.55, 0.79, 0.16);
  put(head, new THREE.SphereGeometry(0.23, 48, 32), plastic('#f3d3b8'));
  const hair = put(head, new THREE.SphereGeometry(0.242, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.44), matte('#4b3a31'));
  hair.rotation.set(-0.5, 0, 0.35);
  const white = plastic('#ffffff'), black = plastic(INK);
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group(), a = side * 0.36;
    eye.position.set(Math.sin(a) * 0.222, 0.0, Math.cos(a) * 0.222); eye.rotation.y = a;
    const open = new THREE.Group(), ball = put(open, new THREE.SphereGeometry(0.058, 24, 16), white), dot = put(open, new THREE.SphereGeometry(0.034, 24, 16), black, 0, 0, 0.034);
    ball.scale.z = dot.scale.z = 0.5;
    const shut = put(eye, new THREE.TorusGeometry(0.036, 0.009, 8, 24, Math.PI), black, 0, 0.01, 0.006);
    shut.rotation.z = Math.PI;
    eye.add(open); head.add(eye);
    return { open, ball, shut };
  });
  for (const side of [-1, 1]) { const m = put(head, new THREE.SphereGeometry(0.036, 16, 12), matte('#f2a596'), side * 0.135, -0.075, 0.165); m.scale.z = 0.35; m.castShadow = false; }
  bed.add(head);
  return { bed, cover, head, eyes };
}

function createLamp() {
  const lamp = new THREE.Group(), shade = matte('#fbe9b7', { emissive: YELLOW, emissiveIntensity: 0 });
  put(lamp, box(0.62, 0.44, 0.44, 0.04), matte(WOOD), 0, 0.22, 0);                                // 협탁: 앞에는 시계, 뒤에는 전등
  put(lamp, box(0.4, 0.03, 0.02, 0.008), matte('#b98f63'), 0, 0.3, 0.22);
  put(lamp, new THREE.CylinderGeometry(0.014, 0.014, 0.6, 16), matte('#8d9098'), 0, 0.72, -0.14);
  put(lamp, new THREE.CylinderGeometry(0.12, 0.2, 0.26, 48), shade, 0, 1.08, -0.14);
  return { lamp, shade };
}

// ── 탁상시계: 숫자는 화면에 스스로 빛난다 ──
function createClock() {
  const clock = new THREE.Group();
  put(clock, box(0.78, 0.4, 0.2, 0.09), plastic('#33363b'), 0, 0.23, 0);
  const feet = [-0.24, 0.24].map((x) => put(clock, box(0.1, 0.05, 0.14, 0.02), plastic('#33363b'), x, 0.02, 0));   // 떠 있을 때는 감춘다
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.29), null);
  face.position.set(0, 0.23, 0.1015);
  const cache = {};
  const show = (minutes) => {                                        // minutes: 밤 10시부터 흐른 분
    const h = ((10 + Math.floor(minutes / 60) - 1) % 12) + 1, label = `${h}:${String(minutes % 60).padStart(2, '0')}`;
    face.material = cache[label] ??= basic(drawing(0.66, 0.29, 640, (p, w, h2) => {
      p.fillStyle = '#1d1f23'; p.fillRect(0, 0, w, h2);
      p.fillStyle = '#ffd98a'; p.font = `800 ${h2 * 0.82}px ${FONT}`; p.fillText(label, w / 2, h2 * 0.54);
    }));
  };
  clock.add(face); show(30);
  return { clock, show, feet };
}

// ── 휴대폰: 영상 목록은 긴 띠 한 장이고, 넘기면 띠가 위로 올라간다 ──
const PW = 0.3, PH = 0.56, S = 720;
const VIDEOS = [
  ['#8ec5e8', '세탁기 청소법', (p, w, h) => {
    p.fillStyle = '#fff'; p.beginPath(); p.roundRect(w * 0.2, h * 0.2, w * 0.6, h * 0.4, w * 0.05); p.fill();
    p.fillStyle = '#c9d3dc'; p.fillRect(w * 0.2, h * 0.265, w * 0.6, h * 0.008);
    p.fillStyle = '#4c6f8c'; p.beginPath(); p.arc(w / 2, h * 0.435, w * 0.2, 0, 7); p.fill();
    p.fillStyle = '#a9dcf5'; p.beginPath(); p.arc(w / 2, h * 0.435, w * 0.15, 0.1, Math.PI + 0.1); p.fill();
    p.fillStyle = '#fff'; for (const [x, y, r] of [[0.42, 0.42, 0.03], [0.55, 0.4, 0.04], [0.5, 0.45, 0.025]]) { p.beginPath(); p.arc(w * x, h * y, w * r, 0, 7); p.fill(); }
  }],
  ['#a8dcc0', '무인도 집 짓기', (p, w, h) => {
    p.fillStyle = '#58b4d6'; p.fillRect(0, h * 0.52, w, h * 0.48);
    p.fillStyle = '#f2dca0'; p.beginPath(); p.ellipse(w / 2, h * 0.58, w * 0.42, h * 0.07, 0, 0, 7); p.fill();
    p.fillStyle = '#b5834f'; p.fillRect(w * 0.32, h * 0.42, w * 0.3, h * 0.15); p.fillStyle = '#7a5230'; p.fillRect(w * 0.43, h * 0.48, w * 0.09, h * 0.09);
    p.fillStyle = '#5f9b4c'; p.beginPath(); p.moveTo(w * 0.24, h * 0.43); p.lineTo(w * 0.47, h * 0.3); p.lineTo(w * 0.7, h * 0.43); p.fill();
    p.strokeStyle = '#8a6238'; p.lineWidth = w * 0.035; p.beginPath(); p.moveTo(w * 0.78, h * 0.58); p.quadraticCurveTo(w * 0.8, h * 0.42, w * 0.74, h * 0.3); p.stroke();
    p.strokeStyle = '#4c8a3c'; p.lineWidth = w * 0.04; for (const a of [-2.8, -2.2, -1.2, -0.5, 0.2]) { p.beginPath(); p.moveTo(w * 0.74, h * 0.3); p.lineTo(w * 0.74 + Math.cos(a) * w * 0.17, h * 0.3 + Math.sin(a) * w * 0.12 + w * 0.03); p.stroke(); }
  }],
  ['#f6c9a0', '라면 물 계량', (p, w, h) => {
    p.fillStyle = '#d9503f'; p.beginPath(); p.arc(w / 2, h * 0.42, w * 0.33, 0, Math.PI); p.fill();
    p.strokeStyle = '#f7dc7c'; p.lineWidth = w * 0.035; for (let i = -3; i <= 3; i++) { p.beginPath(); p.arc(w / 2 + i * w * 0.075, h * 0.41, w * 0.05, Math.PI, 0); p.stroke(); }
    p.fillStyle = '#fff'; p.beginPath(); p.arc(w * 0.56, h * 0.385, w * 0.075, 0, 7); p.fill(); p.fillStyle = '#f5b32f'; p.beginPath(); p.arc(w * 0.56, h * 0.385, w * 0.04, 0, 7); p.fill();
  }],
  ['#d8c6ee', '고양이의 하루', (p, w, h) => {
    p.fillStyle = '#5b5560'; p.beginPath(); p.arc(w / 2, h * 0.42, w * 0.25, 0, 7); p.fill();
    for (const k of [-1, 1]) { p.beginPath(); p.moveTo(w * (0.5 + k * 0.24), h * 0.4); p.lineTo(w * (0.5 + k * 0.21), h * 0.24); p.lineTo(w * (0.5 + k * 0.05), h * 0.31); p.fill(); }
    p.fillStyle = '#ffe07a'; for (const k of [-1, 1]) { p.beginPath(); p.arc(w * (0.5 + k * 0.1), h * 0.41, w * 0.045, 0, 7); p.fill(); }
    p.fillStyle = '#f3a7a0'; p.beginPath(); p.arc(w / 2, h * 0.45, w * 0.025, 0, 7); p.fill();
  }],
  ['#f4e3a4', '돌 쌓기 3시간', (p, w, h) => {
    p.fillStyle = '#8c8f95'; for (const [y, r] of [[0.56, 0.3], [0.485, 0.23], [0.42, 0.17], [0.365, 0.12], [0.32, 0.075]]) { p.beginPath(); p.ellipse(w * (0.5 + (r * 7 % 0.06) - 0.03), h * y, w * r, h * 0.036, 0, 0, 7); p.fill(); }
  }],
  ['#9fd8e6', '문어 심장은 3개', (p, w, h) => {
    p.fillStyle = '#b06ac2'; p.beginPath(); p.ellipse(w / 2, h * 0.33, w * 0.3, h * 0.165, 0, 0, 7); p.fill();
    p.strokeStyle = '#b06ac2'; p.lineWidth = w * 0.085; p.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const x = w * (0.26 + i * 0.096), k = i < 3 ? -1 : 1; p.beginPath(); p.moveTo(x, h * 0.43); p.quadraticCurveTo(x + k * w * 0.02, h * 0.55, x + k * w * (0.1 - 0.02 * (i % 3)), h * 0.59); p.stroke(); }
    for (const k of [-1, 1]) { p.fillStyle = '#fff'; p.beginPath(); p.arc(w * (0.5 + k * 0.11), h * 0.42, w * 0.055, 0, 7); p.fill(); p.fillStyle = INK; p.beginPath(); p.arc(w * (0.5 + k * 0.1), h * 0.422, w * 0.03, 0, 7); p.fill(); }
  }],
];
function createPhone() {
  const phone = new THREE.Group();
  put(phone, box(0.34, 0.62, 0.045, 0.022), plastic(INK), 0, 0, 0);
  const plane = new THREE.PlaneGeometry(PW, PH);
  const alarm = (on) => basic(drawing(PW, PH, S, (p, w, h) => {
    p.fillStyle = '#ffffff'; p.fillRect(0, 0, w, h);
    p.fillStyle = '#8a8d94'; p.font = `700 ${w * 0.13}px ${FONT}`; p.fillText('알람', w / 2, h * 0.18);
    p.fillStyle = on ? '#1d1d1f' : '#b9bcc3'; p.font = `800 ${w * 0.35}px ${FONT}`; p.fillText('7:00', w / 2, h * 0.4);
    p.fillStyle = on ? '#4cb865' : '#d6d9de'; p.beginPath(); p.roundRect(w * 0.31, h * 0.58, w * 0.38, w * 0.2, w * 0.1); p.fill();
    p.fillStyle = '#fff'; p.beginPath(); p.arc(w * (on ? 0.59 : 0.41), h * 0.58 + w * 0.1, w * 0.08, 0, 7); p.fill();
  }));
  const alarms = [alarm(false), alarm(true)];
  const n = VIDEOS.length + 1;
  const strip = drawing(PW, PH * n, S, (p, w, all) => {
    const h = all / n;
    p.drawImage(alarms[1].map.image, 0, 0, w, h);
    VIDEOS.forEach(([color, title, art], i) => {
      p.save(); p.translate(0, h * (i + 1)); p.beginPath(); p.rect(0, 0, w, h); p.clip();
      p.fillStyle = color; p.fillRect(0, 0, w, h); art(p, w, h);
      p.fillStyle = 'rgba(20,22,26,0.78)'; p.fillRect(0, h * 0.74, w, h * 0.26);
      p.fillStyle = '#fff'; p.font = `800 ${w * 0.135}px ${FONT}`; p.fillText(title, w / 2, h * 0.845);
      p.fillStyle = 'rgba(255,255,255,0.35)'; p.fillRect(w * 0.08, h * 0.935, w * 0.84, h * 0.01); p.fillStyle = '#ff5a4d'; p.fillRect(w * 0.08, h * 0.935, w * 0.3, h * 0.01);
      p.restore();
    });
  });
  strip.repeat.set(1, 1 / n);
  const feed = basic(strip);
  const screen = new THREE.Mesh(plane, alarms[0]);
  screen.position.z = 0.0235;
  phone.add(screen);
  // 문어의 심장 세 개
  const shape = new THREE.Shape(); shape.moveTo(0, -0.03); shape.bezierCurveTo(-0.06, 0.012, -0.03, 0.045, 0, 0.018); shape.bezierCurveTo(0.03, 0.045, 0.06, 0.012, 0, -0.03);
  const hearts = [[-0.05, 0.088], [0, 0.128], [0.05, 0.088]].map(([x, y]) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), new THREE.MeshBasicMaterial({ color: '#ff4f5e', toneMapped: false }));
    m.position.set(x, y, 0.026); phone.add(m);
    return m;
  });
  return { phone, screen, alarms, feed, strip, hearts, scroll: (k) => { strip.offset.y = 1 - (k + 1) / n; } };
}

export async function createScene({ scene, camera, tl }) {
  await Promise.all([700, 800].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`, '0123456789: 알람세탁기청소법무인도집짓기라면물계량고양이의하루돌쌓기시간문어심장은개출근일안내')));
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const dj = await createDJ({ scene, camera, tl, targetY: look.targetY });
  const B = createBed(), L = createLamp(), C = createClock(), P = createPhone();
  const room = new THREE.Group();
  room.add(B.bed, L.lamp); L.lamp.position.set(-1.36, 0, 0.05);
  scene.add(room, C.clock, P.phone);
  const cold = new THREE.PointLight('#a9d4ff', 0, 1.6, 1.5);         // 얼굴에 비치는 휴대폰 불빛
  cold.position.set(-0.3, 0.98, 0.55); B.bed.add(cold);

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
  const MINUTES = [[0, 30], [s.swipes[1], 100], [s.swipes[2], 170], [42 * BEAT, 230], [s.stop, 238]]; // 밤 10시부터 흐른 분
  const minutesAt = (f) => {
    const i = MINUTES.findLastIndex(([at]) => f + 0.5 >= at), [at, now] = MINUTES[i], before = MINUTES[Math.max(0, i - 1)][1];
    const k = clamp((f - at) / 12);
    return k >= 1 || i < 1 || i === 4 ? now : Math.round(mix(before, now, k) / 10) * 10;     // 훌쩍 넘어가는 동안 숫자가 휘리릭
  };

  function placeDJ(f) {
    const on = f < N / 2 ? 1 - smooth((f - s.bed + 9) / 9) : rise(f, s.home + 6, 9);
    dj.place({ set: SET, beat: f / BEAT, scale: on });
  }
  function placeRoom(f) {
    const hero = show(f, s.rise + 4, s.stop - 5), on = show(f, s.bed, s.leave - 4);
    // 휴대폰이 커지는 동안 침대는 자리를 비켜 준다
    const size = on * (1 - hero) * (1 + spring(f - s.bed, 0.08) + spring(f - s.stop, 0.06));
    room.visible = size > 0.002; room.scale.setScalar(Math.max(size, 1e-4)); room.position.set(0.3, 0, 0);
    const lamp = 1 - smooth(f - s.lampOff + 0.5);
    L.shade.color.set('#d9d6cf').lerp(new THREE.Color('#fbe9b7'), lamp);
    L.shade.emissiveIntensity = 0.85 * (1 - smooth(f - s.lampOff + 0.5));
    B.cover.scale.y = 1 + 0.045 * Math.sin((Math.PI * f) / BEAT / 2);
    const awake = f >= s.stop - 8, shut = f + 0.5 >= s.close && f + 0.5 < s.glow, blink = awake && [47, 49.5, 49.75].some((b) => Math.abs(f - b * BEAT) < 1.6);
    for (const eye of B.eyes) {
      const closed = shut || blink;
      eye.open.visible = !closed; eye.shut.visible = closed;
      eye.open.scale.setScalar(awake ? 1.18 : 0.92);
      eye.ball.visible = true;
    }
    B.head.rotation.z = awake ? 0.03 * Math.sin((Math.PI * f) / BEAT) : 0.05;
    cold.intensity = f >= s.glow ? 0.9 : 0;
    // 시계: 협탁 옆 바닥 → 휴대폰 옆 → 이불 위에 크게
    const big = rise(f, s.stop, 6), beat = pulse(f, [46, 47, 48, 49, 50, 51].map((b) => b * BEAT), 3);
    const x = mix(mix(-1.06, 0.98, hero), 0.3, big), y = mix(mix(0.44, 0.42, hero), 1.42, big);
    const jump = pulse(f, [s.swipes[1], s.swipes[2], 42 * BEAT], 5);
    C.clock.position.set(x, y + 0.06 * jump, mix(0.17, 0.25, hero));
    for (const foot of C.feet) foot.visible = hero < 0.01 && big < 0.01;
    C.clock.scale.setScalar(Math.max(on * mix(mix(0.72, 1.15, hero), 1.55, big) * (1 + 0.05 * beat + spring(f - s.stop, 0.1)), 1e-4));
    C.clock.rotation.z = 0.05 * jump * Math.sin(f * 1.9);
    C.clock.visible = on > 0.002;
    C.show(minutesAt(f));
  }
  function placePhone(f) {
    const hero = show(f, s.rise + 4, s.stop - 5), on = show(f, s.glow, s.leave - 4);
    P.phone.visible = on > 0.002;
    P.phone.scale.setScalar(Math.max(on * mix(0.62, 2.9, hero), 1e-4) * (1 + spring(f - s.alarm, 0.02)));
    P.phone.position.set(mix(0.12, -0.42, hero), mix(1.02, 1.12, hero) + 0.25 * Math.sin(Math.PI * hero), mix(0.5, 0.3, hero));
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
      m.position.set(mix(x, wx, turn), mix(1.0 + 0.5 * (1 - come), wy, turn) - 2.6 * sink * sink, mix(0, 0.21, turn));
      const grow = come * (1 + spring(f - at, 0.16));
      m.scale.set(mix(grow, 2.25, turn), mix(grow, 0.46, turn) , mix(1, 0.35, turn));
      if (!stay) m.scale.multiplyScalar(Math.max(1 - turn, 1e-4));
      if (sink >= 1) continue;
      // 노란 넷은 이미 켜져 있고, 셋이 더 켜져 일곱이 된다. 나중에 하나씩 꺼지고 하나만 남는다
      const lit = mine ? 1 : k >= 0 && k < 3 ? smooth((f - s.lights[k] + 1) / 2) : 0;
      const order = [0, 1, 2, 6, 7, 8].indexOf(k), gone = order < 0 ? 0 : smooth((f - s.off[order] + 1) / 2);
      const glow = lit * (1 - gone);
      m.material.color.copy(gray).lerp(dark, turn).lerp(yellow, glow); m.material.emissiveIntensity = 0.45 * glow;
    }
    labels.forEach(({ m, at }) => { m.material.opacity = smooth((f - at) / 6) * (1 - smooth((f - s.build + 14) / 8)); m.visible = m.material.opacity > 0; });
    house.visible = f > s.build - 6 && sink < 1;
    house.scale.set(1, Math.max(smooth((f - s.build + 5) / 12), 1e-3) * (1 + spring(f - s.build - 8, 0.05)), 1);
    house.position.set(0, -2.6 * sink * sink, -0.02);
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
    const PLACE = { 0: [88, 0], 10: [84, 104], 9: [84, 0], 11: [100, -6], 12: [68, 118], 13: [28, 214], 15: [88, 0] }; // 줄마다 [글자 크기, 내려오는 만큼]
    document.querySelectorAll('.caption').forEach((line, i) => {
      const [size, down] = PLACE[i] ?? [78, 0];
      line.style.fontSize = `${size}px`; line.style.marginTop = '0'; line.style.top = `${look.captionTop + down}px`;
      if (line.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${line.textContent}`);
    });
  }
  return { update, overlay };
}
