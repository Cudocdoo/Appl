// "회사가, 칸막이를 없앴대요": 벽 뒤에서는 말풍선이 쌓이고, 벽이 쓰러지면 모두에게 훤히 보인다.
// 말풍선 하나 = 1분. 열 개가 세 개로 줄어드는 비율이 연구의 비율(약 70%)이다. 36박 전에는 줄어든 모습, 봉투, 헤드폰을 보여주지 않는다.
// 산호색은 말풍선과 주인공의 헤드폰에만 쓴다. 직원도 나무늘보다(사용자가 정함). 직원은 헤드폰이 없고 까딱이지 않으며, 고개를 돌리는 것만으로 말한다. 나중에 쓰는 헤드폰은 회색이다. 그림은 cut.py로 만들었다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth, mix, plastic, matte, put, box, random } from '/videos/slimit-patch/scene.js';
import { createNod } from '/videos/sloth/nod.js';

export const look = { targetY: 1.05, captionTop: 1310, shadowOpacity: 0.3, environment: 'studio', samples: 24 };

const TEXT = 0.75, SWAY = 0.4;                        // 자막 크기와 나무늘보가 머리를 미는 폭 (CLAUDE.md의 기준)
const SLOTH_X = -0.85, HOME = { x: 0.95, z: 0, k: 0.86, yaw: -0.4 };
const SIDE = 0.8, SMALL = 0.92, BIG = 1.3;            // 두 무리의 자리와 크기, 한 무리만 볼 때의 크기
const SEAT = 0.34, BACK = -0.2, STOOL = 0.1;          // 직원이 앉은 자리 (무리 안에서)
const WALL = { w: 0.69, h: 1.2, d: 0.05, z: 0.34 };
const TOWER = 1.36, STEP = 0.205, FAR_AWAY = -26;     // 말풍선 탑이 시작하는 높이, 한 칸
const CORAL = '#f0654a';

export async function createScene({ scene, camera, tl }) {
  const s = tl.story, N = tl.totalFrames, BEAT = tl.framesPerBeat;

  // ── 카메라 ──
  const FOV = 40, PITCH = (13 * Math.PI) / 180, FAR = (3 * tl.height) / tl.width / Math.tan((FOV * Math.PI) / 360), aim = new THREE.Vector3(0, look.targetY, 0);
  function placeCamera(near = 1) { const d = FAR * near; camera.position.set(0, aim.y + d * Math.sin(PITCH), d * Math.cos(PITCH)); camera.lookAt(aim); }
  camera.fov = FOV; camera.updateProjectionMatrix(); placeCamera();
  const sloth = await createNod({ scene, camera, tl, targetY: look.targetY });

  const rise = (f, at, long) => smooth((f - at + long) / long);                 // at에 도착한다
  const gone = (f, at, long = 8) => 1 - rise(f, at, long);
  const glide = (t) => { const c = clamp(t); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  const move = (f, at, long = 14) => glide((f - at + long * 0.6) / long);         // at 무렵 가장 빠르게 지나간다
  const rush = (f, at, long) => 1 - (1 - clamp((f - at + long) / long)) ** 3;    // 빠르게 와서 at에 스르르 선다
  const exit = (f, at, long = 10) => clamp((f - at + long) / long) ** 2;         // 점점 빠르게 떠나 at에 사라진다
  const fallTo = (f, at, long) => 1 - clamp((f - at + long) / long) ** 2;        // 1에서 떨어져 at에 0
  const arc = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
  const tiny = (k) => Math.max(k, 1e-4);
  const jelly = (since, power) => { const t = since + 0.5; return t < 0 || t > 30 ? 0 : power * Math.exp(-t / 3.6) * Math.cos(t * 0.7); };
  const pop = (f, at, long = 5) => (f < at - long ? 0 : rise(f, at, long) * (1 + jelly(f - at, 0.18)));
  const squash = (g, q, k = 1) => g.scale.set(...[1 + q * 0.4, 1 - q, 1 + q * 0.4].map((v) => tiny(v * k)));

  // ── 직원 나무늘보 ── 몸, 머리, 헤드폰 그림을 겹친다. 책상과 칸막이에는 가려진다
  const load = async (path) => { const map = await new THREE.TextureLoader().loadAsync(path); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; };
  const [bodyMap, headMap, phoneMap] = await Promise.all(['/videos/sloth/img/body.png', '/videos/no-walls/img/face.png', '/videos/no-walls/img/phones.png'].map(load));
  const PX = 0.66 / 600, card = new THREE.PlaneGeometry(1024 * PX, 1024 * PX), chip = plastic('#f0bf4c'), dim = matte('#8a939e');
  const paint = document.createElement('canvas'); paint.width = 256; paint.height = 64; { const pen = paint.getContext('2d'); pen.scale(1, 0.25); const glow = pen.createRadialGradient(128, 128, 0, 128, 128, 128); glow.addColorStop(0, 'rgba(60,50,40,.34)'); glow.addColorStop(1, 'rgba(60,50,40,0)'); pen.fillStyle = glow; pen.fillRect(0, 0, 256, 256); }
  const shade = new THREE.CanvasTexture(paint);
  function createWorker(parent, x) {
    const g = new THREE.Group(), flat = new THREE.Group(), turn = { value: 0 }; parent.add(g); g.position.set(x, 0, BACK); g.add(flat); flat.position.y = STOOL; flat.rotation.order = 'YXZ';
    const layer = (map, order) => { const m = new THREE.Mesh(card, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.position.set((512 - 508) * PX, (904 - 512) * PX, 0); m.renderOrder = order; flat.add(m); return m; };
    const body = layer(bodyMap, 1), head = layer(headMap, 2), phones = layer(phoneMap, 3);
    // 고개 돌리기: 머리를 공이라고 보고, 테두리는 그대로 둔 채 겉의 털과 얼굴만 옆으로 굴린다
    head.material.onBeforeCompile = (shader) => {
      shader.uniforms.turn = turn;
      shader.fragmentShader = 'uniform float turn;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vMapUv * 1024.; float row = (1. - vMapUv.y) * 1024., wide = 197. * sqrt(clamp(1. - pow((row - 325.) / 225., 2.), .05, 1.)), u = clamp((q.x - 505.) / wide, -1., 1.);
        float seen = sin(clamp(asin(u) - turn, -1.42, 1.42)); vec4 skin = textureGrad(map, vec2((505. + seen * wide) / 1024., vMapUv.y), dFdx(vMapUv), dFdy(vMapUv));
        vec4 edge = texture2D(map, vMapUv); float use = smoothstep(.02, .1, abs(turn)) * smoothstep(1., .93, abs(u)) * (1. - smoothstep(430., 455., row));
        diffuseColor *= vec4(mix(edge.rgb, skin.rgb, use * skin.a), edge.a);`);
    };
    put(g, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 40), dim, 0, STOOL + 0.005, 0); put(g, new THREE.CylinderGeometry(0.02, 0.02, STOOL, 16), dim, 0, STOOL / 2, 0);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.16), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.position.y = 0.004; g.add(under);
    const badge = new THREE.Group(); g.add(badge); put(badge, box(0.12, 0.12, 0.02, 0.014), chip); const hole = put(badge, new THREE.CylinderGeometry(0.016, 0.016, 0.006, 20), matte('#ffffff'), 0, 0.012, 0.011); hole.rotation.x = Math.PI / 2; hole.castShadow = false;
    return { g, flat, turn, body, head, phones, badge, rest: head.position.y };
  }

  // ── 한 무리: 책상 하나, 나무늘보 둘, 앞을 가리는 칸막이 두 장 ──
  function createTeam(color) {
    const g = new THREE.Group(), desk = new THREE.Group(); scene.add(g); g.add(desk);
    const top = plastic(color, { roughness: 0.5 }), leg = matte('#aab2bc');
    put(desk, box(1.32, 0.045, 0.36, 0.018), top, 0, 0.34, 0.06);
    for (const x of [-0.6, 0.6]) for (const z of [-0.07, 0.19]) put(desk, new THREE.CylinderGeometry(0.018, 0.014, 0.32, 16), leg, x, 0.16, z);
    const pawns = [-SEAT, SEAT].map((x) => {
      const pawn = createWorker(g, x), screen = put(desk, box(0.25, 0.1, 0.014, 0.006), plastic('#8b95a1', { roughness: 0.4 }), x, 0.405, 0.12); screen.rotation.x = 0.25; put(desk, box(0.25, 0.012, 0.13, 0.005), plastic('#a3acb7'), x, 0.369, 0.04);
      return pawn;
    });
    return { g, desk, pawns };
  }
  const teams = [createTeam('#5b7599'), createTeam('#668a78')];
  const cloth = plastic('#8fa6be', { roughness: 0.7, clearcoat: 0.05 }), frame = plastic('#6d839b', { roughness: 0.5 });
  const walls = [0, 1].map(() => {                                               // 원점은 바닥의 앞쪽 모서리. x축으로 돌면 보는 사람 쪽으로 쓰러진다
    const g = new THREE.Group(); scene.add(g);
    const panels = [-1, 1].map((n) => { const p = new THREE.Group(); g.add(p); p.position.set(n * (WALL.w / 2 - 0.002), 0, WALL.z); put(p, box(WALL.w, WALL.h, WALL.d, 0.02), frame, 0, WALL.h / 2, 0); put(p, box(WALL.w - 0.07, WALL.h - 0.07, WALL.d + 0.012, 0.015), cloth, 0, WALL.h / 2, 0); return p; });
    return { g, panels };
  });

  // 무리가 있는 자리. k가 0이면 없다
  function teamAt(f, i) {
    const w = f > N / 2 ? f - N : f, side = i ? SIDE : -SIDE;
    if (i === 0) {
      if (f < s.split - 10 || w > -8 && w < 0) { const c = move(w, s.leave); return { x: mix(HOME.x, 0, c), z: 0, k: mix(HOME.k, BIG, c) * smooth((w + 8) / 7), yaw: mix(HOME.yaw, 0, c) }; }
      const c = move(f, s.split) - move(f, s.near) + move(f, s.open), z = FAR_AWAY * exit(f, s.home - 1);
      return { x: side * c, z, k: f < s.home - 1 ? mix(BIG, SMALL, c) : 0, yaw: 0 };
    }
    if (f < s.near + 2) return { x: side, z: FAR_AWAY * (1 - rush(f, s.join, 14) + exit(f, s.near + 1)), k: f > s.join - 14 ? SMALL : 0, yaw: 0 };
    return { x: side, z: FAR_AWAY * (1 - rush(f, s.open, 14) + exit(f, s.home - 1)), k: f > s.open - 14 && f < s.home - 1 ? SMALL : 0, yaw: 0 };
  }

  // 고개를 돌린 각도. +는 보는 사람의 오른쪽
  const face = (f, from, to, a) => a * move(f, from, 7) * (1 - move(f, to, 9));
  function headTurn(f, i, j) {
    const toMate = j ? -0.5 : 0.52; let a = 0;
    if (i === 0) a += face(f, s.turn, s.split + 4, toMate) + (j ? 0 : face(f, s.glance - 4, s.glance + 14, toMate));
    a += face(f, s.talk - 3, s.wall - 2, toMate) + face(f, s.ask, s.drop + 2 * BEAT, toMate * 0.9);
    if (i || j) a += face(f, s.stare, s.phones, -0.5);                  // 한 사람이 말하자 모두가 쳐다본다
    return a;
  }
  const PHONE = [[0, 0], [1, 1], [0, 1], [1, 0]], phoneAt = (i, j) => s.phones + [0, 1, 2, 2.5][PHONE.findIndex(([a, b]) => a === i && b === j)] * BEAT;
  function placeTeams(f) {
    teams.forEach(({ g, desk, pawns }, i) => {
      const p = teamAt(f, i); g.visible = p.k > 0; g.position.set(p.x, 0, p.z); g.scale.setScalar(tiny(p.k)); g.rotation.y = p.yaw;
      squash(desk, i ? jelly(f - s.join, 0.05) : jelly(f - s.landed, 0.04));
      pawns.forEach((pawn, j) => {
        const n = i * 2 + j, clip = s.badge + n * BEAT, on = phoneAt(i, j), off = s.stand + 2 + n;
        pawn.flat.rotation.set(-PITCH, -p.yaw, 0); pawn.turn.value = headTurn(f, i, j);
        const shy = !i && !j ? 0.07 * move(f, s.shy, 6) * gone(f, s.phones + 4) : 0;    // 말하려다 움츠린다
        pawn.head.position.y = pawn.rest - shy - 0.02 * jelly(f - on, 1);
        squash(pawn.g, jelly(f - clip, 0.05) + jelly(f - on, 0.06) + (i ? jelly(f - s.join - (j + 1) * BEAT, 0.1) : 0));
        pawn.badge.visible = f >= clip - 5 && f < s.near - 4; pawn.badge.position.set(-0.02, STOOL + 0.385, 0.06 + 0.7 * fallTo(f, clip, 6)); pawn.badge.scale.setScalar(tiny(rise(f, clip, 5)));
        const gap = fallTo(f, on, 9) * 1.6 + 2.2 * clamp((f - off) / 9) ** 1.4; pawn.phones.visible = f > on - 9 && f < off + 9; pawn.phones.position.y = pawn.head.position.y + gap; pawn.phones.material.opacity = 1 - clamp((f - off - 3) / 6);
      });
    });
  }

  // ── 칸막이 ── 0은 선 것, 1은 앞으로 누운 것
  const topple = (f, at, long = 14, power = 2.2) => { const u = clamp((f - at + long) / long); return u < 1 ? u ** power : 1 - Math.abs(jelly(f - at, 0.05)); };
  function placeWalls(f) {
    const w = f > N / 2 ? f - N : f;
    walls.forEach(({ g, panels }, i) => {
      let p = teamAt(f, i), lie = [0, 0], lift = 0, slide = 0, show = false; const out = i ? 1 : -1;
      if (!i && (f > s.home - 14 || f < s.split)) {                               // 나무늘보 옆. 마지막의 벽이 첫 장면에서 쓰러진다
        show = w < s.leave + 6; lie = [topple(w, s.first, 30, 1.6), topple(w, s.second, 16)]; slide = 7 * clamp((w - s.second - 18) / 16) ** 2;
        p = { ...HOME, z: w < 0 && f < N - 40 ? FAR_AWAY * (1 - rush(f, s.home + 6, 14)) : 0 };
      } else if (f > s.wall - 12 && f < s.near) {
        const at = i ? [s.fall + 2 * BEAT, s.fall + 2.5 * BEAT] : [s.fall, s.fall + BEAT]; show = f < s.ask + 8;
        lift = 5 * fallTo(f, s.wall, 11); lie = at.map((a) => topple(f, a + (i ? 0 : 1), 13)); slide = out * 6 * clamp((f - s.ask + 8) / 15) ** 2;
      } else if (f > s.rise - 24 && f < s.home) {                                  // 누운 채로 들어와 천천히 일어선다
        show = p.k > 0; slide = out * 6 * (1 - rush(f, s.rise - 2, 16)); const u = 1 - clamp((f - s.rise) / (s.stand - s.rise)); lie = [0, 1].map(() => glide(u) - jelly(f - s.stand, 0.05));
      }
      g.visible = show && p.k > 0; if (!g.visible) return;
      g.position.set(p.x + slide, lift, p.z); g.scale.setScalar(p.k); g.rotation.y = p.yaw; g.updateMatrix();
      panels.forEach((m, n) => { m.rotation.x = (lie[n] * Math.PI) / 2; m.position.y = 0.03 * clamp(lie[n]); squash(m, lift ? 0 : jelly(f - s.wall, 0.06)); });
      if (!i && w >= -40 && f > s.home) panels[0].position.x = -(WALL.w / 2 - 0.002) + jelly(f - s.bump, 0.02);
    });
  }

  // ── 말풍선 ── 하나가 1분
  const talk = new THREE.Shape(), bw = 0.26, bh = 0.08, r = 0.075;
  talk.moveTo(-bw + r, -bh); talk.lineTo(-bw + 0.07, -bh); talk.lineTo(-bw + 0.055, -bh - 0.05); talk.lineTo(-bw + 0.15, -bh); talk.lineTo(bw - r, -bh); talk.quadraticCurveTo(bw, -bh, bw, -bh + r); talk.lineTo(bw, bh - r); talk.quadraticCurveTo(bw, bh, bw - r, bh); talk.lineTo(-bw + r, bh); talk.quadraticCurveTo(-bw, bh, -bw, bh - r); talk.lineTo(-bw, -bh + r); talk.quadraticCurveTo(-bw, -bh, -bw + r, -bh);
  const bodyShape = new THREE.ExtrudeGeometry(talk, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -0.05);
  const dotShape = mergeGeometries([-1, 1].flatMap((z) => [-1, 0, 1].map((x) => new THREE.SphereGeometry(0.02, 16, 12).scale(1, 1, 0.3).translate(x * 0.085, 0, z * 0.066))));
  const POOL = 30, SPECKS = 90, make = (geometry, material, n) => { const m = new THREE.InstancedMesh(geometry, material, n); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const bodies = make(bodyShape, plastic(CORAL, { roughness: 0.35 }), POOL), dots = make(dotShape, matte('#ffffff', { roughness: 0.5 }), POOL), specks = make(new THREE.SphereGeometry(0.022, 14, 10), plastic(CORAL), SPECKS);
  dots.castShadow = false; const o = new THREE.Object3D(); let used = 0, dust = 0;
  function say(x, y, z, k, { flip = 0, tilt = 0, q = 0 } = {}) {
    if (k < 0.01) return; o.position.set(x, y, z); o.rotation.set(0, flip ? Math.PI : 0, flip ? -tilt : tilt); o.scale.set(k * (1 + q * 0.4), k * (1 - q), k); o.updateMatrix(); bodies.setMatrixAt(used, o.matrix); dots.setMatrixAt(used++, o.matrix);
  }
  function burst(x, y, z, since, seed) {                                           // 톡 꺼지며 작은 알갱이만 남긴다
    const u = since / 11; if (u < 0 || u >= 1) return;
    for (let n = 0; n < 5; n++) { const a = (n / 5) * Math.PI * 2 + random(seed, 1), d = 0.16 + 0.3 * (1 - (1 - u) ** 2); o.position.set(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.7 - 0.25 * u * u, z + 0.1); o.rotation.set(0, 0, 0); o.scale.setScalar(tiny(1 - u)); o.updateMatrix(); if (dust < SPECKS) specks.setMatrixAt(dust++, o.matrix); }
  }
  const popAt = (i, n) => (i ? s.drop2 : s.drop) + (9 - n) * 4;                     // 위에서부터 1/4박마다 일곱 개
  // 직원 머리 위의 말풍선
  function over(f, i, j, from, to, extra = {}) { const p = teamAt(f, i); if (f > from - 5 && f < to + 1) say(p.x + (j ? SEAT : -SEAT) * p.k, (1.15 + (extra.up ?? 0)) * p.k, p.z + BACK * p.k, pop(f, from) * gone(f, to, 5) * p.k, { flip: j, q: jelly(f - from, 0.1) }); }
  const ghost = [0, 1].map(() => { const m = new THREE.Mesh(box(0.54, STEP * 7 - 0.04, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: CORAL, transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false })); scene.add(m); return m; });
  function placeTalk(f) {
    used = 0; dust = 0;
    for (const [j, d] of [[0, 0], [1, 1.5], [0, 3]]) over(f, 0, j, s.talk + d * BEAT, s.talk + (d < 3 ? d + 1.5 : 3.75) * BEAT);
    for (const [j, d] of [[1, 0.5], [0, 2]]) over(f, 1, j, s.talk + d * BEAT, s.talk + (d + 1.5) * BEAT);
    for (const i of [0, 1]) {                                                       // 탑: 1/4박마다 하나씩
      const p = teamAt(f, i), leave = i ? 0 : FAR_AWAY * exit(f, s.near + 1), live = f > s.wall - 6 && f < s.near + 1; ghost[i].visible = live && f > popAt(i, 3) - 2;
      if (!live) continue;
      const puff = 0.1 * (arc((f - s.swell + 5) / 14) + 1.4 * arc((f - s.swell2 + 5) / 14)), x = i ? SIDE : -SIDE, z = i ? p.z : leave, base = TOWER * SMALL;
      ghost[i].position.set(x, base + STEP * 6 * SMALL + 0.02, z - 0.1); ghost[i].scale.setScalar(SMALL); ghost[i].material.opacity = 0.12 * rise(f, popAt(i, 3) + 6, 8);
      for (let n = 0; n < 10; n++) {
        const at = s.wall + n * 4, y = base + STEP * n * SMALL * (1 + puff); if (f < at - 5) continue;
        const off = popAt(i, n), dead = n > 2 && f >= off;
        if (dead) burst(x, y, z, f - off, i * 10 + n); else say(x, y + 0.5 * fallTo(f, at, 5), z, SMALL * rise(f, at, 4) * (1 + puff) * (n > 2 ? 1 + 0.16 * rise(f, off, 3) : 1), { flip: n % 2, q: jelly(f - at, 0.12) + (n < 3 ? jelly(f - popAt(i, 3), 0.1) : 0) });
      }
    }
    { const p = teamAt(f, 0), u = move(f, s.shy, 7); if (f > s.open - 5 && f < s.shy + 6) say(p.x - SEAT * p.k, mix(1.15, 0.8, u) * p.k, p.z + BACK * p.k, pop(f, s.open + 4) * (1 - u) * p.k); }   // 쏙 들어간다
    [[0, 0, 1], [1, 1, 2], [0, 1, 2.5]].forEach(([i, j, d], n) => over(f, i, j, s.stand + d * BEAT, s.home - 6, { up: 0.2 }));
    if (f > s.say - 6 && f < s.flop + 26) {                                         // 나무늘보의 말풍선이 벽에 톡 맞고 떨어진다
      const go = clamp((f - s.say - 6) / (s.bump - s.say - 6)) ** 1.5, down = clamp((f - s.bump) / (s.flop - s.bump)), bye = gone(f, s.flop + 24, 8), hitX = 0.3;
      say(mix(-0.1, hitX, go) - 0.16 * down, mix(1.72, 0.95, go) * (1 - down ** 2) + 0.11 * down ** 2 + 0.1 * arc((f - s.flop) / 9), 0.55 + 0.25 * down, 1.05 * pop(f, s.say) * bye, { tilt: -0.1 * go + 0.35 * arc(down) + 0.12 * down, q: jelly(f - s.bump, 0.16) + jelly(f - s.flop, 0.2) });
    }
    o.scale.setScalar(1e-4); o.position.set(0, -5, 0); o.updateMatrix();
    for (let n = used; n < POOL; n++) { bodies.setMatrixAt(n, o.matrix); dots.setMatrixAt(n, o.matrix); } for (let n = dust; n < SPECKS; n++) specks.setMatrixAt(n, o.matrix);
    for (const m of [bodies, dots, specks]) m.instanceMatrix.needsUpdate = true;
  }

  // ── 메일 ── 이쪽으로 크게 돌아 바로 옆자리에
  const mail = new THREE.Group(), paper = plastic('#b9cbde', { roughness: 0.6, clearcoat: 0.1 }), flap = plastic('#7f9cba', { roughness: 0.6, clearcoat: 0.1 }); scene.add(mail);
  put(mail, box(0.4, 0.26, 0.03, 0.01), paper); const tri = new THREE.Shape(); tri.moveTo(-0.19, 0.12); tri.lineTo(0.19, 0.12); tri.lineTo(0, -0.03); tri.closePath();
  put(mail, new THREE.ExtrudeGeometry(tri, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 }), flap, 0, 0, 0.016);
  function placeMail(f) {
    mail.visible = f > s.mail - 5 && f < s.open - 2; if (!mail.visible) return;
    const u = clamp((f - s.fly) / (s.landed - s.fly)), a = u * u * (3 - 2 * u), swing = Math.sin(Math.PI * a), k = BIG * 0.85 * pop(f, s.mail) * gone(f, s.open - 2, 7);
    mail.position.set(mix(-SEAT, SEAT, a) * BIG + 0.1 * swing, mix(1.5, 0.62, a ** 2) + 0.95 * swing, 0.12 + 4.6 * swing); mail.rotation.set(-0.25 * swing, 0.7 * Math.sin(2 * Math.PI * a), -0.25 * Math.sin(2 * Math.PI * a)); squash(mail, jelly(f - s.landed, 0.16), k);
  }

  function update(frame) {
    const f = ((frame % N) + N) % N, here = f < N / 2 ? 1 - smooth((f - s.leave + 6) / 8) : rise(f, s.home + 2, 8), b = (f / BEAT) % 4;
    sloth.place({ beat: f / BEAT, energy: SWAY, scale: here, x: SLOTH_X, blink: smooth((b - 2.6) / 0.35) * (1 - smooth((b - 3.3) / 0.4)) * (Math.floor(f / BEAT / 4) % 2) });
    placeCamera(1 - (f < s.drop - 0.5 ? 0.06 * smooth((f - s.swell2) / (s.hush - s.swell2)) : 0));
    placeTeams(f); placeWalls(f); placeTalk(f); placeMail(f);
  }

  // ── 화면 글자 ── 탑의 값
  const tag = () => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:600 38px/1.2 "Pretendard";letter-spacing:-.02em;color:#d9482c;opacity:0'; document.body.append(el); return el; };
  const amount = [tag(), tag()], lens = new THREE.PerspectiveCamera(FOV, tl.width / tl.height, 1, 100), v = new THREE.Vector3();
  function pin(el, x, y, z, opacity) {
    lens.position.copy(camera.position); lens.quaternion.copy(camera.quaternion); lens.updateMatrixWorld(); v.set(x, y, z).project(lens);
    el.style.left = `${((v.x + 1) / 2) * tl.width}px`; el.style.top = `${((1 - v.y) / 2) * tl.height}px`; el.style.opacity = opacity;
  }
  let ready = false;
  function overlay(frame) {
    const f = ((frame % N) + N) % N; update(f);
    [0, 1].forEach((i) => {
      const less = f >= popAt(i, 3), n = less ? 3 : 10, shown = less ? rise(f, popAt(i, 3) + 5, 5) : rise(f, s.wall + 10 * 4, 6) * gone(f, popAt(i, 9), 3);
      amount[i].textContent = less ? '3분' : '10분'; pin(amount[i], i ? SIDE : -SIDE, TOWER * SMALL + STEP * n * SMALL + 0.06, 0, shown * gone(f, s.near - 5, 5));
    });
    if (ready) return; ready = true;
    const TOP = [84, -14], UNDER = [84, 96], ONE = [84, 0], pairs = [[1, 2], [4, 5], [7, 8], [9, 10], [14, 15], [16, 17], [18, 19], [20, 21], [22, 23]], PLACE = { 0: [94, 0], 11: [118, -10] };
    for (const [a, b] of pairs) { PLACE[a] = TOP; PLACE[b] = UNDER; }
    document.querySelectorAll('.caption').forEach((el, i) => {
      const [size, down] = PLACE[i] ?? ONE;
      el.style.fontSize = `${Math.round(size * TEXT)}px`; el.style.marginTop = '0'; el.style.top = `${look.captionTop + down * TEXT}px`;
      if (el.scrollWidth > tl.width * 0.85) throw new Error(`자막이 화면보다 넓어요: ${el.textContent}`);
    });
  }
  return { update, overlay };
}
