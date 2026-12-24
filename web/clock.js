// 알람시계: 원기둥, 반구, 막대 같은 기본 도형을 조립해 만든다. 레고와 같다.
// 바닥이 높이 0, 전체 높이가 약 1.2가 되게 맞췄다.
import * as THREE from 'three';

export function createClock() {
  const paint = (options) => new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, ...options });
  const shell = paint({});
  const bell = paint({ roughness: 0.28, metalness: 0.15 });
  const face = paint({ roughness: 0.8, clearcoat: 0 });
  const ink = paint({ color: '#1d1d1f', roughness: 0.6 });

  const clock = new THREE.Group();
  const add = (geometry, material, place, parent = clock) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    place?.(mesh);
    parent.add(mesh);
    return mesh;
  };

  const CENTER = 0.5;
  // 몸통: 단면을 한 바퀴 돌려 만든 둥근 통 (도자기 물레처럼)
  const profile = [[0, -0.17], [0.3, -0.17], [0.38, -0.14], [0.42, -0.07], [0.43, 0.02], [0.425, 0.12], [0.4, 0.165], [0.365, 0.165], [0.35, 0.12]];
  const curve = new THREE.SplineCurve(profile.slice(1).map(([r, z]) => new THREE.Vector2(r, z)));
  const body = add(new THREE.LatheGeometry([new THREE.Vector2(0, -0.17), ...curve.getPoints(40)], 96), shell);
  body.rotation.x = Math.PI / 2;
  body.position.y = CENTER;
  shell.side = THREE.DoubleSide;
  add(new THREE.CircleGeometry(0.36, 80), face, (m) => m.position.set(0, CENTER, 0.122));

  // 눈금 12개
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const big = i % 3 === 0;
    add(new THREE.BoxGeometry(big ? 0.022 : 0.012, big ? 0.055 : 0.035, 0.006), ink, (m) => {
      m.position.set(0.3 * Math.sin(a), CENTER + 0.3 * Math.cos(a), 0.127);
      m.rotation.z = -a;
    });
  }
  const hand = (length, width, z) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, CENTER, z);
    clock.add(pivot);
    add(new THREE.CapsuleGeometry(width / 2, length, 6, 12), ink, (m) => { m.position.y = length / 2; m.scale.z = 0.4; }, pivot);
    return pivot;
  };
  const hourHand = hand(0.15, 0.036, 0.138);
  const minuteHand = hand(0.24, 0.026, 0.15);
  add(new THREE.SphereGeometry(0.028, 24, 16), ink, (m) => { m.position.set(0, CENTER, 0.15); m.scale.z = 0.6; });

  // 종 두 개, 가운데 망치, 손잡이, 다리
  for (const side of [-1, 1]) {
    add(new THREE.SphereGeometry(0.175, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), bell, (m) => {
      m.position.set(side * 0.25, CENTER + 0.39, 0);
      m.rotation.z = -side * 0.5;
      m.scale.y = 0.85;
    });
    add(new THREE.SphereGeometry(0.028, 16, 12), ink, (m) => m.position.set(side * 0.33, CENTER + 0.54, 0));
    add(new THREE.CapsuleGeometry(0.038, 0.13, 8, 16), shell, (m) => {
      m.position.set(side * 0.27, 0.1, 0);
      m.rotation.z = side * 0.5;
    });
  }
  bell.side = THREE.DoubleSide;
  const hammer = new THREE.Group();
  hammer.position.set(0, CENTER + 0.4, 0);
  clock.add(hammer);
  add(new THREE.CapsuleGeometry(0.012, 0.12, 4, 8), ink, (m) => { m.position.y = 0.06; }, hammer);
  add(new THREE.CapsuleGeometry(0.032, 0.05, 8, 16), ink, (m) => { m.position.y = 0.14; m.rotation.z = Math.PI / 2; }, hammer);

  return { clock, hourHand, minuteHand, hammer, materials: { shell, bell, face }, center: CENTER };
}
