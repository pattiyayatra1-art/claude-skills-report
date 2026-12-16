// Render transparent 1080x1920 text overlays (Thai shaping via Chromium) for the ffmpeg edit.
const { chromium } = require('playwright');
const path = require('path');

const S = '/tmp/claude-0/s/693725438686/scratchpad';
const fs = require('fs');
const FONT = (w) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(S, 'fonts', `Kanit-${w}.ttf`)).toString('base64');
const SWATCH = '#BC7569'; // averaged from the final swatch frame
const DARK = 'rgba(28,14,12,0.80)';

const base = `
@font-face{font-family:K;font-weight:700;src:url('${FONT('Bold')}')}
@font-face{font-family:K;font-weight:600;src:url('${FONT('SemiBold')}')}
@font-face{font-family:K;font-weight:500;src:url('${FONT('Medium')}')}
html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:K;color:#fff}
.box{position:absolute;display:inline-block;line-height:1.25}
.pill{border-radius:30px;padding:14px 34px 20px;box-shadow:0 10px 30px rgba(0,0,0,.30)}
`;

const overlays = {
  hook: `
    <div class="box" style="left:0;right:0;top:1250px;text-align:center">
      <div class="pill" style="display:inline-block;background:${SWATCH};font-weight:600;font-size:54px;letter-spacing:2px">#06 NEROSE</div><br>
      <div class="pill" style="display:inline-block;margin-top:18px;background:${DARK};font-weight:700;font-size:96px">สีจริงเป็นยังไง?</div>
    </div>`,
  step: `
    <div class="box pill" style="left:60px;top:1330px;background:${DARK};font-weight:600;font-size:60px">
      <span style="color:${SWATCH};filter:brightness(1.35)">●</span> ปาดลงหลังมือ
    </div>`,
  chip: `
    <div class="box pill" style="left:60px;top:1265px;background:${DARK};padding:18px 36px 22px 26px">
      <div style="display:flex;align-items:center;gap:22px">
        <div style="width:78px;height:78px;border-radius:50%;background:${SWATCH};border:5px solid #fff"></div>
        <div>
          <div style="font-weight:700;font-size:58px;line-height:1.1">#06 NEROSE</div>
          <div style="font-weight:500;font-size:36px;opacity:.9">สวอทช์บนหลังมือ · แสงในห้อง</div>
        </div>
      </div>
    </div>`,
  cta: `
    <div class="box pill" style="left:60px;top:1455px;background:#fff;color:#2a1512;font-weight:600;font-size:48px">
      อยากดูสีไหนต่อ? <span style="color:${SWATCH};filter:brightness(.8)">คอมเมนต์บอกได้เลย</span>
    </div>`,
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [name, body] of Object.entries(overlays)) {
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${base}</style></head><body>${body}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    const ok = await page.evaluate(() => document.fonts.check('700 40px K'));
    await page.screenshot({ path: path.join(S, 'ov', `${name}.png`), omitBackground: true });
    console.log(name, 'font loaded:', ok);
  }
  await browser.close();
})();
