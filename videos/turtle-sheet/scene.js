// 캐릭터 설정표(임시). 0: 정면 크게, 1: 정면·뒷모습·고개 까딱·숨기, 2: 헤드폰 없는 모습과 옆모습
import { createTurtle } from '/videos/turtle-call/turtle.js';
export const look = { targetY: 0.75, captionTop: 1500, shadowOpacity: 0.3, environment: 'studio', samples: 16 };
export async function createScene({ scene, camera }) {
  const make = (x, turn, pose, options) => { const t = createTurtle(options); t.turtle.position.x = x; t.turtle.rotation.y = turn; t.pose(pose); scene.add(t.turtle); return t.turtle; };
  const pages = [
    { zoom: 2.3, list: [make(0, 0.3, {})] },
    { zoom: 1.08, list: [make(-1.9, 0.25, {}), make(-0.62, 2.55, {}), make(0.62, 0, { tilt: 0.38 }), make(1.85, 0, { hide: 0.8, wide: 1 })] },
    { zoom: 1.5, list: [make(-0.75, 0.3, {}, { headphones: false }), make(0.75, 1.35, {})] },
  ];
  return { update(frame) {
    const k = ((Math.round(frame) % 3) + 3) % 3;
    pages.forEach((page, i) => page.list.forEach((t) => { t.visible = i === k; }));
    camera.zoom = pages[k].zoom; camera.updateProjectionMatrix();
  }, overlay() {} };
}
