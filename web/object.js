// 주인공 물체를 빚는 곳. 어떤 물체든 "바닥이 높이 0"이 되게 돌려준다.
// 그래야 움직임 코드(motion.js)를 바꾸지 않고 물체만 갈아 끼울 수 있다.
import * as THREE from 'three';

const material = (options) =>
  new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, ...options });

function ball(color) {
  return new THREE.Mesh(new THREE.SphereGeometry(0.5, 96, 64), material({ color }));
}

// 커피콩: 동그란 찰흙 공을 길쭉하게 늘리고, 앞면을 납작하게 누른 뒤, 가운데에 S자 홈을 판다.
// focus(0~1)를 올리면 점들이 홈 근처에 모여, 점이 적어도 홈이 또렷하다. 콩을 많이 그릴 때 쓴다.
export function beanGeometry({ around = 200, along = 100, focus = 0 } = {}) {
  const HALF = { long: 0.6, wide: 0.43, front: 0.25, back: 0.33 };
  const geometry = new THREE.SphereGeometry(1, around, along);
  geometry.rotateY(-Math.PI / 2); // 구의 이음매를 안 보이는 뒷면으로 보낸다
  const p = geometry.attributes.position;
  const shade = new Float32Array(p.count * 3);

  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    const y = p.getY(i);
    if (focus) {
      const r = Math.hypot(x, z), a = Math.atan2(x, z);
      const b = a - focus * Math.sin(a);
      x = r * Math.sin(b); z = r * Math.cos(b);
    }
    let depth = z * HALF.back;
    let groove = 0;
    let bend = 0;
    if (z > 0) {
      bend = 0.15 * Math.sin(y * Math.PI) * z;                 // 점들을 S자로 휘어 줄 세운다
      groove = Math.exp(-((x / 0.085) ** 2)) * Math.min(1, z / 0.45);
      depth = z ** 0.8 * HALF.front - 0.13 * groove;
    }
    p.setXYZ(i, (x + bend) * HALF.wide, y * HALF.long, depth);
    shade.fill(1 - 0.72 * groove, i * 3, i * 3 + 3);           // 홈 안쪽은 빛이 덜 들어 어둡다
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export const beanMaterial = (color) => material({ color, vertexColors: true, roughness: 0.45 });

function bean(color) {
  const mesh = new THREE.Mesh(beanGeometry(), beanMaterial(color));
  mesh.rotation.set(-0.12, 0.3, -0.6); // 살짝 기울여 입체감을 준다
  return mesh;
}

const SHAPES = { ball, bean };

export function createObject({ type = 'ball', color }) {
  if (!SHAPES[type]) throw new Error(`"${type}"은(는) 없는 물체예요. 쓸 수 있는 것: ${Object.keys(SHAPES).join(', ')}`);
  const mesh = SHAPES[type](color);
  mesh.castShadow = true;
  const box = new THREE.Box3().setFromObject(mesh, true);
  const center = box.getCenter(new THREE.Vector3());
  mesh.position.set(-center.x, -center.y, 0);

  // 상자 두 겹: 안쪽(spinner)은 물체 가운데를 축으로 돌고, 바깥쪽(body)은 움직이고 찌그러진다.
  const spinner = new THREE.Group().add(mesh);
  spinner.position.y = center.y - box.min.y;
  const body = new THREE.Group().add(spinner);
  return { body, spinner };
}
