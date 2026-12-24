// 투명 페트병 무리. 병 하나는 몸통, 물, 라벨, 뚜껑, 물방울을 조립한 것이고,
// 같은 동작을 하는 병은 도장 찍듯 한 번에 그린다(인스턴싱). 바닥이 높이 0, 전체 높이 약 2.6.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
const CENTER = 1.25;     // 기울일 때 도는 중심
const SHOULDER = 2.2;    // 여기까지 눌리고, 입구는 모양을 지킨다
const LABEL = { from: 0.92, to: 1.62, r: 0.487 };
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

const PROFILE = [[0, 0.09], [0.2, 0.06], [0.3, 0.0], [0.41, 0.03], [0.465, 0.13], [0.47, 0.3], [0.47, 0.74], [0.445, 0.81],
  [0.47, 0.88], [0.47, 1.66], [0.445, 1.73], [0.465, 1.8], [0.43, 1.94], [0.33, 2.1], [0.21, 2.23], [0.17, 2.3], [0.165, 2.36]];

// 원통형 단면을 한 바퀴 돌린다. 이음매는 카메라 반대편에 둔다.
function lathe(points, segments = 56) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments, Math.PI);
}
const along = (points, n) => new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n).map((p) => [Math.max(0, p.x), p.y]);

function labelTexture(color) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 256 });
  const c = canvas.getContext('2d');
  c.fillStyle = color; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = 'rgba(255,255,255,.92)';
  c.beginPath(); c.moveTo(0, 256);
  for (let x = 0; x <= 1024; x += 8) c.lineTo(x, 188 + 16 * Math.sin((x / 1024) * TAU * 4));
  c.lineTo(1024, 256); c.fill();
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(128 + i * 256, 92, 40, 0, TAU); c.fill(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// fine: 가까이서 볼 병이면 true. 무리는 작게 보이므로 면을 줄여 빨리 그린다.
export function createBottles({ parent, count, color, fine = true }) {
  const ROWS = fine ? 72 : 30;
  const DROPS = fine ? 56 : 9;
  // 진짜 유리처럼 빛을 꺾으면 너무 느리다. 대신 가장자리일수록 진하고 반사광만 또렷한 막으로 흉내 낸다.
  const film = (side) => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#4fa79b', roughness: 0.1, transparent: true, depthWrite: false, side });
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.8);
        float shine = clamp(dot(totalSpecular, vec3(.33)) * ${side === THREE.BackSide ? '.25' : '.8'}, 0., 1.);
        float cover = clamp(mix(.07, .72, edge), 0., 1.);
        diffuseColor.a = clamp(cover + shine, 0., 1.);
        outgoingLight = (diffuseColor.rgb * cover + vec3(1.) * shine) / max(diffuseColor.a, .001);
        #include <opaque_fragment>`);
    };
    return m;
  };
  // 물: 수평면보다 위쪽은 그리지 않는다. 안쪽 벽이 보이는 곳은 수면처럼 밝게 칠한다.
  const water = {
    level: { value: -9 }, slope: { value: new THREE.Vector2() },
    tint: { value: new THREE.Color() }, top: { value: new THREE.Color() },
  };
  const liquid = (side) => new THREE.ShaderMaterial({
    uniforms: water, side, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW, vC, vN, vV;
      void main(){ mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.);
        vW = w.xyz; vC = m[3].xyz; vN = normalize(mat3(m) * normal); vV = cameraPosition - w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float level; uniform vec2 slope; uniform vec3 tint, top; varying vec3 vW, vC, vN, vV;
      void main(){ if (vW.y > level + dot(slope, vW.xz - vC.xz)) discard;
        float edge = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.);
        gl_FragColor = gl_FrontFacing ? vec4(mix(tint, tint * .62, edge), .8) : vec4(top, .9); }`,
  });

  const group = new THREE.Group();
  parent.add(group);
  const stamp = (geometry, material, n, order, shadow) => {
    const mesh = new THREE.InstancedMesh(geometry, material, n);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.castShadow = shadow;
    group.add(mesh);
    return mesh;
  };

  const shell = lathe(along(PROFILE, ROWS), fine ? 56 : 20);
  const inner = lathe(along(PROFILE, fine ? 48 : 14).map(([r, y]) => [r * 0.93, y + 0.03]), fine ? 56 : 14);
  const mouth = [[0.205, 2.36], [0.205, 2.4], [0.165, 2.41], [0.165, 2.58], [0.145, 2.58], [0.145, 2.4]];
  const neck = lathe(mouth, fine ? 40 : 10);
  const label = new THREE.PlaneGeometry(1, 1, fine ? 72 : 28, fine ? 4 : 1);
  const lid = new THREE.LatheGeometry([[0, 0.2], [0.17, 0.2], [0.195, 0.185], [0.2, 0.16], [0.205, 0], [0.18, 0], [0.18, 0.15], [0, 0.15]].map(([r, y]) => new THREE.Vector2(r, y)), fine ? 96 : 16);
  if (fine) { // 뚜껑 옆면의 잔주름
    const p = lid.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      if (r > 0.19 && p.getY(i) < 0.18) { const k = 1 + 0.03 * Math.cos(32 * Math.atan2(p.getZ(i), p.getX(i))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    }
    lid.computeVertexNormals();
  }
  const inBody = [
    stamp(inner, liquid(THREE.BackSide), count, 3, false), stamp(inner, liquid(THREE.FrontSide), count, 4, false),
    stamp(shell, film(THREE.BackSide), count, 2, true), stamp(shell, film(THREE.FrontSide), count, 6, false),
    stamp(neck, film(THREE.DoubleSide), count, 5, false),
  ];
  const throat = inBody.pop(); // 입구는 눌리지 않고 몸통 윗면을 따라 내려간다
  const wrap = stamp(label, new THREE.MeshStandardMaterial({ map: labelTexture(color), roughness: 0.4, side: THREE.DoubleSide }), count, 0, true);
  const caps = stamp(lid, new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.4, clearcoat: 0.4 }), count, 0, true);
  const drops = stamp(new THREE.SphereGeometry(1, fine ? 14 : 6, fine ? 10 : 4), new THREE.MeshStandardMaterial({ roughness: 0.12 }), count * DROPS * 2, 0, fine);

  const juice = new THREE.Color('#ffb21f'), juiceTop = new THREE.Color('#ffd169');
  const clear = new THREE.Color('#7cc9ee'), clearTop = new THREE.Color('#c4ebfb');
  for (let i = 0; i < count * DROPS * 2; i++) drops.setColorAt(i, i % (DROPS * 2) < DROPS ? juice : clear);

  // ── 몸통 눌림: 아코디언처럼 접힌다 ──
  const rest = shell.attributes.position.array.slice();
  let pressed = null;
  const topAt = (c) => SHOULDER * (1 - 0.58 * c) - SHOULDER;
  function press(c) {
    if (c === pressed) return;
    pressed = c;
    const p = shell.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]];
      const r = Math.hypot(x, z), a = Math.atan2(z, x);
      const soft = smooth(y / 0.25) * smooth((SHOULDER - y) / 0.45);
      const fold = 1 + Math.max(0, c) * soft * (0.1 + 0.13 * Math.sin(y * 13 + 1.1 * Math.sin(2 * a + y * 2)) + 0.05 * Math.sin(3 * a + 5 * y));
      const ny = y < SHOULDER ? y * (1 - 0.58 * c) : y + topAt(c);
      p.setXYZ(i, r * fold * Math.cos(a) + 0.05 * Math.max(0, c) * soft * Math.sin(y * 4), ny, r * fold * Math.sin(a));
    }
    p.needsUpdate = true;
    shell.computeVertexNormals();
    // 한 바퀴 돌아 만나는 양 끝의 방향을 같게 맞춘다
    const n = shell.attributes.normal, rows = ROWS + 1, last = n.count - rows;
    for (let j = 0; j < rows; j++) {
      const v = [0, 1, 2].map((k) => n.array[j * 3 + k] + n.array[(last + j) * 3 + k]);
      const l = Math.hypot(...v) || 1;
      n.setXYZ(j, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(last + j, v[0] / l, v[1] / l, v[2] / l);
    }
  }

  // ── 라벨: 붙어 있던 띠가 앞쪽 한 점에서 풀려 오른쪽으로 펴진다 ──
  function unroll(peel, curl) {
    const p = label.attributes.position, uv = label.attributes.uv;
    const left = (1 - peel) * TAU;
    for (let i = 0; i < p.count; i++) {
      const a = uv.getX(i) * TAU;
      const y = LABEL.from + (LABEL.to - LABEL.from) * uv.getY(i);
      if (a <= left) { const t = a - left; p.setXYZ(i, LABEL.r * Math.sin(t), y, LABEL.r * Math.cos(t)); }
      else { const s = (a - left) * LABEL.r; p.setXYZ(i, curl * Math.sin(s / curl), y, LABEL.r + curl * (1 - Math.cos(s / curl))); }
    }
    p.needsUpdate = true;
    label.computeVertexNormals();
  }

  const M = () => new THREE.Matrix4();
  const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const one = V(1, 1, 1);
  const NONE = M().makeScale(0, 0, 0);

  const tip = (p, inside, outside) => smooth((p - inside) / 0.24) * (1 - smooth((p - outside) / 0.24));
  // 기울기와 들림. a = 비우기, b = 헹구기의 진행(0~1)
  function lean(f, at, len) {
    const a = (f - at[0] + len * 0.12) / len, b = (f - at[1]) / len;
    const t = a < 1 ? tip(a, 0.02, 0.76) : 0;
    const u = b > 0 && b < 1 ? tip(b, 0.46, 0.76) : 0;
    const shake = b > 0 && b < 0.55 ? Math.sin(Math.PI * b / 0.55) * Math.sin(b * 5 * TAU / 1.1) : 0;
    return { tilt: 2.15 * (t + u) + 0.42 * shake, lift: 1.15 * (t + u) + 0.35 * Math.abs(shake), a, b, shake };
  }

  // f: 지금, at: 다섯 동작이 시작하는 프레임, len: 동작 하나의 길이, places: 병마다의 자리(없으면 숨김)
  function update({ f, at, len, places, flyAway = 0 }) {
    const { tilt, lift, a, b, shake } = lean(f, at, len);

    // 4) 누르기: 살짝 늘어났다가 박자에 맞춰 콱
    const k = f - at[3];
    const crush = k < -6 ? 0 : k < 0 ? -0.09 * smooth((k + 6) / 5) : smooth((k + 0.6) / 2.6) * (1 + 0.1 * Math.sin(k * 0.9) * Math.exp(-k / 4));
    press(crush);

    // 5) 닫기: 뚜껑이 뛰어올라 박자에 맞춰 닿고, 돌며 잠긴다
    const shut = f - at[4];
    const off = smooth((f - at[0] + 3) / (len * 0.2 + 3)) * (1 - smooth((shut + 9) / 9));
    const nod = shut > 0 ? 0.05 * Math.sin(shut * 0.9) * Math.exp(-shut / 4) : 0;

    const body = M().compose(V(0, CENTER + lift, 0), Q(0, 0, tilt), V(1, 1 - nod, 1)).multiply(M().makeTranslation(0, -CENTER, 0));
    const neckAt = body.clone().multiply(M().makeTranslation(0, topAt(crush), 0));
    const capOn = V(0, 2.42 + topAt(crush), 0).applyMatrix4(body);
    const spin = off > 0 && off < 1 ? off * 7 : shut > 0 ? 2.5 * smooth(shut / 7) * TAU : 0;
    const cap = M().compose(
      capOn.lerp(V(0.86, 0, 0.42), off).add(V(0, 1.1 * Math.sin(Math.PI * off), 0)),
      Q(0, spin, off < 1 ? tilt * (1 - off) + 2 * Math.PI * smooth(off) : 0), one);

    // 3) 떼기
    const p = (f - at[2] + 2) / len;
    const peel = smooth(p / 0.6);
    const gone = clamp((p - 0.5) / 0.5);
    unroll(peel, 1.5 - 1.1 * smooth(gone));
    const strip = p >= 1 ? null : M().compose(
      V((0.4 + 5 * flyAway) * gone * gone * (1 + gone), (2.4 - 1.6 * flyAway) * gone * gone, 0.6 * gone),
      Q(0, 0, (0.9 - 0.6 * flyAway) * gone), one.clone().multiplyScalar(flyAway ? 1 : 1 - smooth((gone - 0.4) / 0.6))).multiply(body);

    // 1), 2) 물의 높이
    const washing = b > 0;
    const amount = washing ? 0.62 * smooth(b / 0.16) * (1 - smooth((b - 0.6) / 0.24)) : 0.62 * (1 - smooth((a - 0.22) / 0.5));
    const low = CENTER + lift + Math.min(-CENTER * Math.cos(tilt), 1.35 * Math.cos(tilt)) - 0.3 * Math.abs(Math.sin(tilt));
    const base = new THREE.Vector3(), size = new THREE.Vector3();
    (places.find(Boolean) ?? NONE).decompose(base, new THREE.Quaternion(), size);
    group.updateWorldMatrix(true, false);
    const world = group.matrixWorld.elements[5];
    water.level.value = amount > 0.004 ? group.matrixWorld.elements[13] + world * (base.y + size.y * (low + amount)) : -99;
    water.slope.value.set(washing ? 0.5 * shake : 0, washing ? 0.25 * Math.cos(b * 28) * Math.abs(shake) : 0);
    water.tint.value.copy(washing ? clear : juice);
    water.top.value.copy(washing ? clearTop : juiceTop);

    // 물방울: 입구에서 태어나 포물선으로 떨어진다
    const falling = [];
    for (let i = 0; i < DROPS * 2; i++) {
      const second = i >= DROPS;
      const n = (i % DROPS) / DROPS;
      const born = second ? at[1] + len * (0.58 + 0.24 * n) : at[0] + len * (0.12 + 0.48 * n);
      const t = f - born;
      if (t < 0 || t > 26) { falling.push(null); continue; }
      const from = lean(born, at, len);
      const hole = V(0, 2.55, 0).applyMatrix4(M().compose(V(0, CENTER + from.lift, 0), Q(0, 0, from.tilt), one).multiply(M().makeTranslation(0, -CENTER, 0)));
      const y = hole.y - 0.03 * t - 0.011 * t * t;
      const r = (fine ? 0.07 + 0.012 * random(i, 1) : 0.1) * smooth(t / 1.5) * smooth((y + 0.02) / 0.12);
      if (r <= 0) { falling.push(null); continue; }
      const long = 1.25 + 0.09 * t;
      falling.push(M().compose(V(hole.x - (0.03 + 0.004 * random(i, 2)) * t, y, (random(i, 3) - 0.5) * 0.02 * t), Q(0, 0, 0), V(r, r * long, r)));
    }

    const m = M();
    places.forEach((place, i) => {
      for (const mesh of inBody) mesh.setMatrixAt(i, place ? m.multiplyMatrices(place, body) : NONE);
      throat.setMatrixAt(i, place ? m.multiplyMatrices(place, neckAt) : NONE);
      wrap.setMatrixAt(i, place && strip ? m.multiplyMatrices(place, strip) : NONE);
      caps.setMatrixAt(i, place ? m.multiplyMatrices(place, cap) : NONE);
      falling.forEach((d, j) => drops.setMatrixAt(i * DROPS * 2 + j, place && d ? m.multiplyMatrices(place, d) : NONE));
    });
    // 안 보이는 부품은 아예 그리지 않는다
    inBody[0].visible = inBody[1].visible = amount > 0.004;
    wrap.visible = Boolean(strip);
    drops.visible = falling.some(Boolean);
    for (const mesh of [...inBody, throat, wrap, caps, drops]) mesh.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}
