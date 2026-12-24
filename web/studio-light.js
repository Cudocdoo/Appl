// 제품 사진 스튜디오의 조명. 큰 판 조명이 물체 표면에 길쭉한 반사광을 만들어 고급스러워 보인다.
import * as THREE from 'three';

export function studioRoom() {
  const room = new THREE.Scene();
  const panel = (w, h, power, position) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }),
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new THREE.Color(0.42, 0.42, 0.43);
  panel(7, 3, 9, [0, 6, 2]);        // 천장의 큰 조명
  panel(1.6, 7, 11, [-6, 1.5, 3]);  // 왼쪽 세로 조명: 옆면에 긴 빛줄기
  panel(1, 6, 5, [6, 1, 1.5]);      // 오른쪽 약한 조명: 어두운 쪽 윤곽
  panel(9, 5, 0.03, [0, 0.5, 8]);   // 정면의 검은 판: 반사에 깊이를 준다
  panel(14, 14, 1.1, [0, -6, 0]);   // 흰 바닥에서 올라오는 빛
  return room;
}
