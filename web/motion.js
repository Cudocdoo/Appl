// "몇 번째 프레임인가?"를 넣으면 "공이 어디에, 어떤 모양으로 있나?"를 답하는 계산기.
// 같은 프레임을 넣으면 언제나 같은 답이 나온다. 그래서 아무 장면이나 바로 찍을 수 있다.
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const bell = (x, width) => Math.exp(-((x / width) ** 2));

export function ballAt(frame, tl) {
  const N = tl.totalFrames;
  const f = ((frame % N) + N) % N; // 끝을 넘으면 처음으로 (시계 바늘처럼)

  // 1) 높이: 두 착지 사이를 포물선으로 잇는다.
  let height = 0;
  let speed = 0; // 0(정점)~1(가장 빠름)
  const longest = Math.max(...tl.hops.map((h) => h.end - h.start));
  for (const hop of tl.hops)
    for (const t of [f, f + N])
      if (t >= hop.start && t <= hop.end) {
        const p = (t - hop.start) / (hop.end - hop.start);
        height = hop.height * 4 * p * (1 - p);
        speed = Math.abs(1 - 2 * p) * (hop.end - hop.start) / longest;
      }

  // 2) 찌그러짐: 닿는 순간 가장 납작하고, 빠르게 회복한다.
  let squash = 0;
  for (const hit of tl.hits)
    for (const d of [f - hit.frame, f - hit.frame - N, f - hit.frame + N])
      squash += 0.23 * hit.strength * bell(d, d < 0 ? 0.6 : 2.2);

  // 3) 큰 점프 직전: 마지막 착지 뒤 몸을 웅크렸다가 튀어 오른다.
  const last = tl.hits.at(-1).frame;
  const j = tl.jump.frame;
  if (f >= last && f <= j) squash += 0.23 * smooth((f - last) / (j - last));
  else if (f > j) squash += 0.23 * bell(f - j, 1.4);

  // 4) 빠르게 날 때는 살짝 길쭉해진다.
  const stretch = 0.08 * speed ** 2 * smooth(height / 0.6);

  // 5) 큰 점프에서만 공중회전. 뜬 직후와 착지 직전에는 천천히 돌아 원래 각도로 내려앉는다.
  const airStart = f >= j ? j : j - N; // 끝을 넘어간 뒤에는 지난 바퀴에 시작한 점프다
  const airTime = tl.hits[0].frame + N - j;
  const angle = -2 * Math.PI * tl.jump.spin * smooth((f - airStart) / airTime);

  // 눌린 만큼 옆으로 퍼져 부피는 그대로다 (물풍선처럼).
  const scaleY = 1 - squash + stretch;
  return { height, angle, scaleY, scaleXZ: 1 / Math.sqrt(scaleY) };
}
