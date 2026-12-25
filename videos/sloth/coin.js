// 채널의 동전. 산호색은 "돈이 움직이는 곳"에만 쓴다. 모든 편이 함께 쓰므로 고치지 않는다.
// 반지름 0.23, 두께 0.1. 크기는 k로 바꾼다. 두께만 따로 키우려면 tall을 쓴다.
import * as THREE from 'three';
import { plastic } from '/videos/slimit-patch/scene.js';

export const RADIUS = 0.23, THICK = 0.1;

export function createCoins(scene, count) {
  const profile = [[0, -0.048], [0.07, -0.048], [0.085, -0.034], [0.17, -0.034], [0.185, -0.048], [0.218, -0.048], [0.23, -0.036], [0.23, 0.036], [0.218, 0.048], [0.185, 0.048], [0.17, 0.034], [0.085, 0.034], [0.07, 0.048], [0, 0.048]];
  const mesh = new THREE.InstancedMesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 56), plastic('#f0654a', { roughness: 0.4 }), count);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const m = new THREE.Object3D();
  // stand: 1이면 앞을 보고 서고 0이면 눕는다. a: 옆으로 기운 각도, turn: 세로축으로 도는 각도
  const place = (i, { x, y, z = 0, a = 0, turn = 0, k = 1, stand = 0 }) => {
    m.position.set(x, y, z); m.rotation.set(stand * Math.PI / 2, turn + stand * 0.5, a, 'YZX'); m.scale.setScalar(Math.max(k, 1e-5)); m.updateMatrix();
    mesh.setMatrixAt(i, m.matrix);
  };
  return { mesh, place, done: () => { mesh.instanceMatrix.needsUpdate = true; } };
}
