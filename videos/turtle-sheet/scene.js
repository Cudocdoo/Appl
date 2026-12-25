// 캐릭터 설정표(임시): 프레임 0, 1, 2가 시안 A, B, C. 왼쪽부터 정면, 뒷모습, 고개 까딱, 숨기.
import { createTurtle, LOOKS } from '/videos/turtle-call/turtle.js';
export const look = { targetY: 0.75, captionTop: 1500, shadowOpacity: 0.3, environment: 'studio', samples: 16 };
export async function createScene({ scene, camera }) {
  camera.zoom = 1.08; camera.updateProjectionMatrix();
  const rows = Object.keys(LOOKS).map((name) => [0, 1, 2, 3].map((i) => {
    const t = createTurtle(name);
    t.turtle.position.x = (i - 1.5) * 1.25;
    t.turtle.rotation.y = [0.25, 2.5, 0, 0][i];
    t.pose([{}, {}, { tilt: 0.38 }, { hide: 0.72, wide: 1 }][i]);
    scene.add(t.turtle);
    return t.turtle;
  }));
  return { update(frame) { rows.forEach((row, k) => row.forEach((t) => { t.visible = k === ((Math.round(frame) % 3) + 3) % 3; })); }, overlay() {} };
}
