// 썸네일 만들기: node videos/late-fee/thumb.mjs → out/late-fee/thumb-a.png, thumb-b.png (먼저 npm run timeline -- late-fee)
// 영상의 한 장면을 두 배 크기로 다시 찍어 물체만 오려 키우고, 짧은 문구를 크게 얹는다.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), W = 1080, H = 1920, BIG = 2;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
// crop: 1080x1920 화면에서 오릴 자리 [왼쪽, 위, 폭, 높이]
const THUMBS = [
  { name: 'thumb-a', frame: 9, crop: [270, 810, 560, 370], lines: ['미안함은,', '<b>얼마?</b>'], size: 210 },
  { name: 'thumb-b', frame: 824, crop: [262, 985, 556, 200], lines: ['<b>벌금</b> 냈으니', '늦어도 된다?'], size: 172 },
];

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = resolve(ROOT, '.' + path);
    if (!file.startsWith(resolve(ROOT) + sep)) throw new Error('outside');
    let body = await readFile(file);
    if (path.endsWith('/timeline.json')) body = JSON.stringify({ ...JSON.parse(body), width: W * BIG, height: H * BIG });
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const site = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const stage = await browser.newPage({ viewport: { width: W * BIG, height: H * BIG } });
  stage.on('pageerror', (e) => console.error('[무대 오류]', e.message));
  await stage.goto(`${site}/web/index.html?video=late-fee`);
  await stage.waitForFunction(() => window.ready, null, { timeout: 60000 });
  await stage.addStyleTag({ content: '.caption{visibility:hidden!important}' });
  const card = await browser.newPage({ viewport: { width: W, height: H } });
  await card.goto(`${site}/web/index.html`).catch(() => {});
  for (const { name, frame, crop: [x, y, w, h], lines, size } of THUMBS) {
    await stage.evaluate((f) => window.renderFrame(f), frame);
    const shot = await stage.screenshot({ clip: { x: x * BIG, y: y * BIG, width: w * BIG, height: h * BIG } });
    const wide = 920, tall = Math.round((wide * h) / w);
    await card.setContent(`<style>@font-face{font-family:P;font-weight:800;src:url(${site}/node_modules/pretendard/dist/web/static/woff2/Pretendard-ExtraBold.woff2)}
      body{margin:0;width:${W}px;height:${H}px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:90px}
      p{margin:0;font:800 ${size}px/1.14 P;letter-spacing:-.045em;color:#1d1d1f;text-align:center;white-space:nowrap} b{color:#f0654a;font-weight:800}</style>
      <p>${lines.join('<br>')}</p><img width="${wide}" height="${tall}" src="data:image/png;base64,${shot.toString('base64')}">`);
    const ok = await card.evaluate(async () => { const f = await document.fonts.load('800 100px P', '벌금'); await document.images[0].decode(); return f.length && document.querySelector('p').scrollWidth < 1000; });
    if (!ok) throw new Error(`${name}: 글꼴이 없거나 문구가 너무 넓어요.`);
    await card.screenshot({ path: `${ROOT}out/late-fee/${name}.png` });
    console.log(`out/late-fee/${name}.png`);
  }
} finally { await browser.close(); server.close(); }
