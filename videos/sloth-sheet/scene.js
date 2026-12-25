// 캐릭터 설정표(임시): 사용자가 준 3D 모델을 움직여 본다.
// 0: 정면 크게, 1: 표정(또렷, 졸림, 번지는 미소), 2: 정면·뒷모습·고개 까딱·눈 가리기, 3: 헤드폰 없는 모습, 옆모습, 디제잉
import { createSloth } from '/videos/sloth-call/sloth.js';
export const look = { targetY: 0.85, captionTop: 1500, shadowOpacity: 0.3, environment: 'studio', samples: 16 };
export async function createScene({ scene, camera }) {
  const make = async (x, turn, pose, options) => { const t = await createSloth(options); t.sloth.position.x = x; t.sloth.rotation.y = turn; t.pose(pose); scene.add(t.sloth); return t.sloth; };
  const hide = { out: 20, fwd: 75, bend: 110 };
  const pages = [
    { zoom: 2.1, list: [await make(0, 0.3, {})] },
    { zoom: 1.5, list: [await make(-1.35, 0, { sleepy: 0 }), await make(0, 0, { sleepy: 0.6 }), await make(1.35, 0, { sleepy: 0.5, grin: 1 })] },
    { zoom: 1.02, list: [await make(-1.95, 0.25, {}), await make(-0.65, 2.6, {}), await make(0.65, 0, { tilt: 0.36 }), await make(1.95, 0, { left: hide, right: hide, wide: 1 })] },
    { zoom: 1.02, list: [await make(-1.5, 0.3, {}, { headphones: false }), await make(0, 1.35, {}), await make(1.5, -0.2, { tilt: -0.3, left: { out: 10, fwd: 50, bend: 25 }, right: { out: 30, fwd: 20, bend: 150 } })] },
  ];
  return { update(frame) {
    const k = ((Math.round(frame) % 4) + 4) % 4;
    pages.forEach((page, i) => page.list.forEach((t) => { t.visible = i === k; }));
    camera.zoom = pages[k].zoom; camera.updateProjectionMatrix();
  }, overlay() {} };
}
