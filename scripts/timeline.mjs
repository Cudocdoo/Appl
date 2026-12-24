// 악보(videos/이름/scenes.json)의 "박자"를 "프레임 번호"로 바꿔 공용 시간표(out/이름/timeline.json)를 만든다.
// 그림(web/)과 소리(audio/)는 모두 이 시간표만 읽으므로 서로 어긋나지 않는다.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const SAMPLE_RATE = 48000; // 소리를 1초에 48,000칸으로 기록

// 명령어에 적은 영상 이름을 확인한다. 없거나 틀리면 쓸 수 있는 이름을 알려준다.
export async function pickVideo(name) {
  const entries = await readdir(new URL('videos/', ROOT), { withFileTypes: true });
  const names = entries.filter((e) => e.isDirectory()).map((e) => e.name);
  if (!names.includes(name)) {
    console.error(`${name ? `"${name}" 영상이 없어요.` : '영상 이름을 적어주세요.'} 예: npm run stills -- ${names[0]}`);
    console.error(`지금 있는 영상: ${names.join(', ')}`);
    process.exit(1);
  }
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error('영상 폴더 이름은 영어 소문자, 숫자, -만 써주세요.');
  return name;
}

export async function buildTimeline(video) {
  const s = JSON.parse(await readFile(new URL(`videos/${video}/scenes.json`, ROOT), 'utf8'));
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
  const waiting = jumps.map((j) => ({ frame: toFrame(j.beat), spin: j.spin ?? 0, exit: j.exit ?? false, used: false }));
  if (waiting.some((j) => !Number.isInteger(j.spin)))
    throw new Error('spin은 정수여야 착지할 때 원래 각도로 돌아와요.');
  const flights = land.map((from, i) => {
    const end = land[i + 1] ?? land[0] + totalFrames;
    const jump = waiting.find((j) => !j.used && j.frame > from && j.frame < Math.min(end, totalFrames));
    if (jump) jump.used = true;
    return { restFrom: from, start: jump?.frame ?? from, end, isJump: Boolean(jump), spin: jump?.spin ?? 0, ...(jump?.exit && { exit: true }) };
  });
  if (waiting.some((j) => !j.used)) throw new Error('착지와 착지 사이에는 jump를 하나만 넣을 수 있어요.');

  // 중력이 일정하면 높이는 "떠 있는 시간의 제곱"에 비례한다. 가장 긴 비행이 topHeight.
  // exit 점프는 화면 밖으로 나가므로 빼고, 그 움직임은 영상의 scene.js가 맡는다.
  const longest = Math.max(...flights.filter((h) => !h.exit).map((h) => h.end - h.start));
  const hops = flights.map((h) => {
    if (h.exit) return { ...h, strength: 1, height: 0 };
    const strength = (h.end - h.start) / longest; // 0~1. 찌그러짐과 소리 크기에 함께 쓴다
    return { ...h, strength, height: topHeight * strength ** 2 };
  });
  // 착지 세기는 바로 앞 비행이 길수록 세다. (첫 착지의 앞 비행은 마지막 비행)
  const hits = land.map((frame, i) => ({ frame, strength: hops.at(i - 1).strength }));

  // 자막은 원형 시계 위에서 in → words → out 순서로 진행된다. in이 앞 바퀴 끝에 있어도 된다.
  const captions = (s.captions ?? []).map((c) => {
    const caption = {
      ...(c.style && { style: c.style }),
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
    ...(s.scene && { scene: s.scene }),
    ...(s.font && { font: s.font }),
    ...(s.stills && { stills: s.stills.map(toFrame) }),
  };

  // 영상 폴더에 score.js가 있으면 그 영상만의 안무도 시간표에 넣는다.
  if (s.story) {
    const { default: score } = await import(new URL(`videos/${video}/score.js`, ROOT));
    const { sounds, ...story } = score({ story: s.story, toFrame, beats: s.beats });
    timeline.story = story;
    if (sounds) {
      const bad = sounds.find((c) => !Number.isInteger(c.frame) || c.frame < 0 || c.frame >= totalFrames);
      if (bad) throw new Error(`score.js의 소리가 영상 밖에 있어요: ${JSON.stringify(bad)}`);
      timeline.sounds = sounds;
    }
    if (s.drive) timeline.drive = s.drive;
  }
  await mkdir(new URL(`out/${video}/`, ROOT), { recursive: true });
  await writeFile(new URL(`out/${video}/timeline.json`, ROOT), JSON.stringify(timeline, null, 2) + '\n');
  return timeline;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const video = await pickVideo(process.argv[2]);
  await buildTimeline(video);
  console.log(`out/${video}/timeline.json`);
}
