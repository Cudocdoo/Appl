// "백한 번째 망치질": 백 번을 쳐도 멀쩡하던 바위가 갈라지고, 그 안에서 앞선 백 번의 자국이 켜진다.
import * as THREE from 'three';

export const look = { targetY: 1.15, captionTop: 1240, shadowOpacity: 0.4, environment: 'studio', samples: 40 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const during = (f, [from, to]) => (f - from) / (to - from);

const ZOOM = 0.48;    // 화면을 넓게 잡아 여백을 살린다 (작을수록 물체가 작아진다)
const TOP = 1.72;      // 바위 윗면의 높이 (망치가 닿는 곳)
const MIDDLE = 0.7;    // 바위 가운데의 높이
const ORANGE = '#ff7a1a';

// ── 바위: 둥근 공을 여러 평면으로 깎아 만든다. 갈라질 자리를 미리 정해 두 쪽으로 나눈다 ──
const PLANES = [[0, 1, 0, TOP - MIDDLE], [0, -1, 0, MIDDLE]];
for (let i = 0; i < 26; i++) { // 골고루 흩어진 방향에서 깎는다
  const y = 1 - (2 * (i + 0.5)) / 26, a = i * 2.39996 + 0.5, r = Math.sqrt(1 - y * y);
  const n = [r * Math.cos(a), y, r * Math.sin(a)];
  PLANES.push([...n, Math.hypot(n[0] * 1.32, n[1] * 0.98, n[2] * 1.05) * mix(0.86, 1.02, random(i, 1))]);
}
function reach(x, y, z) {
  let sum = 0;
  for (const [a, b, c, d] of PLANES) { const k = (a * x + b * y + c * z) / d; if (k > 0) sum += k ** 26; }
  return sum ** (-1 / 26);
}
// 구름 같은 불규칙한 무늬. 격자점마다 정해 둔 값 사이를 부드럽게 잇는다.
const corner = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function cloud(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const ease = (t) => t * t * (3 - 2 * t);
  const u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const row = (b, c) => mix(corner(i, b, c), corner(i + 1, b, c), u);
  return 2 * mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w) - 1;
}
const rough = (x, y, z) =>
  0.03 * cloud(2.3 * x + 5, 2.3 * y, 2.3 * z) + 0.013 * cloud(6 * x, 6 * y + 3, 6 * z) + 0.006 * cloud(15 * x, 15 * y, 15 * z + 7);
// 갈라진 면의 울퉁불퉁함. 두 쪽이 같은 값을 쓰므로 붙이면 딱 맞는다.
const jag = (y, z) => 0.13 * cloud(1.7 * y, 1.7 * z, 3.5) + 0.04 * cloud(4.5 * y, 4.5 * z, 8.5) + 0.014 * cloud(13 * y, 13 * z, 1.5);

const AROUND = 220, HALF = 90, RINGS = 70;

function rockHalves() {
  const position = [], color = [];
  for (let i = 0; i <= 2 * HALF; i++)
    for (let j = 0; j <= AROUND; j++) {
      const phi = (i / (2 * HALF)) * Math.PI, a = ((j % AROUND) / AROUND) * 2 * Math.PI;
      const d = [Math.cos(phi), Math.sin(phi) * Math.cos(a), Math.sin(phi) * Math.sin(a)];
      if (i === HALF) d[0] = 0;
      let r = reach(...d);
      r *= 1 + rough(d[0] * r, d[1] * r, d[2] * r);
      const edge = reach(0, Math.cos(a), Math.sin(a));
      const near = 1 - smooth(Math.abs(phi - Math.PI / 2) / 0.6); // 갈라질 선 가까이만 함께 휘어진다
      position.push(d[0] * r + near * jag(edge * Math.cos(a), edge * Math.sin(a)), d[1] * r + MIDDLE, d[2] * r);
      const grain = 0.88 + 0.14 * random(i * 233 + (j % AROUND), 3) + 0.09 * cloud(4 * d[0], 4 * d[1], 4 * d[2]) + 0.07 * cloud(19 * d[0], 19 * d[1], 19 * d[2]);
      color.push(grain, grain, grain);
    }
  const width = AROUND + 1;
  const index = [];
  for (let i = 0; i < 2 * HALF; i++)
    for (let j = 0; j < AROUND; j++) {
      const p = i * width + j;
      index.push(p, p + width, p + 1, p + 1, p + width, p + width + 1);
    }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  whole.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  whole.setIndex(index);
  whole.computeVertexNormals();
  // 한 바퀴 돌아 만나는 이음매의 빛 방향을 같게 한다
  const n = whole.attributes.normal;
  for (let i = 0; i <= 2 * HALF; i++) {
    const p = i * width, q = p + AROUND;
    const v = new THREE.Vector3(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize();
    n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z);
  }
  const part = (from, count) => {
    const g = whole.clone();
    g.setIndex(index.slice(from, from + count));
    return g;
  };
  const cut = HALF * AROUND * 6;

  // 갈라진 안쪽 면
  const facePos = [], faceIndex = [];
  for (let i = 0; i <= RINGS; i++)
    for (let j = 0; j <= AROUND; j++) {
      const a = ((j % AROUND) / AROUND) * 2 * Math.PI, t = i / RINGS;
      const e = reach(0, Math.cos(a), Math.sin(a));
      const full = e * (1 + rough(0, e * Math.cos(a), e * Math.sin(a)));
      const y = t * Math.cos(a), z = t * Math.sin(a);
      facePos.push(jag(y * e, z * e), y * full + MIDDLE, z * full);
    }
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < AROUND; j++) {
      const p = i * width + j;
      faceIndex.push(p, p + width, p + 1, p + 1, p + width, p + width + 1);
    }
  const face = (flip) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(facePos, 3));
    g.setIndex(flip ? faceIndex.map((_, k) => faceIndex[k - (k % 3) + [0, 2, 1][k % 3]]) : faceIndex);
    g.computeVertexNormals();
    return g;
  };
  // x가 큰 쪽(오른쪽)이 앞의 절반이다
  return { right: part(0, cut), left: part(cut, cut), leftFace: face(false), rightFace: face(true) };
}

// 앞선 백 번의 자국. 한 번에 한 줄, 뒤로 갈수록 깊이 내려간다.
// 빨강 칸에는 줄의 모양, 초록 칸에는 켜지는 차례를 적어 둔다.
function traces() {
  const size = 1536;
  const paper = () => { const c = document.createElement('canvas'); c.width = c.height = size; const p = c.getContext('2d'); p.fillStyle = '#000'; p.fillRect(0, 0, size, size); return [c, p]; };
  const [canvas, pen] = paper();
  const toX = (z) => (z / 2.6 + 0.5) * size, toY = (y) => (1 - y / 2) * size;
  pen.lineCap = 'round';
  for (let i = 99; i >= 0; i--) {
    const side = 2 * ((i * 0.618034) % 1) - 1;
    const depth = mix(0.3, 1.72, (i / 99) ** 0.85) * mix(0.85, 1, random(i, 5));
    const at = (t) => {
      const y = TOP + 0.03 - t * depth;
      const wander = 0.045 * Math.sin(t * 9 + i) * t + 0.02 * Math.sin(t * 23 + 2 * i) * t;
      return [toX(side * (0.1 + 1.15 * (t * depth / 1.72) ** 0.6) + wander), toY(y)];
    };
    const STEPS = 60;
    for (let k = 0; k < STEPS; k++) {
      const order = (i / 100) * 0.86 + 0.13 * (k / STEPS) + 0.005;
      pen.strokeStyle = `rgb(255,${Math.round(order * 255)},0)`;
      pen.lineWidth = mix(6, 4.2, k / STEPS);
      pen.beginPath(); pen.moveTo(...at(k / STEPS)); pen.lineTo(...at((k + 1) / STEPS)); pen.stroke();
    }
  }
  const [haloCanvas, haloPen] = paper();
  haloPen.filter = 'blur(34px)';
  haloPen.drawImage(canvas, 0, 0);
  return [canvas, haloCanvas].map((c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; });
}

function createHammer() {
  const steel = new THREE.MeshPhysicalMaterial({ color: '#3b3d42', metalness: 0.75, roughness: 0.36 });
  const wood = new THREE.MeshPhysicalMaterial({ color: '#b9824f', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const arm = new THREE.Group(); // 손잡이 끝을 축으로 돈다
  const add = (geometry, material) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; arm.add(m); return m; };
  const headShape = [[0, -0.34], [0.17, -0.34], [0.2, -0.31], [0.2, -0.17], [0.165, -0.12], [0.165, 0.12], [0.2, 0.17], [0.2, 0.31], [0.17, 0.34], [0, 0.34]];
  const head = add(new THREE.LatheGeometry(headShape.map(([r, y]) => new THREE.Vector2(r, y)), 8).toNonIndexed(), steel);
  head.geometry.computeVertexNormals(); // 여덟 모로 깎인 쇠머리
  head.rotation.y = Math.PI / 8;
  head.position.x = -REACH;
  const grip = [[0, -0.24], [0.05, -0.24], [0.056, 0.1], [0.05, 0.7], [0.058, 1.4], [0.075, 1.95], [0.085, 2.12], [0.075, 2.16], [0, 2.17]];
  const stick = add(new THREE.LatheGeometry(new THREE.SplineCurve(grip.slice(1, -1).map(([r, y]) => new THREE.Vector2(r, y))).getPoints(60), 32), wood);
  stick.position.x = -REACH;
  stick.rotation.z = -Math.PI / 2;
  const cap = add(new THREE.SphereGeometry(0.075, 24, 16), wood);
  cap.position.x = -REACH + 2.15; cap.scale.x = 0.5;
  return arm;
}
const REACH = 2.1; // 손잡이의 길이
const HIGH = 0.98; // 가장 높이 든 각도(라디안)
const FALL = 8;    // 내려치는 데 걸리는 프레임

export function createScene({ scene, camera, tl }) {
  const s = tl.story;
  const N = tl.totalFrames;

  const stone = new THREE.MeshPhysicalMaterial({ color: tl.object.color, vertexColors: true, roughness: 0.88 });
  const [lines, halo] = traces();
  const lit = { lines: { value: lines }, halo: { value: halo }, lit: { value: 0 }, glow: { value: 0 }, orange: { value: new THREE.Color(ORANGE) } };
  const inside = new THREE.MeshPhysicalMaterial({ color: '#d3d1cc', roughness: 0.9 });
  inside.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, lit);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = vec2(position.z / 2.6 + .5, position.y / 2.);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSpot; uniform sampler2D lines, halo; uniform float lit, glow; uniform vec3 orange;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 trace = texture2D(lines, vSpot);
        float turn = trace.g / max(trace.r, .01);
        float on = trace.r * smoothstep(turn - .004, turn + .012, lit);
        float warm = texture2D(halo, vSpot).r * glow;
        diffuseColor.rgb = mix(diffuseColor.rgb, orange, clamp(on + warm * .6, 0., 1.));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += orange * (on * (.35 + .35 * glow) + warm * .22);`);
  };

  const g = rockHalves();
  const rock = new THREE.Group();
  scene.add(rock);
  const sides = [['left', -1], ['right', 1]].map(([name, side]) => {
    const group = new THREE.Group();
    const center = side * 0.5; // 이 점을 축으로 돌아선다
    for (const [geometry, material] of [[g[name], stone], [g[`${name}Face`], inside]]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.x = -center;
      group.add(mesh);
    }
    rock.add(group);
    return { group, side, center, name };
  });

  const hammer = createHammer();
  scene.add(hammer);

  // ── 돌 부스러기: 망치가 닿을 때마다 조금, 갈라질 때 많이 ──
  const chips = [];
  const burst = (frame, count, power) => { for (let i = 0; i < count; i++) chips.push({ frame, power, id: chips.length }); };
  s.blows.forEach((b) => burst(b.frame, 9, 0.8));
  s.bob.forEach((b) => burst(b, 6, 0.45)); // 아무 일 없는 듯해도 가루는 흘러내린다
  burst(s.crack, 70, 1.25);
  const dust = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#a19f9b', roughness: 1 }), chips.length);
  dust.castShadow = true;
  dust.frustumCulled = false;
  scene.add(dust);

  const hits = [...s.blows.map((b) => b.frame), s.crack];
  const LAST = s.blows.at(-1).frame;
  // 망치의 각도. 0이면 바위에 닿은 것이다.
  function swing(f) {
    if (f >= s.crack) return mix(0.12 * (1 - Math.exp(-(f - s.crack) / 5)), HIGH, smooth(during(f, s.leave)));
    if (f >= s.crack - FALL) return HIGH * (1 - ((f - s.crack + FALL) / FALL) ** 2.2);
    if (f >= LAST) { // 튕겨 오른 채 멈췄다가, 천천히 다시 올라간다
      const rest = 0.3 * (1 - Math.exp(-(f - LAST) / 4));
      const nod = s.bob.reduce((sum, b) => sum + 0.13 * Math.exp(-(((f - b) / 3) ** 2)), 0); // 박자마다 까딱
      return mix(rest - nod, HIGH, smooth(during(f, s.raise)));
    }
    const next = hits.find((h) => h > f);
    const from = hits.filter((h) => h <= f).at(-1);
    if (from === undefined) return f < next - FALL ? HIGH : HIGH * (1 - ((f - next + FALL) / FALL) ** 2.2);
    const gap = next - from;
    const high = HIGH * Math.min(1, gap / 16) ** 0.65;
    const fall = Math.min(FALL, gap * 0.45);
    if (f > next - fall) return high * (1 - ((f - next + fall) / fall) ** 2.2);
    return high * (1 - (1 - (f - from) / (gap - fall)) ** 2.3);
  }

  const matrix = new THREE.Matrix4(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), size = new THREE.Vector3();

  // 공용 조명은 가운데 좁은 범위에만 그림자를 만든다. 넓게 잡은 이 화면에 맞춰 범위를 넓힌다.
  let sun;
  function widenShadow() {
    sun = scene.children.find((o) => o.isDirectionalLight);
    Object.assign(sun.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
  }

  // 박자에 "닿도록" 거꾸로 계산해 미리 뛰어오른다. 위로 뜬 높이와, 닿은 뒤의 흔들림을 돌려준다.
  const HOP = 10; // 떠 있는 프레임 수
  function hopAt(f, name) {
    let up = 0, shake = 0;
    for (const { frame: land, who, height } of s.hops) {
      if (who !== name && who !== 'both') continue;
      const air = Math.min(HOP + 8 * (height > 0.5), 16);
      const p = (f - land + air) / air;
      if (p > 0 && p < 1) up = Math.max(up, height * 4 * p * (1 - p));
      if (f >= land && f < land + 14) shake += height * 0.16 * Math.exp((land - f) / 3.5) * Math.sin((f - land) * 0.9);
    }
    return { up, shake };
  }
  const beatGlow = (f) => { const b = s.pulse.filter((x) => x <= f).at(-1); return b === undefined ? 0 : 0.6 * Math.exp((b - f) / 6); };
  // 앞 단계에서 다음 단계로 박자마다 한 칸씩 켜진다
  const lightAt = (f) => s.light.reduce((sum, b) => sum + smooth((f - b + 3) / 6), 0) / s.light.length;

  function update(frame) {
    if (!sun) widenShadow();
    const f = ((frame % N) + N) % N;

    // 망치
    const away = f < s.crack ? 0 : smooth(during(f, s.leave)) * (1 - smooth(during(f, s.ready)));
    hammer.position.set(REACH + 1.6 * away, TOP + 0.34 + 12.5 * away, 0);
    hammer.rotation.z = -swing(f);

    // 바위
    const fresh = f >= s.part[1]; // 다 물러난 뒤에는 새 바위가 된다
    const split = f >= s.crack && !fresh;
    const t = f - s.crack;
    const snap = split ? 0.09 * (1 - Math.exp(-t / 1.2)) : 0;           // 쩍: 순간적으로 벌어지고
    const open = split ? smooth(during(f, s.open)) : 0;                 // 천천히 돌아서며 속을 보여준다
    const part = split ? clamp(during(f, s.part)) ** 2.2 : 0;           // 좌우로 물러난다
    for (const { group, side, center, name } of sides) {
      const { up, shake } = split ? hopAt(f, name) : { up: 0, shake: 0 };
      group.position.x = center + side * (snap + 0.78 * open + 7.8 * part);
      group.position.z = -0.1 * open;
      group.rotation.y = side * 1.12 * open;
      group.rotation.z = split ? -side * 0.05 * Math.exp(-t / 9) * Math.sin(t * 0.45) + side * shake : 0;
      group.position.y = Math.abs(group.rotation.z) * 0.5 + up - 0.045; // 바닥에 살짝 묻어 떠 보이지 않게 한다
    }
    const lastHit = hits.filter((h) => h <= f).at(-1);
    rock.position.y = lastHit !== undefined && !split && !fresh ? -0.018 * Math.exp(-(f - lastHit) / 2) : 0;
    if (fresh) {
      const left = s.drop - f, T = s.drop - s.part[1];
      rock.position.y = left > 0 ? 14 * (1 - (1 - left / T) ** 2) : 0.05 * Math.abs(Math.sin((f - s.drop) * 0.6)) * Math.exp((s.drop - f) / 2.6);
    }
    lit.lit.value = split ? lightAt(f) : 0;
    lit.glow.value = split ? smooth(during(f, s.glow)) * (0.8 + beatGlow(f)) : 0;

    // 부스러기
    chips.forEach(({ frame: start, power, id }, i) => {
      const age = f - start, life = 26 + 16 * random(id, 11);
      if (age <= 0 || age > life) return dust.setMatrixAt(i, hidden);
      const a = random(id, 12) * 2 * Math.PI, v = power * mix(0.02, 0.085, random(id, 13));
      const up = power * mix(0.05, 0.16, random(id, 14));
      const out = 0.16;
      pos.set((out + v * age) * Math.cos(a), TOP + up * age - 0.0085 * age * age, (out + v * age) * Math.sin(a) + 0.1);
      const onTop = Math.hypot(pos.x / 1.05, pos.z / 0.85) < 1 && !split;
      pos.y = Math.max(pos.y, onTop ? TOP : 0.02);
      const r = mix(0.012, 0.038, random(id, 15) ** 2) * power * (1 - smooth((age - life + 8) / 8));
      dust.setMatrixAt(i, matrix.compose(pos, quat.setFromEuler(euler.set(age * 0.3, age * 0.2 + id, 0)), size.set(r, r * 0.7, r)));
    });
    dust.instanceMatrix.needsUpdate = true;

    // 아무 일도 없는 바위를 들여다보듯 다가갔다가, 갈라질 때 물러난다
    camera.zoom = ZOOM * (1 + 0.13 * smooth(during(f, s.closer)) * (1 - smooth((f - s.crack) / 24)));
  }

  const counter = document.createElement('div');
  counter.className = 'counter';
  Object.assign(counter.style, { left: '375px', top: '838px', fontSize: '38px' });
  document.body.append(counter);
  function overlay(frame) {
    const f = ((frame % N) + N) % N;
    const done = f >= s.crack;
    const count = done ? 101 : s.blows.filter((b) => b.frame <= f).at(-1)?.count ?? 0;
    counter.textContent = count || '';
    counter.style.color = done ? ORANGE : '#1d1d1f';
    counter.style.opacity = count ? (done ? 1 : 0.5) * (1 - smooth((f - s.crack - 20) / 10)) : 0;
    counter.style.transform = `translate(-50%,-50%) scale(${done ? 1 + 0.25 * Math.exp((s.crack - f) / 5) : 1})`;
  }
  return { update, overlay };
}
