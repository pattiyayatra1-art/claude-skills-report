// Static title graphic in the channel's style: top-centre, on screen for the whole clip, no entrance/exit.
// Small category line + big title + pink brush tag, a product sticker and a swatch bubble cut from the footage.
// Edit the TEXT constants below (brand name is not readable on the packaging, so none is invented).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const S = '/tmp/claude-0/s/693725438686/scratchpad';
const W = path.join(S, 'work', 'paw');
const TEXT = { small: 'พาเลตต์อุ้งเท้า', big: 'PAW PALETTE', tag: 'นู้ดชมพูละมุน 5 สี' };
const font = (w) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(S, 'fonts', `Mitr-${w}.ttf`)).toString('base64');
const img = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(W, f)).toString('base64');
const LINE = '#4A1621';

const ring = (r, c) => Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * 2 * Math.PI;
  return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${c}`;
}).join(',') + `,0 ${r + 3}px 8px rgba(40,10,16,.35)`;

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:M;font-weight:600;src:url('${font('SemiBold')}')}
@font-face{font-family:M;font-weight:500;src:url('${font('Medium')}')}
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden;font-family:M}
.t{position:absolute;font-weight:600;white-space:nowrap;line-height:1.1}
.circle{position:absolute;border-radius:50%;background-size:cover;background-position:center;border:9px solid #fff;
  box-shadow:0 0 0 3px ${LINE},0 8px 18px rgba(40,10,16,.35)}
.spark{position:absolute;background:#fff;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}
</style></head><body>
<div class="circle" style="left:58px;top:215px;width:236px;height:236px;background-image:url('${img('crop_product.png')}');transform:rotate(-5deg)"></div>
<div class="t" style="left:335px;top:205px;font-size:56px;color:#F7D0C6;text-shadow:${ring(5, LINE)}">${TEXT.small}</div>
<div class="t" style="left:325px;top:258px;font-size:104px;color:#fff;text-shadow:${ring(8, LINE)}">${TEXT.big}</div>
<div style="position:absolute;left:340px;top:398px;padding:6px 30px 10px;border-radius:18px;background:rgba(231,106,141,.88);transform:rotate(-2deg)">
  <span class="t" style="position:static;font-size:44px;color:#fff;text-shadow:${ring(3.5, '#8E2748')}">${TEXT.tag}</span></div>
<div class="circle" style="left:812px;top:392px;width:168px;height:168px;background-image:url('${img('crop_swatch.png')}');border-width:7px;transform:rotate(4deg)"></div>
<div class="spark" style="left:292px;top:196px;width:34px;height:34px"></div>
<div class="spark" style="left:1000px;top:250px;width:26px;height:26px"></div>
<div class="spark" style="left:770px;top:170px;width:20px;height:20px"></div>
<div class="spark" style="left:300px;top:470px;width:22px;height:22px"></div>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  console.log('font ok:', await page.evaluate(() => document.fonts.check('600 40px M')));
  await page.screenshot({ path: path.join(W, 'title.png'), omitBackground: true });
  await browser.close();
})();
