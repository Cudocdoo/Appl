// "원두 70알": 한 알이 튀고 → 잔이 쌓이고 → 시계로 바뀌고 → 다시 한 알로 돌아온다.
import * as THREE from 'three';
import { ballAt } from '/web/motion.js';
import { beanGeometry, beanMaterial, createObject } from '/web/object.js';

export const look = { targetY: 0.62, captionTop: 1200, shadowOpacity: 0.4, environment: 'studio', samples: 40 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;
const random = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const turn = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

const HERO = 69;       // 마지막 콩의 번호
const GRAVITY = 0.025; // 한 프레임마다 빨라지는 정도
const TOP = 9;         // 화면 위 바깥

// 콩 70알의 자리: 받침 7 + 잔 55 + 손잡이 8. 아래에서 위로 쌓이는 순서다.
function cupSlots() {
  const SHIFT = -0.2; // 손잡이 때문에 오른쪽이 무거워 보여 왼쪽으로 옮긴다
  const slots = [];
  for (let i = 0; i < 7; i++)
    slots.push({ x: (i - 3) * 0.42 + SHIFT, y: 0.14, z: 0, tilt: Math.PI / 2 + (i % 2 ? 0.12 : -0.12), size: 0.32 });
  let hero;
  // [콩 개수, 줄의 폭]: 개수가 달라도 옆선이 매끈한 곡선이 되게 폭을 따로 정한다
  [[5, 1.02], [7, 1.5], [8, 1.8], [8, 1.98], [9, 2.09], [9, 2.16], [9, 2.2]].forEach(([count, width], row) => {
    for (let i = 0; i < count; i++) {
      const slot = {
        x: (i / (count - 1) - 0.5) * width + SHIFT, y: 0.41 + row * 0.268, z: 0.05 + (i % 2) * 0.03,
        tilt: (row % 2 ? 1 : -1) * 0.5, size: 0.325,
      };
      if (row === 4 && i === 4) hero = slot; else slots.push(slot);
    }
  });
  for (let i = 0; i < 8; i++) {
    const a = mix(-1.5, 1.5, i / 7);
    slots.push({ x: 1.17 + SHIFT + 0.56 * Math.cos(a), y: 1.38 + 0.5 * Math.sin(a), z: 0, tilt: a, size: 0.22 });
  }
  slots.sort((a, b) => a.y - b.y);
  return [...slots, hero];
}

const CLOCK = { x: 0, y: 2.1, radius: 1.68 };
const around = (angle, r) => ({ x: CLOCK.x + r * Math.sin(angle), y: CLOCK.y + r * Math.cos(angle) });

// 시계의 자리: 눈금 60 + 시침 4 + 분침 6(가운데 한 알이 주인공)
function clockSlots(cup) {
  const angleOf = (s) => (Math.atan2(s.x - CLOCK.x, s.y - 1.2) + 2 * Math.PI) % (2 * Math.PI);
  const others = cup.slice(0, HERO).map((s, i) => ({ i, d: Math.hypot(s.x, s.y - 1.3), a: angleOf(s) }));
  others.sort((a, b) => a.d - b.d);
  const result = [];
  others.slice(0, 9).forEach(({ i }, n) => {
    result[i] = n < 5 ? { hand: 'minute', r: 0.21 * (n + 1), size: 0.2 } : { hand: 'hour', r: 0.21 * (n - 4), size: 0.2 };
  });
  others.slice(9).sort((a, b) => a.a - b.a).forEach(({ i }, minute) => {
    result[i] = { minute, r: CLOCK.radius, size: minute % 5 === 0 ? 0.215 : 0.15 };
  });
  result[HERO] = { hand: 'minute', r: 0, size: 0.24 };
  return result;
}

export function createScene({ scene, tl }) {
  const s = tl.story;
  const cup = cupSlots();
  const clock = clockSlots(cup);
  const N = tl.totalFrames;
  const [morphStart, morphEnd] = s.morph;
  const heroReturn = tl.hits.find((h) => h.frame > s.collapse).frame;
  const heroExit = tl.hops.find((h) => h.exit).start;

  const root = new THREE.Group();
  scene.add(root);

  // 같은 모양 69알은 도장 찍듯 한 번에 그린다(인스턴싱). 하나씩 그리는 것보다 훨씬 빠르다.
  const beans = new THREE.InstancedMesh(beanGeometry({ around: 44, along: 26, focus: 0.78 }), beanMaterial('#ffffff'), HERO);
  beans.castShadow = true;
  beans.receiveShadow = true;
  beans.frustumCulled = false;
  root.add(beans);

  const hero = createObject(tl.object);
  const heroMesh = hero.spinner.children[0];
  const heroHalf = hero.spinner.position.y; // 바닥에서 콩 가운데까지의 높이
  heroMesh.receiveShadow = true;
  root.add(hero.body);

  // 완성된 잔을 훑고 지나가는 빛
  const sweep = new THREE.PointLight('#fff0dc', 0, 7, 1.4);
  scene.add(sweep);

  const base = new THREE.Color(tl.object.color);
  const gold = new THREE.Color('#e8a64a');
  const tones = cup.map((_, i) => base.clone().multiplyScalar(mix(0.8, 1.5, random(i, 1))));
  const heroBase = heroMesh.material.color.clone();

  const minuteAngle = (f) => s.minutes.reduce((sum, m) => sum + (Math.PI / 30) * smooth((f - m + 2) / 5), 0);

  function clockPose(i, f) {
    const c = clock[i];
    let angle;
    if (c.hand === 'minute') angle = minuteAngle(f);
    else if (c.hand === 'hour') angle = -Math.PI / 3 + minuteAngle(f) / 12;
    else angle = (c.minute * Math.PI) / 30;
    const lit = c.minute >= 1 && c.minute <= 5 ? smooth((f - s.minutes[c.minute - 1] + 1) / 4) : 0;
    const pop = lit * (1 + 0.6 * Math.exp(-(((f - (s.minutes[c.minute - 1] ?? 0) - 3) / 4) ** 2)));
    const p = around(angle, c.r);
    return { pos: new THREE.Vector3(p.x, p.y, c.hand ? 0.12 : 0), rot: turn(0, 0, -angle), size: c.size * (1 + 0.35 * pop), lit };
  }

  // 콩 하나의 자리를 답하는 함수. 떨어짐 → 잔 → 시계 → 무너짐
  function beanPose(i, f) {
    const c = cup[i];
    const landing = i === HERO ? s.lastBean : s.landings[i];
    const fall = i === HERO ? 18 : 16;
    if (f < landing - fall) return null;

    const settled = turn(0, 0, -c.tilt);
    if (f < morphStart) {
      const p = clamp((f - landing + fall) / fall);
      const after = f - landing;
      const bounce = after > 0 ? 0.07 * Math.abs(Math.sin(after * 0.55)) * Math.exp(-after / 4) : 0;
      const spin = (1 - p) * (i % 2 ? 1 : -1) * (1.5 + 2 * random(i, 2));
      return {
        pos: new THREE.Vector3(c.x, c.y + (TOP - c.y) * (1 - p * p) + bounce, c.z),
        rot: turn(spin, spin * 0.6, 0).multiply(settled),
        size: c.size, lit: 0,
      };
    }

    const delay = 6 * random(i, 3);
    const p = smooth((f - morphStart - delay) / (morphEnd - morphStart - 6));
    const to = clockPose(i, f);
    const pos = new THREE.Vector3(c.x, c.y, c.z).lerp(to.pos, p);
    const puff = Math.sin(Math.PI * p); // 도중에 부풀었다가 모인다
    const out = new THREE.Vector3(pos.x, pos.y - 1.6, 0).normalize();
    pos.addScaledVector(out, puff * mix(0.15, 0.75, random(i, 4)));
    pos.z += puff * mix(-1.2, 1.8, random(i, 5));
    const rot = settled.clone().slerp(to.rot, p).multiply(turn(0, 2 * Math.PI * p, puff * 0.8));

    if (f > s.collapse && i !== HERO) {
      const t = Math.max(0, f - s.collapse - 7 * random(i, 6));
      pos.y += 0.05 * t * random(i, 7) - 0.5 * 0.032 * t * t;
      pos.x += (random(i, 8) - 0.5) * 0.05 * t;
      rot.multiply(turn(0.16 * t * (random(i, 9) - 0.5), 0, 0.2 * t * (random(i, 10) - 0.5)));
      if (pos.y < -6.5) return null;
    }
    return { pos, rot, size: mix(c.size, to.size, p), lit: to.lit };
  }

  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const heroTilt = heroMesh.quaternion.clone();
  const heroOffset = heroMesh.position.clone();

  function placeHero(f) {
    const { body, spinner } = hero;
    body.visible = true;
    body.rotation.set(0, 0, 0);
    spinner.quaternion.identity();
    heroMesh.quaternion.copy(heroTilt);
    heroMesh.position.copy(heroOffset);
    spinner.position.y = heroHalf;
    heroMesh.material.color.copy(heroBase);

    if (f <= heroExit || f >= heroReturn) { // 혼자 튀는 처음과 끝
      const b = ballAt(f, tl);
      body.scale.set(b.scaleXZ, b.scaleY, b.scaleXZ);
      body.position.set(0, b.height, 0);
      spinner.rotation.z = b.angle;
      return;
    }
    if (f < s.lastBean - 18) { // 화면 위로 떠나기
      const t = f - heroExit;
      const b = ballAt(f, tl);
      body.scale.set(b.scaleXZ, b.scaleY, b.scaleXZ);
      body.position.set(0, 0.78 * t - 0.5 * GRAVITY * t * t, 0);
      spinner.rotation.z = -0.02 * t * t * 0.4;
      body.visible = t < 20;
      return;
    }
    // 잔과 시계의 한 알이 된다
    let pose = beanPose(HERO, Math.min(f, s.collapse));
    let { size } = pose;
    const { pos, rot } = pose;
    if (f > s.collapse) { // 다시 커지며 혼자 바닥으로
      const T = heroReturn - s.collapse;
      const t = f - s.collapse;
      const startY = pos.y;
      const v = (0.5 * GRAVITY * T * T + heroHalf - startY) / T;
      pos.y = startY + v * t - 0.5 * GRAVITY * t * t;
      const k = smooth(t / (T * 0.85));
      pos.x *= 1 - k; pos.z *= 1 - k;
      size = mix(size, 1, k);
      rot.slerp(heroTilt, k);
    }
    // 이때는 콩 가운데를 기준으로 놓는다
    spinner.position.y = 0;
    heroMesh.position.set(0, 0, 0);
    heroMesh.quaternion.copy(rot);
    body.scale.setScalar(size);
    body.position.copy(pos);
  }

  function update(frame) {
    const f = ((frame % N) + N) % N;
    for (let i = 0; i < HERO; i++) {
      const pose = beanPose(i, f);
      if (!pose) { beans.setMatrixAt(i, hidden); continue; }
      beans.setMatrixAt(i, matrix.compose(pose.pos, pose.rot, scale.setScalar(pose.size)));
      beans.setColorAt(i, color.copy(tones[i]).lerp(gold, pose.lit));
    }
    beans.instanceMatrix.needsUpdate = true;
    if (beans.instanceColor) beans.instanceColor.needsUpdate = true;
    placeHero(f);

    // 마지막 한 알이 꽂히면 잔 전체가 살짝 눌렸다 돌아오고, 천천히 좌우로 몸을 돌린다.
    const hit = f - s.lastBean;
    const jolt = hit > 0 && hit < 40 ? 0.05 * Math.sin(hit * 0.7) * Math.exp(-hit / 6) : 0;
    root.scale.set(1 + jolt * 0.5, 1 - jolt, 1);
    const show = clamp((f - s.sweep[0]) / (morphStart - s.sweep[0]));
    root.rotation.y = f < morphStart ? 0.5 * Math.sin(2 * Math.PI * smooth(show)) : 0;

    const w = (f - s.sweep[0]) / (s.sweep[1] - s.sweep[0]);
    sweep.intensity = w > 0 && w < 1 ? 7 * Math.sin(Math.PI * w) ** 2 : 0;
    sweep.position.set(mix(-3.2, 3.2, clamp(w)), 1.9, 1.5);
  }

  // 잔 위의 숫자: 지금까지 쌓인 콩의 수
  const counter = document.createElement('div');
  counter.className = 'counter';
  document.body.append(counter);
  function overlay(frame) {
    const f = ((frame % N) + N) % N;
    const full = f >= s.lastBean;
    counter.textContent = s.landings.filter((l) => l <= f).length + (full ? 1 : 0);
    const show = smooth((f - s.landings[0] + 1) / 6) * (1 - smooth((f - morphStart + 8) / 8));
    counter.style.opacity = show * (full ? 1 : 0.45);
    counter.style.transform = `translate(-50%,-50%) scale(${full ? 1 + 0.18 * Math.exp(-(f - s.lastBean) / 5) : 1})`;
  }
  return { update, overlay };
}
