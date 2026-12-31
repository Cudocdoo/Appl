// "메타가 숫자 하나를 고쳤더니, 비용 4조 원이 사라졌대요": 서버 값을 동전 기둥으로 나누고, 햇수를 바꾸면 기둥이 낮아지거나 높아진다.
//   20~58박: 동전 하나 = 20만 원, 한 기둥 = 한 해 비용. 1,100만 원은 동전 55개이고 5년이면 11개씩, 5년 반이면 10개씩과 반 기둥 5개다.
//   아마존 쪽은 60개. 6년이면 10개씩, 5년이면 12개씩이다. 총수는 끝까지 그대로다.
//   첫 장면과 65~84박: 동전 하나 = 1조 원. 메타는 넷이 빠지고 아마존은 둘이 얹힌다(바탕 열네 개는 비교를 위한 그림이다).
// 46박 전에는 아마존과 여섯 기둥을 보이지 않는다(답이 샌다). 산호색은 동전과 진행자의 헤드폰에만 쓴다.
import * as THREE from 'three';
import { clamp, smooth, mix, plastic, matte, put, box, drawing } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast, PX } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

export const look = { targetY: 0.02, captionTop: 1122, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const ZOOM = 0.92, TEXT = 0.72, SWAY = 0.4, FAR_AWAY = -26;
const MIDDLE = 476;                                    // 안전한 칸(65~888px)의 가운데. 카메라와 자막을 함께 이 자리에 맞춰 x = 0이 여기 온다
const CK = 0.8, CH = THICK * CK, PITCH = 0.44;         // 동전의 크기와 기둥 사이
const SLOTH_X = -1.3;

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = ((3 / ZOOM) * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), CX = (540 - MIDDLE) * (6 / ZOOM / 1080);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(CX, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(CX, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['stand', 'side', 'think', 'shrug', 'desk'] });
  const meta = cast.actor(20), amazon = cast.actor(24), staff = cast.actor(28);

  // ── 움직임 ── at은 늘 닿는 순간이다
  const glide = (f, at, long = 12) => { const c = clamp((f - at + long) / long); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const between = (f, a, b) => f > a && f < b;
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
  const drop = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;     // 1이면 하늘, 0이면 닿았다

  // ── 숫자 카드 ── 폭 0.95, 높이 0.62, 원점은 가운데. 앞뒤에 글자가 있고 가로축으로 넘어간다
  const green = '#2c7a5a', navy = '#3a5a86';
  const face = (text) => drawing(0.95, 0.62, 520, (pen, w, h) => {
    const n = text.replace('년', ''), big = h * (n.length > 2 && n !== text ? 0.5 : 0.62), small = h * 0.34, font = (px) => `700 ${px}px "Pretendard"`;
    pen.fillStyle = '#ffffff'; pen.textBaseline = 'alphabetic'; pen.font = font(big); const a = pen.measureText(n).width; pen.font = font(small); const b = n === text ? 0 : pen.measureText('년').width + h * 0.05, x = (w - a - b) / 2;
    pen.textAlign = 'left'; pen.font = font(big); pen.fillText(n, x, h * 0.72); if (b) { pen.font = font(small); pen.fillText('년', x + a + h * 0.05, h * 0.72); }
  });
  await document.fonts.load('700 100px "Pretendard"', '0123456789.?년');
  const FACES = Object.fromEntries(['5.5', '?년', '5년', '5.5년', '6년', '100년'].map((t) => [t, face(t)]));
  const card = group(), shell = put(card, box(0.95, 0.62, 0.07, 0.05), plastic(green)), sides = [0, 1].map((i) => {
    const m = put(card, new THREE.PlaneGeometry(0.95, 0.62), new THREE.MeshBasicMaterial({ map: FACES['5년'], transparent: true, toneMapped: false }), 0, 0, i ? -0.037 : 0.037); m.castShadow = m.receiveShadow = false; if (i) m.rotation.x = Math.PI; return m;
  });
  // turn: 0이면 from, 1이면 to가 보인다
  function showCard({ x, y, z = 0, from, to = from, turn = 0, k = 1, q = 0, color = green }) {
    shell.material.color.set(color); sides[0].material.map = FACES[from]; sides[1].material.map = FACES[to]; size(card, k, q); card.position.set(x, y, z); card.rotation.set(-0.1 - turn * Math.PI, 0, 0);
  }

  // ── 서버 ── 폭 0.84, 높이 1.36, 원점은 바닥
  const lights = [];
  function createServer(body, slot, led, name) {
    const g = group(), shellM = plastic(body, { roughness: 0.42 }), slotM = plastic(slot, { roughness: 0.5 }); put(g, box(0.84, 1.32, 0.66, 0.045), shellM, 0, 0.7, 0); for (const x of [-0.3, 0.3]) put(g, box(0.12, 0.06, 0.5, 0.015), slotM, x, 0.03, 0);
    for (let r = 0; r < 6; r++) {
      const y = 1.22 - r * 0.2; put(g, box(0.72, 0.155, 0.03, 0.014), slotM, 0, y, 0.33);
      for (let i = 0; i < 5; i++) put(g, box(0.055, 0.012, 0.008, 0.003), shellM, -0.27 + i * 0.085, y, 0.348).castShadow = false;
      for (let i = 0; i < 2; i++) { const m = put(g, new THREE.SphereGeometry(0.017, 16, 12), new THREE.MeshBasicMaterial({ color: led, toneMapped: false }), 0.22 + i * 0.07, y, 0.348); m.castShadow = false; lights.push([m, r * 2 + i, new THREE.Color(led)]); }
    }
    if (name) { const p = put(g, new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: drawing(0.5, 0.35, 520, (pen, w, h) => { pen.fillStyle = '#ffffff'; pen.font = `800 ${h * 0.95}px "Pretendard"`; pen.fillText(name, w / 2, h * 0.55); }) }), 0, 0.92, 0.372); p.castShadow = p.receiveShadow = false; put(g, box(0.72, 0.355, 0.04, 0.02), plastic(body), 0, 0.92, 0.346); }
    return g;
  }
  await document.fonts.load('800 100px "Pretendard"', 'AI');
  const server = createServer('#6b7887', '#46515e', '#8fe0b4'), fresh = createServer('#3f6fb5', '#2c5089', '#bfe3ff', 'AI');

  // ── 직원의 책상 ── (본보기: videos/poses-sample)
  const wood = matte('#c6a273'), steel = plastic('#9aa5b1'), sky = matte('#6d8fae'), desk = group();
  put(desk, box(0.86, 0.05, 0.6, 0.02), wood, 0.72, 0.5, 0); for (const x of [0.36, 1.08]) put(desk, box(0.05, 0.48, 0.5, 0.015), steel, x, 0.24, 0); put(desk, box(0.5, 0.2, 0.5, 0.04), sky, -0.28, 0.1, -0.12);
  put(desk, box(0.36, 0.02, 0.4, 0.008), steel, 0.66, 0.535, 0); put(desk, box(0.02, 0.32, 0.4, 0.008), steel, 0.89, 0.68, 0).rotation.z = -0.28;

  // ── 회계 담당의 챙모자 ── 띠와 챙만 있고 정수리는 뚫려 있다
  function createVisor(actor, color) {
    const g = group(actor.body), m = plastic(color, { roughness: 0.3, side: THREE.DoubleSide }), band = put(g, new THREE.CylinderGeometry(0.352, 0.368, 0.085, 56, 1, true, -Math.PI / 2, Math.PI), m, 0, 0.02, 0); band.scale.z = 0.5;
    const brim = put(g, new THREE.SphereGeometry(0.31, 48, 20), m, 0, -0.03, 0.2); brim.scale.set(1, 0.1, 0.8); brim.rotation.x = 0.3; return g;
  }
  const HAT = { stand: [505, 226, 0], side: [520, 226, 0.35], think: [512, 226, 0], shrug: [505, 226, 0] };
  const visors = [[meta, createVisor(meta, green)], [amazon, createVisor(amazon, navy)]];
  function act(i, o) { const [a, v] = visors[i]; a.place(o); if (o.scale > 0.01) { const [px, py, yaw] = HAT[o.pose], [x, y] = a.at(px, py); v.position.set(x + (o.head ?? 0) * PX, y, 0.02); v.rotation.y = yaw; } }

  // ── 동전 ──
  const coins = createCoins(scene, 130); let used = 0; const coin = (o) => coins.place(used++, { k: CK, ...o });
  const wobble = (i, c) => 0.008 * Math.sin(i * 2.3 + c);
  const fly = (f, at, long, a, b, high) => { const u = clamp((f - at + long) / long), e = u * u * (3 - 2 * u); return { x: mix(a[0], b[0], e), y: mix(a[1], b[1], e) + high * arc(u), z: mix(a[2], b[2], e), turn: 5 * e }; };

  // 가만히 읽히는 동안의 한 번: tap은 기둥이 톡, comb는 아래에서 위로 동전 틈이 벌어졌다 닫힌다
  const tap = (f, beat, high = 0.09) => high * arc((f - beat * BEAT + 8) / 8), comb = (f, beat, n, gap = 0.035) => { let up = 0; for (let i = 0; i <= n; i++) up += gap * arc((f - beat * BEAT + 8 - i * 1.6) / 14); return up; };

  // 첫 장면(그리고 마지막에 돌아오는 곳): 기둥 열네 개에서 넷이 쏙 빠진다
  const LEAN = (i) => (i < 10 ? 0 : [0.1, -0.14, 0.18, -0.2][i - 10]);
  const OPEN = { tower: 0.12, card: 1.12, cardY: 0.36, n: 14 };
  function placeOpen(f, w) {
    const high = (i) => (i < 10 ? 0 : 0.1 + 0.15 * (i - 10));                       // 위의 넷은 첫 프레임부터 이미 떠오르고 있다
    if (w >= -5 && w < s.leave + 4) {
      const z = FAR_AWAY * exit(w, s.leave + 2, 12);
      for (let i = 0; i < OPEN.n; i++) {
        const out = i - 10, at = (1 + (3 - out)) * BEAT, u = out >= 0 ? clamp((w - at + 3) / 13) : 0; if (u >= 1) continue;
        coin({ x: OPEN.tower + wobble(i, 0), y: CH * (i + 0.5) + high(i) + 1.1 * u ** 1.5, z, turn: i + 7 * u, a: LEAN(i) + 0.5 * u, k: CK * (1 - smooth((u - 0.55) / 0.45)) });
      }
    }
    else if (f >= s.home) {                                                              // 84~100: 동전이 한 개씩 멀리 늘어섰다가 기둥으로 모인다
      const far = (i) => [0.02 + i * 0.03, CH * 0.5, 0.45 - i * 0.62];
      for (let i = 0; i < 40; i++) {
        const born = s.row + (i < 8 ? i * 4 : 32 + (i - 8) * 1.5), k = clamp((f - born + 5) / 5); if (k <= 0) continue;
        const g = far(i);
        if (i < OPEN.n) { const land = s.gather + BEAT * 1.2 + i * 2.5, p = fly(f, land, 12, g, [OPEN.tower + wobble(i, 0), CH * (i + 0.5) + high(i), 0], 0.5); coin({ ...p, a: LEAN(i) * clamp((f - land + 12) / 12), y: p.y + 0.5 * drop(f, born, 7), turn: p.turn + i, k: CK * k }); }
        else { const u = clamp((f - s.gather + 10 - i * 0.15) / 14); if (u < 1) coin({ x: g[0], y: g[1] + 0.5 * drop(f, born, 7), z: g[2] - 14 * u * u, turn: i, k: CK * k * (1 - smooth((u - 0.4) / 0.6)) }); }
      }
    }
  }

  // 22~46: 서버가 동전 쉰다섯 개로 바뀌고, 다섯 해로 나뉘고, 맨 위 하나씩이 뒤로 밀린다
  const YEAR = (i) => -0.72 + i * PITCH, HEAP = (c) => [0.1 + 0.335 * Math.sin((c / 5) * Math.PI * 2 + 0.6), 0.335 * Math.cos((c / 5) * Math.PI * 2 + 0.6)];
  function placeShare(f) {
    if (!between(f, s.melt - 6, s.meet + 3)) return;
    const z0 = FAR_AWAY * exit(f, s.meet + 1, 12);
    for (let c = 0; c < 5; c++) {
      const [hx, hz] = HEAP(c), land = s.deal + c * 8, u = clamp((f - land + 12) / 12), e = u * u * (3 - 2 * u), pick = glide(f, s.one, 9) * (1 - glide(f, s.flip, 10)), first = c === 0 ? pick : -2.2 * pick;
      const x = mix(hx, YEAR(c), e), z = mix(hz, 0, e) + 0.34 * first + z0, base = 0.32 * arc(u) + 0.12 * arc((f - s.one + 9) / 9) * (c === 0) + tap(f, 28.5 + c * 0.5), q = jelly(f - land, 0.09) + jelly(f - (28.5 + c * 0.5) * BEAT, 0.05) + (c === 0 ? jelly(f - s.one, 0.1) : 0);
      for (let n = 0; n < 11; n++) {
        const k = clamp((f - s.melt + 5 - n * 0.7) / 6); if (k <= 0) continue; const y = base + CH * (n + 0.5) * (1 - q) + (c === 0 ? comb(f, 32.25, n) : 0);
        if (n === 10) {
          const up = 0.34 * rush(f, s.lift + c * 8 + 4, 9) + 0.02 * Math.sin(f * 0.2 + c) * smooth((f - s.lift - c * 8 - 4) / 8), to = s.push + c * 8, home = [YEAR(5) + wobble(c, 2), CH * (c + 0.5), z0];
          const p = fly(f, to, 13, [x, y + up, z], home, 0.35); coin({ ...p, turn: p.turn + n, k: CK * k });
        } else coin({ x: x + wobble(n, c), y, z, turn: n, k: CK * k });
      }
    }
  }

  // 46~58: 여섯 기둥이 다섯이 된다. 무너진 열 개가 두 개씩 얹힌다
  const YEAR2 = (i) => -1.62 + i * PITCH;
  function placeShort(f) {
    if (!between(f, s.meet - 14, s.gone + 4)) return;
    const jolt = jelly(f - s.turn, 0.12);
    for (let c = 0; c < 6; c++) {
      const z = FAR_AWAY * (1 - rush(f, s.meet + c * 1.5)) + FAR_AWAY * exit(f, s.gone + c * 0.6, 12), x = YEAR2(c), hits = c < 5 ? jelly(f - s.fall - c * 4, 0.05) + jelly(f - s.fall - 20 - c * 4, 0.07) : 0;
      for (let n = 0; n < 10; n++) {
        const y = CH * (n + 0.5) * (1 - jolt - hits - jelly(f - (48.75 + c * 0.25) * BEAT, 0.05)) + tap(f, 48.75 + c * 0.25);
        if (c < 5) { coin({ x: x + wobble(n, c), y, z, turn: n }); continue; }
        const j = 9 - n, to = j % 5, land = s.fall + j * 4, lean = 0.16 * smooth((f - s.turn) / 8) * (n / 9) ** 2, p = fly(f, land, 13, [x + lean, y, z], [YEAR2(to) + wobble(j, to), CH * (10.5 + Math.floor(j / 5)), z], 0.75); p.y += (1 + 0.35 * Math.floor(j / 5)) * tap(f, 56.5 + to * 0.25, 0.2); coin({ ...p, turn: p.turn + n });
      }
    }
  }

  // 65~84: 메타는 넷이 빠진 기둥, 아마존은 둘이 얹히는 기둥
  const PAIR = 0.42;
  function placePair(f) {
    if (!between(f, s.pair - 14, s.home + 4)) return;
    [-1, 1].forEach((side, i) => {
      const z = FAR_AWAY * (1 - rush(f, s.pair + i * 3)) + FAR_AWAY * exit(f, s.home + i, 12), n = i ? 16 : 10, q = jelly(f - s.pair - i * 3, 0.07) + (i ? jelly(f - s.plus, 0.05) + jelly(f - s.plus - 8, 0.06) : 0) + jelly(f - s.sit, 0.08);
      for (let k = 0; k < n; k++) {
        const sky = i && k > 13 ? 2.3 * drop(f, s.plus + (k - 14) * 8, 11) : 0; if (sky > 2.29) continue;
        const up = k === n - 1 ? glide(f, s.float + 6, 14) * (1 - clamp((f - s.sit + 6) / 6) ** 2) : 0;
        coin({ x: side * PAIR + wobble(k, i), y: CH * (k + 0.5) * (1 - q) + sky + (i && k > 13 ? (k - 12.5) * tap(f, 70, 0.14) : 0) + up * (0.36 + 0.035 * Math.sin((f - s.float) * 0.13 + i * 2)), z, stand: smooth(up * 1.3), turn: k + (up ? 0.05 * (f - s.float) * up * (i ? -1 : 1) : 0) });
      }
    });
  }

  function placeCard(f, w) {
    if (w < s.leave + 6) return showCard({ x: OPEN.card, y: OPEN.cardY + 0.55 * arc((w + 19) / 11), z: 0.1 + FAR_AWAY * exit(w, s.leave + 4, 12), from: '100년', to: '5.5', turn: glide(w, -8, 11), q: jelly(w + 8, 0.14) });
    if (between(f, s.ask - 9, s.melt + 3)) return showCard({ x: 1.42, y: 0.36 + 2.6 * drop(f, s.ask, 9), z: 0.1, from: '?년', k: 1 - smooth((f - s.melt + 4) / 6), q: jelly(f - s.ask, 0.16) });
    if (between(f, s.five - 10, s.meet + 3)) { const u = clamp((f - s.flip + 11) / 11); return showCard({ x: 0.16, y: 1.72 + 0.25 * arc(u), z: FAR_AWAY * exit(f, s.meet + 1, 12), from: '5년', to: '5.5년', turn: glide(f, s.flip, 11), k: 0.92 * rush(f, s.five, 9), q: jelly(f - s.five, 0.16) + jelly(f - s.flip, 0.16) }); }
    if (between(f, s.meet - 6, s.gone + 4)) { const up = glide(f, s.poise + 4, 10), fall = clamp((f - s.turn + 5) / 5) ** 2; return showCard({ x: -0.52, y: 1.86 + 0.36 * up * (1 - fall), z: FAR_AWAY * (1 - rush(f, s.meet + 6)) + FAR_AWAY * exit(f, s.gone + 2, 12), from: '6년', to: '5년', turn: 0.12 * up * (1 - fall) + fall, k: 0.92, q: jelly(f - s.turn, 0.24), color: navy }); }
    if (f > s.home - 2) { const u = clamp((f - s.cent + 12) / 12); return showCard({ x: OPEN.card, y: OPEN.cardY + 0.55 * arc(u), z: 0.1 + FAR_AWAY * (1 - rush(f, s.home + 10)), from: '?년', to: '100년', turn: glide(f, s.cent, 12), q: jelly(f - s.cent, 0.16) }); }
    size(card, 0);
  }

  function placeServers(f) {
    lights.forEach(([m, i, c]) => m.material.color.copy(c).multiplyScalar((Math.floor(f / 4) * 7 + i * 5) % 11 < 3 ? 0.35 : 1));
    if (f < s.melt + 8) {                                                              // 11박에 쿵, 14박에 가운데로, 22박에 동전으로
      const on = f > s.rack - 11; size(server, on ? 1 - smooth((f - s.melt + 3) / 7) : 0, jelly(f - s.rack, 0.12) + jelly(f - s.stage - 6, 0.05) - 0.14 * arc((f - s.melt + 10) / 10)); server.position.set(mix(0.85, 0.1, glide(f, s.stage + 6, 13)), 3.4 * drop(f, s.rack), 0); server.rotation.set(0, mix(-0.3, -0.18, glide(f, s.stage + 6, 13)), 0);
    } else {                                                                           // 59~65: 새 서버가 세 번 밀고 들어온다
      const on = between(f, s.old - 13, s.pair + 3), out = FAR_AWAY * exit(f, s.pair, 11), a = rush(f, s.new, 12), b = glide(f, s.shove, 9), c = glide(f, s.shove2, 9), hit = jelly(f - s.new, 0.05) + jelly(f - s.shove, 0.05) + jelly(f - s.shove2, 0.07);
      size(server, on ? 1 : 0, hit); server.position.set(0.25 - 0.12 * smooth((f - s.new) / 4) - 0.62 * b - 0.72 * c, 0, FAR_AWAY * (1 - rush(f, s.old)) + out); server.rotation.set(0, -0.1, 0.16 * arc((f - s.new) / 10) + 0.16 * arc((f - s.shove + 2) / 12) + 0.22 * arc((f - s.shove2 + 2) / 13));
      size(fresh, on && f > s.new - 13 ? 1 : 0, hit); fresh.position.set(1.04 + 2.9 * (1 - a) - 0.6 * b - 0.72 * c, 0, 0.05 + out); fresh.rotation.set(0, -0.1, 0);
      return;
    }
    size(fresh, 0);
  }

  function placePeople(f) {
    const F = Math.round(f), off = { pose: 'stand', scale: 0 }, K = 0.72; let m = off, a = off;
    { const on = between(f, s.staff - 13, s.stage + 3), z = FAR_AWAY * (1 - rush(f, s.staff)) + FAR_AWAY * exit(f, s.stage + 1, 11), q = jelly(f - s.staff, 0.08), k = 0.74; size(desk, on ? k : 0, q); desk.position.set(-1.25, 0, z);
      const t = Math.floor(F / 4), typing = t % 6 !== 5; staff.place(on ? { pose: 'desk', x: -1.25, z, scale: k, squash: q, shadowK: 0, bends: typing ? [{ x: 700, y: 612, r: 70, dy: t % 2 ? 12 : -8 }, { x: 800, y: 570, r: 60, dy: t % 2 ? -8 : 10 }] : [] } : off); }
    if (between(f, s.stage - 6, s.meet + 4)) { const look = F >= s.melt && F < s.push + 40; m = { pose: F < s.stage + 10 ? 'side' : F < s.melt ? 'think' : look ? 'side' : 'stand', x: -1.62 - 2.2 * (1 - rush(f, s.stage + 8, 14)), z: 0.1 + FAR_AWAY * exit(f, s.meet, 12), y: 0.1 * arc((f - s.melt + 2) / 9), scale: K, squash: jelly(f - s.stage - 8, 0.08) + jelly(f - s.melt - 7, 0.08) + jelly(f - s.flip, 0.05) }; }
    if (between(f, s.meet - 14, s.gone + 4)) a = { pose: F < s.muse ? 'stand' : F < s.turn ? 'think' : 'side', flip: F >= s.muse, x: 1.35, y: 0.16 * arc((f - s.turn) / 10), z: 0.1 + FAR_AWAY * (1 - rush(f, s.meet + 3)) + FAR_AWAY * exit(f, s.gone + 3, 12), scale: K, squash: jelly(f - s.meet - 3, 0.08) + jelly(f - s.turn - 10, 0.1) };
    if (between(f, s.pair - 14, s.home + 4)) {
      const who = (i) => ({ pose: F >= s.shrug + i * 8 && F < s.float ? 'shrug' : F >= s.float ? 'think' : 'side', flip: !!i, x: (i ? 1 : -1) * 1.42, y: 0.1 * arc((f - s.shrug - i * 8 + 7) / 9) + tap(f, 71.5 + i * 0.5, 0.1), head: 14 * arc((f - (71.5 + i * 0.5) * BEAT) / 16), z: 0.1 + FAR_AWAY * (1 - rush(f, s.pair + 4 + i * 3)) + FAR_AWAY * exit(f, s.home + 2 + i, 12), scale: K, squash: jelly(f - s.pair - 4 - i * 3, 0.08) + jelly(f - s.shrug - i * 8 - 2, 0.12) + jelly(f - s.sit, 0.07) });
      m = who(0); a = who(1);
    }
    act(0, m); act(1, a);
  }

  // 100~104박: 썸네일과 같은 크기와 자리로 커져 잠깐 멈췄다가 첫 장면으로 돌아간다. 유튜브 앱에서 이 장면을 표지로 고른다
  const HOLD = 1.394, base = camera.position.clone(), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), UNIT = 6 / ZOOM / 1080;
  const grow = (f) => glide(f, s.big, 11) * (1 - glide(f, N, 14));
  function frameCamera(e) {                                                          // 화면의 (448, 815)를 (540, 1230)으로 옮기며 키운다
    const k = mix(1, HOLD, e), [dx, dy] = [(540 - (540 + HOLD * (448 - 540))) * e, (1230 - (960 + HOLD * (815 - 960))) * e];
    camera.zoom = k; camera.position.copy(base).addScaledVector(right, (-dx * UNIT) / k).addScaledVector(up, (dy * UNIT) / k); camera.updateProjectionMatrix();
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= s.close - 20 ? Math.min(f - s.close, 0) : f, big = grow(f), here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 4) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY * (1 - big), scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) * (1 - smooth(big * 4)) }); frameCamera(big);
    used = 0; placeOpen(f, w); placeShare(f); placeShort(f); placePair(f); coins.mesh.count = used; coins.done();
    placeCard(f, w); placeServers(f); placePeople(f);
  }

  // ── 화면 글자 ── 물체 이름표: [글, x, y, z, 나타나는 때, 사라지는 때, 색]
  const GREY = '#6e6e73', TAGS = [
    ['감가상각', 0.16, 1.32, 0, s.deal + 24, s.five - 8, GREY],
    ...[1, 2, 3, 4, 5].map((y, i) => [`${y}년`, YEAR(i), -0.1, 0.62, s.deal + i * 8, s.meet - 9, GREY]), ['6년', YEAR(5), -0.1, 0.62, s.push, s.meet - 9, GREY],
    ...[1, 2, 3, 4, 5, 6].map((y, i) => [`${y}년`, YEAR2(i), -0.1, 0.62, s.meet + 5 + i * 2, i === 5 ? s.fall + 14 : s.gone - 10, GREY]),
    ['메타', -PAIR, -0.12, 0.5, s.pair + 4, s.home - 10, GREY], ['아마존', PAIR, -0.12, 0.5, s.pair + 7, s.home - 10, GREY], ['-4조 원', -PAIR - 0.02, 1.08, 0, s.pair + 6, s.float - 8, '#1d1d1f'], ['+2조 원', PAIR + 0.04, 1.56, 0, s.plus + 8, s.float - 8, '#1d1d1f'],
  ].map(([text, x, y, z, from, to, color]) => { const el = document.createElement('div'); el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 ${/^\d년$/.test(text) ? 30 : 34}px/1.2 "Pretendard";letter-spacing:-.02em;color:${color};opacity:0`; el.textContent = text.replace('-', '−'); document.body.append(el); return { el, at: new THREE.Vector3(x, y, z), from, to }; });
  await document.fonts.load('600 34px "Pretendard"', '감가상각메타아마존조원년−+0123456789');
  // 작은 첫 멘트가 빠지고, 같은 말이 썸네일의 크기, 굵기, 색으로 제자리에서 커지며 나온다
  const poster = document.createElement('div'); poster.style.cssText = 'position:absolute;left:540px;top:623px;opacity:0;text-align:center;white-space:nowrap;font:800 134px/1.14 "Pretendard";letter-spacing:-.045em;color:#1d1d1f';
  poster.innerHTML = '메타가 숫자 하나를<br>고쳤더니,<br><span style="color:#f0654a">비용 4조 원이<br>사라졌대요</span>'; document.body.append(poster);
  await document.fonts.load('800 134px "Pretendard"', poster.textContent);
  function showBig(f) {
    const e = grow(f), k = smooth((e - 0.5) / 0.45); poster.style.opacity = k; poster.style.transform = `translate(-50%,-50%) scale(${mix(0.72, 1, k)})`;
    [...document.querySelectorAll('.caption')].slice(0, 2).forEach((el) => { el.style.opacity = 1 - smooth(e / 0.22); });
  }
  const lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3(); let ready = false;
  function overlay(frameNo) {
    const f = ((frameNo % N) + N) % N; update(f);
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld();
    for (const { el, at, from, to } of TAGS) { v.copy(at).project(lens); el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = smooth((f - from) / 6) * (1 - smooth((f - to) / 6)); }
    if (!ready) layout(); ready = true; showBig(f);
  }
  function layout() {
    const UP = [84, -10], UNDER = [84, 98], BIG = [112, 104], ONE = [84, 34];
    const PLACE = [[100, -10], [100, 108], UP, UNDER, UP, BIG, UP, UNDER, UP, BIG, UP, BIG, UP, UNDER, ONE, [128, -18], [128, 114], ONE, UP, BIG, UP, UNDER, UP, UNDER, UP, UNDER];
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i]; el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.left = `${MIDDLE}px`; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > 822) throw new Error(`자막이 안전한 칸보다 넓어요(${el.scrollWidth}px): ${el.textContent}`);
    });
  }
  return { update, overlay };
}
