// 전체 공정: 시간표 → 소리 → 그림 → MP4
// --sound를 붙이면 이미 찍은 그림을 그대로 쓰고 소리만 새로 만들어 합친다.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { buildTimeline, pickVideo } from './timeline.mjs';
import { openStudio } from './studio.mjs';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const run = (cmd, args) => new Promise((ok, fail) => {
  spawn(cmd, args, { stdio: 'inherit' })
    .on('error', (e) => fail(new Error(`${cmd}을(를) 실행할 수 없어요: ${e.message}`)))
    .on('close', (code) => (code === 0 ? ok() : fail(new Error(`${cmd} 실패 (코드 ${code})`))));
});

const started = performance.now();
const video = await pickVideo(process.argv[2]);
const folder = `out/${video}`;
const soundOnly = process.argv.includes('--sound');
const tl = await buildTimeline(video);

console.log('1/3 소리 만들기');
const python = ['.venv/bin/python', '.venv/Scripts/python.exe'].find((p) => existsSync(p)) ?? 'python3';
await run(python, ['audio/make_audio.py', video]);

if (soundOnly) {
  const shots = await readdir(`${folder}/frames`).catch(() => []);
  if (shots.length !== tl.totalFrames)
    throw new Error(`찍어둔 그림이 ${shots.length}장이라 ${tl.totalFrames}장과 맞지 않아요. --sound 없이 실행해주세요.`);
  console.log('2/3 그림은 찍어둔 것을 그대로 사용');
} else {
  await shootAll();
}

async function shootAll() {
  console.log(`2/3 그림 ${tl.totalFrames}장 찍기`);
  await rm(`${folder}/frames`, { recursive: true, force: true }); // 지난번 그림이 섞이지 않게
  await mkdir(`${folder}/frames`, { recursive: true });
  const workers = Math.min(4, availableParallelism());
  let next = 0;
  let done = 0;
  // 촬영팀 여러 개가 "다음 번호표"를 뽑아 가며 나눠 찍는다.
  await Promise.all(Array.from({ length: workers }, async () => {
    const studio = await openStudio(video, tl);
    try {
      while (next < tl.totalFrames) {
        const frame = next++;
        await studio.shoot(frame, `${folder}/frames/${String(frame).padStart(5, '0')}.png`);
        if (++done % 16 === 0 || done === tl.totalFrames) console.log(`  ${done}/${tl.totalFrames}`);
      }
    } finally {
      await studio.close();
    }
  }));
}

console.log('3/3 MP4로 합치기');
await run('ffmpeg', [
  '-v', 'error', '-y',
  '-framerate', String(tl.fps), '-i', `${folder}/frames/%05d.png`,
  '-i', `${folder}/audio.wav`,
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
  '-c:v', 'libx264', '-crf', '16', '-preset', 'slow',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-c:a', 'aac', '-aac_coder', 'fast', '-b:a', '320k', // 기본 코더는 가끔 한 곳이 크게 튄다(one-call에서 +3.8dB)
  '-frames:v', String(tl.totalFrames), '-movflags', '+faststart',
  `${folder}/${video}.mp4`,
]);
console.log(`완성: ${folder}/${video}.mp4  (${Math.round((performance.now() - started) / 1000)}초 걸림)`);
