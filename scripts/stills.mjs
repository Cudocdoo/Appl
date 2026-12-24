// 전체를 만들기 전에 주요 장면만 찍는다. 다른 장면: npm run stills -- coffee 0 72
import { mkdir } from 'node:fs/promises';
import { buildTimeline, pickVideo } from './timeline.mjs';
import { openStudio } from './studio.mjs';

const video = await pickVideo(process.argv[2]);
const tl = await buildTimeline(video);
const folder = `out/${video}/stills`;
const asked = process.argv.slice(3).map(Number);
if (asked.some((n) => !Number.isInteger(n))) throw new Error('프레임 번호는 정수로 적어주세요.');
// 기본: 첫 장면, 자막 단어가 진해진 순간들, 마지막 점프 직전의 정적
const lastJump = tl.hops.filter((h) => h.isJump).at(-1);
const shots = asked.length
  ? asked.map((f) => [`frame-${f}`, f])
  : tl.stills
  ? tl.stills.map((f, i) => [`scene-${i + 1}`, f])
  : [
      ['start', 0],
      ...tl.captions.flatMap((c, i) => c.words.map((w, j) => [`caption-${i + 1}-${j + 1}`, w.frame + 6])),
      ...(lastJump ? [['silence', lastJump.start - 8]] : []),
    ];

await mkdir(folder, { recursive: true });
const studio = await openStudio(video, tl);
try {
  for (const [name, frame] of shots) {
    const t = performance.now();
    await studio.shoot(frame, `${folder}/${name}.png`);
    console.log(`${folder}/${name}.png  (${frame}프레임, ${((performance.now() - t) / 1000).toFixed(1)}초)`);
  }
} finally {
  await studio.close();
}
