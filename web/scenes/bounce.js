// 기본 연출: 물체 하나가 튄다. scenes.json에 "scene"을 적지 않으면 이 연출을 쓴다.
import { ballAt } from '/web/motion.js';
import { createObject } from '/web/object.js';

export const look = {};

export function createScene({ scene, tl }) {
  const { body, spinner } = createObject(tl.object);
  scene.add(body);
  return {
    update(frame) {
      const { height, angle, scaleY, scaleXZ } = ballAt(frame, tl);
      body.scale.set(scaleXZ, scaleY, scaleXZ);
      body.position.y = height;
      spinner.rotation.z = angle;
    },
  };
}
