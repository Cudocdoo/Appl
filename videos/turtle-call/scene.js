// "전화가 오면 생기는 일": 고개를 까딱이며 판을 돌리던 거북이 DJ가, 전화가 울리자 등딱지로 숨는다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';

export const look = { targetY: 0.9, captionTop: 1320, shadowOpacity: 0.36, environment: 'studio', samples: 32 };

const SHELL = '#3f9150', GROOVE = '#56a862', CREAM = '#f1edd8', HOLE = '#28552f', RED = '#e9392c', GRAY = '#d9dbdf', INK = '#2b2d31';
const R = 0.62, NECK = 0.48; // 등딱지의 반지름, 목의 길이

// ── 거북이: 레코드판 무늬 등딱지, 긴 목, 헤드폰 ──
function createTurtle(color) {
  const turtle = new THREE.Group(), body = new THREE.Group(), skin = plastic(color);
  turtle.add(body);
  put(body, new THREE.SphereGeometry(R, 64, 32, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 0.8, 1), plastic(SHELL, { roughness: 0.3 }), 0, 0.14, 0);
  for (const [a, tube] of [[0.42, 0.014], [0.72, 0.016], [1.0, 0.018], [1.27, 0.018]]) // 레코드판의 홈
    put(body, new THREE.TorusGeometry(R * Math.sin(a) + 0.003, tube, 10, 72).rotateX(Math.PI / 2), plastic(GROOVE), 0, 0.14 + 0.8 * R * Math.cos(a), 0);
  put(body, new THREE.SphereGeometry(0.13, 32, 16).scale(1, 0.3, 1), skin, 0, 0.14 + 0.8 * R - 0.015, 0); // 판 가운데의 라벨
  put(body, new THREE.TorusGeometry(R, 0.07, 16, 72).rotateX(Math.PI / 2), skin, 0, 0.15, 0);
  put(body, new THREE.CylinderGeometry(0.56, 0.5, 0.12, 48), plastic(CREAM), 0, 0.075, 0);
  put(body, new THREE.SphereGeometry(0.2, 32, 24).scale(1, 0.8, 0.45), matte(HOLE), 0, 0.31, 0.52);       // 머리가 드나드는 구멍
  for (const x of [-0.42, 0.42]) put(body, new THREE.SphereGeometry(0.13, 24, 16), skin, x, 0.1, -0.3);
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.4, 0.36, 0.4);
    put(arm, new THREE.CapsuleGeometry(0.085, 0.36, 8, 20).rotateX(Math.PI / 2), skin, 0, 0, 0.26);
    body.add(arm);
    return arm;
  });

  const neck = new THREE.Group(), head = new THREE.Group();
  body.add(neck); neck.add(head);
  const stem = put(neck, new THREE.CapsuleGeometry(0.11, NECK, 8, 24), skin);
  put(head, new THREE.SphereGeometry(0.27, 48, 32).scale(1.08, 0.95, 1), skin);
  const eyes = [-0.105, 0.105].map((x) => { const eye = put(head, new THREE.SphereGeometry(0.036, 24, 16), plastic('#1f2023'), x, 0.045, 0.243); eye.castShadow = false; return eye; });
  const smile = put(head, new THREE.TorusGeometry(0.05, 0.009, 8, 24, Math.PI).rotateZ(Math.PI), matte('#2f6b34'), 0, -0.05, 0.262);
  const gasp = put(head, new THREE.SphereGeometry(0.03, 16, 12).scale(1, 1.2, 0.5), matte('#2f6b34'), 0, -0.085, 0.262);
  smile.castShadow = gasp.castShadow = false;

  // 헤드폰은 머리를 따라다니다가, 머리가 숨으면 등딱지 위에 걸린다
  const phones = new THREE.Group(), white = plastic('#fbfbf9');
  put(phones, new THREE.TorusGeometry(0.3, 0.028, 12, 40, Math.PI), white);
  for (const x of [-0.3, 0.3]) {
    put(phones, new THREE.CylinderGeometry(0.11, 0.11, 0.09, 32).rotateZ(Math.PI / 2), white, x, 0, 0);
    put(phones, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 32).rotateZ(Math.PI / 2), plastic('#b9bdc3'), x * 0.85, 0, 0);
  }
  turtle.add(phones);
  return { turtle, body, arms, neck, stem, head, eyes, smile, gasp, phones };
}

// ── 턴테이블 ──
function createDeck(color) {
  const deck = new THREE.Group(), dark = plastic('#3a3d42');
  put(deck, box(1.3, 0.2, 0.62, 0.05), plastic(GRAY), 0, 0.1, 0);
  const platter = new THREE.Group();
  platter.position.set(-0.32, 0.2, 0);
  put(platter, new THREE.CylinderGeometry(0.26, 0.26, 0.04, 64), dark, 0, 0.02, 0);
  put(platter, new THREE.CylinderGeometry(0.095, 0.095, 0.012, 40), plastic(color), 0, 0.044, 0);
  put(platter, box(0.05, 0.012, 0.016, 0.004), plastic('#fbfbf9'), 0.17, 0.044, 0);            // 도는 것이 보이게 하는 표시
  deck.add(platter);
  for (const [x, z] of [[0.2, -0.16], [0.38, -0.16], [0.56, -0.16]]) put(deck, new THREE.CylinderGeometry(0.045, 0.05, 0.06, 24), dark, x, 0.23, z);
  put(deck, box(0.44, 0.02, 0.05, 0.008), dark, 0.38, 0.205, 0.12);
  const fader = put(deck, box(0.06, 0.05, 0.09, 0.012), plastic('#fbfbf9'), 0.38, 0.225, 0.12);
  return { deck, platter, fader };
}

// ── 휴대폰: 화면은 스스로 빛난다 ──
function createPhone(color) {
  const W = 0.3, H = 0.56;
  const draw = (paint) => drawing(W, H, 420, (p, w, h) => { p.fillStyle = '#34373c'; p.fillRect(0, 0, w, h); paint(p, w, h); });
  const bubble = (p, w, h, wide) => {
    p.fillStyle = '#f4f5f6'; p.fillRect(0, 0, w, h);
    p.fillStyle = color; p.beginPath(); p.roundRect(w * (0.9 - wide), h * 0.36, w * wide, h * 0.17, h * 0.06); p.fill();
    p.fillStyle = '#fff';
  };
  const screens = {
    idle: draw((p, w, h) => { p.fillStyle = '#4b4f56'; p.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.035); p.fillRect(w * 0.38, h * 0.27, w * 0.24, h * 0.02); }),
    ring: draw((p, w, h) => {
      p.fillStyle = RED; p.fillRect(0, 0, w, h);
      p.translate(w / 2, h * 0.5); p.rotate(-0.75);
      p.strokeStyle = p.fillStyle = '#fff'; p.lineWidth = w * 0.12; p.lineCap = 'round';
      p.beginPath(); p.arc(0, -w * 0.12, w * 0.25, 0.2 * Math.PI, 0.8 * Math.PI); p.stroke();
      for (const a of [0.2, 0.8]) { p.beginPath(); p.arc(w * 0.25 * Math.cos(a * Math.PI), -w * 0.12 + w * 0.25 * Math.sin(a * Math.PI), w * 0.095, 0, 7); p.fill(); }
    }),
    type: draw((p, w, h) => { bubble(p, w, h, 0.5); for (const x of [0.54, 0.65, 0.76]) { p.beginPath(); p.arc(w * x, h * 0.445, w * 0.035, 0, 7); p.fill(); } }),
    sent: draw((p, w, h) => { bubble(p, w, h, 0.76); p.fillRect(w * 0.24, h * 0.415, w * 0.44, h * 0.025); p.fillRect(w * 0.24, h * 0.46, w * 0.28, h * 0.025); }),
    alert: draw((p, w, h) => {
      p.fillStyle = '#f4f5f6'; p.beginPath(); p.roundRect(w * 0.08, h * 0.12, w * 0.84, h * 0.17, h * 0.04); p.fill();
      p.fillStyle = RED; p.beginPath(); p.arc(w * 0.22, h * 0.205, w * 0.06, 0, 7); p.fill();
      p.fillStyle = '#9a9ea6'; p.fillRect(w * 0.36, h * 0.18, w * 0.42, h * 0.02); p.fillRect(w * 0.36, h * 0.22, w * 0.26, h * 0.02);
    }),
  };
  const phone = new THREE.Group();
  put(phone, box(0.34, 0.62, 0.05, 0.024), plastic(INK), 0, 0.31, 0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: screens.idle, toneMapped: false }));
  screen.position.set(0, 0.31, 0.0265);
  phone.add(screen);
  const stand = new THREE.Group();
  put(stand, box(0.3, 0.07, 0.26, 0.025), plastic(GRAY), 0, 0.035, -0.06);
  return { phone, screen, screens, stand };
}

function bubbleShape() {
  const s = new THREE.Shape(), W = 0.11, H = 0.17, L = 0.035, C = 0.05;
  s.moveTo(-W + C, L); s.lineTo(-0.04, L); s.lineTo(-0.05, 0); s.lineTo(0.005, L); s.lineTo(W - C, L);
  s.absarc(W - C, L + C, C, -Math.PI / 2, 0); s.absarc(W - C, H - C, C, 0, Math.PI / 2);
  s.absarc(-W + C, H - C, C, Math.PI / 2, Math.PI); s.absarc(-W + C, L + C, C, Math.PI, 1.5 * Math.PI);
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 4, curveSegments: 16 }).translate(0, -H / 2, -0.02);
}

export async function createScene({ scene, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat, color = tl.object.color;
  const T = createTurtle(color), { deck, platter, fader } = createDeck(color), P = createPhone(color);
  deck.position.set(0, 0, 1.12);
  const STAND = new THREE.Vector3(1.22, 0, 0.95);
  P.stand.position.copy(STAND);
  scene.add(T.turtle, deck, P.phone, P.stand);

  // 벨이 울릴 때 양옆으로 퍼지는 표시
  const waves = [-1, 1].flatMap((side) => [0, 1].map((ring) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.15 + 0.12 * ring, 0.02, 10, 40, 1.3), new THREE.MeshBasicMaterial({ color: RED, transparent: true }));
    m.rotation.z = side > 0 ? -0.2 : Math.PI - 1.1;
    scene.add(m);
    return { m, side, ring };
  }));
  // 날아가는 문자와, 열 명을 뜻하는 작은 말풍선들
  const shape = bubbleShape();
  const text = put(scene, shape, plastic(color));
  const crowd = Array.from({ length: 10 }, (_, i) => {
    const m = put(scene, shape, plastic(GRAY));
    return { m, x: (i - 4.5) * 0.28, lit: s.lights[i] };
  });
  const gray = new THREE.Color(GRAY), green = new THREE.Color(color);

  // 눌리는 순간은 프레임과 프레임 사이에 둔다. 한 장 안에서 눌리면 눈이 두 겹으로 찍힌다
  const spring = (since, power) => { const t = since + 0.5; return t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75); };
  const window01 = (f, a, b, soft) => smooth((f - a) / soft) * (1 - smooth((f - b) / soft));
  const pulse = (f, times, fade) => times.reduce((top, t) => (f >= t ? Math.max(top, Math.exp((t - f) / fade)) : top), 0);
  const [HOME0, HOME1] = s.home;
  const djBeats = Array.from({ length: N / BEAT + 1 }, (_, k) => k * BEAT).filter((f) => f < s.stop || f >= HOME1);
  const hits = [...djBeats.map((f) => [f, 0.03]), ...s.rings.filter((r) => r >= s.hide).map((r) => [r, 0.045]), ...s.scoots.map((t) => [t, 0.06]),
    [s.hide, 0.06], [s.pop, 0.11], [s.phonesOn, 0.04]];

  // 디제잉 중인 정도: 전화가 울리면 뚝 끊기고, 20박에 돌아온다
  const djAt = (f) => Math.max(1 - smooth((f - s.stop) / 4), smooth((f - HOME1 + 12) / 12));
  // 고개: 박자마다 좌우 끝에 닿고, 끝에서 잠깐 머문다
  const bobAt = (f) => { return 0.32 * djAt(f) * Math.tanh(2.2 * Math.cos((Math.PI * f) / BEAT)) / Math.tanh(2.2); };
  // 숨은 정도: 0이면 다 나옴, 1이면 등딱지 속
  const hideAt = (f) => {
    if (f < s.hide - 5 || f >= s.pop) return 0;
    if (f < s.hide) return ((f - s.hide + 5) / 5) ** 2;
    const peek = smooth((f - s.peek[0] + 7) / 7) * (1 - smooth((f - s.peek[1] + 3) / 3));
    const peek2 = smooth((f - s.peek2 + 4) / 4), out = clamp((f - s.pop + 4) / 4) ** 0.7;
    return 1 - 0.3 * peek - 0.3 * peek2 - 0.7 * out * peek2; // 빼꼼은 눈까지만
  };
  const turtleX = (f) => {
    const away = s.scoots.reduce((x, t) => x - 0.22 * smooth((f - t + 6) / 6), 0);
    if (f < s.pop - 8) return away;
    return f < HOME0 ? mix(away, 0.1, smooth((f - s.pop + 8) / 8)) : mix(0.1, 0, smooth((f - HOME0) / (HOME1 - HOME0)));
  };
  // 판: 돌다가 4박에 멈추고, 20박에 다시 돈다. 끝에서 처음 각도로 돌아온다
  const SPIN = (2 * Math.PI) / 64, HELD = SPIN * (s.stop + 4);
  const spinAt = (f) => {
    const u = f - s.stop;
    if (u < 0) return SPIN * f;
    if (u < 8) return SPIN * (s.stop + u - (u * u) / 16);
    return mix(HELD, SPIN * (f - N) + 8 * Math.PI, smooth((f - HOME1 + 16) / 16));
  };
  const scratchAt = (f) => s.scratches.reduce((sum, t) => { const u = (f - t) / 8; return u >= 0 && u < 1 ? sum + Math.sin(2 * Math.PI * u) * (1 - u) : sum; }, 0);

  const REST = new THREE.Vector3(0.14, 0.74, 0.08), restTurn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0.3, 0.75));
  const worn = new THREE.Vector3(), wornTurn = new THREE.Quaternion(), at = new THREE.Vector3();

  function placeTurtle(f) {
    const h = hideAt(f), bob = bobAt(f), squash = hits.reduce((sum, [t, power]) => sum + spring(f - t, power), 0);
    const hop = s.scoots.reduce((up, t) => { const p = (f - t + 6) / 6; return p > 0 && p < 1 ? Math.max(up, 0.09 * 4 * p * (1 - p)) : up; }, 0);
    const ringing = f >= s.hide && f < s.freeze ? pulse(f, s.rings, 5) : 0;
    T.turtle.position.set(turtleX(f), hop, 0);
    T.turtle.rotation.z = 0.035 * ringing * Math.sin(f * 2.6);
    T.body.scale.set(1 + 0.4 * squash, 1 - squash, 1 + 0.4 * squash);

    // 목과 머리
    const scared = smooth((f - s.stop - 2) / 5) * (f < s.pop ? 1 : 0), texting = window01(f, s.pop, HOME0, 4);
    const stretch = 1 + spring(f - s.pop, 0.3), long = NECK * (1 - h) * stretch, deep = smooth((h - 0.6) / 0.4);
    T.neck.position.set(0, mix(0.3, 0.27, deep), mix(0.42, 0.1, deep));
    T.neck.rotation.set(0.3 * (1 - deep), 0, bob - 0.22 * scared * (1 - h) - 0.2 * texting);
    T.stem.scale.y = Math.max(0.02, long / NECK); T.stem.position.y = long / 2;
    T.head.position.y = long + 0.14 * (1 - 0.6 * h);
    T.head.rotation.set(-0.3 * (1 - deep) + 0.12 * texting + 0.1 * pulse(f, s.types, 2.5), 0.5 * scared * (1 - h) + 0.45 * texting, -0.45 * bob);
    T.head.scale.setScalar(1 - 0.15 * h);
    T.head.visible = T.stem.visible = h < 0.97;
    const wide = smooth((f - s.wide + 3) / 3) * (f < s.pop ? 1 : 1 - smooth((f - s.pop) / 6)) * (1 + spring(f - s.wide, 0.3));
    const blink = [40, 372, 430].reduce((low, t) => Math.min(low, clamp(Math.abs(f - t) / 3)), 1);
    T.eyes.forEach((eye) => eye.scale.set(1 + 0.75 * wide, (1 + 0.75 * wide) * Math.max(0.12, blink), 1));
    T.gasp.visible = f >= s.stop + 2 && f < s.pop; T.smile.visible = !T.gasp.visible;

    // 앞발: 왼발은 판을 긁고, 오른발은 문자를 친다. 숨을 때는 함께 들어간다
    const hold = window01(f, s.pop + 1, HOME0, 5), tuck = 1 - 0.9 * smooth(h * 1.6), scratch = scratchAt(f);
    T.arms[0].rotation.set(0.1 - 0.06 * djAt(f) * Math.cos((Math.PI * f) / 8), -0.35 * scratch, 0);
    T.arms[1].rotation.set(mix(0.1, -0.5, hold) + 0.16 * pulse(f, s.types, 2), 0.5 * hold, 0);
    T.arms.forEach((arm) => arm.scale.setScalar(tuck));
    platter.rotation.y = -(spinAt(f) + 0.7 * scratch);
    fader.position.x = 0.38 + 0.12 * djAt(f) * Math.sin((Math.PI * f) / 32);

    // 헤드폰
    T.turtle.updateMatrixWorld(true);
    T.head.getWorldPosition(worn); T.turtle.worldToLocal(worn); T.head.getWorldQuaternion(wornTurn);
    const off = clamp((f - s.hide + 4) / (s.phonesDrop - s.hide + 4)) ** 2 * (f < s.phonesOn ? 1 - smooth((f - s.phonesOn + 9) / 9) : 0);
    const fly = f > s.phonesOn - 9 && f < s.phonesOn ? 0.5 * Math.sin(Math.PI * clamp((f - s.phonesOn + 9) / 9)) : 0;
    T.phones.position.lerpVectors(worn, REST, off);
    T.phones.position.y += fly + (off > 0 && f < s.phonesDrop ? 0.25 * (1 - off) * off * 4 * 0.3 : 0);
    T.phones.quaternion.copy(wornTurn).slerp(restTurn, off);
    T.phones.rotateZ(spring(f - s.phonesDrop, 0.35) + 0.12 * ringing * Math.sin(f * 2.6) * off);
    T.phones.position.y -= squash * 0.5 * off;
  }

  function placePhone(f) {
    const loop = (f - s.buzz + N) % N, buzzing = loop < 14 ? Math.exp(-loop / 7) * Math.sin(loop * 2.9) : 0; // 끝에서 처음으로 이어지는 떨림
    const ringing = f >= s.stop && f < s.freeze, t = ringing ? f - s.rings.filter((r) => r <= f).at(-1) : 99;
    const shake = t < 14 ? Math.exp(-t / 6) * Math.sin(t * 2.4) : 0;
    const held = smooth((f - s.pop) / 5) * (1 - smooth((f - HOME0) / (HOME1 - HOME0))), tap = pulse(f, s.types, 2);
    P.phone.position.set(mix(STAND.x, turtleX(f) + 0.66, held) + 0.012 * buzzing, mix(0.06, 0.4, held) + 0.06 * Math.abs(shake) - 0.02 * tap, mix(STAND.z, 1.0, held));
    P.phone.rotation.set(mix(-0.28, -0.08, held), -0.2 * held, 0.13 * shake + 0.05 * buzzing - 0.1 * held + 0.3 * spring(f - s.send, 0.3));
    P.phone.scale.setScalar(1 + 0.2 * held);
    P.screen.material.map = ringing ? P.screens.ring : f >= s.pop + 2 && f < s.send ? P.screens.type : f >= s.send && f < HOME1 ? P.screens.sent : loop < 22 ? P.screens.alert : P.screens.idle;
    for (const { m, side, ring } of waves) {
      const u = t - ring * 2;
      m.visible = ringing && u >= 0 && u < 13;
      m.position.set(STAND.x + side * (0.27 + 0.012 * u), 0.62, STAND.z - 0.08);
      m.scale.setScalar(0.8 + 0.5 * (1 - Math.exp(-u / 3)));
      m.material.opacity = 1 - smooth((u - 5) / 8);
    }
    // 문자가 슝 날아간다
    const go = (f - s.send) / 13;
    text.visible = go > -0.1 && go < 1;
    text.position.set(P.phone.position.x + 0.1 + 2.0 * go, P.phone.position.y + 0.55 + 2.6 * go - 0.6 * go * go, P.phone.position.z);
    text.rotation.z = -0.5 * go;
    text.scale.setScalar(1.3 * smooth((go + 0.1) * 6));
  }

  function placeCrowd(f) {
    const tilt = bobAt(f) * smooth((f - s.lights.at(-1) - 6) / 10);
    crowd.forEach(({ m, x, lit }, i) => {
      const come = smooth((f - s.bubbles + 7 + (9 - i) * 0.5) / 6), leave = clamp((f - s.bubblesLeave + i * 0.4) / 9);
      m.visible = come > 0 && leave < 1;
      m.position.set(x, 2.0 + 0.5 * (1 - come) + 1.6 * leave * leave - 0.05 * Math.abs(tilt) / 0.32, 0.3);
      m.rotation.z = 0.9 * tilt;
      m.scale.setScalar(come * (1 - leave) * (1 + spring(f - s.bubbles, 0.25) + (lit ? spring(f - lit, 0.45) : 0)));
      m.material.color.copy(gray).lerp(green, lit ? smooth((f - lit + 1) / 3) : 0);
    });
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeTurtle(f); placePhone(f); placeCrowd(f);
  }

  let laid = false;
  function overlay() {
    if (laid) return;
    laid = true;
    const PLACE = { 0: [88, 0], 4: [100, -6], 5: [76, 104], 6: [60, -14], 7: [124, 92], 8: [34, 192] }; // 줄마다 [글자 크기, 내려오는 만큼]
    document.querySelectorAll('.caption').forEach((line, i) => {
      const [size, down] = PLACE[i] ?? [76, 0];
      line.style.fontSize = `${size}px`;
      line.style.marginTop = '0';
      line.style.top = `${look.captionTop + down}px`;
      if (i === 7) line.style.color = '#2f8a3a';
      if (line.scrollWidth > tl.width * 0.82) throw new Error(`자막이 화면보다 넓어요: ${line.textContent}`);
    });
  }
  return { update, overlay };
}
