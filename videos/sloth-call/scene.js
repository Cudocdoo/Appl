// "전화가 오면 생기는 일": 능청스럽게 리듬 타던 나무늘보 DJ가, 전화가 울리자 두 손으로 눈을 가린다.
// 나무늘보(videos/sloth)는 처음에 전신으로 등장하고, 전화가 울리면 오른쪽 아래 얼굴 캠으로 가서 반응한다. 그동안 휴대폰이 가운데 주인공이 된다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createSloth, spring, pose, TILT } from '/videos/sloth/sloth.js';

export const look = { targetY: 1.05, captionTop: 1320, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const GREEN = '#8fce5a', RED = '#e9392c', GRAY = '#d9dbdf', INK = '#2b2d31';
const SMALL = 0.7;                                    // 물체는 작게, 여백은 넓게: 전신 무대를 줄인다
const TO_CAM = [70, 80], TO_STAGE = [416, 428];      // 나무늘보가 얼굴 캠으로 가는 프레임, 무대로 돌아오는 프레임

// ── 턴테이블 ──
function createDeck() {
  const deck = new THREE.Group(), dark = plastic('#3a3d42');
  put(deck, box(1.3, 0.2, 0.62, 0.05), plastic(GRAY), 0, 0.1, 0);
  const platter = new THREE.Group();
  platter.position.set(-0.32, 0.2, 0);
  put(platter, new THREE.CylinderGeometry(0.26, 0.26, 0.04, 64), dark, 0, 0.02, 0);
  put(platter, new THREE.CylinderGeometry(0.095, 0.095, 0.012, 40), plastic('#ee8763'), 0, 0.044, 0);
  put(platter, box(0.05, 0.012, 0.016, 0.004), plastic('#fbfbf9'), 0.17, 0.044, 0);            // 도는 것이 보이게 하는 표시
  deck.add(platter);
  for (const x of [0.2, 0.38, 0.56]) put(deck, new THREE.CylinderGeometry(0.045, 0.05, 0.06, 24), dark, x, 0.23, -0.16);
  put(deck, box(0.44, 0.02, 0.05, 0.008), dark, 0.38, 0.205, 0.12);
  const fader = put(deck, box(0.06, 0.05, 0.09, 0.012), plastic('#fbfbf9'), 0.38, 0.225, 0.12);
  return { deck, platter, fader };
}

// ── 휴대폰: 화면은 스스로 빛난다 ──
function createPhone() {
  const W = 0.3, H = 0.56;
  const draw = (paint) => drawing(W, H, 420, (p, w, h) => { p.fillStyle = '#34373c'; p.fillRect(0, 0, w, h); paint(p, w, h); });
  const screens = {
    idle: draw((p, w, h) => { p.fillStyle = '#4b4f56'; p.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.035); p.fillRect(w * 0.38, h * 0.27, w * 0.24, h * 0.02); }),
    ring: draw((p, w, h) => {
      p.fillStyle = RED; p.fillRect(0, 0, w, h);
      p.translate(w / 2, h * 0.5); p.rotate(-0.75);
      p.strokeStyle = p.fillStyle = '#fff'; p.lineWidth = w * 0.12; p.lineCap = 'round';
      p.beginPath(); p.arc(0, -w * 0.12, w * 0.25, 0.2 * Math.PI, 0.8 * Math.PI); p.stroke();
      for (const a of [0.2, 0.8]) { p.beginPath(); p.arc(w * 0.25 * Math.cos(a * Math.PI), -w * 0.12 + w * 0.25 * Math.sin(a * Math.PI), w * 0.095, 0, 7); p.fill(); }
    }),
    alert: draw((p, w, h) => {
      p.fillStyle = '#f4f5f6'; p.beginPath(); p.roundRect(w * 0.08, h * 0.12, w * 0.84, h * 0.17, h * 0.04); p.fill();
      p.fillStyle = RED; p.beginPath(); p.arc(w * 0.22, h * 0.205, w * 0.06, 0, 7); p.fill();
      p.fillStyle = '#9a9ea6'; p.fillRect(w * 0.36, h * 0.18, w * 0.42, h * 0.02); p.fillRect(w * 0.36, h * 0.22, w * 0.26, h * 0.02);
    }),
  };
  // 문자 대화: 한 자씩 찍고 → 보내고 → 상대가 쓰는 중 → 답장. 상태마다 화면을 한 장씩 미리 그려 둔다
  const MINE = '무슨 일이야?', YOURS = '그냥 ㅋㅋ';
  const chat = ({ typed = '', sent, dots, reply }) => draw((p, w, h) => {
    p.fillStyle = '#ffffff'; p.fillRect(0, 0, w, h);
    p.font = `700 ${w * 0.205}px Pretendard`;
    const line = h * 0.135;
    const bubble = (lines, y, mine) => {
      const wide = lines.length ? Math.max(...lines.map((t) => p.measureText(t).width)) + w * 0.16 : w * 0.42, tall = line * Math.max(1, lines.length) + h * 0.05, x = mine ? w * 0.95 - wide : w * 0.05;
      p.fillStyle = mine ? '#2f8a3a' : '#e6e8ec'; p.beginPath(); p.roundRect(x, y, wide, tall, h * 0.07); p.fill();
      p.fillStyle = mine ? '#ffffff' : '#1d1d1f';
      if (lines.length) lines.forEach((t, i) => p.fillText(t, x + wide / 2, y + h * 0.03 + line * (i + 0.5)));
      else for (const i of [-1, 0, 1]) { p.fillStyle = '#9a9ea6'; p.beginPath(); p.arc(x + wide / 2 + i * w * 0.085, y + tall / 2, w * 0.028, 0, 7); p.fill(); }
    };
    if (sent) bubble(MINE.split(' '), h * 0.06, true);
    if (dots) bubble([], h * 0.45, false);
    if (reply) bubble([YOURS], h * 0.45, false);
    // 글을 쓰는 칸
    p.fillStyle = '#f0f1f4'; p.beginPath(); p.roundRect(w * 0.05, h * 0.8, w * 0.9, h * 0.14, h * 0.05); p.fill();
    p.fillStyle = '#1d1d1f'; p.textAlign = 'left'; p.font = `700 ${w * 0.15}px Pretendard`; p.fillText(typed, w * 0.1, h * 0.875);
    if (!sent) { p.fillStyle = '#2f8a3a'; p.fillRect(w * 0.105 + p.measureText(typed).width, h * 0.825, w * 0.014, h * 0.09); }
    p.textAlign = 'center';
  });
  screens.typing = Array.from({ length: MINE.length + 1 }, (_, i) => chat({ typed: MINE.slice(0, i) }));
  screens.sent = chat({ sent: true }); screens.dots = chat({ sent: true, dots: true }); screens.reply = chat({ sent: true, reply: true });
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

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  await document.fonts.load('700 40px Pretendard', '무슨 일이야? 그냥 ㅋㅋ');   // 휴대폰 화면을 그리기 전에 글꼴부터 불러온다
  const sloth = await createSloth({ scene, camera, tl, small: SMALL, targetY: look.targetY });
  const world = new THREE.Group(), sky = new THREE.Group(), call = new THREE.Group(); // world: 줄인 무대, sky: 말풍선 줄, call: 휴대폰
  world.scale.setScalar(SMALL); sky.position.y = -0.3;
  scene.add(world, sky, call);

  // ── 소품 ──
  const { deck, platter, fader } = createDeck(), P = createPhone();
  deck.position.set(0, 0, 0.62);
  world.add(deck);
  call.add(P.phone, P.stand);
  const HOME_AT = new THREE.Vector3(1.42, 0, 0.3).multiplyScalar(SMALL), HERO_AT = new THREE.Vector3(0, 0, 0), HERO = 2.9; // 주인공일 때 휴대폰의 폭은 화면의 약 16%. 대화가 읽히는 크기
  const waves = [-1, 1].flatMap((side) => [0, 1].map((ring) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.15 + 0.12 * ring, 0.02, 10, 40, 1.3), new THREE.MeshBasicMaterial({ color: RED, transparent: true }));
    m.rotation.z = side > 0 ? -0.2 : Math.PI - 1.1;
    call.add(m);
    return { m, side, ring };
  }));
  const shape = bubbleShape();
  const text = put(scene, shape, plastic(GREEN));
  const crowd = Array.from({ length: 10 }, (_, i) => ({ m: put(sky, shape, plastic(GRAY)), x: (i - 4.5) * 0.26, lit: s.lights[i] }));
  const gray = new THREE.Color(GRAY), green = new THREE.Color(GREEN);

  const pulse = (f, times, fade) => times.reduce((top, t) => (f >= t ? Math.max(top, Math.exp((t - f) / fade)) : top), 0);
  const HOME = s.home[1];
  // 얼굴 캠인 정도: 0 전신, 1 얼굴 캠. 이때 휴대폰이 가운데로 나와 주인공이 된다
  // 휴대폰 화면: 벨 → 대화 → (무대로 돌아가며) 꺼진 화면 → 새 알림
  const BACK = (TO_STAGE[0] + TO_STAGE[1]) / 2;
  const screenAt = (f, loop) => {
    const g = f + 0.5;
    if (g >= s.stop && g < s.freeze) return P.screens.ring;
    if (g >= s.pop && g < BACK) {
      if (g >= s.reply) return P.screens.reply;
      if (g >= s.dots) return P.screens.dots;
      if (g >= s.send) return P.screens.sent;
      return P.screens.typing[s.types.filter((t) => t <= g).length];
    }
    return loop < 22 ? P.screens.alert : P.screens.idle;
  };
  const camAt = (f) => smooth((f - TO_CAM[0]) / (TO_CAM[1] - TO_CAM[0])) * (1 - smooth((f - TO_STAGE[0]) / (TO_STAGE[1] - TO_STAGE[0])));

  // 어느 그림을 쓸지. 바꾸는 순간도 프레임 사이에 둔다
  const pictureAt = (f) => {
    const g = f + 0.5;
    if (g < s.stop || g >= HOME) return 'base';
    if (g < s.hide) return 'shock';
    if (g >= s.pop) return 'phone';
    return (g >= s.peek[0] && g < s.peek[1]) || g >= s.peek2 ? 'shock' : 'hide';
  };
  const jolts = [[s.stop, 0.1], [s.hide, 0.07], [s.peek[0], 0.035], [s.peek[1], 0.05], [s.peek2, 0.03], [s.pop, 0.12], [HOME, 0.07], [s.send, 0.05],
    ...s.rings.filter((r) => r > s.stop && r < s.freeze).map((r) => [r, 0.03]), ...s.types.map((t) => [t, 0.012])];
  const djAt = (f) => Math.max(1 - smooth((f - s.stop + 1.5) / 2), smooth((f - HOME) / 10));
  const danceAt = (f) => (f < HOME ? f / BEAT : (f - N) / BEAT);   // 20박에 춤을 처음부터 다시 시작해, 끝이 0박으로 이어진다
  // 판: 돌다가 4박에 멈춘다. 끝에서 처음 각도로 돌아온다
  const SPIN = (2 * Math.PI) / 64, HELD = SPIN * (s.stop + 4);
  const spinAt = (f) => {
    const u = f - s.stop;
    if (u < 0) return SPIN * f;
    if (u < 8) return SPIN * (s.stop + u - (u * u) / 16);
    return mix(HELD, SPIN * (f - N) + 8 * Math.PI, smooth((f - TO_STAGE[0]) / 16));
  };

  function placeSloth(f) {
    const picture = pictureAt(f), dj = djAt(f), beat = danceAt(f), b = ((beat % 8) + 8) % 8, cam = camAt(f);
    const ringing = f >= s.stop && f < s.freeze ? pulse(f, s.rings, 5) : 0;
    sloth.place({
      picture, cam, dj, beat,
      wink: dj * smooth((b - 6.1) / 0.45) * (1 - smooth((b - 6.9) / 0.5)),
      smirk: dj * smooth((b - 5.8) / 0.5) * (1 - smooth((b - 7) / 0.5)),
      squash: jolts.reduce((sum, [t, power]) => sum + spring(f - t, power), 0),
      shiver: (picture === 'hide' ? 5 : 2.5) * ringing * Math.sin(f * 2.7),                        // 벨이 울릴 때마다 떤다
      typing: picture === 'phone' ? 7 * pulse(f, s.types, 2.2) : 0,
      lean: picture === 'phone' ? 9 * Math.sin((Math.PI * (f - s.pop)) / BEAT) * smooth((f - s.send) / 8) : 0,
    });
    deck.scale.setScalar(0.8 * (1 - smooth(cam * 1.6)) + 1e-4);
    platter.rotation.y = -spinAt(f);
    fader.position.x = 0.38 + 0.12 * dj * Math.sin((Math.PI * f) / 32);
  }

  function placePhone(f) {
    const hero = camAt(f);
    call.position.lerpVectors(HOME_AT, HERO_AT, hero);
    call.position.y += 0.5 * Math.sin(Math.PI * hero);                                             // 폴짝 뛰어 자리를 바꾼다
    call.scale.setScalar(mix(SMALL, HERO, hero));
    const loop = (f - s.buzz + N) % N, buzzing = loop < 14 ? Math.exp(-loop / 7) * Math.sin(loop * 2.9) : 0; // 끝에서 처음으로 이어지는 떨림
    const ringing = f >= s.stop && f < s.freeze, t = ringing ? f - s.rings.filter((r) => r <= f).at(-1) : 99;
    const shake = t < 14 ? Math.exp(-t / 6) * Math.sin(t * 2.4) : 0;
    P.phone.position.set(0.012 * buzzing, 0.06 + 0.06 * Math.abs(shake), 0);
    P.phone.rotation.set(-0.28, 0, 0.13 * shake + 0.05 * buzzing + 0.6 * spring(f - s.reply, 0.05));
    P.screen.material.map = screenAt(f, loop);
    for (const { m, side, ring } of waves) {
      const u = t - ring * 2;
      m.visible = ringing && u >= 0 && u < 13;
      m.position.set(side * (0.2 + 0.008 * u), 0.62, -0.08);
      m.scale.setScalar(0.65 * (0.8 + 0.5 * (1 - Math.exp(-u / 3))));
      m.material.opacity = 1 - smooth((u - 5) / 8);
    }
    // 가운데 휴대폰에서 문자가 슝 날아간다
    const go = (f - s.send) / 13;
    text.visible = go > -0.1 && go < 1;
    text.position.set(0.25 + 2.6 * go, 1.45 + 2.4 * go - 0.6 * go * go, 0.5);
    text.rotation.z = -0.5 * go;
    text.scale.setScalar(2.2 * smooth((go + 0.1) * 6));
  }

  function placeCrowd(f) {
    const nod = 0.32 * djAt(f) * pose(TILT, danceAt(f)) * smooth((f - s.lights.at(-1) - 6) / 10);
    crowd.forEach(({ m, x, lit }, i) => {
      const come = smooth((f - s.bubbles + 7 + (9 - i) * 0.5) / 6), leave = clamp((f - s.bubblesLeave + i * 0.4) / 9);
      m.visible = come > 0 && leave < 1;
      m.position.set(x, 2.85 + 0.5 * (1 - come) + 1.6 * leave * leave - 0.05 * Math.abs(nod) / 0.32, 0.1);
      m.rotation.z = 0.6 * nod;
      m.scale.setScalar(come * (1 - leave) * (1 + spring(f - s.bubbles, 0.25) + (lit ? spring(f - lit, 0.45) : 0)));
      m.material.color.copy(gray).lerp(green, lit ? smooth((f - lit + 1) / 3) : 0);
    });
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    placeSloth(f); placePhone(f); placeCrowd(f);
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
