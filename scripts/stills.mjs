// 전체를 만들기 전에 주요 장면만 찍는다. 다른 장면: npm run stills -- 0 72
import { mkdir } from 'node:fs/promises';
import { buildTimeline } from './timeline.mjs';
import { openStudio } from './studio.mjs';

const tl = await buildTimeline();
const [first, second] = tl.hits.map((h) => h.frame);
const asked = process.argv.slice(2).map(Number);
if (asked.some((n) => !Number.isInteger(n))) throw new Error('프레임 번호는 정수로 적어주세요.');
const shots = asked.length
  ? asked.map((f) => [`frame-${f}`, f])
  : [['1-fall', first - 5], ['2-hit', first], ['3-bounce', Math.round((first + second) / 2)],
    ...(tl.caption?.words ?? []).map((w, i) => [`caption-${i + 1}`, w.frame + 6])];

await mkdir('out/stills', { recursive: true });
const studio = await openStudio(tl);
try {
  for (const [name, frame] of shots) {
    const t = performance.now();
    await studio.shoot(frame, `out/stills/${name}.png`);
    console.log(`out/stills/${name}.png  (${frame}프레임, ${((performance.now() - t) / 1000).toFixed(1)}초)`);
  }
} finally {
  await studio.close();
}
