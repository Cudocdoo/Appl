// 시험판: 디제잉 대신 졸린 눈으로 머리만 왼쪽으로 쓱 (높이와 각도는 그대로)
import { createNod } from '/videos/sloth/nod.js';
export const look = { targetY: 1.05, captionTop: 1320, shadowOpacity: 0.3, environment: 'studio', samples: 24 };
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
export async function createScene({ scene, camera, tl }) {
  const nod = await createNod({ scene, camera, tl, targetY: look.targetY }), B = tl.framesPerBeat;
  return {
    update: (f) => {
      const beat = f / B, b = beat % 8, second = ((beat + 0.3) % 16) >= 8;   // 앞 8박은 1번, 뒤 8박은 2번
      nod.place({ beat, reach: second ? 46 : 62, both: second, blink: smooth((b - 5.6) / 0.4) * (1 - smooth((b - 6.6) / 0.6)) });
    },
    overlay() {},
  };
}
