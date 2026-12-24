// 악보(scenes.json)의 "박자"를 "프레임 번호"로 바꿔 공용 시간표(out/timeline.json)를 만든다.
// 그림(web/)과 소리(audio/)는 모두 이 시간표만 읽으므로 서로 어긋나지 않는다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const SAMPLE_RATE = 48000; // 소리를 1초에 48,000칸으로 기록

export async function buildTimeline() {
  const s = JSON.parse(await readFile(new URL('scenes.json', ROOT), 'utf8'));
  const framesPerBeat = (60 / s.bpm) * s.fps; // 112.5BPM, 30fps → 16
  const toFrame = (beat) => {
    const frame = beat * framesPerBeat;
    if (Math.abs(frame - Math.round(frame)) > 1e-6)
      throw new Error(`${beat}박은 프레임에 딱 맞지 않아요 (${frame}프레임).`);
    return Math.round(frame);
  };

  const { landings, jump, topHeight, spin = 0 } = s.motion;
  if (!Number.isInteger(spin)) throw new Error('spin은 정수여야 착지할 때 원래 각도로 돌아와요.');
  const order = [...landings, jump];
  if (landings.length === 0 || order.some((b, i) => b < 0 || b >= s.beats || (i > 0 && b <= order[i - 1])))
    throw new Error('landings와 jump는 0 이상, beats 미만이고 작은 순서여야 해요.');

  const totalFrames = toFrame(s.beats);
  const land = landings.map(toFrame);
  const jumpFrame = toFrame(jump);

  // 공중에 뜨는 구간들. 마지막 큰 점프는 영상 끝을 넘어 다음 바퀴의 첫 착지로 이어진다.
  const spans = land.slice(1).map((end, i) => [land[i], end]);
  spans.push([jumpFrame, land[0] + totalFrames]);

  // 중력이 일정하면 높이는 "떠 있는 시간의 제곱"에 비례한다. 가장 긴 점프가 topHeight.
  const longest = Math.max(...spans.map(([a, b]) => b - a));
  const heightOf = (frames) => topHeight * (frames / longest) ** 2;
  const hops = spans.map(([start, end]) => ({ start, end, height: heightOf(end - start) }));

  // 착지 세기(0~1): 직전에 오래 떨어졌을수록 세다. 찌그러짐과 소리 크기에 함께 쓴다.
  const hits = land.map((frame, i) => ({
    frame,
    strength: (i === 0 ? totalFrames + frame - jumpFrame : frame - land[i - 1]) / longest,
  }));

  let caption = null;
  if (s.caption) {
    const [fadeStart, fadeEnd] = s.caption.fadeOut;
    if (!(fadeStart < fadeEnd && fadeEnd <= s.beats) || s.caption.words.some((w) => w.beat < 0 || w.beat >= fadeStart))
      throw new Error('자막 단어는 fadeOut이 시작되기 전에 나오고, fadeOut은 beats 안에서 끝나야 해요.');
    caption = {
      words: s.caption.words.map((w) => ({ text: w.text, frame: toFrame(w.beat) })),
      fadeStart: toFrame(fadeStart), fadeEnd: toFrame(fadeEnd),
    };
  }

  const timeline = {
    fps: s.fps, width: s.width, height: s.height, bpm: s.bpm,
    framesPerBeat, totalFrames,
    sampleRate: SAMPLE_RATE, samplesPerFrame: SAMPLE_RATE / s.fps,
    object: s.object, hits, jump: { frame: jumpFrame, spin }, hops, caption,
  };
  await mkdir(new URL('out/', ROOT), { recursive: true });
  await writeFile(new URL('out/timeline.json', ROOT), JSON.stringify(timeline, null, 2) + '\n');
  return timeline;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(await buildTimeline());
