// "축의금 10만 원, 밥값도 안 된대요": 봉투에서 나온 동전 탑과 밥값 동전 탑을 견주고, 천이 걷히면 밥 뒤의 예식홀과 꽃이 드러난다.
//   동전 하나 = 1만 원, 작은 동전 = 1천 원. 축의금 10개, 코스 요리 12개, 뷔페 6개, 수도권 웨딩홀 한 자리 10개와 작은 것 3개.
//   자리 열 개 가운데 하나가 비어 있다(열에 하나). 그 자리의 동전을 아홉이 하나씩 나눠 진다. 40박 전에는 홀, 꽃, 상을 보이지 않는다(답이 샌다).
//   한 자리의 동전은 밥 7, 홀 2, 꽃 1. 수도권 계약금액의 비율(식대 69.5%, 대관료 24.2%, 장식 6.2%)을 동전 하나 단위로 맞춘 것이다.
// 산호색은 동전과 진행자의 헤드폰에만 쓴다. 하객은 헤드폰 없는 까딱늘보다.
import * as THREE from 'three';
import { clamp, smooth, mix, random, plastic, matte, put, box } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';
import { createCast } from '/videos/sloth/actor.js';
import { createCoins, THICK } from '/videos/sloth/coin.js';

// 쇼츠와 릴스의 버튼, 제목에 가리지 않는 칸: 위 288, 아래 672, 왼쪽 65, 오른쪽 192px를 비운다(1080×1920 기준).
// 그래서 그림을 8% 줄이고 화면 가운데보다 위로 올린다. 재는 도구: scripts/check/safe.py
export const look = { targetY: 0.02, captionTop: 1122, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const ZOOM = 0.92, TEXT = 0.72, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -1.0, FAR_AWAY = -26;
const CK = 0.86, CH = THICK * CK;                     // 큰 탑의 동전
const SK = 0.37, SH = THICK * SK;                     // 상 위의 작은 동전

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;
  const FOV = 40, TILT = (13 * Math.PI) / 180, FAR = ((3 / ZOOM) * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360);
  camera.fov = FOV; camera.updateProjectionMatrix(); camera.position.set(0, look.targetY + FAR * Math.sin(TILT), FAR * Math.cos(TILT)); camera.lookAt(0, look.targetY, 0);
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });
  const cast = await createCast({ scene, camera, names: ['stand', 'side', 'shrug', 'walk-a', 'think'] });
  const guest = cast.actor(40), sitters = Array.from({ length: 10 }, (_, i) => cast.actor(10 + 2 * i));

  // ── 움직임 ── at은 늘 닿는 순간이다
  const glide = (f, at, long = 12) => { const c = clamp((f - at + long) / long); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const rush = (f, at, long = 13) => 1 - (1 - clamp((f - at + long) / long)) ** 3;
  const exit = (f, at, long = 11) => clamp((f - at + long) / long) ** 2;
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const size = (g, k, q = 0) => { g.visible = k > 0.01; g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => Math.max(v * k, 1e-4))); };
  const between = (f, a, b) => f > a && f < b;
  const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
  const hop = (f, beat, high) => high * arc((f - beat * BEAT + 9) / 9);
  const drop = (f, at, long = 11) => 1 - clamp((f - at + long) / long) ** 2;     // 1이면 하늘, 0이면 닿았다

  // ── 접시와 음식 ── 접시 반지름 0.34, 원점은 바닥
  const china = plastic('#c5d5e4', { roughness: 0.28 }), edge = plastic('#5f7f9e', { roughness: 0.35 }), silver = plastic('#b9c0c8', { roughness: 0.25, metalness: 0.5 });
  const steak = matte('#7a4a32', { roughness: 0.7 }), green = matte('#6f9a4e'), cream = matte('#efe3c4'), yolk = matte('#e9b53c'), noodle = matte('#dcb872'), dark = matte('#54382a'), broth = matte('#cf9a4c', { roughness: 0.4 });
  const dishShape = new THREE.LatheGeometry([[0, 0], [0.19, 0], [0.22, 0.014], [0.33, 0.05], [0.34, 0.058], [0.33, 0.064], [0.215, 0.03], [0, 0.026]].map(([r, y]) => new THREE.Vector2(r, y)), 64), ringShape = new THREE.TorusGeometry(0.335, 0.011, 8, 64).rotateX(Math.PI / 2);
  function dish(parent, k = 1) { const g = group(parent); put(g, dishShape, china); put(g, ringShape, edge, 0, 0.058, 0); g.scale.setScalar(k); return g; }
  const blob = new THREE.SphereGeometry(1, 28, 18), blobs = (g, m, list) => list.forEach(([x, y, z, a, b = a, c = a]) => put(g, blob, m, x, y, z).scale.set(a, b, c));
  function createCourse() {                                                        // 코스 요리: 스테이크와 은색 뚜껑
    const g = group(); dish(g); const m = put(g, blob, steak, -0.04, 0.07, 0); m.scale.set(0.15, 0.055, 0.11); for (const x of [-0.09, -0.03, 0.03]) put(g, box(0.014, 0.012, 0.13, 0.004), dark, x, 0.122, 0).rotation.y = 0.5;
    blobs(g, green, [[0.14, 0.07, 0.03, 0.04], [0.18, 0.065, -0.03, 0.036], [0.12, 0.07, -0.07, 0.036]]); const lid = group(g); put(lid, new THREE.SphereGeometry(0.29, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), silver, 0, 0.055, 0).material.side = THREE.DoubleSide; put(lid, new THREE.SphereGeometry(0.032, 24, 16), silver, 0, 0.37, 0); put(lid, new THREE.TorusGeometry(0.29, 0.012, 8, 56).rotateX(Math.PI / 2), silver, 0, 0.058, 0); return { g, lid };
  }
  const food = {                                                                    // 뷔페 한 접시: 밥, 고기, 채소, 계란
    buffet(g) { blobs(g, cream, [[-0.11, 0.07, -0.05, 0.11, 0.075, 0.1]]); blobs(g, steak, [[0.08, 0.065, -0.09, 0.075, 0.045, 0.05], [0.13, 0.065, -0.02, 0.07, 0.045, 0.05]]); blobs(g, green, [[-0.06, 0.062, 0.12, 0.045], [0.0, 0.066, 0.14, 0.05], [-0.13, 0.058, 0.09, 0.036]]); blobs(g, yolk, [[0.12, 0.062, 0.1, 0.07, 0.04, 0.055]]); },
    soup(g) { put(g, new THREE.CylinderGeometry(0.2, 0.2, 0.012, 48), broth, 0, 0.04, 0); blobs(g, green, [[0.05, 0.05, 0.05, 0.024], [-0.06, 0.05, -0.03, 0.02]]); },
    salad(g) { blobs(g, green, [[-0.06, 0.07, 0, 0.09, 0.06, 0.08], [0.07, 0.07, 0.03, 0.08, 0.055, 0.07], [0, 0.1, -0.03, 0.07, 0.05, 0.07]]); blobs(g, yolk, [[0.02, 0.13, 0.05, 0.03]]); },
    cake(g) { put(g, box(0.2, 0.12, 0.16, 0.02), cream, 0, 0.095, 0); put(g, box(0.205, 0.03, 0.165, 0.012), dark, 0, 0.165, 0); blobs(g, green, [[0.05, 0.195, 0.02, 0.022]]); },
  };
  const course = createCourse(), buffet = (() => { const g = group(); dish(g); food.buffet(g); return g; })();
  const extras = ['soup', 'salad', 'cake'].map((name) => { const g = group(); dish(g); food[name](g); return g; });
  const bowls = [0, 1].map(() => { const g = group(); dish(g); blobs(g, noodle, [[0.09, 0.036, 0.05, 0.022, 0.012], [-0.06, 0.036, 0.08, 0.018, 0.01], [-0.12, 0.038, 0.0, 0.014, 0.01], [0.13, 0.04, -0.03, 0.014, 0.01]]); const f = group(g); put(f, box(0.028, 0.01, 0.34, 0.004), silver, 0, 0.078, 0.06); const e = put(f, blob, silver, 0, 0.08, -0.13); e.scale.set(0.045, 0.012, 0.062); f.rotation.y = -0.7; return g; });

  // ── 봉투 ── 흰 봉투. 흰 배경에 묻히지 않게 테두리와 접힌 날개를 둔다. 폭 0.5, 높이 0.72
  const paper = matte('#f3ead9', { roughness: 0.9 }), seam = matte('#cdbb9a'), envelope = group(); put(envelope, box(0.5, 0.74, 0.035, 0.012), seam, 0, 0.37, -0.004); put(envelope, box(0.48, 0.72, 0.038, 0.012), paper, 0, 0.37, 0);
  { const t = new THREE.Shape(); t.moveTo(-0.23, 0.725); t.lineTo(0.23, 0.725); t.lineTo(0.18, 0.6); t.lineTo(-0.18, 0.6); t.closePath(); put(envelope, new THREE.ExtrudeGeometry(t, { depth: 0.008, bevelEnabled: false }), seam, 0, 0, 0.019).castShadow = false; }

  // ── 의자와 상 ──
  const wood = matte('#c6a273'), pad = matte('#6d8fae'), linen = matte('#c2cedb', { roughness: 0.95, side: THREE.DoubleSide }), hem = matte('#a5b5c6');
  function createChair() {                                                         // 등받이가 뒤에 있고 앞을 본다. 폭 0.5, 높이 1.0
    const g = group(), leg = new THREE.CylinderGeometry(0.024, 0.018, 0.44, 16); for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, leg, wood, x * 0.19, 0.22, z * 0.17);
    put(g, box(0.48, 0.06, 0.44, 0.025), pad, 0, 0.46, 0); for (const x of [-0.2, 0.2]) put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.56, 16), wood, x, 0.74, -0.2); put(g, box(0.48, 0.34, 0.045, 0.02), pad, 0, 0.86, -0.21); return g;
  }
  const chairs = Array.from({ length: 10 }, createChair), lone = createChair();
  const PITCH = 0.56, WIDE = PITCH * 5, TOP = 0.36, ROWS = [-3.3, 0.3], seatX = (c) => (c - 2) * PITCH;
  function createTable() { const g = group(); put(g, box(WIDE, TOP, 0.52, 0.02), linen, 0, TOP / 2, 0); put(g, box(WIDE + 0.01, 0.035, 0.53, 0.01), hem, 0, 0.05, 0); return g; }
  const tables = ROWS.map(createTable);
  const plates = Array.from({ length: 10 }, () => { const g = group(); dish(g); food.buffet(g); return g; });
  const veil = (() => {                                                             // 40박 전까지 모두 덮는 큰 천. 옆면에 주름이 진다
    const geo = new THREE.BoxGeometry(3.3, 1.25, 5.2, 120, 20, 40), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = 0.5 - y / 1.25, w = 0.075 * low * Math.sin(x * 15 + 1.4 * Math.sin(x * 4)); p.setXYZ(i, x * (1 + 0.05 * low), y + 0.03 * Math.sin(x * 5 + z * 2) * (1 - low), z * (1 + 0.03 * low) + Math.sign(z) * w); } geo.translate(0, 0.625, 0); geo.computeVertexNormals(); const g = group(); put(g, geo, linen); return g;
  })();

  // ── 예식홀 아치와 꽃 ── 폭 2.3, 높이 2.1. 꽃은 따로 피어난다
  const stone = matte('#aebfd0', { roughness: 0.8 }), leaf = matte('#7d9f62'), petals = ['#f7efd6', '#bfaee0', '#f0c84e'].map((c) => matte(c));
  function createArch() {
    const g = group(), R = 1.05, H = 1.0; put(g, new THREE.TorusGeometry(R, 0.075, 20, 64, Math.PI), stone, 0, H, 0); for (const x of [-R, R]) { put(g, new THREE.CylinderGeometry(0.075, 0.075, H, 28), stone, x, H / 2, 0); put(g, box(0.26, 0.09, 0.26, 0.02), stone, x, 0.045, 0); }
    g.flowers = Array.from({ length: 13 }, (_, i) => {                       // 꽃잎 다섯, 노란 꽃술, 잎 둘
      const t = (i / 12) * Math.PI, k = group(g), big = i % 2 ? 0.86 : 1.14; k.position.set(-R * Math.cos(t), H + R * Math.sin(t), 0.075);
      const head = group(k); head.scale.setScalar(big); head.rotation.z = i * 0.7; head.rotation.x = -0.15;
      for (const d of [0.6, 3.5]) put(head, blob, leaf, 0.17 * Math.cos(d), 0.17 * Math.sin(d), -0.02).scale.set(0.085, 0.045, 0.02), (head.children.at(-1).rotation.z = d);
      for (let j = 0; j < 5; j++) { const a = (j / 5) * Math.PI * 2; const m = put(head, blob, petals[i % 2], 0.088 * Math.cos(a), 0.088 * Math.sin(a), 0.015); m.scale.set(0.074, 0.058, 0.028); m.rotation.z = a; }
      put(head, blob, petals[2], 0, 0, 0.04).scale.set(0.046, 0.046, 0.03); return k;
    });
    return g;
  }
  const arch = createArch(), small = createArch(), meal = group(); dish(meal); food.buffet(meal);

  // ── 동전 ──
  const coins = createCoins(scene, 150); let used = 0; const coin = (o) => coins.place(used++, o);
  const A = -0.62, B = 0.62, MZ = 0.25;                // 두 탑의 자리
  const OPEN = { mine: 0.14, meal: 1.0 };            // 첫 장면의 자리

  // 첫 장면부터 38박까지: 축의금 탑과 밥값 탑
  function placeTowers(f, w) {
    const move = glide(w, s.leave + 5, 13);
    if (w > s.off - N - 14 && w < s.clear + 4) {                                    // 축의금 열 개와 봉투
      const u = rush(w, s.again - N), x = mix(OPEN.mine, A, move), z = MZ + FAR_AWAY * (1 - u) + FAR_AWAY * exit(w, s.clear, 11), q = jelly(w - s.again + N, 0.14) + jelly(w - s.leave - 5, 0.07) + jelly(w - 27 * BEAT, 0.09);
      size(envelope, 0.95, q); envelope.position.set(x - 0.13, 0, z - 0.32); envelope.rotation.set(-0.1, 0.12, 0.06);
      for (let i = 0; i < 10; i++) {
        const top = i - 6, at = s.lose + (9 - i) * BEAT * 0.75, t = i > 5 ? clamp((w - at + 2) / 17) : 0; if (t >= 1) continue;
        const gap = top >= 0 ? 0.22 * arc((f - 30 * BEAT + 10 - top) / 11) * (1 + 0.45 * top) + 0.13 * arc((f - 32 * BEAT + 9 - top) / 10) * (1 + 0.45 * top) : 0;
        coin({ x: x + 0.012 * Math.sin(i * 2.3) + 3.6 * t ** 1.5, y: CH * (i + 0.5) * (1 - t * t) + 0.12 * t * t + 0.35 * arc(t) + gap + 0.05 * arc((w - 2.5 * BEAT - i * 1.1 + 6) / 10) * i * 0.3, z: z + 0.75 * smooth(t * 2), turn: i + 8 * t, a: -1.4 * smooth(t * 2) , k: CK * (1 - smooth((t - 0.75) * 4)) });
      }
    }
    if (w > s.meal - N - 14 && w < s.far + 4) {                                    // 코스 요리: 접시 아래로 동전이 하나씩 밀려 들어와 열둘
      const u = rush(w, s.meal - N), x = mix(OPEN.meal, B, move), z = MZ + FAR_AWAY * (1 - u) + FAR_AWAY * exit(w, s.far, 12); const n = 8, from = (i) => clamp((w - i * BEAT + 7) / 7), up = (i) => smooth(from(i) * 1.4), lift = up(0) + up(1) + up(2) + up(3);
      for (let i = 0; i < n; i++) coin({ x: x + 0.012 * Math.sin(i * 1.9), y: CH * (i + 0.5 + lift), z, turn: i, k: CK });
      for (let i = 0; i < 4; i++) { const c = from(i); if (c <= 0) continue; let above = 0; for (let j = i + 1; j < 4; j++) above += up(j); coin({ x: x + 1.5 * (1 - c) ** 1.6, y: CH * (0.5 + above), z: z + 0.12 * (1 - c), turn: 3 * c + i, k: CK * smooth(c * 4) }); }   // 새 동전은 맨 아래로 들어가고 접시가 올라간다
      const q = [0, 1, 2, 3].reduce((a, i) => a + jelly(w - i * BEAT, 0.1), 0) + jelly(w - s.leave - 5, 0.06) + jelly(w - s.open, 0.14) + jelly(w - 12 * BEAT, 0.08), y = CH * (n + lift);
      size(course.g, 0.92, q); course.g.position.set(x, y + 0.05 * arc((w - 12 * BEAT + 8) / 8), z); const off = exit(w, s.open + 10, 13); size(course.lid, off < 1 ? 1 : 0); course.lid.position.set(0.5 * off, 2.6 * off + 0.09 * arc((w - 9.375 * BEAT + 9) / 9), 0); course.lid.rotation.z = -0.9 * off - 0.13 * arc((w - 9.375 * BEAT + 9) / 9);   // 열리기 전에 한 번 들썩
    } else { size(course.g, 0); }
    if (!between(w, s.off - N - 14, s.clear + 4)) size(envelope, 0);
    extras.forEach((g, i) => { const at = s.course + i * BEAT, on = between(f, at - 12, s.far + 4); size(g, on ? 0.72 : 0, jelly(f - at, 0.2) + jelly(f - s.course - 3 * BEAT - i * 2, 0.09)); if (on) g.position.set(B + [0.62, 0.02, -0.56][i] * 0.95, 2.4 * drop(f, at) + hop(f, 18.375, 0.12), MZ + [0.42, 0.72, 0.42][i] + FAR_AWAY * exit(f, s.far + 1 + i, 12)); });
    { const on = between(f, s.plate - 14, s.clear + 4), z = MZ + FAR_AWAY * (1 - rush(f, s.plate)) + FAR_AWAY * exit(f, s.clear + 2, 11); let lift = 0;   // 뷔페: 여섯
      const at = (i) => s.pile + i * 8, up = (i) => smooth(clamp((f - at(i) + 7) / 7) * 1.4); if (on) for (let i = 0; i < 6; i++) { lift += up(i); if (f <= at(i) - 7) continue; let above = 0; for (let j = i + 1; j < 6; j++) above += up(j); const c = clamp((f - at(i) + 7) / 7); coin({ x: B + 1.4 * (1 - c) ** 1.6, y: CH * (0.5 + above), z: z + 0.1 * (1 - c), turn: 3 * c + i, k: CK * smooth(c * 4) }); }
      size(buffet, on ? 0.92 : 0, jelly(f - s.plate, 0.16) + [0, 1, 2, 3, 4, 5].reduce((q, i) => q + jelly(f - at(i), 0.07), 0) + jelly(f - 27 * BEAT, 0.06)); buffet.position.set(B, CH * lift + 0.08 * arc((f - 26 * BEAT + 8) / 8) + hop(f, 21.125, 0.12), z); }
  }

  // 40~54, 59~65: 상 두 줄. 자리 번호 i = 줄 * 5 + 칸. 앞줄 넷째 자리 하나가 비어 있다
  const EMPTY = 8, HOVER = (i, tier) => [(i - 4.5) * 0.27, 2.42 + 0.2 * tier, ROWS[0] - 0.75];
  const away = (f, r) => (f < s.pair + 16 ? FAR_AWAY * exit(f, s.part + (1 - r) * 2, 12) : FAR_AWAY * (1 - rush(f, s.back + (1 - r) * 2)) + FAR_AWAY * exit(f, s.alone + 3 + (1 - r) * 2, 13));
  function placeHall(f) {
    const second = f > s.pair + 16, on = between(f, s.reveal - 2, s.part + 5) || between(f, s.back - 13, s.alone + 8), over = between(f, s.cloth - 13, s.reveal + 13), F = Math.round(f);
    { const u = clamp((f - s.reveal) / 13), v = u ** 1.6; size(veil, over ? 1 : 0, jelly(f - s.cloth, 0.05)); if (over) { veil.position.set(0, 3.2 * drop(f, s.cloth, 12) + 5.6 * v, -1.1 - 3 * v); veil.scale.x *= 1 - 0.55 * v; veil.scale.y *= 1 + 0.5 * v; veil.scale.z *= 1 - 0.75 * smooth(u * 2); veil.rotation.set(-0.5 * v, 0, 0.16 * v); } }
    // 아치는 바닥에서 솟고, 꽃이 가운데부터 핀다
    { const up = rush(f, s.arch, 10), q = jelly(f - s.arch, 0.1) + jelly(f - s.rent, 0.12); size(arch, on && up > 0 ? 1 : 0, q); arch.scale.y *= Math.max(up, 0.001); arch.position.set(0, hop(f, s.rent / BEAT, 0.14), ROWS[0] - 0.75 + away(f, 0));
      arch.flowers.forEach((k, i) => { const at = s.bloom + Math.abs(i - 6) * 1.6, g = clamp((f - at + 6) / 6); size(k, g * (1 + 0.45 * arc((f - s.flower - Math.abs(i - 6) + 8) / 12)), jelly(f - at, 0.25)); }); }
    tables.forEach((g, r) => { size(g, on ? 1 : 0, jelly(f - s.reveal - 3, 0.05) + jelly(f - s.back, 0.05)); g.position.set(0, 0, ROWS[r] + 0.68 + away(f, r)); });
    sitters.forEach((a, i) => {
      const c = i % 5, r = Math.floor(i / 5), x = seatX(c), z = ROWS[r] + away(f, r), g = chairs[i], p = plates[i], none = i === EMPTY, at = s.dish + [0, 6, 2, 8, 4, 5, 1, 7, 3, 9].indexOf(i) * 4, call = none ? hop(f, s.vacant / BEAT, 0.2) + hop(f, 63.5, 0.14) : 0;
      size(g, on ? 0.92 : 0, jelly(f - s.reveal - 4 - c, 0.08) + (none ? jelly(f - s.vacant, 0.18) + jelly(f - 63.5 * BEAT, 0.12) : 0)); g.position.set(x, call, z);
      size(p, on && f > at - 11 ? 0.5 : 0, jelly(f - at, 0.24) + (none ? jelly(f - s.vacant, 0.2) : 0)); p.position.set(x - 0.1, TOP + 1.6 * drop(f, at, 10) + call * 0.8, z + 0.68);
      // 한 자리에 열 개. 밥값 일곱은 하늘에서, 홀 값 둘과 꽃값 하나는 아치 위에 떴다가 나뉘어 내려온다
      const X = x + 0.19, Z = z + 0.68, lift = 0.06 * arc((f - 52 * BEAT - i * 0.8 + 9) / 9);
      if (on) for (let n = 0; n < 10; n++) {
        const seat = [X, TOP + SH * (n + 0.5) + lift * (1 + n * 0.12), Z];
        if (n < 7) { const land = s.count + n * 4; if (f > land - 9) { if (none && second && n > 0) { give(f, i, n, seat); continue; } if (none && second && f > 63.5 * BEAT) continue; coin({ x: seat[0], y: seat[1] + 1.3 * drop(f, land, 9) + (none && second ? hop(f, s.vacant / BEAT, 0.16) : 0), z: seat[2], turn: n, k: SK }); } continue; }
        const tier = n - 7, born = (tier < 2 ? s.rent : s.flower) + (tier < 2 ? tier * 8 : 0), land = s.share + tier * 8, b = rush(f, born + Math.abs(i - 4.5), 9), u = clamp((f - land + 12) / 12), e = u * u * (3 - 2 * u); if (b <= 0) continue;
        if (none && second) { give(f, i, n, seat); continue; }
        const [hx, hy, hz] = HOVER(i, tier); coin({ x: mix(hx, seat[0], e), y: mix(hy - 0.5 * (1 - b) + 0.03 * Math.sin(f * 0.25 + i), seat[1], e) + 0.35 * arc(u), z: mix(hz, seat[2], e), turn: n + 5 * e, a: 1.1 * (1 - e), k: SK * b });
      }
      const got = s.split + GETS.indexOf(i) * 4, look = between(F, s.vacant - 2, s.split + 4) && r === 1; let o = { pose: 'stand', scale: 0 };
      if (!none && on) o = { pose: look ? 'side' : 'stand', flip: look && c > 3, x: x - 0.05, y: 0.12 + hop(f, 52 + (c - 2) / 16, 0.09), z: z + 0.3, scale: 0.5, squash: jelly(f - s.reveal - 4 - c, 0.08) + jelly(f - at, 0.04) + jelly(f - s.share - 16, 0.08) + (second ? jelly(f - got, 0.13) : 0) };
      a.place(o);
    });
  }
  // 빈자리의 동전 열 개 가운데 아홉이 한 사람에게 하나씩 간다
  const GETS = [7, 9, 6, 5, 2, 3, 1, 4, 0];
  function give(f, i, n, seat) {
    const j = 9 - n, to = GETS[j], land = s.split + j * 4, u = clamp((f - land + 11) / 11), e = u * u * (3 - 2 * u), r = Math.floor(to / 5);
    coin({ x: mix(seat[0], seatX(to % 5) + 0.19, e), y: mix(seat[1] + hop(f, s.vacant / BEAT, 0.16), TOP + SH * 10.5, e) + 0.6 * arc(u), z: mix(seat[2], ROWS[r] + away(f, r) + 0.68, e), turn: n + 6 * e, k: SK });
  }

  // 54~59: 봉투의 열 개와 수도권 웨딩홀 한 자리의 열 개. 작은 동전 셋이 얹혀 그만큼 높다
  function placePair(f) {
    const on = between(f, s.pair - 16, s.back + 2), out = FAR_AWAY * exit(f, s.back - 1, 11), z1 = MZ + FAR_AWAY * (1 - rush(f, s.pair - 4)) + out, z2 = MZ + FAR_AWAY * (1 - rush(f, s.pair)) + out, q = jelly(f - s.pair, 0.08) + jelly(f - s.thou, 0.07);
    if (on) { size(envelope, 0.95, jelly(f - s.pair + 4, 0.12)); envelope.position.set(A - 0.13, 0, z1 - 0.32); envelope.rotation.set(-0.1, 0.12, 0.06 - 0.2 * arc((f - 58 * BEAT + 6) / 12)); }
    size(small, on ? 0.72 : 0, q); small.position.set(B, 0, z2 - 0.55); small.flowers.forEach((k) => size(k, 1)); size(meal, on ? 0.72 : 0, q + jelly(f - 57.5 * BEAT, 0.1)); meal.position.set(B + 0.52, hop(f, 57.5, 0.1), z2 + 0.35);
    if (on) { for (let i = 0; i < 10; i++) { coin({ x: A + 0.012 * Math.sin(i * 2.3), y: CH * (i + 0.5), z: z1, turn: i, k: CK }); coin({ x: B + 0.012 * Math.sin(i * 1.9), y: CH * (i + 0.5), z: z2, turn: i, k: CK }); }
      for (let i = 0; i < 3; i++) { const at = s.thou + i * 4, k = CK * 0.5; if (f > at - 10) coin({ x: B, y: CH * 10 + THICK * k * (i + 0.5) * 1.02 + 1.8 * drop(f, at, 10) + (1 + i * 0.5) * hop(f, 57.75, 0.1), z: z2, turn: i, k }); } }
  }

  // 65~72: 얇은 봉투와 빈 의자 하나
  function placeLone(f) {
    if (between(f, s.alone - 13, s.home + 2)) { const z = FAR_AWAY * exit(f, s.home, 12); size(envelope, 0.95, jelly(f - s.alone, 0.14) + jelly(f - s.hop, 0.06)); envelope.position.set(-0.82, 0 + 0.1 * arc((f - 67 * BEAT + 9) / 9), 0.2 + FAR_AWAY * (1 - rush(f, s.alone + 2)) + z); envelope.rotation.set(-0.1, 0.12 + 1.35 * arc((f - 67 * BEAT + 10) / 22), 0.03); }
    const on = between(f, s.chair - 14, s.home + 2), y = 0.2 * arc((f - s.hop + 10) / 10); size(lone, on ? 1.3 : 0, jelly(f - s.chair, 0.1) + [0, 1, 2, 3, 4].reduce((q, i) => q + jelly(f - s.weigh - i * 4, 0.05), 0) + jelly(f - s.hop, 0.12)); if (!on) return;
    const z = 0.1 + FAR_AWAY * (1 - rush(f, s.chair)) + FAR_AWAY * exit(f, s.home, 12); lone.position.set(0.62, y, z); lone.rotation.y = -0.22;
    for (let i = 0; i < 10; i++) { const at = s.weigh + i * 2; if (f > at - 10) coin({ x: 0.62, y: 0.637 + y * (1 + 0.08 * i) + CH * 0.85 * (i + 0.5) + 2.2 * drop(f, at, 10), z: z + 0.06, turn: i, k: CK * 0.85 }); }
  }

  function placeGuest(f) {                                                          // 27~38: 두 탑을 견주는 하객
    const on = between(f, s.guest - 26, s.clear + 4), F = Math.round(f), walk = f < s.guest; let o = { pose: 'stand', scale: 0 };
    if (on) o = { pose: walk ? (Math.floor(F / 7) % 2 ? 'walk-a' : 'side') : F < s.shrug ? 'side' : F < s.lose ? 'shrug' : 'think', x: -1.72 - 2.4 * (1 - rush(f, s.guest, 26)), y: 0.12 * arc((f - s.shrug + 7) / 9) + hop(f, 33.25, 0.12), z: 0.5 + FAR_AWAY * exit(f, s.clear + 3, 11), scale: 0.62, squash: jelly(f - s.guest, 0.08) + jelly(f - s.shrug, 0.13) + jelly(f - 33.25 * BEAT, 0.09) + jelly(f - s.lose, 0.08), head: walk ? 0 : 12 * arc((f - 29.5 * BEAT) / 14) };
    guest.place(o);
  }

  function update(frameNo) {
    const f = ((frameNo % N) + N) % N, w = f >= N / 2 && f >= s.home - 14 ? f - N : f, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : smooth((f - s.home + 8) / 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    used = 0; placeTowers(f, w); placeHall(f); placePair(f); placeLone(f); placeGuest(f); coins.mesh.count = used; coins.done();
    // 마지막: 다 먹은 접시 둘
    bowls.forEach((g, i) => { const at = i ? s.bowl : s.home, on = f > at - 12 && f < s.off + 10; size(g, on ? 1.15 * (1 - smooth((f - s.off + 2) / 8)) : 0, jelly(f - at, 0.2) + jelly(f - s.b1 - i, 0.14) + jelly(f - s.b2 - i, 0.14)); if (on) { g.position.set(0.55 + 0.05 * i, i * 0.075 + 2.6 * drop(f, at) + hop(f, s.b1 / BEAT, 0.1 + 0.16 * i) + hop(f, s.b2 / BEAT, 0.1 + 0.16 * i), 0.1); g.rotation.y = i * 0.9 + (i ? 1.2 * glide(f, s.b2, 9) : 0); } });
  }

  // ── 화면 글자 ──
  let ready = false;
  function overlay(frameNo) {
    update(frameNo);
    if (ready) return; ready = true;
    const UP = [84, -14], UNDER = [84, 96], BIG = [128, 106], ONE = [84, 30], PLACE = { 0: [94, -14], 1: [94, 102], 2: ONE, 3: ONE, 5: BIG, 4: UP, 6: UP, 7: UNDER, 8: ONE, 9: UP, 10: BIG, 11: UP, 12: UNDER, 13: UP, 14: [112, 104], 15: UP, 16: UNDER, 17: UP, 18: UNDER, 19: UP, 20: UNDER };
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [px, down] = PLACE[i]; el.style.fontSize = `${Math.round(px * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
