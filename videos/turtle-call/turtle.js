// 거북이 DJ 캐릭터. 펠트 인형처럼 보송한 재질, 서 있는 둥근 몸, 등에 멘 레코드판 등딱지, 헤드폰.
import * as THREE from 'three';
import { put, drawing } from '/videos/slimit-patch/scene.js';

export const LOOKS = {
  cream: { skin: '#f4e6c6', shell: '#9db77c', groove: '#86a166', phones: '#f28f6e', head: 0.4, neck: 0 },
  mint: { skin: '#c4e6c2', shell: '#5f9d6d', groove: '#4d8659', phones: '#fbfaf5', head: 0.37, neck: 0.1 },
  butter: { skin: '#f8df94', shell: '#74b9a9', groove: '#5fa191', phones: '#4c5a8a', head: 0.45, neck: 0 },
};

// 보송한 천: 반사 없이 가장자리만 은은히 밝고(sheen), 잔 요철이 있다
let fuzz;
function felt(color, extra) {
  fuzz ??= (() => {
    const map = drawing(1, 1, 256, (p, w, h) => {
      const image = p.createImageData(w, h);
      for (let i = 0; i < w * h; i++) { const x = Math.sin(i * 12.9898 + (i % 97) * 78.233) * 43758.5453, v = 128 + 110 * (x - Math.floor(x) - 0.5); image.data.set([v, v, v, 255], i * 4); }
      p.putImageData(image, 0, 0);
    });
    map.colorSpace = THREE.NoColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(5, 5);
    return map;
  })();
  return new THREE.MeshPhysicalMaterial({ color, roughness: 1, sheen: 0.35, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5), bumpMap: fuzz, bumpScale: 0.6, ...extra });
}
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 48, 32).scale(sx, sy, sz);

export function createTurtle(name = 'cream') {
  const L = LOOKS[name], skin = felt(L.skin), turtle = new THREE.Group(), body = new THREE.Group();
  turtle.add(body);
  put(body, ball(0.43, 1, 1.1, 0.92), skin, 0, 0.55, 0);
  const feet = [-1, 1].map((side) => put(body, ball(0.15, 1, 0.75, 1.15), skin, side * 0.2, 0.11, 0.05));
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 0.78, 0.04);
    put(arm, new THREE.CapsuleGeometry(0.095, 0.2, 8, 20), skin, 0, -0.17, 0);
    arm.rotation.z = side * 0.42;
    body.add(arm);
    return arm;
  });

  // 등딱지: 등에 멘 레코드판. 홈이 동그랗게 돌고 가운데에 라벨이 있다
  const shell = new THREE.Group();
  shell.position.set(0, 0.6, -0.2);
  put(shell, ball(0.5, 1, 1.06, 0.62), felt(L.shell), 0, 0, 0);
  for (const r of [0.2, 0.31, 0.41]) {
    const z = -0.62 * Math.sqrt(0.25 - r * r);
    put(shell, new THREE.TorusGeometry(r, 0.016, 8, 64).scale(1, 1.06, 1), felt(L.groove), 0, 0, z);
  }
  put(shell, ball(0.09, 1, 1, 0.35), felt(L.phones), 0, 0, -0.305);
  body.add(shell);

  // 머리: 목(pivot)에서 좌우로 까딱인다
  const neck = new THREE.Group(), head = new THREE.Group(), R = L.head;
  neck.position.set(0, 0.9, 0.02); head.position.y = R * 0.72 + L.neck;
  body.add(neck); neck.add(head);
  if (L.neck) put(neck, new THREE.CapsuleGeometry(0.13, L.neck + 0.1, 8, 20), skin, 0, 0.02, 0);
  put(head, ball(R, 1.1, 0.96, 1), skin);
  const ink = new THREE.MeshPhysicalMaterial({ color: '#1d1b1a', roughness: 0.15, clearcoat: 1 });
  const eyes = [-1, 1].map((side) => put(head, ball(R * 0.105), ink, side * R * 0.4, -R * 0.06, R * 0.9));
  const cheeks = [-1, 1].map((side) => {
    const m = put(head, new THREE.CircleGeometry(R * 0.16, 32), new THREE.MeshBasicMaterial({ color: '#f5a9a0', transparent: true, opacity: 0.55, toneMapped: false }), side * R * 0.66, -R * 0.25, R * 0.8);
    m.rotation.set(0.2, side * 0.65, 0); m.castShadow = m.receiveShadow = false;
    return m;
  });
  const mouth = put(head, new THREE.TorusGeometry(R * 0.085, R * 0.02, 8, 24, Math.PI).rotateZ(Math.PI), new THREE.MeshStandardMaterial({ color: '#4a3528', roughness: 0.8 }), 0, -R * 0.2, R * 0.965);
  const gasp = put(head, ball(R * 0.07, 1, 1.2, 0.5), mouth.material, 0, -R * 0.27, R * 0.96);
  gasp.visible = false;
  for (const m of [...eyes, mouth, gasp]) m.castShadow = false;

  // 헤드폰: 머리를 따라다닌다. 숨을 때 떼어 내려놓을 수 있게 따로 돌려준다
  const phones = new THREE.Group(), color = felt(L.phones);
  put(phones, new THREE.TorusGeometry(R * 1.12, 0.035, 12, 48, Math.PI), color);
  for (const side of [-1, 1]) {
    put(phones, new THREE.CylinderGeometry(0.15, 0.15, 0.1, 32).rotateZ(Math.PI / 2), color, side * R * 1.14, -0.02, 0);
    put(phones, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 32).rotateZ(Math.PI / 2), felt('#fffdf6'), side * (R * 1.14 + 0.055), -0.02, 0);
  }
  head.add(phones);

  // 자세: tilt는 고개 기울기(라디안), hide는 0(다 나옴)~1(쏙 숨음), wide는 놀란 눈
  function pose({ tilt = 0, hide = 0, wide = 0, squash = 0 } = {}) {
    neck.rotation.z = tilt; head.rotation.z = -0.35 * tilt;
    body.rotation.z = -0.22 * tilt; body.position.x = 0.05 * tilt / 0.3;
    body.scale.set(1 + 0.4 * squash, 1 - squash, 1 + 0.4 * squash);
    neck.position.y = 0.9 - 0.62 * hide;
    head.scale.setScalar(1 - 0.22 * hide);
    arms.forEach((arm, i) => { arm.scale.setScalar(1 - 0.75 * hide); arm.rotation.z = (i ? 1 : -1) * (0.42 - 0.3 * hide); });
    feet.forEach((foot) => foot.scale.setScalar(1 - 0.6 * hide));
    eyes.forEach((eye) => eye.scale.setScalar(1 + 0.7 * wide));
    gasp.visible = wide > 0.5; mouth.visible = !gasp.visible;
    cheeks.forEach((c) => { c.visible = hide < 0.5; });
  }
  pose();
  return { turtle, body, neck, head, arms, feet, eyes, phones, pose };
}
