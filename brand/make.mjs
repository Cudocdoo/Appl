// 채널 프로필 사진과 배너를 만든다. 실행: node brand/make.mjs
// 글자나 크기를 바꾸고 싶으면 아래 값을 고쳐 다시 실행한다.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const at = (path) => new URL(`../${path}`, import.meta.url);
const data = async (path, type) => `data:${type};base64,${(await readFile(at(path))).toString('base64')}`;
// 영상과 같은 무표정 그림을 쓴다 (sleepy.png는 웃고 있어서 쓰지 않는다)
const [head, body] = [await data('videos/sloth/img/head.png', 'image/png'), await data('videos/sloth/img/body.png', 'image/png')];
// 몸 위에 턱 그림자를 깔고 머리를 얹는다
const sloth = (size, left, top) => `<div style="width:${size}px;height:${size}px;left:${left}px;top:${top}px">
  <img src="${body}" style="width:100%">
  <div style="inset:0;-webkit-mask:url(${body}) 0 0/100% 100%"><img src="${head}" style="width:100%;top:${size * 0.012}px;filter:brightness(0) blur(${size * 0.009}px);opacity:.34"></div>
  <img src="${head}" style="width:100%"></div>`;
const font = async (name) => await data(`node_modules/pretendard/dist/web/static/woff2/Pretendard-${name}.woff2`, 'font/woff2');
const style = `<style>
  @font-face{font-family:P;font-weight:700;src:url(${await font('Bold')})} @font-face{font-family:P;font-weight:500;src:url(${await font('Medium')})}
  *{margin:0;box-sizing:border-box} body{background:#fff;overflow:hidden;position:relative;font-family:P;color:#1d1d1f}
  img,div{position:absolute} .shadow{background:radial-gradient(closest-side,rgba(60,50,40,.28),rgba(60,50,40,.1) 50%,transparent)}
</style>`;

// 유튜브는 프로필을 동그랗게 자른다. 헤드폰까지 동그라미 안에 들어오게 둔다
const FACE = 1.72;
const profile = `${style}${sloth(1024 * FACE, 512 - 511 * FACE, 512 - 312 * FACE)}`;

// 배너는 기기마다 잘리는 곳이 다르다. 가운데 1546×423 안에 있는 것만 어디서나 보인다
const BODY = 0.47, X = 890, FOOT = 906;
const banner = `${style}
  <div class="shadow" style="width:330px;height:46px;left:${X - 165}px;top:${FOOT - 24}px"></div>
  ${sloth(1024 * BODY, X - 508 * BODY, FOOT - 904 * BODY)}
  <div style="left:1150px;top:592px;font-weight:700;font-size:150px;letter-spacing:-.04em;line-height:1.1">까딱늘보</div>
  <div style="left:1156px;top:776px;font-weight:500;font-size:52px;letter-spacing:-.02em;line-height:1.2;color:#6e6e73">어떤 가격에도, <span style="color:#f0654a">까딱없습니다.</span></div>`;

const browser = await chromium.launch();
for (const [name, html, width, height] of [['profile', profile, 1024, 1024], ['banner', banner, 2560, 1440]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: at(`brand/${name}.png`).pathname });
}
await browser.close();
