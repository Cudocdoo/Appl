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

  const totalFrames = toFrame(s.beats);
  const { landings, jumps = [], topHeight } = s.motion;
  const land = landings.map(toFrame);
  if (land.length === 0 || land.some((f, i) => f < 0 || f >= totalFrames || (i > 0 && f <= land[i - 1])))
    throw new Error('landings는 0 이상, beats 미만이고 작은 순서여야 해요.');

  // 착지마다 다음 착지까지의 비행을 만든다. 마지막 비행은 영상 끝을 넘어 첫 착지로 이어진다.
  // 그 사이에 jumps가 있으면 바닥에서 쉬다가 그 박자에 뛰고, 없으면 닿자마자 튄다.
  const waiting = jumps.map((j) => ({ frame: toFrame(j.beat), spin: j.spin ?? 0, used: false }));
  if (waiting.some((j) => !Number.isInteger(j.spin)))
    throw new Error('spin은 정수여야 착지할 때 원래 각도로 돌아와요.');
  const flights = land.map((from, i) => {
    const end = land[i + 1] ?? land[0] + totalFrames;
    const jump = waiting.find((j) => !j.used && j.frame > from && j.frame < Math.min(end, totalFrames));
    if (jump) jump.used = true;
    return { restFrom: from, start: jump?.frame ?? from, end, isJump: Boolean(jump), spin: jump?.spin ?? 0 };
  });
  if (waiting.some((j) => !j.used)) throw new Error('착지와 착지 사이에는 jump를 하나만 넣을 수 있어요.');

  // 중력이 일정하면 높이는 "떠 있는 시간의 제곱"에 비례한다. 가장 긴 비행이 topHeight.
  const longest = Math.max(...flights.map((h) => h.end - h.start));
  const hops = flights.map((h) => {
    const strength = (h.end - h.start) / longest; // 0~1. 찌그러짐과 소리 크기에 함께 쓴다
    return { ...h, strength, height: topHeight * strength ** 2 };
  });
  // 착지 세기는 바로 앞 비행이 길수록 세다. (첫 착지의 앞 비행은 마지막 비행)
  const hits = land.map((frame, i) => ({ frame, strength: hops.at(i - 1).strength }));

  // 자막은 원형 시계 위에서 in → words → out 순서로 진행된다. in이 앞 바퀴 끝에 있어도 된다.
  const captions = (s.captions ?? []).map((c) => {
    const caption = {
      in: c.in.map(toFrame), out: c.out.map(toFrame),
      words: c.words.map((w) => ({ text: w.text, frame: toFrame(w.beat) })),
    };
    const order = [...caption.in, ...caption.words.map((w) => w.frame), ...caption.out]
      .map((f) => (f - caption.in[0] + totalFrames) % totalFrames);
    if (order.some((f, i) => i > 0 && f < order[i - 1]))
      throw new Error(`자막 "${c.words.map((w) => w.text).join(' ')}"은 in → words → out 순서여야 해요.`);
    return caption;
  });

  // 음악: 짧은 무늬(every 박자)를 영상 끝까지 되풀이한다. 벽지를 이어 붙이는 것과 같다.
  let music = null;
  if (s.music) {
    const silence = (s.music.silence ?? []).map((range) => range.map(toFrame));
    if (silence.some(([a, b]) => !(a >= 0 && a < b && b <= totalFrames)))
      throw new Error('silence는 [시작, 끝] 순서이고 영상 안에 있어야 해요.');
    const notes = ['snap', 'wood', 'bass'].flatMap((instrument) => {
      const pattern = s.music[instrument];
      if (!pattern) return [];
      if (!(pattern.every > 0) || s.beats % pattern.every !== 0)
        throw new Error(`${instrument}의 every는 전체 ${s.beats}박자를 나누어떨어지게 해야 반복이 이어져요.`);
      if (pattern.notes.some((n) => n.beat < 0 || n.beat >= pattern.every))
        throw new Error(`${instrument}의 beat는 0 이상, every 미만이어야 해요.`);
      const result = [];
      for (let base = 0; base < s.beats; base += pattern.every)
        for (const n of pattern.notes) result.push({ instrument, frame: toFrame(base + n.beat), pitch: n.pitch });
      return result;
    }).filter((n) => !silence.some(([a, b]) => n.frame >= a && n.frame < b));
    music = { volume: s.music.volume, silence, notes };
  }

  const timeline = {
    fps: s.fps, width: s.width, height: s.height, bpm: s.bpm,
    framesPerBeat, totalFrames,
    sampleRate: SAMPLE_RATE, samplesPerFrame: SAMPLE_RATE / s.fps,
    object: s.object, hits, hops, captions, music,
  };
  await mkdir(new URL('out/', ROOT), { recursive: true });
  await writeFile(new URL('out/timeline.json', ROOT), JSON.stringify(timeline, null, 2) + '\n');
  return timeline;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(await buildTimeline());
