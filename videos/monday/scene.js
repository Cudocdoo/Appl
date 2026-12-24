// "월요일": 딱딱한 회색 바닥이 물렁해지고, 튈 때마다 색이 번져 세상이 주황이 된다.
import * as THREE from 'three';
import { ballAt } from '/web/motion.js';
import { createClock } from '/web/clock.js';

export const look = { targetY: 0.62, captionTop: 1215, floor: false, environment: 'studio', samples: 40 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const bell = (x, width) => Math.exp(-((x / width) ** 2));

const GRAY = '#c3c3c8';
const COLORS = ['#cfc3bb', '#dcbca4', '#e9b288', '#f4a568', '#fc9644', '#ff8423'];

export function createScene({ scene, camera, tl }) {
  const s = tl.story;
  const N = tl.totalFrames;
  const launch = tl.hops.at(-1).start;
  const firstHop = tl.hops.find((h) => h.isJump).start;

  // ── 배경: 물체가 닿은 곳에서 색이 원으로 번지는 큰 종이 ──
  // 바닥과 벽의 구분이 없어 무한한 공간처럼 보인다.
  const uniforms = {
    base: { value: new THREE.Color(GRAY) },
    colors: { value: COLORS.map((c) => new THREE.Color(c)) },
    radii: { value: COLORS.map(() => 0) },
    iris: { value: 9 },
    origin: { value: new THREE.Vector2(0.5, 0.44) },
    aspect: { value: tl.width / tl.height },
  };
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `
      uniform vec3 base; uniform vec3 colors[${COLORS.length}]; uniform float radii[${COLORS.length}];
      uniform float iris, aspect; uniform vec2 origin; varying vec2 vUv;
      // 작을 때는 바닥에 누운 납작한 타원, 커지면 화면을 채우는 원
      float inside(float r) {
        vec2 d = (vUv - origin) * vec2(aspect, 1.);
        d.y *= mix(3.6, 1., smoothstep(.1, .9, r));
        return 1. - smoothstep(r - .004, r + .004, length(d));
      }
      void main() {
        vec3 c = base;
        for (int i = 0; i < ${COLORS.length}; i++) if (radii[i] > 0.) c = mix(c, colors[i], inside(radii[i]));
        if (iris < 5.) c = mix(base, c, iris > 0. ? inside(iris) : 0.);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  paper.frustumCulled = false;
  paper.renderOrder = -10;
  scene.background = null;
  scene.add(paper);

  // ── 물렁한 바닥: 평평할 때는 보이지 않고, 휜 곳만 밝고 어두워진다 ──
  const SIZE = 9, CELLS = 110;
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const distance = Float32Array.from({ length: position.count }, (_, i) => Math.hypot(position.getX(i), position.getZ(i)));
  const shading = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    vertexShader: 'varying vec3 vN; void main(){ vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vN;
      void main(){ vec3 l = normalize(vec3(-.55, .75, -.45)); float d = dot(normalize(vN), l) - l.y;
        gl_FragColor = vec4(vec3(clamp(1. + 1.5 * d, .3, 1.5)), 1.); }`,
  }));
  shading.renderOrder = 1;
  const shadowPaint = new THREE.ShadowMaterial({ opacity: 0.5 });
  const shadow = new THREE.Mesh(geometry, shadowPaint);
  shadow.receiveShadow = true;
  shadow.renderOrder = 2;
  shading.frustumCulled = shadow.frustumCulled = false;
  scene.add(shading, shadow);

  const { clock, hourHand, minuteHand, hammer, materials, center } = createClock();
  const spinner = new THREE.Group();
  spinner.position.y = center;
  clock.position.y = -center;
  spinner.add(clock);
  const body = new THREE.Group().add(spinner);
  body.rotation.y = -0.32; // 옆면이 살짝 보이게
  scene.add(body);

  // 바닥이 얼마나 물렁한가 (0 = 콘크리트, 1 = 트램펄린)
  const softness = (f) => {
    if (f < firstHop) return 0;
    let soft = 0.45 * smooth((f - firstHop) / 14);
    s.waves.forEach((w, i) => { soft = mix(soft, mix(0.55, 1, i / (s.waves.length - 1)), smooth((f - w + 3) / 4)); });
    return soft * (1 - smooth((f - launch - 12) / 24));
  };

  // 물체 밑 바닥의 깊이와, 퍼져 나가는 물결
  function floorAt(f) {
    let press = 0;
    const ripples = [];
    for (const hit of tl.hits) {
      const d = f - hit.frame;
      if (d < -4 || d > 60) continue;
      const depth = 0.62 * hit.strength * softness(hit.frame + 1);
      press += depth * bell(d, d < 0 ? 0.9 : 3);
      if (d > 0) ripples.push({ depth, d });
    }
    const loading = clamp((f - (launch - 20)) / 20);
    const charge = f <= launch ? smooth(loading) : bell(f - launch, 1.8);
    if (f > launch - 20) press += 0.42 * charge;
    if (f > launch) ripples.push({ depth: 0.42, d: f - launch });
    return { press, ripples };
  }

  function bendFloor({ press, ripples }) {
    const WIDTH = 0.95;
    for (let i = 0; i < position.count; i++) {
      const r = distance[i];
      let y = -press * bell(r, WIDTH);
      let slope = (press * bell(r, WIDTH) * 2 * r) / WIDTH ** 2;
      for (const { depth, d } of ripples) {
        const front = 0.16 * d;
        const amp = 0.3 * depth * Math.exp(-d / 11) * clamp(d / 3);
        const env = bell(r - front, 0.6);
        const phase = 6 * (r - front);
        y += amp * env * Math.cos(phase);
        slope += amp * env * (-6 * Math.sin(phase) - (2 * (r - front)) / 0.36 * Math.cos(phase));
      }
      position.setY(i, y);
      const k = r > 1e-4 ? -slope / r : 0;
      normal.setXYZ(i, k * position.getX(i), 1, k * position.getZ(i));
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }

  const tone = {
    shell: [new THREE.Color(tl.object.color), new THREE.Color('#fff3e2')],
    bell: [new THREE.Color('#77777d'), new THREE.Color('#fffaf2')],
    face: [new THREE.Color('#dcdce0'), new THREE.Color('#ffffff')],
  };
  const ringing = (f, [from, to]) => (f > from && f < to ? clamp((f - from) / 3) * clamp((to - f) / 3) : 0);
  const worldColor = new THREE.Color();

  function update(frame) {
    const f = ((frame % N) + N) % N;
    const b = ballAt(f, tl);
    const soft = softness(f);
    const floor = floorAt(f);
    bendFloor(floor);

    // 색의 물결과, 마지막에 닫히는 홍채
    s.waves.forEach((w, i) => { uniforms.radii.value[i] = f >= w ? 1.5 * (1 - (1 - clamp((f - w) / 30)) ** 2) : 0; });
    const drain = (f - s.drain[0]) / (s.drain[1] - s.drain[0]);
    uniforms.iris.value = drain <= 0 ? 9 : 1.25 * (1 - smooth(drain));

    // 시계의 자리와 자세
    const ring = Math.max(ringing(f, s.alarm), 0.8 * ringing(f, s.happyRing));
    const squash = 1 - (1 - b.scaleY) * mix(0.12, 0.8, soft);
    body.position.set(0.012 * ring * Math.sin(f * 2.9), b.height - floor.press, 0);
    body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    const thud = f - tl.hits[0].frame; // 첫 "쿵" 뒤의 짧은 흔들림
    let tilt = b.angle + 0.05 * ring * Math.sin(f * 2.3);
    if (thud > 0 && thud < 30) tilt += 0.09 * Math.sin(thud * 0.75) * Math.exp(-thud / 6);
    tilt -= 2 * Math.PI * smooth((f - s.spin[0]) / (s.spin[1] - s.spin[0])) * (f < s.spin[1] ? 1 : 0);
    tl.hops.forEach((hop, i) => {
      if (hop.isJump || hop.start === s.spin[0] || f < hop.start || f > hop.end) return;
      tilt += (i % 2 ? 1 : -1) * 0.32 * hop.strength * Math.sin((Math.PI * (f - hop.start)) / (hop.end - hop.start));
    });
    spinner.rotation.z = tilt;

    // 6시 59분 → 알람과 함께 7시. 마지막 점프에서 거꾸로 돌아 다시 6시 59분
    const seven = smooth((f - s.alarm[0] + 4) / 4);
    const rewind = smooth((f - launch) / (N - launch));
    minuteHand.rotation.z = (Math.PI / 30) * (1 - seven) + rewind * (2 * Math.PI + Math.PI / 30);
    hourHand.rotation.z = (5 * Math.PI) / 6;
    hammer.rotation.z = 0.5 * ring * Math.sin(f * 4.1);

    // 세상이 물들수록 시계는 밝은 크림색으로 돌아온다
    const warm = s.waves.reduce((sum, w) => sum + smooth((f - w) / 12), 0) / s.waves.length;
    const alive = warm * (1 - smooth(drain));
    for (const part of ['shell', 'bell', 'face']) materials[part].color.lerpColors(tone[part][0], tone[part][1], alive);

    // 그림자는 회색이 아니라 배경색을 어둡게 한 색
    worldColor.copy(uniforms.base.value);
    s.waves.forEach((w, i) => worldColor.lerp(uniforms.colors.value[i], smooth((f - w) / 8)));
    worldColor.lerp(uniforms.base.value, smooth(drain * 1.1));
    shadowPaint.color.copy(worldColor).multiplyScalar(0.3);
  }

  // 색이 번지기 시작하는 점: 바닥 한가운데가 화면에서 보이는 자리
  camera.updateMatrixWorld();
  const p = new THREE.Vector3(0, 0, 0).project(camera);
  uniforms.origin.value.set(p.x / 2 + 0.5, p.y / 2 + 0.5);
  return { update };
}
