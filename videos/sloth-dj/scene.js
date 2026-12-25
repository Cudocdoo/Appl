// 디제잉 나무늘보 시험판: 모든 편의 처음과 마지막에 쓸 장면
import { createDJ } from '/videos/sloth/dj.js';
export const look = { targetY: 1.05, captionTop: 1320, shadowOpacity: 0.3, environment: 'studio', samples: 24 };
const SET = [[0, 'scratch'], [2, 'groove'], [4, 'double'], [5, 'cue'], [6, 'drop'], [7, 'hype']];
export async function createScene({ scene, camera, tl }) {
  const dj = await createDJ({ scene, camera, tl, targetY: look.targetY });
  return { update: (f) => dj.place({ set: SET, beat: f / tl.framesPerBeat }), overlay() {} };
}
