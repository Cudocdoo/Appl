// 촬영장 문 열기: 작은 웹 서버를 켜고, 보이지 않는 브라우저로 무대에 들어간다.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };

export async function openStudio(video, { width, height }) {
  const server = createServer(async (req, res) => {
    try {
      const file = resolve(ROOT, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!file.startsWith(resolve(ROOT) + sep)) throw new Error('outside');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));

  let browser;
  const close = async () => { await browser?.close(); server.close(); };
  try {
    browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('[무대 오류]', e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.error('[무대]', m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/web/index.html?video=${video}`);
    await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
    return {
      close,
      async shoot(frame, path) {
        await page.evaluate((f) => window.renderFrame(f), frame);
        await page.screenshot({ path });
      },
    };
  } catch (e) {
    await close();
    throw e;
  }
}
