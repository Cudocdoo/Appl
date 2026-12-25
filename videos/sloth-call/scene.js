// "전화가 오면 생기는 일": 능청스럽게 리듬 타던 나무늘보 DJ가, 전화가 울리자 두 손으로 눈을 가린다.
// 나무늘보는 사용자가 준 그림 네 장(img/)을 오려 쓴다. 그림을 고무판처럼 휘어 움직이고, 박자에 맞춰 그림을 바꿔 끼운다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, put, box, drawing } from '/videos/slimit-patch/scene.js';

export const look = { targetY: 1.05, captionTop: 1320, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const GREEN = '#8fce5a', RED = '#e9392c', GRAY = '#d9dbdf', INK = '#2b2d31';
const SIZE = 1024, UNIT = 1.75 / 615;                 // 그림의 크기, 1픽셀의 길이 (아래 SMALL을 곱하면 나무늘보의 폭이 화면 폭의 약 20%)
const FOOT = 904, MID = 508;                          // 발바닥의 높이와 몸 가운데 (그림의 픽셀)
const NECK = [508, 440], HEAD = [508, 300, 222, 178]; // 고개가 도는 축, 머리 타원(헤드폰 포함)
const GRID = 96;
const SMALL = 0.7;                                    // 물체는 작게, 여백은 넓게: 무대 전체를 줄인다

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
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat, BEATS = N / BEAT;
  const world = new THREE.Group(), sky = new THREE.Group();   // world: 줄인 무대, sky: 머리 위 말풍선 줄(크기는 그대로)
  world.scale.setScalar(SMALL); sky.position.y = -0.72;
  scene.add(world, sky);
  const names = ['base', 'closed', 'shock', 'hide', 'phone'];
  const maps = Object.fromEntries(await Promise.all(names.map(async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth-call/img/${name}.png`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return [name, map];
  })));

  // ── 나무늘보: 그림 한 장을 붙인 고무판 ──
  const geometry = new THREE.PlaneGeometry(1, 1, GRID, GRID), uv = geometry.attributes.uv, position = geometry.attributes.position;
  const material = new THREE.ShaderMaterial({
    uniforms: { open: { value: maps.base }, closed: { value: maps.closed }, lid: { value: new THREE.Vector2() } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // 눈꺼풀: lid 높이까지는 감은 그림, 그 아래는 뜬 그림. 왼눈과 오른눈을 따로 감는다
    fragmentShader: `uniform sampler2D open; uniform sampler2D closed; uniform vec2 lid; varying vec2 vUv;
      void main(){ float y = (1. - vUv.y) * ${SIZE}.; float amount = vUv.x < 0.455 ? lid.x : lid.y; float edge = mix(278., 348., amount);
        gl_FragColor = mix(texture2D(open, vUv), texture2D(closed, vUv), step(0.001, amount) * (1. - smoothstep(edge - 2., edge + 2., y))); }`,
  });
  const card = new THREE.Mesh(geometry, material);
  card.frustumCulled = false; card.renderOrder = 1;
  const paint = document.createElement('canvas'); paint.width = 512; paint.height = 128;
  const pen = paint.getContext('2d'); pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(256, 256, 0, 256, 256, 256);
  glow.addColorStop(0, 'rgba(60,50,40,0.4)'); glow.addColorStop(0.45, 'rgba(60,50,40,0.18)'); glow.addColorStop(1, 'rgba(60,50,40,0)');
  pen.fillStyle = glow; pen.fillRect(0, 0, 512, 512);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.32), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paint), transparent: true, depthWrite: false }));
  shadow.position.y = 0.015;
  const stage = new THREE.Group();
  stage.quaternion.copy(camera.quaternion);            // 그림은 언제나 카메라를 똑바로 본다
  stage.add(shadow, card); world.add(stage);

  // ── 소품 ──
  const { deck, platter, fader } = createDeck(), P = createPhone();
  deck.scale.setScalar(0.8); deck.position.set(0, 0, 0.62);
  const STAND = new THREE.Vector3(1.42, 0, 0.3);
  P.stand.position.copy(STAND);
  world.add(deck, P.phone, P.stand);
  const waves = [-1, 1].flatMap((side) => [0, 1].map((ring) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.15 + 0.12 * ring, 0.02, 10, 40, 1.3), new THREE.MeshBasicMaterial({ color: RED, transparent: true }));
    m.rotation.z = side > 0 ? -0.2 : Math.PI - 1.1;
    world.add(m);
    return { m, side, ring };
  }));
  const shape = bubbleShape();
  const text = put(world, shape, plastic(GREEN));
  const crowd = Array.from({ length: 10 }, (_, i) => ({ m: put(sky, shape, plastic(GRAY)), x: (i - 4.5) * 0.26, lit: s.lights[i] }));
  const gray = new THREE.Color(GRAY), green = new THREE.Color(GREEN);

  // 눌리는 순간은 프레임과 프레임 사이에 둔다. 한 장 안에서 눌리면 그림이 두 겹으로 찍힌다
  const spring = (since, power) => { const t = since + 0.5; return t < 0 || t > 40 ? 0 : power * Math.exp(-t / 3.2) * Math.cos(t * 0.75); };
  const pulse = (f, times, fade) => times.reduce((top, t) => (f >= t ? Math.max(top, Math.exp((t - f) / fade)) : top), 0);
  const HOME = s.home[1];

  // 어느 그림을 쓸지. 바꾸는 순간도 프레임 사이에 둔다
  const pictureAt = (f) => {
    const g = f + 0.5;
    if (g < s.stop || g >= HOME) return 'base';
    if (g < s.hide) return 'shock';
    if (g >= s.pop) return 'phone';
    return (g >= s.peek[0] && g < s.peek[1]) || g >= s.peek2 ? 'shock' : 'hide';
  };
  const SWAPS = [[s.stop, 0.1], [s.hide, 0.07], [s.peek[0], 0.035], [s.peek[1], 0.05], [s.peek2, 0.03], [s.pop, 0.12], [HOME, 0.07], [s.send, 0.05]];
  const jolts = [...SWAPS, ...s.rings.filter((r) => r > s.stop && r < s.freeze).map((r) => [r, 0.03]), ...s.scoots.map((t) => [t, 0.04]), ...s.types.map((t) => [t, 0.012])];

  // 박자마다의 자세 [박자, 값]. 다음 자세로는 박자 직전에만 휙 가고, 나머지는 능청스럽게 머문다
  const pose = (keys, beat, move = 0.55, span = 8) => {
    const b = ((beat % span) + span) % span;
    const i = keys.findIndex(([at]) => at > b), next = i < 0 ? [span, keys[0][1]] : keys[i], from = keys.at(i < 0 ? -1 : i - 1);
    const go = Math.min(move, next[0] - from[0]);
    return from[1] + (next[1] - from[1]) * smooth((b - next[0] + go) / go);
  };
  // 여덟 박짜리 춤 (28박 = 8박 세 번 + 4박이라, 처음 4박과 마지막 4박이 이어지게 20박부터 다시 센다)
  const TILT = [[0, 1], [1, -1], [2, 1], [3, -1], [4, 0], [6, -1.35], [7.25, -1.35], [7.5, -0.4]];
  const SLIDE = [[0, 0], [3.5, 0], [4, 1], [4.5, -1], [5, 1], [5.5, -1], [6, 0.35], [7.5, 0]];
  const HIPS = [[0, -1], [1, 1], [2, -1], [3, 1], [4, -0.35], [5, 0.35], [6, 1.1], [7.25, 1.1]];
  const djAt = (f) => Math.max(1 - smooth((f - s.stop + 1.5) / 2), smooth((f - HOME) / 10));
  const slothX = (f) => {
    const away = s.scoots.reduce((x, t) => x - 0.2 * smooth((f - t + 6) / 6), 0);
    return f < s.pop - 6 ? away : mix(away, 0, smooth((f - s.pop + 6) / 6));
  };
  // 판: 돌다가 4박에 멈추고, 20박에 다시 돈다. 끝에서 처음 각도로 돌아온다
  const SPIN = (2 * Math.PI) / 64, HELD = SPIN * (s.stop + 4);
  const spinAt = (f) => {
    const u = f - s.stop;
    if (u < 0) return SPIN * f;
    if (u < 8) return SPIN * (s.stop + u - (u * u) / 16);
    return mix(HELD, SPIN * (f - N) + 8 * Math.PI, smooth((f - HOME) / 16));
  };

  function placeSloth(f) {
    const picture = pictureAt(f), beat = f / BEAT, dj = djAt(f), db = beat < 20 ? beat : beat - 16; // 20박이 춤의 4박째
    material.uniforms.open.value = maps[picture];
    const wink = smooth((f - s.wink) / 7) * (1 - smooth((f - s.wink - 13) / 8));
    const tilt = 0.185 * dj * pose(TILT, db), slide = 34 * dj * pose(SLIDE, db, 0.4);
    const hips = 30 * dj * pose(HIPS, db + 0.14, 0.75), hands = 16 * dj * pose(HIPS, db - 0.2, 0.8);
    const dip = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
    const squash = 0.034 * (dip - 0.5) * dj * (1 - 0.7 * wink) + jolts.reduce((sum, [t, power]) => sum + spring(f - t, power), 0);
    const smirk = picture === 'base' ? 5 * dj + 11 * smooth((f - s.wink + 6) / 8) * (1 - smooth((f - s.wink - 16) / 8)) : 0;
    const shrug = 13 * dj * Math.sin(Math.PI * beat) * (1 - wink);
    const ringing = f >= s.stop && f < s.freeze ? pulse(f, s.rings, 5) : 0;
    const shiver = (picture === 'hide' ? 5 : 2.5) * ringing * Math.sin(f * 2.7);                 // 벨이 울릴 때마다 떤다
    const typing = picture === 'phone' ? 7 * pulse(f, s.types, 2.2) : 0;
    const lean = picture === 'phone' ? 9 * Math.sin((Math.PI * (f - s.pop)) / BEAT) * smooth((f - s.send) / 8) : 0;
    for (let i = 0; i < position.count; i++) {
      const px = uv.getX(i) * SIZE, py = (1 - uv.getY(i)) * SIZE, up = (FOOT - py) / 760;
      let x = px, y = py;
      y -= smirk * Math.exp(-(((px - 507) / 34) ** 2) - ((py - 360) / 26) ** 2);                   // 한쪽 입꼬리와 볼
      // 머리: 타원 안은 통째로 움직이고, 밖으로 갈수록 천천히 풀린다
      const far = Math.hypot((px - HEAD[0]) / HEAD[2], (py - HEAD[1]) / HEAD[3]), own = 1 - smooth((far - 0.95) / 0.75);
      const a = tilt * own, dx = x - NECK[0], dy = y - NECK[1];
      x = NECK[0] + dx * Math.cos(a) - dy * Math.sin(a) + slide * own; y = NECK[1] + dx * Math.sin(a) + dy * Math.cos(a) + typing * own;
      // 어깨와 팔
      const outer = smooth((Math.abs(px - MID) - 110) / 110) * (1 - own) * smooth((up - 0.12) / 0.2);
      y -= outer * shrug * Math.sign(px - MID);
      x += smooth((Math.abs(px - MID) - 150) / 130) * smooth((py - 480) / 260) * (hands - hips * 0.5);
      // 골반: 발은 붙어 있고 배가 가장 많이 나가며, 어깨는 덜 나가 몸이 S자로 휜다
      x += hips * (smooth(up / 0.3) - 1.25 * smooth((up - 0.3) / 0.4)) + (shiver + lean) * smooth(up / 0.5);
      x = MID + (x - MID) * (1 + 0.7 * squash * smooth(up / 0.3)); y = FOOT + (y - FOOT) * (1 - squash);
      position.setXYZ(i, (x - MID) * UNIT, (FOOT - y) * UNIT, 0);
    }
    position.needsUpdate = true;
    // 늘 반쯤 감은 눈(디제잉 중에만). 목을 밀 때는 더 지그시, 윙크는 한쪽만 천천히
    const cool = picture === 'base' ? 0.36 + 0.07 * smooth((db % 8 - 3.6) / 0.4) * (1 - smooth((db % 8 - 5.7) / 0.4)) : 0;
    material.uniforms.lid.value.set(cool && cool - 0.1 * wink, cool && cool + (1 - cool) * wink);
    const hop = s.scoots.reduce((upward, t) => { const p = (f - t + 6) / 6; return p > 0 && p < 1 ? Math.max(upward, 0.07 * 4 * p * (1 - p)) : upward; }, 0);
    card.position.set(slothX(f), hop, 0); shadow.position.x = slothX(f);
    platter.rotation.y = -spinAt(f);
    fader.position.x = 0.38 + 0.12 * dj * Math.sin((Math.PI * f) / 32);
  }

  function placePhone(f) {
    const loop = (f - s.buzz + N) % N, buzzing = loop < 14 ? Math.exp(-loop / 7) * Math.sin(loop * 2.9) : 0; // 끝에서 처음으로 이어지는 떨림
    const ringing = f >= s.stop && f < s.freeze, t = ringing ? f - s.rings.filter((r) => r <= f).at(-1) : 99;
    const shake = t < 14 ? Math.exp(-t / 6) * Math.sin(t * 2.4) : 0;
    P.phone.position.set(STAND.x + 0.012 * buzzing, 0.06 + 0.06 * Math.abs(shake), STAND.z);
    P.phone.rotation.set(-0.28, 0, 0.13 * shake + 0.05 * buzzing);
    P.screen.material.map = ringing ? P.screens.ring : loop < 22 ? P.screens.alert : P.screens.idle;
    for (const { m, side, ring } of waves) {
      const u = t - ring * 2;
      m.visible = ringing && u >= 0 && u < 13;
      m.position.set(STAND.x + side * (0.27 + 0.012 * u), 0.62, STAND.z - 0.08);
      m.scale.setScalar(0.8 + 0.5 * (1 - Math.exp(-u / 3)));
      m.material.opacity = 1 - smooth((u - 5) / 8);
    }
    // 손에 든 휴대폰에서 문자가 슝 날아간다
    const go = (f - s.send) / 13;
    text.visible = go > -0.1 && go < 1;
    text.position.set(-0.2 + 2.2 * go, 1.25 + 2.4 * go - 0.6 * go * go, 0.3);
    text.rotation.z = -0.5 * go;
    text.scale.setScalar(1.3 * smooth((go + 0.1) * 6));
  }

  function placeCrowd(f) {
    const beat = f / BEAT, nod = 0.32 * djAt(f) * pose(TILT, beat - 16) * smooth((f - s.lights.at(-1) - 6) / 10);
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
